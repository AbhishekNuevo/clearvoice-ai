import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

/**
 * Avoid calling loopback from production (e.g. Vercel on mobile) — that triggers
 * Chrome's "Apps on device" / Local Network Access permission prompt.
 */
export function isApiEnabled() {
  if (!API_BASE_URL) return false;

  try {
    const { hostname } = new URL(API_BASE_URL);
    const isLoopback = hostname === 'localhost' || hostname === '127.0.0.1';
    if (!isLoopback) return true;

    if (typeof window === 'undefined') return true;
    const pageHost = window.location.hostname;
    return pageHost === 'localhost' || pageHost === '127.0.0.1';
  } catch {
    return false;
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

export async function checkHealth() {
  if (!isApiEnabled()) return null;
  const { data } = await api.get('/health');
  return data;
}

export async function trackEvent({ event, durationMs, success }) {
  if (!isApiEnabled()) return;
  try {
    await api.post('/analytics', { event, durationMs, success });
  } catch {
    /* analytics is optional */
  }
}

export default api;
