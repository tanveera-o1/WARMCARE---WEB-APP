import Logo from '../ui/Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function Field({ label, error, ...props }) {
  return (
    <label className="block text-left">
      <span className="text-sm font-medium">{label}</span>
      <input {...props} aria-invalid={Boolean(error)}
        className={`mt-1 w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${error ? 'border-ember-500' : 'border-line'}`} />
      {error && <span className="mt-1 block text-xs text-ember-600">{error}</span>}
    </label>
  );
}

export default function AuthShell({ title, subtitle, children }) {
  const { mode } = useAuth();
  return (
    <div className="grid min-h-screen place-items-center px-5 py-10">
      <div className="card w-full max-w-md p-8">
        <div className="mb-5 flex justify-center"><Logo /></div>
        <h1 className="text-center text-2xl">{title}</h1>
        <p className="mb-6 mt-1 text-center text-sm text-slate2">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
