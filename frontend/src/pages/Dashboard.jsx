import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useFetch, money } from '../api';
import { Page, State, useAuth } from '../ui';

export default function Dashboard() {
  const { user } = useAuth();
  const { data: d, loading, error } = useFetch('/reports/dashboard');
  return (
    <Page title={`Good day, ${user.name.split(' ')[0]}`} sub="Where the sites and the wages stand today.">
      <State loading={loading} error={error}>{d && <>
        <div className="stats">
          <div className="stat"><span>Present today</span><b>{d.presentToday}</b><small>of {d.workers} active workers</small></div>
          <div className="stat"><span>Worksites</span><b>{d.sites}</b><small>active</small></div>
          <div className="stat"><span>Earned this week</span><b className="gold">{money(d.weekGross)}</b><small>base + overtime</small></div>
          {user.role === 'admin' && <div className="stat"><span>Still to pay this week</span><b>{money(d.weekDue)}</b><small>after advances</small></div>}
        </div>
        <div className="panel"><h3>Wage cost, last 7 days</h3>
          {d.daily.length === 0 ? <div className="empty">No attendance marked yet. Start on the Attendance page.</div> :
            <ResponsiveContainer width="100%" height={260}><BarChart data={d.daily.map((x) => ({ ...x, day: x.date.slice(5) }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="day" /><YAxis tickFormatter={(v) => '₹' + v} width={70} />
              <Tooltip formatter={(v, n) => (n === 'cost' ? money(v) : v)} /><Bar dataKey="cost" fill="#0f5c4d" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>}
        </div></>}
      </State>
    </Page>
  );
}
