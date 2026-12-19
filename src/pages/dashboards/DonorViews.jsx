import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Package, Clock, CheckCircle2, HeartHandshake, MapPin, ArrowRight, Plus, Minus,
  AlertTriangle, LocateFixed, Check,
} from 'lucide-react';
import StatCard from '../../components/ui/StatCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import DonationTimeline from '../../components/ui/DonationTimeline.jsx';
import PhotoPicker from '../../components/ui/PhotoPicker.jsx';
import IssueModal from '../../components/ui/IssueModal.jsx';
import LiveNeedsMap from '../../components/ui/LiveNeedsMap.jsx';
import {
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  MAX_DONATION_DISTANCE_KM,
  STATUS_META,
  URGENCY_META,
  distanceKm,
  findNearestPartner,
  formatItemsSummary,
  formatShortDate,
  totalItemsCount,
} from '../../config/catalog.js';
import { resolvePincode } from '../../utils/geocode.js';
import {
  createDonation,
  listDonorDonations,
  listNearbyNeeds,
  listShelters,
} from '../../services/store.js';

export function DonorOverview({ user }) {
  const donations = listDonorDonations(user.id);
  const { requirements } = listNearbyNeeds();
  const inProgress = donations.filter((d) => !['CONFIRMED', 'DECLINED'].includes(d.status)).length;
  const delivered = donations.filter((d) => d.status === 'CONFIRMED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Overview</h1>
          <p className="mt-1 text-slate2">Your giving at a glance</p>
        </div>
        <Link to="/app/donor/donate" className="btn-primary">
          <HeartHandshake size={16} /> Donate winter items
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Donations made" value={donations.length} icon={Package} tone="frost" />
        <StatCard label="In progress" value={inProgress} icon={Clock} tone="teal" />
        <StatCard label="Delivered" value={delivered} icon={CheckCircle2} tone="ember" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Recent donations</h2>
            <Link to="/app/donor/history" className="text-xs font-medium text-teal2-600 hover:underline">View all</Link>
          </div>
          {donations.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No donations yet"
              text="List blankets, jackets, or sweaters and follow every step to delivery."
              action={<Link to="/app/donor/donate" className="btn-primary">Make your first donation</Link>}
            />
          ) : (
            <ul className="space-y-3">
              {donations.slice(0, 4).map((d) => {
                const meta = STATUS_META[d.status] || STATUS_META.SUBMITTED;
                return (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper/40 p-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{d.id} · {formatItemsSummary(d.items)}</p>
                      <p className="text-xs text-slate2">
                        {d.shelterName ? `For ${d.shelterName}` : 'Awaiting shelter match'} · {formatShortDate(d.createdAt)}
                      </p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Urgent shelter needs</h2>
            <Link to="/app/donor/nearby" className="text-xs font-medium text-teal2-600 hover:underline">Explore needs</Link>
          </div>
          <ul className="space-y-3">
            {requirements.slice(0, 4).map((r) => {
              const gap = Math.max(0, r.qtyNeeded - r.qtyFulfilled);
              const u = URGENCY_META[r.urgency];
              return (
                <li key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper/40 p-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{gap} {r.category} needed</p>
                    <p className="text-xs text-slate2">{r.shelterName} · {r.area}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={u.tone}>{u.label}</Badge>
                    <Link
                      to="/app/donor/donate"
                      state={{ prefillCategory: r.category, prefillShelterId: r.shelterId }}
                      className="text-xs font-medium text-teal2-600 hover:underline"
                    >
                      Donate
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

export function DonorDonate({ user }) {
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state || {};
  const { shelters, ngos, campaigns } = listNearbyNeeds();

  const [quantities, setQuantities] = useState(() => {
    const base = Object.fromEntries(ITEM_CATEGORIES.map((c) => [c, 0]));
    if (prefill.prefillCategory && base[prefill.prefillCategory] !== undefined) {
      base[prefill.prefillCategory] = 5;
    } else {
      base.Blankets = 5;
    }
    return base;
  });
  const [condition, setCondition] = useState('GENTLY_USED');
  const [handoff, setHandoff] = useState('PICKUP');
  const [pincode, setPincode] = useState('');
  const [coords, setCoords] = useState(null);
  const [checkingLoc, setCheckingLoc] = useState(false);
  const [locError, setLocError] = useState('');
  const [address, setAddress] = useState(user.area && user.area !== 'City Center' ? `${user.area}, Bengaluru` : '');
  const [pickupWindow, setPickupWindow] = useState('Tomorrow, 10:00 AM – 1:00 PM');
  const [preferredShelterId, setPreferredShelterId] = useState(prefill.prefillShelterId || '');
  const [campaignId, setCampaignId] = useState(prefill.prefillCampaignId || '');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [error, setError] = useState('');

  const total = Object.values(quantities).reduce((s, n) => s + Number(n || 0), 0);
  const nearest = coords ? findNearestPartner(coords, shelters, ngos) : null;
  const outOfRange = Boolean(nearest && nearest.km > MAX_DONATION_DISTANCE_KM);
  const chosenShelter = preferredShelterId ? shelters.find((s) => s.id === preferredShelterId) : null;
  const chosenShelterKm = coords && chosenShelter ? distanceKm(coords, chosenShelter) : null;
  const chosenTooFar = Boolean(chosenShelterKm != null && chosenShelterKm > MAX_DONATION_DISTANCE_KM);

  const adjust = (cat, delta) => {
    setQuantities((prev) => ({ ...prev, [cat]: Math.max(0, (prev[cat] || 0) + delta) }));
  };

  async function checkPincode(codeOverride) {
    const code = (codeOverride ?? pincode).trim();
    if (!code) return;
    setCheckingLoc(true);
    setLocError('');
    setError('');
    try {
      const resolved = await resolvePincode(code);
      setCoords(resolved);
      if (!address.trim() && resolved.label) setAddress(resolved.label);
    } catch (err) {
      setCoords(null);
      setLocError(err.message);
    } finally {
      setCheckingLoc(false);
    }
  }

  useEffect(() => {
    const trimmed = pincode.trim();
    if (/^\d{6}$/.test(trimmed)) {
      checkPincode(trimmed);
    }
  }, [pincode]);

  function useLiveGps() {
    if (!navigator.geolocation) {
      setLocError('Browser GPS is not available. Enter your pincode instead.');
      return;
    }
    setCheckingLoc(true);
    setLocError('');
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your live GPS location',
        });
        setCheckingLoc(false);
      },
      () => {
        setLocError('Location permission denied. Enter your pincode to check distance.');
        setCheckingLoc(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (total <= 0) return setError('Add at least 1 winter item to donate.');
    if (!address.trim()) return setError('Please enter a pickup address or drop-off location.');

    let activeCoords = coords;
    if (!activeCoords && pincode.trim()) {
      try {
        activeCoords = await resolvePincode(pincode.trim());
        setCoords(activeCoords);
      } catch (err) {
        return setError(err.message);
      }
    }

    if (!activeCoords) {
      return setError(`Enter a valid pincode or use live GPS so we can verify you are within ${MAX_DONATION_DISTANCE_KM} km of a shelter or NGO.`);
    }

    const checkNearest = findNearestPartner(activeCoords, shelters, ngos);
    if (checkNearest && checkNearest.km > MAX_DONATION_DISTANCE_KM) {
      return setError(
        `Distance is long (${checkNearest.km} km to nearest ${checkNearest.kind.toLowerCase()} ${checkNearest.name}). We cannot accept parcels beyond ${MAX_DONATION_DISTANCE_KM} km.`
      );
    }

    if (chosenShelter && distanceKm(activeCoords, chosenShelter) > MAX_DONATION_DISTANCE_KM) {
      return setError(
        `${chosenShelter.name} is ${distanceKm(activeCoords, chosenShelter)} km away (exceeds ${MAX_DONATION_DISTANCE_KM} km). Choose a closer shelter or Smart Matching.`
      );
    }

    const items = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([category, qty]) => ({ category, qty }));

    try {
      createDonation(user, {
        items,
        condition,
        handoff,
        pincode,
        lat: activeCoords.lat,
        lng: activeCoords.lng,
        address,
        pickupWindow,
        preferredShelterId,
        campaignId,
        notes,
        photoUrl,
      });
      navigate('/app/donor/history');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl">Donate items</h1>
        <p className="mt-1 text-slate2">List clean, usable winter essentials. An NGO will review and match them to a shelter.</p>
      </div>

      <form onSubmit={submit} className="card space-y-6 p-6">
        <div>
          <label className="mb-2 block text-sm font-medium text-ink">Select quantities ({total} items total)</label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ITEM_CATEGORIES.map((cat) => (
              <div key={cat} className="flex items-center justify-between rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                <span className="text-sm font-medium text-ink">{cat}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease ${cat}`}
                    onClick={() => adjust(cat, -1)}
                    className="grid h-7 w-7 place-items-center rounded-md border border-line bg-white hover:bg-frost-50"
                  >
                    <Minus size={13} />
                  </button>
                  <input
                    type="number"
                    min="0"
                    aria-label={`${cat} quantity`}
                    value={quantities[cat]}
                    onChange={(e) => setQuantities((p) => ({ ...p, [cat]: Math.max(0, Number(e.target.value) || 0) }))}
                    className="w-12 rounded border border-line bg-white py-0.5 text-center text-sm"
                  />
                  <button
                    type="button"
                    aria-label={`Increase ${cat}`}
                    onClick={() => adjust(cat, 1)}
                    className="grid h-7 w-7 place-items-center rounded-md border border-line bg-white hover:bg-frost-50"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-ink">Condition</span>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm"
            >
              {ITEM_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-medium text-ink">Handoff method</span>
            <select
              value={handoff}
              onChange={(e) => setHandoff(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm"
            >
              <option value="PICKUP">Doorstep pickup by volunteer</option>
              <option value="DROP_OFF">Drop off at NGO hub</option>
            </select>
          </label>
        </div>

        <div className="space-y-3 rounded-xl border border-line bg-paper/50 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[180px] flex-1 text-sm">
              <span className="font-medium text-ink">Pincode / Postal code (50 km service check)</span>
              <input
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g., 560038"
                className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm"
              />
            </label>
            <button
              type="button"
              onClick={() => checkPincode()}
              disabled={checkingLoc || !pincode.trim()}
              className="btn-ghost text-xs"
            >
              {checkingLoc ? 'Checking…' : 'Check pincode'}
            </button>
            <button type="button" onClick={useLiveGps} disabled={checkingLoc} className="btn-ghost text-xs">
              <LocateFixed size={14} /> Use live GPS
            </button>
          </div>

          {locError && <p className="text-xs text-ember-600">{locError}</p>}

          {nearest && (
            <div
              role={outOfRange ? 'alert' : 'status'}
              className={`flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs ${
                outOfRange
                  ? 'border border-ember-500/40 bg-ember-50 text-ember-600'
                  : 'border border-teal2-500/30 bg-teal2-50 text-teal2-600'
              }`}
            >
              {outOfRange ? <AlertTriangle size={15} className="mt-0.5 shrink-0" /> : <Check size={15} className="mt-0.5 shrink-0" />}
              <div>
                <p className="font-medium">
                  {outOfRange
                    ? `Distance is too long (${nearest.km} km to nearest ${nearest.kind.toLowerCase()} ${nearest.name}).`
                    : `Within ${MAX_DONATION_DISTANCE_KM} km range — nearest ${nearest.kind.toLowerCase()}: ${nearest.name} (${nearest.km} km away).`}
                </p>
                <p className="mt-0.5 opacity-90">
                  {outOfRange
                    ? `Parcels can only be accepted within ${MAX_DONATION_DISTANCE_KM} km of a verified shelter or NGO. Please check Nearby needs or enter a closer location.`
                    : `Detected location: ${coords.label}`}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-ink">{handoff === 'PICKUP' ? 'Pickup address' : 'Drop-off hub'}</span>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, neighborhood, landmark"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm"
            />
          </label>

          {handoff === 'PICKUP' && (
            <label className="block text-sm">
              <span className="font-medium text-ink">Preferred pickup window</span>
              <input
                value={pickupWindow}
                onChange={(e) => setPickupWindow(e.target.value)}
                className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm"
              />
            </label>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-ink">Preferred shelter (optional)</span>
            <select
              value={preferredShelterId}
              onChange={(e) => setPreferredShelterId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm"
            >
              <option value="">Let Smart Matching pick best shelter</option>
              {shelters.map((s) => {
                const kmLabel = coords ? ` · ${distanceKm(coords, s)} km` : '';
                return <option key={s.id} value={s.id}>{s.name} ({s.area}{kmLabel})</option>;
              })}
            </select>
            {chosenTooFar && (
              <span className="mt-1 block text-xs text-ember-600">
                Selected shelter is {chosenShelterKm} km away (over {MAX_DONATION_DISTANCE_KM} km).
              </span>
            )}
          </label>

          <label className="block text-sm">
            <span className="font-medium text-ink">Campaign (optional)</span>
            <select
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm"
            >
              <option value="">General winter relief</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
        </div>

        <PhotoPicker label="Item photo (optional)" value={photoUrl} onChange={setPhotoUrl} />

        <label className="block text-sm">
          <span className="font-medium text-ink">Notes for NGO or volunteer (optional)</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Packed in 2 boxes, call on arrival"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
          />
        </label>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-ember-500/40 bg-ember-50 px-3 py-2.5 text-sm text-ember-600">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Link to="/app/donor" className="btn-ghost">Cancel</Link>
          <button type="submit" className="btn-primary">Submit donation <ArrowRight size={15} /></button>
        </div>
      </form>
    </div>
  );
}

export function DonorHistory({ user }) {
  const donations = listDonorDonations(user.id);
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [issueTarget, setIssueTarget] = useState(null);

  const visible = filter === 'ALL' ? donations : donations.filter((d) => d.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">My donations</h1>
          <p className="mt-1 text-slate2">Follow each donation from submission to shelter confirmation.</p>
        </div>
        <select
          aria-label="Filter donations by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All statuses</option>
          {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No donations matching this filter"
          text="Create a donation to track its journey in real time."
          action={<Link to="/app/donor/donate" className="btn-primary">Donate items</Link>}
        />
      ) : (
        <div className="space-y-3">
          {visible.map((d) => {
            const meta = STATUS_META[d.status] || STATUS_META.SUBMITTED;
            return (
              <div key={d.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-ink">{d.id}</span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="text-sm text-ink">{formatItemsSummary(d.items)} ({totalItemsCount(d.items)} total)</p>
                  <p className="text-xs text-slate2">
                    {d.shelterName ? `Shelter: ${d.shelterName}` : 'Matching in progress'} · Submitted {formatShortDate(d.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setIssueTarget(d.id)} className="btn-ghost text-xs">
                    <AlertTriangle size={14} /> Report issue
                  </button>
                  <button onClick={() => setSelected(d)} className="btn-primary text-xs">Track timeline</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Donation journey">
        <DonationTimeline donation={selected} />
      </Modal>
      <IssueModal open={Boolean(issueTarget)} onClose={() => setIssueTarget(null)} user={user} donationId={issueTarget} />
    </div>
  );
}

export function DonorNearbyNeeds() {
  const { shelters, ngos, requirements, campaigns } = listNearbyNeeds();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">Nearby needs</h1>
        <p className="mt-1 text-slate2">Track distance from your live location to verified shelters and NGO drop-off hubs.</p>
      </div>

      <LiveNeedsMap shelters={shelters} ngos={ngos} requirements={requirements} />

      <section className="space-y-4">
        <h2 className="text-xl">Shelter requirements</h2>
        {requirements.length === 0 ? (
          <EmptyState icon={MapPin} title="All shelter needs fulfilled" text="Check back soon for new winter requests." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {requirements.map((r) => {
              const u = URGENCY_META[r.urgency];
              const pct = Math.min(100, Math.round((r.qtyFulfilled / r.qtyNeeded) * 100));
              const gap = Math.max(0, r.qtyNeeded - r.qtyFulfilled);
              return (
                <div key={r.id} className="card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate2">{r.shelterName} · {r.area}</span>
                      <Badge tone={u.tone}>{u.label}</Badge>
                    </div>
                    <h3 className="mt-2 text-xl">{gap} {r.category} still needed</h3>
                    <p className="mt-1 text-sm text-slate2">{r.notes || 'Clean winter essentials needed.'}</p>
                    <div className="mt-4">
                      <div className="mb-1 flex justify-between text-xs text-slate2">
                        <span>{r.qtyFulfilled} of {r.qtyNeeded} fulfilled</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-frost-100">
                        <div className="h-full rounded-full bg-teal2-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Link
                      to="/app/donor/donate"
                      state={{ prefillCategory: r.category, prefillShelterId: r.shelterId }}
                      className="btn-primary text-xs"
                    >
                      Donate {r.category.toLowerCase()} <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl">Active NGO campaigns</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {campaigns.map((c) => {
            const pct = Math.min(100, Math.round((c.collectedItems / c.targetItems) * 100));
            return (
              <div key={c.id} className="card p-5">
                <p className="text-xs text-slate2">{c.ngoName} · Ends {formatShortDate(c.deadline)}</p>
                <h3 className="mt-1 text-xl">{c.title}</h3>
                <p className="mt-1 text-sm text-slate2">{c.description}</p>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-slate2">
                    <span>{c.collectedItems} / {c.targetItems} items</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-frost-100">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Link to="/app/donor/donate" state={{ prefillCampaignId: c.id }} className="btn-ghost text-xs">
                    Contribute to drive <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
