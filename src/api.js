import axios from 'axios';
import { useState, useEffect, useCallback } from 'react';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use((c) => { const t = localStorage.getItem('wt_token'); if (t) c.headers.Authorization = 'Bearer ' + t; return c; });
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && !location.pathname.includes('login')) { localStorage.clear(); location.href = '/login'; }
  return Promise.reject(e);
});
export const errMsg = (e) => e.response?.data?.message || e.message;
export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const todayStr = () => new Date().toISOString().slice(0, 10);

// small data hook: loading / error / reload
export function useFetch(url, params = {}, enabled = true) {
  const [state, set] = useState({ data: null, loading: enabled, error: '' });
  const key = JSON.stringify(params);
  const load = useCallback(() => {
    if (!enabled) return;
    set((s) => ({ ...s, loading: true, error: '' }));
    api.get(url, { params: JSON.parse(key) }).then((r) => set({ data: r.data, loading: false, error: '' }))
      .catch((e) => set({ data: null, loading: false, error: errMsg(e) }));
  }, [url, key, enabled]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

export async function downloadSlip(id, name) {
  const r = await api.get(`/payments/${id}/slip`, { responseType: 'blob' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(r.data); a.download = name + '.pdf'; a.click();
}
// mirrors the server rules for the live pay preview (server stays the authority)
export function dayPay(status, hours, wage, cfg) {
  if (!status || status === 'absent') return 0;
  const base = status === 'half-day' ? wage / 2 : wage;
  const h = hours === '' || hours == null ? cfg.standardHours : Number(hours);
  const ot = status === 'present' ? Math.max(0, h - cfg.standardHours) : 0;
  return base + ot * (wage / cfg.standardHours) * cfg.otMultiplier;
}
