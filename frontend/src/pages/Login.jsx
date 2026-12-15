import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../ui';
import { errMsg } from '../api';

export default function Login() {
  const { user, login } = useAuth(); const nav = useNavigate();
  const [f, setF] = useState({ email: 'admin@wagetrack.in', password: 'admin123' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await login(f.email, f.password); nav('/'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <div className="login">
      <div className="login-art">
        <h1>Every day worked,<br />every rupee recorded.</h1>
        <div className="ledger">
          {[['Murugan', 'P', '₹700'], ['Selvi', '½', '₹250'], ['Karthik', 'P +2h', '₹1,000'], ['Lakshmi', 'A', '₹0']].map(([n, s, a]) =>
            <div key={n}><span>{n}</span><b>{s}</b><i>{a}</i></div>)}
        </div>
      </div>
      <form onSubmit={submit} className="login-form">
        <h2>Log in to WageTrack</h2>
        {err && <div className="alert">{err}</div>}
        <label>Email<input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} type="email" required /></label>
        <label>Password<input value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} type="password" required /></label>
        <button className="primary" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="muted small">Demo — admin: admin@wagetrack.in / admin123<br />supervisor: supervisor@wagetrack.in / super123</p>
      </form>
    </div>
  );
}
