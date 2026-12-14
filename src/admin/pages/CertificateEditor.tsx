import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { api, fmtDate } from '../api';
import { Badge, Button, Loading, PageHead, useConfirm, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';
import {
  CERT_DIRECTIONS, CERT_THEMES, CERT_TYPES, emptyCert, parseNames, sanitizeCert,
  type CertData, type CertDirection, type Certificate,
} from '../../../shared/certificate';
import { CertificateSVG } from '../../certificate/CertificateSVG';
import { downloadPng } from '../../certificate/export';
import { courses as staticCourses, directions as staticDirections } from '../../data/content';
import { PrintBatch, verifyUrl } from './Certificates';

const SIGNERS_KEY = 'cit_cert_signers';
const GRADES = ['Aʼlo', 'Yaxshi', 'Qoniqarli', '100 ball', '95 ball', '90 ball'];

type SiteContent = { courses: { name: string }[]; directions: { key: string; items: string[] }[] };
let contentCache: Promise<SiteContent | null> | null = null;
/** Saytdagi kurslar va yoʻnalishlar (bazadagi kontent boʻlsa — undan, aks holda statik) */
function useSiteContent() {
  const [content, setContent] = useState<SiteContent | null>(null);
  useEffect(() => {
    contentCache ??= fetch('/api/content').then(r => (r.status === 200 ? r.json() : null)).catch(() => null);
    contentCache.then(setContent);
  }, []);
  return content;
}

/** Akademiya kurslari nomlari (oʻquvchilar formasi uchun) */
export function useCourseNames() {
  const content = useSiteContent();
  return useMemo(() => {
    const talim = (content?.directions ?? staticDirections).find(d => d.key === 'talim')?.items ?? [];
    return [...new Set([...(content?.courses ?? staticCourses).map(c => c.name), ...talim])];
  }, [content]);
}

/** Kurs nomlari: saytdagi kurslar + har yoʻnalishning xizmatlari */
function useSuggestions(direction: CertDirection) {
  const content = useSiteContent();
  return useMemo(() => {
    const dirs = content?.directions ?? staticDirections;
    const items = dirs.find(d => d.key === direction)?.items ?? [];
    const courseNames = (content?.courses ?? staticCourses).map(c => c.name);
    return [...new Set(direction === 'talim' ? [...courseNames, ...items] : items)];
  }, [content, direction]);
}

function initialDraft(): CertData {
  const d = emptyCert();
  try {
    const saved = JSON.parse(localStorage.getItem(SIGNERS_KEY) ?? 'null');
    if (Array.isArray(saved) && saved.length) d.signers = saved;
  } catch { /* eʼtiborsiz */ }
  if (d.signers.length < 2) d.signers.push({ name: '', role: '' });
  return d;
}

export default function CertificateEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'yangi';
  const navigate = useNavigate();
  const toast = useToast();
  const fail = useFail();
  const confirm = useConfirm();
  const { user } = useSession();

  const [saved, setSaved] = useState<Certificate | null>(null);
  const [draft, setDraft] = useState<CertData>(initialDraft);
  const [bulk, setBulk] = useState(false);
  const [namesText, setNamesText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [png, setPng] = useState(false);
  const [printing, setPrinting] = useState<Certificate[] | null>(null);
  const [created, setCreated] = useState<Certificate[] | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [params] = useSearchParams();
  // Bazadagi oʻquvchiga bogʻlash (profildan kelganda yoki ism boʻyicha tanlanganda)
  const [student, setStudent] = useState<StudentRef | null>(null);

  useEffect(() => {
    setCreated(null);
    setError('');
    if (isNew) {
      setSaved(null);
      setStudent(null);
      setDraft(initialDraft());
      const sid = params.get('student');
      if (sid) {
        setBulk(false);
        api<{ item: StudentRef & { course: string } }>(`/admin/students/${sid}`).then(r => {
          setStudent({ id: r.item.id, fullName: r.item.fullName, course: r.item.course, group: r.item.group });
          setDraft(d => ({ ...d, fullName: r.item.fullName, course: d.course || r.item.course }));
        }).catch(fail);
      }
      return;
    }
    api<{ item: Certificate }>(`/admin/certificates/${id}`).then(r => {
      setSaved(r.item);
      const { fullName, direction, type, course, hours, grade, startDate, issueDate, signers } = r.item;
      setDraft({ fullName, direction, type, course, hours, grade, startDate, issueDate, signers: signers.length < 2 ? [...signers, { name: '', role: '' }] : signers });
    }).catch(e => { fail(e); navigate('/admin/sertifikatlar', { replace: true }); });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const suggestions = useSuggestions(draft.direction);
  const names = useMemo(() => parseNames(namesText), [namesText]);
  const set = <K extends keyof CertData>(k: K, v: CertData[K]) => { setDraft(d => ({ ...d, [k]: v })); setError(''); };
  const setSigner = (i: number, k: 'name' | 'role', v: string) => set('signers', draft.signers.map((s, j) => (j === i ? { ...s, [k]: v } : s)));

  const previewCert = {
    ...draft,
    fullName: bulk ? (names[0] ?? '') : draft.fullName,
    number: saved?.number,
    code: saved?.code,
    status: saved?.status,
  };

  const dirty = saved ? JSON.stringify(sanitizeCert(draft as unknown as Record<string, unknown>)) !== JSON.stringify(sanitizeCert(saved as unknown as Record<string, unknown>)) : true;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const check = sanitizeCert(draft as unknown as Record<string, unknown>, { nameRequired: !bulk });
    if (!check.ok) { setError(check.error); return; }
    if (bulk && names.length === 0) { setError('Kamida bitta ism kiriting (har qatorga bittadan).'); return; }
    setBusy(true);
    try {
      localStorage.setItem(SIGNERS_KEY, JSON.stringify(check.value.signers));
      if (saved) {
        const r = await api<{ item: Certificate }>(`/admin/certificates/${saved.id}`, { method: 'PATCH', body: { data: check.value } });
        setSaved(r.item);
        toast('Sertifikat saqlandi.');
      } else {
        const r = await api<{ items: Certificate[]; createdStudents: number }>('/admin/certificates', {
          method: 'POST',
          body: { data: check.value, names: bulk ? names : undefined, studentId: !bulk && student ? student.id : undefined },
        });
        const added = r.createdStudents ? ` Bazaga ${r.createdStudents} ta yangi oʻquvchi qoʻshildi.` : '';
        if (r.items.length === 1) {
          toast(`Sertifikat yaratildi: ${r.items[0].number}.${added}`);
          navigate(`/admin/sertifikatlar/${r.items[0].id}`, { replace: true });
        } else {
          toast(`${r.items.length} ta sertifikat yaratildi.${added}`);
          setCreated(r.items);
          setNamesText('');
        }
      }
    } catch (err) { fail(err); } finally { setBusy(false); }
  };

  const svg = () => previewRef.current?.querySelector('svg') as SVGSVGElement | null;

  const exportPng = async () => {
    const el = svg();
    if (!el || !saved) return;
    setPng(true);
    try { await downloadPng(el, `${saved.number}_${saved.fullName}`); } catch (e) { fail(e); } finally { setPng(false); }
  };

  const copyLink = async () => {
    if (!saved) return;
    await navigator.clipboard.writeText(verifyUrl(saved)).then(() => toast('Tekshiruv havolasi nusxalandi.'), () => toast(verifyUrl(saved)));
  };

  const setStatus = async (status: 'active' | 'revoked') => {
    if (!saved) return;
    let reason = '';
    if (status === 'revoked') {
      const ok = await confirm({ title: 'Sertifikatni bekor qilasizmi?', text: `${saved.number} — ${saved.fullName}. Tekshiruv sahifasida u "Bekor qilingan" deb koʻrinadi. Keyinroq qayta tiklash mumkin.`, confirm: 'Bekor qilish', danger: true });
      if (!ok) return;
      reason = 'Administrator tomonidan bekor qilingan';
    }
    try {
      const r = await api<{ item: Certificate }>(`/admin/certificates/${saved.id}`, { method: 'PATCH', body: { status, reason } });
      setSaved(r.item);
      toast(status === 'revoked' ? 'Sertifikat bekor qilindi.' : 'Sertifikat qayta tiklandi.');
    } catch (e) { fail(e); }
  };

  const remove = async () => {
    if (!saved) return;
    const ok = await confirm({ title: 'Sertifikatni butunlay oʻchirasizmi?', text: `${saved.number} — ${saved.fullName}. Bu amalni ortga qaytarib boʻlmaydi, QR-kod ishlamay qoladi. Odatda "Bekor qilish" yetarli.`, confirm: 'Oʻchirish', danger: true });
    if (!ok) return;
    try {
      await api(`/admin/certificates/${saved.id}`, { method: 'DELETE' });
      toast('Sertifikat oʻchirildi.');
      navigate('/admin/sertifikatlar', { replace: true });
    } catch (e) { fail(e); }
  };

  if (!isNew && !saved) return <Loading />;

  return (
    <>
      <PageHead
        title={saved ? saved.number : 'Yangi sertifikat'}
        text={saved ? `${saved.fullName} · ${fmtDate(saved.createdAt)} da ${saved.createdBy} tomonidan berilgan` : 'Maʼlumotlarni kiriting — oʻng tomonda sertifikat qanday chiqishi darhol koʻrinadi.'}
        actions={<Link to="/admin/sertifikatlar" className="adm-btn adm-btn-ghost adm-btn-sm">← Barcha sertifikatlar</Link>}
      />

      {created && (
        <div className="adm-card adm-cert-created">
          <div>
            <strong>{created.length} ta sertifikat yaratildi</strong>
            <p className="adm-muted">{created[0].number} — {created[created.length - 1].number}</p>
          </div>
          <div className="adm-pagehead-actions">
            <Button onClick={() => setPrinting(created)} busy={!!printing}>Hammasini PDF / chop etish</Button>
            <Link to="/admin/sertifikatlar" className="adm-btn adm-btn-ghost adm-btn-md">Roʻyxatga oʻtish</Link>
          </div>
        </div>
      )}

      <div className="adm-cert-layout">
        <form className="adm-card adm-form adm-cert-form" onSubmit={submit} noValidate>
          <fieldset className="adm-cert-dirs">
            <legend className="adm-label">Yoʻnalish</legend>
            {CERT_DIRECTIONS.map(t => (
              <label key={t.key} className="adm-cert-dirpick" style={{ '--dir': t.band, '--dir-ink': t.bandInk } as React.CSSProperties}>
                <input type="radio" name="direction" value={t.key} checked={draft.direction === t.key} onChange={() => set('direction', t.key)} />
                <span>{t.label}</span>
              </label>
            ))}
          </fieldset>

          <label className="adm-field">
            <span className="adm-label">Sertifikat turi</span>
            <select value={draft.type} onChange={e => set('type', e.target.value as CertData['type'])}>
              {CERT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>

          {!saved && (
            <div className="adm-cert-mode" role="radiogroup" aria-label="Nechta sertifikat">
              <button type="button" role="radio" aria-checked={!bulk} onClick={() => setBulk(false)}>Bitta oʻquvchi</button>
              <button type="button" role="radio" aria-checked={bulk} onClick={() => setBulk(true)}>Butun guruh</button>
            </div>
          )}

          {bulk && !saved ? (
            <label className="adm-field">
              <span className="adm-label-row">
                <span className="adm-label">Ism-familiyalar <span className="adm-req">*</span></span>
                <span className="adm-counter">{names.length} ta</span>
              </span>
              <textarea rows={7} value={namesText} onChange={e => { setNamesText(e.target.value); setError(''); }} placeholder={'Aliyev Vali\nKarimova Malika\n…'} />
              <span className="adm-help">Har qatorga bitta ism. Excel'dan ustunni nusxalab qoʻyish mumkin. Takrorlar olib tashlanadi.</span>
            </label>
          ) : (
            <StudentPicker
              value={draft.fullName}
              student={saved ? null : student}
              disabled={!!saved}
              onChange={v => { set('fullName', v); if (student && v !== student.fullName) setStudent(null); }}
              onPick={st => { setStudent(st); setDraft(d => ({ ...d, fullName: st.fullName, course: d.course || st.course })); setError(''); }}
              autoFocus={isNew && !params.get('student')}
            />
          )}

          <label className="adm-field">
            <span className="adm-label">{draft.type === 'participation' ? 'Trening / seminar nomi' : 'Kurs yoki dastur nomi'} <span className="adm-req">*</span></span>
            <input type="text" list="cert-courses" value={draft.course} onChange={e => set('course', e.target.value)} maxLength={120} placeholder="Roʻyxatdan tanlang yoki yozing" />
            <datalist id="cert-courses">{suggestions.map(s => <option key={s} value={s} />)}</datalist>
          </label>

          <div className="adm-form adm-form-2">
            <label className="adm-field">
              <span className="adm-label">Hajmi (soat)</span>
              <input type="number" min={1} max={2000} value={draft.hours ?? ''} onChange={e => set('hours', e.target.value === '' ? null : Number(e.target.value))} placeholder="Masalan: 120" />
            </label>
            <label className="adm-field">
              <span className="adm-label">Natija / baho</span>
              <input type="text" list="cert-grades" value={draft.grade} onChange={e => set('grade', e.target.value)} maxLength={40} placeholder="Ixtiyoriy" />
              <datalist id="cert-grades">{GRADES.map(g => <option key={g} value={g} />)}</datalist>
            </label>
            <label className="adm-field">
              <span className="adm-label">Boshlangan sana</span>
              <input type="date" value={draft.startDate} max={draft.issueDate} onChange={e => set('startDate', e.target.value)} />
            </label>
            <label className="adm-field">
              <span className="adm-label">Berilgan sana <span className="adm-req">*</span></span>
              <input type="date" value={draft.issueDate} onChange={e => set('issueDate', e.target.value)} />
            </label>
          </div>

          <fieldset className="adm-cert-signers">
            <legend className="adm-label">Imzolar</legend>
            {draft.signers.slice(0, 2).map((s, i) => (
              <div key={i} className="adm-form adm-form-2">
                <input type="text" aria-label={`${i + 1}-imzo: ism`} value={s.name} onChange={e => setSigner(i, 'name', e.target.value)} maxLength={60} placeholder={i === 0 ? 'Ism Familiya *' : 'Ikkinchi imzo (ixtiyoriy)'} />
                <input type="text" aria-label={`${i + 1}-imzo: lavozim`} value={s.role} onChange={e => setSigner(i, 'role', e.target.value)} maxLength={60} placeholder={i === 0 ? 'Direktor' : 'Masalan: Kurs mentori'} />
              </div>
            ))}
            <span className="adm-help">Imzolar keyingi sertifikatlar uchun eslab qolinadi.</span>
          </fieldset>

          {error && <p className="adm-err" role="alert">{error}</p>}

          <Button type="submit" busy={busy} disabled={!!saved && !dirty}>
            {saved ? (dirty ? 'Oʻzgarishlarni saqlash' : 'Saqlangan') : bulk ? `${names.length || ''} ta sertifikat yaratish`.trim() : 'Sertifikat yaratish'}
          </Button>
        </form>

        <section className="adm-cert-side" aria-label="Sertifikat koʻrinishi">
          <div className="adm-cert-preview" ref={previewRef}>
            <CertificateSVG cert={previewCert} verifyUrl={saved ? verifyUrl(saved) : undefined} />
          </div>
          {bulk && !saved && names.length > 1 && <p className="adm-muted">Namunada birinchi ism koʻrsatilgan. Har bir oʻquvchiga alohida raqam va QR-kod beriladi.</p>}

          {saved ? (
            <div className="adm-card adm-cert-panel">
              <div className="adm-cert-meta">
                <div><span className="adm-muted">Holat</span>{saved.status === 'revoked' ? <Badge tone="red">Bekor qilingan</Badge> : <Badge tone="green">Amalda</Badge>}</div>
                <div><span className="adm-muted">Tekshiruv kodi</span><strong className="adm-cert-code">{saved.code}</strong></div>
                <div><span className="adm-muted">Yoʻnalish</span><strong>{CERT_THEMES[saved.direction].label}</strong></div>
              </div>
              <label className="adm-field">
                <span className="adm-label">Ommaviy havola</span>
                <div className="adm-input-row">
                  <input type="text" readOnly value={verifyUrl(saved)} onFocus={e => e.currentTarget.select()} />
                  <Button variant="soft" onClick={copyLink}>Nusxalash</Button>
                </div>
                <span className="adm-help">Oʻquvchiga yuboring: havola orqali istalgan kishi sertifikat haqiqiyligini tekshira oladi, uni LinkedIn profiliga qoʻshish mumkin.</span>
              </label>
              {saved.studentId && <Link className="adm-link" to={`/admin/oquvchilar/${saved.studentId}`}>Oʻquvchi profili va boshqa sertifikatlari →</Link>}
              <div className="adm-cert-actions">
                <Button onClick={() => setPrinting([saved])} busy={!!printing} disabled={dirty}>PDF / chop etish</Button>
                <Button variant="ghost" onClick={exportPng} busy={png} disabled={dirty}>PNG yuklab olish</Button>
                <a className="adm-btn adm-btn-ghost adm-btn-md" href={verifyUrl(saved)} target="_blank" rel="noopener">Tekshiruv sahifasi ↗</a>
              </div>
              {dirty && <p className="adm-note-line">Avval oʻzgarishlarni saqlang — yuklab olinadigan fayl saqlangan maʼlumotdan tayyorlanadi.</p>}
              <div className="adm-cert-danger">
                {saved.status === 'revoked'
                  ? <Button variant="soft" size="sm" onClick={() => setStatus('active')}>Qayta tiklash</Button>
                  : <Button variant="ghost" size="sm" onClick={() => setStatus('revoked')}>Bekor qilish</Button>}
                {user.role === 'admin' && <Button variant="ghost" size="sm" onClick={remove}>Oʻchirish</Button>}
              </div>
            </div>
          ) : (
            <p className="adm-muted">Saqlangandan soʻng sertifikatga raqam, tekshiruv kodi va QR-kod beriladi; keyin PDF yoki PNG qilib yuklab olish mumkin.</p>
          )}
        </section>
      </div>

      {printing && <PrintBatch items={printing} onDone={() => setPrinting(null)} />}
    </>
  );
}

type StudentRef = { id: string; fullName: string; course: string; group?: string };

/** Ism maydoni: yozilganda bazadagi oʻquvchilar taklif qilinadi; tanlanmasa — server ism boʻyicha topadi yoki yangisini yaratadi */
function StudentPicker({ value, student, disabled, onChange, onPick, autoFocus }: {
  value: string; student: StudentRef | null; disabled?: boolean; autoFocus?: boolean;
  onChange: (v: string) => void; onPick: (s: StudentRef) => void;
}) {
  const [list, setList] = useState<StudentRef[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (disabled || student || value.trim().length < 2) { setList([]); return; }
    const t = setTimeout(() => {
      api<{ items: StudentRef[] }>(`/admin/students/search?q=${encodeURIComponent(value.trim())}`).then(r => { setList(r.items); setActive(0); }).catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [value, student, disabled]);

  const pick = (s: StudentRef) => { onPick(s); setOpen(false); };
  const show = open && list.length > 0 && !student;

  return (
    <div className="adm-field adm-picker">
      <span className="adm-label-row">
        <label className="adm-label" htmlFor="cert-name">Ism-familiya <span className="adm-req">*</span></label>
        {student && <span className="adm-badge adm-badge-green">Bazadagi oʻquvchi</span>}
      </span>
      <input
        id="cert-name" type="text" value={value} maxLength={80} autoFocus={autoFocus} disabled={disabled} autoComplete="off"
        placeholder="Ism-familiyani yozing"
        role="combobox" aria-expanded={show} aria-controls="cert-name-list" aria-autocomplete="list"
        onChange={e => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={e => {
          if (!show) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, list.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(list[active]); }
          else if (e.key === 'Escape') setOpen(false);
        }}
      />
      {show && (
        <ul className="adm-picker-list" id="cert-name-list" role="listbox">
          {list.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === active} onMouseDown={e => { e.preventDefault(); pick(s); }} onMouseEnter={() => setActive(i)}>
              <strong>{s.fullName}</strong>
              <span>{[s.course, s.group].filter(Boolean).join(' · ') || 'Kurs koʻrsatilmagan'}</span>
            </li>
          ))}
        </ul>
      )}
      {!student && !disabled && !show && value.trim().length >= 3 && <span className="adm-help">Bazadan tanlanmasa, shu ism bilan oʻquvchi topiladi yoki yangisi yaratiladi.</span>}
    </div>
  );
}
