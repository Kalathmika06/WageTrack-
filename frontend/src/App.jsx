import { Routes, Route, Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from './ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Workers from './pages/Workers';
import Worksites from './pages/Worksites';
import Attendance from './pages/Attendance';
import Payroll from './pages/Payroll';
import Payments from './pages/Payments';
import Reports from './pages/Reports';

const NAV = [['/', 'Dashboard', 'all'], ['/attendance', 'Attendance', 'all'], ['/workers', 'Workers', 'all'], ['/worksites', 'Worksites', 'all'],
  ['/payroll', 'Weekly payroll', 'admin'], ['/payments', 'Payments', 'admin'], ['/reports', 'Monthly report', 'admin']];

function Shell() {
  const { user, logout } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="shell">
      <aside>
        <div className="brand"><span className="mark">W</span>WageTrack</div>
        <nav>{NAV.filter(([, , r]) => r === 'all' || r === user.role).map(([to, label]) =>
          <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}</nav>
        <div className="who"><b>{user.name}</b><span>{user.role}</span><button className="ghost light" onClick={logout}>Log out</button></div>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}
const AdminOnly = ({ children }) => (useAuth().user?.role === 'admin' ? children : <Navigate to="/" replace />);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Shell />}>
        <Route index element={<Dashboard />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="workers" element={<Workers />} />
        <Route path="worksites" element={<Worksites />} />
        <Route path="payroll" element={<AdminOnly><Payroll /></AdminOnly>} />
        <Route path="payments" element={<AdminOnly><Payments /></AdminOnly>} />
        <Route path="reports" element={<AdminOnly><Reports /></AdminOnly>} />
      </Route>
    </Routes>
  );
}
