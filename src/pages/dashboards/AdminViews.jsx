import { useState } from 'react';
import {
  Users, ShieldCheck, AlertTriangle, Package, RotateCcw, Check, X,
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import StatCard from '../../components/ui/StatCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import DonationTimeline from '../../components/ui/DonationTimeline.jsx';
import { STATUS_META, formatItemsSummary, formatShortDate } from '../../config/catalog.js';
import {
  getAnalyticsSummary,
  listAllDonations,
  listAllUsers,
  listIssues,
  resetDemoData,
  resolveIssue,
  toggleUserActive,
  verifyOrganization,
} from '../../services/store.js';

const PIE_COLORS = ['#7FA8C9', '#2F7F79', '#E58A4B', '#14213D'];

export function AdminOverview() {
  const users = listAllUsers();
  const issues = listIssues();
  const pendingOrgs = users.filter((u) => (u.role === 'NGO' || u.role === 'SHELTER') && !u.verified);
  const openIssues = issues.filter((i) => i.status === 'OPEN').length;
  const summary = getAnalyticsSummary();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Overview</h1>
          <p className="mt-1 text-slate2">Platform health and verification</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total users" value={users.length} icon={Users} tone="frost" />
        <StatCard label="Pending verifications" value={pendingOrgs.length} icon={ShieldCheck} tone="teal" />
        <StatCard label="Open issues" value={openIssues} icon={AlertTriangle} tone="ember" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 text-lg">Items by category</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#5B6577' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5B6577' }} />
                <Tooltip />
                <Bar dataKey="donated" name="Donated" fill="#2F7F79" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 text-lg">Donation pipeline</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={summary.statusGroups} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {summary.statusGroups.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminVerification() {
  const orgs = listAllUsers().filter((u) => u.role === 'NGO' || u.role === 'SHELTER');
  const pending = orgs.filter((o) => !o.verified);
  const verified = orgs.filter((o) => o.verified);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Verify NGOs &amp; shelters</h1>
        <p className="mt-1 text-slate2">Newly registered NGOs and shelters require admin approval before appearing to donors.</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg">Pending approval ({pending.length})</h2>
        {pending.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="Queue clear" text="All registered NGOs and shelters have been reviewed." />
        ) : (
          pending.map((o) => (
            <div key={o.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink">{o.name}</span>
                  <Badge tone="ember">{o.role}</Badge>
                </div>
                <p className="text-xs text-slate2">{o.email} · {o.area || 'City'}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => verifyOrganization(o.id, false)} className="btn-ghost text-xs text-ember-600">
                  <X size={14} /> Reject
                </button>
                <button onClick={() => verifyOrganization(o.id, true)} className="btn-primary text-xs">
                  <Check size={14} /> Approve
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg">Verified organizations ({verified.length})</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {verified.map((o) => (
            <div key={o.id} className="card flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-medium text-ink">{o.name}</p>
                <p className="text-xs text-slate2">{o.role} · {o.email}</p>
              </div>
              <Badge tone="teal">Verified</Badge>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AdminUsers() {
  const users = listAllUsers();
  const [roleFilter, setRoleFilter] = useState('ALL');
  const visible = roleFilter === 'ALL' ? users : users.filter((u) => u.role === roleFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Users</h1>
          <p className="mt-1 text-slate2">Manage registered donors, NGOs, shelters, and volunteers.</p>
        </div>
        <select
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All roles</option>
          <option value="DONOR">Donor</option>
          <option value="NGO">NGO</option>
          <option value="SHELTER">Shelter</option>
          <option value="VOLUNTEER">Volunteer</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-paper/70 text-xs uppercase text-slate2">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((u) => (
              <tr key={u.id} className="hover:bg-paper/40">
                <td className="px-5 py-3 font-medium text-ink">{u.name}</td>
                <td className="px-5 py-3 text-slate2">{u.email}</td>
                <td className="px-5 py-3"><Badge tone="frost">{u.role}</Badge></td>
                <td className="px-5 py-3">
                  <Badge tone={u.active === false ? 'ember' : 'teal'}>
                    {u.active === false ? 'Suspended' : 'Active'}
                  </Badge>
                </td>
                <td className="px-5 py-3 text-right">
                  {u.role !== 'ADMIN' && (
                    <button onClick={() => toggleUserActive(u.id)} className="btn-ghost text-xs">
                      {u.active === false ? 'Reactivate' : 'Suspend'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminDonations() {
  const donations = listAllDonations();
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const visible = statusFilter === 'ALL' ? donations : donations.filter((d) => d.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">All donations</h1>
          <p className="mt-1 text-slate2">Platform-wide donation lifecycle tracking.</p>
        </div>
        <select
          aria-label="Filter all donations"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All statuses</option>
          {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={Package} title="No donations found" text="Try switching the status filter." />
      ) : (
        <div className="space-y-3">
          {visible.map((d) => (
            <div key={d.id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg">{d.id}</span>
                  <Badge tone={STATUS_META[d.status].tone}>{STATUS_META[d.status].label}</Badge>
                </div>
                <p className="text-sm text-ink">{formatItemsSummary(d.items)} · Donor: {d.donorName}</p>
                <p className="text-xs text-slate2">
                  Shelter: {d.shelterName || '—'} · Volunteer: {d.volunteerName || '—'} · {formatShortDate(d.createdAt)}
                </p>
              </div>
              <button onClick={() => setSelected(d)} className="btn-ghost text-xs">View timeline</button>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Donation audit">
        <DonationTimeline donation={selected} />
      </Modal>
    </div>
  );
}

export function AdminIssues() {
  const issues = listIssues();
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolution, setResolution] = useState('');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Reported issues</h1>
        <p className="mt-1 text-slate2">Follow up on pickup, delivery, or verification concerns.</p>
      </div>

      {issues.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="No reported issues" text="Everything is running smoothly." />
      ) : (
        <div className="space-y-3">
          {issues.map((iss) => (
            <div key={iss.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink">{iss.title}</span>
                  <Badge tone={iss.status === 'OPEN' ? 'ember' : 'teal'}>{iss.status}</Badge>
                  <Badge tone="frost">{iss.donationId}</Badge>
                </div>
                <p className="text-sm text-slate2">{iss.description}</p>
                <p className="text-xs text-slate2">
                  Reported by {iss.reportedBy} ({iss.role}) · {formatShortDate(iss.createdAt)}
                </p>
                {iss.resolution && <p className="text-xs text-teal2-600">Resolution: {iss.resolution}</p>}
              </div>
              {iss.status === 'OPEN' && (
                <button
                  onClick={() => { setResolveTarget(iss); setResolution(''); }}
                  className="btn-primary text-xs"
                >
                  Resolve
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(resolveTarget)} onClose={() => setResolveTarget(null)} title="Resolve issue">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            resolveIssue(resolveTarget.id, resolution);
            setResolveTarget(null);
          }}
          className="space-y-4"
        >
          <label className="block text-sm">
            <span className="font-medium text-ink">Resolution note</span>
            <input
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              placeholder="e.g., Coordinated pickup window with volunteer"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResolveTarget(null)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">Mark resolved</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminAnalytics() {
  const summary = getAnalyticsSummary();
  const completionRate = summary.totalDonations
    ? Math.round((summary.confirmedCount / summary.totalDonations) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Analytics</h1>
        <p className="mt-1 text-slate2">Platform-wide supply, demand, and fulfillment performance.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total donations" value={summary.totalDonations} icon={Package} tone="frost" />
        <StatCard label="Total items pledged" value={summary.totalItems} icon={ShieldCheck} tone="teal" />
        <StatCard label="Completion rate" value={`${completionRate}%`} icon={AlertTriangle} tone="ember" />
      </div>

      <div className="card p-5">
        <h2 className="mb-4 text-lg">Category supply vs. shelter demand</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" />
              <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#5B6577' }} />
              <YAxis tick={{ fontSize: 12, fill: '#5B6577' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="donated" name="Donated" fill="#2F7F79" radius={[4, 4, 0, 0]} />
              <Bar dataKey="needed" name="Open gap" fill="#E58A4B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
