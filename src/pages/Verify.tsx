import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { usePageTitle } from '../components/shared';
import { TLink } from '../components/TLink';
import { useContent } from '../lib/content';
import { CERT_THEMES, certDate, certTypeOf, verifyPath, type PublicCertificate } from '../../shared/certificate';
import { CertificateSVG } from '../certificate/CertificateSVG';

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'found'; cert: PublicCertificate }
  | { kind: 'error'; message: string };

/** Kiritilgan matndan sertifikat ID sini ajratish: "AJTC-35QC", "ajtc35qc" yoki toʻliq havola */
function parseInput(raw: string) {
  const s = raw.trim();
  const fromUrl = /\/sertifikat\/([^/?#\s]+)(?:\?k=([^&#\s]+))?/i.exec(s);
  if (fromUrl) return { id: decodeURIComponent(fromUrl[1]), k: fromUrl[2] ? decodeURIComponent(fromUrl[2]) : '' };
  const compact = s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (compact.length === 8) return { id: `${compact.slice(0, 4)}-${compact.slice(4)}`, k: '' };
  return { id: s.toUpperCase(), k: '' };
}

/**
 * Sertifikatning ommaviy sahifasi — Coursera/Udemy'dagi kabi:
 *   /sertifikat/AJTC-35QC — havolani ochgan har kim sertifikat haqiqiyligini koʻradi.
 *   /sertifikat           — ID boʻyicha qidirish formasi.
 */
export default function Verify() {
  const { number: id = '' } = useParams();
  const [params] = useSearchParams();
  const legacyKey = params.get('k') ?? '';
  const navigate = useNavigate();
  const { courses, directions } = useContent();
  const [state, setState] = useState<State>({ kind: id ? 'loading' : 'idle' });
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<'pdf' | 'png' | null>(null);
  const certBox = useRef<HTMLDivElement>(null);

  const cert = state.kind === 'found' ? state.cert : null;
  usePageTitle(
    cert ? `${cert.fullName} — ${cert.course}` : 'Sertifikatni tekshirish',
    cert ? `${cert.fullName} Chust IT Servis tomonidan berilgan “${cert.course}” sertifikati.` : 'Chust IT Servis bergan sertifikat haqiqiyligini ID orqali tekshiring.',
  );

  useEffect(() => {
    if (!id) { setState({ kind: 'idle' }); return; }
    setState({ kind: 'loading' });
    const q = legacyKey ? `?k=${encodeURIComponent(legacyKey)}` : '';
    fetch(`/api/certificates/${encodeURIComponent(id)}${q}`)
      .then(async r => {
        const body = await r.json().catch(() => ({}));
        if (r.ok && body.certificate) {
          setState({ kind: 'found', cert: body.certificate });
          // Eski QR-kod (raqam + kod) yoki kichik harflar — manzilni rasmiy qisqa havolaga almashtiramiz
          if (legacyKey || id !== body.certificate.code) navigate(verifyPath(body.certificate.code), { replace: true });
        } else setState({ kind: 'error', message: r.status === 429 ? body.error : 'Bunday ID bilan sertifikat topilmadi.' });
      })
      .catch(() => setState({ kind: 'error', message: 'Server bilan aloqa yoʻq. Birozdan soʻng qayta urinib koʻring.' }));
  }, [id, legacyKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Shaxsiy maʼlumot: sertifikat sahifalari qidiruv tizimlarida koʻrinmasin (havola orqali ochiladi)
  useEffect(() => {
    if (!id) return;
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [id]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = parseInput(input);
    if (!p.id) return;
    navigate(p.k ? `/sertifikat/${encodeURIComponent(p.id)}?k=${encodeURIComponent(p.k)}` : verifyPath(p.id));
  };

  const url = cert ? `${location.origin}${verifyPath(cert.code)}` : '';
  const theme = cert ? CERT_THEMES[cert.direction] : null;

  // Kurs haqida: saytdagi kurs nomi mos kelsa — uning tavsifi va mavzulari, aks holda yoʻnalish tavsifi
  const about = useMemo(() => {
    if (!cert) return null;
    const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ'`‘’]/g, '').trim();
    const course = courses.find(c => norm(c.name) === norm(cert.course));
    const dir = directions.find(d => d.key === cert.direction);
    return { text: course?.about ?? dir?.lead ?? '', topics: course?.topics ?? [], dirTitle: dir?.title ?? theme?.label ?? '' };
  }, [cert, courses, directions, theme]);

  const linkedIn = cert ? (() => {
    const p = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: cert.course,
      organizationName: 'Chust IT Servis',
      issueYear: cert.issueDate.slice(0, 4),
      issueMonth: String(Number(cert.issueDate.slice(5, 7))),
      certUrl: url,
      certId: cert.code,
    });
    return `https://www.linkedin.com/profile/add?${p}`;
  })() : '';

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* eʼtiborsiz */ }
  };

  const share = async () => {
    if (!cert) return;
    const text = `${cert.fullName} — “${cert.course}” sertifikati (Chust IT Servis)`;
    if (navigator.share) { await navigator.share({ title: text, url }).catch(() => {}); return; }
    window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const exportAs = async (kind: 'pdf' | 'png') => {
    const el = certBox.current?.querySelector('svg') as SVGSVGElement | null;
    if (!el || !cert) return;
    setBusy(kind);
    try {
      const { downloadPng, printCertificates } = await import('../certificate/export');
      if (kind === 'png') await downloadPng(el, `${cert.number}_${cert.fullName}`);
      else await printCertificates([el], `Sertifikat ${cert.number}`);
    } finally { setBusy(null); }
  };

  /* ---------- Sertifikat topildi ---------- */
  if (cert && theme && about) {
    const revoked = cert.status === 'revoked';
    return (
      <section className="cv" style={{ '--cv-accent': theme.band } as React.CSSProperties}>
        <nav className="ph-crumbs cv-crumbs" aria-label="Sahifa yoʻli">
          <TLink to="/">Bosh sahifa</TLink>
          <span><span aria-hidden="true">/</span> <TLink to="/sertifikat">Sertifikatlar</TLink></span>
          <span><span aria-hidden="true">/</span> {cert.code}</span>
        </nav>

        <div className="cv-grid">
          <div className="cv-cert" ref={certBox}>
            <CertificateSVG cert={cert} verifyUrl={url} />
          </div>

            {(about.text || about.topics.length > 0) && (
              <article className="cv-about">
                <p className="cv-kicker">Bu sertifikat nimani tasdiqlaydi</p>
                <h2>{cert.course}</h2>
                {about.text && <p>{about.text}</p>}
                {about.topics.length > 0 && (
                  <ul className="cv-topics">{about.topics.map(t => <li key={t}>{t}</li>)}</ul>
                )}
                <p className="cv-dir"><span className="verify-dot" style={{ background: theme.band }} />{about.dirTitle}</p>
              </article>
            )}

          <aside className="cv-side">
            <div className={`cv-status ${revoked ? 'is-bad' : 'is-ok'}`}>
              <span className="cv-status-icon" aria-hidden="true" />
              <div>
                <strong>{revoked ? 'Sertifikat bekor qilingan' : 'Tasdiqlangan sertifikat'}</strong>
                <span>{revoked ? (cert.revokedReason || 'Hozir amalda emas') : 'Chust IT Servis bazasida qayd etilgan'}</span>
              </div>
            </div>

            <p className="cv-label">Sertifikat egasi</p>
            <h1 className="cv-name">{cert.fullName}</h1>
            <p className="cv-what">
              {cert.type === 'participation' ? 'trening ishtirokchisi' : certTypeOf(cert.type).subtitle.replace(/ haqida$/, '').replace(/gani$/, 'gan')}:
            </p>
            <p className="cv-course">{cert.course}</p>

            <dl className="cv-meta">
              <div><dt>Berilgan sana</dt><dd>{certDate(cert.issueDate)}</dd></div>
              {cert.hours ? <div><dt>Hajmi</dt><dd>{cert.hours} akademik soat</dd></div> : null}
              {cert.grade ? <div><dt>Natija</dt><dd>{cert.grade}</dd></div> : null}
              <div><dt>Yoʻnalish</dt><dd>{theme.label}</dd></div>
              <div><dt>Sertifikat ID</dt><dd className="cv-mono">{cert.code}</dd></div>
              <div><dt>Raqam</dt><dd className="cv-mono">{cert.number}</dd></div>
              <div><dt>Beruvchi</dt><dd>Chust IT Servis · IT Park rezidenti №3170</dd></div>
            </dl>

            {!revoked && (
              <div className="cv-actions">
                <a className="btn cv-linkedin" href={linkedIn} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.6 8.65 21 11.2 21 14.5V21h-4v-5.8c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21H9z" fill="currentColor" /></svg>
                  LinkedIn profilga qoʻshish
                </a>
                <div className="cv-actions-row">
                  <button type="button" className="btn btn-ghost-ink" onClick={copy}>{copied ? 'Nusxalandi ✓' : 'Havolani nusxalash'}</button>
                  <button type="button" className="btn btn-ghost-ink" onClick={share}>Ulashish</button>
                </div>
                <div className="cv-actions-row">
                  <button type="button" className="btn btn-ghost-ink" onClick={() => exportAs('pdf')} disabled={!!busy}>{busy === 'pdf' ? 'Tayyorlanmoqda…' : 'PDF'}</button>
                  <button type="button" className="btn btn-ghost-ink" onClick={() => exportAs('png')} disabled={!!busy}>{busy === 'png' ? 'Tayyorlanmoqda…' : 'PNG rasm'}</button>
                </div>
              </div>
            )}

            <p className="cv-note">
              Bu sahifa sertifikat haqiqiyligini tasdiqlaydi. Havolani ish beruvchiga yoki rezyumega qoʻshishingiz mumkin.
              Maʼlumotlarda xato boʻlsa, <TLink to="/aloqa">biz bilan bogʻlaning</TLink>.
            </p>
          </aside>
        </div>
      </section>
    );
  }

  /* ---------- Qidirish formasi / topilmadi ---------- */
  return (
    <section className="cv cv-search">
      <div className="cv-search-box">
        <p className="cv-kicker">Chust IT Servis · Akademiya</p>
        <h1>Sertifikatni tekshirish</h1>
        <p className="cv-search-lead">
          Har bir sertifikatning oʻz havolasi bor, masalan <span className="cv-mono">{location.host}/sertifikat/ABCD-EFGH</span>.
          Sertifikat ID sini (QR-kod ostida yozilgan) yoki havolani kiriting.
        </p>
        <form className="cv-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="cv-id">Sertifikat ID yoki havola</label>
          <input id="cv-id" value={input} onChange={e => setInput(e.target.value)} placeholder="ABCD-EFGH" autoCapitalize="characters" spellCheck={false} autoComplete="off" required />
          <button type="submit" className="btn btn-ink">Tekshirish</button>
        </form>
        <div aria-live="polite">
          {state.kind === 'loading' && <p className="verify-note">Tekshirilmoqda…</p>}
          {state.kind === 'error' && (
            <div className="verify-result is-bad">
              <strong>Sertifikat topilmadi</strong>
              <p>{state.message} ID ni sertifikatdagidek kiritganingizni tekshiring (8 ta belgi, masalan ABCD-EFGH). Savollar boʻlsa, <TLink to="/aloqa">biz bilan bogʻlaning</TLink>.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
