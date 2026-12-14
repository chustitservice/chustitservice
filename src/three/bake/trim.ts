import {
  CatmullRomCurve3, Color, DirectionalLight, ExtrudeGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  NeutralToneMapping, OrthographicCamera, PCFSoftShadowMap, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Shape,
  SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer, type Object3D,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { QALAMPIR } from '../../components/motifs';
import { chain, instanced, rng } from '../scenes/embroidery';
import { twistNormal, velvetNormal } from '../scenes/fabric';
import { disposeTree } from '../runtime';

/**
 * "Pishirish" (texture baking): ravoq jiyagi va parda belgisi Three.js'da haqiqiy kashta
 * sifatida bir marta render qilinadi va WebP fayl sifatida public/textures/ ga saqlanadi.
 * Sayt bu fayllarni oddiy rasm kabi yuklaydi — Three.js ham, GPU yuki ham kerak emas,
 * hamma qurilmada (hatto 3D oʻchirilganda ham) ishlaydi.
 *
 * Qayta yaratish (dizayn oʻzgarsa): `npm run dev`, saytni brauzerda oching va konsolda:
 *   await import('/src/three/bake/trim.ts').then(m => m.bakeAll())
 * Fayllar dev server orqali public/textures/ ga yoziladi (vite.config.ts → chust-bake).
 */

/** Jiyak plitkasi: 8 ta ravoq, CSS piksellarda; 3× aniqlikda render qilinadi */
export const TRIM = { period: 34, arches: 8, height: 56, scale: 3 } as const;

type Tone = 'ink' | 'paper';
/** Zanjir chok halqasi: ip qalinroq (tube 0.42), halqa choʻziq — haqiqiy tambur chok shaklida */
const chainLoop = () => new TorusGeometry(1, 0.42, 6, 16);

const PALETTE: Record<Tone, { outer: string; inner: string; cord: string; bead: string; shadow: number }> = {
  ink: { outer: '#f3f5fb', inner: '#ffb22e', cord: '#8e97ba', bead: '#ffb22e', shadow: 0.6 },
  paper: { outer: '#0e1430', inner: '#e8970c', cord: '#aeb6cf', bead: '#e0a83f', shadow: 0.22 },
};

function makeRenderer(w: number, h: number) {
  const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(w, h, false);
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = NeutralToneMapping;
  r.setClearColor(0x000000, 0);
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFSoftShadowMap;
  return r;
}

function environment(scene: Scene, renderer: WebGLRenderer, intensity: number) {
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = intensity;
  pmrem.dispose();
}

/** Asosiy render + faqat iplar (soyasiz, oq) niqobi — jilo animatsiyasi uchun */
async function capture(renderer: WebGLRenderer, scene: Scene, camera: OrthographicCamera, shadowCatcher: Object3D) {
  renderer.render(scene, camera);
  const color = await toWebp(renderer.domElement);
  shadowCatcher.visible = false;
  const white = new MeshBasicMaterial({ color: '#ffffff' });
  scene.overrideMaterial = white;
  renderer.render(scene, camera);
  const mask = await toWebp(renderer.domElement);
  scene.overrideMaterial = null;
  white.dispose();
  return { color, mask };
}

const toWebp = (c: HTMLCanvasElement) => new Promise<Blob>((ok, fail) => c.toBlob(b => (b ? ok(b) : fail(new Error('toBlob'))), 'image/webp', 0.92));

/** Ravoq: (x, y) dan (x+w, y) gacha, choʻqqisi h balandlikda — motifs.archRow bilan bir xil egri */
function archPoints(x: number, y: number, w: number, h: number, n = 48) {
  const q = (t: number, a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
  const pts: Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const half = i <= n / 2, t = half ? (i / n) * 2 : (i / n) * 2 - 1;
    const px = half ? q(t, x, x, x + w / 2) : q(t, x + w / 2, x + w, x + w);
    const py = half ? q(t, y, y - h * 0.95, y - h) : q(t, y - h, y - h * 0.95, y);
    if (!half && t === 0) continue;
    pts.push(new Vector2(px, -py));
  }
  return pts;
}

/** Ravoq jiyagi plitkasi (shaffof fonda iplar va ularning soyasi) */
export async function bakeTrim(tone: Tone) {
  const { period: P, arches: N, height: H, scale: S } = TRIM;
  const W = P * N;
  const pal = PALETTE[tone];
  const renderer = makeRenderer(W * S, H * S);
  const scene = new Scene();
  environment(scene, renderer, 0.9);

  // Ortografik kamera: 1 birlik = 1 CSS piksel, y pastga qarab manfiy
  const camera = new OrthographicCamera(0, W, 0, -H, 0.1, 200);
  camera.position.set(0, 0, 100);

  const key = new DirectionalLight('#ffffff', 2.2);
  key.position.set(-40, 70, 90); key.target.position.set(W / 2, -H / 2, 0);
  key.castShadow = true;
  // Soya kamerasi butun plitkani (va chetlaridagi ortiqcha ravoqlarni) qamrab olishi shart — aks holda soyada chok chiqadi
  key.shadow.mapSize.set(4096, 1024);
  Object.assign(key.shadow.camera, { left: -2.5 * W, right: 2.5 * W, top: 3 * H, bottom: -3 * H, near: 1, far: 600 });
  key.shadow.radius = 3; key.shadow.bias = -0.0004;
  scene.add(key, key.target);

  const silk = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.42, sheen: 0.8, sheenRoughness: 0.35, sheenColor: new Color('#ffffff') });
  const outerMat = silk(pal.outer), innerMat = silk(pal.inner);
  const gold = new MeshPhysicalMaterial({ color: pal.bead, metalness: 1, roughness: 0.25 });
  const twist = twistNormal();
  const cordMat = new MeshPhysicalMaterial({ color: pal.cord, roughness: 0.5, sheen: 0.6, sheenColor: new Color('#ffffff'), normalMap: twist, normalScale: new Vector2(0.7, 0.7) });

  const loop = chainLoop();
  const rand = rng(tone === 'ink' ? 3 : 4);
  // Chetlardan bittadan ortiq ravoq — plitka chegarasida soya va halqalar uzilmasin
  const outer: ReturnType<typeof chain> = [], inner: ReturnType<typeof chain> = [];
  for (let i = -1; i <= N; i++) {
    outer.push(...chain(archPoints(i * P, 40.6, P, 23.8), false, { step: 2.9, width: 2.3, height: 2.6, z: 0.7 }));
    inner.push(...chain(archPoints(i * P, 40.6, P, 14), false, { step: 2.4, width: 1.9, height: 2.2, z: 0.6 }));
  }
  const outerMesh = instanced(loop, outerMat, outer), innerMesh = instanced(loop, innerMat, inner);
  outerMesh.castShadow = innerMesh.castShadow = true;
  scene.add(outerMesh, innerMesh);

  // Tilla munchoqlar
  const beadGeo = new SphereGeometry(2.1, 20, 14);
  for (let i = -1; i <= N; i++) {
    const b = new Mesh(beadGeo, gold);
    b.position.set((i + 0.5) * P + (rand() - 0.5) * 0.25, -35, 1.1);
    b.scale.z = 0.65; b.castShadow = true;
    scene.add(b);
  }

  // Yuqori va pastki eshilgan kordon. UV.x = x / 8 — naqsh davri plitka kengligiga karrali (272 / 8 = 34)
  for (const y of [9.8, 46.2]) {
    const curve = new CatmullRomCurve3([new Vector3(-16, -y, 0.8), new Vector3(W + 16, -y, 0.8)]);
    const geo = new TubeGeometry(curve, 64, 0.85, 8, false);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (-16 + uv.getX(k) * (W + 32)) / 8);
    const cord = new Mesh(geo, cordMat);
    cord.castShadow = true;
    scene.add(cord);
  }

  // Soya ushlagich: fon shaffof, faqat soya chiziladi
  const catcher = new Mesh(new PlaneGeometry(W * 3, H * 3), new ShadowMaterial({ opacity: pal.shadow }));
  catcher.position.set(W / 2, -H / 2, 0);
  catcher.receiveShadow = true;
  scene.add(catcher);

  const out = await capture(renderer, scene, camera, catcher);
  disposeTree(scene); renderer.dispose(); renderer.forceContextLoss();
  return out;
}

/** Parda markazidagi belgi: kobalt baxmal plastinka, ipak kordon qalampirlar, tilla munchoq */
export async function bakeMark(px = 264) {
  const renderer = makeRenderer(px, px);
  const scene = new Scene();
  environment(scene, renderer, 0.7);
  const camera = new OrthographicCamera(-330, 330, 330, -330, 1, 2000);
  camera.position.set(0, 0, 800);

  const key = new DirectionalLight('#ffffff', 2.4);
  key.position.set(-260, 420, 600); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -400, right: 400, top: 400, bottom: -400, near: 10, far: 2000 });
  key.shadow.radius = 4; key.shadow.bias = -0.0005;
  scene.add(key);

  // Plastinka: 552×552, rx 120
  const s = new Shape(), h = 276, r = 120;
  s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false);
  s.lineTo(h, h - r); s.absarc(h - r, h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-h + r, h); s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-h, -h + r); s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  const plate = new Mesh(
    new ExtrudeGeometry(s, { depth: 30, bevelEnabled: true, bevelThickness: 14, bevelSize: 14, bevelSegments: 6, curveSegments: 24 }),
    new MeshPhysicalMaterial({
      color: '#1f37d6', roughness: 0.85, sheen: 1, sheenRoughness: 0.4, sheenColor: new Color('#9fb0ff'),
      normalMap: velvetNormal(256), normalScale: new Vector2(0.3, 0.3),
    }),
  );
  plate.position.z = -44;
  plate.receiveShadow = true;
  scene.add(plate);

  // Qalampirlar — oq ipak kordon (SVG: scale .78, stroke 30)
  const cordMat = new MeshPhysicalMaterial({ color: '#f6f7fc', roughness: 0.4, sheen: 0.8, sheenColor: new Color('#ffffff'), normalMap: twistNormal(), normalScale: new Vector2(0.6, 0.6) });
  const path = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${QALAMPIR}"/></svg>`).paths[0].subPaths[0].getSpacedPoints(160);
  path.pop();
  for (const deg of [0, 90, 180, 270]) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
    const pts = path.map(p => {
      const x = (p.x - 300) * 0.78, y = (p.y - 300) * 0.78;
      return new Vector3(x * c - y * sn, -(x * sn + y * c), 12);
    });
    const curve = new CatmullRomCurve3(pts, true, 'centripetal');
    const geo = new TubeGeometry(curve, 220, 14, 10, true);
    const len = curve.getLength(), uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * len / 26);
    const m = new Mesh(geo, cordMat);
    m.castShadow = true;
    scene.add(m);
  }
  const bead = new Mesh(new SphereGeometry(30, 32, 24), new MeshPhysicalMaterial({ color: '#ffb22e', metalness: 1, roughness: 0.22 }));
  bead.scale.z = 0.6; bead.position.z = 10; bead.castShadow = true;
  scene.add(bead);

  renderer.render(scene, camera);
  const blob = await toWebp(renderer.domElement);
  disposeTree(scene); renderer.dispose(); renderer.forceContextLoss();
  return blob;
}

async function upload(name: string, blob: Blob) {
  const r = await fetch(`/__bake?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
  if (!r.ok) throw new Error(`${name}: ${r.status} ${await r.text()}`);
  return `${name} (${Math.round(blob.size / 1024)} KB)`;
}

/** Barcha teksturalarni render qilib, public/textures/ ga saqlaydi (faqat dev server) */
export async function bakeAll() {
  await document.fonts.ready;
  const done: string[] = [];
  for (const tone of ['ink', 'paper'] as const) {
    const { color, mask } = await bakeTrim(tone);
    done.push(await upload(`trim-${tone}.webp`, color), await upload(`trim-${tone}-mask.webp`, mask));
  }
  done.push(await upload('doppi-mark.webp', await bakeMark()));
  return done;
}
