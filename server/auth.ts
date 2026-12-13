import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Role } from '../shared/schema';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/** Parolni scrypt bilan xeshlash: "scrypt$<salt>$<hash>" */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, saltB64, hashB64] = stored.split('$');
  if (alg !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length);
  return timingSafeEqual(expected, actual);
}

export function passwordProblem(pw: string) {
  if (pw.length < 10) return 'Parol kamida 10 belgidan iborat boʻlsin.';
  if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return 'Parolda harf va raqam boʻlsin.';
  return null;
}

export type Session = { uid: string; role: Role; name: string; v: number; exp: number };

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

/** Imzolangan sessiya tokeni: base64url(payload).hmac */
export function signSession(s: Omit<Session, 'exp'>, secret: string, ttlHours = 12) {
  const payload: Session = { ...s, exp: Date.now() + ttlHours * 3600_000 };
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySession(token: string | undefined, secret: string): Session | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString()) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}
