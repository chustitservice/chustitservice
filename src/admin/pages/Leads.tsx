import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, fmtDate, timeAgo, type Lead } from '../api';
import { Badge, Button, Drawer, Empty, Loading, PageHead, useConfirm, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';
import { LEAD_STATUSES, SERVICE_LABELS } from '../../../shared/schema';
import { statusLabel, statusTone } from './Dashboard';

type Res = { items: Lead[]; total: number; page: number; pages: number; counts: Record<string, number> };

export default function Leads() {
  const [params, setParams] = useSearchParams();
  const [res, setRes] = useState<Res | null>(null);
  const [q, setQ] = useState(params.get('q') ?? '');
  const [open, setOpen] = useState<Lead | null>(null);
  const fail = useFail();
  const { refreshStatus } = useSession();

  const status = params.get('status') ?? '';
  const service = params.get('service') ?? '';
  const page = Number(params.get('page') ?? 1);

  const query = useCallback(() => {
    const p = new URLSearchParams();
    if (status) p.set('status', status);
    if (service) p.set('service', service);
    if (params.get('q')) p.set('q', params.get('q')!);
    if (page > 1) p.set('page', String(page));
    return p.toString();
  }, [status, service, page, params]);

  const load = useCallback(() => {
    api<Res>(`/admin/leads?${query()}`).then(r => {
      setRes(r);
      const id = params.get('id');
      if (id) {
        const found = r.items.find(l => l.id === id);
        if (found) setOpen(found);
      }
    }).catch(fail);
  }, [query, fail, params]);

  useEffect(() => { load(); }, [load]);

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    if (k !== 'page') p.delete('page');
    p.delete('id');
    setParams(p);
  };

  // Qidiruv — yozib boʻlgach 350 ms dan keyin
  useEffect(() => {
    const t = setTimeout(() => { if ((params.get('q') ?? '') !== q) setParam('q', q.trim()); }, 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const updated = (l: Lead) => {
    setOpen(l);
    setRes(r => r && { ...r, items: r.items.map(x => (x.id === l.id ? l : x)) });
    refreshStatus();
  };

  const allCount = res ? Object.entries(res.counts).filter(([k]) => k !== 'spam').reduce((a, [, n]) => a + n, 0) : 0;

  return (
    <>
      <PageHead
        title="Soʻrovlar"
        text="Saytdagi formadan kelgan murojaatlar. Holatini belgilab, izoh qoldiring."
        actions={<a className="adm-btn adm-btn-ghost adm-btn-sm" href={`/api/admin/leads.csv?${query()}`} download>CSV yuklab olish</a>}
      />

      <div className="adm-tabs" role="tablist" aria-label="Holat boʻyicha">
        <button role="tab" aria-selected={!status} onClick={() => setParam('status', '')}>Barchasi <span>{allCount}</span></button>
        {LEAD_STATUSES.map(s => (
          <button key={s.value} role="tab" aria-selected={status === s.value} onClick={() => setParam('status', s.value)}>
            {s.label} <span>{res?.counts[s.value] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="adm-filters">
        <input type="search" placeholder="Ism, telefon, raqam yoki matn boʻyicha qidirish" value={q} onChange={e => setQ(e.target.value)} aria-label="Qidirish" />
        <select value={service} onChange={e => setParam('service', e.target.value)} aria-label="Yoʻnalish">
          <option value="">Barcha yoʻnalishlar</option>
          {Object.entries(SERVICE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {!res ? <Loading /> : res.items.length === 0 ? (
        <Empty title="Soʻrov topilmadi" text={status || service || q ? 'Filtrlarni oʻzgartirib koʻring.' : 'Saytdagi formadan kelgan soʻrovlar shu yerda koʻrinadi.'} />
      ) : (
        <>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>Raqam</th><th>Mijoz</th><th>Yoʻnalish</th><th>Holat</th><th>Sana</th></tr>
              </thead>
              <tbody>
                {res.items.map(l => (
                  <tr key={l.id} onClick={() => setOpen(l)} className={l.status === 'new' ? 'is-new' : undefined}>
                    <td><button type="button" className="adm-row-btn" onClick={e => { e.stopPropagation(); setOpen(l); }}>{l.ref}</button></td>
                    <td><strong>{l.name}</strong><span className="adm-sub">{l.phone}</span></td>
                    <td>{SERVICE_LABELS[l.service] ?? '—'}<span className="adm-sub">{l.course || l.company || l.position}</span></td>
                    <td><Badge tone={statusTone(l.status)}>{statusLabel(l.status)}</Badge></td>
                    <td><time dateTime={l.createdAt} title={fmtDate(l.createdAt)}>{timeAgo(l.createdAt)}</time></td>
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

      <LeadDrawer lead={open} onClose={() => { setOpen(null); if (params.get('id')) setParam('id', ''); }} onUpdated={updated}
        onDeleted={() => { setOpen(null); load(); refreshStatus(); }} />
    </>
  );
}

function LeadDrawer({ lead, onClose, onUpdated, onDeleted }: { lead: Lead | null; onClose: () => void; onUpdated: (l: Lead) => void; onDeleted: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const fail = useFail();
  const toast = useToast();
  const confirm = useConfirm();
  const { user } = useSession();
  useEffect(() => setNote(''), [lead?.id]);

  if (!lead) return <Drawer open={false} title="" onClose={onClose}>{null}</Drawer>;

  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const r = await api<{ lead: Lead }>(`/admin/leads/${lead.id}`, { method: 'PATCH', body });
      onUpdated(r.lead);
      return true;
    } catch (e) { fail(e); return false; } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!(await confirm({ title: `${lead.ref} soʻrovini oʻchirish?`, text: 'Soʻrov va unga yozilgan izohlar butunlay oʻchiriladi. Bu amalni ortga qaytarib boʻlmaydi.', confirm: 'Oʻchirish', danger: true }))) return;
    try { await api(`/admin/leads/${lead.id}`, { method: 'DELETE' }); toast('Soʻrov oʻchirildi.'); onDeleted(); } catch (e) { fail(e); }
  };

  const rows: [string, string][] = ([
    ['Yoʻnalish', SERVICE_LABELS[lead.service] ?? ''],
    ['Kurs', lead.course], ['Kim uchun', lead.service === 'talim' ? lead.forWhom : ''], ['Qulay vaqt', lead.studyTime],
    ['Tashkilot', lead.company], ['Budjet', lead.budget], ['Muddat', lead.deadline],
    ['Lavozim', lead.position], ['Portfolio', lead.portfolio],
    ['Aloqa usuli', lead.channel], ['Telegram', lead.telegram], ['Sahifa', lead.page],
  ] as [string, string][]).filter(([, v]) => v);

  const tg = lead.telegram?.replace(/^@/, '');
  const tel = lead.phone.replace(/[^\d+]/g, '');

  return (
    <Drawer open title={lead.ref} onClose={onClose}
      footer={user.role === 'admin' ? <Button variant="danger" size="sm" onClick={remove}>Soʻrovni oʻchirish</Button> : undefined}>
      <div className="adm-lead-head">
        <div>
          <h3>{lead.name}</h3>
          <p className="adm-muted">{fmtDate(lead.createdAt)}{lead.notify === 'failed' && ' · Telegramga yuborilmagan'}</p>
        </div>
        <Badge tone={statusTone(lead.status)}>{statusLabel(lead.status)}</Badge>
      </div>

      <div className="adm-lead-actions">
        <a className="adm-btn adm-btn-primary adm-btn-sm" href={`tel:${tel}`}>{lead.phone}</a>
        {tg && <a className="adm-btn adm-btn-ghost adm-btn-sm" href={`https://t.me/${encodeURIComponent(tg)}`} target="_blank" rel="noopener noreferrer">Telegramda yozish</a>}
      </div>

      <div className="adm-field">
        <span className="adm-label">Holat</span>
        <div className="adm-segment" role="radiogroup" aria-label="Holat">
          {LEAD_STATUSES.map(s => (
            <button key={s.value} type="button" role="radio" aria-checked={lead.status === s.value} disabled={busy}
              onClick={() => lead.status !== s.value && patch({ status: s.value }).then(ok => ok && toast(`Holat: ${s.label}`))}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <dl className="adm-dl">
        {rows.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{k === 'Portfolio' ? <a href={v} target="_blank" rel="noopener noreferrer">{v}</a> : v}</dd></div>
        ))}
      </dl>

      {lead.msg && (
        <div className="adm-quote">
          <span className="adm-label">Izoh</span>
          <p>{lead.msg}</p>
        </div>
      )}

      <section className="adm-notes">
        <h4>Ichki izohlar</h4>
        {lead.notes?.length ? (
          <ol>
            {lead.notes.map((n, i) => (
              <li key={i}><p>{n.text}</p><span>{n.by} · {fmtDate(n.at)}</span></li>
            ))}
          </ol>
        ) : <p className="adm-muted">Hali izoh yoʻq. Masalan: “Qoʻngʻiroq qilindi, ertaga uchrashuv”.</p>}
        <div className="adm-note-add">
          <textarea rows={2} value={note} placeholder="Izoh yozing…" onChange={e => setNote(e.target.value)} aria-label="Yangi izoh" />
          <Button size="sm" busy={busy} disabled={!note.trim()} onClick={() => patch({ note }).then(ok => ok && setNote(''))}>Qoʻshish</Button>
        </div>
      </section>
    </Drawer>
  );
}
