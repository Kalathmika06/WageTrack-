import { createContext, useContext, useState, useCallback } from 'react';
import { api } from './api';

const AuthCtx = createContext();
export const useAuth = () => useContext(AuthCtx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('wt_user') || 'null'));
  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('wt_token', data.token); localStorage.setItem('wt_user', JSON.stringify(data.user)); setUser(data.user);
  };
  const logout = () => { localStorage.clear(); setUser(null); };
  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>;
}

const ToastCtx = createContext();
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const notify = useCallback((msg, type = 'ok') => {
    const id = Math.random(); setItems((x) => [...x, { id, msg, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4500);
  }, []);
  return <ToastCtx.Provider value={notify}>{children}
    <div className="toasts" role="status">{items.map((t) => <div key={t.id} className={'toast ' + t.type}>{t.msg}</div>)}</div></ToastCtx.Provider>;
}

export const Modal = ({ title, onClose, children }) => (
  <div className="overlay" onMouseDown={onClose}><div className="modal" onMouseDown={(e) => e.stopPropagation()}>
    <header><h3>{title}</h3><button className="ghost" onClick={onClose} aria-label="Close">✕</button></header>{children}</div></div>
);
export const State = ({ loading, error, empty, children }) =>
  loading ? <div className="skeleton">Loading…</div> : error ? <div className="alert">{error}</div> : empty ? <div className="empty">{empty}</div> : children;
export const Page = ({ title, sub, actions, children }) => (
  <section><div className="page-head"><div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div><div className="row">{actions}</div></div>{children}</section>
);
