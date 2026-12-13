import { useEffect, useState } from 'react';
import { api } from '../api';
import { Button, FieldInput, Loading, PageHead, useFail, useToast } from '../ui';
import { settingsFields } from '../../../shared/schema';

export default function Settings() {
  const [initial, setInitial] = useState<Record<string, string> | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const fail = useFail();
  const toast = useToast();

  useEffect(() => {
    api<{ values: Record<string, string> }>('/admin/settings').then(r => { setInitial(r.values); setValues(r.values); }).catch(fail);
  }, [fail]);

  if (!initial) return <Loading />;
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);

  const save = async () => {
    const e: Record<string, string> = {};
    for (const s of settingsFields) for (const f of s.fields) {
      if (f.required && !String(values[f.name] ?? '').trim()) e[f.name] = 'Toʻldirilishi shart.';
    }
    if (values.mapEmbed && !values.mapEmbed.startsWith('https://www.google.com/maps/embed')) e.mapEmbed = 'Google Maps embed havolasi “https://www.google.com/maps/embed” bilan boshlanadi.';
    setErrors(e);
    if (Object.keys(e).length) { toast('Belgilangan maydonlarni tekshiring.', 'err'); return; }
    setBusy(true);
    try {
      await api('/admin/settings', { method: 'PUT', body: { values } });
      setInitial(values);
      toast('Sozlamalar saqlandi.');
    } catch (err) { fail(err); } finally { setBusy(false); }
  };

  // Embed kodini toʻliq <iframe …> holida qoʻyishsa ham, src ni ajratib olamiz
  const setValue = (name: string, v: unknown) => {
    let s = String(v ?? '');
    if (name === 'mapEmbed') { const m = s.match(/src="([^"]+)"/); if (m) s = m[1]; }
    setValues(x => ({ ...x, [name]: s }));
    if (errors[name]) setErrors(er => ({ ...er, [name]: '' }));
  };

  return (
    <>
      <PageHead title="Sozlamalar" text="Kompaniya maʼlumotlari, bosh sahifa matnlari, xarita va ijtimoiy tarmoqlar." />
      <form className="adm-settings" onSubmit={e => { e.preventDefault(); save(); }}>
        {settingsFields.map(s => (
          <section key={s.section} className="adm-card">
            <header className="adm-card-head"><h2>{s.section}</h2></header>
            <div className="adm-form adm-form-2">
              {s.fields.map(f => (
                <FieldInput key={f.name} field={f} value={values[f.name]} error={errors[f.name]} onChange={v => setValue(f.name, v)} />
              ))}
            </div>
            {s.section === 'Xarita' && values.mapEmbed?.startsWith('https://www.google.com/maps/embed') && (
              <iframe className="adm-map-preview" title="Xarita koʻrinishi" src={values.mapEmbed} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
            )}
          </section>
        ))}
        <div className={`adm-savebar${dirty ? ' is-dirty' : ''}`}>
          <span>{dirty ? 'Saqlanmagan oʻzgarishlar bor' : 'Barcha oʻzgarishlar saqlangan'}</span>
          <Button variant="ghost" disabled={!dirty} onClick={() => { setValues(initial); setErrors({}); }}>Bekor qilish</Button>
          <Button type="submit" busy={busy} disabled={!dirty}>Saqlash</Button>
        </div>
      </form>
    </>
  );
}
