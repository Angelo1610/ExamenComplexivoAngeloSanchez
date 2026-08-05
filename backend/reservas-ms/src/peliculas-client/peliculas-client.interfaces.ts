export type EstadoAsientoRemoto = 'DISPONIBLE' | 'RESERVADO' | 'OCUPADO';
export type TipoSeccionRemoto = 'VIP' | 'DBOX' | 'GENERAL';

export interface AsientoRemoto {
  id: string;
  numero: number;
  estado: EstadoAsientoRemoto;
}

export interface FilaRemota {
  id: string;
  letra: string;
  asientos: AsientoRemoto[];
}

export interface SeccionRemota {
  id: string;
  nombre: string;
  tipo: TipoSeccionRemoto;
  precio: number;
  filas: FilaRemota[];
}

export type EstadoPeliculaRemoto = 'CARTELERA' | 'PROXIMAMENTE' | 'FINALIZADA';

export interface PeliculaRemota {
  id: string;
  nombre: string;
  duracionMinutos: number;
  clasificacion: string;
  posterUrl: string | null;
  estado: EstadoPeliculaRemoto;
}

export interface FuncionRemota {
  id: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado: string;
  pelicula: PeliculaRemota;
  sala?: { id: string; nombre: string };
}

export interface SalaRemota {
  id: string;
  nombre: string;
  secciones: SeccionRemota[];
}

export interface MapaAsientosResponse {
  funcion: FuncionRemota;
  sala: SalaRemota;
}

/**
 * Contexto plano de un asiento dentro del mapa de una función: a qué fila y
 * sección pertenece, además de su estado actual. Se calcula aplanando
 * MapaAsientosResponse (usado por ReservaService para validar/crear detalles).
 */
export interface AsientoContexto {
  asientoId: string;
  estado: EstadoAsientoRemoto;
  numeroAsiento: number;
  filaId: string;
  filaLetra: string;
  seccionId: string;
  seccionNombre: string;
  seccionTipo: TipoSeccionRemoto;
  precioUnitario: number;
}

export function aplanarAsientos(mapa: MapaAsientosResponse): Map<string, AsientoContexto> {
  const resultado = new Map<string, AsientoContexto>();
  for (const seccion of mapa.sala.secciones) {
    for (const fila of seccion.filas) {
      for (const asiento of fila.asientos) {
        resultado.set(asiento.id, {
          asientoId: asiento.id,
          estado: asiento.estado,
          numeroAsiento: asiento.numero,
          filaId: fila.id,
          filaLetra: fila.letra,
          seccionId: seccion.id,
          seccionNombre: seccion.nombre,
          seccionTipo: seccion.tipo,
          precioUnitario: Number(seccion.precio),
        });
      }
    }
  }
  return resultado;
}
