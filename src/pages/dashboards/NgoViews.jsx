import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox, Warehouse, AlertTriangle, Shuffle, Home, Users, Megaphone,
  Check, X, Plus, Minus, Download, ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import StatCard from '../../components/ui/StatCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import DonationTimeline from '../../components/ui/DonationTimeline.jsx';
import { STATUS_META, URGENCY_META, formatItemsSummary, formatShortDate } from '../../config/catalog.js';
import {
  adjustInventory,
  allocateDonation,
  createCampaign,
  getAnalyticsSummary,
  getInventorySummary,
  getSmartMatches,
  listAllDonations,
  listCampaigns,
  listShelters,
  listVolunteers,
  reviewDonation,
  toggleCampaign,
} from '../../services/store.js';

export function NgoOverview() {
  const donations = listAllDonations();
  const inventory = getInventorySummary();
  const shelters = listShelters();
  const awaiting = donations.filter((d) => d.status === 'SUBMITTED').length;
  const stockTotal = inventory.reduce((s, r) => s + r.available, 0);
  const urgentShortages = shelters.reduce(
    (s, sh) => s + sh.openRequirements.filter((r) => r.urgency === 'CRITICAL' || r.urgency === 'HIGH').length,
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Overview</h1>
        <p className="mt-1 text-slate2">Donations, inventory and allocations</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Awaiting review" value={awaiting} icon={Inbox} tone="frost" />
        <StatCard label="Items in stock" value={stockTotal} icon={Warehouse} tone="teal" />
        <StatCard label="Urgent shortages" value={urgentShortages} icon={AlertTriangle} tone="ember" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg">Needs review</h2>
            <Link to="/app/ngo/incoming" className="text-xs font-medium text-teal2-600 hover:underline">Manage incoming</Link>
          </div>
          {awaiting === 0 ? (
            <p className="text-sm text-slate2">All submitted donations have been reviewed.</p>
          ) : (
            <ul className="space-y-2.5">
              {donations.filter((d) => d.status === 'SUBMITTED').slice(0, 4).map((d) => (
                <li key={d.id} className="flex items-center justify-between rounded-lg border border-line bg-paper/40 p-3 text-sm">
                  <div>
                    <p className="font-medium text-ink">{d.id} · {formatItemsSummary(d.items)}</p>
                    <p className="text-xs text-slate2">From {d.donorName} · {d.address}</p>
                  </div>
                  <Link to="/app/ngo/incoming" className="text-xs font-medium text-teal2-600 hover:underline">Review</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg">Ready for smart matching</h2>
            <Link to="/app/ngo/matching" className="text-xs font-medium text-teal2-600 hover:underline">Open matching</Link>
          </div>
          {donations.filter((d) => d.status === 'ACCEPTED').length === 0 ? (
            <p className="text-sm text-slate2">No accepted donations waiting for shelter allocation.</p>
          ) : (
            <ul className="space-y-2.5">
              {donations.filter((d) => d.status === 'ACCEPTED').slice(0, 4).map((d) => (
                <li key={d.id} className="flex items-center justify-between rounded-lg border border-line bg-paper/40 p-3 text-sm">
                  <div>
                    <p className="font-medium text-ink">{d.id} · {formatItemsSummary(d.items)}</p>
                    <p className="text-xs text-slate2">Accepted {formatShortDate(d.updatedAt)}</p>
                  </div>
                  <Link to="/app/ngo/matching" className="btn-primary text-xs">Match</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function NgoIncoming({ user }) {
  const donations = listAllDonations();
  const [filter, setFilter] = useState('SUBMITTED');
  const [selected, setSelected] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [reason, setReason] = useState('');

  const list = filter === 'ALL' ? donations : donations.filter((d) => d.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Incoming donations</h1>
          <p className="mt-1 text-slate2">Inspect submitted winter items and accept them into NGO stock.</p>
        </div>
        <select
          aria-label="Filter incoming donations"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="SUBMITTED">Awaiting review</option>
          <option value="ACCEPTED">Accepted (ready to match)</option>
          <option value="ALL">All donations</option>
        </select>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={Inbox} title="Nothing in this queue" text="Submitted donations from donors appear here for verification." />
      ) : (
        <div className="space-y-3">
          {list.map((d) => {
            const meta = STATUS_META[d.status];
            return (
              <div key={d.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg">{d.id}</span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="text-sm text-ink">{formatItemsSummary(d.items)} · {d.donorName}</p>
                  <p className="text-xs text-slate2">
                    {d.handoff === 'PICKUP' ? `Pickup: ${d.address} (${d.pickupWindow})` : `Drop-off: ${d.address}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => setSelected(d)} className="btn-ghost text-xs">Inspect</button>
                  {d.status === 'SUBMITTED' && (
                    <>
                      <button
                        onClick={() => { setDeclineTarget(d); setReason(''); }}
                        className="btn-ghost text-xs text-ember-600"
                      >
                        <X size={14} /> Decline
                      </button>
                      <button
                        onClick={() => reviewDonation(user, d.id, 'ACCEPT')}
                        className="btn-primary text-xs"
                      >
                        <Check size={14} /> Accept
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Donation inspection">
        <DonationTimeline donation={selected} />
      </Modal>

      <Modal open={Boolean(declineTarget)} onClose={() => setDeclineTarget(null)} title={`Decline ${declineTarget?.id}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reviewDonation(user, declineTarget.id, 'DECLINE', reason);
            setDeclineTarget(null);
          }}
          className="space-y-4"
        >
          <label className="block text-sm">
            <span className="font-medium text-ink">Reason for donor</span>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Outside pickup zone or damaged items"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeclineTarget(null)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">Confirm decline</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function NgoInventory() {
  const rows = getInventorySummary();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Inventory</h1>
        <p className="mt-1 text-slate2">Available NGO stock, in-transit shipments, and unmet shelter demand by category.</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-paper/70 text-xs uppercase text-slate2">
            <tr>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Available in hub</th>
              <th className="px-5 py-3">In transit</th>
              <th className="px-5 py-3">Delivered</th>
              <th className="px-5 py-3">Open shelter gap</th>
              <th className="px-5 py-3 text-right">Adjust stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.category} className="hover:bg-paper/40">
                <td className="px-5 py-3.5 font-medium text-ink">{r.category}</td>
                <td className="px-5 py-3.5">{r.available}</td>
                <td className="px-5 py-3.5 text-slate2">{r.inTransit}</td>
                <td className="px-5 py-3.5 text-teal2-600">{r.delivered}</td>
                <td className="px-5 py-3.5">
                  <Badge tone={r.needed > r.available ? 'ember' : 'teal'}>
                    {r.needed} needed
                  </Badge>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      aria-label={`Remove 5 ${r.category}`}
                      onClick={() => adjustInventory(r.category, -5)}
                      className="rounded border border-line px-2 py-1 text-xs hover:bg-frost-50"
                    >
                      <Minus size={12} />
                    </button>
                    <button
                      aria-label={`Add 5 ${r.category}`}
                      onClick={() => adjustInventory(r.category, 5)}
                      className="rounded border border-line px-2 py-1 text-xs hover:bg-frost-50"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function NgoSmartMatching({ user }) {
  const matches = getSmartMatches();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Smart matching</h1>
        <p className="mt-1 text-slate2">
          Ranks verified shelters for each accepted donation by item shortage overlap, urgency, and proximity.
        </p>
      </div>

      {matches.length === 0 ? (
        <EmptyState
          icon={Shuffle}
          title="No accepted donations to match"
          text="Accept an incoming donation first, then come here to allocate it to the best-fit shelter."
          action={<Link to="/app/ngo/incoming" className="btn-primary">Review incoming</Link>}
        />
      ) : (
        <div className="space-y-5">
          {matches.map(({ donation, candidates }) => (
            <div key={donation.id} className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div>
                  <span className="font-display text-lg text-ink">{donation.id}</span>
                  <p className="text-sm text-ink">{formatItemsSummary(donation.items)} · From {donation.donorName}</p>
                </div>
                <Badge tone="teal">Ready to allocate</Badge>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {candidates.map(({ shelter, score, reason }, idx) => (
                  <div
                    key={shelter.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      idx === 0 ? 'border-teal2-500 bg-teal2-50/40' : 'border-line bg-paper/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">{shelter.name}</span>
                        <Badge tone={idx === 0 ? 'teal' : 'frost'}>{score}% match</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate2">{shelter.area}</p>
                      <p className="mt-2 text-xs text-ink">{reason}</p>
                    </div>
                    <button
                      onClick={() => allocateDonation(user, donation.id, shelter.id)}
                      className={`mt-4 w-full text-xs ${idx === 0 ? 'btn-primary' : 'btn-ghost'}`}
                    >
                      Allocate to {shelter.name.split(' ')[0]} <ArrowRight size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function NgoShelters() {
  const shelters = listShelters();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Shelters</h1>
        <p className="mt-1 text-slate2">Partner shelters, occupancy, and open winter requirements.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shelters.map((s) => (
          <div key={s.id} className="card space-y-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg">{s.name}</h3>
                <p className="text-xs text-slate2">{s.address}</p>
              </div>
              <Badge tone={s.verified ? 'teal' : 'ember'}>{s.verified ? 'Verified' : 'Pending'}</Badge>
            </div>
            <p className="text-xs text-slate2">Occupancy: {s.residents} / {s.capacity} beds · {s.phone}</p>
            <div className="border-t border-line pt-3">
              <p className="mb-1.5 text-xs font-medium text-ink">Open needs ({s.openRequirements.length})</p>
              {s.openRequirements.length === 0 ? (
                <p className="text-xs text-slate2">No open requests</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {s.openRequirements.map((r) => (
                    <li key={r.id} className="flex items-center justify-between">
                      <span>{r.category}: {r.qtyNeeded - r.qtyFulfilled} needed</span>
                      <Badge tone={URGENCY_META[r.urgency].tone}>{URGENCY_META[r.urgency].label}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NgoVolunteers() {
  const volunteers = listVolunteers();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Volunteers</h1>
        <p className="mt-1 text-slate2">Registered delivery volunteers and their current workload.</p>
      </div>
      {volunteers.length === 0 ? (
        <EmptyState icon={Users} title="No volunteers registered" text="Volunteers signing up will appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {volunteers.map((v) => (
            <div key={v.id} className="card p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg">{v.name}</h3>
                <Badge tone={v.active ? 'teal' : 'neutral'}>{v.active ? 'Active' : 'Inactive'}</Badge>
              </div>
              <p className="text-xs text-slate2">{v.email} · {v.area || 'City'}</p>
              <div className="mt-4 flex gap-4 text-sm">
                <span><strong className="text-ink">{v.activeTasks}</strong> active</span>
                <span><strong className="text-teal2-600">{v.completedTasks}</strong> completed</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function NgoCampaigns({ user }) {
  const campaigns = listCampaigns();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetItems, setTargetItems] = useState(200);
  const [deadline, setDeadline] = useState(new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10));

  function submit(e) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    createCampaign(user, { title, description, targetItems, deadline });
    setTitle('');
    setDescription('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Campaigns</h1>
        <p className="mt-1 text-slate2">Launch targeted winter drives visible to donors on Nearby needs.</p>
      </div>

      <form onSubmit={submit} className="card grid gap-4 p-5 md:grid-cols-4">
        <label className="text-sm md:col-span-2">
          <span className="font-medium text-ink">Campaign title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., New Year Warmth Drive" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-sm">
          <span className="font-medium text-ink">Target items</span>
          <input type="number" min="10" value={targetItems} onChange={(e) => setTargetItems(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-sm">
          <span className="font-medium text-ink">End date</span>
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-sm md:col-span-3">
          <span className="font-medium text-ink">Description</span>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Who this drive helps and what items are prioritized" className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        </label>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full"><Megaphone size={15} /> Create drive</button>
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {campaigns.map((c) => {
          const pct = Math.min(100, Math.round((c.collectedItems / c.targetItems) * 100));
          return (
            <div key={c.id} className="card space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg">{c.title}</h3>
                  <p className="text-xs text-slate2">Ends {formatShortDate(c.deadline)}</p>
                </div>
                <Badge tone={c.active ? 'teal' : 'neutral'}>{c.active ? 'Active' : 'Paused'}</Badge>
              </div>
              <p className="text-sm text-slate2">{c.description}</p>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate2">
                  <span>{c.collectedItems} / {c.targetItems} items</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-frost-100">
                  <div className="h-full bg-teal2-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="flex justify-end">
                <button onClick={() => toggleCampaign(c.id)} className="btn-ghost text-xs">
                  {c.active ? 'Pause campaign' : 'Resume campaign'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function NgoReports() {
  const summary = getAnalyticsSummary();
  const donations = listAllDonations();

  function exportCsv() {
    const header = ['ID', 'Donor', 'Items', 'Status', 'Shelter', 'Volunteer', 'Created'].join(',');
    const rows = donations.map((d) =>
      [d.id, d.donorName, `"${formatItemsSummary(d.items)}"`, d.status, d.shelterName || '', d.volunteerName || '', d.createdAt].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'warmcare-donations-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Reports</h1>
          <p className="mt-1 text-slate2">Supply vs. unmet shelter demand across categories.</p>
        </div>
        <button onClick={exportCsv} className="btn-ghost text-xs"><Download size={14} /> Export CSV</button>
      </div>

      <div className="card p-5">
        <h2 className="mb-4 text-lg">Donated vs. unmet shelter demand</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
              <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#5B6577' }} />
              <YAxis tick={{ fontSize: 12, fill: '#5B6577' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="donated" name="Donated" fill="#2F7F79" radius={[4, 4, 0, 0]} />
              <Bar dataKey="needed" name="Open shelter gap" fill="#E58A4B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
