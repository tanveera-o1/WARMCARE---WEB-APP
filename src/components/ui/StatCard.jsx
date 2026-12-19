// Shows "–" until real data arrives from the API. No fake numbers.
export default function StatCard({ label, value, icon: Icon, tone = 'frost' }) {
  const tones = { frost: 'bg-frost-100 text-frost-500', teal: 'bg-teal2-50 text-teal2-500', ember: 'bg-ember-50 text-ember-600' };
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate2">{label}</p>
        {Icon && <span className={`grid h-8 w-8 place-items-center rounded-lg ${tones[tone]}`}><Icon size={16} /></span>}
      </div>
      <p className="mt-3 font-display text-3xl">{value ?? '–'}</p>
    </div>
  );
}
