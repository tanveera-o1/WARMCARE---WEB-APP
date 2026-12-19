export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl2 border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      {Icon && <span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-frost-100 text-frost-500"><Icon size={20} /></span>}
      <h3 className="text-lg text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate2">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
