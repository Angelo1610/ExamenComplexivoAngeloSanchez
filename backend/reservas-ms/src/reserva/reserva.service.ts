import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource, LessThan, Repository } from 'typeorm';
import { Reserva, EstadoReserva } from './entities/reserva.entity';
import { DetalleReserva, TipoSeccionDetalle } from './entities/detalle-reserva.entity';
import { Boleto, EstadoBoleto } from '../boleto/entities/boleto.entity';
import { PeliculasClientService } from '../peliculas-client/peliculas-client.service';
import { EstadoAsientoRemoto, aplanarAsientos } from '../peliculas-client/peliculas-client.interfaces';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { FiltrosReservaDto } from './dto/filtros-reserva.dto';
import { generarCodigo } from './codigo.util';
import { generarQrDataUri } from '../boleto/qr.util';

const MINUTOS_EXPIRACION = 5;
const MAX_ASIENTOS_POR_RESERVA = 6;

@Injectable()
export class ReservaService {
  private readonly logger = new Logger(ReservaService.name);

  constructor(
    @InjectRepository(Reserva) private readonly reservaRepository: Repository<Reserva>,
    @InjectRepository(DetalleReserva)
    private readonly detalleRepository: Repository<DetalleReserva>,
    @InjectRepository(Boleto) private readonly boletoRepository: Repository<Boleto>,
    private readonly dataSource: DataSource,
    private readonly peliculasClient: PeliculasClientService,
    private readonly configService: ConfigService,
  ) {}

  // ---------------------------------------------------------------------
  // Crear
  // ---------------------------------------------------------------------

  async crear(clienteId: string, dto: CreateReservaDto): Promise<Reserva> {
    if (dto.asientoIds.length < 1 || dto.asientoIds.length > MAX_ASIENTOS_POR_RESERVA) {
      throw new BadRequestException(
        `Debe reservar entre 1 y ${MAX_ASIENTOS_POR_RESERVA} asientos por compra`,
      );
    }

    const mapa = await this.peliculasClient.getMapaAsientos(dto.funcionId);

    // No se puede reservar una función de una película que todavía no está
    // en cartelera (PROXIMAMENTE) o que ya dejó de proyectarse (FINALIZADA),
    // ni una función que fue cancelada o ya finalizó.
    if (mapa.funcion.pelicula.estado !== 'CARTELERA') {
      throw new ConflictException(
        `No se pueden reservar boletos para "${mapa.funcion.pelicula.nombre}": la película no está en cartelera (estado actual: ${mapa.funcion.pelicula.estado}).`,
      );
    }
    if (mapa.funcion.estado !== 'PROGRAMADA') {
      throw new ConflictException(
        `No se pueden reservar boletos para esta función (estado actual: ${mapa.funcion.estado}).`,
      );
    }

    const asientosPorId = aplanarAsientos(mapa);

    const contextos = dto.asientoIds.map((asientoId) => {
      const contexto = asientosPorId.get(asientoId);
      if (!contexto) {
        throw new ConflictException(
          `El asiento ${asientoId} no pertenece a la función ${dto.funcionId}`,
        );
      }
      if (contexto.estado !== 'DISPONIBLE') {
        throw new ConflictException(
          `El asiento ${contexto.filaLetra}${contexto.numeroAsiento} ya no está disponible`,
        );
      }
      return contexto;
    });

    // Bloqueo de asientos (best-effort con compensación): si alguno falla a
    // mitad de camino, se revierten a DISPONIBLE los ya bloqueados y se
    // relanza el error, sin dejar asientos "colgados" en RESERVADO.
    const bloqueados: string[] = [];
    try {
      for (const contexto of contextos) {
        await this.peliculasClient.patchAsientoEstado(contexto.asientoId, 'RESERVADO');
        bloqueados.push(contexto.asientoId);
      }
    } catch (error) {
      await this.compensar(bloqueados, 'DISPONIBLE');
      throw error;
    }

    const montoTotal = contextos.reduce((total, c) => total + c.precioUnitario, 0);

    try {
      return await this.dataSource.transaction(async (manager) => {
        const reserva = manager.create(Reserva, {
          clienteId,
          funcionId: dto.funcionId,
          peliculaId: mapa.funcion.pelicula.id,
          codigoReserva: await this.generarCodigoReservaUnico(),
          peliculaNombre: mapa.funcion.pelicula.nombre,
          salaNombre: mapa.sala.nombre,
          funcionFecha: mapa.funcion.fecha,
          funcionHoraInicio: mapa.funcion.horaInicio,
          estado: EstadoReserva.PENDIENTE,
          cantidadBoletos: contextos.length,
          montoTotal: montoTotal.toFixed(2),
          expiraEn: new Date(Date.now() + MINUTOS_EXPIRACION * 60_000),
        });
        const reservaGuardada = await manager.save(Reserva, reserva);

        const detalles = contextos.map((contexto) =>
          manager.create(DetalleReserva, {
            reserva: reservaGuardada,
            reservaId: reservaGuardada.id,
            asientoId: contexto.asientoId,
            filaLetra: contexto.filaLetra,
            numeroAsiento: contexto.numeroAsiento,
            seccionNombre: contexto.seccionNombre,
            seccionTipo: contexto.seccionTipo as unknown as TipoSeccionDetalle,
            precioUnitario: contexto.precioUnitario.toFixed(2),
          }),
        );
        reservaGuardada.detalles = await manager.save(DetalleReserva, detalles);

        return reservaGuardada;
      });
    } catch (error) {
      // Si la persistencia local falla tras haber bloqueado los asientos en
      // peliculas-ms, se revierte igual para no dejar asientos huérfanos.
      await this.compensar(bloqueados, 'DISPONIBLE');
      throw error;
    }
  }

  // ---------------------------------------------------------------------
  // Confirmar
  // ---------------------------------------------------------------------

  async confirmar(reservaId: string, userId: string): Promise<Reserva> {
    const reserva = await this.obtenerConDetalles(reservaId);

    if (reserva.clienteId !== userId) {
      throw new ForbiddenException('Solo el titular de la reserva puede confirmarla');
    }
    if (reserva.estado !== EstadoReserva.PENDIENTE) {
      throw new ConflictException(`La reserva no está pendiente (estado actual: ${reserva.estado})`);
    }
    if (!reserva.expiraEn || reserva.expiraEn.getTime() < Date.now()) {
      throw new ConflictException('La reserva expiró y ya no puede confirmarse');
    }

    const asientoIds = reserva.detalles.map((d) => d.asientoId);
    const confirmados: string[] = [];
    try {
      for (const asientoId of asientoIds) {
        await this.peliculasClient.patchAsientoEstado(asientoId, 'OCUPADO');
        confirmados.push(asientoId);
      }
    } catch (error) {
      await this.compensar(confirmados, 'RESERVADO');
      throw error;
    }

    const secret = this.configService.get<string>('QR_SIGNING_SECRET') ?? '';
    const boletos: Boleto[] = [];
    for (const detalle of reserva.detalles) {
      const codigoBoleto = await this.generarCodigoBoletoUnico();
      const qrDataUri = await generarQrDataUri(
        secret,
        codigoBoleto,
        reserva.funcionId,
        detalle.asientoId,
      );
      boletos.push(
        this.boletoRepository.create({
          reserva,
          reservaId: reserva.id,
          detalleReserva: detalle,
          detalleReservaId: detalle.id,
          codigoBoleto,
          qrDataUri,
          estado: EstadoBoleto.ACTIVO,
        }),
      );
    }
    reserva.boletos = await this.boletoRepository.save(boletos);

    reserva.estado = EstadoReserva.CONFIRMADA;
    reserva.expiraEn = null;
    return this.reservaRepository.save(reserva);
  }

  // ---------------------------------------------------------------------
  // Cancelar
  // ---------------------------------------------------------------------

  async cancelar(reservaId: string, userId: string, isAdmin: boolean): Promise<Reserva> {
    const reserva = await this.obtenerConDetallesYBoletos(reservaId);

    if (!isAdmin && reserva.clienteId !== userId) {
      throw new ForbiddenException('No puede cancelar una reserva que no le pertenece');
    }
    if (
      reserva.estado !== EstadoReserva.PENDIENTE &&
      reserva.estado !== EstadoReserva.CONFIRMADA
    ) {
      throw new ConflictException(
        `Solo se pueden cancelar reservas PENDIENTE o CONFIRMADA (estado actual: ${reserva.estado})`,
      );
    }

    const asientoIds = reserva.detalles.map((d) => d.asientoId);
    await this.liberarAsientosBestEffort(asientoIds);

    reserva.estado = EstadoReserva.CANCELADA;
    reserva.expiraEn = null;
    await this.reservaRepository.save(reserva);

    if (reserva.boletos?.length) {
      for (const boleto of reserva.boletos) {
        boleto.estado = EstadoBoleto.CANCELADO;
      }
      await this.boletoRepository.save(reserva.boletos);
    }

    return reserva;
  }

  // ---------------------------------------------------------------------
  // Consultas
  // ---------------------------------------------------------------------

  async findOne(id: string, userId: string, isAdmin: boolean): Promise<Reserva> {
    const reserva = await this.obtenerConDetallesYBoletos(id);
    if (!isAdmin && reserva.clienteId !== userId) {
      throw new ForbiddenException('No puede consultar una reserva que no le pertenece');
    }
    return reserva;
  }

  async findAll(filtros: FiltrosReservaDto, userId: string, isAdmin: boolean): Promise<Reserva[]> {
    const qb = this.reservaRepository
      .createQueryBuilder('reserva')
      .leftJoinAndSelect('reserva.detalles', 'detalles')
      .leftJoinAndSelect('reserva.boletos', 'boletos')
      .orderBy('reserva.fechaCreacion', 'DESC');

    if (isAdmin) {
      // El admin puede consultar TODAS las reservas (requisito del examen:
      // "consultar todas las reservas por función y película"); si además
      // manda clienteId, se acota a ese cliente puntual.
      if (filtros.clienteId) {
        qb.andWhere('reserva.clienteId = :clienteId', { clienteId: filtros.clienteId });
      }
    } else {
      // No-admins nunca pueden ver reservas de otro cliente, sin importar qué
      // venga en la query: se ignora filtros.clienteId y se fuerza el propio id.
      qb.andWhere('reserva.clienteId = :clienteId', { clienteId: userId });
    }

    if (filtros.estado) {
      qb.andWhere('reserva.estado = :estado', { estado: filtros.estado });
    }
    if (filtros.fechaInicio) {
      qb.andWhere('reserva.funcionFecha >= :fechaInicio', { fechaInicio: filtros.fechaInicio });
    }
    if (filtros.fechaFin) {
      qb.andWhere('reserva.funcionFecha <= :fechaFin', { fechaFin: filtros.fechaFin });
    }
    if (filtros.funcionId) {
      qb.andWhere('reserva.funcionId = :funcionId', { funcionId: filtros.funcionId });
    }
    if (filtros.peliculaId) {
      qb.andWhere('reserva.peliculaId = :peliculaId', { peliculaId: filtros.peliculaId });
    }

    return qb.getMany();
  }

  async findBoletos(reservaId: string, userId: string, isAdmin: boolean): Promise<Boleto[]> {
    const reserva = await this.findOne(reservaId, userId, isAdmin);
    return reserva.boletos ?? [];
  }

  // ---------------------------------------------------------------------
  // Cron: expiración automática de reservas PENDIENTE
  // ---------------------------------------------------------------------

  @Cron(CronExpression.EVERY_MINUTE)
  async expirarPendientes(): Promise<void> {
    const vencidas = await this.reservaRepository.find({
      where: { estado: EstadoReserva.PENDIENTE, expiraEn: LessThan(new Date()) },
      relations: ['detalles'],
    });

    if (vencidas.length === 0) return;

    this.logger.log(`Expirando ${vencidas.length} reserva(s) PENDIENTE vencida(s)...`);
    for (const reserva of vencidas) {
      try {
        const asientoIds = reserva.detalles.map((d) => d.asientoId);
        await this.liberarAsientosBestEffort(asientoIds);
        reserva.estado = EstadoReserva.EXPIRADA;
        reserva.expiraEn = null;
        await this.reservaRepository.save(reserva);
      } catch (error) {
        this.logger.error(
          `No se pudo expirar la reserva ${reserva.id} (${reserva.codigoReserva}): ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  // ---------------------------------------------------------------------
  // Helpers privados
  // ---------------------------------------------------------------------

  private async obtenerConDetalles(id: string): Promise<Reserva> {
    const reserva = await this.reservaRepository.findOne({ where: { id }, relations: ['detalles'] });
    if (!reserva) throw new NotFoundException(`Reserva ${id} no encontrada`);
    return reserva;
  }

  private async obtenerConDetallesYBoletos(id: string): Promise<Reserva> {
    const reserva = await this.reservaRepository.findOne({
      where: { id },
      relations: ['detalles', 'boletos'],
    });
    if (!reserva) throw new NotFoundException(`Reserva ${id} no encontrada`);
    return reserva;
  }

  /** Revierte una lista de asientos al estado indicado, registrando (sin relanzar) cualquier fallo individual. */
  private async compensar(asientoIds: string[], estado: EstadoAsientoRemoto): Promise<void> {
    for (const asientoId of asientoIds) {
      try {
        await this.peliculasClient.patchAsientoEstado(asientoId, estado);
      } catch (error) {
        this.logger.error(
          `Compensación falló para asiento ${asientoId} -> ${estado}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  /** Libera asientos a DISPONIBLE en modo best-effort: continúa aunque alguno falle. */
  private async liberarAsientosBestEffort(asientoIds: string[]): Promise<void> {
    for (const asientoId of asientoIds) {
      try {
        await this.peliculasClient.patchAsientoEstado(asientoId, 'DISPONIBLE');
      } catch (error) {
        this.logger.error(
          `No se pudo liberar el asiento ${asientoId}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  private async generarCodigoReservaUnico(): Promise<string> {
    for (let intento = 0; intento < 10; intento++) {
      const codigo = generarCodigo('RSV');
      const existe = await this.reservaRepository.exists({ where: { codigoReserva: codigo } });
      if (!existe) return codigo;
    }
    throw new Error('No se pudo generar un código de reserva único');
  }

  private async generarCodigoBoletoUnico(): Promise<string> {
    for (let intento = 0; intento < 10; intento++) {
      const codigo = generarCodigo('BOL');
      const existe = await this.boletoRepository.exists({ where: { codigoBoleto: codigo } });
      if (!existe) return codigo;
    }
    throw new Error('No se pudo generar un código de boleto único');
  }
}
