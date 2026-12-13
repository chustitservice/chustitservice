import { createHash } from 'node:crypto';
import type { Env } from './env';

export function hasCloudinary(env: Env) {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

/** Cloudinary imzosi: parametrlar alifbo tartibida + API secret, SHA-1 */
function sign(params: Record<string, string | number>, secret: string) {
  const str = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
  return createHash('sha1').update(str + secret).digest('hex');
}

/** Brauzer rasmni toʻgʻridan-toʻgʻri Cloudinary'ga yuklashi uchun imzo */
export function uploadSignature(env: Env, folder: string) {
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, timestamp };
  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME!,
    apiKey: env.CLOUDINARY_API_KEY!,
    timestamp,
    folder,
    signature: sign(params, env.CLOUDINARY_API_SECRET!),
  };
}

/** Yuklangan fayl haqiqatan bizning Cloudinary hisobimizdan ekanini tekshirish */
export function isOurAsset(env: Env, url: string) {
  return url.startsWith(`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/`);
}

export async function destroyAsset(env: Env, publicId: string) {
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp };
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: env.CLOUDINARY_API_KEY!,
    signature: sign(params, env.CLOUDINARY_API_SECRET!),
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/destroy`, { method: 'POST', body });
  if (!res.ok) throw new Error(`Cloudinary ${res.status}`);
  return res.json() as Promise<{ result: string }>;
}
