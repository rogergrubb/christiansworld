// Octoclank: an eight-legged machine that walks up out of the sea.
// The robot itself lives in bots.js like every other robot; this file is only what it looks like.
//
// 2026-12-02 rebuild (Roger: "have it look good"). It used to be faceted balls and plain tubes with flat
// shading. Now: a smooth riveted diving-bell head in painted, reflective metal; a lobster-tail of armour
// plates behind it with a spinning turbine; porthole eyes with glass, a slit pupil and a glow that shows
// its mood; a furnace grille that burns brighter as it overheats; steaming stacks; armoured legs with
// brass collars and three-clawed feet that splash in the shallows and kick up sand. It is 40% bigger.
// Every design here is original.
//
// The body is built once and merged into one mesh per material. Each leg is a bending cable drawn with
// instanced pieces in world space: it plants its foot and steps when the body has walked on.
import * as THREE from './three.js';
import { WATER_Y } from './world.js';
import { glowTexture } from './fx.js';
import { KIT } from './relics.js';

const LEGS = 8, SEG = 8, KN = [1, 3, 5, 7];   // KN: the joints that wear a brass collar (every one was too busy)
const S = 1.4;   // the whole machine is drawn this much bigger than the first version (bots.js widened its reach to match)
const TEAL = 0x1f6e7c, TEAL2 = 0x17535f, TEAL3 = 0x2a8796;
const UP = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
const MOOD = { calm: 0xffb300, angry: 0xff2a2a, dizzy: 0x8fd8ff, hurt: 0xff5a1f, off: 0x402a00 };

// ------------------------------------------------------------------ painted textures
function canvasTex(w, h, draw, data) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
let texCache = null;
function textures() {
  if (texCache) return texCache;
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // riveted plates: dark seams, raised rivets, a few dents (a bump map: light is up, dark is down)
  const plates = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const v = 130 + r() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v},0.12)`; g.fillRect(r() * w, r() * h, 2 + r() * 30, 2 + r() * 30); }
    g.strokeStyle = '#3a3a3a'; g.lineWidth = 5;
    for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let row = 0; row < 4; row++) for (let x = (row % 2) * 64; x <= w; x += 128) { g.beginPath(); g.moveTo(x, row * 128); g.lineTo(x, row * 128 + 128); g.stroke(); }
    for (let y = 0; y < h; y += 128) for (let x = 8; x < w; x += 21) for (const yy of [y + 10, y + 118]) {
      const gr = g.createRadialGradient(x - 1, yy - 1, 0, x, yy, 5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#6a6a6a'); g.fillStyle = gr; g.beginPath(); g.arc(x, yy, 4.5, 0, TAU); g.fill();
    }
  }, true);
  // yellow-and-black warning stripes for the collar
  const hazard = canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = '#ffcf1f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2430';
    for (let x = -h; x < w + h; x += 48) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 24, h); g.lineTo(x + 24 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
  });
  return (texCache = { plates, hazard });
}

// ------------------------------------------------------------------ a parts kit: many shapes, one mesh per material
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
class Kit {
  constructor() { this.parts = {}; }
  add(mat, geo, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, color = 0xffffff) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    (this.parts[mat] || (this.parts[mat] = [])).push({ geo, m: _m.clone(), color });
    return this;
  }
  build(mats) {
    const out = {};
    for (const key in this.parts) {
      const pos = [], nor = [], uv = [], col = [], idx = []; let base = 0;
      for (const { geo, m, color } of this.parts[key]) {
        _n.getNormalMatrix(m); _c.set(color);
        const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index;
        for (let k = 0; k < P.count; k++) {
          _v.fromBufferAttribute(P, k).applyMatrix4(m); pos.push(_v.x, _v.y, _v.z);
          _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); nor.push(_v.x, _v.y, _v.z);
          if (U) uv.push(U.getX(k), U.getY(k)); else uv.push(0, 0);
          col.push(_c.r, _c.g, _c.b);
        }
        if (I) for (let k = 0; k < I.count; k++) idx.push(base + I.getX(k)); else for (let k = 0; k < P.count; k++) idx.push(base + k);
        base += P.count;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mats[key]); mesh.castShadow = true; mesh.receiveShadow = true; out[key] = mesh;
    }
    return out;
  }
}

const G = {
  ball: new THREE.SphereGeometry(1, 40, 28), small: new THREE.SphereGeometry(1, 12, 8), half: new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cyl8: new THREE.CylinderGeometry(1, 1, 1, 10), open: new THREE.CylinderGeometry(1, 1, 1, 48, 1, true),
  cone: new THREE.ConeGeometry(1, 1, 20), box: new THREE.BoxGeometry(1, 1, 1),
  ring: new THREE.TorusGeometry(1, 0.12, 10, 48), thick: new THREE.TorusGeometry(1, 0.22, 12, 40), arch: new THREE.TorusGeometry(1, 0.07, 8, 40, Math.PI),
  seg: new THREE.CylinderGeometry(0.82, 1, 1, 14), collar: new THREE.TorusGeometry(1, 0.22, 8, 18), claw: new THREE.ConeGeometry(1, 1, 6),
};

export class OctoRig {
  constructor(scene, world) {
    this.world = world; this.on = false; this.by = 0; this.onStep = null; this.fx = null; this.sky = null;   // onStep(leg): a foot has just come down.  fx: game.fx, for steam and splashes
    this.steamT = 0; this.sparkT = 0; this.spin = 0; this.flashK = 0;
    const T = textures(), env = KIT.T.env();
    const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
    const plates = T.plates.clone(); plates.repeat.set(3, 2); plates.needsUpdate = true;
    this.mat = {
      shell: std({ vertexColors: true, metalness: 0.55, roughness: 0.34, envMapIntensity: 1.15, bumpMap: plates, bumpScale: 2.2 }),
      brass: std({ color: 0xd2a447, metalness: 1, roughness: 0.27, envMapIntensity: 1.35 }),
      iron: std({ color: 0x77828f, metalness: 0.9, roughness: 0.42, envMapIntensity: 1.0 }),
      dark: std({ color: 0x1b222b, metalness: 0.35, roughness: 0.62, envMapIntensity: 0.6 }),
      rust: std({ color: 0xc8662a, metalness: 0.45, roughness: 0.5, envMapIntensity: 0.8 }),
      hazard: std({ map: T.hazard, metalness: 0.2, roughness: 0.55, envMapIntensity: 0.6 }),
    };
    const g = this.group = new THREE.Group(); g.visible = false; g.scale.setScalar(S); scene.add(g);
    const k = new Kit();

    // ---- the head: a riveted diving bell (origin: middle of the head, facing +z). surf(x, y): a point on its skin and the way it faces
    const HC = [0, 0.25, 0.1], HR = [1.8, 1.55, 1.85];
    const surf = (x, y) => { const rx = x / HR[0], ry = (y - HC[1]) / HR[1], rz = Math.sqrt(Math.max(0, 1 - rx * rx - ry * ry)); const z = HC[2] + rz * HR[2]; const n = new THREE.Vector3(x / (HR[0] * HR[0]), (y - HC[1]) / (HR[1] * HR[1]), (z - HC[2]) / (HR[2] * HR[2])).normalize(); return { z, n }; };
    k.add('shell', G.ball, HC[0], HC[1], HC[2], HR[0], HR[1], HR[2], 0, 0, 0, TEAL);
    k.add('brass', G.ring, 0, -0.25, 0.1, 1.76, 1.82, 1.6, Math.PI / 2);                     // band round the middle
    k.add('brass', G.arch, 0, 0.25, 0.1, 1.9, 1.6, 1.0, 0, Math.PI / 2, 0);                    // band over the top, front to back
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; k.add('brass', G.small, Math.sin(a) * 1.82, -0.25, 0.1 + Math.cos(a) * 1.88, 0.07); }
    for (let i = 1; i < 12; i++) { const a = (i / 12) * Math.PI; k.add('brass', G.small, 0, 0.25 + Math.sin(a) * 1.62, 0.1 + Math.cos(a) * 1.92, 0.065); }
    for (const s of [-1, 1]) {
      k.add('iron', G.cyl, s * 1.25, 1.65, -0.9, 0.2, 1.4, 0.2);                                   // exhaust stacks
      k.add('brass', G.cyl, s * 1.25, 2.37, -0.9, 0.27, 0.14, 0.27);
      k.add('dark', G.cyl, s * 1.25, 2.45, -0.9, 0.2, 0.04, 0.2);
      k.add('brass', G.cyl8, s * 1.58, 0.2, -1.5, 0.15, 1.7, 0.15, Math.PI / 2);                   // side pipes
      for (const zz of [-0.9, -2.1]) k.add('brass', G.ring, s * 1.58, 0.2, zz, 0.2, 0.2, 0.6);
      k.add('rust', G.ball, s * 1.78, 0.05, -0.15, 0.36);                                          // pressure tanks
      k.add('brass', G.ring, s * 1.78, 0.05, -0.15, 0.37, 0.37, 0.9, 0, Math.PI / 2);
      k.add('dark', G.cyl8, s * 1.95, 0.42, -0.15, 0.06, 0.25, 0.06);
    }
    // a furnace grille for a mouth: dark box, glowing plate, brass bars in front
    const mz = surf(0, -0.38).z;
    k.add('dark', G.box, 0, -0.38, mz - 0.17, 1.15, 0.46, 0.3);
    for (let i = -3; i <= 3; i++) k.add('brass', G.cyl8, i * 0.15, -0.38, mz + 0.04, 0.035, 0.42, 0.035);
    k.add('brass', G.box, 0, -0.13, mz + 0.02, 1.25, 0.06, 0.1); k.add('brass', G.box, 0, -0.63, mz + 0.02, 1.25, 0.06, 0.1);
    // the aerial and a pressure gauge, set on the skin
    k.add('iron', G.cyl8, 0, 2.05, 0.45, 0.045, 0.6, 0.045); k.add('brass', G.cyl, 0, 1.8, 0.45, 0.14, 0.08, 0.14);
    const gs = surf(0.7, 1.3), gtilt = Math.atan2(gs.n.z, gs.n.y), gyaw = Math.atan2(gs.n.x, gs.n.z) * 0.5;
    k.add('brass', G.cyl, 0.7 + gs.n.x * 0.03, 1.3 + gs.n.y * 0.03, gs.z + gs.n.z * 0.03, 0.26, 0.09, 0.26, gtilt, gyaw);
    k.add('dark', G.cyl, 0.7 + gs.n.x * 0.08, 1.3 + gs.n.y * 0.08, gs.z + gs.n.z * 0.08, 0.2, 0.02, 0.2, gtilt, gyaw);
    // ---- the mantle: a lobster tail of armour plates, each with a brass rim, a crest of fins and a turbine at the tip
    const tail = [[0.85, -1.15, 1.62, TEAL2], [1.05, -2.0, 1.4, TEAL], [1.2, -2.75, 1.15, TEAL2], [1.32, -3.4, 0.9, TEAL], [1.4, -3.95, 0.66, TEAL2]];
    tail.forEach(([y, z, r, c], i) => {
      const tilt = -0.18 - i * 0.05;
      k.add('shell', G.ball, 0, y, z, r * 0.98, r * 0.92, r * 0.72, tilt, 0, 0, c);
      k.add('brass', G.ring, 0, y - Math.sin(tilt) * r * 0.3, z + Math.cos(tilt) * r * 0.3, r * 0.92, r * 0.87, 0.7, tilt);
      k.add('rust', G.box, 0, y + r * 0.88, z, 0.16, 0.5 * r, 0.6 * r, -0.3);                      // fin
    });
    k.add('iron', G.cyl, 0, 1.45, -4.55, 0.32, 0.5, 0.32, Math.PI / 2);                            // turbine housing
    k.add('brass', G.thick, 0, 1.45, -4.78, 0.62, 0.62, 0.7);
    // ---- underneath: a collar with warning stripes where the eight legs hang, sockets, and a drill
    k.add('dark', G.cyl, 0, -0.85, 0, 1.88, 0.42, 1.88);
    k.add('hazard', G.open, 0, -0.62, 0, 1.92, 0.16, 1.92);
    k.add('dark', G.cyl, 0, -1.2, 0, 1.38, 0.45, 1.38);
    for (let i = 0; i < LEGS; i++) { const a = ((i + 0.5) / LEGS) * TAU; k.add('brass', G.thick, Math.sin(a) * 1.7, -0.95, Math.cos(a) * 1.7, 0.36, 0.36, 0.5, Math.PI / 2, a); k.add('iron', G.ball, Math.sin(a) * 1.7, -0.95, Math.cos(a) * 1.7, 0.34); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; k.add('brass', G.small, Math.sin(a) * 1.9, -0.85, Math.cos(a) * 1.9, 0.075); }
    const parts = k.build(this.mat);
    for (const key in parts) g.add(parts[key]);
    this.shellMeshes = [this.mat.shell, this.mat.brass, this.mat.iron, this.mat.rust];

    // ---- the eyes: each a porthole set into the skin, turned a little outward. A lamp, a slit pupil, a glass dome,
    // a brow above, and a glow you can see from far off. Their colour is its mood.
    this.eyeMat = new THREE.MeshBasicMaterial({ color: MOOD.calm });
    this.glass = new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.28, envMap: env, envMapIntensity: 2.4, clearcoat: 1, depthWrite: false });
    const glowMat = this.glowMat = new THREE.SpriteMaterial({ map: glowTexture(), color: MOOD.calm, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85 });
    this.glows = []; this.pupils = []; this.brows = [];
    for (const s of [-1, 1]) {
      const es = surf(s * 0.8, 0.4), eye = new THREE.Group();
      eye.position.set(s * 0.8, 0.4, es.z - 0.06); eye.rotation.y = s * 0.3; g.add(eye);
      const ek = new Kit();
      ek.add('dark', G.ball, 0, 0, -0.1, 0.56, 0.56, 0.3);                                          // socket
      ek.add('brass', G.thick, 0, 0, 0.04, 0.58, 0.58, 0.9);                                        // porthole rim
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ek.add('iron', G.small, Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.17, 0.055); }
      const ep = ek.build(this.mat); for (const key in ep) eye.add(ep[key]);
      const lamp = new THREE.Mesh(G.ball, this.eyeMat); lamp.position.z = 0.02; lamp.scale.set(0.44, 0.44, 0.2); eye.add(lamp);
      const pupil = new THREE.Mesh(G.box, this.mat.dark); pupil.position.z = 0.2; pupil.scale.set(0.11, 0.5, 0.04); eye.add(pupil); this.pupils.push(pupil);
      const dome = new THREE.Mesh(G.half, this.glass); dome.position.z = 0.06; dome.rotation.x = Math.PI / 2; dome.scale.set(0.52, 0.24, 0.52); dome.renderOrder = 6; eye.add(dome);
      const glow = new THREE.Sprite(glowMat); glow.position.z = 0.35; glow.scale.setScalar(1.7); glow.renderOrder = 7; eye.add(glow); this.glows.push(glow);
      const brow = new THREE.Mesh(G.box, this.mat.iron); brow.position.set(0, 0.64, 0.12); brow.scale.set(0.86, 0.13, 0.26); brow.castShadow = true; eye.add(brow); this.brows.push({ b: brow, s });
    }
    // ---- moving parts: the turbine at the tail, the drill underneath, the gauge's needle
    this.turbine = new THREE.Group(); this.turbine.position.set(0, 1.45, -4.84); g.add(this.turbine);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(G.box, this.mat.brass), a = (i / 6) * TAU; b.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0); b.rotation.set(0.5, 0, a); b.scale.set(0.5, 0.15, 0.04); this.turbine.add(b); }
    const hub = new THREE.Mesh(G.cone, this.mat.iron); hub.rotation.x = -Math.PI / 2; hub.position.z = -0.12; hub.scale.set(0.16, 0.3, 0.16); this.turbine.add(hub);
    this.drill = new THREE.Mesh(G.cone, this.mat.iron); this.drill.position.set(0, -1.75, 0); this.drill.rotation.x = Math.PI; this.drill.scale.set(0.62, 0.7, 0.62); g.add(this.drill);
    const groove = new THREE.Mesh(G.ring, this.mat.brass); groove.scale.set(0.42, 0.42, 1.5); groove.rotation.x = Math.PI / 2; groove.position.y = 0.05; this.drill.add(groove);
    const face = new THREE.Group(); face.position.set(0.7 + gs.n.x * 0.1, 1.3 + gs.n.y * 0.1, gs.z + gs.n.z * 0.1); face.rotation.set(gtilt, gyaw, 0, 'YXZ'); g.add(face);
    this.needle = new THREE.Group(); face.add(this.needle);
    const hand = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0xe23b2e })); hand.scale.set(0.025, 0.02, 0.17); hand.position.z = 0.07; this.needle.add(hand);
    // the furnace behind the grille, and the red lamp on the aerial
    this.fire = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
    const furnace = new THREE.Mesh(G.box, this.fire); furnace.position.set(0, -0.38, mz + 0.0); furnace.scale.set(1.0, 0.36, 0.01); g.add(furnace);
    this.fireGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff6a1a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
    this.fireGlow.position.set(0, -0.38, mz + 0.35); this.fireGlow.scale.set(2.2, 1.2, 1); this.fireGlow.renderOrder = 7; g.add(this.fireGlow);
    this.beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff3b2e, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.beacon.position.set(0, 2.4, 0.45); this.beacon.renderOrder = 7; g.add(this.beacon);
    const bulb = new THREE.Mesh(G.small, new THREE.MeshBasicMaterial({ color: 0xff3b2e })); bulb.position.set(0, 2.38, 0.45); bulb.scale.setScalar(0.13); g.add(bulb); this.bulb = bulb;

    // ---- the legs: every piece of all eight is one instance (these are in world space, not inside the group)
    const legMat = new THREE.MeshStandardMaterial({ envMap: env, metalness: 0.6, roughness: 0.34, envMapIntensity: 1.1 });
    const brassI = new THREE.MeshStandardMaterial({ envMap: env, metalness: 1, roughness: 0.28, envMapIntensity: 1.3 });
    this.seg = new THREE.InstancedMesh(G.seg, legMat, LEGS * SEG);
    this.knuckle = new THREE.InstancedMesh(G.collar, brassI, LEGS * KN.length);
    this.pad = new THREE.InstancedMesh(G.cyl, brassI, LEGS);
    this.claws = new THREE.InstancedMesh(G.claw, this.mat.iron, LEGS * 3);
    const c = new THREE.Color();
    for (let i = 0; i < LEGS; i++) {
      for (let s = 0; s < SEG; s++) this.seg.setColorAt(i * SEG + s, c.set(s === SEG - 1 ? 0x6b7785 : s % 2 ? TEAL2 : TEAL3));
      KN.forEach((_, j) => this.knuckle.setColorAt(i * KN.length + j, c.set(j === KN.length - 1 ? 0x2a2f36 : 0xd2a447)));
      this.pad.setColorAt(i, c.set(0xffd21f));
    }
    this.legMeshes = [this.seg, this.knuckle, this.pad, this.claws];
    for (const m of this.legMeshes) { m.frustumCulled = false; m.castShadow = true; m.visible = false; scene.add(m); }
    this.allMats = [...Object.values(this.mat), legMat, brassI, this.glass]; for (const m of this.allMats) m.userData.env = m.envMapIntensity;
    this.feet = []; for (let i = 0; i < LEGS; i++) this.feet.push({ x: 0, y: 0, z: 0, sx: 0, sz: 0, tx: 0, tz: 0, t: 1 });
    this.P = []; for (let s = 0; s <= SEG; s++) this.P.push(new THREE.Vector3());
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.d = new THREE.Vector3(); this.w = new THREE.Vector3();
    this.col = new THREE.Color();
  }
  ground(x, z) { const w = this.world; return Math.max(w.groundAt(x, z) + w.curbAt(x, z), WATER_Y); }
  wet(x, z) { const w = this.world; return w.groundAt(x, z) + w.curbAt(x, z) < WATER_Y + 0.05; }
  hide() { if (!this.on) return; this.on = false; this.group.visible = false; for (const m of this.legMeshes) m.visible = false; }
  // a point on the body, in the world
  at(x, y, z) { return this.w.set(x, y, z).applyMatrix4(this.group.matrixWorld); }
  // b: the robot (bots.js).  time: the game clock.
  update(b, dt, time) {
    const g = this.group, down = b.phase === 'down', rise = b.phase === 'rise', stunned = b.stun > 0, fx = this.fx;
    const reach = (down ? 4.7 : 3.5) * S, speed = Math.hypot(b.vx, b.vz);
    if (!this.on) {
      this.on = true; g.visible = true; for (const m of this.legMeshes) m.visible = true; this.by = b.y + 3 * S;
      this.feet.forEach((f, i) => { const a = b.h + ((i + 0.5) / LEGS) * TAU; f.x = b.x + Math.sin(a) * reach; f.z = b.z + Math.cos(a) * reach; f.t = 1; });
    }
    // the body rides above the feet: low when it has overheated, reared up before a slam
    const want = b.y + (down ? 1.5 : 3.1) * S + (rise ? b.lift * 1.2 : 0) + Math.sin(time * 2.3) * 0.18 + Math.min(1, speed) * Math.abs(Math.sin(time * 7)) * 0.15;
    this.by += (want - this.by) * Math.min(1, dt * 7);
    g.position.set(b.x, this.by, b.z);
    g.rotation.set(down ? 0.28 : rise ? -0.3 : Math.min(0.12, speed * 0.03), b.h, stunned ? Math.sin(time * 26) * 0.08 : Math.sin(time * 1.7) * 0.03, 'YXZ');
    g.updateMatrixWorld(true);
    // a hit flashes it white-hot for a moment
    this.flashK = b.flash > 0 ? 1 : Math.max(0, this.flashK - dt * 6);
    for (const m of this.shellMeshes) m.emissive.setScalar(this.flashK * 0.55);
    // the reflections are of a bright day: dim them at night so the metal does not shine in the dark (the eyes still do)
    const day = 1 - (this.sky ? this.sky.night : 0) * 0.75;
    if (this.day !== day) { this.day = day; for (const m of this.allMats) m.envMapIntensity = m.userData.env * day; }
    // mood: the eyes, their glow, the brows and the furnace
    const hurt = b.hp / b.k.hp < 0.34, angry = b.whip > 0;
    const mood = down ? (Math.sin(time * 22) > 0 ? MOOD.off : MOOD.calm) : angry ? MOOD.angry : stunned ? MOOD.dizzy : hurt ? MOOD.hurt : MOOD.calm;
    this.eyeMat.color.setHex(mood); this.glowMat.color.setHex(mood);
    const glowSize = (angry ? 2.6 : down ? 1.2 : 1.7) * (1 + Math.sin(time * 5) * 0.06);
    for (const gl of this.glows) gl.scale.setScalar(glowSize);
    for (const p of this.pupils) p.scale.set(angry ? 0.07 : stunned ? 0.3 : 0.11, angry ? 0.52 : stunned ? 0.12 : 0.5, 0.04);
    const tilt = angry ? 0.42 : hurt ? 0.3 : stunned ? -0.2 : 0.18;
    for (const { b: br, s } of this.brows) { br.rotation.z = -s * tilt; br.position.y = 0.64 - (angry ? 0.06 : 0); }
    const heat = down ? 1 : hurt ? 0.6 : 0.25;
    this.fire.color.setRGB(1, 0.35 + (1 - heat) * 0.25 + Math.sin(time * 13) * 0.05, 0.1 * (1 - heat));
    this.fireGlow.material.opacity = 0.35 + heat * 0.55 + Math.sin(time * 9) * 0.08; this.fireGlow.scale.set(1.8 + heat * 1.6, 1.0 + heat * 0.8, 1);
    const blink = Math.sin(time * 4) > 0.6; this.beacon.material.opacity = blink ? 0.9 : 0.1; this.beacon.scale.setScalar(blink ? 0.9 : 0.4); this.bulb.material.color.setHex(blink ? 0xff3b2e : 0x5a1410);
    // spinning parts and the gauge (the needle reads how much fight is left in it)
    this.spin += dt * (2 + Math.min(1, speed) * 9 + (down ? 14 : 0)); this.turbine.rotation.z = this.spin; this.drill.rotation.y = this.spin * 0.7;
    this.needle.rotation.y = -1.2 + (b.hp / b.k.hp) * 2.4 + Math.sin(time * 30) * (down ? 0.15 : 0.02);
    // steam from the stacks; when it overheats, a lot more steam, and sparks
    if (fx && dt > 0) {
      this.steamT -= dt;
      if (this.steamT <= 0) {
        this.steamT = down ? 0.05 : 0.28;
        for (const s of [-1, 1]) { const p = this.at(s * 1.25, 2.52, -0.9); fx.emit(p.x, p.y, p.z, (Math.random() - 0.5) * 0.8, 2.2 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8, down ? 1.6 : 1.1, 0.5, down ? 3.2 : 2.2, 0.93, 0.95, 0.97, down ? 0.6 : 0.42, -0.6); }
      }
      if (down && (this.sparkT -= dt) <= 0) {
        this.sparkT = 0.09; const p = this.at((Math.random() - 0.5) * 2.4, 0.4, 0.8);
        fx.burst(p.x, p.y, p.z, 4, 5, 0.45, 0.12, 0.04, 1, 0.65, 0.2, 0.95, 14, 1);
      }
    }

    // feet: stay planted until the body has walked away from them, then step, never two neighbours at once
    const feet = this.feet, m = this.m, P = this.P;
    for (let i = 0; i < LEGS; i++) {
      const f = feet[i], a = b.h + ((i + 0.5) / LEGS) * TAU, ix = b.x + Math.sin(a) * reach + b.vx * 0.3, iz = b.z + Math.cos(a) * reach + b.vz * 0.3;
      let lift = 0;
      if (f.t >= 1) {
        const off = Math.hypot(f.x - ix, f.z - iz), busy = feet[(i + 1) % LEGS].t < 1 || feet[(i + LEGS - 1) % LEGS].t < 1;
        if (!stunned && (off > 3.4 * S || (off > 1.25 * S && !busy))) { f.sx = f.x; f.sz = f.z; f.tx = ix + b.vx * 0.35; f.tz = iz + b.vz * 0.35; f.t = 0; }
      } else {
        f.t = Math.min(1, f.t + dt / 0.24); const e = f.t * f.t * (3 - 2 * f.t);
        f.x = f.sx + (f.tx - f.sx) * e; f.z = f.sz + (f.tz - f.sz) * e; lift = Math.sin(f.t * Math.PI) * 1.2 * S;
        if (f.t >= 1) {
          if (this.onStep) this.onStep(i);
          if (fx) {   // a splash in the shallows, a puff of sand on the beach
            const gy = this.ground(f.x, f.z);
            if (this.wet(f.x, f.z)) { fx.burst(f.x, gy + 0.2, f.z, 14, 4.5, 0.7, 0.25, 0.9, 0.9, 0.97, 1, 0.75, 16, 1.3); fx.emit(f.x, gy + 0.08, f.z, 0, 0, 0, 0.9, 0.6, 3.2, 0.95, 1, 1, 0.55, 0, true); }
            else fx.burst(f.x, gy + 0.2, f.z, 8, 2.4, 0.8, 0.35, 1.3, 0.86, 0.78, 0.6, 0.5, 2, 0.5);
          }
        }
      }
      f.y = this.ground(f.x, f.z) + lift;
      let fx2 = f.x, fy = f.y, fz = f.z;
      // the cable whip: one front leg rears up and back before it lashes out
      if (b.whip > 0 && i === 0) { const kk = Math.min(1, (0.9 - b.whip) * 3); fx2 = b.x + Math.sin(b.h) * (2 - kk * 3) * S; fz = b.z + Math.cos(b.h) * (2 - kk * 3) * S; fy = this.by + (2 + kk * 2.5) * S + Math.sin(time * 30) * 0.15; }
      if (rise && i % 2 === 0) fy += b.lift * 1.6;
      // a bent cable from the collar socket to the foot
      const hx = b.x + Math.sin(a) * 1.7 * S, hy = this.by - 0.95 * S, hz = b.z + Math.cos(a) * 1.7 * S;
      const cx = (hx + fx2) / 2 + Math.sin(a) * 0.9 * S, cy = Math.max(hy, fy) + 2.1 * S + Math.sin(time * 3 + i * 1.9) * 0.22 + (down ? -1.4 * S : 0), cz = (hz + fz) / 2 + Math.cos(a) * 0.9 * S;
      for (let s = 0; s <= SEG; s++) { const t = s / SEG, u = 1 - t; P[s].set(u * u * hx + 2 * u * t * cx + t * t * fx2, u * u * hy + 2 * u * t * cy + t * t * fy, u * u * hz + 2 * u * t * cz + t * t * fz); }
      for (let s = 0; s < SEG; s++) {
        const r = (0.36 - s * 0.028) * S, len = this.d.subVectors(P[s + 1], P[s]).length();
        // each piece narrows towards the foot (the geometry is 0.82 at its top), so it reads as armour, not a pipe
        this.q.setFromUnitVectors(UP, this.d.divideScalar(len || 1));
        m.compose(this.v.addVectors(P[s], P[s + 1]).multiplyScalar(0.5), this.q, this.s.set(r, len * 1.04, r)); this.seg.setMatrixAt(i * SEG + s, m);
        const j = KN.indexOf(s + 1);
        if (j >= 0) {
          this.d.subVectors(P[Math.min(SEG, s + 2)], P[s]).normalize(); this.q.setFromUnitVectors(this.v.set(0, 0, 1), this.d);
          m.compose(P[s + 1], this.q, this.s.set(r * 0.98, r * 0.98, r * 1.3)); this.knuckle.setMatrixAt(i * KN.length + j, m);
        }
      }
      // the foot: a brass pad and three claws that splay outward
      this.q.identity(); m.compose(this.v.set(fx2, fy + 0.05, fz), this.q, this.s.set(0.36 * S, 0.12 * S, 0.36 * S)); this.pad.setMatrixAt(i, m);
      for (let c = 0; c < 3; c++) {
        const ca = a + (c - 1) * 0.9, ox = Math.sin(ca) * 0.34 * S, oz = Math.cos(ca) * 0.34 * S;
        this.d.set(Math.sin(ca), -0.55, Math.cos(ca)).normalize(); this.q.setFromUnitVectors(UP, this.d);
        m.compose(this.v.set(fx2 + ox, fy + 0.02, fz + oz), this.q, this.s.set(0.1 * S, 0.42 * S, 0.1 * S)); this.claws.setMatrixAt(i * 3 + c, m);
      }
    }
    for (const mm of this.legMeshes) mm.instanceMatrix.needsUpdate = true;
  }
}
