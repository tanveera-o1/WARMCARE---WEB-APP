const TONES = {
  frost: 'bg-frost-100 text-ink',
  teal: 'bg-teal2-50 text-teal2-600',
  ember: 'bg-ember-50 text-ember-600',
  neutral: 'bg-paper text-slate2 border border-line',
};

export default function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone] || TONES.neutral} ${className}`}>
      {children}
    </span>
  );
}
