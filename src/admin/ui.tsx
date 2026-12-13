import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import type { Field } from '../../shared/schema';
import { api, ApiError, fmtBytes, uploadImage, type Media } from './api';
import { cld } from '../lib/cld';

/* =========================================================
   Bildirishnomalar (toast)
   ========================================================= */
type Toast = { id: number; text: string; kind: 'ok' | 'err' };
const ToastCtx = createContext<(text: string, kind?: Toast['kind']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = Date.now() + Math.random();
    setList(l => [...l, { id, text, kind }]);
    setTimeout(() => setList(l => l.filter(t => t.id !== id)), kind === 'err' ? 6000 : 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="adm-toasts" role="status" aria-live="polite">
        {list.map(t => <div key={t.id} className={`adm-toast adm-toast-${t.kind}`}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

/** Xatoni toast sifatida koʻrsatish */
export function useFail() {
  const toast = useToast();
  return useCallback((e: unknown) => toast(e instanceof ApiError ? e.message : 'Kutilmagan xatolik.', 'err'), [toast]);
}

/* =========================================================
   Tasdiqlash oynasi
   ========================================================= */
type ConfirmOpts = { title: string; text?: string; confirm?: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>(resolve => setState({ ...o, resolve })), []);
  useEffect(() => { if (state && ref.current && !ref.current.open) ref.current.showModal(); }, [state]);
  const done = (v: boolean) => { state?.resolve(v); ref.current?.close(); setState(null); };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {state && (
        <dialog ref={ref} className="adm-confirm" onCancel={e => { e.preventDefault(); done(false); }}>
          <h2>{state.title}</h2>
          {state.text && <p>{state.text}</p>}
          <div className="adm-confirm-actions">
            <Button variant="ghost" onClick={() => done(false)}>Bekor qilish</Button>
            <Button variant={state.danger ? 'danger' : 'primary'} onClick={() => done(true)} autoFocus>{state.confirm ?? 'Tasdiqlash'}</Button>
          </div>
        </dialog>
      )}
    </ConfirmCtx.Provider>
  );
}

/* =========================================================
   Asosiy elementlar
   ========================================================= */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'soft'; size?: 'sm' | 'md'; busy?: boolean };
export function Button({ variant = 'primary', size = 'md', busy, className = '', children, disabled, ...rest }: BtnProps) {
  return (
    <button type="button" className={`adm-btn adm-btn-${variant} adm-btn-${size} ${className}`} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy && <span className="adm-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'blue' | 'green' | 'amber' | 'red' | 'ink'; children: ReactNode }) {
  return <span className={`adm-badge adm-badge-${tone}`}>{children}</span>;
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="adm-switch" disabled={disabled} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="adm-empty">
      <svg viewBox="205 25 190 240" aria-hidden="true"><path d="M300 250C240 230 215 170 235 120C252 78 300 55 330 40C318 70 330 90 350 110C380 140 378 200 345 232C332 245 316 251 300 250Z" /></svg>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function PageHead({ title, text, actions }: { title: string; text?: string; actions?: ReactNode }) {
  return (
    <header className="adm-pagehead">
      <div>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      {actions && <div className="adm-pagehead-actions">{actions}</div>}
    </header>
  );
}

export function Loading() {
  return <div className="adm-loading" role="status" aria-label="Yuklanmoqda"><span className="adm-spinner" /></div>;
}

/* =========================================================
   Yon panel (drawer)
   ========================================================= */
export function Drawer({ open, title, onClose, children, footer, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`adm-drawer${wide ? ' adm-drawer-wide' : ''}`} aria-label={title}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === ref.current) onClose(); }}>
      {open && (
        <div className="adm-drawer-inner">
          <header className="adm-drawer-head">
            <h2>{title}</h2>
            <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Yopish">✕</button>
          </header>
          <div className="adm-drawer-body">{children}</div>
          {footer && <footer className="adm-drawer-foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

/* =========================================================
   Sxema boʻyicha maydon
   ========================================================= */
export function FieldInput({ field, value, onChange, error }: { field: Field; value: unknown; onChange: (v: unknown) => void; error?: string }) {
  const id = `f-${field.name}`;
  const label = (
    <span className="adm-label">
      {field.label}
      {field.required && <span className="adm-req" aria-hidden="true">*</span>}
      {field.readonly && <span className="adm-muted">oʻzgarmaydi</span>}
    </span>
  );
  const help = field.help && <span className="adm-help">{field.help}</span>;
  const err = error && <span className="adm-err" role="alert">{error}</span>;
  const str = value == null ? '' : String(value);
  const counter = field.max && (field.type === 'text' || field.type === 'textarea') ? (
    <span className={`adm-counter${str.length > field.max ? ' is-over' : ''}`}>{str.length}/{field.max}</span>
  ) : null;

  if (field.type === 'list') {
    return (
      <div className="adm-field">
        {label}
        <ListEditor value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} />
        {help}{err}
      </div>
    );
  }
  if (field.type === 'image') {
    return (
      <div className="adm-field">
        {label}
        <ImageField value={str} onChange={onChange} />
        {help}{err}
      </div>
    );
  }
  return (
    <label className="adm-field" htmlFor={id}>
      <span className="adm-label-row">{label}{counter}</span>
      {field.type === 'textarea' ? (
        <textarea id={id} rows={4} value={str} readOnly={field.readonly} onChange={e => onChange(e.target.value)} aria-invalid={!!error} />
      ) : field.type === 'select' ? (
        <select id={id} value={str} disabled={field.readonly} onChange={e => onChange(e.target.value)} aria-invalid={!!error}>
          <option value="">Tanlang…</option>
          {field.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input id={id} type={field.type === 'number' ? 'number' : field.type === 'url' ? 'url' : 'text'} value={str}
          readOnly={field.readonly} onChange={e => onChange(field.type === 'number' ? e.target.value : e.target.value)} aria-invalid={!!error} />
      )}
      {help}{err}
    </label>
  );
}

function ListEditor({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const parts = draft.split('\n').map(s => s.trim()).filter(Boolean);
    if (parts.length) onChange([...value, ...parts]);
    setDraft('');
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="adm-list">
      {value.length > 0 && (
        <ol>
          {value.map((v, i) => (
            <li key={i}>
              <input value={v} aria-label={`${i + 1}-element`} onChange={e => { const n = [...value]; n[i] = e.target.value; onChange(n); }} />
              <button type="button" className="adm-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Yuqoriga">↑</button>
              <button type="button" className="adm-icon-btn" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Pastga">↓</button>
              <button type="button" className="adm-icon-btn adm-icon-danger" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Oʻchirish">✕</button>
            </li>
          ))}
        </ol>
      )}
      <div className="adm-list-add">
        <input value={draft} placeholder="Yangi element…" onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <Button variant="soft" size="sm" onClick={add} disabled={!draft.trim()}>Qoʻshish</Button>
      </div>
    </div>
  );
}

/* =========================================================
   Rasm maydoni: yuklash yoki kutubxonadan tanlash
   ========================================================= */
export function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const fail = useFail();
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(0);
    try {
      const m = await uploadImage(file, p => setBusy(p));
      onChange(m.url);
    } catch (e) { fail(e); } finally { setBusy(null); if (input.current) input.current.value = ''; }
  };

  return (
    <div className="adm-image"
      onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
      {value ? (
        <img src={cld(value, 480)} alt="" />
      ) : (
        <div className="adm-image-empty">Rasmni shu yerga tashlang</div>
      )}
      <div className="adm-image-actions">
        <input ref={input} type="file" accept="image/*" hidden onChange={e => upload(e.target.files?.[0])} />
        <Button variant="soft" size="sm" onClick={() => input.current?.click()} busy={busy !== null}>
          {busy !== null ? `Yuklanmoqda ${Math.round(busy * 100)}%` : 'Yuklash'}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setPicking(true)}>Kutubxonadan</Button>
        {value && <Button variant="ghost" size="sm" onClick={() => onChange('')}>Olib tashlash</Button>}
      </div>
      <MediaPicker open={picking} onClose={() => setPicking(false)} onPick={url => { onChange(url); setPicking(false); }} />
    </div>
  );
}

function MediaPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (url: string) => void }) {
  const [items, setItems] = useState<Media[] | null>(null);
  const fail = useFail();
  useEffect(() => {
    if (!open) return;
    api<{ items: Media[] }>('/admin/media').then(r => setItems(r.items)).catch(fail);
  }, [open, fail]);
  return (
    <Drawer open={open} title="Media kutubxonasi" onClose={onClose} wide>
      {!items ? <Loading /> : items.length === 0 ? (
        <Empty title="Kutubxona boʻsh" text="Avval rasm yuklang." />
      ) : (
        <div className="adm-media-grid">
          {items.map(m => (
            <button key={m.id} type="button" className="adm-media-tile" onClick={() => onPick(m.url)}>
              <img src={cld(m.url, 320)} alt={m.name} loading="lazy" />
              <span>{m.name} · {fmtBytes(m.bytes)}</span>
            </button>
          ))}
        </div>
      )}
    </Drawer>
  );
}
