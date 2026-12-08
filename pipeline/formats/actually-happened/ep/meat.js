// Actually Happened — Ep8 "The Kentucky Meat Shower" (Bath County, 1876)
// New world vs ep1-7: 1876 Kentucky farmyard, soap kettle over a fire, raw meat raining from a clear sky, circling vultures.
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

function patch(x, z, w, d, base, cols, seed, rep = 12) {
  const tex = L.canvasTex(512, 512, (g, W, H) => L.speckle(g, W, H, base, cols, 900, 3, 12, seed), { repeat: [w / rep, d / rep] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); m.receiveShadow = true; return m;
}
const CHUNK_GEO = []; for (let k = 0; k < 4; k++) { const g = new THREE.IcosahedronGeometry(0.22, 0); const p = g.attributes.position, r = rng(70 + k);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + r() * 0.5), p.getY(i) * (0.55 + r() * 0.3), p.getZ(i) * (0.8 + r() * 0.5)); g.computeVertexNormals(); CHUNK_GEO.push(g); }
function chunk(k = 0, s = 1) {
  const g = new THREE.Group(); const m = L.mesh(CHUNK_GEO[k % 4], [0xb8262a, 0xa81e24, 0xc8343a][k % 3], { ink: 0.012 }); g.add(m);
  const fat = L.mesh(new THREE.SphereGeometry(0.07, 8, 6), 0xf4dcd0, { ink: 0, shadow: false }); fat.position.set(0.1, 0.06, 0.06); fat.scale.set(1.4, 0.6, 1); g.add(fat);
  g.scale.setScalar(s); return g;
}
function vulture() {
  const g = new THREE.Group(); const body = L.mesh(new THREE.SphereGeometry(0.6, 14, 10), 0x2a2622, { ink: 0.02 }); body.scale.set(0.8, 0.7, 1.5); g.add(body);
  const ruff = L.mesh(new THREE.SphereGeometry(0.34, 12, 8), 0x5a524a, { ink: 0.01 }); ruff.position.set(0, 0.1, 0.8); g.add(ruff);
  const head = L.mesh(new THREE.SphereGeometry(0.24, 14, 10), 0xc8403a, { ink: 0.015 }); head.position.set(0, 0.2, 1.15); g.add(head);
  const beak = L.mesh(new THREE.ConeGeometry(0.08, 0.3, 8), 0xe8dcc0, { ink: 0.01 }); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.16, 1.45); g.add(beak);
  for (const s of [-1, 1]) { const e = L.mesh(new THREE.SphereGeometry(0.05, 8, 6), 0x111111, { ink: 0, shadow: false }); e.position.set(s * 0.14, 0.3, 1.28); g.add(e); }
  const wings = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.4, 0.15, 0.1); g.add(w);
    const f = L.mesh(new THREE.BoxGeometry(2.0, 0.08, 1.1), 0x1e1a18, { ink: 0.015 }); f.position.x = s * 1.0; w.add(f);
    const tip = L.mesh(new THREE.BoxGeometry(1.0, 0.07, 0.8), 0x4a423a, { ink: 0.01 }); tip.position.x = s * 2.4; w.add(tip);
    for (let k = 0; k < 4; k++) { const q = L.mesh(new THREE.BoxGeometry(0.5, 0.05, 0.18), 0x4a423a, { ink: 0, shadow: false }); q.position.set(s * (3.0 + 0.1), 0, 0.35 - k * 0.24); q.rotation.y = s * (k - 1.5) * 0.18; w.add(q); }
    wings.push(w); }
  const tail = L.mesh(new THREE.BoxGeometry(0.8, 0.06, 0.7), 0x1e1a18, { ink: 0.01 }); tail.position.set(0, 0, -1.0); g.add(tail);
  return { root: g, wings };
}

export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  L.LIGHTS.clear = { top: 0x3a8ae8, hor: 0xd8ecff, fog: [80, 500], sunPos: [0.5, 0.8, 0.45], sunCol: 0xfff2d8, sunI: 2.9, hemiSky: 0xcfe4ff, hemiGround: 0x7a9a50, hemiI: 1.1, exposure: 1.0 };

  // ---- FARM (x=0): grass yard, cabin, rail fence, trees, soap kettle over a fire
  scene.add(L.ground(1600));
  scene.add(patch(0, 0, 80, 80, '#6aa84a', ['#5a9a3e', '#7ab85a', '#88c060'], 4, 8));
  scene.add(patch(0.6, 0.6, 5, 5, '#a88a5e', ['#98784e', '#b89a6e'], 6, 3));
  const cabin = L.house(); cabin.position.set(-1, 0, -11); scene.add(cabin);
  for (let i = 0; i < 18; i++) { const p = L.mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), 0x7a5a3a, { ink: 0.006, shadow: false }); p.position.set(-16 + i * 2, 0.6, -6); scene.add(p); }
  for (const y of [0.5, 1.0]) { const r = L.mesh(new THREE.BoxGeometry(34, 0.08, 0.08), 0x7a5a3a, { ink: 0, shadow: false }); r.position.set(1, y, -6); scene.add(r); }
  for (let i = 0; i < 12; i++) { const r = rng(i + 8); const tr = L.tree(i + 2, 1.1 + r() * 0.5); tr.position.set((i % 2 ? 1 : -1) * (10 + r() * 12), 0, -4 - r() * 26); scene.add(tr); }
  for (let i = 0; i < 4; i++) { const h = L.mesa(10 + i * 3, 3 + i, 8, 0x6a9a58); h.position.set(-30 + i * 20, 0, -60 - i * 6); scene.add(h); }
  const KX = 1.15, KZ = 0.45;
  const kettle = L.mesh(new THREE.SphereGeometry(0.62, 20, 14, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), 0x1c1c1e, { ink: 0.02 }); kettle.position.set(KX, 1.0, KZ); scene.add(kettle);
  const soap = L.mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.04, 20), 0xe8dcb0, { ink: 0, shadow: false }); soap.position.set(KX, 1.28, KZ); scene.add(soap);
  for (let k = 0; k < 3; k++) { const a = k * 2.09; const leg = L.mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), 0x5a4030, { ink: 0.01 }); leg.position.set(KX + Math.cos(a) * 0.75, 0.95, KZ + Math.sin(a) * 0.75); leg.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); scene.add(leg); }
  const flames = []; for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 8), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffb020 : 0xff5a10 })); f.position.set(KX + (k - 1.5) * 0.16, 0.3, KZ + (k % 2) * 0.1); scene.add(f); flames.push(f); }
  for (let k = 0; k < 5; k++) { const lg = L.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), 0x5a3a22, { ink: 0.005 }); lg.rotation.z = Math.PI / 2; lg.rotation.y = k * 0.63; lg.position.set(KX, 0.1, KZ); scene.add(lg); }
  const bubbles = []; for (let k = 0; k < 6; k++) { const b = L.mesh(new THREE.SphereGeometry(0.08, 8, 6), 0xf4ecd0, { ink: 0, shadow: false }); scene.add(b); bubbles.push(b); }
  const splash = []; for (let k = 0; k < 8; k++) { const d = L.mesh(new THREE.SphereGeometry(0.07, 8, 6), 0xf0e4c0, { ink: 0, shadow: false }); scene.add(d); splash.push(d); }

  // ruler for the size beat
  const rulerTex = L.canvasTex(512, 64, (g, W, H) => { g.fillStyle = '#f2d24a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a1a1a'; g.font = '900 34px Cap, Inter, sans-serif'; g.textAlign = 'center';
    for (let i = 0; i <= 16; i++) { const x = 16 + i * (W - 32) / 16; g.fillRect(x - 1.5, 0, 3, i % 4 ? 16 : 30); if (i % 4 === 0 && i) g.fillText(String(i / 4), x, 58); } });
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.16), new THREE.MeshToonMaterial({ map: rulerTex })); ruler.position.set(3.0, 0.08, 3.5); scene.add(ruler);
  const bigChunk = chunk(1, 1.75); bigChunk.position.set(3.0, 0.2, 3.05); bigChunk.rotation.y = 0.4; scene.add(bigChunk);

  // ---- the meat rain: seeded drops, they stay where they land
  const DROPS = []; { const r = rng(5); for (let i = 0; i < 280; i++) { const c = chunk(i, 0.8 + r() * 0.9); scene.add(c);
    const near = i % 5 < 2; let x = near ? -3 + r() * 6 : -6 + r() * 12, z = near ? -2 + r() * 5 : -5 + r() * 10; if (Math.abs(x) < 0.7 && Math.abs(z) < 0.7) x += 1.6; if (Math.hypot(x - 3, z - 3.2) < 1.8) z -= 4;
    DROPS.push({ c, x, z, ti: -2.2 + i * 0.058 + r() * 0.05, spin: r() * 6, ry: r() * 6 }); } }
  const FALL_H = 11, FALL_V = 10;
  const rain = t => DROPS.forEach(d => { const u = t - d.ti; if (u < 0) { d.c.visible = false; return; } d.c.visible = true;
    const y = FALL_H - FALL_V * u; if (y > 0.12) { d.c.position.set(d.x, y, d.z); d.c.rotation.set(u * 7 + d.spin, d.ry + u * 3, 0); }
    else { d.c.position.set(d.x, 0.12, d.z); d.c.rotation.set(0, d.ry, 0); } });
  const kChunk = chunk(2, 1.1); scene.add(kChunk);

  // ---- vultures
  const VS = []; for (let i = 0; i < 6; i++) { const v = vulture(); scene.add(v.root); VS.push(v); }
  const fly = (t, cx, cy, cz, R = 5) => VS.forEach((v, i) => { const a = t * 0.55 + i * (Math.PI * 2 / VS.length); const rr = R + (i % 2) * 1.6; v.root.visible = true;
    v.root.position.set(cx + Math.cos(a) * rr, cy + Math.sin(t * 1.3 + i) * 0.6 + (i % 3) * 1.1, cz + Math.sin(a) * rr); v.root.rotation.set(0, -a, 0.35);
    const fl = Math.sin(t * 5 + i) * 0.35; v.wings[0].rotation.z = fl; v.wings[1].rotation.z = -fl; });
  const vDrops = []; for (let i = 0; i < 10; i++) { const c = chunk(i + 1, 1.2); scene.add(c); vDrops.push(c); }

  // ---- cast
  const woman = L.human({ shirt: 0x5a7ab0, pants: 0x5a7ab0, boots: 0x2a1a12, hat: 'none', skin: 0xf2c4a4, scale: 0.95 });
  const skirt = L.mesh(new THREE.CylinderGeometry(0.36, 0.62, 0.95, 18), 0x5a7ab0, { ink: 0.015 }); skirt.position.y = 0.6; woman.body.add(skirt);
  const apron = L.mesh(new THREE.BoxGeometry(0.5, 0.95, 0.04), 0xf4f0e6, { ink: 0.01 }); apron.position.set(0, 0.85, 0.48); apron.rotation.x = -0.18; woman.body.add(apron);
  const bonnet = L.mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), 0xf4f0e6, { ink: 0.015 }); bonnet.position.set(0, 0.05, -0.06); bonnet.rotation.x = -0.35; woman.headG.add(bonnet);
  const brim = L.mesh(new THREE.TorusGeometry(0.4, 0.07, 6, 20, Math.PI), 0xf4f0e6, { ink: 0.01 }); brim.position.set(0, 0.05, 0.12); brim.rotation.set(-0.5, 0, 0); woman.headG.add(brim);
  const paddle = L.mesh(new THREE.BoxGeometry(0.07, 1.6, 0.07), 0x8a6a42, { ink: 0.01 }); paddle.position.set(0, -0.9, 0.2); woman.armR.add(paddle);
  const umb = new THREE.Group(); { const c = L.mesh(new THREE.ConeGeometry(1.2, 0.5, 10, 1, false), 0x2a2a2a, { ink: 0.015 }); c.position.y = -1.35; c.rotation.x = Math.PI; umb.add(c);
    const s = L.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), 0x5a4030, { ink: 0 }); s.position.y = -0.6; umb.add(s); } umb.position.set(0, -0.68, 0.05); woman.armL.add(umb);
  const umbChunks = [0, 1, 2].map(i => { const c = chunk(i, 0.9); scene.add(c); return c; });
  const men = [0, 1].map(i => L.human({ shirt: [0xe8e0cc, 0x8a5a3a][i], pants: [0x3a3a3a, 0x4a3a2a][i], hat: 'wide', hatCol: [0x3a2a1a, 0xc8b890][i], skin: [0xf0b48a, 0xe8a882][i], moustache: ['#4a2a1a', '#8a8a8a'][i], belly: [1.15, 1][i] }));
  const handChunks = men.map((m, i) => { const c = chunk(i + 2, 0.8); c.position.set(0, -0.8, 0.12); m.armR.add(c); return c; });
  const actors = [woman, ...men];
  for (const h of actors) { scene.add(h.root); h.root.visible = false; }
  const place = (h, x, z, yaw, pose = {}) => { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(0, yaw, 0); L.poseHuman(h, pose); };
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  function hideAll() { for (const a of actors) a.root.visible = false; VS.forEach(v => v.root.visible = false); [kChunk, ...vDrops, ...umbChunks, ...splash].forEach(o => o.visible = false); umb.visible = false; paddle.visible = true; }
  const fire = t => { flames.forEach((f, k) => { f.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(t * 11 + k * 1.7)); }); bubbles.forEach((b, k) => { const p = (t * 0.9 + k / 6) % 1; b.visible = true; b.position.set(KX + Math.cos(k * 2.3) * 0.3, 1.3 + p * 0.05, KZ + Math.sin(k * 2.3) * 0.3); b.scale.setScalar(Math.sin(p * Math.PI)); }); };
  const stir = (t, pose = {}) => place(woman, KX - 0.95, KZ + 0.1, 0.5, { expr: 'neutral', blink: blink(t, 1), armR: [-1.1 + 0.25 * Math.sin(t * 5), -0.5 + 0.2 * Math.cos(t * 5)], armL: [-0.3, 0.1], ...pose });
  const S = []; const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };

  // S0 HOOK — frame 0: meat already pouring out of a blue sky onto the farmyard; she looks up, shocked
  for (const tt of [0.0, 0.7, 1.4]) sfx(tt, 'splats', 0.55); sfx(0.05, 'stamp', 0.6);
  shot('hook', 'clear', (t, lt) => {
    rain(t); fire(t);
    place(woman, -0.2, 0.2, 0.2, { expr: 'shocked', blink: blink(t, 1), headPitch: -0.35, look: [0, 0.6], armL: [-2.3, -0.9], armR: [-2.3, 0.9] }); paddle.visible = false;
    return { cam: L.camAt([{ t: 0, p: [0.6, 1.5, 4.6], l: [-0.2, 3.3, -1], fov: 54 }, { t: 2.4, p: [0.55, 1.55, 3.9], l: [-0.2, 3.1, -1], fov: 52 }], lt), sun: v3(0, 0, 0), shadowR: 10 };
  });

  // S1 soap: she stirs her soap kettle; a chunk drops right into it — splash
  const tChunk = wt('soap', 'chunks', 'red'), tSky = wt('soap', 'clear', 'sky'); sfx(BT('soap'), 'splats', 0.35); sfx(tChunk + 0.05, 'splat', 1); sfx(tSky, 'stamp', 0.6);
  shot('soap', 'clear', (t, lt) => {
    rain(t); fire(t);
    const hit = t >= tChunk + 0.05; stir(t, hit ? { expr: 'shocked', armR: [-1.1, -0.5], headPitch: 0.15 } : {});
    kChunk.visible = true; const ky = Math.max(1.3, 1.3 + 15 * (tChunk + 0.05 - t)); kChunk.position.set(KX, ky, KZ); kChunk.rotation.set(t * 6, t * 2, 0);
    if (hit) { const u = t - tChunk - 0.05; splash.forEach((d, k) => { const a = k / 8 * Math.PI * 2; d.visible = u < 0.7; d.position.set(KX + Math.cos(a) * u * 1.0, 1.35 + u * 2.2 - 6 * u * u, KZ + Math.sin(a) * u * 1.0); }); }
    return { cam: L.camAt([{ t: 0, p: [2.3, 2.6, 3.6], l: [0.6, 1.5, 0.3], fov: 46 }, { t: 2.6, p: [2.2, 2.45, 3.1], l: [0.6, 1.45, 0.3], fov: 46 }], lt), sun: v3(KX, 0, KZ), shadowR: 8 };
  });

  // S2 size: macro on one chunk on the grass next to a ruler — 4 INCHES
  const tFour = wt('size', 'four', 'inches'); sfx(BT('size'), 'splat', 0.9); sfx(tFour, 'stamp', 0.7);
  shot('size', 'clear', (t, lt) => {
    DROPS.forEach(d => d.c.visible = false); const u = t - BT('size'); bigChunk.position.y = 0.2 + Math.max(0, 0.6 - u * 4); bigChunk.scale.set(1.75, 1.75 * (1 - 0.25 * Math.max(0, Math.sin(clamp((u - 0.12) / 0.25) * Math.PI))), 1.75);
    return { cam: L.camAt([{ t: 0, p: [3.1, 3.7, 4.75], l: [3.0, 0.2, 3.35], fov: 40 }, { t: 1.5, p: [3.05, 3.5, 4.6], l: [3.0, 0.2, 3.35], fov: 40 }], lt), sun: v3(3, 0, 3), shadowR: 6 };
  });

  // S3 taste: two men bite their chunks — MUTTON? / VENISON?
  const tTaste = wt('taste', 'tasted'), tMut = wt('taste', 'mutton'), tVen = wt('taste', 'venison'); sfx(tTaste + 0.15, 'scratch', 0.4); sfx(tMut, 'stamp', 0.7); sfx(tVen, 'stamp', 0.7);
  shot('taste', 'clear', (t, lt) => {
    rain(t);
    men.forEach((m, i) => { const bite = t >= tTaste + 0.1; const speak = i === 0 ? (t >= tMut && t < tMut + 0.6) : (t >= tVen && t < tVen + 0.7);
      const arm = bite && !speak ? [-2.05 + 0.08 * Math.sin(t * 12), -0.95] : [-1.2, -0.25];
      place(m, -2.9 + i * 1.5, 1.6 + i * 0.3, i ? -0.25 : 0.25, { expr: speak ? 'smug' : bite ? 'happy' : 'neutral', blink: blink(t, i + 2), armR: arm, armL: [-0.2, 0.1], talk: speak ? 0.5 + 0.5 * Math.sin(t * 18) : bite ? 0.5 + 0.5 * Math.sin(t * 10 + i) : 0, headYaw: speak ? (i ? 0.4 : -0.4) : 0 }); });
    return { cam: L.camAt([{ t: 0, p: [-2.15, 2.3, 6.6], l: [-2.15, 1.9, 1.7], fov: 44 }, { t: 2.4, p: [-2.15, 2.2, 6.0], l: [-2.15, 1.95, 1.7], fov: 44 }], lt), sun: v3(-2, 0, 2), shadowR: 8 };
  });

  // S4 vultures: looking up past her bonnet at a flock circling; one throws up — VULTURE VOMIT
  const tThrew = wt('vultures', 'threw', 'up'), tVul = wt('vultures', 'vultures', 'flock'); sfx(BT('vultures'), 'caw', 0.9); sfx(tVul, 'caw', 0.7); sfx(tThrew, 'retch', 1); sfx(tThrew + 0.1, 'stamp', 0.7); sfx(tThrew + 0.8, 'splats', 0.5);
  shot('vultures', 'clear', (t, lt) => {
    rain(t); fly(t, 0, 16, -3, 6);
    place(woman, 0.2, 2.3, Math.PI - 0.2, { expr: 'shocked', blink: 0, headPitch: -0.6, armL: [-0.4, 0.2], armR: [-0.4, -0.2] }); paddle.visible = false;
    if (t >= tThrew) { const src = VS[0].root.position; vDrops.forEach((c, k) => { const u = t - tThrew - k * 0.07; c.visible = u > 0; c.position.set(src.x + Math.sin(k * 2.1) * 0.6, src.y - 0.4 - 9 * u * u, src.z + 1.0 + Math.cos(k * 1.7) * 0.6); c.rotation.set(u * 8, k, 0); }); }
    return { cam: L.camAt([{ t: 0, p: [0.9, 1.6, 5.8], l: [0, 9.5, -3], fov: 58 }, { t: 2.4, p: [0.7, 1.6, 5.4], l: [0, 10.5, -3], fov: 56 }], lt), sun: v3(0, 0, 0), shadowR: 10 };
  });

  // S5 end: deadpan under an umbrella while meat bounces off it
  sfx(BT('end'), 'splats', 0.45);
  shot('end', 'clear', (t, lt) => {
    rain(t); fire(t); umb.visible = true;
    place(woman, -0.2, 0.2, 0.15, { expr: 'smug', blink: blink(t, 1), armL: [-3.0, 0.3], armR: [-0.4, -0.15], headPitch: 0.05 }); paddle.visible = false;
    umbChunks.forEach((c, k) => { const u = ((t * 0.9 + k / 3) % 1); c.visible = true; const x = -0.2 + (k - 1) * 0.5 + u * (k - 1) * 1.6; const y = u < 0.45 ? 9.6 - u / 0.45 * 6.0 : 3.6 + (u - 0.45) * 3 - 14 * (u - 0.45) ** 2; c.position.set(x, y, 0.4); c.rotation.set(t * 5 + k, k, 0); });
    return { cam: L.camAt([{ t: 0, p: [0.3, 2.0, 6.0], l: [-0.2, 2.2, 0], fov: 48 }, { t: 2.5, p: [0.3, 2.0, 5.3], l: [-0.2, 2.2, 0], fov: 48 }], lt), sun: v3(0, 0, 0), shadowR: 10 };
  });

  S.sort((a, b) => a.t0 - b.t0); S[0].t0 = -1; S.forEach((s, i) => s.t1 = i + 1 < S.length ? S[i + 1].t0 : TL.total + 0.1);
  ctx.renderer.render(scene, ctx.camera);
  let curLight = '';
  function frame(t) {
    const i = S.findIndex(s => t >= s.t0 && t < s.t1); const s = S[i < 0 ? S.length - 1 : i];
    hideAll();
    const out = s.fn(t, t - s.t0, s); const lt = out.light || s.light;
    if (lt !== curLight) { L.setLight(ctx, L.LIGHTS[lt]); curLight = lt; }
    L.aimSun(ctx, out.sun || out.cam.l, out.shadowR || 25);
    L.applyCam(ctx.camera, out.cam, out.shake || 0, t);
    L.stamp('stmeat', 'MEAT<br>RAIN <small>1876</small>', t < BT('soap') - 0.05, 0, t);
    L.stamp('stsky', 'CLEAR SKY', has('soap') && t >= tSky && t < BT('size') - 0.05, tSky, t);
    L.stamp('st4', '4 <small>INCHES</small>', has('size') && t >= tFour && t < BT('taste') - 0.05, tFour, t);
    L.stamp('stmut', 'MUTTON?', has('taste') && t >= tMut && t < tVen, tMut, t);
    L.stamp('stven', 'VENISON?', has('taste') && t >= tVen && t < BT('vultures') - 0.05, tVen, t);
    L.stamp('stvom', 'VULTURE<br>VOMIT', has('vultures') && t >= tThrew + 0.1 && t < BT('end') - 0.05, tThrew + 0.1, t);
    L.captions(TL.words, t, new Set(['MEAT', 'KENTUCKY', '1876', 'SOAP', 'RED', 'CHUNKS', 'CLEAR', 'SKY', 'FOUR', 'INCHES', 'TASTED', 'MUTTON', 'VENISON', 'VULTURES', 'THREW', 'UP', 'TOMORROW']));
  }
  return { frame, SFX };
}
