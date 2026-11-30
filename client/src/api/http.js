import axios from 'axios';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

export function parseError(e) {
  if (e.response) {
    const { data, status } = e.response;
    return { status, message: data?.message || `Ошибка сервера (${status})`, errors: data?.errors || [] };
  }
  return { status: 0, message: 'Не удалось связаться с сервером', errors: [] };
}

export default http;
