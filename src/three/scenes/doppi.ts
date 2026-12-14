import {
  CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, Scene, Shape,
  ShapeGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3, type InstancedMesh, type Material,
} from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { archRow, QALAMPIR, QALAMPIR_IN, star } from '../../components/motifs';
import type { SceneFactory } from '../types';
import { chain, instanced, interleave, loopGeometry, pathLength, rng, running, satin, strandGeometry } from './embroidery';
import { twistNormal, velvetNormal } from './fabric';

/**
 * Chust doʻppisi — 3D emblema.
 *
 * Geometriya motifs.tsx dagi aynan oʻsha SVG yoʻllaridan quriladi (QALAMPIR, archRow, star),
 * shuning uchun 3D koʻrinish brend emblemasidan hech qachon farq qilmaydi.
 *
 *  - asos: baxmal (MeshPhysicalMaterial.sheen + protsedural toʻquv normal map);
 *  - qalampir: eshilgan ipak kordon kontur + ichi atlas chok bilan zich toʻldirilgan
 *    (haqiqiy Chust doʻppisidagi kabi), ichki shafran kordon, tilla munchoqlar;
 *  - mehrob ravoqlari va tashqi ramka: zanjir chok; ichki ramka: yugurma chok;
 *  - markaziy yulduz: tilla.
 * Reveal'dan soʻng atlas choklar igna bilan tikilayotgandek ketma-ket paydo boʻladi.
 *
 * Koordinatalar: SVG 600×600, markaz (300,300) → 3D da 1 birlik = 100 SVG birligi, Y yuqoriga.
 * Old yuza z = 0 da. Sahna avval SVG bilan bir xil (yuzma-yuz, tekis) koʻrinadi,
 * set('reveal', 1) dan keyin iplar boʻrtib chiqadi va emblema qiyshayadi.
 */

const U = 100;
type P = { x: number; y: number };

/** SVG nuqtasi → 3D tekislik (birliklarda) */
const toU = (p: P) => new Vector2((p.x - 300) / U, -(p.y - 300) / U);

/** SVG'dagi rotate(deg 300 300) — ekran koordinatalarida soat yoʻnalishida */
function rotate(p: P, deg: number): P {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const dx = p.x - 300, dy = p.y - 300;
  return { x: 300 + dx * c - dy * s, y: 300 + dx * s + dy * c };
}
/** Qalampir guruhining transformi: rotate(r) translate(300 300) scale(.74) translate(-300 -300) */
const LOBE_SCALE = 0.74;
const lobe = (p: P, deg: number) => rotate({ x: 300 + (p.x - 300) * LOBE_SCALE, y: 300 + (p.y - 300) * LOBE_SCALE }, deg);

const svgLoader = new SVGLoader();
function samplePath(d: string, n: number): P[] {
  const data = svgLoader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return data.paths[0].subPaths.flatMap(sp => sp.getSpacedPoints(n)).map(v => ({ x: v.x, y: v.y }));
}

function roundRect(half: number, r: number) {
  const s = new Shape();
  s.moveTo(-half + r, -half);
  s.lineTo(half - r, -half); s.absarc(half - r, -half + r, r, -Math.PI / 2, 0, false);
  s.lineTo(half, half - r); s.absarc(half - r, half - r, r, 0, Math.PI / 2, false);
  s.lineTo(-half + r, half); s.absarc(-half + r, half - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-half, -half + r); s.absarc(-half + r, -half + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

const SIDES = [0, 90, 180, 270];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const damp = (cur: number, target: number, k: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-k * dt));

const createDoppiScene: SceneFactory = ({ renderer, coarse }) => {
  const scene = new Scene();
  const radial = coarse ? 6 : 8;

  // --- Yorugʻlik: xona muhiti (aksi uchun) + harakatlanuvchi asosiy nur (baxmal jilosi siljiydi) ---
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  const key = new DirectionalLight('#ffffff', 2.4);
  key.position.set(-3, 4, 7);
  const rim = new DirectionalLight('#8ea0ff', 1.6); // kobalt fon aksi — chetlarni ajratib turadi
  rim.position.set(4, -3, -2);
  scene.add(key, rim);

  // --- Materiallar ---
  const weave = velvetNormal(coarse ? 128 : 256);
  weave.repeat.set(1.6, 1.6);
  const velvet = new MeshPhysicalMaterial({
    color: '#0a0d1c', roughness: 0.92, metalness: 0,
    sheen: 1, sheenRoughness: 0.35, sheenColor: new Color('#4b5fd6'),
    normalMap: weave, normalScale: new Vector2(0.35, 0.35),
  });
  const twist = twistNormal();
  // Ipak: sheen — tolalar yorugʻlikni yumshoq qaytaradi; atlas choklar uchun alohida (normal map'siz)
  const silkProps = { color: '#f3f5fb', roughness: 0.42, sheen: 0.7, sheenRoughness: 0.4, sheenColor: new Color('#ffffff') };
  const silk = new MeshPhysicalMaterial(silkProps);
  const silkCord = new MeshPhysicalMaterial({ ...silkProps, normalMap: twist, normalScale: new Vector2(0.6, 0.6) });
  const silkDim = new MeshPhysicalMaterial({ ...silkProps, color: '#8790b3', sheen: 0.4 });
  const saffron = new MeshPhysicalMaterial({
    color: '#ffb22e', roughness: 0.4, sheen: 0.6, sheenColor: new Color('#ffe2a8'), normalMap: twist, normalScale: new Vector2(0.5, 0.5),
  });
  const gold = new MeshStandardMaterial({ color: '#ffb22e', metalness: 0.85, roughness: 0.26 });
  const lobeFill = new MeshStandardMaterial({ color: '#161c3a', roughness: 0.85 });
  const coreMat = new MeshStandardMaterial({ color: '#0a0d1c', roughness: 0.6 });

  /** Ip: 2D nuqtalar (birliklarda) boʻylab trubka; markazi radius×0.55 balandlikda — yarmi matoga botgan */
  function thread(points: Vector2[], radius: number, closed: boolean, mat: Material) {
    let pts = points;
    if (closed && pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-3) pts = pts.slice(0, -1);
    const curve = new CatmullRomCurve3(pts.map(p => new Vector3(p.x, p.y, 0)), closed, 'centripetal');
    const length = curve.getLength();
    const segments = Math.max(48, Math.round(length * 70));
    const geo = new TubeGeometry(curve, segments, radius, radial, closed);
    // UV.x ni uzunlikka koʻpaytiramiz: eshilgan ip naqshi har qanday kordonda bir xil zichlikda
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * length * 9);
    const mesh = new Mesh(geo, mat);
    mesh.position.z = radius * 0.55;
    return mesh;
  }

  const emblem = new Group();   // butun emblema: pozitsiya va burilish
  const relief = new Group();   // asos ustidagi hamma narsa — reveal'da boʻrtib chiqadi
  emblem.add(relief);

  // Asos: 552×552, rx 72 → yarim tomon 2.76; old yuzasi z = 0
  const baseDepth = 0.42, bevel = 0.06;
  const baseGeo = new ExtrudeGeometry(roundRect(2.76 - bevel, 0.72 - bevel), {
    depth: baseDepth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 16,
  });
  baseGeo.translate(0, 0, -(baseDepth + bevel));
  const base = new Mesh(baseGeo, velvet);
  emblem.add(base);

  const toV2 = (pts: { x: number; y: number }[]) => pts.map(p => new Vector2(p.x, p.y));
  const loop = loopGeometry(radial);
  const strandGeo = strandGeometry(radial);
  const density = coarse ? 0.7 : 1; // sensorli qurilmada choklar biroz siyrakroq — GPU yuki kamroq

  // Tashqi ramka — zanjir chok; ichki ramka — yugurma chok
  const outerFrame = toV2(roundRect(2.48, 0.5).getSpacedPoints(400));
  const innerFrame = toV2(roundRect(2.04, 0.26).getSpacedPoints(400));
  const chainOpts = { step: 0.06 / density, width: 0.036, height: 0.06, z: 0.012 };
  relief.add(instanced(loop, silk, chain(outerFrame, true, chainOpts)));
  relief.add(instanced(strandGeo, silkDim, running(innerFrame, true, { stitch: 0.075, gap: 0.045, radius: 0.011, z: 0.008 })));

  // Mehrob ravoqlari — har tomonda 9 tadan, zanjir chok
  const arch = toV2(samplePath(archRow(92, 508, 100, 9, 30), 600));
  const archChains = SIDES.map(r => chain(arch.map(p => toU(rotate(p, r))), false, { ...chainOpts, width: 0.03 }));
  relief.add(instanced(loop, silk, interleave(archChains)));

  // Qalampirlar: eshilgan oq kordon kontur, ichi atlas chok, ichki shafran kordon, toʻq markaz, tilla munchoqlar
  const outer = samplePath(QALAMPIR, 220);
  const inner = samplePath(QALAMPIR_IN, 180);
  const beads: [number, number, number][] = [[300, 186, 10], [318, 150, 7], [287, 148, 6]];
  const rand = rng(1984);
  const satinLists: ReturnType<typeof satin>[] = [];
  // Har bir qalampirning oʻz materiallari: set('focus', i) da faqat oʻsha qalampir yonadi
  const lobeFills = SIDES.map((_, i) => (i ? lobeFill.clone() : lobeFill));
  const lobeCords = SIDES.map((_, i) => (i ? saffron.clone() : saffron));
  const glowColor = new Color('#ffb22e'), fillColor = new Color('#161c3a');
  SIDES.forEach((r, li) => {
    const outerPts = outer.map(p => toU(lobe(p, r)));
    relief.add(thread(outerPts, 0.028, true, silkCord));
    const innerPts = inner.map(p => toU(lobe(p, r)));
    relief.add(thread(innerPts, 0.015, true, lobeCords[li]));
    // Ip qalinligi oraliqdan biroz katta — choklar orasidan mato koʻrinmaydi
    const count = Math.round((pathLength(outerPts, true) / 0.026) * density);
    satinLists.push(satin(outerPts, innerPts, { count, radius: 0.017 / Math.sqrt(density), z: 0.012, rand }));
    const fill = new Mesh(new ShapeGeometry(new Shape(innerPts), 8), lobeFills[li]);
    fill.position.z = 0.004;
    relief.add(fill);
    for (const [x, y, rad] of beads) {
      const rr = (rad * LOBE_SCALE) / U;
      const bead = new Mesh(new SphereGeometry(rr, 16, 12), gold);
      const c = toU(lobe({ x, y }, r));
      bead.position.set(c.x, c.y, rr * 0.35);
      bead.scale.z = 0.7;
      relief.add(bead);
    }
  });
  // Toʻrt qalampirning atlas choklari bitta InstancedMesh'da, tikish tartibida aralashtirilgan
  const satinMesh: InstancedMesh = instanced(strandGeo, silk, interleave(satinLists));
  const satinTotal = satinMesh.count;
  satinMesh.count = 0;
  relief.add(satinMesh);

  // Markaziy 8 qirrali yulduz va oʻzak
  const starPts = star(300, 300, 34).split(' ').map(s => { const [x, y] = s.split(',').map(Number); return toU({ x, y }); });
  const starMesh = new Mesh(
    new ExtrudeGeometry(new Shape(starPts), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3 }),
    gold,
  );
  starMesh.position.z = 0.015;
  relief.add(starMesh);
  const core = new Mesh(new CylinderGeometry(0.09, 0.09, 0.03, 32), coreMat);
  core.rotation.x = Math.PI / 2;
  core.position.z = 0.09;
  relief.add(core);

  scene.add(emblem);

  // --- Kamera: canvas emblema qutisidan 1.4 baravar katta (burilganda burchaklar kesilmasin).
  //     600 SVG birlik (6) × 1.4 = 8.4 birlik vertikal koʻrinish → masofa = 4.2 / tan(15°)
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 4.2 / Math.tan((15 * Math.PI) / 180));

  // --- Holat ---
  let revealAt = -1, wantReveal = false, scrollTarget = 0, scroll = 0;
  // Tanlangan qalampir (−1 — hech biri) va har birining yonish darajasi 0…1
  let focus = -1;
  const glow = SIDES.map(() => 0);
  const tilt = { x: 0, y: 0 };
  // Qalampir yoʻnalishi (SVG: 0 — yuqori, soat yoʻnalishida): oʻsha tomon tomoshabinga biroz egiladi
  const LOBE_DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const rot = { x: 0, y: 0, z: 0 };
  const flat = 0.02;
  relief.scale.z = flat; base.scale.z = flat;

  return {
    scene, camera,
    set(k, v) {
      if (k === 'reveal') wantReveal = v > 0;
      if (k === 'scroll') scrollTarget = clamp01(v);
      if (k === 'focus') focus = v >= 0 && v < SIDES.length ? Math.round(v) : -1;
    },
    update({ time, delta, pointer }) {
      if (wantReveal && revealAt < 0) revealAt = time;
      const t = revealAt < 0 ? 0 : time - revealAt;
      const rise = easeOut(clamp01(t / 1.1));          // iplar boʻrtib chiqadi
      const pose = easeOut(clamp01((t - 0.2) / 1.8));  // emblema qiyshayadi
      relief.scale.z = flat + (1 - flat) * rise;
      base.scale.z = flat + (1 - flat) * rise;

      // Tikilish: atlas choklar toʻrt qalampirda birdaniga, kontur boʻylab ketma-ket paydo boʻladi
      const sew = clamp01((t - 0.5) / 2.6);
      const sewn = Math.round(satinTotal * (sew < 0.5 ? 2 * sew * sew : 1 - Math.pow(-2 * sew + 2, 2) / 2));
      if (satinMesh.count !== sewn) satinMesh.count = sewn;

      scroll = damp(scroll, scrollTarget, 6, delta);
      const sway = coarse ? 1.6 : 1; // sensorli ekranda sichqoncha yoʻq — tebranish kuchliroq
      const tx = pose * (-0.34 - pointer.y * 0.22 + Math.sin(time * 0.55) * 0.04 * sway) - scroll * 0.25;
      const ty = pose * (0.3 + pointer.x * 0.32 + Math.cos(time * 0.42) * 0.05 * sway);
      const tz = pose * (0.05 + Math.sin(time * 0.3) * 0.015) + scroll * 0.55;
      // Tanlangan qalampir yonadi va emblema oʻsha tomonga biroz egiladi
      const [fx, fy] = focus >= 0 ? LOBE_DIR[focus] : [0, 0];
      tilt.x = damp(tilt.x, fy * 0.16 * pose, 5, delta);
      tilt.y = damp(tilt.y, -fx * 0.16 * pose, 5, delta);
      for (let i = 0; i < glow.length; i++) {
        glow[i] = damp(glow[i], i === focus ? 1 : 0, 7, delta);
        lobeFills[i].color.copy(fillColor).lerp(glowColor, glow[i] * 0.9);
        lobeFills[i].emissive.copy(glowColor).multiplyScalar(glow[i] * 0.25);
        lobeCords[i].emissive.copy(glowColor).multiplyScalar(glow[i] * 0.35);
      }
      rot.x = damp(rot.x, tx + tilt.x, 4, delta);
      rot.y = damp(rot.y, ty + tilt.y, 4, delta);
      rot.z = damp(rot.z, tz, 4, delta);
      emblem.rotation.set(rot.x, rot.y, rot.z);
      emblem.position.y = -scroll * 0.7 + pose * Math.sin(time * 0.8) * 0.05;
      emblem.scale.setScalar(1 - scroll * 0.1);

      // Nur sekin aylanadi — baxmal jilosi va tilla aksi "tirik" koʻrinadi
      key.position.x = -3 + Math.sin(time * 0.35) * 2;
      key.position.y = 4 + Math.cos(time * 0.27) * 1.2;
    },
  };
};

export default createDoppiScene;
