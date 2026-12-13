import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { Button, PageHead, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';

export default function Profile() {
  const { user } = useSession();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fail = useFail();
  const toast = useToast();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next !== repeat) { setError('Yangi parollar mos kelmadi.'); return; }
    setError('');
    setBusy(true);
    try {
      await api('/auth/password', { method: 'POST', body: { current, next } });
      toast('Parol oʻzgartirildi. Boshqa qurilmalardagi sessiyalar yopildi.');
      setCurrent(''); setNext(''); setRepeat('');
    } catch (err) { fail(err); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Profil" text={`${user.name} · ${user.email}`} />
      <form className="adm-card adm-form adm-narrow" onSubmit={submit}>
        <header className="adm-card-head"><h2>Parolni oʻzgartirish</h2></header>
        <label className="adm-field"><span className="adm-label">Joriy parol</span>
          <input type="password" autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">Yangi parol</span>
          <input type="password" autoComplete="new-password" value={next} onChange={e => setNext(e.target.value)} />
          <span className="adm-help">Kamida 10 belgi, harf va raqam.</span></label>
        <label className="adm-field"><span className="adm-label">Yangi parolni takrorlang</span>
          <input type="password" autoComplete="new-password" value={repeat} onChange={e => setRepeat(e.target.value)} /></label>
        {error && <p className="adm-err" role="alert">{error}</p>}
        <Button type="submit" busy={busy} disabled={!current || !next || !repeat}>Parolni saqlash</Button>
      </form>
    </>
  );
}
