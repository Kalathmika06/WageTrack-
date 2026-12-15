import { useState } from 'react';
import { useFetch, money, downloadSlip } from '../api';
import { Page, State, useToast } from '../ui';

export default function Payments() {
  const toast = useToast(); const [type, setType] = useState('');
  const { data, loading, error } = useFetch('/payments');
  const rows = data?.filter((p) => !type || p.type === type);
  return (
    <Page title="Payments" sub="Every wage and advance recorded, with a PDF slip for each."
      actions={<select value={type} onChange={(e) => setType(e.target.value)}><option value="">All</option><option value="wage">Wages</option><option value="advance">Advances</option></select>}>
      <State loading={loading} error={error} empty={rows?.length === 0 && 'No payments recorded yet. Record one from Weekly payroll.'}>
        <div className="table-wrap"><table><thead><tr><th>Slip</th><th>Date</th><th>Worker</th><th>Type</th><th>Week of</th><th>Method</th><th className="num">Amount</th><th /></tr></thead>
          <tbody>{rows?.map((p) => <tr key={p._id}><td>{p.slipNo}</td><td>{p.date}</td><td><b>{p.worker?.name}</b></td>
            <td><span className={'pill ' + p.type}>{p.type}</span></td><td>{p.weekStart}</td><td>{p.method}</td><td className="num">{money(p.amount)}</td>
            <td className="actions"><button className="ghost" onClick={() => downloadSlip(p._id, p.slipNo).catch(() => toast('Could not download slip', 'err'))}>Download slip</button></td></tr>)}</tbody></table></div>
      </State>
    </Page>
  );
}
