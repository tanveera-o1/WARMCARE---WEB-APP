import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthShell, { Field } from '../components/auth/AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../config/roles.js';
import { SELF_SIGNUP_ROLES, validateEmail, validatePassword, validateName } from '../utils/validators.js';

const ROLE_HINT = {
  DONOR: 'Give winter items', NGO: 'Manage donations and shelters',
  SHELTER: 'Request what you need', VOLUNTEER: 'Pick up and deliver',
};

export default function Register() {
  const { signUp, confirm, signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'DONOR' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState('form'); // 'form' | 'code'
  const [code, setCode] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const errs = { name: validateName(form.name), email: validateEmail(form.email), password: validatePassword(form.password) };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true); setFormError('');
    try {
      const { needsConfirmation } = await signUp(form);
      if (needsConfirmation) setStep('code');
      else { const u = await signIn(form.email, form.password); navigate(`/app/${u.role.toLowerCase()}`, { replace: true }); }
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  }

  async function verify(e) {
    e.preventDefault();
    if (!code.trim()) return setFormError('Enter the code we emailed you.');
    setBusy(true); setFormError('');
    try {
      await confirm(form.email, code);
      const u = await signIn(form.email, form.password);
      navigate(`/app/${u.role.toLowerCase()}`, { replace: true });
    } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  }

  if (step === 'code') {
    return (
      <AuthShell title="Check your email" subtitle={`We sent a 6-digit code to ${form.email}.`}>
        <form onSubmit={verify} className="space-y-4">
          <Field label="Verification code" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} />
          {formError && <p role="alert" className="text-sm text-ember-600">{formError}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Verify and continue</button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtitle="Choose how you want to help this winter.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <fieldset>
          <legend className="mb-1 text-sm font-medium">I am a</legend>
          <div className="grid grid-cols-2 gap-2">
            {SELF_SIGNUP_ROLES.map((r) => (
              <label key={r} className={`cursor-pointer rounded-lg border p-3 text-left text-sm ${form.role === r ? 'border-teal2-500 bg-teal2-50' : 'border-line bg-white'}`}>
                <input type="radio" name="role" value={r} checked={form.role === r} onChange={set('role')} className="sr-only" />
                <span className="block font-medium">{ROLES[r].label}</span>
                <span className="text-xs text-slate2">{ROLE_HINT[r]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Full name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
        {(form.role === 'NGO' || form.role === 'SHELTER') && (
          <p className="text-xs text-slate2">NGOs and shelters are checked by an admin before they appear to donors.</p>
        )}
        {formError && <p role="alert" className="text-sm text-ember-600">{formError}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Create account</button>
      </form>
      <p className="mt-5 text-center text-sm text-slate2">Already registered? <Link to="/login" className="text-teal2-600 underline">Log in</Link></p>
    </AuthShell>
  );
}
