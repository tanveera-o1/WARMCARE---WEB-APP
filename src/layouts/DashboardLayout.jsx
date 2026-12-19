import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Bell, ShieldAlert } from 'lucide-react';
import Logo from '../components/ui/Logo.jsx';
import { ROLES } from '../config/roles.js';
import { USE_API } from '../config/env.js';
import { useAuth } from '../context/AuthContext.jsx';
import { hydrateFromApi, listNotifications, markNotificationsRead, subscribeStore, API_ERROR_EVENT } from '../services/store.js';
import { formatShortDate } from '../config/catalog.js';

export default function DashboardLayout({ roleKey: key }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const cfg = ROLES[key];
  const logout = async () => { await signOut(); navigate('/', { replace: true }); };

  const [apiError, setApiError] = useState('');

  useEffect(() => {
    hydrateFromApi();
    // Keep every dashboard fresh: other people (volunteers, NGOs, shelters) change data too.
    const timer = setInterval(hydrateFromApi, 15000);
    window.addEventListener('focus', hydrateFromApi);
    const onError = (e) => setApiError(e.detail);
    window.addEventListener(API_ERROR_EVENT, onError);
    const load = () => setNotifications(listNotifications(user));
    load();
    const unsub = subscribeStore(load);
    return () => { clearInterval(timer); window.removeEventListener('focus', hydrateFromApi); window.removeEventListener(API_ERROR_EVENT, onError); unsub(); };
  }, [user]);

  const unread = notifications.filter((n) => !n.read).length;

  const nav = (
    <nav className="flex flex-col gap-1">
      {cfg.nav.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={label} to={to} end={to === ''} onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-frost-100 text-ink font-medium' : 'text-slate2 hover:bg-frost-50'}`}
        >
          <Icon size={16} /> {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen md:flex">
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 transform flex-col justify-between border-r border-line bg-white p-5 transition-transform md:static md:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div>
          <div className="mb-8"><Logo /></div>
          {nav}
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-20 bg-ink/30 md:hidden" onClick={() => setOpen(false)} />}

      <div className="flex-1">
        <header className="relative flex items-center justify-between border-b border-line bg-paper px-5 py-3">
          <button className="md:hidden" aria-label="Open menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          <p className="hidden text-sm text-slate2 md:block">{cfg.label} dashboard</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                aria-label="Notifications"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-lg p-2 text-slate2 hover:bg-frost-50 hover:text-ink"
              >
                <Bell size={18} />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-ember-500 px-1 text-[10px] font-semibold text-white">
                    {unread}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="card absolute right-0 top-11 z-40 w-80 p-4 shadow-lg">
                  <div className="mb-2 flex items-center justify-between border-b border-line pb-2">
                    <span className="text-sm font-medium text-ink">Notifications</span>
                    {unread > 0 && (
                      <button
                        onClick={() => markNotificationsRead(user)}
                        className="text-xs text-teal2-600 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate2">No notifications yet.</p>
                  ) : (
                    <ul className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.slice(0, 10).map((n) => (
                        <li
                          key={n.id}
                          className={`rounded-lg p-2 text-xs ${n.read ? 'bg-paper/50 text-slate2' : 'bg-frost-50 text-ink'}`}
                        >
                          <p>{n.text}</p>
                          <p className="mt-1 text-[11px] text-slate2">{formatShortDate(n.createdAt)}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
            <span className="hidden text-sm text-slate2 sm:block">{user?.name}</span>
            <button onClick={logout} className="btn-ghost"><LogOut size={14} /> Log out</button>
          </div>
        </header>

        {apiError && (
          <div role="alert" className="flex items-start justify-between gap-3 border-b border-ember-500 bg-ember-50 px-5 py-2 text-sm text-ember-600">
            <span>{apiError}</span>
            <button onClick={() => setApiError('')} aria-label="Dismiss"><X size={14} /></button>
          </div>
        )}
        <main className="mx-auto max-w-6xl p-5 md:p-8">
          {user && user.verified === false && (key === 'NGO' || key === 'SHELTER') && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-ember-500/40 bg-ember-50 px-4 py-3 text-sm text-ember-600">
              <ShieldAlert size={18} className="shrink-0" />
              <span>Your organization is pending admin verification. An admin can approve it under Verify NGOs &amp; shelters.</span>
            </div>
          )}
          <Outlet context={{ roleKey: key }} />
        </main>
      </div>
    </div>
  );
}
