import { peliculasApi } from './client';

// Películas
export const getPeliculas = (estado) => peliculasApi.get(`/peliculas${estado ? `?estado=${estado}` : ''}`);
export const getPelicula = (id) => peliculasApi.get(`/peliculas/${id}`);
export const crearPelicula = (data) => peliculasApi.post('/peliculas', data);
export const actualizarPelicula = (id, data) => peliculasApi.patch(`/peliculas/${id}`, data);
export const cambiarEstadoPelicula = (id, estado) => peliculasApi.patch(`/peliculas/${id}/estado`, { estado });

// Funciones
export function getFunciones({ peliculaId, fecha, salaId } = {}) {
  const params = new URLSearchParams();
  if (peliculaId) params.set('peliculaId', peliculaId);
  if (fecha) params.set('fecha', fecha);
  if (salaId) params.set('salaId', salaId);
  const qs = params.toString();
  return peliculasApi.get(`/funciones${qs ? `?${qs}` : ''}`);
}
export const getFuncion = (id) => peliculasApi.get(`/funciones/${id}`);
export const getMapaAsientos = (funcionId) => peliculasApi.get(`/funciones/${funcionId}/mapa-asientos`);
export const crearFuncion = (data) => peliculasApi.post('/funciones', data);
export const actualizarFuncion = (id, data) => peliculasApi.patch(`/funciones/${id}`, data);

// Salas
export const getSalas = () => peliculasApi.get('/salas');
export const getSala = (id) => peliculasApi.get(`/salas/${id}`);
export const crearSala = (data) => peliculasApi.post('/salas', data);
export const actualizarSala = (id, data) => peliculasApi.patch(`/salas/${id}`, data);

// Secciones
export const getSecciones = (salaId) => peliculasApi.get(`/secciones${salaId ? `?salaId=${salaId}` : ''}`);
export const crearSeccion = (data) => peliculasApi.post('/secciones', data);
export const actualizarSeccion = (id, data) => peliculasApi.patch(`/secciones/${id}`, data);
export const eliminarSeccion = (id) => peliculasApi.delete(`/secciones/${id}`);

// Filas y asientos (consulta)
export const getFilas = (seccionId) => peliculasApi.get(`/filas${seccionId ? `?seccionId=${seccionId}` : ''}`);
export const getAsientos = (filaId) => peliculasApi.get(`/asientos${filaId ? `?filaId=${filaId}` : ''}`);
