// URL base de la API .NET
// En desarrollo esta el proxy de Vite que reenvía /api → http://localhost:5000
// En producción hay que configurar VITE_API_URL con la URL del servidor desplegado
const API_BASE = import.meta.env.VITE_API_URL ?? '';

// Envoltorio básico de fetch. Lanza un Error con el mensaje del servidor si no es 2xx.
async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message ?? `Request failed (${res.status})`);
  }

  return data;
}

// ── Auth

// Registra un nuevo usuario.
// @returns {Promise<{ id, name, email, registerDate }>}
export async function register(name, email, password) {
  return request('/api/users', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

// Inicia sesión con email + contraseña.
// @returns {Promise<{ token: string, user: { id, name, email } }>}
export async function login(email, password) {
  return request('/api/users/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

// ── Partidas (REST, utilizado para el historial/tabla de posiciones)

// Funcion que obtiene todas las partidas del usuario autenticado (requiere JWT).
export async function getMyGameplays(token) {
  return request('/api/gameplays/my-gameplays', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Funcion que obtiene todos los usuarios (usado para construir una tabla de posiciones).
export async function getAllUsers(token) {
  return request('/api/users', {
    headers: { Authorization: `Bearer ${token}` },
  });
}
// ── Admin endpoints

export async function getAdminDashboard(token) {
  return request('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getAdminUsers(token) {
  return request('/api/admin/users', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function changeUserRole(token, userId, role) {
  return request(`/api/admin/users/${userId}/role`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ role }),
  });
}
