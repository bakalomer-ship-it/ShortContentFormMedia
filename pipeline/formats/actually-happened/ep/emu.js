// Actually Happened — Ep1 "The Emu War" shot list
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  const talking = (t, b) => { const w = TL.words.find(o => o.line === B[b] && t >= o.t0 && t < o.t1); return w ? 0.35 + 0.65 * Math.abs(Math.sin((t - w.t0) / (w.t1 - w.t0) * Math.PI)) : 0; };

  // ---------------- world
  scene.add(L.ground(1400));
  scene.add(L.road(-260, 260, 0, 7));
  const r = rng(11);
  const farm = new THREE.Group(); scene.add(farm);
  const field = L.wheatField(-40, -95, 45, -24, 9000, 4); farm.add(field);
  farm.add(L.fence(-40, -22, 45, -22));
  const hs = L.house(); hs.position.set(62, 0, -42); hs.rotation.y = -0.5; farm.add(hs);
  for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 700, z = -60 - r() * 300; if (x > -60 && x < 80 && z > -110) continue; const t = L.tree(i + 3, 0.8 + r() * 0.7); t.position.set(x, 0, z); scene.add(t); }
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 500, z = 20 + r() * 400; if (Math.abs(x) < 90 && z < 300) continue; const t = L.tree(i + 99, 0.8 + r() * 0.6); t.position.set(x, 0, z); scene.add(t); }
  for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 600, z = (r() - 0.5) * 600; if (z > -100 && z < -18 && x > -45 && x < 50) continue; if (Math.abs(z) < 5) continue; const s = L.shrub(i, 0.6 + r()); s.position.set(x, 0, z); scene.add(s); }
  [[-380, -520, 90, 60, 50], [200, -560, 140, 45, 70], [520, -300, 80, 70, 60], [-560, 200, 120, 50, 60], [450, 420, 110, 55, 60], [-200, 600, 150, 40, 70], [0, -650, 100, 35, 50]].forEach(([x, z, w, h, d]) => { const m = L.mesa(w, h, d); m.position.set(x, 0, z); scene.add(m); });
  scene.add(L.pond(-90, -40, 11));
  for (let i = 0; i < 6; i++) { const t = L.tree(300 + i, 1.1); const a = i / 6 * 6.28; t.position.set(-90 + Math.cos(a) * 22, 0, -40 + Math.sin(a) * 22 - 6); scene.add(t); }

  // ---------------- cast
  const khaki = 0xa99a62;
  const major = L.human({ shirt: khaki, pants: 0x7a6a44, hat: 'cap', hatCol: 0x8a7a4a, moustache: '#3a2a1a', belly: 1.12, skin: 0xf2b896 });
  const s1 = L.human({ shirt: khaki, pants: 0x7a6a44, hat: 'slouch', hatCol: 0x8f7d50, skin: 0xe8a880 });
  const s2 = L.human({ shirt: 0xb2a46c, pants: 0x7a6a44, hat: 'slouch', hatCol: 0x857548, skin: 0xd99a70 });
  const farmer = L.human({ shirt: 0x5a7aa8, pants: 0x6a5238, hat: 'wide', hatCol: 0xc8a868, skin: 0xe8a07a, moustache: '#8a6a4a' });
  for (const h of [major, s1, s2, farmer]) { scene.add(h.root); h.root.visible = false; }
  const heroes = Array.from({ length: 26 }, (_, i) => L.emu({ body: [0x4f4034, 0x56463a, 0x4a3c30][i % 3], scale: 0.95 + (i % 5) * 0.03 }));
  const crowd = Array.from({ length: 170 }, (_, i) => L.emu({ lod: 1, body: [0x4f4034, 0x56463a, 0x4a3c30, 0x5a4a3a][i % 4], scale: 0.9 + (i % 7) * 0.03 }));
  for (const e of [...heroes, ...crowd]) { scene.add(e.root); e.root.visible = false; }
  const truck = L.truck(); scene.add(truck.root); truck.root.visible = false;
  const gun = L.lewisGun(); scene.add(gun.root); gun.root.visible = false;
  const gun2 = L.lewisGun(); gun2.root.visible = false; scene.add(gun2.root);
  const gunCrate = L.crate('GUNS', 1.8, 1.2, 1.2); scene.add(gunCrate); gunCrate.visible = false;
  const ammo = new THREE.Group(); scene.add(ammo); ammo.visible = false;
  [[0, 0, 0], [1.25, 0, 0], [0.6, 0.8, 0], [-1.25, 0, 0.2], [-0.6, 0.8, 0.1], [0, 1.6, 0]].forEach(([x, y, z], i) => { const c = L.crate('AMMO', 1.2, 0.8, 0.8); c.position.set(x, y, z); c.rotation.y = (i % 3 - 1) * 0.08; ammo.add(c); });
  // Major's cap for the hero emu at the end
  const emuCap = new THREE.Group();
  { const c = L.mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.1, 20), 0x8a7a4a, { ink: 0.01 }); c.position.y = 0.06; emuCap.add(c); const b = L.mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.05, 20), 0x8a1a1a, { ink: 0.006 }); emuCap.add(b);
    const p = L.mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.015, 16, 1, false, -Math.PI / 2, Math.PI), 0x1a1a1a, { ink: 0.005 }); p.position.set(0, -0.02, 0.09); p.rotation.x = 0.25; emuCap.add(p); }
  emuCap.position.set(0, 0.14, -0.01); emuCap.rotation.x = -0.15;
  // brass shell pile
  const shellGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6);
  const shells = new THREE.InstancedMesh(shellGeo, L.toon(0xd8a840, { emissive: 0x3a2400 }), 1400); shells.castShadow = true; shells.receiveShadow = true;
  { const d = new THREE.Object3D(), rr = rng(5); for (let i = 0; i < 1400; i++) { const a = rr() * 6.28, rad = Math.pow(rr(), 0.6) * 2.2; const y = Math.max(0, (1 - rad / 2.2)) * 1.3 * rr() + 0.04; d.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); d.rotation.set(rr() * 6, rr() * 6, rr() * 6); d.updateMatrix(); shells.setMatrixAt(i, d.matrix); } }
  scene.add(shells); shells.visible = false;
  // leader rings for the explanation
  const rings = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.95, fog: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.08; m.visible = false; scene.add(m); return m; });
  const puffs = new L.Puffs(scene, 160);
  // impacts on a hidden ground marker (bullet dust)
  const hitSpots = (t0, t1, center, rad, rate, seed, col = 0xd8955a, sz = 1.6) => { const rr = rng(seed); for (let t = t0; t < t1; t += 1 / rate) { const a = rr() * 6.28, d = rad * (0.4 + rr() * 0.6); puffs.burst(t, v3(center.x + Math.cos(a) * d, 0.2, center.z + Math.sin(a) * d), { n: 6, col, size: sz * 0.5, spread: 0.7, life: 0.6, rise: 2.6, seed: Math.floor(rr() * 1e6) }); } };

  // ---------------- helpers
  const actors = [major, s1, s2, farmer]; const allEmus = [...heroes, ...crowd];
  function hideAll() { for (const a of actors) a.root.visible = false; for (const e of allEmus) e.root.visible = false; truck.root.visible = gun.root.visible = gun2.root.visible = gunCrate.visible = ammo.visible = shells.visible = false; rings.forEach(r => r.visible = false); emuCap.parent && emuCap.parent.remove(emuCap); field.visible = true; }
  function placeEmu(e, x, z, yaw, pose) { e.root.visible = true; e.root.position.set(x, pose.y || 0, z); e.root.rotation.set(0, yaw, 0); L.poseEmu(e, pose); }
  function place(h, x, z, yaw, pose = {}) { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(0, yaw, 0); L.poseHuman(h, pose); }
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  const firing = (t, t0, t1, every = 3) => t >= t0 && t < t1 && (Math.floor(t * 30) % every === 0);
  const yawTo = (dx, dz) => Math.atan2(dx, dz);

  // ---------------- shots
  const S = [];
  const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };

  // S0 HOOK — frame 1: bullets kicking dust all around a perfectly calm emu, gun hammering
  const tMG = wt('hook', 'machine');
  const hookSpots = (t0, t1, rate, seed) => { const rr = rng(seed); let k = 0; for (let t = t0; t < t1; t += 1 / rate, k++) { const x = (k % 2 ? 1 : -1) * (0.35 + rr() * 1.1), z = -4.2 + rr() * 3.0; puffs.burst(t, v3(x, 0.1, z), { n: 5, col: [0xe0a878, 0xd89a68, 0xeab890][k % 3], n: 7, size: 0.75, spread: 0.7, life: 0.55, rise: 3.0, seed: seed * 100 + k }); } };
  hookSpots(-0.3, tMG + 0.05, 11, 21); hookSpots(tMG + 0.9, wt('hook', 'against') + 0.1, 10, 22);
  puffs.burst(-0.25, v3(-0.7, 0.2, -1.2), { n: 12, col: 0xd08a50, size: 0.9, spread: 0.9, life: 0.8, rise: 3.0, seed: 5 });
  sfx(0, 'mg_burst_long', 1); sfx(tMG + 0.9, 'mg_burst', 0.9);
  shot('hook', 'day', (t, lt, sh) => {
    const e = heroes[0];
    placeEmu(e, 0, 0, 0, { expr: t > wt('hook', 'birds') - 0.1 ? 'smug' : 'neutral', blink: blink(t, 1), look: [0, 0], headYaw: Math.sin(t * 1.3) * 0.08 });
    for (let i = 1; i < 5; i++) placeEmu(heroes[i], -6 + i * 3.4, -14 - i * 2, 0.3 * (i - 2), { peck: 0.5 + 0.5 * Math.sin(t * 2 + i), blink: blink(t, i) });
    const reverse = t > tMG && t < tMG + 0.9;
    if (reverse) {
      place(s1, 0.4, 16, Math.PI, { expr: 'determined', blink: 0, armL: [-1.3, 0.3], armR: [-1.2, -0.3], lean: 0.25, look: [0, 0.2], bob: 0 });
      gun.root.visible = true; gun.tri.visible = true; gun.root.position.set(0.4, 1.55, 15.0); gun.root.rotation.set(0, Math.PI, 0); gun.flash.visible = firing(t, tMG, tMG + 1); gun.flash.scale.setScalar(0.8 + (Math.floor(t * 30) % 3) * 0.3);
      return { cam: { p: v3(2.4, 2.1, 12.6), l: v3(0.6, 1.6, 14.4), fov: 42, roll: -5 }, shake: 1.2, sun: v3(0, 0, 14) };
    }
    gun.root.visible = false;
    const c = L.camAt([{ t: 0, p: [0.9, 1.9, 3.0], l: [0, 2.25, 0], fov: 42, roll: 4 }, { t: tMG, p: [0.7, 2.0, 2.5], l: [0, 2.3, 0], fov: 40, roll: 3 }, { t: tMG + 0.9, p: [2.2, 1.5, 5.6], l: [0, 1.9, 0], fov: 40, roll: -3 }, { t: sh.t1, p: [1.5, 1.8, 3.8], l: [0, 2.2, 0], fov: 38, roll: -2 }], t);
    return { cam: c, shake: t < tMG || t > tMG + 0.9 && t < wt('hook', 'against') ? 0.7 : 0, sun: v3(0, 0, 0) };
  });

  // S1 "And lost." — the Major, crushed
  if (has('lost')) sfx(BT('lost'), 'sad_trombone', 0.8);
  shot('lost', 'day', (t, lt) => {
    place(major, 0, 0, 0, { expr: 'sad', blink: 0, look: [0, 0.5], headPitch: 0.15 + lt * 0.1, armL: [0, 0], armR: [0, 0], lean: 0.05 });
    place(s1, -1.6, -1.5, 0.2, { expr: 'sad', look: [0, 0.6], headPitch: 0.2 }); place(s2, 1.7, -1.8, -0.2, { expr: 'worried', look: [-0.5, 0.4] });
    placeEmu(heroes[0], 6, -7, -0.6, { expr: 'smug', look: [-0.6, 0] });
    return { cam: L.camAt([{ t: 0, p: [0.5, 2.3, 3.2], l: [0, 2.1, 0], fov: 38 }, { t: 1, p: [0.3, 2.25, 2.6], l: [0, 2.1, 0], fov: 38 }], lt), sun: v3(0, 0, 0) };
  });

  // S2 farmers watch the emus eat the wheat
  const fieldEmus = []; { const rr = rng(77); for (let i = 0; i < 170; i++) fieldEmus.push([lerp(-36, 42, rr()), lerp(-92, -27, rr()), rr() * 6.28, rr()]); }
  shot('farm', 'day', (t, lt) => {
    place(farmer, 8, -19.2, Math.PI, { expr: lt > 2.2 ? 'worried' : 'shocked', blink: blink(t, 2), armL: [-0.3, 0.1], armR: [-0.3, -0.1], headYaw: lt > 2.6 ? Math.min(1, (lt - 2.6) * 3) * -2.4 : 0, look: lt > 2.6 ? [0, 0] : [0, 0.2] });
    fieldEmus.forEach(([x, z, y, s], i) => { const e = i < 10 ? heroes[i] : crowd[i - 10]; if (i < 10) { x = 2 + i * 1.9 + Math.sin(i) * 1.5; z = -26 - (i % 4) * 2.2; } placeEmu(e, x, z, y, { peck: 0.6 + 0.4 * Math.sin(t * 5 + s * 9), blink: blink(t, i) }); });
    sfx; return { cam: L.camAt([{ t: 0, p: [11.5, 2.6, -13.0], l: [4, 1.5, -32], fov: 40, roll: 0 }, { t: 2.5, p: [9.6, 2.2, -15.2], l: [5, 1.3, -30], fov: 38 }, { t: 2.9, p: [8.6, 2.3, -24.0], l: [8, 2.2, -19.2], fov: 36 }, { t: 4.5, p: [8.4, 2.3, -23.2], l: [8, 2.15, -19.2], fov: 36 }], lt), sun: v3(6, 0, -24) };
  });
  if (has('farm')) for (let k = 0; k < 6; k++) sfx(BT('farm') + 0.3 + k * 0.7, 'peck', 0.5);

  // S3 ask the government -> a crate of machine guns drops from the sky
  const tDrop = wt('ask', 'machine') - 0.25;
  if (has('ask')) puffs.burst(tDrop, v3(5.6, 0.3, -12), { n: 18, size: 1.1, spread: 3, life: 1.0, rise: 1.5, seed: 4 }); if (has('ask')) sfx(tDrop, 'crate_slam', 1);
  shot('ask', 'day', (t, lt) => {
    const tk = talking(t, 'ask'); place(farmer, 8, -12, -0.5, { expr: t > tDrop ? 'shocked' : 'worried', talk: t > tDrop ? 0 : tk, blink: blink(t, 3), armL: [-0.9 - tk * 0.3, 0.4], armR: [-0.4, -0.2], headYaw: t > tDrop ? -0.5 : 0.25 });
    gunCrate.visible = true; const fall = clamp((t - (tDrop - 0.35)) / 0.35); gunCrate.position.set(5.6, lerp(25, 0, fall * fall), -12); gunCrate.rotation.set(0, 0.4, (1 - fall) * 0.3);
    const kick = t > tDrop && t < tDrop + 0.25 ? 1.4 : 0;
    return { cam: L.camAt([{ t: 0, p: [10.2, 2.1, -6.4], l: [8.0, 2.1, -12], fov: 40 }, { t: tDrop - BT('ask') - 0.4, p: [10.0, 2.1, -7.2], l: [8.0, 2.1, -12], fov: 40 }, { t: tDrop - BT('ask') + 0.05, p: [12.8, 2.6, -3.4], l: [6.4, 1.4, -12], fov: 42 }, { t: 4, p: [12.3, 2.4, -4.0], l: [6.4, 1.3, -12], fov: 40 }], lt), shake: kick, sun: v3(7, 0, -11) };
  });

  // S4 Major rolls in: truck, two soldiers, two guns, 10,000 bullets
  if (has('arrive')) { sfx(BT('arrive'), 'truck_arrive', 0.9); sfx(wt('arrive', 'ten') - 0.05, 'ammo_thud', 0.9); }
  shot('arrive', 'day', (t, lt) => {
    const a = clamp(lt / 1.6); const x = lerp(-34, 0, 1 - Math.pow(1 - a, 2.2));
    truck.root.visible = true; truck.root.position.set(x, 0, 0); truck.root.rotation.set(0, Math.PI / 2, 0); truck.body.rotation.x = a < 1 ? Math.sin(t * 20) * 0.015 : (lt < 1.9 ? -0.04 * Math.sin((lt - 1.6) / 0.3 * Math.PI) : 0);
    truck.wheels.forEach(w => w.rotation.x = -x * 1.8);
    place(major, x - 1.6, 0, Math.PI / 2 + 0.9, { y: 1.2, expr: 'determined', blink: blink(t, 4), armR: [-2.6, -0.2], armL: [0, 0], lean: -0.05 });
    place(s1, 0, 2.6, 0.2, { expr: 'determined', blink: blink(t, 5), armL: [-0.2, 0.15], armR: [-0.2, -0.15] }); place(s2, 1.6, 3.0, -0.1, { expr: 'happy', blink: blink(t, 6) });
    s1.root.visible = s2.root.visible = lt > 1.7;
    gun.root.visible = gun2.root.visible = lt > 1.7; gun.root.position.set(-2.0, 0.42, 3.4); gun.root.rotation.set(0, 0.5, 0); gun2.root.position.set(-1.1, 0.42, 4.0); gun2.root.rotation.set(0, 0.2, 0); gun.flash.visible = gun2.flash.visible = false;
    ammo.visible = t > wt('arrive', 'ten') - 0.05; ammo.position.set(4.2, 0, 3.2); const ad = clamp((t - wt('arrive', 'ten') + 0.05) / 0.2); ammo.scale.set(1, lerp(1.4, 1, ease(ad)), 1);
    return { cam: L.camAt([{ t: 0, p: [-8, 3.0, 14], l: [-10, 1.8, 0], fov: 42 }, { t: 1.6, p: [-1.5, 3.4, 11], l: [-1.2, 2.6, 0], fov: 40 }, { t: Math.max(1.7, (wq('arrive', 'two') ?? BT('arrive') + 1.7) - BT('arrive')), p: [-1.2, 3.2, 10.5], l: [-1.0, 2.4, 0.5], fov: 38 }, { t: Math.max(1.9, wt('arrive', 'soldiers') - BT('arrive') + 0.3), p: [0.3, 2.0, 9.4], l: [0.4, 1.4, 2.6], fov: 40 }, { t: Math.max(2.2, wt('arrive', 'ten') - BT('arrive')), p: [2.4, 2.4, 10.4], l: [2.4, 1.2, 3], fov: 42 }, { t: 5, p: [3.0, 2.4, 9.8], l: [3.0, 1.1, 3], fov: 41 }], lt), sun: v3(0, 0, 2) };
  });

  // S5 "How hard can it be? They're birds." — smug Major
  shot('smug', 'day', (t, lt) => {
    place(major, 0, 0, 0.15, { expr: 'smug', talk: talking(t, 'smug'), blink: blink(t, 7), armR: [-0.4 - (t > wt('smug', 'birds') ? 0.9 : 0), -0.6], armL: [0.2, 0.2], headRoll: -0.08, look: [0.3, 0] });
    placeEmu(heroes[1], -2.6, -6 + lt * 1.4, 0.0, { phase: lt * 1.4, run: 0.25, blink: blink(t, 8), look: [0.6, 0], expr: 'neutral', headYaw: 0.5 });
    return { cam: L.camAt([{ t: 0, p: [0.7, 2.3, 3.6], l: [0, 2.05, 0], fov: 38, roll: 3 }, { t: 2.1, p: [0.55, 2.25, 2.9], l: [-0.2, 2.05, 0], fov: 38, roll: 3 }], lt), sun: v3(0, 0, 0) };
  });

  // S6 the first flock just jogs away, out of range
  const flock6 = []; { const rr = rng(66); for (let i = 0; i < 26; i++) flock6.push([(rr() - 0.5) * 14, -20 - rr() * 9, rr()]); }
  const tSpot = wt('flee', 'spots'), tJog = wt('flee', 'jogs') - 0.2, tFire6 = wt('flee', 'out') - 0.25;
  if (has('flee')) { hitSpots(tFire6, tFire6 + 0.9, v3(0, 0, -14), 4, 10, 61); sfx(tFire6, 'mg_burst', 0.8); }
  shot('flee', 'day', (t, lt) => {
    place(s1, 0.6, 0, Math.PI, { expr: 'determined', y: 0, lean: 0.15, armL: [-1.35, 0.25], armR: [-1.35, -0.25], blink: 0, look: [0, -0.4] });
    gun.root.visible = true; gun.root.position.set(0.6, 1.5, -1.0); gun.tri.visible = true; gun.root.rotation.set(0, Math.PI, 0); gun.flash.visible = firing(t, tFire6, tFire6 + 0.9);
    flock6.forEach(([x, z, s], i) => { const run = clamp((t - tJog - s * 0.3) / 0.3) * 0.7; const d = Math.max(0, t - tJog - s * 0.3) * 7; const turn = clamp((t - tJog - s * 0.3) / 0.35) * Math.PI;
      placeEmu(heroes[i % 26], x, z - d, turn, { phase: t * 1.6 + s, run, peck: t < tSpot ? 0.6 + 0.4 * Math.sin(t * 4 + s * 8) : 0, look: [0, 0], expr: t > tSpot && t < tJog ? 'shocked' : 'neutral', blink: blink(t, i) }); });
    return { cam: L.camAt([{ t: 0, p: [2.0, 2.7, 3.8], l: [0, 1.2, -24], fov: 34 }, { t: 3.3, p: [1.7, 2.6, 3.1], l: [0, 1.4, -34], fov: 30 }], lt), sun: v3(0, 0, -25) };
  });

  // S7 a thousand emus at the watering hole. Perfect shot.
  const pondEmus = []; { const rr = rng(88); for (let i = 0; i < 170; i++) { const a = rr() * 6.28, d = 12 + rr() * 14; pondEmus.push([-90 + Math.cos(a) * d, -40 + Math.sin(a) * d, a, rr()]); } }
  const tPerfect = wt('pond', 'perfect') - 0.1;
  shot('pond', 'day', (t, lt) => {
    pondEmus.forEach(([x, z, a, s], i) => placeEmu(i < 20 ? heroes[i] : crowd[i - 20], x, z, -Math.PI / 2 - a, { peck: 0.55 + 0.45 * Math.sin(t * 3 + s * 9), blink: blink(t, i) }));
    if (t > tPerfect) {
      place(s2, -90, 6, Math.PI, { expr: 'happy', y: 0, lean: 0.15, armL: [-1.35, 0.25], armR: [-1.35, -0.25], blink: blink(t, 3), look: [0, -0.4] });
      gun.root.visible = true; gun.root.position.set(-90, 1.5, 5.0); gun.tri.visible = true; gun.root.rotation.set(0, Math.PI, 0); gun.flash.visible = false;
      return { cam: L.camAt([{ t: 0, p: [-91.4, 2.6, 9.6], l: [-90, 1.2, -30], fov: 34, roll: -4 }, { t: 1.2, p: [-91.1, 2.5, 8.9], l: [-90, 1.2, -30], fov: 32, roll: -4 }], t - tPerfect), sun: v3(-90, 0, -10) };
    }
    return { cam: L.camAt([{ t: 0, p: [-62, 44, 18], l: [-90, 0, -40], fov: 44 }, { t: tPerfect - BT('pond'), p: [-74, 14, -6], l: [-92, 1, -42], fov: 42 }], lt), sun: v3(-90, 0, -40), shadowR: 50 };
  });

  // S8 "The gun jams."
  const tJam = wt('jam', 'jam') - 0.1;
  if (has('jam')) { sfx(BT('jam') - 0.12, 'mg_click', 1); sfx(tJam, 'jam_clunk', 1); }
  if (has('jam')) puffs.burst(tJam, v3(-90, 0.75, 5.0), { n: 7, col: 0x555555, size: 0.5, spread: 0.2, life: 1.0, rise: 0.8, seed: 8 });
  shot('jam', 'day', (t, lt) => {
    pondEmus.forEach(([x, z, a, s], i) => { if (i < 30) placeEmu(i < 20 ? heroes[i] : crowd[i - 20], x, z, -Math.PI / 2 - a, { peck: t > tJam + 0.2 ? 0 : 0.6, expr: 'neutral', look: [0, 0], blink: blink(t, i) }); });
    place(s2, -90, 6, Math.PI, { expr: t > tJam ? 'shocked' : 'determined', y: 0, lean: 0.15, armL: [-1.35, 0.25], armR: [-1.35, -0.25], blink: 0, look: [0, -0.4] });
    gun.root.visible = true; gun.root.position.set(-90, 1.5, 5.0); gun.tri.visible = true; gun.root.rotation.set(0, Math.PI, 0); gun.flash.visible = false;
    return { cam: L.camAt([{ t: 0, p: [-88.0, 1.9, 2.2], l: [-90.0, 1.7, 5.6], fov: 38, roll: 6 }, { t: 1.1, p: [-88.2, 1.9, 2.5], l: [-90.0, 1.7, 5.6], fov: 35, roll: 6 }], lt), shake: t > tJam && t < tJam + 0.2 ? 1 : 0, sun: v3(-90, 0, 4) };
  });

  // S9 bolt the gun onto a truck and give chase
  const chaseT0 = has('truck') ? BT('truck') : (has('chase') ? BT('chase') : 0); const chaseT1 = has('split') ? BT('split') : 999;
  const truckX = t => (t - chaseT0) * 13.4;
  if (has('truck') || has('chase')) sfx(chaseT0, 'truck_chase', 1);
  const chaseEmus = []; { const rr = rng(99); for (let i = 0; i < 14; i++) chaseEmus.push([rr() * 14 + 18, (rr() - 0.5) * 12, rr()]); }
  const chase = (t, lt, bumpy) => {
    const x = truckX(t); truck.root.visible = true; truck.root.position.set(x, 0, 60); truck.root.rotation.set(0, Math.PI / 2, 0);
    const b = bumpy ? 1 : 0.3; truck.body.position.y = Math.abs(Math.sin(t * 9)) * 0.18 * b; truck.body.rotation.x = Math.sin(t * 7.3) * 0.05 * b; truck.body.rotation.z = Math.sin(t * 5.1) * 0.06 * b;
    truck.wheels.forEach(w => w.rotation.x = -x * 1.8);
    gun.root.visible = true; gun.flash.visible = bumpy && firing(t, tBumpy, chaseT1 - 0.2, 3);
    // gun + gunner ride on the truck bed (truck local: bed at z -1.6, y 1.2)
    const by = truck.body.position.y; gun.root.position.set(x - 1.0, 2.55 + by, 60); gun.root.rotation.set(bumpy ? Math.sin(t * 11) * 0.25 + 0.1 : 0, Math.PI / 2 + (bumpy ? Math.sin(t * 8) * 0.25 : 0), 0);
    place(s1, x - 2.4, 60, Math.PI / 2, { y: 1.2 + by * 1.4, expr: bumpy ? 'shocked' : 'determined', armL: [-1.4, 0.2], armR: [-1.4, -0.2], lean: bumpy ? Math.sin(t * 9) * 0.25 : 0.15, blink: 0, headRoll: bumpy ? Math.sin(t * 7) * 0.2 : 0 });
    place(major, x + 0.6, 60.5, Math.PI / 2, { y: 0.5 + by, expr: bumpy ? 'worried' : 'angry', blink: blink(t, 4) }); major.root.visible = !bumpy;
    // emus: start ahead, pull away at 13.4 vs truck ~10 when bumpy
    const ev = []; chaseEmus.forEach(([dx, dz, s], i) => { const lead = dx + Math.max(0, t - chaseT0) * (bumpy ? 6 : 1.5); const ex = x + lead; placeEmu(heroes[i], ex, 60 + dz, Math.PI / 2 + Math.sin(t * 2 + s * 5) * 0.15, { phase: t * 3.2 + s, run: 1, blink: blink(t, i), expr: 'happy', look: [0, 0] }); ev.push(ex); });
    return x;
  };
  shot('truck', 'day', (t, lt) => {
    const x = chase(t, lt, false);
    puffs.burst(t, v3(x - 3, 0.3, 60), { n: 1, size: 1.1, life: 1.0, rise: 0.6, seed: Math.floor(t * 30) });
    return { cam: L.camAt([{ t: 0, p: [x - 6, 2.8, 69], l: [x + 1, 2.0, 60], fov: 42 }, { t: 3, p: [x - 1, 1.8, 68], l: [x + 8, 2.0, 60], fov: 40 }], lt), sun: v3(x, 0, 60), shadowR: 40 };
  });
  const tThirty = wt('chase', 'thirty'), tBumpy = has('chase') ? (wq('chase', 'ride') ?? (BT('chase') + 0.6 * (LN[B.chase].t1 - BT('chase')))) - 0.2 : 999;
  shot('chase', 'day', (t, lt) => {
    const x = chase(t, lt, true);
    if (Math.floor(t * 30) % 2 === 0) puffs.burst(t, v3(x - 3, 0.3, 60), { n: 1, size: 1.2, life: 1.0, rise: 0.6, seed: Math.floor(t * 30) });
    const em = x + 25 + Math.max(0, t - chaseT0) * 6;
    if (t < tBumpy) return { cam: { p: v3(em + 9, 1.5, 67), l: v3(x + 6, 1.8, 60), fov: 40, roll: 3 }, shake: 0.3, sun: v3((x + em) / 2, 0, 60), shadowR: 40 };
    return { cam: { p: v3(x - 3.6, 5.6 + Math.sin(t * 9) * 0.25, 63.2), l: v3(x + 14, 1.6, 60), fov: 46, roll: Math.sin(t * 6) * 6 }, shake: 1.4, sun: v3(x + 8, 0, 60), shadowR: 35 };
  });

  // S11-12 "You see" — aerial, the flock splits into small groups each with a leader (dusk explainer light)
  const tShoot = wt('split', 'shoot', 'fired'), tSplit = wt('split', 'shoot', 'fired') + 0.45, tLeader = (wq('split', 'leader') ?? 999) - 0.3; const tTruck2 = has('split2') ? BT('split2') : tSplit + 2.5; const splitEnd = has('tally') ? BT('tally') : 999;
  const G = 11, flock = []; { const rr = rng(123); for (let i = 0; i < 132; i++) { const g = i % G; const a = rr() * 6.28, d = Math.sqrt(rr()) * 7; flock.push({ x: 200 + Math.cos(a) * d, z: 200 + Math.sin(a) * d, g, s: rr(), lead: i < G }); } }
  const gDir = Array.from({ length: G }, (_, g) => (g / G) * Math.PI * 2 + 0.3);
  if (has('split')) { puffs.burst(tShoot + 0.05, v3(200, 0.5, 200), { n: 20, size: 1.6, spread: 5, life: 1.0, rise: 2, seed: 9, col: 0xd8a070 }); sfx(tShoot, 'mg_burst', 0.7); sfx(tSplit, 'scatter', 0.9); }
  shot('split', 'dusk', (t, lt) => {
    field.visible = false;
    flock.forEach((b, i) => {
      const k = Math.max(0, t - tSplit), dir = gDir[b.g]; const dd = 19 * (1 - Math.exp(-k * 9 / 19)); const gx = 200 + Math.sin(dir) * dd, gz = 200 + Math.cos(dir) * dd;
      // members tighten behind their leader while the group moves
      const tight = clamp(k / 1.2); const lx = b.lead ? 0 : (b.x - 200) * (1 - tight) + Math.sin(i * 7.1) * 1.4 * tight - Math.sin(dir) * (2 + (i % 4) * 1.3) * tight;
      const lz = b.lead ? 0 : (b.z - 200) * (1 - tight) + Math.cos(i * 3.3) * 1.4 * tight - Math.cos(dir) * (2 + (i % 4) * 1.3) * tight;
      const x = k > 0 ? gx + lx : b.x, z = k > 0 ? gz + lz : b.z; const run = k > 0 ? 1 : 0;
      const e = i < 26 ? heroes[i] : crowd[i - 26];
      placeEmu(e, x, z, k > 0 ? dir : b.s * 6, { phase: t * 3 + b.s, run, peck: k > 0 ? 0 : (t < tShoot ? 0.5 + 0.5 * Math.sin(t * 3 + b.s * 9) : 0), blink: blink(t, i), expr: 'neutral' });
      if (b.lead && t > tLeader) { rings[b.g].visible = true; rings[b.g].position.set(x, 0.08, z); rings[b.g].scale.setScalar(1 + 0.15 * Math.sin(t * 8)); }
    });
    if (t > tTruck2) { // the lonely truck in the middle, turning in circles
      const a = (t - tTruck2) * 1.1; truck.root.visible = true; truck.root.position.set(200 + Math.cos(a) * 6, 0, 200 + Math.sin(a) * 6); truck.root.rotation.set(0, -a, 0); truck.body.position.y = 0; truck.body.rotation.set(0, 0, 0);
    }
    const s0 = BT('split'); const c = L.camAt([{ t: 0, p: [200, 26, 219], l: [200, 0, 199], fov: 40 }, { t: tSplit - s0, p: [200, 30, 221], l: [200, 0, 200], fov: 40 }, { t: tSplit - s0 + 3.5, p: [200, 46, 228], l: [200, 0, 200], fov: 42 }, { t: Math.max(tSplit - s0 + 4, splitEnd - s0), p: [200, 58, 233], l: [200, 0, 200], fov: 44 }], lt);
    return { cam: c, sun: v3(200, 0, 200), shadowR: 70 };
  });

  // S13 after a month: ten bullets per emu, the army goes home (golden)
  const tTen = wt('tally', 'ten') - 0.1, tHome = wt('tally', 'goes', 'went') - 0.3;
  if (has('tally')) { sfx(tTen, 'stamp', 1); sfx(tHome, 'truck_leave', 0.8); }
  shot('tally', 'golden', (t, lt) => {
    shells.visible = true; shells.position.set(0, 0, 0);
    const go = Math.max(0, t - tHome);
    truck.root.visible = true; truck.root.position.set(-5 - go * go * 3, 0, -3); truck.root.rotation.set(0, -Math.PI / 2, 0); truck.body.position.y = 0; truck.body.rotation.set(0, 0, 0); truck.wheels.forEach(w => w.rotation.x = go * 6);
    if (go === 0) { place(s1, 1.8, 1.4, -0.6, { expr: 'sad', blink: blink(t, 1), look: [-0.4, 0.5], headPitch: 0.25 }); place(s2, -1.6, 2.0, 0.5, { expr: 'sad', blink: blink(t, 2), look: [0.4, 0.5], headPitch: 0.3 }); }
    placeEmu(heroes[0], 8, -6, -0.8, { expr: 'smug', blink: blink(t, 3), look: [-0.6, 0] }); placeEmu(heroes[1], 10, -9, -0.9, { peck: 0.7 + 0.3 * Math.sin(t * 4) });
    return { cam: L.camAt([{ t: 0, p: [0.5, 3.6, 12.5], l: [0, 1.3, 0], fov: 44 }, { t: 4.1, p: [0.3, 3.2, 10.8], l: [0, 1.3, 0], fov: 44 }], lt), sun: v3(0, 0, 0) };
  });

  // S14 "faced machine guns like tanks" — hero emu in the Major's cap at sunset
  if (has('tank')) sfx(BT('tank'), 'hero_sting', 0.9);
  shot('tank', 'golden', (t, lt) => {
    const e = heroes[0]; placeEmu(e, 0, 0, 0.25, { expr: 'determined', blink: blink(t, 5), look: [0, 0], neckX: -0.08, headX: 0.1 });
    if (emuCap.parent !== e.headG) e.headG.add(emuCap);
    for (let i = 1; i < 6; i++) placeEmu(heroes[i], -6 + i * 2.4, -5 - (i % 2) * 2, 0.2, { expr: 'determined', blink: blink(t, i) });
    return { cam: L.camAt([{ t: 0, p: [0.9, 0.7, 4.8], l: [0, 2.0, 0], fov: 40, roll: -4 }, { t: 3, p: [0.6, 0.8, 3.7], l: [0, 2.1, 0], fov: 40, roll: -4 }], lt), sun: v3(0, 0, 0) };
  });

  // S15 the wheat — stubble, full emus
  if (has('end')) sfx(wt('end', 'finished'), 'burp', 1);
  shot('end', 'golden', (t, lt) => {
    L.setWheatHeight(field, 0.12);
    fieldEmus.slice(0, 60).forEach(([x, z, y, s], i) => placeEmu(i < 8 ? heroes[i] : crowd[i], i < 8 ? 2 + i * 2.6 : x, i < 8 ? -28 - (i % 3) * 2 : z, y, { y: -0.75, bob: 0, neckX: 0.2, blink: blink(t, i), expr: 'happy' }));
    const e = heroes[0]; placeEmu(e, 4, -25.5, 0.3, { y: -0.72, expr: 'happy', blink: blink(t, 1), headX: t > wt('end', 'finished') ? -0.4 : 0 });
    if (emuCap.parent !== e.headG) e.headG.add(emuCap);
    return { cam: L.camAt([{ t: 0, p: [4.7, 1.7, -22.4], l: [4, 1.4, -25.5], fov: 40 }, { t: 2.6, p: [6.5, 5, -14], l: [4, 0.6, -30], fov: 44 }], lt), sun: v3(4, 0, -30), shadowR: 45 };
  });

  // reset wheat for earlier shots
  const origWheat = () => L.setWheatHeight(field, 1);

  S.sort((a, b) => a.t0 - b.t0); S[0].t0 = -1; S.forEach((s, i) => s.t1 = i + 1 < S.length ? S[i + 1].t0 : TL.total + 0.1);
  let cur = -1;
  function frame(t) {
    const i = S.findIndex(s => t >= s.t0 && t < s.t1); const s = S[i < 0 ? S.length - 1 : i];
    if (i !== cur) { hideAll(); L.setLight(ctx, L.LIGHTS[s.light]); if (s !== S[S.length - 1]) origWheat(); cur = i; }
    for (const a of actors) a.root.visible = false; for (const e of allEmus) e.root.visible = false;
    truck.root.visible = gun.root.visible = gun2.root.visible = gunCrate.visible = ammo.visible = shells.visible = false; gun.tri.visible = false;
    const out = s.fn(t, t - s.t0, s);
    puffs.update(t);
    L.aimSun(ctx, out.sun || out.cam.l, out.shadowR || 25);
    L.applyCam(ctx.camera, out.cam, out.shake || 0, t);
    // overlays
    L.stamp('st1932', '1932', t < 1.4, 0.08, t);
    L.stamp('st30', '30<small>MPH</small>', has('chase') && t > tThirty && t < Math.min(tThirty + 1.6, chaseT1 - 0.05), tThirty, t);
    L.stamp('stten', '9,860 <small>BULLETS</small><br>986 <small>EMUS</small>', has('tally') && t > tTen && t < tHome + 0.6, tTen, t);
    L.captions(TL.words, t, new Set(['1932', 'MACHINE', 'GUNS', 'LOST', 'TWENTY', 'THOUSAND', 'JAMS', 'THIRTY', 'HUNDRED', 'TEN', 'TANKS', 'FINISHED', 'LEADER', 'SPLITS', 'SPLIT', 'JAMMED']));
  }
  return { frame, SFX };
}
