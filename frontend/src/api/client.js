const USUARIOS_URL = import.meta.env.VITE_USUARIOS_API_URL || 'http://localhost:8080';
const PELICULAS_URL = import.meta.env.VITE_PELICULAS_API_URL || 'http://localhost:3000';
const RESERVAS_URL = import.meta.env.VITE_RESERVAS_API_URL || 'http://localhost:3001';

const ACCESS_TOKEN_KEY = 'cine.accessToken';
const REFRESH_TOKEN_KEY = 'cine.refreshToken';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function extractErrorMessage(response) {
  try {
    const data = await response.json();
    const message = data?.message ?? `Error ${response.status}`;
    return Array.isArray(message) ? message.join(', ') : message;
  } catch {
    return `Error ${response.status}`;
  }
}

async function tryRefreshSession() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  const response = await fetch(`${USUARIOS_URL}/api/auth/refresh`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${refreshToken}` },
  });
  if (!response.ok) {
    clearTokens();
    return false;
  }
  const data = await response.json();
  setTokens(data);
  return true;
}

async function request(baseUrl, path, { method = 'GET', body, auth = false, retry = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && auth && retry) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return request(baseUrl, path, { method, body, auth, retry: false });
    }
  }

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// usuarios-ms (registro, login, usuarios, roles, clientes) — puerto 8080
export const usuariosApi = {
  get: (path) => request(USUARIOS_URL, path, { auth: true }),
  post: (path, body, { auth = true } = {}) => request(USUARIOS_URL, path, { method: 'POST', body, auth }),
  put: (path, body) => request(USUARIOS_URL, path, { method: 'PUT', body, auth: true }),
  patch: (path, body) => request(USUARIOS_URL, path, { method: 'PATCH', body, auth: true }),
  delete: (path) => request(USUARIOS_URL, path, { method: 'DELETE', auth: true }),
};

// peliculas-ms (catálogo: películas, funciones, salas, secciones, filas, asientos) — puerto 3000
// Las lecturas son públicas; las escrituras requieren JWT de administrador.
export const peliculasApi = {
  get: (path) => request(PELICULAS_URL, path),
  post: (path, body) => request(PELICULAS_URL, path, { method: 'POST', body, auth: true }),
  patch: (path, body) => request(PELICULAS_URL, path, { method: 'PATCH', body, auth: true }),
  delete: (path) => request(PELICULAS_URL, path, { method: 'DELETE', auth: true }),
};

// reservas-ms (reservas, boletos, reportes) — puerto 3001, todo requiere JWT
export const reservasApi = {
  get: (path) => request(RESERVAS_URL, path, { auth: true }),
  post: (path, body) => request(RESERVAS_URL, path, { method: 'POST', body, auth: true }),
  patch: (path, body) => request(RESERVAS_URL, path, { method: 'PATCH', body, auth: true }),
};
