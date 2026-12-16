import { apiUrl } from '../config.js';

export function getApiBase() {
  return String(apiUrl || '').replace(/\/+$/, '');
}

export async function apiRequest(path, options = {}) {
  const url = `${getApiBase()}${path}`;
  const headers = { ...(options.headers || {}) };

  const fetchOptions = {
    ...options,
    headers,
    credentials: 'include'
  };

  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    fetchOptions.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (networkErr) {
    const err = new Error('We cannot reach the server right now. Please try again in a minute.');
    err.isNetworkError = true;
    err.cause = networkErr;
    throw err;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || (data && data.success === false)) {
    const message = (data && data.message) || `Request failed (${response.status}).`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const apiGet = (path) => apiRequest(path, { method: 'GET' });
export const apiPost = (path, body) => apiRequest(path, { method: 'POST', body });
export const apiPut = (path, body) => apiRequest(path, { method: 'PUT', body });
export const apiDelete = (path) => apiRequest(path, { method: 'DELETE' });
