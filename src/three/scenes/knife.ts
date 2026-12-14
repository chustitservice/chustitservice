import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Float32BufferAttribute,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, RepeatWrapping, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, type Material,
} from 'three';
import { archRow, QALAMPIR } from '../../components/motifs';
import type { SceneFactory } from '../types';
import { rng } from './embroidery';

/**
 * Chust pichogʻi — 3D.
 *
 * Profil (tigʻ, dasta, qin konturlari) motifs.tsx dagi ChustKnife SVG'sidan olingan,
 * koʻndalang kesimlar esa haqiqiy pichoqdagi kabi:
 *  - tigʻ: ponasimon — orqa (spine) qalin, tigʻ tomon yupqa; yassi qism va sayqallangan
 *    charx (bevel) oʻtkir chiziq bilan ajraladi; dol (fuller) ariqchasi; "CHUST" va qalampir tamgʻasi;
 *  - gulband: tokarlikda yoʻnilgan jez, uchta halqa;
 *  - dasta: oval, suyak + kobalt + jez qatlamlari, ravoqsimon inkrustatsiya, jez parchinlar;
 *  - qin: charm, shafran chok, bosma naqsh, jez ogʻiz.
 *
 * Yorugʻlik: oʻzimizning "studiya" muhiti (yorugʻlik panellari) — uzun oq panel poʻlatda
 * klassik pichoq aksini beradi. set('progress', 0…1): qindan sugʻurish → aks tigʻ boʻylab
 * yugurib oʻtadi → uchida yaltirash.
 *
 * Koordinatalar: SVG 1220×220; X = (x − 615) / 100, Y = −(y − 110) / 100.
 */

const X = (x: number) => (x - 615) / 100;
const Y = (y: number) => -(y - 110) / 100;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const easeInOut = (v: number) => { const t = clamp01(v); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const damp = (cur: number, target: number, k: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-k * dt));

type Pt = [number, number];
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 40): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}
/** Nuqtalar roʻyxatidan y(x) funksiyasi (chiziqli interpolyatsiya) */
function profile(pts: Pt[]) {
  const s = [...pts].sort((a, b) => a[0] - b[0]);
  return (x: number) => {
    if (x <= s[0][0]) return s[0][1];
    for (let i = 1; i < s.length; i++) if (x <= s[i][0]) {
      const [x0, y0] = s[i - 1], [x1, y1] = s[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
    return s[s.length - 1][1];
  };
}

// --- SVG konturlari ---
const spineY = profile([[470, 78], [990, 78], ...cubic([990, 78], [1070, 78], [1135, 92], [1172, 112])]);
const edgeY = profile([[470, 142], [985, 142], ...cubic([985, 142], [1060, 140], [1128, 128], [1172, 112])]);
const handleTop = profile([...cubic([420, 76], [330, 74], [220, 72], [130, 76]), ...cubic([130, 76], [80, 78], [46, 92], [36, 110])]);
const sheathTop = profile([[462, 68], [995, 68], ...cubic([995, 68], [1082, 68], [1152, 87], [1194, 112])]);
const sheathBot = profile([[462, 152], [990, 152], ...cubic([990, 152], [1072, 152], [1148, 133], [1194, 112])]);

/** Kosinus boʻyicha taqsimlangan namunalar — uchlarida zichroq (dumaloq uchlar silliq chiqadi) */
const cosSpace = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (0.5 - 0.5 * Math.cos((Math.PI * i) / n)));

/**
 * Oval kesimli tana (dasta, qin): har bir x da markaz cy, vertikal radius ry, qalinlik radiusi rz.
 * UV: u — uzunlik boʻylab (x), v — kesim atrofida (0 yuqori, .25 old, .5 past, .75 orqa).
 */
function ovalBody(x0: number, x1: number, nx: number, nt: number, f: (x: number) => { cy: number; ry: number; rz: number }) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const xs = cosSpace(x0, x1, nx);
  for (const x of xs) {
    const { cy, ry, rz } = f(x);
    for (let j = 0; j <= nt; j++) {
      const th = (j / nt) * Math.PI * 2;
      pos.push(X(x), Y(cy) + Math.cos(th) * ry, Math.sin(th) * rz);
      uv.push((x - x0) / (x1 - x0), j / nt);
    }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) {
    const a = i * (nt + 1) + j, b = a + nt + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1); // normallar tashqariga
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Chok (seam) chizigʻi koʻrinmasin: birinchi va oxirgi ustun normallarini tenglashtiramiz
  const n = g.attributes.normal;
  for (let i = 0; i <= nx; i++) {
    const a = i * (nt + 1), b = a + nt;
    const nxv = (n.getX(a) + n.getX(b)) / 2, ny = (n.getY(a) + n.getY(b)) / 2, nz = (n.getZ(a) + n.getZ(b)) / 2;
    n.setXYZ(a, nxv, ny, nz); n.setXYZ(b, nxv, ny, nz);
  }
  return g;
}

/**
 * Tigʻ geometriyasi. Kesim: orqadan G gacha yassi (dol ariqchasi bilan), keyin charx tigʻ tomon toraydi.
 * Yassi qism va charx alohida choʻqqilarda — ular orasida oʻtkir "grind line" chiqadi.
 * Guruhlar: 0 — tarashlangan poʻlat (yassi qism, orqa), 1 — sayqallangan charx.
 */
const BLADE_X0 = 470, BLADE_X1 = 1172, GRIND = 0.55;
const bladeThick = (x: number) => 0.072 * (1 - 0.8 * smooth((x - 760) / (BLADE_X1 - 760)));
const fullerDepth = (x: number) => (x < 660 || x > 945 ? 0 : 0.013 * Math.sin((Math.PI * (x - 660)) / 285) ** 0.6);
function bladeHalf(x: number, v: number) {
  const t = bladeThick(x) / 2;
  if (v <= GRIND) return t - fullerDepth(x) * Math.exp(-(((v - 0.36) / 0.075) ** 2));
  return t + (0.0025 - t) * ((v - GRIND) / (1 - GRIND));
}

function bladeGeometry(nx: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const g = new BufferGeometry();
  const xs = Array.from({ length: nx + 1 }, (_, i) => BLADE_X0 + ((BLADE_X1 - BLADE_X0) * i) / nx);
  const vert = (x: number, v: number, z: number) => {
    pos.push(X(x), Y(spineY(x) + (edgeY(x) - spineY(x)) * v), z);
    uv.push((x - BLADE_X0) / (BLADE_X1 - BLADE_X0), v);
    return pos.length / 3 - 1;
  };
  const sheet = (side: 1 | -1, v0: number, v1: number, rows: number, mat: number) => {
    const startIdx = idx.length, base = pos.length / 3;
    for (const x of xs) for (let r = 0; r <= rows; r++) { const v = v0 + ((v1 - v0) * r) / rows; vert(x, v, side * bladeHalf(x, v)); }
    for (let i = 0; i < nx; i++) for (let r = 0; r < rows; r++) {
      const a = base + i * (rows + 1) + r, b = a + rows + 1, c = b + 1, d = a + 1;
      if (side > 0) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
    }
    g.addGroup(startIdx, idx.length - startIdx, mat);
  };
  // Ikki tomon: yassi qism + charx
  sheet(1, 0, GRIND, 30, 0); sheet(1, GRIND, 1, 10, 1);
  sheet(-1, 0, GRIND, 30, 0); sheet(-1, GRIND, 1, 10, 1);
  // Orqa (spine) va tigʻ qirrasi — ikki tomonni tutashtiruvchi tasmalar
  const strip = (v: number, up: boolean, mat: number) => {
    const startIdx = idx.length, base = pos.length / 3;
    for (const x of xs) { const h = bladeHalf(x, v); vert(x, v, h); vert(x, v, -h); }
    for (let i = 0; i < nx; i++) {
      const a = base + i * 2, b = a + 2, c = b + 1, d = a + 1;
      if (up) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, b, d, c);
    }
    g.addGroup(startIdx, idx.length - startIdx, mat);
  };
  strip(0, true, 0); strip(1, false, 1);
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tokarlik profili (jez gulband, qin ogʻzi): x boʻylab radius, halqali ariqchalar bilan */
function turned(x0: number, x1: number, r: (x: number) => number, flat: number) {
  const pts = [new Vector2(0.0001, X(x0))];
  for (let i = 0; i <= 60; i++) { const x = x0 + ((x1 - x0) * i) / 60; pts.push(new Vector2(r(x), X(x))); }
  pts.push(new Vector2(0.0001, X(x1)));
  const g = new LatheGeometry(pts, 48);
  g.rotateZ(-Math.PI / 2); // aylanish oʻqi Y → X
  g.scale(1, 1, flat);     // oval kesim
  return g;
}
const groove = (x: number, at: number[], depth: number, w: number) => at.reduce((s, a) => s - depth * Math.exp(-(((x - a) / w) ** 2)), 0);

// --- Protsedural teksturalar (canvas) ---
const cssFont = () => getComputedStyle(document.documentElement).getPropertyValue('--f-display').trim() || 'sans-serif';

function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, color = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Qalampir tamgʻasi: toʻrt qalampir, markazda nuqta */
function drawMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, lw: number) {
  const p = new Path2D(QALAMPIR);
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(size / 600, size / 600); ctx.translate(-300, -300);
  ctx.lineWidth = lw * (600 / size); ctx.lineJoin = 'round';
  for (const r of [0, 90, 180, 270]) {
    ctx.save(); ctx.translate(300, 300); ctx.rotate((r * Math.PI) / 180); ctx.translate(-300, -300); ctx.stroke(p); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(300, 300, 26, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Tigʻdagi oʻyma: qalampir tamgʻasi + CHUST + mayda ravoqlar */
function engravingTexture() {
  return canvasTex(1200, 240, ctx => {
    ctx.strokeStyle = ctx.fillStyle = '#fff';
    drawMark(ctx, 120, 120, 190, 7);
    ctx.font = `700 112px ${cssFont()}`;
    ctx.textBaseline = 'middle';
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '26px';
    ctx.fillText('CHUST', 250, 128);
    ctx.lineWidth = 5;
    ctx.stroke(new Path2D(archRow(250, 1150, 228, 14, 22)));
  });
}

/** Dasta: rang xaritasi + (G = gʻadir-budurlik, B = metallik) xaritasi */
function handleTextures() {
  const W = 1024, H = 256, u = (x: number) => ((x - 36) / (420 - 36)) * W;
  type Band = [number, number, 'bone' | 'cobalt' | 'brass' | 'ink'];
  const bands: Band[] = [
    [36, 126, 'cobalt'], [126, 140, 'brass'], [140, 340, 'bone'], [340, 348, 'brass'], [348, 356, 'ink'],
    [356, 374, 'cobalt'], [374, 380, 'bone'], [380, 394, 'brass'], [394, 420, 'bone'],
  ];
  const col = { bone: '#efe8d6', cobalt: '#2340e8', brass: '#d9a441', ink: '#0e1430' };
  const rough = { bone: 105, cobalt: 55, brass: 70, ink: 60 };
  const rand = rng(42);
  const inlay = (ctx: CanvasRenderingContext2D, color: string) => {
    // Ravoqsimon inkrustatsiya — old (v=.25) va orqa (v=.75) tomonda, markaz chizigʻiga nisbatan simmetrik
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    for (const cy of [H * 0.25, H * 0.75]) {
      ctx.save(); ctx.translate(0, cy);
      const d1 = new Path2D(archRow(u(160), u(330), 0, 6, 22)), d2 = new Path2D(archRow(u(160), u(330), 0, 6, -22));
      ctx.stroke(d1); ctx.stroke(d2);
      ctx.restore();
    }
  };
  const map = canvasTex(W, H, ctx => {
    for (const [a, b, m] of bands) { ctx.fillStyle = col[m]; ctx.fillRect(u(a), 0, u(b) - u(a) + 1, H); }
    // Suyak tolalari — uzunasiga mayda chiziqlar
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < 260; i++) {
      const y = rand() * H, x = u(140) + rand() * (u(340) - u(140));
      ctx.strokeStyle = rand() > 0.5 ? '#b9ad8f' : '#fffaf0';
      ctx.lineWidth = 0.6 + rand() * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30 + rand() * 90, y + (rand() - 0.5) * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    inlay(ctx, col.cobalt);
    // Jez mixchalar ravoqlar uchida
    ctx.fillStyle = col.brass;
    for (const cy of [H * 0.25, H * 0.75]) for (let i = 0; i <= 6; i++) {
      ctx.beginPath(); ctx.arc(u(160) + ((u(330) - u(160)) * i) / 6, cy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  });
  const mr = canvasTex(W, H, ctx => {
    for (const [a, b, m] of bands) {
      ctx.fillStyle = `rgb(0,${rough[m]},${m === 'brass' ? 255 : 0})`;
      ctx.fillRect(u(a), 0, u(b) - u(a) + 1, H);
    }
    inlay(ctx, `rgb(0,${rough.cobalt},0)`);
  }, false);
  return { map, mr };
}

/** Qin: charm rangi, shafran choklar, bosma ravoqlar */
function sheathTextures() {
  const W = 1024, H = 256, u = (x: number) => ((x - 462) / (1194 - 462)) * W;
  const map = canvasTex(W, H, ctx => {
    ctx.fillStyle = '#18288f'; ctx.fillRect(0, 0, W, H);
    // Charm notekisligi
    const rand = rng(11);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.08)';
      ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 3, 1 + rand() * 3);
    }
    // Choklar: old va orqa tomonda, chetlarga yaqin
    ctx.strokeStyle = '#ffb22e'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.setLineDash([11, 8]);
    for (const v of [0.075, 0.425, 0.575, 0.925]) {
      ctx.beginPath(); ctx.moveTo(u(480), v * H); ctx.lineTo(u(1150), v * H); ctx.stroke();
    }
    ctx.setLineDash([]);
    // Bosma naqsh: ravoqlar va qalampir tamgʻasi (old va orqa)
    ctx.strokeStyle = ctx.fillStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 3.5;
    for (const cy of [H * 0.25, H * 0.75]) {
      ctx.save(); ctx.translate(0, cy + 10);
      ctx.stroke(new Path2D(archRow(u(600), u(960), 0, 8, 24)));
      ctx.restore();
      drawMark(ctx, u(545), cy, 46, 2.4);
    }
  });
  const rand = rng(5);
  const h = new Float32Array(256 * 256).map(() => rand());
  const normal = canvasTex(256, 256, ctx => {
    const img = ctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const at = (i: number, j: number) => h[((j + 256) % 256) * 256 + ((i + 256) % 256)];
      const dx = (at(x + 1, y) - at(x - 1, y)) * 1.5, dy = (at(x, y + 1) - at(x, y - 1)) * 1.5;
      const l = Math.hypot(dx, dy, 1), k = (y * 256 + x) * 4;
      img.data[k] = (-dx / l * 0.5 + 0.5) * 255; img.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, false);
  normal.wrapS = normal.wrapT = RepeatWrapping;
  normal.repeat.set(6, 2);
  return { map, normal };
}

/** Yaltirash: toʻrt nurli yulduz */
function glintTexture() {
  return canvasTex(256, 256, ctx => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,240,210,.8)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'lighter';
    for (const [w, h] of [[256, 6], [6, 256]]) {
      const lg = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(128 - w / 2, 128 - h / 2, w, h);
    }
  });
}

/** Studiya muhiti: qorongʻi xona va yorugʻlik panellari (HDR qiymatlar > 1) */
function studio(renderer: import('three').WebGLRenderer) {
  const env = new Scene();
  env.background = new Color('#06070d');
  const panel = (w: number, h: number, color: Color, x: number, y: number, z: number, lookY = 0) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color, toneMapped: false }));
    m.position.set(x, y, z); m.lookAt(0, lookY, 0);
    env.add(m);
  };
  // Pichoq yuzasi kameraga qaragan — aks kamera orqasidagi (+Z) panellardan keladi
  panel(9, 4, new Color(2.2, 2.3, 2.5), -2, 1.5, 9);                             // katta old softbox — tigʻ yuzasi
  panel(1.1, 14, new Color(8, 8, 8), 4, 0, 8);                                   // tor oq chiziq — aks yoʻlagi (sweep)
  panel(30, 1.4, new Color(6, 6, 6), 0, 7, 2);                                   // uzun yuqori panel — orqa qirra aksi
  panel(7, 7, new Color('#2340e8').multiplyScalar(3.4), 9, 0, 1);                // kobalt — brend rangi aksi
  panel(16, 1.6, new Color('#ffb22e').multiplyScalar(1.8), 0, -6, 4);            // pastdan iliq shafran — charx qirrasi
  panel(3, 9, new Color(1.4, 1.5, 1.8), -6, 0, -6);                              // orqa kontur
  const pmrem = new PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  env.traverse(o => { const m = o as Mesh; m.geometry?.dispose(); (m.material as Material | undefined)?.dispose(); });
  return tex;
}

const createKnifeScene: SceneFactory = ({ renderer, coarse }) => {
  const scene = new Scene();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 1;

  const key = new DirectionalLight('#ffffff', 1.2);
  key.position.set(-4, 5, 6);
  scene.add(key);

  // --- Materiallar ---
  const engraving = engravingTexture();
  const steelBrushed = new MeshPhysicalMaterial({
    color: '#cfd5e2', metalness: 1, roughness: 0.3, anisotropy: 0.85, // tarashlangan poʻlat: aks tigʻ boʻylab choʻziladi
  });
  const steelMirror = new MeshPhysicalMaterial({ color: '#eef1f8', metalness: 1, roughness: 0.07 });
  const etch = new MeshPhysicalMaterial({
    color: '#3b4050', metalness: 0.7, roughness: 0.55, map: engraving, transparent: true,
    polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false,
  });
  const brass = new MeshPhysicalMaterial({ color: '#e0a83f', metalness: 1, roughness: 0.24, clearcoat: 0.4 });
  const ht = handleTextures();
  const handleMat = new MeshPhysicalMaterial({
    map: ht.map, roughnessMap: ht.mr, metalnessMap: ht.mr, metalness: 1, roughness: 1, clearcoat: 0.55, clearcoatRoughness: 0.18,
  });
  const st = sheathTextures();
  const leather = new MeshPhysicalMaterial({
    map: st.map, normalMap: st.normal, normalScale: new Vector2(0.4, 0.4), roughness: 0.62, sheen: 0.6, sheenRoughness: 0.5,
    sheenColor: new Color('#6f86ff'), transparent: true,
  });

  // --- Pichoq ---
  const knife = new Group();
  const blade = new Mesh(bladeGeometry(coarse ? 110 : 170), [steelBrushed, steelMirror]);
  knife.add(blade);
  const engr = new Mesh(new PlaneGeometry(1.5, 0.3), etch);
  engr.position.set(X(578), Y(97), bladeThick(578) / 2 + 0.0008);
  knife.add(engr);

  knife.add(new Mesh(turned(418, 472, x => 0.44 - ((x - 418) / 54) * 0.07 + groove(x, [430, 444, 458], 0.014, 2.4), 0.58), brass));
  knife.add(new Mesh(ovalBody(36, 420, coarse ? 70 : 110, coarse ? 28 : 40, x => {
    const ry = Math.max(0, (110 - handleTop(x)) / 100);
    return { cy: 110, ry, rz: ry * 0.62 };
  }), handleMat));
  // Jez parchinlar — dastaning ikki tomonida
  for (const [x, r] of [[190, 3.5], [250, 4.5], [310, 3.5]] as const) {
    const rz = ((110 - handleTop(x)) / 100) * 0.62;
    for (const side of [1, -1]) {
      const rivet = new Mesh(new CylinderGeometry(r / 100, r / 100, 0.016, 20), brass);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(X(x), 0, side * (rz - 0.004));
      knife.add(rivet);
    }
  }

  // --- Qin ---
  const sheath = new Group();
  sheath.add(new Mesh(ovalBody(462, 1194, coarse ? 80 : 120, coarse ? 24 : 36, x => {
    const t = sheathTop(x), b = sheathBot(x);
    const ry = Math.max(0, (b - t) / 200);
    return { cy: (t + b) / 2, ry, rz: ry * 0.44 + (x < 1150 ? 0.02 : 0) };
  }), leather));
  const throatMat = brass.clone();
  throatMat.transparent = true;
  sheath.add(new Mesh(turned(455, 482, x => 0.47 + groove(x, [462, 474], 0.012, 2), 0.46), throatMat));
  knife.add(sheath);

  // --- Yaltirash (uchida) ---
  const glint = new Sprite(new SpriteMaterial({ map: glintTexture(), blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  glint.position.set(X(1166), Y(112), 0.05);
  knife.add(glint);

  const rig = new Group(); // sahnaga moslash (masshtab, diagonal) — knife'ning oʻz animatsiyasidan alohida
  rig.add(knife);
  scene.add(rig);

  const camera = new PerspectiveCamera(28, 2, 0.1, 100);
  camera.position.set(0, 0, 16);

  let progressTarget = 0, progress = 0;
  const rot = { x: 0, y: 0 };

  return {
    scene, camera,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const visH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      const visW = visH * camera.aspect;
      const LEN = 11.7; // dastadan qin uchigacha
      if (camera.aspect > 1.6) { rig.scale.setScalar((visW * 0.84) / LEN); rig.rotation.z = 0; }
      else {
        // Tor ekran: pichoq diagonal yotadi — mavjud joydan toʻliq foydalaniladi
        rig.rotation.z = Math.atan2(visH, visW) * 0.75;
        rig.scale.setScalar(Math.min(visW * 1.08, Math.hypot(visW, visH) * 0.8) / LEN);
      }
    },
    set(k, v) { if (k === 'progress') progressTarget = clamp01(v); },
    update({ time, delta, pointer }) {
      progress = damp(progress, progressTarget, 5, delta);
      const p = progress;

      // 1) Qindan sugʻurish: qin uch tomonga sirpanib chiqadi va soʻnadi
      const out = easeInOut((p - 0.1) / 0.45);
      sheath.position.x = out * 9.5;
      sheath.position.y = -Math.pow(out, 3) * 0.6;
      sheath.rotation.z = -Math.pow(out, 2) * 0.08;
      const fade = 1 - smooth((p - 0.42) / 0.14);
      leather.opacity = throatMat.opacity = fade;
      sheath.visible = fade > 0.01;

      // 2) Holat: qiya burchakdan yon tomonga buriladi — tigʻ yuzasi va oʻyma koʻrinadi
      const turn = smooth((p - 0.05) / 0.75);
      const tx = 0.38 - 0.26 * turn - pointer.y * 0.12 + Math.sin(time * 0.6) * 0.025;
      const ty = -0.55 + 0.62 * turn + pointer.x * 0.18 + Math.cos(time * 0.45) * 0.03;
      rot.x = damp(rot.x, tx, 3.5, delta);
      rot.y = damp(rot.y, ty, 3.5, delta);
      knife.rotation.set(rot.x, rot.y, Math.sin(time * 0.35) * 0.012);
      knife.position.y = Math.sin(time * 0.8) * 0.06;

      // 3) Aks tigʻ boʻylab yuguradi: muhitni aylantiramiz — oq panel aksi poʻlat ustidan oʻtadi
      const sweep = easeInOut((p - 0.52) / 0.26);
      // Toʻliq aylanish: barcha panellar tigʻ ustidan bir marta oʻtadi va yana yorugʻ holatga qaytadi
      scene.environmentRotation.set(0.05 + Math.sin(time * 0.2) * 0.04, -0.9 + sweep * Math.PI * 2 + Math.sin(time * 0.13) * 0.06, 0);

      // 4) Uchida yaltirash
      const g = clamp01(1 - Math.abs((p - 0.8) / 0.09));
      glint.material.opacity = g;
      glint.material.rotation = time * 0.6;
      glint.scale.setScalar(0.2 + g * 1.4);
      glint.visible = g > 0.01;
    },
  };
};

export default createKnifeScene;
