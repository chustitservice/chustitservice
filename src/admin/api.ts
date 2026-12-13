/** Admin API klienti: CSRF sarlavhasi, xatolarni bir xil koʻrinishga keltirish, 401 da kirishga qaytarish */

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

type Listener = () => void;
const unauthorized = new Set<Listener>();
export const onUnauthorized = (fn: Listener) => { unauthorized.add(fn); return () => { unauthorized.delete(fn); }; };

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: opts.method ?? 'GET',
      credentials: 'same-origin',
      headers: {
        'x-cit-admin': '1',
        ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError('Server bilan aloqa yoʻq. Internetni tekshiring.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && data.code === 'auth') unauthorized.forEach(fn => fn());
    throw new ApiError(data.error ?? `Xatolik (${res.status})`, res.status, data.code);
  }
  return data as T;
}

/* ---------- Turlar ---------- */

export type User = { id: string; email: string; name: string; role: 'admin' | 'editor'; disabled: boolean; lastLoginAt: string | null; createdAt: string };

export type Lead = {
  id: string; ref: string; status: string; service: string; createdAt: string;
  name: string; phone: string; channel: string; telegram: string;
  course: string; studyTime: string; forWhom: string; company: string; budget: string; deadline: string;
  position: string; portfolio: string; msg: string; page: string;
  notes: { text: string; by: string; at: string }[];
  notify?: 'pending' | 'sent' | 'failed';
};

export type Item = { id: string; published: boolean; data: Record<string, unknown>; updatedAt?: string; updatedBy?: string };

export type Media = { id: string; url: string; publicId: string; width: number; height: number; bytes: number; format: string; name: string; createdAt: string; by: string };

export type Activity = { id: string; at: string; name: string; action: string; target: string; detail?: string };

/* ---------- Cloudinary yuklash ---------- */

export async function uploadImage(file: File, onProgress?: (p: number) => void): Promise<Media> {
  if (!file.type.startsWith('image/')) throw new ApiError('Faqat rasm fayllarini yuklash mumkin.', 422);
  if (file.size > 10 * 1024 * 1024) throw new ApiError('Rasm hajmi 10 MB dan oshmasin.', 422);
  const sig = await api<{ cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }>('/admin/media/sign', { method: 'POST' });

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('folder', sig.folder);
  form.append('signature', sig.signature);

  // XHR — yuklash jarayonini koʻrsatish uchun
  const uploaded = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
    xhr.upload.onprogress = e => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      const body = JSON.parse(xhr.responseText || '{}');
      if (xhr.status >= 200 && xhr.status < 300) resolve(body);
      else reject(new ApiError(body.error?.message ?? 'Cloudinary rasmni qabul qilmadi.', xhr.status));
    };
    xhr.onerror = () => reject(new ApiError('Rasm yuklanmadi. Internetni tekshiring.', 0));
    xhr.send(form);
  });

  return api<Media>('/admin/media', {
    method: 'POST',
    body: {
      url: uploaded.secure_url, publicId: uploaded.public_id, width: uploaded.width, height: uploaded.height,
      bytes: uploaded.bytes, format: uploaded.format, name: file.name,
    },
  });
}

/* ---------- Formatlash ---------- */

const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
export function fmtDate(iso: string | Date | null | undefined, withTime = true) {
  if (!iso) return '—';
  const d = new Date(iso);
  const date = `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return withTime ? `${date}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : date;
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'hozirgina';
  if (s < 3600) return `${Math.floor(s / 60)} daqiqa oldin`;
  if (s < 86400) return `${Math.floor(s / 3600)} soat oldin`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} kun oldin`;
  return fmtDate(iso, false);
}

export const fmtBytes = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);
