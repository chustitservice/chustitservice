import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, fmtDate, timeAgo, type Activity, type Lead } from '../api';
import { Badge, Button, Empty, Loading, PageHead, useConfirm, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';
import { LEAD_STATUSES, SERVICE_LABELS } from '../../../shared/schema';

type Data = {
  days: { date: string; n: number }[];
  byService: Record<string, number>;
  byStatus: Record<string, number>;
  latest: Lead[];
  activity: Activity[];
  warnings: string[];
};

export const statusTone = (s: string) =>
  (({ new: 'blue', in_progress: 'amber', done: 'green', rejected: 'neutral', spam: 'red' }) as const)[s as 'new'] ?? 'neutral';
export const statusLabel = (s: string) => LEAD_STATUSES.find(x => x.value === s)?.label ?? s;

export default function Dashboard() {
  const { user, status, refreshStatus } = useSession();
  const [data, setData] = useState<Data | null>(null);
  const [seeding, setSeeding] = useState(false);
  const fail = useFail();
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => api<Data>('/admin/dashboard').then(setData).catch(fail);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const seed = async () => {
    if (!(await confirm({ title: 'Saytdagi joriy kontentni bazaga yuklash?', text: 'Matnlar, kurslar, jamoa va boshqa boʻlimlar bazaga koʻchiriladi. Shundan soʻng ularni shu yerdan tahrirlaysiz. Namuna elementlar “yashirin” holatda yuklanadi.', confirm: 'Yuklash' }))) return;
    setSeeding(true);
    try {
      const r = await api<{ count: number }>('/admin/seed', { method: 'POST' });
      toast(`${r.count} ta element yuklandi.`);
      refreshStatus();
      load();
    } catch (e) { fail(e); } finally { setSeeding(false); }
  };

  if (!data) return <Loading />;

  const total30 = data.days.reduce((a, d) => a + d.n, 0);
  const today = data.days[data.days.length - 1]?.n ?? 0;
  const week = data.days.slice(-7).reduce((a, d) => a + d.n, 0);

  return (
    <>
      <PageHead title={`Xush kelibsiz, ${user.name.split(' ')[0]}`} text="Sayt va soʻrovlar holati bir qarashda." />

      {status && !status.seeded && (
        <div className="adm-alert adm-alert-blue adm-seed">
          <div>
            <strong>Kontent hali bazaga yuklanmagan.</strong>
            <p>Sayt hozir koddagi statik matnlarni koʻrsatmoqda. Ularni tahrirlash uchun avval bazaga yuklang.</p>
          </div>
          {user.role === 'admin'
            ? <Button onClick={seed} busy={seeding}>Kontentni yuklash</Button>
            : <span className="adm-muted">Administrator yuklashi kerak</span>}
        </div>
      )}

      <section className="adm-kpis" aria-label="Asosiy koʻrsatkichlar">
        <Kpi label="Yangi soʻrovlar" value={data.byStatus.new ?? 0} to="/admin/sorovlar?status=new" accent />
        <Kpi label="Bugun" value={today} />
        <Kpi label="Soʻnggi 7 kun" value={week} />
        <Kpi label="Jarayonda" value={data.byStatus.in_progress ?? 0} to="/admin/sorovlar?status=in_progress" />
      </section>

      <div className="adm-grid-2">
        <section className="adm-card adm-card-chart">
          <header className="adm-card-head">
            <h2>Soʻrovlar, soʻnggi 30 kun</h2>
            <span className="adm-muted">Jami {total30}</span>
          </header>
          <BarChart days={data.days} />
        </section>

        <section className="adm-card">
          <header className="adm-card-head"><h2>Yoʻnalishlar boʻyicha</h2></header>
          <ServiceBars data={data.byService} />
        </section>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <header className="adm-card-head">
            <h2>Soʻnggi soʻrovlar</h2>
            <Link to="/admin/sorovlar" className="adm-link">Barchasi</Link>
          </header>
          {data.latest.length === 0 ? (
            <Empty title="Hali soʻrov yoʻq" text="Saytdagi formadan kelgan soʻrovlar shu yerda koʻrinadi." />
          ) : (
            <ul className="adm-latest">
              {data.latest.map(l => (
                <li key={l.id}>
                  <Link to={`/admin/sorovlar?id=${l.id}`}>
                    <span className="adm-latest-main">
                      <strong>{l.name}</strong>
                      <span>{SERVICE_LABELS[l.service] ?? 'Soʻrov'}{l.course ? `: ${l.course}` : ''}</span>
                    </span>
                    <span className="adm-latest-meta">
                      <Badge tone={statusTone(l.status)}>{statusLabel(l.status)}</Badge>
                      <time dateTime={l.createdAt}>{timeAgo(l.createdAt)}</time>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="adm-stack">
          <section className="adm-card">
            <header className="adm-card-head"><h2>Eʼtibor talab qiladi</h2></header>
            {data.warnings.length === 0 ? (
              <p className="adm-ok-line">Hammasi joyida — saytda namuna maʼlumot qolmagan.</p>
            ) : (
              <ul className="adm-warnings">{data.warnings.map(w => <li key={w}>{w}</li>)}</ul>
            )}
          </section>

          <section className="adm-card">
            <header className="adm-card-head">
              <h2>Soʻnggi oʻzgarishlar</h2>
              <Link to="/admin/jurnal" className="adm-link">Jurnal</Link>
            </header>
            {data.activity.length === 0 ? <p className="adm-muted">Hali oʻzgarish yoʻq.</p> : (
              <ul className="adm-activity">
                {data.activity.map(a => (
                  <li key={a.id}>
                    <span><strong>{a.name}</strong> {a.action.toLowerCase()} — {a.target}{a.detail ? `: ${a.detail}` : ''}</span>
                    <time dateTime={a.at} title={fmtDate(a.at)}>{timeAgo(a.at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Kpi({ label, value, to, accent }: { label: string; value: number; to?: string; accent?: boolean }) {
  const body = (<><span className="adm-kpi-label">{label}</span><span className="adm-kpi-value">{value}</span></>);
  return to
    ? <Link to={to} className={`adm-kpi${accent ? ' is-accent' : ''}`}>{body}</Link>
    : <div className={`adm-kpi${accent ? ' is-accent' : ''}`}>{body}</div>;
}

/** Bitta qatorli ustunli grafik: yumaloq uchlar, hover tooltip, ekran oʻquvchilari uchun jadval */
function BarChart({ days }: { days: { date: string; n: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 200, padL = 28, padB = 24, padT = 12;
  const max = Math.max(4, ...days.map(d => d.n));
  const nice = Math.ceil(max / 4) * 4;
  const step = (W - padL) / days.length;
  const bw = Math.max(4, step - 6);
  const y = (n: number) => padT + (H - padT - padB) * (1 - n / nice);
  const ticks = [0, nice / 2, nice];
  const fmt = (d: string) => { const [, m, dd] = d.split('-'); return `${Number(dd)}.${m}`; };

  return (
    <div className="adm-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Kunlik soʻrovlar grafigi, eng koʻpi ${max}`} onMouseLeave={() => setHover(null)}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="adm-chart-grid" />
            <text x={padL - 8} y={y(t) + 4} className="adm-chart-axis" textAnchor="end">{t}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = padL + i * step + (step - bw) / 2;
          const top = y(d.n);
          const h = H - padB - top;
          const r = Math.min(4, bw / 2, h);
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}>
              <rect x={padL + i * step} y={padT} width={step} height={H - padT - padB} fill="transparent" />
              {d.n > 0 && (
                <path className={`adm-chart-bar${hover === i ? ' is-hover' : ''}`}
                  d={`M${x},${H - padB} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - padB} Z`} />
              )}
              {i % 5 === 0 && <text x={x + bw / 2} y={H - 6} className="adm-chart-axis" textAnchor="middle">{fmt(d.date)}</text>}
            </g>
          );
        })}
        <line x1={padL} x2={W} y1={H - padB} y2={H - padB} className="adm-chart-base" />
      </svg>
      {hover !== null && (
        <div className="adm-chart-tip" style={{ left: `${((padL + hover * step + step / 2) / W) * 100}%` }}>
          <strong>{days[hover].n}</strong> ta soʻrov
          <span>{fmtDate(days[hover].date + 'T12:00:00', false)}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>Kunlik soʻrovlar</caption>
        <thead><tr><th>Sana</th><th>Soʻrovlar</th></tr></thead>
        <tbody>{days.map(d => <tr key={d.date}><td>{d.date}</td><td>{d.n}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function ServiceBars({ data }: { data: Record<string, number> }) {
  const rows = Object.entries(SERVICE_LABELS).map(([k, label]) => ({ k, label, n: data[k] ?? 0 }));
  const max = Math.max(1, ...rows.map(r => r.n));
  if (rows.every(r => r.n === 0)) return <p className="adm-muted">Maʼlumot yigʻilmoqda.</p>;
  return (
    <ul className="adm-hbars">
      {rows.map(r => (
        <li key={r.k}>
          <span className="adm-hbar-label">{r.label}</span>
          <span className="adm-hbar-track"><span className="adm-hbar-fill" style={{ width: `${(r.n / max) * 100}%` }} /></span>
          <span className="adm-hbar-value">{r.n}</span>
        </li>
      ))}
    </ul>
  );
}
