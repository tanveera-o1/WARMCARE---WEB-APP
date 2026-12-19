import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthShell, { Field } from '../components/auth/AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail } from '../utils/validators.js';

import { ROLES } from '../config/roles.js';

export default function Login() {
  const { signIn, mode } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const errs = { email: validateEmail(form.email), password: form.password ? '' : 'Enter your password.' };
    setErrors(errs);
    if (errs.email || errs.password) return;
    setBusy(true); setFormError('');
    try {
      const u = await signIn(form.email, form.password);
      navigate(`/app/${u.role.toLowerCase()}`, { replace: true });
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to your WarmCare account.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
        {formError && <p role="alert" className="text-sm text-ember-600">{formError}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Log in</button>
      </form>


      <p className="mt-5 text-center text-sm text-slate2">New here? <Link to="/register" className="text-teal2-600 underline">Create an account</Link></p>
    </AuthShell>
  );
}
