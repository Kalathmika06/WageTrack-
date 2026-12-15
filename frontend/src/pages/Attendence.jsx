import { useState, useEffect } from 'react';
import { api, useFetch, errMsg, money, todayStr, dayPay } from '../api';
import { Page, State, useToast } from '../ui';

const OPTS = [['present', 'P', 'Present'], ['half-day', '½', 'Half-day'], ['absent', 'A', 'Absent']];

function Row({ w, rec, site, date, geo, cfg }) {
  const toast = useToast();
  const [status, setStatus] = useState(rec?.status || ''); const [hours, setHours] = useState(rec?.hoursWorked ?? '');
  const [saved, setSaved] = useState(!!rec); const [busy, setBusy] = useState(false); const [dist, setDist] = useState(rec?.checkIn);
  const pay = dayPay(status, hours, w.dailyWage, cfg);
  const ot = status === 'present' && hours !== '' ? Math.max(0, hours - cfg.standardHours) : 0;

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/attendance', { worker: w._id, worksite: site, date, status, hoursWorked: hours === '' ? undefined : Number(hours), geo });
      setSaved(true); setDist(data.checkIn); toast(`${w.name} marked ${status}`);
    } catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  };
  return (
    <div className={'reg-row' + (saved ? ' saved' : '')}>
      <div className="who"><b>{w.name}</b><span className="muted small">{w.skill} · {money(w.dailyWage)}/day</span></div>
      <div className="seg" role="group" aria-label={`Attendance for ${w.name}`}>
        {OPTS.map(([v, l, t]) => <button key={v} title={t} aria-pressed={status === v} className={status === v ? 'on ' + v : ''}
          onClick={() => { setStatus(v); setSaved(false); if (v === 'absent') setHours(''); }}>{l}</button>)}</div>
      <label className="hrs">Hours<input type="number" min="0" max="24" step="0.5" value={hours} disabled={status === '' || status === 'absent'}
        placeholder={status === 'present' ? cfg.standardHours : ''} onChange={(e) => { setHours(e.target.value); setSaved(false); }} /></label>
      <div className="pay"><b>{status ? money(pay) : '—'}</b>{ot > 0 && <small>incl. {ot}h overtime</small>}{dist?.verified && <small className="ok">✓ {dist.distance} m from site</small>}</div>
      <button className="primary sm" disabled={!status || busy || saved} onClick={save}>{saved ? 'Saved' : busy ? '…' : 'Save'}</button>
    </div>
  );
}

export default function Attendance() {
  const toast = useToast();
  const cfg = useFetch('/config').data;
  const sites = useFetch('/worksites', { active: true });
  const [site, setSite] = useState(''); const [date, setDate] = useState(todayStr()); const [geo, setGeo] = useState(null);
  useEffect(() => { if (!site && sites.data?.length) setSite(sites.data[0]._id); }, [sites.data, site]);
  const workers = useFetch('/workers', { active: true, worksite: site }, !!site);
  const att = useFetch('/attendance', { worksite: site, date }, !!site);

  const checkIn = () => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition((p) => { setGeo({ lat: p.coords.latitude, lng: p.coords.longitude }); toast('Location captured for check-in'); },
      () => toast('Could not read location. Allow location access and try again', 'err'), { enableHighAccuracy: true })
    : toast('This device does not support location', 'err');
  const byWorker = Object.fromEntries((att.data || []).map((a) => [a.worker._id, a]));

  return (
    <Page title="Daily attendance" sub="Mark each worker, log the hours worked, and check in with location."
      actions={<><select value={site} onChange={(e) => setSite(e.target.value)}>{sites.data?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
        <input type="date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value)} /></>}>
      <div className={'geo' + (geo ? ' on' : '')}><span>{geo ? `Checked in at ${geo.lat.toFixed(4)}, ${geo.lng.toFixed(4)}` : 'No location attached. Check in so each entry is geo-tagged.'}</span>
        <button className="ghost" onClick={checkIn}>{geo ? 'Refresh location' : 'Check in with location'}</button></div>
      {cfg && <p className="rule muted small">Standard day {cfg.standardHours} h. Overtime counts only beyond that, at {cfg.otMultiplier}×. Half-day pays exactly 50%.</p>}
      <State loading={workers.loading || att.loading || !cfg} error={workers.error || att.error} empty={workers.data?.length === 0 && 'No active workers are assigned to this worksite. Assign them on the Workers page.'}>
        <div className="register">{cfg && workers.data?.map((w) =>
          <Row key={w._id + date + (byWorker[w._id]?.updatedAt || '')} w={w} rec={byWorker[w._id]} site={site} date={date} geo={geo} cfg={cfg} />)}</div>
      </State>
    </Page>
  );
}
