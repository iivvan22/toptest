const API_BASE_URL = 'http://localhost:8000'; // Укажите порт вашего Python-бэкенда

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...options.headers };

  // Добавляем токен авторизации, если он есть
  if (token) {
    headers['X-Auth-Token'] = token;
  }

  // Если отправляем не FormData (файлы), ставим JSON
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Если токен невалиден или отсутствует (код 403 по ТЗ) — редирект на логин
  if (response.status === 403) {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
    return;
  }

  const data = await response.json().catch(() => null);
  return { status: response.status, ok: response.ok, data };
}
