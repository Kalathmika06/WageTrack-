import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useFetch, money } from '../api';
import { Page, State } from '../ui';

export default function Reports() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const { data, loading, error } = useFetch('/reports/monthly', { month });
  const csv = () => {
    const h = 'Worker,Present,Half,OT hours,Gross,Advances,Paid,Due\n';
    const b = data.rows.map((r) => [r.name, r.present, r.half, r.overtimeHours, r.gross, r.advances, r.paid, r.due].join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([h + b], { type: 'text/csv' })); a.download = `payout-${month}.csv`; a.click();
  };
  return (
    <Page title="Monthly payout report" sub="Earned, advanced and paid per worker."
      actions={<><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /><button className="ghost" disabled={!data?.rows.length} onClick={csv}>Export CSV</button></>}>
      <State loading={loading} error={error} empty={data?.rows.length === 0 && 'No activity in this month.'}>{data && <>
        <div className="stats">{[['Gross wages', data.totals.gross], ['Advances', data.totals.advances], ['Wages paid', data.totals.paid], ['Balance due', data.totals.due]]
          .map(([l, v]) => <div className="stat" key={l}><span>{l}</span><b>{money(v)}</b></div>)}</div>
        <div className="panel"><ResponsiveContainer width="100%" height={280}><BarChart data={data.rows}><CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" /><YAxis width={70} tickFormatter={(v) => '₹' + v} /><Tooltip formatter={money} /><Legend />
          <Bar dataKey="gross" name="Gross" fill="#0f5c4d" radius={[4, 4, 0, 0]} /><Bar dataKey="paid" name="Paid" fill="#e8a317" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        <div className="table-wrap"><table><thead><tr><th>Worker</th><th className="num">Days</th><th className="num">OT hrs</th><th className="num">Gross</th><th className="num">Advances</th><th className="num">Paid</th><th className="num">Due</th></tr></thead>
          <tbody>{data.rows.map((r) => <tr key={r.worker}><td><b>{r.name}</b></td><td className="num">{r.present + r.half / 2}</td><td className="num">{r.overtimeHours}</td><td className="num">{money(r.gross)}</td>
            <td className="num">{money(r.advances)}</td><td className="num">{money(r.paid)}</td><td className="num due">{money(r.due)}</td></tr>)}</tbody></table></div></>}
      </State>
    </Page>
  );
}
