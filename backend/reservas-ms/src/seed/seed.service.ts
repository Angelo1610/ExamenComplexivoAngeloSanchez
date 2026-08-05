import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Reserva, EstadoReserva } from '../reserva/entities/reserva.entity';
import { DetalleReserva, TipoSeccionDetalle } from '../reserva/entities/detalle-reserva.entity';
import { Boleto, EstadoBoleto } from '../boleto/entities/boleto.entity';
import { PeliculasClientService } from '../peliculas-client/peliculas-client.service';
import { UsuariosClientService } from '../usuarios-client/usuarios-client.service';
import { aplanarAsientos, AsientoContexto } from '../peliculas-client/peliculas-client.interfaces';
import { generarCodigo } from '../reserva/codigo.util';
import { generarQrDataUri } from '../boleto/qr.util';

const USUARIOS_DEMO = [
  { username: 'maria.torres', password: 'Cliente123*' },
  { username: 'juan.perez', password: 'Cliente123*' },
];

/**
 * Siembra cross-service, idéntica en espíritu a SeedService de peliculas-ms
 * pero mucho más delicada: necesita que peliculas-ms y usuarios-ms ya estén
 * arriba y con sus propios datos demo sembrados. Si cualquiera de las dos
 * dependencias no está disponible en el momento del arranque, se registra un
 * warning y se omite la siembra sin tumbar la aplicación (reservas-ms sigue
 * siendo perfectamente funcional sin datos demo).
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Reserva) private readonly reservaRepository: Repository<Reserva>,
    @InjectRepository(DetalleReserva)
    private readonly detalleRepository: Repository<DetalleReserva>,
    @InjectRepository(Boleto) private readonly boletoRepository: Repository<Boleto>,
    private readonly peliculasClient: PeliculasClientService,
    private readonly usuariosClient: UsuariosClientService,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const count = await this.reservaRepository.count();
    if (count > 0) {
      this.logger.log('Ya existen reservas, se omite la siembra de datos demo.');
      return;
    }

    try {
      await this.sembrar();
    } catch (error) {
      this.logger.warn(
        `No se pudo completar la siembra demo de reservas-ms (¿peliculas-ms o usuarios-ms no están ` +
          `disponibles todavía?). Se omite y la app continúa sin datos demo. Detalle: ${
            error instanceof Error ? error.message : String(error)
          }`,
      );
    }
  }

  private async sembrar(): Promise<void> {
    this.logger.log('Sembrando reservas/boletos demo (requiere peliculas-ms y usuarios-ms activos)...');

    const funciones = await this.peliculasClient.listFunciones();
    if (funciones.length === 0) {
      this.logger.warn('peliculas-ms no tiene funciones sembradas; se omite la siembra de reservas.');
      return;
    }

    const [maria, juan] = await Promise.all(
      USUARIOS_DEMO.map((u) => this.usuariosClient.login(u.username, u.password)),
    );

    const funcionUno = funciones[0];
    const funcionDos = funciones[1] ?? funciones[0];

    const mapaUno = await this.peliculasClient.getMapaAsientos(funcionUno.id);
    const disponiblesUno = [...aplanarAsientos(mapaUno).values()].filter(
      (a) => a.estado === 'DISPONIBLE',
    );

    if (disponiblesUno.length >= 2) {
      await this.crearReservaConfirmada(
        maria.user.id,
        mapaUno,
        disponiblesUno.slice(0, 2),
      );
    } else {
      this.logger.warn(`Función ${funcionUno.id} no tiene suficientes asientos disponibles para sembrar.`);
    }

    const mapaDos =
      funcionDos.id === funcionUno.id ? mapaUno : await this.peliculasClient.getMapaAsientos(funcionDos.id);
    const yaUsados = new Set(disponiblesUno.slice(0, 2).map((a) => a.asientoId));
    const disponiblesDos = [...aplanarAsientos(mapaDos).values()].filter(
      (a) => a.estado === 'DISPONIBLE' && !yaUsados.has(a.asientoId),
    );

    if (disponiblesDos.length >= 1) {
      await this.crearReservaPendiente(juan.user.id, mapaDos, disponiblesDos.slice(0, 1));
    } else {
      this.logger.warn(`Función ${funcionDos.id} no tiene asientos disponibles adicionales para sembrar.`);
    }

    this.logger.log('Datos demo de reservas-ms creados exitosamente.');
  }

  private async crearReservaConfirmada(
    clienteId: string,
    mapa: Awaited<ReturnType<PeliculasClientService['getMapaAsientos']>>,
    asientos: AsientoContexto[],
  ): Promise<void> {
    // Bloquea y confirma en peliculas-ms para que el estado quede consistente
    // (RESERVADO -> OCUPADO), igual que haría un flujo real de creación +
    // confirmación de reserva.
    for (const a of asientos) {
      await this.peliculasClient.patchAsientoEstado(a.asientoId, 'RESERVADO');
    }
    for (const a of asientos) {
      await this.peliculasClient.patchAsientoEstado(a.asientoId, 'OCUPADO');
    }

    const montoTotal = asientos.reduce((sum, a) => sum + a.precioUnitario, 0);
    const reserva = await this.reservaRepository.save(
      this.reservaRepository.create({
        clienteId,
        funcionId: mapa.funcion.id,
        peliculaId: mapa.funcion.pelicula.id,
        codigoReserva: generarCodigo('RSV'),
        peliculaNombre: mapa.funcion.pelicula.nombre,
        salaNombre: mapa.sala.nombre,
        funcionFecha: mapa.funcion.fecha,
        funcionHoraInicio: mapa.funcion.horaInicio,
        estado: EstadoReserva.CONFIRMADA,
        cantidadBoletos: asientos.length,
        montoTotal: montoTotal.toFixed(2),
        expiraEn: null,
      }),
    );

    const detalles = await this.detalleRepository.save(
      asientos.map((a) =>
        this.detalleRepository.create({
          reserva,
          reservaId: reserva.id,
          asientoId: a.asientoId,
          filaLetra: a.filaLetra,
          numeroAsiento: a.numeroAsiento,
          seccionNombre: a.seccionNombre,
          seccionTipo: a.seccionTipo as unknown as TipoSeccionDetalle,
          precioUnitario: a.precioUnitario.toFixed(2),
        }),
      ),
    );

    const secret = this.configService.get<string>('QR_SIGNING_SECRET') ?? '';
    const boletos: Boleto[] = [];
    for (const detalle of detalles) {
      const codigoBoleto = generarCodigo('BOL');
      const qrDataUri = await generarQrDataUri(secret, codigoBoleto, mapa.funcion.id, detalle.asientoId);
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
    await this.boletoRepository.save(boletos);
  }

  private async crearReservaPendiente(
    clienteId: string,
    mapa: Awaited<ReturnType<PeliculasClientService['getMapaAsientos']>>,
    asientos: AsientoContexto[],
  ): Promise<void> {
    for (const a of asientos) {
      await this.peliculasClient.patchAsientoEstado(a.asientoId, 'RESERVADO');
    }

    const montoTotal = asientos.reduce((sum, a) => sum + a.precioUnitario, 0);
    const reserva = await this.reservaRepository.save(
      this.reservaRepository.create({
        clienteId,
        funcionId: mapa.funcion.id,
        peliculaId: mapa.funcion.pelicula.id,
        codigoReserva: generarCodigo('RSV'),
        peliculaNombre: mapa.funcion.pelicula.nombre,
        salaNombre: mapa.sala.nombre,
        funcionFecha: mapa.funcion.fecha,
        funcionHoraInicio: mapa.funcion.horaInicio,
        estado: EstadoReserva.PENDIENTE,
        cantidadBoletos: asientos.length,
        montoTotal: montoTotal.toFixed(2),
        expiraEn: new Date(Date.now() + 5 * 60_000),
      }),
    );

    await this.detalleRepository.save(
      asientos.map((a) =>
        this.detalleRepository.create({
          reserva,
          reservaId: reserva.id,
          asientoId: a.asientoId,
          filaLetra: a.filaLetra,
          numeroAsiento: a.numeroAsiento,
          seccionNombre: a.seccionNombre,
          seccionTipo: a.seccionTipo as unknown as TipoSeccionDetalle,
          precioUnitario: a.precioUnitario.toFixed(2),
        }),
      ),
    );
  }
}
