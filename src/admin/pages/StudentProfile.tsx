import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, fmtDate } from '../api';
import { Badge, Button, Empty, Loading, PageHead, useConfirm, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';
import { CERT_THEMES, certTypeOf, type Certificate } from '../../../shared/certificate';
import { sanitizeStudent, studentStatusOf, type Student, type StudentData } from '../../../shared/student';
import { StudentFields } from './Students';
import { useCourseNames } from './CertificateEditor';
import { DirDot, verifyUrl } from './Certificates';

const pick = (s: Student): StudentData => ({
  fullName: s.fullName, phone: s.phone, email: s.email, course: s.course, group: s.group, status: s.status, startDate: s.startDate, note: s.note,
});

export default function StudentProfile() {
  const { id = '' } = useParams();
  const [student, setStudent] = useState<Student | null>(null);
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [draft, setDraft] = useState<StudentData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const courses = useCourseNames();
  const navigate = useNavigate();
  const toast = useToast();
  const fail = useFail();
  const confirm = useConfirm();
  const { user } = useSession();

  useEffect(() => {
    api<{ item: Student; certificates: Certificate[] }>(`/admin/students/${id}`).then(r => {
      setStudent(r.item);
      setCerts(r.certificates);
      setDraft(pick(r.item));
    }).catch(e => { fail(e); navigate('/admin/oquvchilar', { replace: true }); });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!student || !draft) return <Loading />;

  const dirty = JSON.stringify(sanitizeStudent(draft as unknown as Record<string, unknown>)) !== JSON.stringify(sanitizeStudent(pick(student) as unknown as Record<string, unknown>));
  const st = studentStatusOf(student.status);

  const save = async () => {
    const check = sanitizeStudent(draft as unknown as Record<string, unknown>);
    if (!check.ok) { setError(check.error); return; }
    setBusy(true);
    setError('');
    try {
      const r = await api<{ item: Student }>(`/admin/students/${id}`, { method: 'PUT', body: { data: check.value } });
      setStudent({ ...student, ...r.item });
      setDraft(pick({ ...student, ...r.item }));
      toast('Oʻquvchi maʼlumotlari saqlandi.');
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const remove = async () => {
    const ok = await confirm({ title: 'Oʻquvchini oʻchirasizmi?', text: `${student.fullName} bazadan butunlay oʻchiriladi. Bu amalni ortga qaytarib boʻlmaydi.`, confirm: 'Oʻchirish', danger: true });
    if (!ok) return;
    try {
      await api(`/admin/students/${id}`, { method: 'DELETE' });
      toast('Oʻquvchi oʻchirildi.');
      navigate('/admin/oquvchilar', { replace: true });
    } catch (e) { fail(e); }
  };

  const copy = (c: Certificate) => navigator.clipboard.writeText(verifyUrl(c)).then(() => toast('Havola nusxalandi.'), () => toast(verifyUrl(c)));

  return (
    <>
      <PageHead
        title={student.fullName}
        text={`${[student.course, student.group].filter(Boolean).join(' · ') || 'Kurs koʻrsatilmagan'} · bazaga ${fmtDate(student.createdAt, false)} da qoʻshilgan`}
        actions={
          <>
            <Link to="/admin/oquvchilar" className="adm-btn adm-btn-ghost adm-btn-sm">← Barcha oʻquvchilar</Link>
            <Link to={`/admin/sertifikatlar/yangi?student=${student.id}`} className="adm-btn adm-btn-primary adm-btn-sm">Sertifikat berish</Link>
          </>
        }
      />

      <div className="adm-student">
        <form className="adm-card adm-form" onSubmit={e => { e.preventDefault(); save(); }} noValidate>
          <div className="adm-card-head">
            <h2 className="adm-h2">Maʼlumotlar</h2>
            <Badge tone={st.tone}>{st.label}</Badge>
          </div>
          <StudentFields value={draft} onChange={v => { setDraft(v); setError(''); }} courses={courses} />
          {error && <p className="adm-err" role="alert">{error}</p>}
          <div className="adm-input-row">
            <Button type="submit" busy={busy} disabled={!dirty}>{dirty ? 'Saqlash' : 'Saqlangan'}</Button>
            <span className="adm-spacer" />
            {user.role === 'admin' && certs.length === 0 && <Button variant="ghost" onClick={remove}>Oʻchirish</Button>}
          </div>
        </form>

        <section className="adm-card adm-student-certs" aria-labelledby="st-certs">
          <div className="adm-card-head">
            <h2 className="adm-h2" id="st-certs">Sertifikatlar <span className="adm-muted">{certs.length}</span></h2>
          </div>
          {certs.length === 0 ? (
            <Empty
              title="Hali sertifikat berilmagan"
              text="Kursni tamomlaganda shu oʻquvchiga sertifikat bering — u shu yerda va ommaviy havolada koʻrinadi."
              action={<Link to={`/admin/sertifikatlar/yangi?student=${student.id}`} className="adm-btn adm-btn-primary adm-btn-md">Sertifikat berish</Link>}
            />
          ) : (
            <ul className="adm-student-list">
              {certs.map(c => (
                <li key={c.id} className={c.status === 'revoked' ? 'is-revoked' : undefined}>
                  <span className="adm-student-mark" style={{ background: CERT_THEMES[c.direction]?.band }} aria-hidden="true" />
                  <div className="adm-student-main">
                    <Link to={`/admin/sertifikatlar/${c.id}`}><strong>{c.course}</strong></Link>
                    <span className="adm-sub">
                      <DirDot dir={c.direction} />{CERT_THEMES[c.direction]?.label} · {certTypeOf(c.type).label} · {fmtDate(c.issueDate, false)}
                    </span>
                    <span className="adm-sub">{c.number} · ID {c.code}</span>
                  </div>
                  <div className="adm-student-tools">
                    {c.status === 'revoked' ? <Badge tone="red">Bekor qilingan</Badge> : <Badge tone="green">Amalda</Badge>}
                    <Button variant="ghost" size="sm" onClick={() => copy(c)}>Havola</Button>
                    <a className="adm-btn adm-btn-ghost adm-btn-sm" href={verifyUrl(c)} target="_blank" rel="noopener" aria-label={`${c.course} — ommaviy sahifa`}>↗</a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
