import { useState } from 'react';
import { api, useFetch, errMsg } from '../api';
import { Page, State, Modal, useAuth, useToast } from '../ui';

export default function Worksites() {
  const isAdmin = useAuth().user.role === 'admin'; const toast = useToast();
  const { data, loading, error, reload } = useFetch('/worksites', { active: true });
  const [edit, setEdit] = useState(null); const [geo, setGeo] = useState(null);

  const locate = () => navigator.geolocation.getCurrentPosition(
    (p) => setGeo({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }), () => toast('Location blocked. Allow location access in the browser', 'err'));
  const open = (s) => { setEdit(s); setGeo(s.geo?.lat != null ? s.geo : null); };
  const save = async (e) => {
    e.preventDefault(); const b = Object.fromEntries(new FormData(e.target)); b.radiusMeters = Number(b.radiusMeters); if (geo) b.geo = geo;
    try { edit._id ? await api.put('/worksites/' + edit._id, b) : await api.post('/worksites', b);
      toast('Worksite saved'); setEdit(null); reload(); } catch (x) { toast(errMsg(x), 'err'); }
  };
  return (
    <Page title="Worksites" sub="Workers check in within the radius set for each site." actions={isAdmin && <button className="primary" onClick={() => open({})}>Add worksite</button>}>
      <State loading={loading} error={error} empty={data?.length === 0 && 'No worksites yet. Add one to start marking attendance.'}>
        <div className="cards">{data?.map((s) => <article className="card" key={s._id}>
          <h3>{s.name}</h3><p className="muted">{s.type} · {s.address || 'No address'}</p>
          <p className="pill">{s.geo?.lat != null ? `Geofence ${s.radiusMeters} m` : 'No geofence set'}</p>
          {isAdmin && <button className="ghost" onClick={() => open(s)}>Edit</button>}</article>)}</div>
      </State>
      {edit && <Modal title={edit._id ? 'Edit worksite' : 'Add worksite'} onClose={() => setEdit(null)}>
        <form onSubmit={save} className="form">
          <label>Name<input name="name" defaultValue={edit.name} required /></label>
          <label>Type<select name="type" defaultValue={edit.type || 'construction'}><option>construction</option><option>farm</option><option>other</option></select></label>
          <label>Address<input name="address" defaultValue={edit.address} /></label>
          <label>Check-in radius (metres)<input name="radiusMeters" type="number" min="20" defaultValue={edit.radiusMeters || 300} /></label>
          <div className="row"><button type="button" className="ghost" onClick={locate}>Use my current location</button>
            <span className="muted small">{geo ? `${geo.lat}, ${geo.lng}` : 'Not set'}</span></div>
          <button className="primary">Save worksite</button></form></Modal>}
    </Page>
  );
}
