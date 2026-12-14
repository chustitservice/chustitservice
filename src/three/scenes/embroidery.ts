import { CapsuleGeometry, InstancedMesh, Matrix4, Quaternion, TorusGeometry, Vector2, Vector3, type BufferGeometry, type Material } from 'three';

/**
 * Kashta choklari — har bir chok alohida ip sifatida chiziladi.
 *
 *  - atlas chok (satin): ikki kontur orasini zich, parallel iplar bilan toʻldiradi
 *    (Chust doʻppisidagi qalampir aynan shunday tikiladi);
 *  - zanjir chok (chain): bir-biriga ilingan halqalar qatori — ravoq va ramkalar uchun;
 *  - yugurma chok (running): qisqa choklar va ular orasidagi boʻshliq.
 *
 * Har bir chok turi bitta InstancedMesh: yuzlab choklar bitta draw call bilan chiziladi.
 * Choklar tikish tartibida saqlanadi, shuning uchun mesh.count ni oshirib borsak,
 * ular xuddi igna bilan tikilayotgandek ketma-ket paydo boʻladi.
 */

/** Deterministik tasodif: har yuklashda bir xil "qoʻl mehnati" notekisligi */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Yoʻlni teng uzunlikdagi qadamlar bilan qayta namunalaydi */
export function resample(pts: Vector2[], count: number, closed: boolean): Vector2[] {
  const path = closed ? [...pts, pts[0]] : pts;
  const acc = [0];
  for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + path[i].distanceTo(path[i - 1]));
  const total = acc[acc.length - 1];
  const out: Vector2[] = [];
  const n = closed ? count : count - 1;
  for (let k = 0, j = 1; k < count; k++) {
    const target = (k / n) * total;
    while (j < acc.length - 1 && acc[j] < target) j++;
    const seg = acc[j] - acc[j - 1] || 1;
    out.push(new Vector2().lerpVectors(path[j - 1], path[j], (target - acc[j - 1]) / seg));
  }
  return out;
}

export const pathLength = (pts: Vector2[], closed: boolean) =>
  pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : s), 0) + (closed ? pts[0].distanceTo(pts[pts.length - 1]) : 0);

/** Bir nechta tomon uchun choklarni aralashtiradi: count oshganda toʻrt tomon birdaniga tikiladi */
export function interleave<T>(lists: T[][]): T[] {
  const out: T[] = [];
  const max = Math.max(...lists.map(l => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

export function instanced(geo: BufferGeometry, mat: Material, matrices: Matrix4[]) {
  const mesh = new InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false; // emblema doim kadrda; instance chegaralarini hisoblashga hojat yoʻq
  return mesh;
}

// Umumiy ip geometriyalari: balandligi 1, radiusi 1 ga keltiriladi, keyin matritsa bilan oʻlchanadi
export const strandGeometry = (radial: number) => new CapsuleGeometry(0.5, 1, 2, radial).scale(2, 0.5, 2); // r=1, h=1
// Halqa ekranda bir necha piksel — 4×10 segment yetarli (80 uchburchak)
export const loopGeometry = (_radial: number) => new TorusGeometry(1, 0.32, 4, 10);

const _q = new Quaternion(), _s = new Vector3(), _p = new Vector3(), _d = new Vector3();
const Y = new Vector3(0, 1, 0);

/** a → b oraligʻidagi ip (kapsula); flat — ipning matoga bosilganlik darajasi (z boʻyicha) */
function strand(a: Vector3, b: Vector3, radius: number, flat: number) {
  _d.subVectors(b, a);
  const len = _d.length();
  _q.setFromUnitVectors(Y, _d.normalize());
  _p.addVectors(a, b).multiplyScalar(0.5);
  _s.set(radius, len + radius, radius * flat);
  return new Matrix4().compose(_p, _q, _s);
}

/**
 * Atlas chok: tashqi va ichki kontur orasini iplar bilan toʻldiradi.
 * Ikkala kontur bir xil nuqtadan boshlanib, teng qadamlarga boʻlinadi — iplar
 * konturga koʻndalang yotadi. Kichik tasodifiy ogʻish qoʻl mehnati taassurotini beradi.
 */
export function satin(outer: Vector2[], inner: Vector2[], o: { count: number; radius: number; z: number; rand: () => number }) {
  const out = resample(outer, o.count, true);
  const inn = resample(inner, o.count, true);
  const list: Matrix4[] = [];
  for (let i = 0; i < o.count; i++) {
    const j = (i + Math.round((o.rand() - 0.5) * 1.2) + o.count) % o.count;
    const a = new Vector3(out[i].x, out[i].y, o.z);
    const b = new Vector3(inn[j].x, inn[j].y, o.z);
    const z = o.z + (o.rand() - 0.5) * 0.004;
    a.z = b.z = z;
    list.push(strand(a, b, o.radius * (0.92 + o.rand() * 0.16), 0.55));
  }
  return list;
}

/** Zanjir chok: yoʻl boʻylab ilingan halqalar */
export function chain(path: Vector2[], closed: boolean, o: { step: number; width: number; height: number; z: number }) {
  const n = Math.max(4, Math.round(pathLength(path, closed) / o.step));
  const pts = resample(path, closed ? n : n + 1, closed);
  const list: Matrix4[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const len = a.distanceTo(b);
    list.push(new Matrix4().compose(
      new Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, o.z),
      new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle),
      new Vector3(len * 0.62, o.width / 2, o.height), // halqalar bir-biriga biroz kirib turadi
    ));
  }
  return list;
}

/** Yugurma chok: chok — boʻshliq — chok */
export function running(path: Vector2[], closed: boolean, o: { stitch: number; gap: number; radius: number; z: number }) {
  const period = o.stitch + o.gap;
  const n = Math.max(4, Math.round(pathLength(path, closed) / period));
  const pts = resample(path, (closed ? n : n + 1) * 4, closed); // har davrga 4 nuqta
  const list: Matrix4[] = [];
  const ratio = o.stitch / period;
  for (let i = 0; i < n; i++) {
    const a = pts[i * 4], b = pts[Math.min(pts.length - 1, i * 4 + Math.max(1, Math.round(4 * ratio)))];
    list.push(strand(new Vector3(a.x, a.y, o.z), new Vector3(b.x, b.y, o.z), o.radius, 0.6));
  }
  return list;
}
