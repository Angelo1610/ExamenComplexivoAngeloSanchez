import { reservasApi } from './client';

export const crearReserva = ({ funcionId, asientoIds }) => reservasApi.post('/reservas', { funcionId, asientoIds });
export const confirmarReserva = (id) => reservasApi.patch(`/reservas/${id}/confirmar`);
export const cancelarReserva = (id) => reservasApi.patch(`/reservas/${id}/cancelar`);
export const getReserva = (id) => reservasApi.get(`/reservas/${id}`);

export function getReservas({ estado, fechaInicio, fechaFin, funcionId, peliculaId, clienteId } = {}) {
  const params = new URLSearchParams();
  if (estado) params.set('estado', estado);
  if (fechaInicio) params.set('fechaInicio', fechaInicio);
  if (fechaFin) params.set('fechaFin', fechaFin);
  if (funcionId) params.set('funcionId', funcionId);
  if (peliculaId) params.set('peliculaId', peliculaId);
  if (clienteId) params.set('clienteId', clienteId);
  const qs = params.toString();
  return reservasApi.get(`/reservas${qs ? `?${qs}` : ''}`);
}

export const getBoletosReserva = (reservaId) => reservasApi.get(`/reservas/${reservaId}/boletos`);
export const getBoleto = (id) => reservasApi.get(`/boletos/${id}`);

export function getReporteMisReservas({ fechaInicio, fechaFin, estado, funcionId } = {}) {
  const params = new URLSearchParams();
  if (fechaInicio) params.set('fechaInicio', fechaInicio);
  if (fechaFin) params.set('fechaFin', fechaFin);
  if (estado) params.set('estado', estado);
  if (funcionId) params.set('funcionId', funcionId);
  const qs = params.toString();
  return reservasApi.get(`/reportes/mis-reservas${qs ? `?${qs}` : ''}`);
}

export function getReporteConsolidado({ fechaInicio, fechaFin, peliculaId, funcionId, seccionId, estado } = {}) {
  const params = new URLSearchParams();
  if (fechaInicio) params.set('fechaInicio', fechaInicio);
  if (fechaFin) params.set('fechaFin', fechaFin);
  if (peliculaId) params.set('peliculaId', peliculaId);
  if (funcionId) params.set('funcionId', funcionId);
  if (seccionId) params.set('seccionId', seccionId);
  if (estado) params.set('estado', estado);
  const qs = params.toString();
  return reservasApi.get(`/reportes/consolidado${qs ? `?${qs}` : ''}`);
}
