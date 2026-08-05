import { usuariosApi, setTokens, clearTokens, getAccessToken } from './client';

export function mapUser(usuario) {
  if (!usuario) return null;
  const nombre = [usuario.primerNombre, usuario.apellido].filter(Boolean).join(' ').trim();
  return {
    id: usuario.id,
    username: usuario.username,
    nombre: nombre || usuario.username,
    primerNombre: usuario.primerNombre,
    segundoNombre: usuario.segundoNombre,
    apellido: usuario.apellido,
    dni: usuario.dni,
    nacionalidad: usuario.nacionalidad,
    direccion: usuario.direccion,
    telefono: usuario.telefono,
    correoElectronico: usuario.correoElectronico,
    roles: (usuario.roles ?? []).map((r) => r.toLowerCase()),
    estado: usuario.estado,
  };
}

export async function login(username, password) {
  const data = await usuariosApi.post('/api/auth/login', { username, password }, { auth: false });
  setTokens(data);
  return mapUser(data.user);
}

export async function logout() {
  try {
    if (getAccessToken()) {
      await usuariosApi.post('/api/auth/logout', undefined, { auth: true });
    }
  } finally {
    clearTokens();
  }
}

export async function registro({ primerNombre, segundoNombre, apellido, dni, nacionalidad, direccion, telefono, correoElectronico }) {
  const data = await usuariosApi.post(
    '/api/auth/registro',
    { primerNombre, segundoNombre, apellido, dni, nacionalidad, direccion, telefono, correoElectronico },
    { auth: false },
  );
  return mapUser(data);
}

export async function cambiarPassword(currentPassword, newPassword) {
  await usuariosApi.patch('/api/auth/cambiar-password', { currentPassword, newPassword });
}
