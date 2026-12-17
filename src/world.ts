// The 3D "data world": six stations joined by pipes, a guide bot, and a camera that flies between them.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { C, stops, repos, sample, GH, langColor, type StopId } from './content';

export type View = StopId | 'overview' | 'home';
type Tip = (text: string | null, x?: number, y?: number) => void;

const STATIONS: Record<StopId, { pos: THREE.Vector3; color: string; view: THREE.Vector3 }> = {
  about: { pos: new THREE.Vector3(0, 0, 0), color: C.blue, view: new THREE.Vector3(9, 9, 13) },
  engineering: { pos: new THREE.Vector3(-13, 0, 3), color: C.orange, view: new THREE.Vector3(-4, 9, 15) },
  analytics: { pos: new THREE.Vector3(-6, 0, -12), color: C.aqua, view: new THREE.Vector3(6, 9, 14) },
  projects: { pos: new THREE.Vector3(8, 0, -11), color: C.yellow, view: new THREE.Vector3(8, 10, 13) },
  journey: { pos: new THREE.Vector3(14, 0, 3), color: C.blue, view: new THREE.Vector3(6, 9, 14) },
  contact: { pos: new THREE.Vector3(5, 0, 13), color: C.orange, view: new THREE.Vector3(8, 8, 12) },
};

const mat = (c: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.05, ...extra });
const WHITE = mat('#ffffff', { roughness: 0.6 });
const GREY = mat('#dfe5ee', { roughness: 0.7 });
const INK = mat('#2b2f36', { roughness: 0.5 });

function shadowAll(o: THREE.Object3D) {
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
}

export function createWorld(canvas: HTMLCanvasElement, labelLayer: HTMLElement, opts: { tip: Tip; onPick: (id: StopId) => void; reduced: boolean }) {
  const small = window.matchMedia('(max-width: 820px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.setClearColor('#eef2f7');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const labels = new CSS2DRenderer({ element: labelLayer });

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#eef2f7', 55, 120);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 300);
  camera.position.set(30, 22, 34);

  scene.add(new THREE.HemisphereLight('#ffffff', '#d8e0ea', 1.5));
  const sun = new THREE.DirectionalLight('#ffffff', 2.3);
  sun.position.set(14, 30, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 5;
  scene.add(sun);

  // Ground and grid
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mat('#f3f6fa', { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const grid = new THREE.GridHelper(160, 80, 0xd5dce6, 0xe3e8ef);
  grid.position.y = 0.01;
  scene.add(grid);

  const pickables: THREE.Object3D[] = [];
  const tips: THREE.Object3D[] = [];
  const updaters: ((t: number, dt: number) => void)[] = [];
  const build: ((k: number) => void)[] = []; // load-in animation, k: 0 → 1
  type Flow = { curve: THREE.CatmullRomCurve3; n: number; speed: number };
  const flows: Flow[] = [];
  const addFlow = (points: THREE.Vector3[], n: number, speed: number) => flows.push({ curve: new THREE.CatmullRomCurve3(points), n, speed });

  // ---------- station platforms + labels ----------
  const stationGroups = {} as Record<StopId, THREE.Group>;
  for (const s of stops) {
    const st = STATIONS[s.id];
    const g = new THREE.Group();
    g.position.copy(st.pos);
    scene.add(g);
    stationGroups[s.id] = g;
    const r = s.id === 'about' ? 4.6 : 4.2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.15, 0.4, 64), WHITE);
    base.position.y = 0.2;
    base.receiveShadow = base.castShadow = true;
    base.userData = { stop: s.id, tip: `${s.place}: ${s.label}` };
    g.add(base);
    pickables.push(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.07, 8, 96), mat(st.color, { emissive: st.color, emissiveIntensity: 0.25 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.41;
    g.add(rim);

    const el = document.createElement('button');
    el.className = 'tag';
    el.type = 'button';
    el.innerHTML = `<small>${s.label}</small><b>${s.place}</b>`;
    el.addEventListener('click', () => opts.onPick(s.id));
    const lab = new CSS2DObject(el);
    lab.position.set(0, s.id === 'about' ? 7.4 : 6.2, 0);
    g.add(lab);
  }

  // ---------- About: the warehouse (server racks + star schema) ----------
  {
    const g = stationGroups.about;
    for (const x of [-1.3, 1.3]) {
      const rack = new THREE.Mesh(new RoundedBoxGeometry(2.1, 4.4, 2.1, 4, 0.18), INK);
      rack.position.set(x, 2.6, -0.6);
      g.add(rack);
      for (let i = 0; i < 7; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, 0.05), mat('#3d434c'));
        slot.position.set(x, 0.95 + i * 0.55, 0.47);
        g.add(slot);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.04), mat(i % 3 === 0 ? C.aqua : C.blue, { emissive: i % 3 === 0 ? C.aqua : C.blue, emissiveIntensity: 1.6 }));
        led.position.set(x + 0.62, 0.95 + i * 0.55, 0.51);
        g.add(led);
        const phase = Math.random() * 6;
        updaters.push((t) => ((led.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + 1.2 * (Math.sin(t * 3 + phase) > 0 ? 1 : 0.2)));
      }
    }
    // star schema in front
    const fact = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.9, 0.9, 3, 0.12), mat(C.blue));
    fact.position.set(0, 1.0, 2.4);
    g.add(fact);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const d = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.5, 0.5, 3, 0.08), mat([C.orange, C.aqua, C.yellow, C.blue][i]));
      d.position.set(Math.cos(a) * 1.5, 0.75, 2.4 + Math.sin(a) * 1.1);
      g.add(d);
      const link = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, d.position.distanceTo(fact.position), 6), GREY);
      link.position.copy(d.position).add(fact.position).multiplyScalar(0.5);
      link.lookAt(fact.position);
      link.rotateX(Math.PI / 2);
      g.add(link);
    }
    updaters.push((t) => (fact.rotation.y = t * 0.5));
    shadowAll(g);
  }

  // ---------- Engineering: sources → transform ----------
  {
    let gear: THREE.Group;
    const g = stationGroups.engineering;
    const dbPos = [new THREE.Vector3(-2.4, 0, -1.8), new THREE.Vector3(-2.6, 0, 1.4), new THREE.Vector3(-0.6, 0, -2.8)];
    const dbCols = [C.blue, C.orange, C.yellow];
    dbPos.forEach((p, i) => {
      for (let k = 0; k < 3; k++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.42, 40), k === 2 ? mat(dbCols[i]) : WHITE);
        disc.position.set(p.x, 0.65 + k * 0.48, p.z);
        g.add(disc);
      }
    });
    // transform tower with gear
    const tower = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.2, 1.6, 4, 0.2), WHITE);
    tower.position.set(1.4, 1.5, 0.4);
    g.add(tower);
    gear = new THREE.Group();
    gear.position.set(1.4, 3.6, 0.4);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.2, 12, 40), mat(C.orange));
    gear.add(ring);
    for (let k = 0; k < 8; k++) {
      const tooth = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.38, 0.36, 2, 0.06), mat(C.orange));
      const a = (k / 8) * Math.PI * 2;
      tooth.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0);
      tooth.rotation.z = a;
      gear.add(tooth);
    }
    g.add(gear);
    updaters.push((t) => {
      gear.rotation.z = t * 0.9;
      gear.rotation.y = 0.5;
    });
    // short feeder pipes
    dbPos.forEach((p) => {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(p.x, 0.9, p.z), new THREE.Vector3((p.x + 1.4) / 2, 0.9, (p.z + 0.4) / 2), new THREE.Vector3(1.4, 0.9, 0.4)]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.12, 8, false), GREY);
      g.add(tube);
      addFlow(curve.points.map((v) => v.clone().add(g.position)), 3, 0.9);
    });
    shadowAll(g);
  }

  // ---------- Analytics: the dashboard wall (sample data) ----------
  {
    const g = stationGroups.analytics;
    const board = new THREE.Mesh(new RoundedBoxGeometry(5.6, 2.9, 0.22, 4, 0.1), WHITE);
    board.position.set(-0.6, 2.2, -2.1);
    g.add(board);
    // line chart on the board
    const lo = 85, hi = 92.5;
    const px = (i: number) => -3.0 + (i / (sample.quality.length - 1)) * 4.8;
    const py = (v: number) => 1.05 + ((v - lo) / (hi - lo)) * 2.2;
    const tgt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.9, 8), mat(C.aqua));
    tgt.rotation.z = Math.PI / 2;
    tgt.position.set(-0.6, py(sample.target), -1.92);
    tgt.userData.tip = `Target: ${sample.target}% (sample)`;
    g.add(tgt);
    tips.push(tgt);
    const pts = sample.quality.map((v, i) => new THREE.Vector3(px(i), py(v), -1.86));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.08, 8, false), mat(C.orange));
    tube.geometry.setDrawRange(0, 0);
    g.add(tube);
    build.push((k) => tube.geometry.setDrawRange(0, Math.floor(THREE.MathUtils.clamp(k * 1.4 - 0.3, 0, 1) * 160) * 8 * 6));
    pts.forEach((p, i) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), mat(C.orange));
      d.position.copy(p);
      d.userData.tip = `Week ${i + 1}: data quality ${sample.quality[i]}% (sample)`;
      g.add(d);
      tips.push(d);
      build.push((k) => d.scale.setScalar(THREE.MathUtils.clamp(k * 1.4 - 0.3, 0, 1) * (sample.quality.length - 1) >= i ? 1 : 0.001));
    });
    // bars
    const maxR = Math.max(...sample.rows);
    sample.rows.forEach((v, i) => {
      const h = (v / maxR) * 1.9;
      const geo = new RoundedBoxGeometry(0.26, h, 0.26, 2, 0.05);
      geo.translate(0, h / 2, 0);
      const b = new THREE.Mesh(geo, mat(C.blue));
      b.position.set(-3.1 + i * 0.36, 0.4, 0.9);
      b.userData.tip = `Week ${i + 1}: ${v.toLocaleString()}K rows loaded (sample)`;
      g.add(b);
      tips.push(b);
      build.push((k) => (b.scale.y = Math.max(0.001, 1 - Math.pow(1 - THREE.MathUtils.clamp(k * 1.8 - i * 0.05, 0, 1), 3))));
    });
    // donut
    const donut = new THREE.Group();
    donut.position.set(2.3, 0.4, 0.9);
    g.add(donut);
    const total = sample.sources.reduce((s, c) => s + c.value, 0);
    let a0 = Math.PI / 2;
    sample.sources.forEach((c, i) => {
      const span = (c.value / total) * Math.PI * 2;
      const s = new THREE.Shape();
      s.absarc(0, 0, 1.25, a0 - 0.03, a0 - span + 0.03, true);
      s.absarc(0, 0, 0.7, a0 - span + 0.03, a0 - 0.03, false);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.35 + i * 0.15, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 40 });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, mat(c.color));
      m.userData.tip = `${c.label}: ${c.value}% of rows (sample)`;
      donut.add(m);
      tips.push(m);
      build.push((k) => (m.scale.y = Math.max(0.001, THREE.MathUtils.clamp(k * 1.6 - 0.3 - i * 0.1, 0, 1))));
      a0 -= span;
    });
    updaters.push((t) => (donut.rotation.y = Math.sin(t * 0.4) * 0.2));
    shadowAll(g);
  }

  // ---------- Projects: the app district (one building per repo) ----------
  {
    const g = stationGroups.projects;
    // lay the buildings out in a grid that fits the platform, however many repos there are
    const n = repos.length;
    const cols = Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);
    const size = cols <= 2 ? 2.0 : cols === 3 ? 1.45 : 1.1; // building footprint
    const gap = size * 1.7;
    const heightCycle = [3.0, 4.2, 2.2, 3.4, 2.6, 3.8];
    repos.forEach((r, i) => {
      const h = heightCycle[i % heightCycle.length] * (size / 2);
      const col = langColor(r.lang);
      const cx = (i % cols) - (cols - 1) / 2;
      const cz = Math.floor(i / cols) - (rows - 1) / 2;
      const bld = new THREE.Group();
      bld.position.set(cx * gap, 0, cz * gap);
      bld.scale.set(size / 2, 1, size / 2);
      const body = new THREE.Mesh(new RoundedBoxGeometry(2.0, h, 2.0, 4, 0.18), WHITE);
      body.position.y = 0.4 + h / 2;
      body.userData = { url: `${GH}/${r.name}`, tip: `${r.name.replace(/-/g, ' ')} · open on GitHub` };
      bld.add(body);
      pickables.push(body);
      const roof = new THREE.Mesh(new RoundedBoxGeometry(2.04, 0.3, 2.04, 3, 0.1), mat(col));
      roof.position.y = 0.4 + h;
      bld.add(roof);
      for (let row = 0; row < Math.floor(h / 0.7); row++) {
        for (const side of [-1, 1]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.04), mat(col, { emissive: col, emissiveIntensity: 0.15 }));
          win.position.set(side * 0.45, 0.95 + row * 0.7, 1.01);
          bld.add(win);
        }
      }
      g.add(bld);
      const phase = i * 1.3;
      updaters.push((t) => (roof.position.y = 0.4 + h + Math.max(0, Math.sin(t * 1.4 + phase)) * 0.12));
    });
    shadowAll(g);
  }

  // ---------- Journey: the timeline road ----------
  {
    const g = stationGroups.journey;
    const road = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.12, 1.3, 3, 0.05), GREY);
    road.position.set(0, 0.46, 0.6);
    road.rotation.y = -0.35;
    g.add(road);
    [0, 1, 2, 3].forEach((i) => {
      const x = -2.7 + i * 1.8;
      const h = 0.9 + i * 0.8;
      const p = new THREE.Vector3(x, 0, 0.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.35);
      const pillar = new THREE.Mesh(new RoundedBoxGeometry(0.7, h, 0.7, 3, 0.1), mat(i === 3 ? C.orange : C.blue));
      pillar.position.set(p.x, 0.5 + h / 2, p.z - 1.3);
      g.add(pillar);
      build.push((k) => (pillar.scale.y = Math.max(0.001, THREE.MathUtils.clamp(k * 1.6 - i * 0.15, 0, 1))));
      const flag = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), WHITE);
      flag.position.set(p.x, 0.75, p.z);
      g.add(flag);
    });
    shadowAll(g);
  }

  // ---------- Contact: the gateway ----------
  const pulses: THREE.Mesh[] = [];
  {
    const g = stationGroups.contact;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.32, 16, 48, Math.PI), WHITE);
    arch.position.set(0, 0.4, -0.6);
    g.add(arch);
    for (const x of [-2, 2]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.2, 24), WHITE);
      leg.position.set(x, 0.5, -0.6);
      g.add(leg);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 12), INK);
    mast.position.set(2.6, 2.0, 1.4);
    g.add(mast);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(C.orange, { emissive: C.orange, emissiveIntensity: 0.8 }));
    tip.position.set(2.6, 3.7, 1.4);
    g.add(tip);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, opacity: 0.6 }));
      p.position.copy(tip.position);
      p.rotation.x = Math.PI / 2;
      g.add(p);
      pulses.push(p);
    }
    updaters.push((t) =>
      pulses.forEach((p, i) => {
        const k = (t * 0.5 + i / 3) % 1;
        p.scale.setScalar(0.2 + k * 2.2);
        (p.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - k);
      }),
    );
    shadowAll(g);
  }

  // ---------- main pipes between stations, with data flowing ----------
  const P = (id: StopId, y = 0.75) => STATIONS[id].pos.clone().setY(y);
  const routes: THREE.Vector3[][] = [
    [P('engineering'), new THREE.Vector3(-7, 0.75, 2.6), P('about')],
    [P('about'), new THREE.Vector3(-3, 0.75, -6), P('analytics')],
    [P('about'), new THREE.Vector3(4, 0.75, -6), P('projects')],
    [P('about'), new THREE.Vector3(7, 0.75, 2.2), P('journey')],
    [P('about'), new THREE.Vector3(2.4, 0.75, 7), P('contact')],
  ];
  const pipeMat = mat('#d7dee8', { roughness: 0.5 });
  for (const r of routes) {
    const curve = new THREE.CatmullRomCurve3(r);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.22, 12, false), pipeMat);
    tube.receiveShadow = true;
    scene.add(tube);
    addFlow(r, 7, 1);
  }

  // packets: one instanced mesh for every flow
  const totalPackets = () => flows.reduce((s, f) => s + f.n, 0);
  const packetMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.3 }), Math.max(1, totalPackets()));
  {
    let idx = 0;
    const cols = [C.blue, C.orange, C.aqua, C.yellow].map((c) => new THREE.Color(c));
    for (const f of flows) for (let i = 0; i < f.n; i++) packetMesh.setColorAt(idx, cols[idx++ % 4]);
  }
  packetMesh.castShadow = true;
  scene.add(packetMesh);
  const mtx = new THREE.Matrix4();
  const pv = new THREE.Vector3();
  updaters.push((t) => {
    let idx = 0;
    for (const f of flows) {
      const len = f.curve.getLength();
      for (let i = 0; i < f.n; i++) {
        const u = ((t * f.speed * 2.2) / len + i / f.n) % 1;
        f.curve.getPointAt(u, pv);
        pv.y += 0.2;
        mtx.makeTranslation(pv.x, pv.y, pv.z);
        packetMesh.setMatrixAt(idx++, mtx);
      }
    }
    packetMesh.instanceMatrix.needsUpdate = true;
  });

  // ---------- Byte, the guide bot ----------
  const bot = new THREE.Group();
  {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 24), WHITE);
    const visor = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.5, 6, 16), INK);
    visor.rotation.z = Math.PI / 2;
    visor.position.set(0, 0.08, 0.5);
    visor.scale.set(1, 1, 0.55);
    const eyeM = mat(C.blue, { emissive: C.blue, emissiveIntensity: 1.4 });
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), eyeM);
    const e2 = e1.clone();
    e1.position.set(-0.17, 0.1, 0.62);
    e2.position.set(0.17, 0.1, 0.62);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), INK);
    ant.position.y = 0.8;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mat(C.orange, { emissive: C.orange, emissiveIntensity: 1 }));
    bulb.position.y = 1.02;
    bot.add(body, visor, e1, e2, ant, bulb);
    shadowAll(bot);
    scene.add(bot);
    updaters.push((t) => {
      const blink = Math.sin(t * 2.3) > 0.97 ? 0.15 : 1;
      e1.scale.y = e2.scale.y = blink;
    });
  }
  const bubbleEl = document.createElement('div');
  bubbleEl.className = 'bubble';
  bubbleEl.innerHTML = '<small>Byte</small><span></span>';
  const bubble = new CSS2DObject(bubbleEl);
  bubble.position.set(0, 1.6, 0);
  bot.add(bubble);
  const botTarget = new THREE.Vector3(3.6, 1.6, 4.2);
  bot.position.copy(botTarget);

  // ---------- camera rig ----------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 9;
  controls.maxDistance = 75;
  controls.maxPolarAngle = 1.35;
  controls.target.set(0, 0, 0);

  const HOME = { target: new THREE.Vector3(0, 0, 0), pos: new THREE.Vector3(32, 26, 38) };
  const OVER = { target: new THREE.Vector3(0, 0, 0.5), pos: new THREE.Vector3(0, 50, 36) };
  let fly: { fromP: THREE.Vector3; fromT: THREE.Vector3; toP: THREE.Vector3; toT: THREE.Vector3; t0: number; dur: number } | null = null;
  let shift = small ? 0 : -0.2; // horizontal frame shift: negative pushes the world right
  let wantShift = shift;

  camera.position.copy(HOME.pos);
  controls.target.copy(HOME.target);

  function go(view: View, panelOpen: boolean) {
    let toT: THREE.Vector3, toP: THREE.Vector3;
    if (view === 'home') ({ target: toT, pos: toP } = HOME);
    else if (view === 'overview') ({ target: toT, pos: toP } = OVER);
    else {
      const st = STATIONS[view];
      toT = st.pos.clone().setY(1.6);
      toP = toT.clone().add(st.view.clone().multiplyScalar(small ? 1.5 : 1.3));
    }
    wantShift = small ? 0 : view === 'home' ? -0.2 : panelOpen ? 0.2 : 0;
    // on phones the intro text covers the top: look higher so the world sits lower on screen
    if (small && view === 'home') toT = toT.clone().add(new THREE.Vector3(0, 9, 0));
    // on phones the panel covers the bottom half: aim the station into the top half
    if (small && panelOpen && view !== 'home' && view !== 'overview') toT = toT.clone().add(new THREE.Vector3(0, -2.4, 0));
    fly = { fromP: camera.position.clone(), fromT: controls.target.clone(), toP: toP.clone(), toT: toT.clone(), t0: performance.now(), dur: opts.reduced ? 1 : 1500 };
    // the bot flies to the station's front edge
    if (view !== 'home' && view !== 'overview') {
      const st = STATIONS[view];
      const toward = st.view.clone().setY(0).normalize().multiplyScalar(3.2);
      botTarget.copy(st.pos).add(toward).setY(1.8).add(new THREE.Vector3(toward.z, 0, -toward.x).multiplyScalar(0.55));
    } else botTarget.set(3.6, 1.6, 4.2);
  }

  function say(text: string | null) {
    if (!text) return bubbleEl.classList.remove('on');
    (bubbleEl.querySelector('span') as HTMLElement).textContent = text;
    bubbleEl.classList.add('on');
  }

  // ---------- picking + hover ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt = { x: 0, y: 0 };
  const hitAt = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects([...tips, ...pickables], false)[0]?.object;
  };
  canvas.addEventListener('pointermove', (e) => {
    const o = hitAt(e);
    canvas.style.cursor = o && (o.userData.stop || o.userData.url) ? 'pointer' : '';
    opts.tip(o ? (o.userData.tip as string) : null, e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerleave', () => opts.tip(null));
  canvas.addEventListener('pointerdown', (e) => (downAt = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return; // that was a drag
    const o = hitAt(e);
    if (o?.userData.url) window.open(o.userData.url as string, '_blank', 'noopener');
    else if (o?.userData.stop) opts.onPick(o.userData.stop as StopId);
  });

  // ---------- size + loop ----------
  let w = 1, h = 1;
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w < h ? 52 : 38;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  let paused = opts.reduced;
  let t = 0;
  const loadStart = performance.now();
  const clock = new THREE.Clock();
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!paused) t += dt;
    const k = opts.reduced ? 1 : Math.min((performance.now() - loadStart) / 2600, 1);
    build.forEach((b) => b(k));
    updaters.forEach((u) => u(t, dt));
    bot.position.lerp(botTarget, opts.reduced ? 1 : 1 - Math.pow(0.08, dt));
    bot.position.y = botTarget.y + (paused ? 0 : Math.sin(t * 2) * 0.15);
    bot.lookAt(camera.position.x, bot.position.y, camera.position.z);

    if (fly) {
      const u = Math.min((performance.now() - fly.t0) / fly.dur, 1);
      const e = ease(u);
      camera.position.lerpVectors(fly.fromP, fly.toP, e);
      controls.target.lerpVectors(fly.fromT, fly.toT, e);
      if (u >= 1) fly = null;
    }
    shift += (wantShift - shift) * (opts.reduced ? 1 : 1 - Math.pow(0.02, dt));
    camera.setViewOffset(w, h, shift * w, 0, w, h);
    controls.enabled = !fly;
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  return {
    go,
    say,
    setPaused(v: boolean) {
      paused = v || opts.reduced;
    },
    snapshot: () => renderer.domElement.toDataURL('image/png'),
  };
}
