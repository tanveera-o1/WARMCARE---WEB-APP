import { useState } from 'react';
import { MapPin, Loader2 } from 'lucide-react';
import { getOrgProfile, updateOrgProfile } from '../../services/store.js';

// NGOs and shelters set their name, area and map position here. The matching engine uses it for distance.
export default function OrgProfile({ user }) {
  const org = getOrgProfile(user);
  const [f, setF] = useState({ name: org?.name || user.name, area: org?.area || '', address: org?.address || '', phone: org?.phone || '', lat: org?.lat ?? '', lng: org?.lng ?? '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  function locate() {
    if (!navigator.geolocation) return setMsg('Your browser cannot share its location.');
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setF((x) => ({ ...x, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5) })); setBusy(false); },
      () => { setMsg('Could not get your location. Type the numbers instead.'); setBusy(false); });
  }
  function save(e) {
    e.preventDefault();
    const lat = Number(f.lat), lng = Number(f.lng);
    if (f.name.trim().length < 2) return setMsg('Enter your organisation name.');
    if (f.area.trim().length < 2) return setMsg('Enter your area or locality.');
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180 || f.lat === '' || f.lng === '') return setMsg('Set a valid map position, or tap "Use my location".');
    updateOrgProfile(user, { name: f.name.trim(), area: f.area.trim(), address: f.address.trim(), phone: f.phone.trim(), lat, lng });
    setMsg('Saved.');
  }
  const input = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm';
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl">Organisation profile</h1>
      <p className="mt-1 text-slate2">Donors and the matching engine use this to find you. Your map position decides which donations are "nearby".</p>
      <form onSubmit={save} className="card mt-6 space-y-4 p-6">
        <label className="block text-sm font-medium">Organisation name<input className={input} value={f.name} onChange={set('name')} /></label>
        <label className="block text-sm font-medium">Area / locality<input className={input} value={f.area} onChange={set('area')} /></label>
        <label className="block text-sm font-medium">Address<input className={input} value={f.address} onChange={set('address')} /></label>
        <label className="block text-sm font-medium">Phone<input className={input} value={f.phone} onChange={set('phone')} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">Latitude<input className={input} value={f.lat} onChange={set('lat')} inputMode="decimal" /></label>
          <label className="block text-sm font-medium">Longitude<input className={input} value={f.lng} onChange={set('lng')} inputMode="decimal" /></label>
        </div>
        <button type="button" onClick={locate} className="btn-ghost" disabled={busy}>{busy ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} />} Use my location</button>
        {msg && <p role="status" className="text-sm text-slate2">{msg}</p>}
        <button className="btn-primary w-full">Save profile</button>
      </form>
    </div>
  );
}
