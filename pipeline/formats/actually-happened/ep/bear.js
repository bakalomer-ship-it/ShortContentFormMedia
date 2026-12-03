// Actually Happened — Ep3 "Wojtek, the Soldier Bear" (Polish II Corps, 1942–1944)
// New world vs ep1/ep2: desert army camp, a grey troop ship at a dock, the rocky Monte Cassino mountain, a zoo. New cast: a bear.
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

// ---------------------------------------------------------------- props
function groundPatch(x, z, size, base, cols, seed) {
  const tex = L.canvasTex(512, 512, (g, w, h) => L.speckle(g, w, h, base, cols, 1000, 3, 14, seed), { repeat: [size / 18, size / 18] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshToonMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; return m;
}
function sign(text, w = 4, h = 1.3, bg = '#f4ecd8', fg = '#2a2a2a') {
  const tex = L.canvasTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 12; g.strokeRect(8, 8, W - 16, H - 16);
    g.fillStyle = fg; g.font = `900 ${Math.round(H * 0.5)}px Cap, Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4); });
  const grp = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), [L.toon(0x6a4a2e), L.toon(0x6a4a2e), L.toon(0x6a4a2e), L.toon(0x6a4a2e), new THREE.MeshToonMaterial({ map: tex }), L.toon(0x6a4a2e)]);
  board.position.y = 2.2; board.castShadow = true; grp.add(board);
  for (const s of [-1, 1]) { const p = L.mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), 0x6a4a2e, { ink: 0.01 }); p.position.set(s * (w / 2 - 0.3), 1.1, -0.1); grp.add(p); }
  return grp;
}
function tent(seed) {
  const g = new THREE.Group(); const c = [0xb8a874, 0xa89a66, 0xc4b480][seed % 3];
  const t = L.mesh(new THREE.CylinderGeometry(0.01, 3.2, 3.2, 4), c, { ink: 0.04 }); t.rotation.y = Math.PI / 4; t.scale.set(1.4, 1, 1); t.position.y = 1.6; g.add(t);
  const door = L.mesh(new THREE.BoxGeometry(0.9, 1.4, 0.05), 0x5a4a30, { ink: 0 }); door.position.set(0, 0.7, 2.27); g.add(door);
  return g;
}
function palm(seed, s = 1) {
  const r = rng(seed), g = new THREE.Group();
  const trunk = L.mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 6 * s, 7), 0x8a6a44, { ink: 0.03 }); trunk.position.y = 3 * s; trunk.rotation.z = (r() - 0.5) * 0.25; g.add(trunk);
  for (let i = 0; i < 6; i++) { const f = L.mesh(new THREE.ConeGeometry(0.35 * s, 3.2 * s, 5), 0x4f8a3a, { ink: 0.02 }); f.position.set(0, 6 * s, 0); f.rotation.set(0, i * 1.05 + r(), 0); f.rotateZ(1.9); f.translateY(1.4 * s); g.add(f); }
  return g;
}
function rock(seed, s = 1, col = 0x8a8478) { const r = rng(seed); const m = L.mesh(new THREE.IcosahedronGeometry(s, 0), col, { ink: 0.04 }); m.scale.set(1 + r() * 0.5, 0.6 + r() * 0.5, 1 + r() * 0.4); m.rotation.y = r() * 6; m.position.y = s * 0.3; return m; }
function bottle() { const g = new THREE.Group(); const b = L.mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.42, 12), 0x6a3a14, { ink: 0.01 }); g.add(b);
  const n = L.mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.18, 10), 0x6a3a14, { ink: 0.01 }); n.position.y = 0.3; g.add(n);
  const lab = L.mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.16, 12), 0xf0e0b0, { ink: 0 }); g.add(lab); return g; }
function ship() {
  const g = new THREE.Group();
  const hull = L.mesh(new THREE.BoxGeometry(14, 7, 70), 0x6a7480, { ink: 0.08 }); hull.position.y = 2.5; g.add(hull);
  const stripe = L.mesh(new THREE.BoxGeometry(14.1, 0.6, 70.1), 0xb83a2e, { ink: 0 }); stripe.position.y = -0.6; g.add(stripe);
  const bridge = L.mesh(new THREE.BoxGeometry(10, 5, 12), 0xd8d4c8, { ink: 0.06 }); bridge.position.set(0, 8.5, -6); g.add(bridge);
  for (let i = 0; i < 6; i++) { const w = L.mesh(new THREE.BoxGeometry(10.1, 0.7, 1.2), 0x2a3a4a, { ink: 0 }); w.position.set(0, 9.6, -10.5 + i * 1.8); g.add(w); }
  const fun = L.mesh(new THREE.CylinderGeometry(1.6, 1.9, 6, 14), 0x2a2a2a, { ink: 0.04 }); fun.position.set(0, 13.5, -4); g.add(fun);
  const band = L.mesh(new THREE.CylinderGeometry(1.62, 1.62, 1.0, 14), 0xb83a2e, { ink: 0 }); band.position.set(0, 15, -4); g.add(band);
  for (let i = 0; i < 12; i++) { const p = L.mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 12), 0x1a2028, { ink: 0 }); p.rotation.z = Math.PI / 2; p.position.set(-7.05, 4.2, -28 + i * 5); g.add(p); }
  return g;
}
function mountain() {
  const g = new THREE.Group();
  const m = L.mesh(new THREE.ConeGeometry(55, 42, 9), 0x8c8676, { ink: 0.35, shadow: false }); m.position.y = 21; m.scale.z = 0.7; g.add(m);
  const top = L.mesh(new THREE.CylinderGeometry(11, 16, 6, 9), 0x8c8676, { ink: 0.2, shadow: false }); top.position.y = 40; g.add(top);
  const abbey = L.mesh(new THREE.BoxGeometry(18, 6, 9), 0xeae2d0, { ink: 0.15 }); abbey.position.y = 46; g.add(abbey);
  const roof = L.mesh(new THREE.BoxGeometry(18.4, 1, 9.4), 0xa8584a, { ink: 0.1 }); roof.position.y = 49.4; g.add(roof);
  const dome = L.mesh(new THREE.SphereGeometry(2.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xd8d0c0, { ink: 0.05 }); dome.position.set(4, 49.8, 0); g.add(dome);
  return g;
}
function cannon() { const g = new THREE.Group(); const b = L.mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.0, 14), 0x4a5a3a, { ink: 0.02 }); b.rotation.x = Math.PI / 2 - 0.5; b.position.set(0, 1.5, 0.6); g.add(b);
  const sh = L.mesh(new THREE.BoxGeometry(1.8, 1.2, 0.15), 0x5a6a44, { ink: 0.02 }); sh.position.set(0, 1.2, -0.2); g.add(sh);
  for (const s of [-1, 1]) { const w = L.mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.25, 16), 0x2a2a2a, { ink: 0.02 }); w.rotation.z = Math.PI / 2; w.position.set(s * 0.8, 0.6, 0); g.add(w); }
  const tr = L.mesh(new THREE.BoxGeometry(0.25, 0.25, 2.4), 0x4a5a3a, { ink: 0.02 }); tr.position.set(0, 0.35, -1.4); g.add(tr); return g; }

// ---------------------------------------------------------------- the bear
function bear() {
  const fur = 0x7a5030, tan = 0xc89a6a;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const legL = new THREE.Group(), legR = new THREE.Group();
  for (const [lg, x] of [[legL, -0.34], [legR, 0.34]]) { lg.position.set(x, 0.95, 0); const l = L.mesh(new THREE.CapsuleGeometry(0.24, 0.45, 6, 12), fur); l.position.y = -0.45; lg.add(l);
    const f = L.mesh(new THREE.SphereGeometry(0.27, 14, 10), fur, { ink: 0.015 }); f.scale.set(1, 0.55, 1.4); f.position.set(0, -0.88, 0.1); lg.add(f); body.add(lg); }
  const torso = L.mesh(new THREE.SphereGeometry(0.78, 28, 20), fur, { ink: 0.03 }); torso.scale.set(1, 1.2, 0.85); torso.position.y = 1.6; body.add(torso);
  const belly = L.mesh(new THREE.SphereGeometry(0.55, 24, 16), tan, { ink: 0 }); belly.scale.set(0.95, 1.15, 0.5); belly.position.set(0, 1.5, 0.45); body.add(belly);
  const armL = new THREE.Group(), armR = new THREE.Group();
  for (const [a, s] of [[armL, -1], [armR, 1]]) { a.position.set(s * 0.7, 2.15, 0.05); const u = L.mesh(new THREE.CapsuleGeometry(0.19, 0.6, 6, 12), fur); u.position.y = -0.42; a.add(u);
    const p = L.mesh(new THREE.SphereGeometry(0.22, 14, 10), fur, { ink: 0.015 }); p.position.y = -0.85; a.add(p); a.rotation.z = s * 0.25; body.add(a); }
  // corporal stripes on the right arm (hidden until the end)
  const stripes = new THREE.Group(); for (let k = 0; k < 2; k++) for (const s of [-1, 1]) { const b = L.mesh(new THREE.BoxGeometry(0.06, 0.05, 0.26), 0xffffff, { ink: 0, shadow: false }); b.position.set(0.19, -0.25 - k * 0.12, s * 0.07); b.rotation.x = s * 0.6; stripes.add(b); }
  stripes.visible = false; armR.add(stripes);
  const headG = new THREE.Group(); headG.position.y = 2.72; body.add(headG);
  const head = L.mesh(new THREE.SphereGeometry(0.52, 30, 22), fur, { ink: 0.025 }); headG.add(head);
  const muzzle = L.mesh(new THREE.SphereGeometry(0.25, 20, 14), tan, { ink: 0.012 }); muzzle.scale.set(1.1, 0.82, 1); muzzle.position.set(0, -0.16, 0.42); headG.add(muzzle);
  const nose = L.mesh(new THREE.SphereGeometry(0.085, 12, 8), 0x1a1210, { ink: 0 }); nose.scale.set(1.3, 0.9, 1); nose.position.set(0, -0.08, 0.66); headG.add(nose);
  for (const s of [-1, 1]) { const e = L.mesh(new THREE.SphereGeometry(0.17, 14, 10), fur, { ink: 0.015 }); e.position.set(s * 0.38, 0.4, -0.02); e.scale.z = 0.6; headG.add(e);
    const ei = L.mesh(new THREE.SphereGeometry(0.1, 10, 8), tan, { ink: 0 }); ei.position.set(s * 0.38, 0.4, 0.06); ei.scale.z = 0.4; headG.add(ei); }
  const face = L.faceCap(0.52, 256, { eyeGap: 0.2, eyeR: 0.075, mouthY: 0.93, lid: '#7a5030' }); headG.add(face);
  const cap = new THREE.Group(); { const c = L.mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.2, 26), 0x5a6a3a, { ink: 0.015 }); c.position.set(0, 0.5, -0.04); cap.add(c);
    const bnd = L.mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.1, 26), 0xb8202e, { ink: 0.01 }); bnd.position.set(0, 0.38, -0.02); cap.add(bnd);
    const pk = L.mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24, 1, false, -Math.PI / 2, Math.PI), 0x1a1a1a, { ink: 0.01 }); pk.position.set(0, 0.34, 0.24); pk.rotation.x = 0.25; cap.add(pk); }
  cap.visible = false; headG.add(cap);
  const bot = bottle(); bot.position.set(0, -0.9, 0.2); bot.rotation.x = 1.5; bot.visible = false; armR.add(bot);
  return { root, body, legL, legR, armL, armR, headG, face, cap, stripes, bot };
}
function poseBear(b, o = {}) {
  const ph = o.walk;
  if (ph != null) { const s = Math.sin(ph * Math.PI * 2); b.legL.rotation.x = s * 0.45; b.legR.rotation.x = -s * 0.45; b.body.position.y = Math.abs(Math.cos(ph * Math.PI * 2)) * 0.07; }
  else { b.legL.rotation.x = b.legR.rotation.x = o.sit ? -1.45 : 0; b.body.position.y = (o.sit ? -0.62 : 0) + (o.bob || 0); }
  b.armL.rotation.x = o.armL ? o.armL[0] : 0; b.armL.rotation.z = -0.25 + (o.armL ? -(o.armL[1] || 0) : 0);
  b.armR.rotation.x = o.armR ? o.armR[0] : 0; b.armR.rotation.z = 0.25 + (o.armR ? (o.armR[1] || 0) : 0);
  b.body.rotation.x = o.lean || 0; b.body.rotation.z = o.roll || 0;
  b.headG.rotation.y = o.headYaw || 0; b.headG.rotation.x = o.headPitch || 0; b.headG.rotation.z = o.headRoll || 0;
  b.cap.visible = !!o.cap; b.stripes.visible = !!o.stripes; b.bot.visible = !!o.beer;
  b.face.userData.set({ expr: o.expr || 'happy', blink: o.blink || 0, look: o.look || [0, 0], talk: o.talk || 0 });
}

// ---------------------------------------------------------------- episode
export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  const talking = (t, b) => { const w = TL.words.find(o => o.line === B[b] && t >= o.t0 && t < o.t1); return w ? 0.35 + 0.65 * Math.abs(Math.sin((t - w.t0) / (w.t1 - w.t0) * Math.PI)) : 0; };
  L.LIGHTS.desert = { top: 0x4a90d8, hor: 0xf2dcb0, fog: [90, 520], sunPos: [0.45, 0.8, 0.55], sunCol: 0xfff0d0, sunI: 2.8, hemiSky: 0xd0e4ff, hemiGround: 0xc89a5a, hemiI: 1.05, exposure: 1.0 };
  L.LIGHTS.harbor = { top: 0x5a8ac8, hor: 0xdfe6ea, fog: [80, 480], sunPos: [-0.5, 0.65, 0.6], sunCol: 0xfff4e4, sunI: 2.5, hemiSky: 0xc8daf0, hemiGround: 0x6a6a6a, hemiI: 1.2, exposure: 1.02 };
  L.LIGHTS.battle = { top: 0x6a7488, hor: 0xd8c8b0, fog: [70, 420], sunPos: [0.6, 0.5, 0.6], sunCol: 0xffd8a8, sunI: 2.6, hemiSky: 0xb8c0d0, hemiGround: 0x6a5a4a, hemiI: 1.25, exposure: 1.02 };
  L.LIGHTS.zoo = { top: 0x4a88d8, hor: 0xd8eaf2, fog: [80, 520], sunPos: [0.4, 0.7, 0.6], sunCol: 0xfff2dc, sunI: 2.6, hemiSky: 0xc8e0ff, hemiGround: 0x5a7a3a, hemiI: 1.15, exposure: 1.0 };

  // sets, far apart: camp x=0, dock x=400, Cassino x=800, zoo x=1200
  const DX = 400, CX = 800, ZX = 1200;
  scene.add(groundPatch(0, 0, 380, '#e2c088', ['#d4b078', '#ecd09a', '#c8a26a', '#f0d8a8'], 4));
  const r = rng(31);
  for (let i = 0; i < 10; i++) { const t = tent(i); t.position.set(-16 + (i % 5) * 8 + (r() - 0.5) * 2, 0, -14 - Math.floor(i / 5) * 9); t.rotation.y = (r() - 0.5) * 0.4; scene.add(t); }
  for (let i = 0; i < 16; i++) { const x = (r() - 0.5) * 140, z = -30 - r() * 120; const p = palm(i, 0.8 + r() * 0.5); p.position.set(x, 0, z); scene.add(p); }
  for (let i = 0; i < 6; i++) { const c = L.crate('ARMY', 1.2, 0.9, 0.9); c.position.set(6 + (i % 3) * 1.3, Math.floor(i / 3) * 0.9, -4 - (i % 2) * 0.4); scene.add(c); }
  { const fl = new THREE.Group(); const pole = L.mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 8), 0xd8d0c0, { ink: 0.01 }); pole.position.y = 3.5; fl.add(pole);
    const tex = L.canvasTex(256, 160, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H / 2); g.fillStyle = '#dc143c'; g.fillRect(0, H / 2, W, H / 2); });
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5, 10, 1), new THREE.MeshToonMaterial({ map: tex, side: THREE.DoubleSide })); cloth.position.set(1.2, 6.2, 0); fl.add(cloth);
    const base = cloth.geometry.attributes.position.array.slice(); fl.userData.wave = (t) => { const a = cloth.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3]; a.setZ(i, Math.sin(x * 2.4 - t * 7) * 0.12 * (x + 1.2)); } a.needsUpdate = true; };
    fl.position.set(-6, 0, -6); scene.add(fl); var polFlag = fl; }
  // dock
  const sea = groundPatch(DX, -150, 600, '#3a80b0', ['#4a90c0', '#2e70a0', '#5aa0d0'], 13); sea.position.y = -0.4; scene.add(sea);
  const dock = groundPatch(DX, 20, 60, '#a88a5e', ['#9a7c52', '#b89a6a', '#8a6e48'], 17); dock.scale.set(1, 0.6, 1); dock.position.y = 0.01; scene.add(dock);
  const S1 = ship(); S1.position.set(DX + 12, 0, -10); scene.add(S1);
  const plank = L.mesh(new THREE.BoxGeometry(1.8, 0.15, 9), 0x8a6a44, { ink: 0.02 }); plank.position.set(DX + 3.4, 2.2, 0.5); plank.rotation.set(0, Math.PI / 2, 0.5); /* plank removed: blocked the dock shots */
  const noSign = sign('NO ANIMALS', 4.2, 1.2, '#ffffff', '#c8202e'); noSign.position.set(DX - 0.3, 0, -2.2); noSign.rotation.y = 0; scene.add(noSign);
  for (let i = 0; i < 4; i++) { const c = L.crate('ARMY', 1.2, 0.9, 0.9); c.position.set(DX - 8 + i * 1.3, 0, -6); scene.add(c); }
  // Monte Cassino
  scene.add(groundPatch(CX, 0, 380, '#9a8a6a', ['#8a7a5a', '#a89878', '#7a6a4a', '#b0a080'], 23));
  const M = mountain(); M.position.set(CX + 10, 0, -130); scene.add(M);
  for (let i = 0; i < 40; i++) { const x = CX + (r() - 0.5) * 120, z = -10 - r() * 90; if (Math.abs(x - CX) < 6 && z > -40) continue; const k = rock(i, 0.8 + r() * 2.5); k.position.set(x, 0, z); scene.add(k); }
  const guns = Array.from({ length: 2 }, (_, i) => { const c = cannon(); c.position.set(CX + (i ? 9 : -9), 0, -16 - i * 4); c.rotation.y = Math.PI + (i ? 0.3 : -0.3); scene.add(c); return c; });
  const shellCrates = Array.from({ length: 5 }, (_, i) => { const c = L.crate('SHELLS', 1.3, 0.8, 0.8); c.position.set(CX - 4.5 + (i % 3) * 1.4, Math.floor(i / 3) * 0.8, -12); scene.add(c); return c; });
  const carry = L.crate('SHELLS', 1.4, 0.85, 0.85); scene.add(carry);
  // zoo
  scene.add(groundPatch(ZX, 0, 380, '#6f9a4a', ['#5e8a3e', '#82aa58', '#4f7a36', '#93b866'], 37));
  for (let i = 0; i < 24; i++) { const b = L.mesh(new THREE.CylinderGeometry(0.07, 0.07, 4, 6), 0x3a3a3a, { ink: 0.01 }); b.position.set(ZX - 8 + i * 0.7, 2, -5); scene.add(b); }
  { const rail = L.mesh(new THREE.BoxGeometry(17, 0.2, 0.2), 0x3a3a3a, { ink: 0 }); rail.position.set(ZX, 3.9, -5); scene.add(rail); }
  const zooSign = sign('EDINBURGH ZOO', 4.2, 0.95, '#2e5a3a', '#ffffff'); zooSign.position.set(ZX - 0.3, 2.4, -4.7); scene.add(zooSign);
  for (let i = 0; i < 6; i++) { const t = L.tree(i + 40, 1); t.position.set(ZX - 25 + i * 10, 0, -20 - (i % 2) * 8); scene.add(t); }
  for (let i = 0; i < 5; i++) { const k = rock(i + 90, 0.8, 0x9a9488); k.position.set(ZX - 6 + i * 3, 0, -3.5); scene.add(k); }

  // cast
  const W = bear(); scene.add(W.root);
  const uni = { shirt: 0x8a7e50, pants: 0x7a6e46, hat: 'cap', hatCol: 0x5a6a3a };
  const sarge = L.human({ ...uni, skin: 0xf0b48a, moustache: '#5a3a22', belly: 1.1 });
  const pals = Array.from({ length: 6 }, (_, i) => L.human({ ...uni, skin: [0xf0b48a, 0xe8a882, 0xf4c0a0][i % 3], moustache: i === 2 ? '#8a5a30' : null }));
  const officer = L.human({ shirt: 0x1a2240, pants: 0x1a2240, hat: 'cap', hatCol: 0x111622, skin: 0xf2c2a8, moustache: '#e8e8e8', belly: 1.1 });
  const actors = [sarge, officer, ...pals];
  for (const h of actors) { scene.add(h.root); h.root.visible = false; }
  const puffs = new L.Puffs(scene, 140);

  const place = (h, x, z, yaw, pose = {}) => { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(0, yaw, pose.rz || 0); L.poseHuman(h, pose); };
  const placeBear = (x, z, yaw, o = {}) => { W.root.visible = true; W.root.position.set(x, o.y || 0, z); W.root.rotation.set(0, yaw, 0); W.root.scale.setScalar(o.scale || 1); poseBear(W, o); };
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  function hideAll() { for (const a of actors) a.root.visible = false; W.root.visible = false; carry.visible = false; }
  const S = []; const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };
  const salute = [-2.35, -0.75];

  // S0 HOOK — conflict at frame 0: the sergeant yells nose-to-nose at a bear standing in the line-up; on "bear" he salutes
  const tBear = wt('hook', 'bear');
  sfx(0, 'drums', 0.9); sfx(0.03, 'growl', 0.9); if (has('hook')) sfx(tBear - 0.04, 'stamp', 0.8);
  shot('hook', 'desert', (t, lt) => {
    const yell = 0.5 + 0.5 * Math.sin(t * 15);
    place(sarge, 1.0, 1.7, Math.PI + 0.55, { expr: 'angry', talk: t < tBear ? yell : 0, blink: 0, armR: [-1.4, -0.1], armL: [0, 0], lean: 0.14, look: [0, 0.2] });
    placeBear(0, 0, 0, { expr: t > tBear ? 'smug' : 'shocked', blink: blink(t, 2), armR: t > tBear ? salute : [0, 0], armL: [0, 0], headPitch: -0.08, cap: false });
    pals.slice(0, 4).forEach((h, i) => place(h, (i < 2 ? -1.9 - i * 1.7 : 2.0 + (i - 2) * 1.7), -1.6, 0, { expr: i % 2 ? 'shocked' : 'happy', blink: blink(t, i + 3), armR: t > tBear + 0.15 ? salute : [0, 0], look: [i < 2 ? 0.5 : -0.5, 0] }));
    polFlag.userData.wave(t);
    const c = L.camAt([{ t: 0, p: [-2.2, 2.8, 7.2], l: [0.6, 2.3, 0.8], fov: 42, roll: 3 }, { t: tBear, p: [-1.9, 2.8, 6.6], l: [0.55, 2.35, 0.8], fov: 40, roll: -2 }, { t: tBear + 0.4, p: [-2.0, 2.8, 8.4], l: [0.5, 2.1, 0.4], fov: 44, roll: 0 }, { t: 4, p: [-2.0, 2.8, 8.8], l: [0.5, 2.1, 0.4], fov: 44 }], lt);
    return { cam: c, shake: t > tBear - 0.05 && t < tBear + 0.22 ? 1 : 0, sun: v3(0, 0, 0) };
  });

  // S1 the cub: tiny bear sits in the sand, soldiers lean over it
  const t1942 = wt('cub', '1942', 'nineteen'), tName = wt('cub', 'wojtek', 'voytek', 'named');
  if (has('cub')) { sfx(BT('cub') + 0.1, 'harp', 0.6); sfx(t1942, 'stamp', 0.7); sfx(tName, 'stamp', 0.9); }
  shot('cub', 'desert', (t, lt) => {
    placeBear(0, 0.3, 0.15, { scale: 0.42, sit: true, expr: 'happy', blink: blink(t, 1), armL: [-0.7, 0.2], armR: [-0.9 + 0.3 * Math.sin(t * 6), -0.1], headPitch: -0.15, headRoll: 0.15 * Math.sin(t * 3) });
    place(pals[0], -1.5, -0.4, 0.75, { expr: 'happy', blink: blink(t, 2), lean: 0.35, headPitch: 0.45, armR: [-1.0, 0], look: [0, -0.6] });
    place(pals[1], 1.6, -0.3, -0.8, { expr: 'happy', blink: blink(t, 3), lean: 0.3, headPitch: 0.45, armL: [-0.9, 0], look: [0, -0.6] });
    place(pals[2], 0.2, -1.8, 0.05, { expr: 'happy', blink: blink(t, 4), lean: 0.25, headPitch: 0.5, look: [0, -0.6] });
    return { cam: L.camAt([{ t: 0, p: [0.4, 1.3, 4.6], l: [0, 0.9, 0], fov: 40 }, { t: 3.2, p: [0.3, 1.1, 3.6], l: [0, 0.8, 0], fov: 40 }], lt), sun: v3(0, 0, 0) };
  });

  // S2 beer, then wrestling
  const tWr = wt('beer', 'wrestled', 'he') ; const tWr2 = wq('beer', 'wrestled') ?? (has('beer') ? BT('beer') + 1.0 : -99);
  if (has('beer')) { sfx(BT('beer') + 0.05, 'clink', 1); sfx(tWr2 - 0.35, 'burp', 0.8); sfx(tWr2 + 0.05, 'growl', 0.8); sfx(tWr2 + 0.65, 'ammo_thud', 0.9); }
  shot('beer', 'desert', (t, lt) => {
    if (t < tWr2) {
      const sip = clamp((t - BT('beer')) / 0.35);
      placeBear(0, 0, 0.25, { expr: 'happy', blink: 1, beer: true, armR: [lerp(-1.2, -2.25, ease(sip)), -0.55], armL: [-0.4, 0.1], headPitch: -0.35 * ease(sip) });
      place(pals[3], 2.0, 0.4, -1.0, { expr: 'shocked', blink: blink(t, 2), look: [-0.5, 0], armR: [-1.2, 0] });
      return { cam: L.camAt([{ t: 0, p: [0.6, 2.6, 4.8], l: [0.1, 2.5, 0], fov: 40 }, { t: 1.2, p: [0.5, 2.6, 4.2], l: [0.1, 2.55, 0], fov: 40 }], t - BT('beer')), sun: v3(0, 0, 0) };
    }
    const u = t - tWr2; const flip = clamp((u - 0.55) / 0.25);
    placeBear(-1.0, 0, 1.3, { expr: 'smug', blink: blink(t, 1), armL: [-1.5, -0.1], armR: [-1.5, 0.1], lean: 0.25, bob: Math.abs(Math.sin(u * 9)) * 0.06 });
    place(pals[3], 0.85 + flip * 0.5, 0, -1.5, { expr: flip > 0 ? 'shocked' : 'determined', blink: 0, armL: [-1.5, 0.1], armR: [-1.5, -0.1], lean: 0.3 - flip * 0.3, rz: flip * 1.5, y: flip * 0.35 });
    if (u > 0.6 && u < 0.7) puffs.burst(tWr2 + 0.62, v3(1.6, 0.2, 0), { n: 8, col: 0xe8d0a0, size: 1.1, spread: 1.2, life: 0.8, rise: 0.6, seed: 5 });
    place(pals[0], -1.0, -3.2, 0.2, { expr: 'happy', talk: 0.5 + 0.5 * Math.sin(t * 12), blink: blink(t, 4), armL: [-2.6, 0.3], armR: [-2.6, -0.3] });
    place(pals[1], 2.4, -3.0, -0.3, { expr: 'happy', talk: 0.5 + 0.5 * Math.cos(t * 12), blink: blink(t, 5), armR: [-2.6, -0.3] });
    return { cam: L.camAt([{ t: 0, p: [0.2, 2.3, 7.8], l: [0.1, 1.6, 0], fov: 44 }, { t: 1.6, p: [0.2, 2.1, 7.0], l: [0.2, 1.5, 0], fov: 44 }], u), shake: u > 0.6 && u < 0.8 ? 1.2 : 0, sun: v3(0, 0, 0) };
  });

  // S3 the ship: naval officer blocks the gangplank under a NO ANIMALS sign
  const tNo = wt('ship', 'no'); if (has('ship')) { sfx(tNo, 'stamp', 1); }
  shot('ship', 'harbor', (t, lt) => {
    const shake = t > tNo ? Math.sin((t - tNo) * 14) * 0.4 * Math.max(0, 1 - (t - tNo) * 0.8) : 0;
    place(officer, DX + 1.6, 1.2, -1.2, { expr: t > tNo ? 'angry' : 'smug', talk: talking(t, 'ship') * 0.8, blink: blink(t, 4), armR: t > tNo - 0.2 ? [-1.6, 0.15] : [0, 0], headYaw: shake });
    placeBear(DX - 1.8, 2.4, 0.95, { expr: t > tNo ? 'sad' : 'happy', blink: blink(t, 2), armL: [0, 0], armR: [0, 0], look: [0.5, 0] });
    place(pals[2], DX - 3.4, 3.4, 0.9, { expr: 'worried', blink: blink(t, 6), look: [0.5, 0] });
    return { cam: L.camAt([{ t: 0, p: [DX - 0.2, 3.3, 13.0], l: [DX - 0.1, 2.3, 0.5], fov: 44 }, { t: 3, p: [DX - 0.1, 3.2, 11.8], l: [DX - 0.1, 2.3, 0.8], fov: 44 }], lt), sun: v3(DX, 0, 0), shadowR: 30 };
  });

  // S4 so they made him a private: cap goes on, he salutes, the officer salutes back
  const tPriv = wt('private', 'private'); if (has('private')) { sfx(tPriv, 'stamp', 1); sfx(tPriv + 0.15, 'drums', 0.6); }
  shot('private', 'harbor', (t, lt) => {
    const on = t > tPriv - 0.3;
    placeBear(DX - 0.6, 1.8, 0.25, { cap: on, expr: on ? 'smug' : 'worried', blink: blink(t, 1), armR: on ? salute : [0, 0], bob: on ? 0 : Math.sin(t * 8) * 0.02 });
    place(officer, DX + 2.2, 0.6, -1.0, { expr: on ? 'shocked' : 'neutral', blink: blink(t, 3), armR: t > tPriv + 0.35 ? salute : [0, 0], look: [-0.5, 0] });
    return { cam: L.camAt([{ t: 0, p: [DX + 0.6, 3.0, 11.4], l: [DX + 0.6, 2.3, 1.2], fov: 42 }, { t: 2.2, p: [DX + 0.6, 3.0, 10.6], l: [DX + 0.6, 2.4, 1.2], fov: 42 }], lt), sun: v3(DX, 0, 0) };
  });

  // S5 Monte Cassino: the bear walks toward camera carrying a crate of shells overhead, guns fire, the abbey on the mountain behind
  const tCas = wt('cassino', 'monte', 'cassino'), tShell = wt('cassino', 'shells', 'artillery');
  if (has('cassino')) { sfx(BT('cassino') + 0.1, 'cannon', 0.8); sfx(tShell, 'cannon', 1); sfx(tShell + 0.5, 'ammo_thud', 0.6); for (const [k, tt] of [[0, BT('cassino') + 0.1], [1, tShell]]) puffs.burst(tt, v3(CX + (k ? 9 : -9), 2.2, -18.5 - k * 4), { n: 8, col: 0xf0ece4, size: 2.2, spread: 1.4, life: 1.4, rise: 1.6, seed: 70 + k }); }
  shot('cassino', 'battle', (t, lt) => {
    const z = -20 + lt * 3.2;
    placeBear(CX, z, 0, { cap: true, walk: t * 1.6, expr: 'determined', blink: blink(t, 2), armL: [-2.95, 0.15], armR: [-2.95, -0.15] });
    carry.visible = true; carry.position.set(CX, 3.55 + W.body.position.y, z + 0.1); carry.rotation.set(0, 0, 0);
    place(pals[4], CX - 3.2, z - 2.5, 0, { walk: t * 1.6 + 0.3, expr: 'determined', blink: blink(t, 4), armL: [-2.9, 0.1], armR: [-2.9, -0.1] });
    return { cam: L.camAt([{ t: 0, p: [CX + 2.2, 2.0, z0cam(0)], l: [CX, 3.2, -24], fov: 46 }, { t: 3.4, p: [CX + 1.8, 2.2, z0cam(3.4)], l: [CX, 3.6, -30], fov: 46 }], lt), shake: (t > tShell && t < tShell + 0.25) || (lt < 0.25) ? 0.9 : 0, sun: v3(CX, 0, -20), shadowR: 30 };
    function z0cam(x) { return -11 + x * 3.2; }
  });

  // S6 payoff: retired corporal in a zoo, sitting, cap + stripes, happy; on "zoo" the camera pulls back to reveal the sign
  const tCpl = wt('end', 'corporal'), tZoo = wt('end', 'zoo');
  if (has('end')) { sfx(tCpl, 'stamp', 0.9); sfx(tZoo, 'harp', 1); sfx(tZoo + 0.3, 'growl', 0.5); }
  shot('end', 'zoo', (t, lt) => {
    placeBear(ZX + 0.8, -2.2, -0.15, { sit: true, cap: true, stripes: true, expr: 'happy', blink: blink(t, 5), armL: [-0.5, 0.1], armR: t > tCpl && t < tZoo ? salute : [-0.5, -0.1], headRoll: Math.sin(t * 2.2) * 0.08 });
    const pull = clamp((t - tZoo + 0.1) / 0.6);
    return { cam: L.camAt([{ t: 0, p: [ZX + 1.4, 2.0, 2.8], l: [ZX + 0.6, 1.8, -2.2], fov: 40 }, { t: Math.max(0.01, tZoo - BT('end') - 0.1), p: [ZX + 1.3, 2.0, 2.4], l: [ZX + 0.6, 1.9, -2.2], fov: 40 }, { t: tZoo - BT('end') + 0.6, p: [ZX - 0.2, 2.8, 7.6], l: [ZX - 0.3, 2.6, -3], fov: 44 }, { t: 4, p: [ZX - 0.2, 2.9, 8.2], l: [ZX - 0.3, 2.6, -3], fov: 44 }], lt), sun: v3(ZX, 0, -2) };
  });

  S.sort((a, b) => a.t0 - b.t0); S[0].t0 = -1; S.forEach((s, i) => s.t1 = i + 1 < S.length ? S[i + 1].t0 : TL.total + 0.1);
  let cur = -1;
  function frame(t) {
    const i = S.findIndex(s => t >= s.t0 && t < s.t1); const s = S[i < 0 ? S.length - 1 : i];
    if (i !== cur) { L.setLight(ctx, L.LIGHTS[s.light]); cur = i; }
    hideAll();
    const out = s.fn(t, t - s.t0, s);
    puffs.update(t);
    L.aimSun(ctx, out.sun || out.cam.l, out.shadowR || 25);
    L.applyCam(ctx.camera, out.cam, out.shake || 0, t);
    L.stamp('stww2', 'WW2', t < 1.6, 0, t);
    L.stamp('st1942', '1942', has('cub') && t >= t1942 && t < tName, t1942, t);
    L.stamp('stname', 'WOJTEK', has('cub') && t >= tName && t < BT('beer') - 0.05, tName, t);
    L.stamp('stno', 'NO <small>ANIMALS</small>', has('ship') && t >= tNo && t < BT('private') - 0.05, tNo, t);
    L.stamp('stpvt', '<small>PRIVATE</small><br>WOJTEK', has('private') && t >= tPriv && t < BT('cassino') - 0.05, tPriv, t);
    L.stamp('st1944', '1944', has('cassino') && t >= tCas && t < BT('end') - 0.05, tCas, t);
    L.stamp('stcpl', 'CORPORAL', has('end') && t >= tCpl && t < TL.total, tCpl, t);
    L.captions(TL.words, t, new Set(['BEAR', 'WOJTEK', '1942', 'BEER', 'WRESTLED', 'ANIMALS', 'PRIVATE', 'SHELLS', 'CASSINO', 'CORPORAL', 'ZOO', 'ARMY']));
  }
  return { frame, SFX };
}
