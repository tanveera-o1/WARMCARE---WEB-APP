import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Shirt, Layers, Hand, Footprints, Wind, Package, ClipboardCheck,
  Shuffle, Truck, BadgeCheck, Menu, X,
} from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import { getPublicStats } from '../../services/stats.js';

const steps = [
  { icon: Package, title: 'Donate', text: 'List what you have, add a photo and choose pickup or drop-off.' },
  { icon: ClipboardCheck, title: 'Verify', text: 'A verified NGO checks the items and accepts the donation.' },
  { icon: Shuffle, title: 'Match', text: 'WarmCare suggests the shelters that need them most, nearest first.' },
  { icon: Truck, title: 'Deliver', text: 'A volunteer claims the pickup and delivers it with photo proof.' },
  { icon: BadgeCheck, title: 'Confirm', text: 'The shelter confirms receipt and you see exactly where it went.' },
];
const categories = [
  { icon: Layers, name: 'Blankets' }, { icon: Shirt, name: 'Jackets' }, { icon: Shirt, name: 'Sweaters' },
  { icon: Footprints, name: 'Socks' }, { icon: Hand, name: 'Gloves' }, { icon: Wind, name: 'Scarves' },
];

export default function Landing() {
  const [stats, setStats] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { getPublicStats().then(setStats); }, []);

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm text-slate2 md:flex">
            <a href="#problem" className="hover:text-ink">The problem</a>
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#give" className="hover:text-ink">What to give</a>
            <Link to="/login" className="hover:text-ink">Log in</Link>
            <Link to="/register" className="btn-primary">Get started</Link>
          </nav>
          <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
        {open && (
          <div className="flex flex-col gap-3 border-t border-line px-5 py-4 text-sm md:hidden">
            <a href="#problem" onClick={() => setOpen(false)}>The problem</a>
            <a href="#how" onClick={() => setOpen(false)}>How it works</a>
            <a href="#give" onClick={() => setOpen(false)}>What to give</a>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="btn-primary">Get started</Link>
          </div>
        )}
      </header>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
        <div className="self-center">
          <h1 className="text-4xl leading-tight md:text-6xl">Turning winter donations into warmth for everyone.</h1>
          <p className="mt-5 max-w-md text-lg text-slate2">
            WarmCare connects donors, NGOs, shelters and volunteers, so every blanket and jacket reaches the shelter that needs it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary">Donate winter essentials <ArrowRight size={16} /></Link>
            <Link to="/register" className="btn-ghost">Join as NGO or shelter</Link>
          </div>
        </div>
        {/* The hero shows the product: one donation's journey. */}
        <div className="card self-center p-6 shadow-sm">
          <p className="text-sm text-slate2">Donation WC-1042 · 50 blankets</p>
          <ol className="mt-5 space-y-4">
            {['Submitted by donor', 'Accepted by NGO', 'Allocated to Shelter A', 'Picked up by volunteer', 'Delivered and confirmed'].map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${i < 4 ? 'bg-teal2-500 text-white' : 'border border-line text-slate2'}`}>{i < 4 ? '✓' : ''}</span>
                <span className={i < 4 ? 'text-ink' : 'text-slate2'}>{s}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="problem" className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="max-w-xl text-3xl">Some shelters get too much. Others get nothing.</h2>
          <div className="mt-8 grid gap-6 text-slate2 md:grid-cols-3">
            <p>Donors don’t know where their items are needed most.</p>
            <p>NGOs track stock in spreadsheets and chat groups.</p>
            <p>Volunteers double-book pickups because nobody sees who has claimed what.</p>
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-3xl">How WarmCare works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="card p-5">
              <Icon size={20} className="text-teal2-500" />
              <h3 className="mt-3 text-lg">{i + 1}. {title}</h3>
              <p className="mt-1 text-sm text-slate2">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="give" className="border-y border-line bg-frost-50">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl">What you can give</h2>
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-6">
            {categories.map(({ icon: Icon, name }) => (
              <div key={name} className="card flex flex-col items-center p-5">
                <Icon className="text-frost-500" /><span className="mt-2 text-sm">{name}</span>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-xl text-slate2">
            Choose pickup from your door, or drop items at a nearby partner NGO. Clean, usable items only.
          </p>
        </div>
      </section>

      {stats && !stats.isDemo && (
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex items-baseline justify-between">
          <h2 className="text-3xl">Impact so far</h2>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats?.items.map((s) => (
            <div key={s.label} className="card p-5">
              <p className="font-display text-3xl">{s.value}</p>
              <p className="mt-1 text-sm text-slate2">{s.label}</p>
            </div>
          ))}
        </div>
      </section>
      )}

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="rounded-xl2 bg-ink px-8 py-12 text-center text-white">
          <h2 className="text-3xl">This winter, make one donation count.</h2>
          <p className="mx-auto mt-3 max-w-md text-frost-300">Create a free account and follow your donation all the way to the shelter.</p>
          <Link to="/register" className="btn mt-6 bg-white text-ink hover:bg-frost-100">Create an account</Link>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-slate2 md:flex-row">
          <Logo />
          <p>© 2026 WarmCare. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
