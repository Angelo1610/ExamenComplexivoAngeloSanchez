import { usuariosApi } from './client';
import { mapUser } from './auth';

// Usuarios (admin)
export async function getUsuarios(estado) {
  const data = await usuariosApi.get(`/api/v1/usuarios${estado ? `?estado=${estado}` : ''}`);
  return data.map(mapUser);
}
export async function getUsuario(id) {
  return mapUser(await usuariosApi.get(`/api/v1/usuarios/${id}`));
}
export const crearUsuarioStaff = (data) => usuariosApi.post('/api/v1/usuarios', data);
export const actualizarUsuario = (id, data) => usuariosApi.put(`/api/v1/usuarios/${id}`, data);
export const cambiarEstadoUsuario = (id, estado) => usuariosApi.patch(`/api/v1/usuarios/${id}/estado`, { estado });
export const getRolesDeUsuario = (id) => usuariosApi.get(`/api/v1/usuarios/${id}/roles`);
export const asignarRol = (usuarioId, rolId) => usuariosApi.post(`/api/v1/usuarios/${usuarioId}/roles`, { rolId });
export const quitarRol = (usuarioId, rolId) => usuariosApi.delete(`/api/v1/usuarios/${usuarioId}/roles/${rolId}`);

// Roles (admin)
export const getRoles = () => usuariosApi.get('/api/v1/roles');
export const crearRol = (data) => usuariosApi.post('/api/v1/roles', data);
export const actualizarRol = (id, data) => usuariosApi.put(`/api/v1/roles/${id}`, data);
export const cambiarEstadoRol = (id, estado) => usuariosApi.patch(`/api/v1/roles/${id}/estado`, { estado });

// Clientes (admin)
export const getClientes = () => usuariosApi.get('/api/v1/clientes');
export const getCliente = (id) => usuariosApi.get(`/api/v1/clientes/${id}`);
