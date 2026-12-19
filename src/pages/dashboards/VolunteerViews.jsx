import { useState } from 'react';
import { Package, Truck, CheckCircle2, MapPin, AlertTriangle } from 'lucide-react';
import StatCard from '../../components/ui/StatCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import PhotoPicker from '../../components/ui/PhotoPicker.jsx';
import IssueModal from '../../components/ui/IssueModal.jsx';
import { STATUS_META, formatItemsSummary, formatShortDate } from '../../config/catalog.js';
import {
  claimPickup,
  listAvailablePickups,
  listVolunteerTasks,
  markVolunteerDelivered,
} from '../../services/store.js';

export function VolunteerOverview({ user }) {
  const available = listAvailablePickups();
  const mine = listVolunteerTasks(user.id);
  const active = mine.filter((d) => d.status === 'PICKED_UP' || d.status === 'DELIVERED');
  const completed = mine.filter((d) => d.status === 'CONFIRMED');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Overview</h1>
        <p className="mt-1 text-slate2">Pickups and deliveries</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Pickups near you" value={available.length} icon={Package} tone="frost" />
        <StatCard label="My active tasks" value={active.length} icon={Truck} tone="teal" />
        <StatCard label="Completed" value={completed.length} icon={CheckCircle2} tone="ember" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-lg">Ready to claim</h2>
          {available.length === 0 ? (
            <p className="text-sm text-slate2">No unclaimed pickups right now.</p>
          ) : (
            <ul className="space-y-3">
              {available.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper/40 p-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{d.id} · {formatItemsSummary(d.items)}</p>
                    <p className="text-xs text-slate2">{d.address} → {d.shelterName}</p>
                  </div>
                  <button onClick={() => claimPickup(user, d.id)} className="btn-primary text-xs">Claim pickup</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-3 text-lg">Your active tasks</h2>
          {active.length === 0 ? (
            <p className="text-sm text-slate2">You have no active deliveries.</p>
          ) : (
            <ul className="space-y-3">
              {active.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper/40 p-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{d.id} → {d.shelterName}</p>
                    <p className="text-xs text-slate2">{formatItemsSummary(d.items)}</p>
                  </div>
                  <Badge tone={STATUS_META[d.status].tone}>{STATUS_META[d.status].label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function VolunteerAvailable({ user }) {
  const available = listAvailablePickups();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Available pickups</h1>
        <p className="mt-1 text-slate2">Claim one pickup at a time to prevent double-booking.</p>
      </div>

      {available.length === 0 ? (
        <EmptyState icon={Package} title="No pickups waiting" text="When an NGO allocates a donation to a shelter, it will appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {available.map((d) => (
            <div key={d.id} className="card flex flex-col justify-between p-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg text-ink">{d.id}</span>
                  <Badge tone="frost">{d.pickupWindow || 'Flexible'}</Badge>
                </div>
                <p className="text-sm font-medium text-ink">{formatItemsSummary(d.items)}</p>
                <div className="space-y-1 text-xs text-slate2">
                  <p className="flex items-center gap-1.5"><MapPin size={13} /> Pickup: {d.address} ({d.donorName})</p>
                  <p className="flex items-center gap-1.5"><Truck size={13} /> Drop-off: {d.shelterName} ({d.shelterArea})</p>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button onClick={() => claimPickup(user, d.id)} className="btn-primary text-xs">
                  Claim &amp; start pickup
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VolunteerTasks({ user, mode = 'active' }) {
  const all = listVolunteerTasks(user.id);
  const items = mode === 'completed'
    ? all.filter((d) => d.status === 'CONFIRMED')
    : all.filter((d) => d.status === 'PICKED_UP' || d.status === 'DELIVERED');

  const [deliverTarget, setDeliverTarget] = useState(null);
  const [proofPhoto, setProofPhoto] = useState('');
  const [note, setNote] = useState('');
  const [issueTarget, setIssueTarget] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">{mode === 'completed' ? 'Completed' : 'My tasks'}</h1>
        <p className="mt-1 text-slate2">
          {mode === 'completed'
            ? 'Deliveries confirmed by shelters.'
            : 'Deliver items to the assigned shelter and attach photo proof.'}
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={mode === 'completed' ? CheckCircle2 : Truck}
          title={mode === 'completed' ? 'No completed deliveries yet' : 'No active tasks'}
          text={mode === 'completed' ? 'Completed deliveries will appear here once shelters confirm receipt.' : 'Claim an available pickup to get started.'}
        />
      ) : (
        <div className="space-y-3">
          {items.map((d) => {
            const meta = STATUS_META[d.status];
            return (
              <div key={d.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg">{d.id}</span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="text-sm text-ink">{formatItemsSummary(d.items)}</p>
                  <p className="text-xs text-slate2">
                    From {d.address} → {d.shelterName} · Updated {formatShortDate(d.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {mode === 'active' && (
                    <button onClick={() => setIssueTarget(d.id)} className="btn-ghost text-xs">
                      <AlertTriangle size={14} /> Issue
                    </button>
                  )}
                  {d.status === 'PICKED_UP' && (
                    <button
                      onClick={() => { setDeliverTarget(d); setProofPhoto(''); setNote(''); }}
                      className="btn-primary text-xs"
                    >
                      Mark delivered
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(deliverTarget)} onClose={() => setDeliverTarget(null)} title={`Complete delivery (${deliverTarget?.id})`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            markVolunteerDelivered(user, deliverTarget.id, proofPhoto, note);
            setDeliverTarget(null);
          }}
          className="space-y-4"
        >
          <PhotoPicker label="Delivery proof photo (optional)" value={proofPhoto} onChange={setProofPhoto} />
          <label className="block text-sm">
            <span className="font-medium text-ink">Handoff note (optional)</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Handed over to shelter coordinator"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeliverTarget(null)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">Confirm handoff</button>
          </div>
        </form>
      </Modal>

      <IssueModal open={Boolean(issueTarget)} onClose={() => setIssueTarget(null)} user={user} donationId={issueTarget} />
    </div>
  );
}
