import { useState } from 'react';
import { api, useFetch, errMsg, money, todayStr, downloadSlip } from '../api';
import { Page, State, Modal, useToast } from '../ui';

export default function Payroll() {
  const toast = useToast();
  const [date, setDate] = useState(todayStr()); const [pay, setPay] = useState(null);
  const { data, loading, error, reload } = useFetch('/payroll/weekly', { date });
  const t = (k) => data?.rows.reduce((s, r) => s + r[k], 0) || 0;

  const submit = async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    try {
      const { data: p } = await api.post('/payments', { worker: pay.row.worker, type: pay.type, amount: Number(f.amount), method: f.method, note: f.note, weekDate: date });
      toast(`${pay.type === 'wage' ? 'Payment' : 'Advance'} of ${money(p.amount)} recorded · ${p.slipNo}`); setPay(null); reload();
      downloadSlip(p._id, p.slipNo).catch(() => {});
    } catch (x) { toast(errMsg(x), 'err'); }
  };
  return (
    <Page title="Weekly payroll" sub={data ? `Week of ${data.weekStart} to ${data.weekEnd}` : 'Wages due per worker'}
      actions={<input type="date" value={date} onChange={(e) => setDate(e.target.value)} />}>
      <State loading={loading} error={error} empty={data?.rows.length === 0 && 'No attendance or payments recorded for this week.'}>
        <div className="table-wrap"><table><thead><tr><th>Worker</th><th className="num">P / ½ / A</th><th className="num">OT hrs</th><th className="num">Base</th><th className="num">Overtime</th>
          <th className="num">Gross</th><th className="num">Advances</th><th className="num">Paid</th><th className="num">Due</th><th /></tr></thead>
          <tbody>{data?.rows.map((r) => <tr key={r.worker}><td><b>{r.name}</b></td><td className="num">{r.present} / {r.half} / {r.absent}</td><td className="num">{r.overtimeHours}</td>
            <td className="num">{money(r.basePay)}</td><td className="num">{money(r.overtimePay)}</td><td className="num">{money(r.gross)}</td>
            <td className="num">{money(r.advances)}</td><td className="num">{money(r.paid)}</td>
            <td className={'num due' + (r.due <= 0 ? ' zero' : '')}>{money(r.due)}</td>
            <td className="actions"><button className="primary sm" disabled={r.due <= 0} onClick={() => setPay({ row: r, type: 'wage' })}>Pay</button>
              <button className="ghost" onClick={() => setPay({ row: r, type: 'advance' })}>Advance</button></td></tr>)}</tbody>
          <tfoot><tr><td colSpan="5">Total</td><td className="num">{money(t('gross'))}</td><td className="num">{money(t('advances'))}</td><td className="num">{money(t('paid'))}</td><td className="num due">{money(t('due'))}</td><td /></tr></tfoot></table></div>
      </State>
      {pay && <Modal title={`${pay.type === 'wage' ? 'Pay wages' : 'Give advance'} · ${pay.row.name}`} onClose={() => setPay(null)}>
        <form onSubmit={submit} className="form">
          {pay.type === 'wage' && <p className="muted">Payable balance: <b>{money(pay.row.due)}</b></p>}
          <label>Amount (₹)<input name="amount" type="number" min="1" step="0.01" defaultValue={pay.type === 'wage' ? pay.row.due : ''} required /></label>
          <label>Method<select name="method"><option>cash</option><option>upi</option><option>bank</option></select></label>
          <label>Note<input name="note" placeholder="Optional" /></label>
          <button className="primary">Record {pay.type}</button></form></Modal>}
    </Page>
  );
}
