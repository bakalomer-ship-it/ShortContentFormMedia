// Actually Happened — Ep2 "The Pig War" (San Juan Island, 1859)
// New world vs ep1: green Pacific-Northwest island, pine forest, sea + sailing warships, redcoats vs blue coats, a pig.
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

// ---------------------------------------------------------------- props
function grassGround(size = 900) {
  const tex = L.canvasTex(512, 512, (g, w, h) => L.speckle(g, w, h, '#6f9a4a', ['#5e8a3e', '#82aa58', '#4f7a36', '#93b866', '#6a8a40'], 1100, 3, 14, 8), { repeat: [size / 18, size / 18] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshToonMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
function sea() {
  const tex = L.canvasTex(512, 512, (g, w, h) => L.speckle(g, w, h, '#2f78b0', ['#3a88c0', '#2a6a9e', '#5aa0d0', '#246090'], 500, 4, 18, 13), { repeat: [40, 40] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshToonMaterial({ map: tex, emissive: 0x0a2a44 })); m.rotation.x = -Math.PI / 2; m.position.set(0, -0.35, -420); m.receiveShadow = true; return m;
}
function pine(seed, s = 1) {
  const r = rng(seed), g = new THREE.Group();
  const trunk = L.mesh(new THREE.CylinderGeometry(0.2 * s, 0.35 * s, 3 * s, 7), 0x6a4a2e, { ink: 0.03 }); trunk.position.y = 1.5 * s; g.add(trunk);
  const cols = [0x2f5a3a, 0x356a40, 0x2a4f34];
  for (let i = 0; i < 3; i++) { const c = L.mesh(new THREE.ConeGeometry((2.2 - i * 0.55) * s, 3.2 * s, 8), cols[(i + seed) % 3], { ink: 0.04 }); c.position.y = (3.2 + i * 1.7) * s; c.rotation.y = r() * 6; g.add(c); }
  return g;
}
function pig() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const pink = 0xf2a6b4, dark = 0xd98898;
  const torso = L.mesh(new THREE.SphereGeometry(0.75, 28, 20), pink, { ink: 0.03 }); torso.scale.set(0.9, 0.78, 1.25); torso.position.y = 0.85; body.add(torso);
  const headG = new THREE.Group(); headG.position.set(0, 1.05, 0.95); body.add(headG);
  const head = L.mesh(new THREE.SphereGeometry(0.5, 28, 20), pink, { ink: 0.025 }); headG.add(head);
  const snout = L.mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 24), dark, { ink: 0.015 }); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.08, 0.5); headG.add(snout);
  for (const s of [-1, 1]) { const n = L.mesh(new THREE.SphereGeometry(0.04, 8, 6), 0x6a2a3a, { ink: 0 }); n.position.set(s * 0.07, -0.08, 0.6); headG.add(n);
    const ear = L.mesh(new THREE.ConeGeometry(0.16, 0.32, 10), dark, { ink: 0.015 }); ear.position.set(s * 0.3, 0.42, 0.05); ear.rotation.set(0.5, 0, -s * 0.4); headG.add(ear); }
  const face = L.faceCap(0.5, 256, { eyeGap: 0.19, eyeR: 0.085, mouthY: 0.86, lid: '#f2a6b4' }); headG.add(face);
  const legs = [];
  for (const [x, z] of [[-0.35, 0.5], [0.35, 0.5], [-0.35, -0.5], [0.35, -0.5]]) { const lg = new THREE.Group(); lg.position.set(x, 0.55, z); const l = L.mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.55, 10), pink, { ink: 0.015 }); l.position.y = -0.27; lg.add(l);
    const hoof = L.mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.1, 10), 0x5a3a3a, { ink: 0.01 }); hoof.position.y = -0.52; lg.add(hoof); body.add(lg); legs.push(lg); }
  const tail = L.mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 16, 5), pink, { ink: 0.01 }); tail.position.set(0, 1.05, -0.95); tail.rotation.y = Math.PI / 2; body.add(tail);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 32), new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false })); halo.rotation.x = Math.PI / 2; halo.position.set(0, 0.75, 0); halo.visible = false; headG.add(halo);
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10), new THREE.MeshToonMaterial({ color: 0xffffff })); w.scale.set(0.12, 0.45, 0.8); w.position.set(s * 0.75, 1.3, -0.1); w.rotation.z = s * 0.6; w.visible = false; body.add(w); wings.push(w); }
  return { root, body, headG, face, legs, tail, halo, wings };
}
function posePig(p, o = {}) {
  const ph = o.walk; p.legs.forEach((l, i) => l.rotation.x = ph != null ? Math.sin(ph * 6.28 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.5 : 0);
  p.headG.rotation.x = o.headX || 0; p.headG.rotation.y = o.headYaw || 0; p.body.rotation.z = o.roll || 0; p.body.position.y = o.bob || 0; p.tail.rotation.z = (o.t || 0) * 6;
  p.face.userData.set({ expr: o.expr || 'happy', blink: o.blink || 0, look: o.look || [0, 0], talk: o.talk || 0 });
  p.halo.visible = !!o.angel; p.wings.forEach(w => { w.visible = !!o.angel; w.rotation.x = o.angel ? Math.sin((o.t || 0) * 18) * 0.5 : 0; });
}
function potato(seed) { const r = rng(seed); const m = L.mesh(new THREE.SphereGeometry(0.16, 10, 8), 0xb88a52, { ink: 0.01 }); m.scale.set(1.3, 0.8, 1); m.rotation.set(r() * 3, r() * 3, 0); return m; }
function rifle() { const g = new THREE.Group(); const b = L.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), 0x2a2a2a, { ink: 0.01 }); b.rotation.x = Math.PI / 2; b.position.z = 0.5; g.add(b);
  const s = L.mesh(new THREE.BoxGeometry(0.09, 0.14, 0.6), 0x7a4a26, { ink: 0.01 }); s.position.z = -0.2; g.add(s); return g; }
function flag(kind) {
  const tex = L.canvasTex(256, 160, (g, W, H) => {
    if (kind === 'us') { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#fff' : '#c8202e'; g.fillRect(0, i * H / 13, W, H / 13 + 1); } g.fillStyle = '#2a3a8a'; g.fillRect(0, 0, W * 0.42, H * 7 / 13); g.fillStyle = '#fff'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(10 + x * 17, 9 + y * 16, 3, 0, 7); g.fill(); } }
    else { g.fillStyle = '#c8202e'; g.fillRect(0, 0, W, H); g.fillStyle = '#1e2e7a'; g.fillRect(0, 0, W * 0.5, H * 0.5); g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 0.5, H * 0.5); g.moveTo(W * 0.5, 0); g.lineTo(0, H * 0.5); g.moveTo(W * 0.25, 0); g.lineTo(W * 0.25, H * 0.5); g.moveTo(0, H * 0.25); g.lineTo(W * 0.5, H * 0.25); g.stroke(); g.strokeStyle = '#c8202e'; g.lineWidth = 6; g.beginPath(); g.moveTo(W * 0.25, 0); g.lineTo(W * 0.25, H * 0.5); g.moveTo(0, H * 0.25); g.lineTo(W * 0.5, H * 0.25); g.stroke(); }
  });
  const g = new THREE.Group(); const pole = L.mesh(new THREE.CylinderGeometry(0.05, 0.05, 5, 8), 0xd8d0c0, { ink: 0.01 }); pole.position.y = 2.5; g.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4, 10, 1), new THREE.MeshToonMaterial({ map: tex, side: THREE.DoubleSide })); cloth.position.set(1.1, 4.2, 0); g.add(cloth);
  const base = cloth.geometry.attributes.position.array.slice(); g.userData.wave = (t) => { const a = cloth.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3]; a.setZ(i, Math.sin(x * 2.4 - t * 7) * 0.12 * (x + 1.1)); } a.needsUpdate = true; };
  return g;
}
function warship(seed = 1) {
  const g = new THREE.Group(); const hull = new THREE.Group(); g.add(hull);
  const h = L.mesh(new THREE.BoxGeometry(6, 2.4, 28), 0x2a2420, { ink: 0.06 }); h.position.y = 1.0; hull.add(h);
  const bow = L.mesh(new THREE.ConeGeometry(3.0, 7, 4), 0x2a2420, { ink: 0.05 }); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.55); bow.position.set(0, 1.0, 17); hull.add(bow);
  const stripe = L.mesh(new THREE.BoxGeometry(6.08, 0.6, 27.6), 0xe8dcb0, { ink: 0 }); stripe.position.y = 1.2; hull.add(stripe);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const p = L.mesh(new THREE.BoxGeometry(0.1, 0.36, 0.5), 0x111111, { ink: 0 }); p.position.set(s * 3.05, 1.2, -11 + i * 2.7); hull.add(p); }
  const deck = L.mesh(new THREE.BoxGeometry(5.6, 0.2, 27), 0xa8804a, { ink: 0.02 }); deck.position.y = 2.25; hull.add(deck);
  const sailMat = new THREE.MeshToonMaterial({ color: 0xf4ecd8, side: THREE.DoubleSide });
  [[-8, 15], [1, 18], [9, 14]].forEach(([z, hgt]) => { const m = L.mesh(new THREE.CylinderGeometry(0.18, 0.25, hgt, 8), 0x6a4a2e, { ink: 0.02 }); m.position.set(0, 2.3 + hgt / 2, z); hull.add(m);
    for (let k = 0; k < 3; k++) { const w = 7 - k * 1.6, hh = 3.4 - k * 0.5; const sg = new THREE.PlaneGeometry(w, hh, 6, 2); const pa = sg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, 0.6 * Math.cos(pa.getX(i) / w * Math.PI)); const sl = new THREE.Mesh(sg, sailMat); sl.castShadow = true; sl.position.set(0, 4.6 + k * 4.2, z + 0.3); hull.add(sl); } });
  const ens = flag('uk'); ens.scale.setScalar(0.9); ens.position.set(0, 2, -14); hull.add(ens); g.userData.flag = ens;
  return g;
}
function cannon() { const g = new THREE.Group(); const b = L.mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 14), 0x2a2a2e, { ink: 0.02 }); b.rotation.x = Math.PI / 2 - 0.15; b.position.set(0, 0.95, 0.3); g.add(b);
  const c = L.mesh(new THREE.BoxGeometry(0.7, 0.4, 1.4), 0x7a5a36, { ink: 0.02 }); c.position.y = 0.55; g.add(c);
  for (const s of [-1, 1]) { const w = L.mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), 0x5a3a20, { ink: 0.02 }); w.rotation.z = Math.PI / 2; w.position.set(s * 0.45, 0.45, 0); g.add(w); }
  return g; }

// ---------------------------------------------------------------- episode
export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  const talking = (t, b) => { const w = TL.words.find(o => o.line === B[b] && t >= o.t0 && t < o.t1); return w ? 0.35 + 0.65 * Math.abs(Math.sin((t - w.t0) / (w.t1 - w.t0) * Math.PI)) : 0; };
  L.LIGHTS.island = { top: 0x4a8ad8, hor: 0xdbe8ee, fog: [90, 650], sunPos: [0.5, 0.8, 0.5], sunCol: 0xfff4e0, sunI: 2.6, hemiSky: 0xc8e0ff, hemiGround: 0x5a7a3a, hemiI: 1.1, exposure: 1.0 };
  L.LIGHTS.sunset2 = { top: 0x5a68c0, hor: 0xffb88a, fog: [70, 560], sunPos: [0.5, 0.22, 0.8], sunCol: 0xffb070, sunI: 3.0, hemiSky: 0xb0a8f0, hemiGround: 0x7a5a4a, hemiI: 1.4, exposure: 1.05 };
  L.LIGHTS.sunset = { top: 0x5a68c0, hor: 0xffb88a, fog: [70, 560], sunPos: [-0.6, 0.18, -0.75], sunCol: 0xffaa66, sunI: 3.0, hemiSky: 0xb0a8f0, hemiGround: 0x7a5a4a, hemiI: 1.35, exposure: 1.03 };

  // world: island meadow at z > -60, shore, sea beyond
  scene.add(grassGround(1000)); const seaM = sea(); scene.add(seaM);
  const shore = new THREE.Mesh(new THREE.PlaneGeometry(1000, 14), L.toon(0xd8c08a)); shore.rotation.x = -Math.PI / 2; shore.position.set(0, 0.02, -62); shore.receiveShadow = true; scene.add(shore);
  const r = rng(21);
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 700, z = 20 + r() * 380; if (Math.abs(x) < 40 && z < 120) continue; const p = pine(i, 0.9 + r() * 0.8); p.position.set(x, 0, z); scene.add(p); }
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 600, z = -10 - r() * 40; if (Math.abs(x) < 50) continue; const p = pine(i + 200, 0.8 + r() * 0.6); p.position.set(x, 0, z); scene.add(p); }
  const cabin = L.house(); cabin.position.set(-14, 0, 14); cabin.rotation.y = 0.5; scene.add(cabin);
  { const f = L.fence(-8, 0, 8, 0, 0x8a6a44); f.position.set(-30, 0, 30); scene.add(f); }
  // potato patch (rows of soil + leafy plants)
  const patch = new THREE.Group(); scene.add(patch);
  for (let i = 0; i < 6; i++) { const row = L.mesh(new THREE.BoxGeometry(10, 0.25, 0.9), 0x6a4a30, { ink: 0.01 }); row.position.set(0, 0.12, 6 + i * 1.5); patch.add(row);
    for (let k = 0; k < 8; k++) { const leaf = L.mesh(new THREE.IcosahedronGeometry(0.35, 0), [0x4f8a3a, 0x5a9a42][k % 2], { ink: 0.02 }); leaf.scale.y = 0.6; leaf.position.set(-4.4 + k * 1.25, 0.45, 6 + i * 1.5); patch.add(leaf); } }
  const spuds = Array.from({ length: 6 }, (_, i) => { const p = potato(i + 3); p.position.set(-1.2 + i * 0.5, 0.2, 4.7 + (i % 2) * 0.3); scene.add(p); return p; });

  // cast
  const P = pig(); scene.add(P.root);
  const farmer = L.human({ shirt: 0x8a5a3a, pants: 0x4a4a5a, hat: 'wide', hatCol: 0x6a5030, skin: 0xf0b48a, moustache: '#6a4a2a' });
  const brit = L.human({ shirt: 0xc8202e, pants: 0xe8e0d0, hat: 'cap', hatCol: 0x1a1a1a, skin: 0xf4c0a0, moustache: '#c8a070', belly: 1.05 });
  const yank = L.human({ shirt: 0x2a3a7a, pants: 0x6a7aa0, hat: 'cap', hatCol: 0x2a3060, skin: 0xe8a882 });
  const admiral = L.human({ shirt: 0x1a2240, pants: 0x1a2240, hat: 'cap', hatCol: 0x111622, skin: 0xf2c2a8, moustache: '#e8e8e8', belly: 1.15 });
  const troops = Array.from({ length: 24 }, (_, i) => L.human({ shirt: [0x2a3a7a, 0x2e3e82, 0x26346e][i % 3], pants: 0x6a7aa0, hat: 'cap', hatCol: 0x2a3060, skin: [0xe8a882, 0xf0b48a, 0xc88a60, 0xd89a70][i % 4] }));
  const actors = [farmer, brit, yank, admiral, ...troops];
  for (const h of actors) { scene.add(h.root); h.root.visible = false; }
  const gun = rifle(); scene.add(gun); gun.visible = false;
  const ships = Array.from({ length: 5 }, (_, i) => { const s = warship(i); scene.add(s); s.visible = false; return s; });
  const guns = Array.from({ length: 6 }, () => { const c = cannon(); scene.add(c); c.visible = false; return c; });
  const usFlag = flag('us'); scene.add(usFlag); usFlag.visible = false;
  const ukFlag = flag('uk'); scene.add(ukFlag); ukFlag.visible = false;
  const puffs = new L.Puffs(scene, 140);

  const place = (h, x, z, yaw, pose = {}) => { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(0, yaw, 0); L.poseHuman(h, pose); };
  const placePig = (x, z, yaw, o = {}) => { P.root.visible = true; P.root.position.set(x, o.y || 0, z); P.root.rotation.set(0, yaw, 0); posePig(P, o); };
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  function hideAll() { for (const a of actors) a.root.visible = false; P.root.visible = false; gun.visible = false; ships.forEach(s => s.visible = false); guns.forEach(g => g.visible = false); usFlag.visible = ukFlag.visible = false; }

  const S = []; const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };

  // S0 HOOK — conflict at frame 0: redcoat and bluecoat nose to nose, the pig between them munching, warship behind
  sfx(0, 'drums', 0.9); sfx(0.02, 'oink', 0.9); if (has('hook')) sfx(wt('hook', 'pig') - 0.05, 'cannon', 0.8);
  const tPigHook = wt('hook', 'pig');
  shot('hook', 'island', (t, lt) => {
    const shout = 0.5 + 0.5 * Math.sin(t * 14);
    place(brit, -1.25, 0, Math.PI / 2 - 0.15, { expr: 'angry', talk: shout, blink: 0, armL: [-1.6, 0.2], armR: [0, 0], lean: 0.12, look: [0.5, 0] });
    place(yank, 1.25, 0, -Math.PI / 2 + 0.15, { expr: 'angry', talk: 1 - shout, blink: 0, armR: [-1.6, -0.2], armL: [0, 0], lean: 0.12, look: [-0.5, 0] });
    placePig(0, 1.1, 0.25, { expr: t > tPigHook ? 'happy' : 'smug', headX: 0.25 + 0.12 * Math.sin(t * 9), blink: blink(t, 2), t });
    spuds.forEach((s, i) => s.visible = i < 3); spuds[0].position.set(0.15, 0.15, 2.15);
    ships[0].visible = true; ships[0].position.set(-26, 0, -110); ships[0].rotation.y = 1.3; ships[0].userData.flag.userData.wave(t);
    usFlag.visible = true; usFlag.position.set(4.5, 0, -3); usFlag.userData.wave(t);
    const c = L.camAt([{ t: 0, p: [0.3, 1.8, 6.4], l: [0, 1.5, 0], fov: 40, roll: 3 }, { t: tPigHook, p: [0.2, 1.6, 5.0], l: [0, 1.35, 0.4], fov: 38, roll: -2 }, { t: tPigHook + 0.35, p: [0.4, 1.0, 3.6], l: [0, 1.0, 1.1], fov: 36, roll: 0 }, { t: 3.6, p: [0.35, 1.05, 3.3], l: [0, 1.0, 1.1], fov: 36 }], lt);
    return { cam: c, shake: t > tPigHook - 0.05 && t < tPigHook + 0.3 ? 1.1 : 0, sun: v3(0, 0, 0) };
  });

  // S1 farmer, potatoes, pig, rifle
  const tShot = wt('shot', 'shot') + 0.15;
  if (has('shot')) { sfx(BT('shot') + 0.1, 'oink', 0.7); sfx(tShot, 'rifle', 1); puffs.burst(tShot, v3(-2.0, 1.6, 3.9), { n: 10, col: 0xeeeeee, size: 0.9, spread: 0.4, life: 1.0, rise: 1.2, seed: 9 }); }
  shot('shot', 'island', (t, lt) => {
    const aim = t > tShot - 1.1;
    place(farmer, -3.2, 3.2, 1.07, { expr: aim ? 'angry' : 'shocked', blink: blink(t, 1), armL: aim ? [-1.45, 0.25] : [-0.3, 0.2], armR: aim ? [-1.35, -0.25] : [-0.3, -0.2], look: [0.5, 0] });
    gun.visible = aim; if (aim) { gun.position.set(-2.75, 1.62, 3.45); gun.rotation.set(0, 1.07, 0); }
    const dead = t > tShot + 0.08;
    placePig(0.6, 5.3, -0.4, dead ? { expr: 'shocked', blink: 1, roll: Math.min(1, (t - tShot) * 6) * 1.57, y: 0.1, t: 0 } : { expr: 'happy', headX: 0.35 + 0.15 * Math.sin(t * 10), blink: blink(t, 3), t });
    spuds.forEach((s, i) => { s.visible = true; s.position.set(-0.5 + i * 0.45, 0.17, 6.4 + (i % 2) * 0.3); });
    const c = L.camAt([{ t: 0, p: [3.2, 2.2, -3.6], l: [-1.3, 0.3, 4.25], fov: 42 }, { t: tShot - BT('shot') - 0.05, p: [3.6, 2.4, -4.4], l: [-1.3, 0.3, 4.25], fov: 44 }, { t: tShot - BT('shot') + 0.05, p: [4.0, 2.6, -5.4], l: [-1.3, 0.3, 4.25], fov: 44, roll: -4 }, { t: 4, p: [3.8, 2.5, -5.0], l: [-1.3, 0.3, 4.25], fov: 44, roll: -2 }], lt);
    return { cam: c, shake: t > tShot && t < tShot + 0.25 ? 1.4 : 0, sun: v3(0, 0, 4) };
  });

  // S2 the offer: farmer holds out a coin, the redcoat demands more
  const t10 = wt('offer', '10', 'ten'), t100 = wt('offer', '100', 'hundred', 'british');
  if (has('offer')) { sfx(t10, 'coin', 1); sfx(t100, 'stamp', 0.9); }
  shot('offer', 'island', (t, lt) => {
    place(farmer, -1.0, 0, Math.PI / 2 - 0.3, { expr: t > t100 ? 'shocked' : 'happy', talk: t < t100 ? talking(t, 'offer') : 0, blink: blink(t, 1), armR: [-1.3, -0.1], look: [0.5, 0] });
    place(brit, 1.1, 0, -Math.PI / 2 + 0.3, { expr: t > t100 ? 'angry' : 'smug', talk: t > t100 ? talking(t, 'offer') : 0, blink: blink(t, 2), armL: t > t100 ? [-1.5, 0.3] : [-0.6, 0.6], armR: [-0.6, -0.6], lean: t > t100 ? 0.15 : -0.05, look: [-0.5, 0] });
    return { cam: L.camAt([{ t: 0, p: [0.2, 2.1, 7.2], l: [0, 1.7, 0], fov: 40 }, { t: 2.4, p: [0.1, 2.0, 6.2], l: [0, 1.75, 0], fov: 40 }], lt), sun: v3(0, 0, 0) };
  });

  // S3 America sends soldiers: blue column marches out of the pines
  if (has('troops')) sfx(BT('troops'), 'drums', 1);
  shot('troops', 'island', (t, lt) => {
    troops.forEach((h, i) => { const row = Math.floor(i / 4), col = i % 4; place(h, -3 + col * 2, 28 - row * 2.2 - lt * 4.5, Math.PI, { walk: t * 1.8 + row * 0.1, expr: 'determined', blink: blink(t, i) }); });
    usFlag.visible = true; usFlag.position.set(-5, 0, 30 - lt * 4.5); usFlag.userData.wave(t);
    return { cam: L.camAt([{ t: 0, p: [7, 2.2, 6], l: [0, 1.6, 22], fov: 42 }, { t: 2.5, p: [6, 1.8, 4], l: [0, 1.6, 17], fov: 42 }], lt), sun: v3(0, 0, 20), shadowR: 30 };
  });

  // S4 Britain sends warships: ships sail in, a broadside puff
  if (has('ships')) { sfx(BT('ships') + 0.25, 'cannon', 0.9); sfx(BT('ships') + 0.7, 'cannon', 0.6); }
  shot('ships', 'island', (t, lt) => {
    ships.slice(0, 3).forEach((s, i) => { s.visible = true; s.scale.setScalar(1); s.position.set(-30 + i * 24 + lt * 3, 0, -120 - i * 18); s.rotation.y = Math.PI / 2; s.children[0].rotation.z = Math.sin(t * 1.4 + i) * 0.03; s.userData.flag.userData.wave(t + i); });
    if (lt < 0.05) for (let k = 0; k < 4; k++) puffs.burst(BT('ships') + 0.25 + k * 0.08, v3(-30 + 3, 2.6, -120 + 3.2 + k * 0.1 - 6 + k * 3), { n: 6, col: 0xf0f0f0, size: 2.6, spread: 1.5, life: 1.4, rise: 1.4, seed: 40 + k });
    return { cam: L.camAt([{ t: 0, p: [-4, 3.5, -64], l: [-6, 6, -125], fov: 40 }, { t: 2.2, p: [-3, 3.0, -68], l: [-4, 6, -125], fov: 38 }], lt), sun: v3(-6, 0, -125), shadowR: 60 };
  });

  // S5 standoff: 461 soldiers + cannons on the shore facing five warships
  const t461 = wt('standoff', '461', 'four'); if (has('standoff')) sfx(t461, 'stamp', 1);
  shot('standoff', 'island', (t, lt) => {
    troops.forEach((h, i) => { const row = Math.floor(i / 8), col = i % 8; place(h, -12 + col * 3.2 + (row % 2) * 1.4, -48 + row * 2.4, Math.PI, { expr: 'worried', blink: blink(t, i), bob: Math.abs(Math.sin(t * 6 + i)) * 0.03 }); });
    guns.forEach((g, i) => { g.visible = true; g.position.set(-14 + i * 5.5, 0, -52.5); g.rotation.y = Math.PI; });
    ships.forEach((s, i) => { s.visible = true; s.scale.setScalar(1.6); s.position.set(-64 + i * 32, 0, -92 - (i % 2) * 12); s.rotation.y = Math.PI / 2 + (i % 2 ? 0.2 : -0.2); s.userData.flag.userData.wave(t + i); });
    return { cam: L.camAt([{ t: 0, p: [0, 7, -34], l: [0, 6, -90], fov: 46 }, { t: 2.6, p: [0, 10, -30], l: [0, 5, -92], fov: 48 }], lt), sun: v3(0, 0, -60), shadowR: 60 };
  });

  // S6 the admiral refuses: on deck, arms crossed, shakes his head
  const tRefuse = wt('admiral', 'refused'); if (has('admiral')) sfx(tRefuse, 'stamp', 0.7);
  shot('admiral', 'sunset2', (t, lt) => {
    const s = ships[0]; s.visible = true; s.scale.setScalar(1); s.position.set(0, 0, -120); s.rotation.y = 0; s.userData.flag.userData.wave(t);
    const no = t > tRefuse ? Math.sin((t - tRefuse) * 14) * 0.45 * Math.max(0, 1 - (t - tRefuse) * 0.8) : 0;
    place(admiral, 0, -105, 0, { y: 2.35, expr: t > tRefuse ? 'determined' : 'neutral', talk: talking(t, 'admiral') * 0.6, blink: blink(t, 4), armL: [-1.2, 0.9], armR: [-1.2, -0.9], headYaw: no });
    for (let i = 0; i < 2; i++) { const g = guns[i]; g.visible = true; g.position.set(-1.7 + i * 3.4, 2.35, -106.5); g.rotation.y = 0; }
    return { cam: L.camAt([{ t: 0, p: [1.0, 5.2, -96.5], l: [0, 4.4, -105], fov: 40 }, { t: 3, p: [0.8, 5.0, -98.0], l: [0, 4.4, -105], fov: 40 }], lt), sun: v3(0, 2, -105) };
  });

  // S7 payoff: angel pig floats up over the island at sunset, both sides look up
  if (has('end')) { sfx(wt('end', 'only'), 'harp', 1); sfx(wt('end', 'pig') , 'oink', 0.8); }
  shot('end', 'sunset2', (t, lt) => {
    const up = ease(clamp(lt / 3)) * 2.4;
    placePig(0, 1.2, 0, { y: 0.6 + up + Math.sin(t * 3) * 0.08, expr: 'happy', blink: blink(t, 5), angel: true, t });
    place(brit, -1.6, -0.6, 0.3, { expr: 'sad', blink: blink(t, 1), headPitch: -0.45, look: [0.2, -0.7], armL: [0, 0], armR: [0, 0] });
    place(yank, 1.6, -0.6, -0.3, { expr: 'sad', blink: blink(t, 2), headPitch: -0.45, look: [-0.2, -0.7] });
    place(farmer, 3.6, -2.2, -0.5, { expr: 'worried', blink: blink(t, 3), headPitch: -0.4, look: [-0.3, -0.6] });
    return { cam: L.camAt([{ t: 0, p: [0.3, 1.6, 6.5], l: [0, 2.0, 0.5], fov: 42 }, { t: 3.2, p: [0.2, 2.0, 7.4], l: [0, 3.2, 0.8], fov: 44 }], lt), sun: v3(0, 0, 0) };
  });

  S.sort((a, b) => a.t0 - b.t0); S[0].t0 = -1; S.forEach((s, i) => s.t1 = i + 1 < S.length ? S[i + 1].t0 : TL.total + 0.1);
  let cur = -1;
  function frame(t) {
    const i = S.findIndex(s => t >= s.t0 && t < s.t1); const s = S[i < 0 ? S.length - 1 : i];
    if (i !== cur) { hideAll(); L.setLight(ctx, L.LIGHTS[s.light]); cur = i; }
    hideAll();
    const out = s.fn(t, t - s.t0, s);
    puffs.update(t);
    L.aimSun(ctx, out.sun || out.cam.l, out.shadowR || 25);
    L.applyCam(ctx.camera, out.cam, out.shake || 0, t);
    L.stamp('st1859', '1859', t < 1.5, 0, t);
    L.stamp('st10', '$10', has('offer') && t >= t10 && t < t100, t10, t);
    L.stamp('st100', '$100', has('offer') && t >= t100 && t < BT('troops') - 0.05, t100, t);
    L.stamp('st461', '461 <small>SOLDIERS</small><br>5 <small>WARSHIPS</small>', has('standoff') && t >= t461 && t < BT('admiral') - 0.05, t461, t);
    L.stamp('st0', '0 <small>PEOPLE HURT</small>', has('end') && t >= wt('end', 'pig') && t < TL.total, wt('end', 'pig'), t);
    L.captions(TL.words, t, new Set(['1859', 'WAR', 'PIG', 'SHOT', '10', '100', 'SOLDIERS', 'WARSHIPS', '461', 'REFUSED', 'CASUALTY', 'POTATOES']));
  }
  return { frame, SFX };
}
