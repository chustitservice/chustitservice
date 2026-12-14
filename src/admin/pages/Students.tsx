import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api, ApiError, fmtDate } from '../api';
import { Badge, Button, Drawer, Empty, Loading, PageHead, useFail, useToast } from '../ui';
import { parseNames } from '../../../shared/certificate';
import { emptyStudent, STUDENT_STATUSES, studentStatusOf, type Student, type StudentData } from '../../../shared/student';
import { useCourseNames } from './CertificateEditor';

type Res = { items: Student[]; total: number; page: number; pages: number; byStatus: Record<string, number>; courses: string[] };

export default function Students() {
  const [params, setParams] = useSearchParams();
  const [res, setRes] = useState<Res | null>(null);
  const [q, setQ] = useState(params.get('q') ?? '');
  const [adding, setAdding] = useState(false);
  const fail = useFail();
  const navigate = useNavigate();

  const status = params.get('status') ?? '';
  const course = params.get('course') ?? '';
  const page = Number(params.get('page') ?? 1);

  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (status) p.set('status', status);
    if (course) p.set('course', course);
    if (params.get('q')) p.set('q', params.get('q')!);
    if (page > 1) p.set('page', String(page));
    api<Res>(`/admin/students?${p}`).then(setRes).catch(fail);
  }, [status, course, page, params, fail]);

  useEffect(() => { load(); }, [load]);

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    if (k !== 'page') p.delete('page');
    setParams(p);
  };

  useEffect(() => {
    const t = setTimeout(() => { if ((params.get('q') ?? '') !== q) setParam('q', q.trim()); }, 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = res ? Object.values(res.byStatus).reduce((a, n) => a + n, 0) : 0;

  return (
    <>
      <PageHead
        title="Oʻquvchilar"
        text="Akademiyada oʻqigan va oʻqiyotgan oʻquvchilar bazasi. Sertifikat berilganda oʻquvchi avtomatik shu yerga qoʻshiladi."
        actions={<Button onClick={() => setAdding(true)}>Oʻquvchi qoʻshish</Button>}
      />

      <div className="adm-tabs" role="tablist" aria-label="Holat boʻyicha">
        <button role="tab" aria-selected={!status} onClick={() => setParam('status', '')}>Barchasi <span>{total}</span></button>
        {STUDENT_STATUSES.map(s => (
          <button key={s.value} role="tab" aria-selected={status === s.value} onClick={() => setParam('status', s.value)}>
            {s.label} <span>{res?.byStatus[s.value] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="adm-filters">
        <input type="search" placeholder="Ism, telefon, guruh yoki kurs boʻyicha qidirish" value={q} onChange={e => setQ(e.target.value)} aria-label="Qidirish" />
        <select value={course} onChange={e => setParam('course', e.target.value)} aria-label="Kurs">
          <option value="">Barcha kurslar</option>
          {res?.courses.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {!res ? <Loading /> : res.items.length === 0 ? (
        <Empty
          title={status || course || q ? 'Oʻquvchi topilmadi' : 'Baza hali boʻsh'}
          text={status || course || q ? 'Filtrlarni oʻzgartirib koʻring.' : 'Oʻquvchilarni qoʻshing yoki sertifikat bering — ular shu yerda paydo boʻladi.'}
          action={!(status || course || q) && <Button onClick={() => setAdding(true)}>Oʻquvchi qoʻshish</Button>}
        />
      ) : (
        <>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Oʻquvchi</th><th>Kurs</th><th>Holat</th><th>Sertifikat</th><th>Qoʻshilgan</th></tr>
              </thead>
              <tbody>
                {res.items.map(s => (
                  <tr key={s.id} onClick={() => navigate(`/admin/oquvchilar/${s.id}`)}>
                    <td>
                      <Link to={`/admin/oquvchilar/${s.id}`} className="adm-cert-name" onClick={e => e.stopPropagation()}>{s.fullName}</Link>
                      <span className="adm-sub">{[s.phone, s.email].filter(Boolean).join(' · ') || '—'}</span>
                    </td>
                    <td>{s.course || '—'}<span className="adm-sub">{s.group}</span></td>
                    <td><Badge tone={studentStatusOf(s.status).tone}>{studentStatusOf(s.status).label}</Badge></td>
                    <td>{s.certCount ? <Badge tone="ink">{s.certCount} ta</Badge> : <span className="adm-muted">—</span>}</td>
                    <td>{fmtDate(s.createdAt, false)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {res.pages > 1 && (
            <nav className="adm-pager" aria-label="Sahifalar">
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>Oldingi</Button>
              <span>{page} / {res.pages}</span>
              <Button variant="ghost" size="sm" disabled={page >= res.pages} onClick={() => setParam('page', String(page + 1))}>Keyingi</Button>
            </nav>
          )}
        </>
      )}

      <AddStudents open={adding} onClose={() => setAdding(false)} onDone={id => { setAdding(false); if (id) navigate(`/admin/oquvchilar/${id}`); else load(); }} />
    </>
  );
}

/** Oʻquvchi maʼlumotlari formasi — qoʻshishda ham, profilda ham */
export function StudentFields({ value, onChange, courses, single = true }: { value: StudentData; onChange: (v: StudentData) => void; courses: string[]; single?: boolean }) {
  const set = <K extends keyof StudentData>(k: K, v: StudentData[K]) => onChange({ ...value, [k]: v });
  return (
    <>
      {single && (
        <label className="adm-field">
          <span className="adm-label">Ism-familiya <span className="adm-req">*</span></span>
          <input type="text" value={value.fullName} onChange={e => set('fullName', e.target.value)} maxLength={80} placeholder="Familiya Ism Otasining ismi" />
        </label>
      )}
      {single && (
        <div className="adm-form adm-form-2">
          <label className="adm-field">
            <span className="adm-label">Telefon</span>
            <input type="text" inputMode="tel" value={value.phone} onChange={e => set('phone', e.target.value)} maxLength={30} placeholder="+998 90 123 45 67" />
          </label>
          <label className="adm-field">
            <span className="adm-label">Email</span>
            <input type="email" value={value.email} onChange={e => set('email', e.target.value)} maxLength={120} placeholder="Ixtiyoriy" />
          </label>
        </div>
      )}
      <label className="adm-field">
        <span className="adm-label">Kurs</span>
        <input type="text" list="student-courses" value={value.course} onChange={e => set('course', e.target.value)} maxLength={120} placeholder="Roʻyxatdan tanlang yoki yozing" />
        <datalist id="student-courses">{courses.map(c => <option key={c} value={c} />)}</datalist>
      </label>
      <div className="adm-form adm-form-2">
        <label className="adm-field">
          <span className="adm-label">Guruh</span>
          <input type="text" value={value.group} onChange={e => set('group', e.target.value)} maxLength={60} placeholder="Masalan: FB-24-1" />
        </label>
        <label className="adm-field">
          <span className="adm-label">Boshlagan sana</span>
          <input type="date" value={value.startDate} onChange={e => set('startDate', e.target.value)} />
        </label>
      </div>
      <label className="adm-field">
        <span className="adm-label">Holat</span>
        <select value={value.status} onChange={e => set('status', e.target.value as StudentData['status'])}>
          {STUDENT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </label>
      {single && (
        <label className="adm-field">
          <span className="adm-label">Izoh</span>
          <textarea rows={3} value={value.note} onChange={e => set('note', e.target.value)} maxLength={1000} placeholder="Faqat admin panelda koʻrinadi" />
        </label>
      )}
    </>
  );
}

function AddStudents({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id?: string) => void }) {
  const [bulk, setBulk] = useState(false);
  const [data, setData] = useState<StudentData>(emptyStudent);
  const [namesText, setNamesText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const courses = useCourseNames();
  const names = useMemo(() => parseNames(namesText), [namesText]);

  useEffect(() => { if (open) { setData(emptyStudent()); setNamesText(''); setError(''); } }, [open]);

  const submit = async (e?: FormEvent, allowDuplicate = false) => {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api<{ id?: string; created: number; skipped?: number }>('/admin/students', {
        method: 'POST',
        body: bulk ? { data, names } : { data, allowDuplicate },
      });
      toast(bulk ? `${r.created} ta oʻquvchi qoʻshildi${r.skipped ? `, ${r.skipped} tasi bazada bor edi` : ''}.` : 'Oʻquvchi qoʻshildi.');
      onDone(r.id);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'duplicate' && !allowDuplicate) {
        setError(`${err.message} Baribir yangisini qoʻshish uchun tugmani yana bosing.`);
        setBusy(false);
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Xatolik.');
    } finally { setBusy(false); }
  };

  const dupWarned = error.includes('Baribir');

  return (
    <Drawer
      open={open}
      title={bulk ? 'Guruhni qoʻshish' : 'Oʻquvchi qoʻshish'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Bekor qilish</Button>
          <Button busy={busy} disabled={bulk ? names.length === 0 : data.fullName.trim().length < 3} onClick={() => submit(undefined, dupWarned)}>
            {bulk ? `${names.length || ''} ta oʻquvchini qoʻshish`.trim() : dupWarned ? 'Baribir qoʻshish' : 'Qoʻshish'}
          </Button>
        </>
      }
    >
      <form className="adm-form" onSubmit={e => submit(e, dupWarned)} noValidate>
        <div className="adm-cert-mode" role="radiogroup" aria-label="Nechta oʻquvchi">
          <button type="button" role="radio" aria-checked={!bulk} onClick={() => setBulk(false)}>Bitta oʻquvchi</button>
          <button type="button" role="radio" aria-checked={bulk} onClick={() => setBulk(true)}>Butun guruh</button>
        </div>
        {bulk && (
          <label className="adm-field">
            <span className="adm-label-row">
              <span className="adm-label">Ism-familiyalar <span className="adm-req">*</span></span>
              <span className="adm-counter">{names.length} ta</span>
            </span>
            <textarea rows={8} value={namesText} onChange={e => setNamesText(e.target.value)} placeholder={'Aliyev Vali\nKarimova Malika\n…'} />
            <span className="adm-help">Har qatorga bitta ism. Bazada bor ismlar qayta qoʻshilmaydi.</span>
          </label>
        )}
        <StudentFields value={data} onChange={setData} courses={courses} single={!bulk} />
        {error && <p className="adm-err" role="alert">{error}</p>}
        <button type="submit" hidden />
      </form>
    </Drawer>
  );
}
