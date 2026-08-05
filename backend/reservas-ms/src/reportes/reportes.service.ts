import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reserva, EstadoReserva } from '../reserva/entities/reserva.entity';
import { PeliculasClientService } from '../peliculas-client/peliculas-client.service';
import { MapaAsientosResponse, aplanarAsientos } from '../peliculas-client/peliculas-client.interfaces';
import { FiltrosMisReservasDto } from './dto/filtros-mis-reservas.dto';
import { FiltrosConsolidadoDto } from './dto/filtros-consolidado.dto';

// Estados que representan ventas efectivas (excluyen CANCELADA/EXPIRADA) al
// calcular ingresos y ocupación.
const ESTADOS_VENTA_EFECTIVA = [EstadoReserva.CONFIRMADA];

@Injectable()
export class ReportesService {
  private readonly logger = new Logger(ReportesService.name);

  constructor(
    @InjectRepository(Reserva) private readonly reservaRepository: Repository<Reserva>,
    private readonly peliculasClient: PeliculasClientService,
  ) {}

  async misReservas(userId: string, filtros: FiltrosMisReservasDto) {
    const qb = this.baseQuery().andWhere('reserva.clienteId = :clienteId', { clienteId: userId });
    this.aplicarFiltrosComunes(qb, filtros);

    const reservas = await qb.getMany();
    const porEstado = this.contarPorEstado(reservas);

    return {
      resumen: {
        totalReservas: reservas.length,
        porEstado,
        montoTotalConfirmado: reservas
          .filter((r) => r.estado === EstadoReserva.CONFIRMADA)
          .reduce((sum, r) => sum + Number(r.montoTotal), 0)
          .toFixed(2),
      },
      reservas,
    };
  }

  async consolidado(filtros: FiltrosConsolidadoDto) {
    const qb = this.baseQuery();
    this.aplicarFiltrosComunes(qb, filtros);
    if (filtros.funcionId) {
      qb.andWhere('reserva.funcionId = :funcionId', { funcionId: filtros.funcionId });
    }

    let reservas = await qb.getMany();

    // Solo se consultan a peliculas-ms los mapas de las funciones DISTINTAS
    // presentes en el resultado ya filtrado (no todas las funciones del
    // sistema), para mantener esto eficiente.
    const funcionIds = [...new Set(reservas.map((r) => r.funcionId))];
    const mapasPorFuncion = new Map<string, MapaAsientosResponse>();
    for (const funcionId of funcionIds) {
      try {
        const mapa = await this.peliculasClient.getMapaAsientos(funcionId);
        mapasPorFuncion.set(funcionId, mapa);
      } catch (error) {
        this.logger.warn(
          `No se pudo obtener el mapa de asientos de la función ${funcionId} para el reporte consolidado: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    if (filtros.peliculaId) {
      reservas = reservas.filter((r) => {
        const mapa = mapasPorFuncion.get(r.funcionId);
        return mapa?.funcion.pelicula.id === filtros.peliculaId;
      });
    }

    if (filtros.seccionId) {
      reservas = reservas.filter((r) => {
        const mapa = mapasPorFuncion.get(r.funcionId);
        if (!mapa) return false;
        const seccionNombre = mapa.sala.secciones.find((s) => s.id === filtros.seccionId)?.nombre;
        if (!seccionNombre) return false;
        return r.detalles.some((d) => d.seccionNombre === seccionNombre);
      });
    }

    const totalReservas = reservas.length;
    const porEstado = this.contarPorEstado(reservas);

    // Desglose por película (usa el nombre denormalizado: no depende de que
    // peliculas-ms esté disponible).
    const porPelicula = new Map<string, { peliculaNombre: string; cantidadReservas: number; ingresos: number }>();
    for (const r of reservas) {
      const entry = porPelicula.get(r.peliculaNombre) ?? {
        peliculaNombre: r.peliculaNombre,
        cantidadReservas: 0,
        ingresos: 0,
      };
      entry.cantidadReservas += 1;
      if (ESTADOS_VENTA_EFECTIVA.includes(r.estado)) {
        entry.ingresos += Number(r.montoTotal);
      }
      porPelicula.set(r.peliculaNombre, entry);
    }

    // Desglose por sección/tipo (a partir de los detalles de cada reserva).
    const porSeccion = new Map<
      string,
      { seccionNombre: string; seccionTipo: string; boletosVendidos: number; ingresos: number }
    >();
    for (const r of reservas) {
      for (const d of r.detalles) {
        const key = `${d.seccionNombre}|${d.seccionTipo}`;
        const entry = porSeccion.get(key) ?? {
          seccionNombre: d.seccionNombre,
          seccionTipo: d.seccionTipo,
          boletosVendidos: 0,
          ingresos: 0,
        };
        if (ESTADOS_VENTA_EFECTIVA.includes(r.estado)) {
          entry.boletosVendidos += 1;
          entry.ingresos += Number(d.precioUnitario);
        }
        porSeccion.set(key, entry);
      }
    }

    // Ocupación por función: asientos vendidos (reservas activas, no
    // canceladas/expiradas) vs. capacidad total de la sala.
    const ocupacionPorFuncion = funcionIds
      .filter((id) => mapasPorFuncion.has(id))
      .map((funcionId) => {
        const mapa = mapasPorFuncion.get(funcionId)!;
        const totalAsientos = aplanarAsientos(mapa).size;
        const reservasDeFuncion = reservas.filter((r) => r.funcionId === funcionId);
        const asientosVendidos = reservasDeFuncion
          .filter((r) => r.estado === EstadoReserva.CONFIRMADA || r.estado === EstadoReserva.PENDIENTE)
          .reduce((sum, r) => sum + r.detalles.length, 0);
        return {
          funcionId,
          peliculaNombre: mapa.funcion.pelicula.nombre,
          salaNombre: mapa.sala.nombre,
          fecha: mapa.funcion.fecha,
          horaInicio: mapa.funcion.horaInicio,
          asientosVendidos,
          asientosTotales: totalAsientos,
          porcentajeOcupacion:
            totalAsientos > 0 ? Number(((asientosVendidos / totalAsientos) * 100).toFixed(1)) : 0,
        };
      });

    const ingresosTotales = [...porPelicula.values()].reduce((sum, p) => sum + p.ingresos, 0);

    return {
      resumen: {
        totalReservas,
        porEstado,
        ingresosTotales: ingresosTotales.toFixed(2),
      },
      porPelicula: [...porPelicula.values()].map((p) => ({ ...p, ingresos: p.ingresos.toFixed(2) })),
      porSeccion: [...porSeccion.values()].map((s) => ({ ...s, ingresos: s.ingresos.toFixed(2) })),
      ocupacionPorFuncion,
    };
  }

  private baseQuery() {
    return this.reservaRepository
      .createQueryBuilder('reserva')
      .leftJoinAndSelect('reserva.detalles', 'detalles')
      .leftJoinAndSelect('reserva.boletos', 'boletos')
      .orderBy('reserva.fechaCreacion', 'DESC');
  }

  /**
   * El rango de fechas del reporte filtra por `fechaCreacion` (cuándo se hizo
   * la reserva), NO por `funcionFecha` (cuándo es la función). Así, apenas se
   * confirma una reserva ya aparece en el reporte del rango "hoy", sin
   * importar que la función sea para una fecha futura — que es como se
   * espera que se comporte un reporte de ingresos/ventas. Se compara con
   * DATE(fechaCreacion) para que el filtro sea inclusivo por día completo,
   * sin importar la hora exacta en que se creó cada reserva.
   */
  private aplicarFiltrosComunes(
    qb: ReturnType<Repository<Reserva>['createQueryBuilder']>,
    filtros: FiltrosMisReservasDto | FiltrosConsolidadoDto,
  ) {
    if (filtros.estado) {
      qb.andWhere('reserva.estado = :estado', { estado: filtros.estado });
    }
    if (filtros.fechaInicio) {
      qb.andWhere('DATE(reserva.fechaCreacion) >= :fechaInicio', { fechaInicio: filtros.fechaInicio });
    }
    if (filtros.funcionId) {
      qb.andWhere('reserva.funcionId = :funcionId', { funcionId: filtros.funcionId });
    }
    if (filtros.fechaFin) {
      qb.andWhere('DATE(reserva.fechaCreacion) <= :fechaFin', { fechaFin: filtros.fechaFin });
    }
  }

  private contarPorEstado(reservas: Reserva[]): Record<string, number> {
    const porEstado: Record<string, number> = {};
    for (const r of reservas) {
      porEstado[r.estado] = (porEstado[r.estado] ?? 0) + 1;
    }
    return porEstado;
  }
}
