import { useEffect, useState } from 'react';
import { api, fmtDate, type User } from '../api';
import { Badge, Button, Drawer, Loading, PageHead, Switch, useConfirm, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';
import { ROLES } from '../../../shared/schema';

export default function Users() {
  const [items, setItems] = useState<User[] | null>(null);
  const [form, setForm] = useState<'new' | User | null>(null);
  const fail = useFail();
  const toast = useToast();
  const confirm = useConfirm();
  const { user: me } = useSession();

  const load = () => api<{ items: User[] }>('/admin/users').then(r => setItems(r.items)).catch(fail);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = async (u: User, body: Record<string, unknown>, msg: string) => {
    try { await api(`/admin/users/${u.id}`, { method: 'PATCH', body }); toast(msg); load(); } catch (e) { fail(e); }
  };

  const remove = async (u: User) => {
    if (!(await confirm({ title: `${u.name} oʻchirilsinmi?`, text: 'Foydalanuvchi panelga kira olmaydi. Uning jurnaldagi yozuvlari saqlanib qoladi.', confirm: 'Oʻchirish', danger: true }))) return;
    try { await api(`/admin/users/${u.id}`, { method: 'DELETE' }); toast('Foydalanuvchi oʻchirildi.'); load(); } catch (e) { fail(e); }
  };

  return (
    <>
      <PageHead title="Foydalanuvchilar" text="Panelga kira oladigan xodimlar va ularning huquqlari."
        actions={<Button onClick={() => setForm('new')}>Foydalanuvchi qoʻshish</Button>} />

      <ul className="adm-roles">
        {ROLES.map(r => <li key={r.value}><strong>{r.label}</strong> — {r.text}</li>)}
      </ul>

      {!items ? <Loading /> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Foydalanuvchi</th><th>Rol</th><th>Oxirgi kirish</th><th>Faol</th><th><span className="sr-only">Amallar</span></th></tr></thead>
            <tbody>
              {items.map(u => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id} className={u.disabled ? 'is-muted' : undefined}>
                    <td><strong>{u.name}{self && <Badge tone="ink">Siz</Badge>}</strong><span className="adm-sub">{u.email}</span></td>
                    <td>
                      <select value={u.role} disabled={self} aria-label={`${u.name} roli`}
                        onChange={e => patch(u, { role: e.target.value }, 'Rol oʻzgartirildi.')}>
                        {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                    </td>
                    <td>{u.lastLoginAt ? fmtDate(u.lastLoginAt) : <span className="adm-muted">Hali kirmagan</span>}</td>
                    <td><Switch checked={!u.disabled} disabled={self} label={`${u.name} faol`} onChange={v => patch(u, { disabled: !v }, v ? 'Faollashtirildi.' : 'Bloklandi.')} /></td>
                    <td className="adm-td-actions">
                      <Button variant="ghost" size="sm" onClick={() => setForm(u)}>Parolni tiklash</Button>
                      {!self && <Button variant="ghost" size="sm" onClick={() => remove(u)}>Oʻchirish</Button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <UserForm target={form} onClose={() => setForm(null)} onDone={() => { setForm(null); load(); }} />
    </>
  );
}

function genPassword() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const arr = crypto.getRandomValues(new Uint32Array(14));
  let s = Array.from(arr, n => abc[n % abc.length]).join('');
  if (!/\d/.test(s)) s += '7';
  return s;
}

function UserForm({ target, onClose, onDone }: { target: 'new' | User | null; onClose: () => void; onDone: () => void }) {
  const isNew = target === 'new';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const fail = useFail();
  const toast = useToast();

  useEffect(() => { setName(''); setEmail(''); setRole('editor'); setPassword(genPassword()); }, [target]);

  const submit = async () => {
    setBusy(true);
    try {
      if (isNew) await api('/admin/users', { method: 'POST', body: { name, email, role, password } });
      else if (target) await api(`/admin/users/${target.id}`, { method: 'PATCH', body: { password } });
      toast(isNew ? 'Foydalanuvchi qoʻshildi. Parolni unga xavfsiz yoʻl bilan yetkazing.' : 'Parol yangilandi. Eski sessiyalar yopildi.');
      onDone();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  return (
    <Drawer open={target !== null} title={target && typeof target === 'object' ? `Parolni tiklash: ${target.name}` : 'Yangi foydalanuvchi'} onClose={onClose}
      footer={<><span className="adm-spacer" /><Button variant="ghost" onClick={onClose}>Bekor qilish</Button><Button busy={busy} onClick={submit}>{isNew ? 'Qoʻshish' : 'Parolni oʻrnatish'}</Button></>}>
      <form className="adm-form" onSubmit={e => { e.preventDefault(); submit(); }}>
        {isNew && (
          <>
            <label className="adm-field"><span className="adm-label">Ism familiya</span><input value={name} onChange={e => setName(e.target.value)} autoComplete="off" /></label>
            <label className="adm-field"><span className="adm-label">Email</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" /></label>
            <label className="adm-field"><span className="adm-label">Rol</span>
              <select value={role} onChange={e => setRole(e.target.value)}>{ROLES.map(r => <option key={r.value} value={r.value}>{r.label} — {r.text}</option>)}</select>
            </label>
          </>
        )}
        <label className="adm-field">
          <span className="adm-label">Parol</span>
          <div className="adm-input-row">
            <input value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" />
            <Button variant="soft" size="sm" onClick={() => setPassword(genPassword())}>Yangi</Button>
          </div>
          <span className="adm-help">Kamida 10 belgi, harf va raqam. Foydalanuvchi kirgach “Profil” sahifasida oʻz parolini qoʻyishi mumkin.</span>
        </label>
        <button type="submit" hidden />
      </form>
    </Drawer>
  );
}
