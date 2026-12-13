import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { api, timeAgo, type Item } from '../api';
import { Badge, Button, Drawer, Empty, FieldInput, Loading, PageHead, Switch, useConfirm, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';
import { getCollection, type CollectionDef } from '../../../shared/schema';
import { cld } from '../../lib/cld';

export default function Collection() {
  const { col = '' } = useParams();
  const def = getCollection(col);
  const { status } = useSession();
  if (!def) return <Empty title="Boʻlim topilmadi" />;
  if (status && !status.seeded) {
    return (
      <>
        <PageHead title={def.title} />
        <Empty title="Kontent hali bazaga yuklanmagan" text="Boshqaruv paneli sahifasidan “Kontentni yuklash” tugmasini bosing." />
      </>
    );
  }
  return <Editor key={def.key} def={def} />;
}

function Editor({ def }: { def: CollectionDef }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  const [filter, setFilter] = useState('');
  const fail = useFail();
  const toast = useToast();
  const confirm = useConfirm();
  const dragId = useRef<string | null>(null);

  const load = useCallback(() => api<{ items: Item[] }>(`/admin/items/${def.key}`).then(r => setItems(r.items)).catch(fail), [def.key, fail]);
  useEffect(() => { load(); }, [load]);

  const label = (it: Item) => String(it.data[def.titleField] ?? '') || 'Nomsiz';
  const sub = (it: Item) => {
    if (!def.subtitleField) return '';
    const v = it.data[def.subtitleField];
    const f = def.fields.find(x => x.name === def.subtitleField);
    return f?.options?.find(o => o.value === v)?.label ?? String(v ?? '');
  };

  const shown = useMemo(() => {
    if (!items) return [];
    const q = filter.trim().toLowerCase();
    return q ? items.filter(it => JSON.stringify(it.data).toLowerCase().includes(q)) : items;
  }, [items, filter]);

  const togglePublished = async (it: Item, published: boolean) => {
    setItems(list => list && list.map(x => (x.id === it.id ? { ...x, published } : x)));
    try {
      await api(`/admin/items/${def.key}/${it.id}`, { method: 'PUT', body: { published } });
      toast(published ? 'Saytda eʼlon qilindi.' : 'Saytdan yashirildi.');
    } catch (e) { fail(e); load(); }
  };

  const remove = async (it: Item) => {
    if (!(await confirm({ title: `“${label(it)}” oʻchirilsinmi?`, text: 'Element saytdan va bazadan butunlay oʻchiriladi. Vaqtincha olib tashlash uchun “Saytda” tugmasini oʻchiring.', confirm: 'Oʻchirish', danger: true }))) return;
    try {
      await api(`/admin/items/${def.key}/${it.id}`, { method: 'DELETE' });
      setItems(list => list && list.filter(x => x.id !== it.id));
      toast('Oʻchirildi.');
    } catch (e) { fail(e); }
  };

  const saveOrder = async (next: Item[]) => {
    setItems(next);
    try { await api(`/admin/items/${def.key}/reorder`, { method: 'POST', body: { ids: next.map(i => i.id) } }); }
    catch (e) { fail(e); load(); }
  };

  const move = (i: number, d: number) => {
    if (!items) return;
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    saveOrder(next);
  };

  const onDrop = (targetId: string) => {
    if (!items || !dragId.current || dragId.current === targetId) return;
    const from = items.findIndex(i => i.id === dragId.current);
    const to = items.findIndex(i => i.id === targetId);
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    dragId.current = null;
    saveOrder(next);
  };

  const hidden = items?.filter(i => !i.published).length ?? 0;
  const [seeding, setSeeding] = useState(false);
  const loadDefaults = async () => {
    setSeeding(true);
    try {
      const r = await api<{ count: number }>(`/admin/items/${def.key}/defaults`, { method: 'POST' });
      toast(`${r.count} ta element yuklandi.`);
      load();
    } catch (e) { fail(e); } finally { setSeeding(false); }
  };

  return (
    <>
      <PageHead
        title={def.title}
        text={def.hint ?? 'Tartibni oʻzgartirish uchun qatorlarni sudrang. “Saytda” tugmasi elementni saytda koʻrsatadi yoki yashiradi.'}
        actions={!def.fixed && <Button onClick={() => setEditing('new')}>Yangi qoʻshish</Button>}
      />

      {items && items.length > 6 && (
        <div className="adm-filters">
          <input type="search" placeholder="Qidirish…" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Qidirish" />
        </div>
      )}

      {hidden > 0 && (
        <p className="adm-note-line">{hidden} ta element saytda koʻrinmaydi. Namuna maʼlumotlarni haqiqiysi bilan almashtirib, soʻng eʼlon qiling.</p>
      )}

      {!items ? <Loading /> : items.length === 0 ? (
        <Empty
          title="Hali element yoʻq"
          text="Saytdagi standart elementlarni yuklab, keyin tahrirlashingiz yoki noldan qoʻshishingiz mumkin."
          action={(
            <div className="adm-empty-actions">
              <Button variant="soft" onClick={loadDefaults} busy={seeding}>Standart elementlarni yuklash</Button>
              {!def.fixed && <Button onClick={() => setEditing('new')}>Yangi qoʻshish</Button>}
            </div>
          )}
        />
      ) : (
        <ul className="adm-rows">
          {shown.map(it => {
            const i = items.indexOf(it);
            const img = def.imageField ? String(it.data[def.imageField] ?? '') : '';
            return (
              <li key={it.id} className={`adm-row${it.published ? '' : ' is-hidden'}`}
                draggable={!filter} onDragStart={() => { dragId.current = it.id; }}
                onDragOver={e => e.preventDefault()} onDrop={() => onDrop(it.id)}>
                <span className="adm-grip" aria-hidden="true">⋮⋮</span>
                {def.imageField && (
                  <span className="adm-thumb">{img ? <img src={cld(img, 120)} alt="" /> : <span aria-hidden="true">{label(it).slice(0, 1)}</span>}</span>
                )}
                <button type="button" className="adm-row-main" onClick={() => setEditing(it)}>
                  <strong>{label(it)}</strong>
                  <span>
                    {sub(it)}
                    {!it.published && <Badge tone="amber">Yashirin</Badge>}
                    {it.updatedAt && <span className="adm-muted">· {it.updatedBy}, {timeAgo(it.updatedAt)}</span>}
                  </span>
                </button>
                <div className="adm-row-tools">
                  <span className="adm-row-switch"><Switch checked={it.published} onChange={v => togglePublished(it, v)} label={`${label(it)} saytda`} /><small>Saytda</small></span>
                  <button type="button" className="adm-icon-btn" onClick={() => move(i, -1)} disabled={i === 0 || !!filter} aria-label="Yuqoriga">↑</button>
                  <button type="button" className="adm-icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1 || !!filter} aria-label="Pastga">↓</button>
                  {!def.fixed && <button type="button" className="adm-icon-btn adm-icon-danger" onClick={() => remove(it)} aria-label={`${label(it)} — oʻchirish`}>✕</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ItemForm def={def} item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
    </>
  );
}

function ItemForm({ def, item, onClose, onSaved }: { def: CollectionDef; item: Item | 'new' | null; onClose: () => void; onSaved: () => void }) {
  const isNew = item === 'new';
  const initial = useMemo(() => (item && item !== 'new' ? item.data : {}), [item]);
  const [data, setData] = useState<Record<string, unknown>>({});
  const [published, setPublished] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const fail = useFail();
  const toast = useToast();
  const confirm = useConfirm();

  useEffect(() => {
    setData({ ...initial });
    setPublished(item && item !== 'new' ? item.published : true);
    setErrors({});
  }, [item, initial]);

  const dirty = JSON.stringify(data) !== JSON.stringify(initial) || (item !== 'new' && item !== null && published !== item.published);

  const close = async () => {
    if (dirty && !(await confirm({ title: 'Saqlanmagan oʻzgarishlar bor', text: 'Yopsangiz, kiritilgan oʻzgarishlar yoʻqoladi.', confirm: 'Yopish', danger: true }))) return;
    onClose();
  };

  const validate = () => {
    const e: Record<string, string> = {};
    for (const f of def.fields) {
      const v = data[f.name];
      if (f.required && (v === undefined || v === null || String(v).trim() === '')) e[f.name] = 'Toʻldirilishi shart.';
      if (f.max && typeof v === 'string' && v.length > f.max) e[f.name] = `Koʻpi bilan ${f.max} belgi.`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) { toast('Belgilangan maydonlarni toʻldiring.', 'err'); return; }
    setBusy(true);
    try {
      if (isNew) await api(`/admin/items/${def.key}`, { method: 'POST', body: { data, published } });
      else if (item) await api(`/admin/items/${def.key}/${item.id}`, { method: 'PUT', body: { data, published } });
      toast(isNew ? 'Qoʻshildi.' : 'Saqlandi. Saytda bir daqiqa ichida yangilanadi.');
      onSaved();
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  return (
    <Drawer open={item !== null} title={isNew ? `${def.title}: yangi` : `${def.title}: tahrirlash`} onClose={close}
      footer={(
        <>
          <label className="adm-inline-switch">
            <Switch checked={published} onChange={setPublished} label="Saytda koʻrsatish" />
            Saytda koʻrsatish
          </label>
          <span className="adm-spacer" />
          <Button variant="ghost" onClick={close}>Bekor qilish</Button>
          <Button onClick={save} busy={busy} disabled={!dirty && !isNew}>{isNew ? 'Qoʻshish' : 'Saqlash'}</Button>
        </>
      )}>
      <form className="adm-form" onSubmit={e => { e.preventDefault(); save(); }}>
        {def.fields.map(f => (
          <FieldInput key={f.name} field={f} value={data[f.name]} error={errors[f.name]}
            onChange={v => { setData(d => ({ ...d, [f.name]: v })); if (errors[f.name]) setErrors(er => ({ ...er, [f.name]: '' })); }} />
        ))}
        <button type="submit" hidden />
      </form>
    </Drawer>
  );
}
