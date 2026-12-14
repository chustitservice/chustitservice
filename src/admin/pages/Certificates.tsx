import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api, fmtDate } from '../api';
import { Badge, Button, Empty, Loading, PageHead, useFail } from '../ui';
import { CERT_DIRECTIONS, CERT_THEMES, certTypeOf, type Certificate } from '../../../shared/certificate';
import { CertificateSVG } from '../../certificate/CertificateSVG';
import { printCertificates } from '../../certificate/export';
import { verifyPath } from '../../../shared/certificate';

type Res = { items: Certificate[]; total: number; page: number; pages: number; byDirection: Record<string, number> };

export const verifyUrl = (c: Pick<Certificate, 'code'>) => `${location.origin}${verifyPath(c.code)}`;

export function DirDot({ dir }: { dir: string }) {
  const t = CERT_THEMES[dir as keyof typeof CERT_THEMES];
  return <span className="adm-cert-dot" style={{ background: t?.band ?? '#ccc' }} aria-hidden="true" />;
}

/** Bir nechta sertifikatni ekrandan tashqarida chizib, bitta PDF/chop etish oynasida ochadi */
export function PrintBatch({ items, onDone }: { items: Certificate[]; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    // Ismlar oʻlchami moslanishi uchun bir kadr kutamiz
    const t = setTimeout(async () => {
      const svgs = [...(box.current?.querySelectorAll('svg') ?? [])] as SVGSVGElement[];
      try {
        await printCertificates(svgs, items.length === 1 ? `Sertifikat ${items[0].number}` : `Sertifikatlar (${items.length} ta)`);
      } catch (e) { fail(e); }
      if (alive) onDone();
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={box} className="adm-cert-offscreen" aria-hidden="true">
      {items.map(c => <CertificateSVG key={c.id} cert={c} verifyUrl={verifyUrl(c)} />)}
    </div>
  );
}

export default function Certificates() {
  const [params, setParams] = useSearchParams();
  const [res, setRes] = useState<Res | null>(null);
  const [q, setQ] = useState(params.get('q') ?? '');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [printing, setPrinting] = useState<Certificate[] | null>(null);
  const fail = useFail();
  const navigate = useNavigate();

  const direction = params.get('direction') ?? '';
  const status = params.get('status') ?? '';
  const page = Number(params.get('page') ?? 1);

  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (direction) p.set('direction', direction);
    if (status) p.set('status', status);
    if (params.get('q')) p.set('q', params.get('q')!);
    if (page > 1) p.set('page', String(page));
    api<Res>(`/admin/certificates?${p}`).then(setRes).catch(fail);
  }, [direction, status, page, params, fail]);

  useEffect(() => { load(); }, [load]);

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    if (k !== 'page') p.delete('page');
    setParams(p);
    setPicked(new Set());
  };

  useEffect(() => {
    const t = setTimeout(() => { if ((params.get('q') ?? '') !== q) setParam('q', q.trim()); }, 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = res ? Object.values(res.byDirection).reduce((a, n) => a + n, 0) : 0;
  const allPicked = !!res?.items.length && res.items.every(c => picked.has(c.id));
  const toggle = (id: string) => setPicked(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <>
      <PageHead
        title="Sertifikatlar"
        text="Oʻquvchilar va trening ishtirokchilariga beriladigan sertifikatlar. Har birida QR-kod va tekshiruv kodi bor."
        actions={<Link to="/admin/sertifikatlar/yangi" className="adm-btn adm-btn-primary adm-btn-md">Yangi sertifikat</Link>}
      />

      <div className="adm-cert-kpis">
        <button type="button" className="adm-cert-kpi" aria-pressed={!direction} onClick={() => setParam('direction', '')}>
          <span>Jami amalda</span><strong>{total}</strong>
        </button>
        {CERT_DIRECTIONS.map(t => (
          <button key={t.key} type="button" className="adm-cert-kpi" aria-pressed={direction === t.key} onClick={() => setParam('direction', direction === t.key ? '' : t.key)} style={{ '--dir': t.band } as React.CSSProperties}>
            <span><DirDot dir={t.key} />{t.label}</span><strong>{res?.byDirection[t.key] ?? 0}</strong>
          </button>
        ))}
      </div>

      <div className="adm-filters">
        <input type="search" placeholder="Ism, raqam, kurs yoki kod boʻyicha qidirish" value={q} onChange={e => setQ(e.target.value)} aria-label="Qidirish" />
        <select value={status} onChange={e => setParam('status', e.target.value)} aria-label="Holat">
          <option value="">Barcha holatlar</option>
          <option value="active">Amalda</option>
          <option value="revoked">Bekor qilingan</option>
        </select>
        {picked.size > 0 && (
          <Button variant="soft" onClick={() => setPrinting(res!.items.filter(c => picked.has(c.id)))} busy={!!printing}>
            Tanlanganlarni PDF / chop etish ({picked.size})
          </Button>
        )}
      </div>

      {!res ? <Loading /> : res.items.length === 0 ? (
        <Empty
          title={direction || status || q ? 'Sertifikat topilmadi' : 'Hali sertifikat berilmagan'}
          text={direction || status || q ? 'Filtrlarni oʻzgartirib koʻring.' : 'Birinchi sertifikatni yarating — bitta oʻquvchiga yoki butun guruhga birdaniga.'}
          action={!(direction || status || q) && <Link to="/admin/sertifikatlar/yangi" className="adm-btn adm-btn-primary adm-btn-md">Sertifikat yaratish</Link>}
        />
      ) : (
        <>
          <div className="adm-table-wrap">
            <table className="adm-table adm-cert-table">
              <thead>
                <tr>
                  <th className="adm-cert-check">
                    <input type="checkbox" aria-label="Hammasini tanlash" checked={allPicked}
                      onChange={() => setPicked(allPicked ? new Set() : new Set(res.items.map(c => c.id)))} />
                  </th>
                  <th>Raqam</th><th>Egasi</th><th>Yoʻnalish</th><th>Berilgan</th><th>Holat</th>
                </tr>
              </thead>
              <tbody>
                {res.items.map(c => (
                  <tr key={c.id} onClick={() => navigate(`/admin/sertifikatlar/${c.id}`)} className={c.status === 'revoked' ? 'is-muted' : undefined}>
                    <td className="adm-cert-check" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" aria-label={`${c.fullName} — tanlash`} checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
                    </td>
                    <td><Link className="adm-row-btn" to={`/admin/sertifikatlar/${c.id}`} onClick={e => e.stopPropagation()}>{c.number}</Link><span className="adm-sub">ID {c.code}</span></td>
                    <td>{c.studentId ? <Link className="adm-cert-name" to={`/admin/oquvchilar/${c.studentId}`} onClick={e => e.stopPropagation()}>{c.fullName}</Link> : <strong>{c.fullName}</strong>}<span className="adm-sub">{c.course}</span></td>
                    <td><span className="adm-cert-dir"><DirDot dir={c.direction} />{CERT_THEMES[c.direction]?.label}</span><span className="adm-sub">{certTypeOf(c.type).label}</span></td>
                    <td>{fmtDate(c.issueDate, false)}</td>
                    <td>{c.status === 'revoked' ? <Badge tone="red">Bekor qilingan</Badge> : <Badge tone="green">Amalda</Badge>}</td>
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

      {printing && <PrintBatch items={printing} onDone={() => setPrinting(null)} />}
    </>
  );
}
