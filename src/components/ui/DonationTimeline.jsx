import { Check } from 'lucide-react';
import { DONATION_STEPS, STATUS_META, formatItemsSummary, formatShortDate } from '../../config/catalog.js';
import Badge from './Badge.jsx';

export default function DonationTimeline({ donation }) {
  if (!donation) return null;
  const meta = STATUS_META[donation.status] || STATUS_META.SUBMITTED;
  const completedStep = meta.step;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs text-slate2">Donation {donation.id}</p>
          <p className="font-medium text-ink">{formatItemsSummary(donation.items)}</p>
        </div>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>

      {donation.status !== 'DECLINED' && (
        <ol className="space-y-3 rounded-xl border border-line bg-paper/60 p-4">
          {DONATION_STEPS.map((s, idx) => {
            const done = idx + 1 <= completedStep;
            return (
              <li key={s.key} className="flex items-center gap-3 text-sm">
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${
                    done ? 'bg-teal2-500 text-white' : 'border border-line bg-white text-slate2'
                  }`}
                >
                  {done ? <Check size={13} /> : idx + 1}
                </span>
                <span className={done ? 'font-medium text-ink' : 'text-slate2'}>{s.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-lg border border-line p-3">
          <p className="text-xs text-slate2">Handoff</p>
          <p className="font-medium text-ink">{donation.handoff === 'PICKUP' ? 'Doorstep pickup' : 'NGO drop-off'}</p>
          <p className="mt-0.5 text-xs text-slate2">{donation.address}</p>
          {donation.pickupWindow && <p className="mt-0.5 text-xs text-slate2">{donation.pickupWindow}</p>}
        </div>
        <div className="rounded-lg border border-line p-3">
          <p className="text-xs text-slate2">Assigned partners</p>
          <p className="text-xs text-ink">NGO: {donation.ngoName || 'Pending review'}</p>
          <p className="text-xs text-ink">Shelter: {donation.shelterName || 'Pending allocation'}</p>
          <p className="text-xs text-ink">Volunteer: {donation.volunteerName || 'Pending pickup'}</p>
        </div>
      </div>

      {(donation.photoUrl || donation.deliveryProofUrl) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {donation.photoUrl && (
            <div>
              <p className="mb-1 text-xs font-medium text-slate2">Item photo</p>
              <img src={donation.photoUrl} alt="Donated items" className="h-36 w-full rounded-lg border border-line object-cover" />
            </div>
          )}
          {donation.deliveryProofUrl && (
            <div>
              <p className="mb-1 text-xs font-medium text-slate2">Delivery proof photo</p>
              <img src={donation.deliveryProofUrl} alt="Delivery proof" className="h-36 w-full rounded-lg border border-line object-cover" />
            </div>
          )}
        </div>
      )}

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate2">Activity log</p>
        <ul className="space-y-2 text-xs">
          {donation.history.map((h, i) => (
            <li key={i} className="flex items-start justify-between gap-2 border-l-2 border-frost-300 pl-3">
              <div>
                <span className="font-medium text-ink">{h.by}</span> — <span className="text-slate2">{h.note}</span>
              </div>
              <span className="shrink-0 text-slate2">{formatShortDate(h.at)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
