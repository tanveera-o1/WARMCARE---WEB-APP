import { useState } from 'react';
import { ClipboardList, Truck, CheckCircle2, Plus, AlertTriangle } from 'lucide-react';
import StatCard from '../../components/ui/StatCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import DonationTimeline from '../../components/ui/DonationTimeline.jsx';
import IssueModal from '../../components/ui/IssueModal.jsx';
import {
  ITEM_CATEGORIES,
  STATUS_META,
  URGENCY_META,
  formatItemsSummary,
  formatShortDate,
  totalItemsCount,
} from '../../config/catalog.js';
import {
  confirmDelivery,
  createRequirement,
  listShelterDeliveries,
  listShelterRequirements,
  toggleRequirementStatus,
} from '../../services/store.js';

export function ShelterOverview({ user }) {
  const reqs = listShelterRequirements(user.id);
  const deliveries = listShelterDeliveries(user.id);
  const openReqs = reqs.filter((r) => r.status === 'OPEN').length;
  const onTheWay = deliveries.filter((d) => ['ALLOCATED', 'PICKED_UP', 'DELIVERED'].includes(d.status)).length;
  const receivedItems = deliveries
    .filter((d) => d.status === 'CONFIRMED')
    .reduce((sum, d) => sum + totalItemsCount(d.items), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Overview</h1>
        <p className="mt-1 text-slate2">Requirements and deliveries</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Open requirements" value={openReqs} icon={ClipboardList} tone="frost" />
        <StatCard label="Deliveries on the way" value={onTheWay} icon={Truck} tone="teal" />
        <StatCard label="Received this winter" value={receivedItems} icon={CheckCircle2} tone="ember" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-lg">Awaiting your confirmation</h2>
          {deliveries.filter((d) => d.status === 'DELIVERED').length === 0 ? (
            <p className="text-sm text-slate2">No deliveries waiting for confirmation right now.</p>
          ) : (
            <ul className="space-y-3">
              {deliveries.filter((d) => d.status === 'DELIVERED').map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-ember-500/40 bg-ember-50/40 p-3">
                  <div>
                    <p className="text-sm font-medium text-ink">{d.id} · {formatItemsSummary(d.items)}</p>
                    <p className="text-xs text-slate2">Delivered by {d.volunteerName || 'volunteer'}</p>
                  </div>
                  <button onClick={() => confirmDelivery(user, d.id)} className="btn-primary text-xs">
                    Confirm receipt
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-3 text-lg">Active requirements</h2>
          {reqs.filter((r) => r.status === 'OPEN').length === 0 ? (
            <p className="text-sm text-slate2">No open requirements posted yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {reqs.filter((r) => r.status === 'OPEN').slice(0, 4).map((r) => (
                <li key={r.id} className="flex items-center justify-between rounded-lg border border-line bg-paper/40 p-3 text-sm">
                  <span>{r.category} ({r.qtyFulfilled}/{r.qtyNeeded})</span>
                  <Badge tone={URGENCY_META[r.urgency].tone}>{URGENCY_META[r.urgency].label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function ShelterRequirements({ user }) {
  const reqs = listShelterRequirements(user.id);
  const [category, setCategory] = useState('Blankets');
  const [qtyNeeded, setQtyNeeded] = useState(25);
  const [urgency, setUrgency] = useState('HIGH');
  const [notes, setNotes] = useState('');

  function submit(e) {
    e.preventDefault();
    if (Number(qtyNeeded) <= 0) return;
    createRequirement(user, { category, qtyNeeded, urgency, notes });
    setNotes('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Requirements</h1>
        <p className="mt-1 text-slate2">Tell NGOs and donors exactly what your shelter needs this week.</p>
      </div>

      <form onSubmit={submit} className="card grid gap-4 p-5 md:grid-cols-4">
        <label className="text-sm">
          <span className="font-medium text-ink">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm">
            {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="font-medium text-ink">Quantity needed</span>
          <input type="number" min="1" value={qtyNeeded} onChange={(e) => setQtyNeeded(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-sm">
          <span className="font-medium text-ink">Urgency</span>
          <select value={urgency} onChange={(e) => setUrgency(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm">
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full"><Plus size={15} /> Post need</button>
        </div>
        <label className="text-sm md:col-span-4">
          <span className="font-medium text-ink">Notes (sizes, ages, timing)</span>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g., Adult thermal sizes M/L" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        </label>
      </form>

      {reqs.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No requirements yet" text="Use the form above to post your first winter item request." />
      ) : (
        <div className="space-y-3">
          {reqs.map((r) => {
            const pct = Math.min(100, Math.round((r.qtyFulfilled / r.qtyNeeded) * 100));
            return (
              <div key={r.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-[240px] flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg">{r.qtyNeeded} {r.category}</h3>
                    <Badge tone={URGENCY_META[r.urgency].tone}>{URGENCY_META[r.urgency].label}</Badge>
                    <Badge tone={r.status === 'OPEN' ? 'teal' : 'neutral'}>{r.status}</Badge>
                  </div>
                  {r.notes && <p className="text-xs text-slate2">{r.notes}</p>}
                  <div className="mt-2 max-w-sm">
                    <div className="mb-1 flex justify-between text-xs text-slate2">
                      <span>{r.qtyFulfilled} / {r.qtyNeeded} fulfilled</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-frost-100">
                      <div className="h-full bg-teal2-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
                <button onClick={() => toggleRequirementStatus(r.id)} className="btn-ghost text-xs">
                  {r.status === 'OPEN' ? 'Close request' : 'Reopen'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ShelterDeliveries({ user, mode = 'incoming' }) {
  const all = listShelterDeliveries(user.id);
  const items = mode === 'history'
    ? all.filter((d) => d.status === 'CONFIRMED')
    : all.filter((d) => ['ALLOCATED', 'PICKED_UP', 'DELIVERED'].includes(d.status));

  const [selected, setSelected] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [confirmNote, setConfirmNote] = useState('');
  const [issueTarget, setIssueTarget] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">{mode === 'history' ? 'Received items' : 'Incoming deliveries'}</h1>
        <p className="mt-1 text-slate2">
          {mode === 'history'
            ? 'Confirmed winter donations received by your shelter.'
            : 'Track allocated shipments and confirm receipt once items arrive.'}
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Truck}
          title={mode === 'history' ? 'No confirmed receipts yet' : 'No incoming deliveries right now'}
          text="When an NGO allocates a donation to your shelter, it will appear here."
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
                  <p className="text-sm text-ink">{formatItemsSummary(d.items)} · From {d.donorName}</p>
                  <p className="text-xs text-slate2">
                    Volunteer: {d.volunteerName || 'Awaiting pickup'} · Updated {formatShortDate(d.updatedAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => setSelected(d)} className="btn-ghost text-xs">Details</button>
                  <button onClick={() => setIssueTarget(d.id)} className="btn-ghost text-xs">
                    <AlertTriangle size={14} /> Issue
                  </button>
                  {mode === 'incoming' && (d.status === 'DELIVERED' || d.status === 'PICKED_UP') && (
                    <button onClick={() => { setConfirmTarget(d); setConfirmNote(''); }} className="btn-primary text-xs">
                      Confirm receipt
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Delivery details">
        <DonationTimeline donation={selected} />
      </Modal>

      <Modal open={Boolean(confirmTarget)} onClose={() => setConfirmTarget(null)} title={`Confirm receipt (${confirmTarget?.id})`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            confirmDelivery(user, confirmTarget.id, confirmNote);
            setConfirmTarget(null);
          }}
          className="space-y-4"
        >
          <p className="text-sm text-slate2">
            Confirming {confirmTarget && formatItemsSummary(confirmTarget.items)} updates your open requirements and notifies the donor.
          </p>
          <label className="block text-sm">
            <span className="font-medium text-ink">Receipt note (optional)</span>
            <input
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              placeholder="e.g., Received in good condition"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmTarget(null)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">Confirm receipt</button>
          </div>
        </form>
      </Modal>

      <IssueModal open={Boolean(issueTarget)} onClose={() => setIssueTarget(null)} user={user} donationId={issueTarget} />
    </div>
  );
}
