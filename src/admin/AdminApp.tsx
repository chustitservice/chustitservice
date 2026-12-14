import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState, type FormEvent } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { api, ApiError, onUnauthorized, type User } from './api';
import { Button, ConfirmProvider, Loading, ToastProvider } from './ui';
import { collections } from '../../shared/schema';
import { DoppiMark } from '../components/motifs';
import '../styles/admin.css';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Leads = lazy(() => import('./pages/Leads'));
const Collection = lazy(() => import('./pages/Collection'));
const Settings = lazy(() => import('./pages/Settings'));
const MediaPage = lazy(() => import('./pages/Media'));
const Users = lazy(() => import('./pages/Users'));
const ActivityPage = lazy(() => import('./pages/Activity'));
const Profile = lazy(() => import('./pages/Profile'));
const Certificates = lazy(() => import('./pages/Certificates'));
const CertificateEditor = lazy(() => import('./pages/CertificateEditor'));
const Students = lazy(() => import('./pages/Students'));
const StudentProfile = lazy(() => import('./pages/StudentProfile'));

type Status = { seeded: boolean; newLeads: number; services: { db: boolean; cloudinary: boolean; telegram: boolean } };
type Session = { user: User; status: Status | null; refreshStatus: () => void; logout: () => void };
const SessionCtx = createContext<Session>(null as unknown as Session);
export const useSession = () => useContext(SessionCtx);

export default function AdminApp() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    document.title = 'Admin panel — Chust IT Servis';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    api<{ user: User }>('/auth/me')
      .then(r => setUser(r.user))
      .catch((e: ApiError) => {
        if (e.code === 'no_db' || e.code === 'no_secret') setSetupError(e.message);
        setUser(null);
      });
    return () => { meta.remove(); };
  }, []);

  useEffect(() => onUnauthorized(() => setUser(null)), []);

  const refreshStatus = useCallback(() => {
    api<Status>('/admin/status').then(setStatus).catch(() => {});
  }, []);
  useEffect(() => { if (user) refreshStatus(); }, [user, refreshStatus]);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
  }, []);

  if (user === undefined) return <div className="adm adm-center"><Loading /></div>;

  return (
    <div className="adm">
      <ToastProvider>
        <ConfirmProvider>
          {user ? (
            <SessionCtx.Provider value={{ user, status, refreshStatus, logout }}>
              <Shell />
            </SessionCtx.Provider>
          ) : (
            <Login onLogin={setUser} setupError={setupError} />
          )}
        </ConfirmProvider>
      </ToastProvider>
    </div>
  );
}

/* ---------------- Kirish ---------------- */

function Login({ onLogin, setupError }: { onLogin: (u: User) => void; setupError: string | null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api<{ user: User }>('/auth/login', { method: 'POST', body: { email, password } });
      onLogin(r.user);
      if (location.pathname === '/admin/kirish') navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Kirishda xatolik.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-login">
      <form className="adm-login-card" onSubmit={submit} noValidate>
        <DoppiMark className="adm-login-mark" />
        <h1>Chust IT Servis</h1>
        <p className="adm-muted">Boshqaruv paneliga kirish</p>
        {setupError && (
          <div className="adm-alert adm-alert-amber" role="alert">
            <strong>Server sozlanmagan.</strong> {setupError} README dagi “Admin panel” boʻlimiga qarang.
          </div>
        )}
        <label className="adm-field">
          <span className="adm-label">Email</span>
          <input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="adm-field">
          <span className="adm-label">Parol</span>
          <input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
        </label>
        {error && <p className="adm-err" role="alert">{error}</p>}
        <Button type="submit" busy={busy} disabled={!email || !password || !!setupError}>Kirish</Button>
        <a href="/" className="adm-login-back">Saytga qaytish</a>
      </form>
    </div>
  );
}

/* ---------------- Asosiy qobiq ---------------- */

const GROUPS = ['Asosiy', 'Akademiya', 'Natijalar', 'Kompaniya'] as const;

function Shell() {
  const { user, status, logout } = useSession();
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMenu(false), [pathname]);

  return (
    <div className={`adm-shell${menu ? ' menu-open' : ''}`}>
      <aside className="adm-side" aria-label="Admin menyusi">
        <a href="/admin" className="adm-brand">
          <DoppiMark className="adm-brand-mark" />
          <span>Chust IT<small>Boshqaruv paneli</small></span>
        </a>
        <nav className="adm-nav">
          <NavLink to="/admin" end>Boshqaruv paneli</NavLink>
          <NavLink to="/admin/sorovlar">
            Soʻrovlar
            {!!status?.newLeads && <span className="adm-nav-count" aria-label={`${status.newLeads} ta yangi`}>{status.newLeads}</span>}
          </NavLink>

          {GROUPS.map(g => (
            <div key={g} className="adm-nav-group">
              <span className="adm-nav-title">{g}</span>
              {g === 'Akademiya' && <NavLink to="/admin/oquvchilar">Oʻquvchilar</NavLink>}
              {g === 'Akademiya' && <NavLink to="/admin/sertifikatlar">Sertifikatlar</NavLink>}
              {collections.filter(c => c.group === g).map(c => (
                <NavLink key={c.key} to={`/admin/kontent/${c.key}`}>{c.title}</NavLink>
              ))}
            </div>
          ))}

          <div className="adm-nav-group">
            <span className="adm-nav-title">Tizim</span>
            <NavLink to="/admin/sozlamalar">Sozlamalar</NavLink>
            <NavLink to="/admin/media">Media</NavLink>
            {user.role === 'admin' && <NavLink to="/admin/foydalanuvchilar">Foydalanuvchilar</NavLink>}
            <NavLink to="/admin/jurnal">Faollik jurnali</NavLink>
          </div>
        </nav>
      </aside>

      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" aria-label="Menyu" aria-expanded={menu} onClick={() => setMenu(m => !m)}>
            <span /><span /><span />
          </button>
          <div className="adm-top-right">
            <a href="/" target="_blank" rel="noopener" className="adm-btn adm-btn-ghost adm-btn-sm">Saytni koʻrish</a>
            <NavLink to="/admin/profil" className="adm-user">
              <span className="adm-avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
              <span className="adm-user-text">{user.name}<small>{user.role === 'admin' ? 'Administrator' : 'Muharrir'}</small></span>
            </NavLink>
            <Button variant="ghost" size="sm" onClick={logout}>Chiqish</Button>
          </div>
        </header>

        <main className="adm-content">
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route index element={<Dashboard />} />
              <Route path="sorovlar" element={<Leads />} />
              <Route path="kontent/:col" element={<Collection />} />
              <Route path="oquvchilar" element={<Students />} />
              <Route path="oquvchilar/:id" element={<StudentProfile />} />
              <Route path="sertifikatlar" element={<Certificates />} />
              <Route path="sertifikatlar/:id" element={<CertificateEditor />} />
              <Route path="sozlamalar" element={<Settings />} />
              <Route path="media" element={<MediaPage />} />
              <Route path="foydalanuvchilar" element={user.role === 'admin' ? <Users /> : <Navigate to="/admin" replace />} />
              <Route path="jurnal" element={<ActivityPage />} />
              <Route path="profil" element={<Profile />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <button type="button" className="adm-scrim" aria-hidden="true" tabIndex={-1} onClick={() => setMenu(false)} />
    </div>
  );
}
