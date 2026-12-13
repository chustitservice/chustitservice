import { useEffect, useState } from 'react';
import { api, fmtDate, type Activity } from '../api';
import { Button, Empty, Loading, PageHead, useFail } from '../ui';

export default function ActivityPage() {
  const [items, setItems] = useState<Activity[] | null>(null);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(true);
  const fail = useFail();

  useEffect(() => {
    api<{ items: Activity[] }>(`/admin/activity?page=${page}`).then(r => {
      setItems(list => (page === 1 ? r.items : [...(list ?? []), ...r.items]));
      setMore(r.items.length === 50);
    }).catch(fail);
  }, [page, fail]);

  return (
    <>
      <PageHead title="Faollik jurnali" text="Panelda kim, qachon va nimani oʻzgartirgani." />
      {!items ? <Loading /> : items.length === 0 ? <Empty title="Jurnal boʻsh" /> : (
        <div className="adm-card">
          <ul className="adm-activity adm-activity-full">
            {items.map(a => (
              <li key={a.id}>
                <span><strong>{a.name}</strong> {a.action.toLowerCase()} — {a.target}{a.detail ? `: ${a.detail}` : ''}</span>
                <time dateTime={a.at}>{fmtDate(a.at)}</time>
              </li>
            ))}
          </ul>
          {more && <Button variant="ghost" onClick={() => setPage(p => p + 1)}>Yana koʻrsatish</Button>}
        </div>
      )}
    </>
  );
}
