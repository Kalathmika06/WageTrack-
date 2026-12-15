import { useState } from 'react';
import { api, useFetch, errMsg, money } from '../api';
import { Page, State, Modal, useAuth, useToast } from '../ui';

const SKILLS = ['mason', 'helper', 'carpenter', 'farm-hand', 'driver', 'other'];
export default function Workers() {
  const isAdmin = useAuth().user.role === 'admin'; const toast = useToast();
  const [q, setQ] = useState(''); const [edit, setEdit] = useState(null);
  const { data, loading, error, reload } = useFetch('/workers', { active: true, q });
  const sites = useFetch('/worksites', { active: true });

  const save = async (e) => {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.target)); b.dailyWage = Number(b.dailyWage); if (!b.worksite) delete b.worksite;
    try { edit._id ? await api.put('/workers/' + edit._id, b) : await api.post('/workers', b);
      toast(edit._id ? 'Worker updated' : 'Worker added'); setEdit(null); reload(); } catch (x) { toast(errMsg(x), 'err'); }
  };
  const remove = async (w) => {
    if (!confirm(`Deactivate ${w.name}? Payment history is kept.`)) return;
    try { await api.delete('/workers/' + w._id); toast('Worker deactivated'); reload(); } catch (x) { toast(errMsg(x), 'err'); }
  };
  return (
    <Page title="Workers" sub="Everyone on the register, with their standard daily wage."
      actions={<><input className="search" placeholder="Search name" value={q} onChange={(e) => setQ(e.target.value)} />
        {isAdmin && <button className="primary" onClick={() => setEdit({})}>Add worker</button>}</>}>
      <State loading={loading} error={error} empty={data?.length === 0 && 'No workers found. Add the first worker to start the register.'}>
        <div className="table-wrap"><table><thead><tr><th>Name</th><th>Skill</th><th>Worksite</th><th>Phone</th><th className="num">Daily wage</th>{isAdmin && <th />}</tr></thead>
          <tbody>{data?.map((w) => <tr key={w._id}><td><b>{w.name}</b></td><td>{w.skill}</td><td>{w.worksite?.name || '—'}</td><td>{w.phone || '—'}</td>
            <td className="num">{money(w.dailyWage)}</td>
            {isAdmin && <td className="actions"><button className="ghost" onClick={() => setEdit(w)}>Edit</button><button className="ghost danger" onClick={() => remove(w)}>Deactivate</button></td>}</tr>)}</tbody></table></div>
      </State>
      {edit && <Modal title={edit._id ? 'Edit worker' : 'Add worker'} onClose={() => setEdit(null)}>
        <form onSubmit={save} className="form">
          <label>Name<input name="name" defaultValue={edit.name} required /></label>
          <label>Phone<input name="phone" defaultValue={edit.phone} /></label>
          <label>Skill<select name="skill" defaultValue={edit.skill || 'helper'}>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>Daily wage (₹)<input name="dailyWage" type="number" min="1" defaultValue={edit.dailyWage} required /></label>
          <label>Worksite<select name="worksite" defaultValue={edit.worksite?._id || ''}><option value="">Unassigned</option>
            {sites.data?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
          <button className="primary">Save worker</button></form></Modal>}
    </Page>
  );
}
