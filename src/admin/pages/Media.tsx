import { useEffect, useRef, useState } from 'react';
import { api, fmtBytes, fmtDate, uploadImage, type Media } from '../api';
import { Button, Empty, Loading, PageHead, useConfirm, useFail, useToast } from '../ui';
import { useSession } from '../AdminApp';
import { cld } from '../../lib/cld';

export default function MediaPage() {
  const [items, setItems] = useState<Media[] | null>(null);
  const [uploading, setUploading] = useState<{ name: string; p: number }[]>([]);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const fail = useFail();
  const toast = useToast();
  const confirm = useConfirm();
  const { status } = useSession();

  useEffect(() => { api<{ items: Media[] }>('/admin/media').then(r => setItems(r.items)).catch(fail); }, [fail]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const file of Array.from(files)) {
      setUploading(u => [...u, { name: file.name, p: 0 }]);
      try {
        const m = await uploadImage(file, p => setUploading(u => u.map(x => (x.name === file.name ? { ...x, p } : x))));
        setItems(list => [m, ...(list ?? [])]);
      } catch (e) { fail(e); } finally {
        setUploading(u => u.filter(x => x.name !== file.name));
      }
    }
    if (input.current) input.current.value = '';
  };

  const remove = async (m: Media) => {
    if (!(await confirm({ title: 'Rasmni oʻchirish?', text: `“${m.name}” Cloudinary va kutubxonadan butunlay oʻchiriladi.`, confirm: 'Oʻchirish', danger: true }))) return;
    try {
      await api(`/admin/media/${m.id}`, { method: 'DELETE' });
      setItems(list => list && list.filter(x => x.id !== m.id));
      toast('Rasm oʻchirildi.');
    } catch (e) { fail(e); }
  };

  const copy = async (url: string) => {
    try { await navigator.clipboard.writeText(url); toast('Havola nusxalandi.'); } catch { toast('Nusxalab boʻlmadi.', 'err'); }
  };

  const noCloud = status && !status.services.cloudinary;

  return (
    <>
      <PageHead title="Media" text="Saytdagi barcha rasmlar Cloudinary'da saqlanadi va avtomatik siqiladi."
        actions={<Button onClick={() => input.current?.click()} disabled={!!noCloud}>Rasm yuklash</Button>} />
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={e => upload(e.target.files)} />

      {noCloud && (
        <div className="adm-alert adm-alert-amber">
          <strong>Cloudinary sozlanmagan.</strong> Render → Environment boʻlimiga CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY va CLOUDINARY_API_SECRET qoʻshing.
        </div>
      )}

      {!noCloud && (
        <div className={`adm-dropzone${drag ? ' is-over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
          onClick={() => input.current?.click()} role="button" tabIndex={0}
          onKeyDown={e => e.key === 'Enter' && input.current?.click()}>
          Rasmlarni shu yerga tashlang yoki bosib tanlang <span>JPG, PNG, WEBP · 10 MB gacha</span>
        </div>
      )}

      {uploading.length > 0 && (
        <ul className="adm-uploads">
          {uploading.map(u => (
            <li key={u.name}><span>{u.name}</span><progress value={u.p} max={1} /></li>
          ))}
        </ul>
      )}

      {!items ? <Loading /> : items.length === 0 ? (
        <Empty title="Kutubxona boʻsh" text="Yuklangan rasmlar shu yerda koʻrinadi va kontent tahrirlashda tanlanadi." />
      ) : (
        <div className="adm-media-grid">
          {items.map(m => (
            <figure key={m.id} className="adm-media-card">
              <img src={cld(m.url, 360)} alt={m.name} loading="lazy" />
              <figcaption>
                <strong title={m.name}>{m.name || 'Nomsiz'}</strong>
                <span>{m.width}×{m.height} · {fmtBytes(m.bytes)}</span>
                <span>{m.by}, {fmtDate(m.createdAt, false)}</span>
              </figcaption>
              <div className="adm-media-tools">
                <Button variant="ghost" size="sm" onClick={() => copy(m.url)}>Havola</Button>
                <Button variant="ghost" size="sm" onClick={() => remove(m)}>Oʻchirish</Button>
              </div>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
