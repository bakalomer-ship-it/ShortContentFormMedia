// Actually Happened — Ep6 "The 1904 Olympic Marathon" (St. Louis)
// New world vs ep1-5: dusty Missouri country road, an early open automobile, a 1904 stadium with bunting, an apple orchard.
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

const SX = 300, OX = 600; // stadium at x=300, orchard at x=600; course road runs along -z at x=0

function patch(x, z, w, d, base, cols, seed, rep = 12) {
  const tex = L.canvasTex(512, 512, (g, W, H) => L.speckle(g, W, H, base, cols, 900, 3, 12, seed), { repeat: [w / rep, d / rep] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); m.receiveShadow = true; return m;
}
function labelTex(text, bg, fg, w = 256, h = 128) {
  return L.canvasTex(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; let fs = Math.round(H * 0.6); g.font = `900 ${fs}px Cap, Inter, sans-serif`;
    while (g.measureText(text).width > W * 0.88) { fs -= 4; g.font = `900 ${fs}px Cap, Inter, sans-serif`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 3); });
}
function car() {
  const g = new THREE.Group();
  const body = L.mesh(new THREE.BoxGeometry(1.7, 0.7, 3.4), 0xb8222a, { ink: 0.03 }); body.position.y = 1.0; g.add(body);
  const hood = L.mesh(new THREE.BoxGeometry(1.3, 0.55, 1.0), 0x1e1e22, { ink: 0.02 }); hood.position.set(0, 1.5, -1.25); g.add(hood);
  const seat = L.mesh(new THREE.BoxGeometry(1.6, 0.9, 0.4), 0x5a3a24, { ink: 0.02 }); seat.position.set(0, 1.75, 0.9); g.add(seat);
  const brass = L.mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 14), 0xe0b040, { ink: 0.01 }); brass.rotation.x = Math.PI / 2; brass.position.set(0.5, 1.6, -1.85); g.add(brass);
  const col = L.mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), 0x2a2a2a, { ink: 0 }); col.position.set(-0.4, 1.7, -0.35); col.rotation.x = -0.5; g.add(col);
  const sw = L.mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 18), 0x2a2a2a, { ink: 0 }); sw.position.set(-0.4, 2.1, -0.1); sw.rotation.x = -1.0; g.add(sw);
  const wheels = [];
  for (const [x, z] of [[-0.95, -1.1], [0.95, -1.1], [-0.95, 1.15], [0.95, 1.15]]) {
    const w = new THREE.Group(); w.position.set(x, 0.55, z); g.add(w); wheels.push(w);
    const tyre = L.mesh(new THREE.TorusGeometry(0.46, 0.09, 8, 22), 0x1a1a1a, { ink: 0.01 }); tyre.rotation.y = Math.PI / 2; w.add(tyre);
    for (let k = 0; k < 6; k++) { const s = L.mesh(new THREE.BoxGeometry(0.04, 0.86, 0.06), 0xe8d8b0, { ink: 0, shadow: false }); s.rotation.x = k * Math.PI / 6; w.add(s); }
  }
  return { root: g, wheels };
}
function appleTree(seed) {
  const r = rng(seed), g = new THREE.Group();
  const trunk = L.mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.4, 7), 0x6a4a2e, { ink: 0.02 }); trunk.position.y = 1.2; g.add(trunk);
  const crown = L.mesh(new THREE.IcosahedronGeometry(1.9, 1), 0x4f9a3a, { ink: 0.04 }); crown.position.y = 3.6; crown.scale.set(1, 0.85, 1); g.add(crown);
  for (let i = 0; i < 9; i++) { const a = L.mesh(new THREE.SphereGeometry(0.17, 10, 8), 0xd0281e, { ink: 0.008 }); const u = r() * 6.28, v = r() * 1.2 - 0.3; a.position.set(Math.cos(u) * 1.75, 3.6 + v, Math.sin(u) * 1.75); g.add(a); }
  return g;
}
function bottle(col, lab, labBg) {
  const g = new THREE.Group(); const b = L.mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.5, 12), col, { ink: 0.01 }); g.add(b);
  const n = L.mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.2, 10), col, { ink: 0.01 }); n.position.y = 0.34; g.add(n);
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.26, 16, 1, true), new THREE.MeshToonMaterial({ map: labelTex(lab, labBg, '#111') })); g.add(l); return g;
}
function bunting(x0, x1, y, z) {
  const g = new THREE.Group(); const n = Math.round((x1 - x0) / 0.8); const cols = [0xd02a2a, 0xf4f0e6, 0x2a4ab0];
  const rope = L.mesh(new THREE.BoxGeometry(x1 - x0, 0.03, 0.03), 0x3a3a3a, { ink: 0, shadow: false }); rope.position.set((x0 + x1) / 2, y, z); g.add(rope);
  for (let i = 0; i < n; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 3), L.toon(cols[i % 3])); f.rotation.x = Math.PI; f.position.set(x0 + 0.4 + i * 0.8, y - 0.3 - 0.12 * Math.sin(i / n * Math.PI), z); g.add(f); }
  return g;
}

export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  L.LIGHTS.hot = { top: 0x4a9ae8, hor: 0xf4e2c0, fog: [90, 520], sunPos: [0.4, 0.85, 0.3], sunCol: 0xfff0cc, sunI: 3.0, hemiSky: 0xd0e4ff, hemiGround: 0xb08a5a, hemiI: 1.05, exposure: 1.0 };
  L.LIGHTS.arena = { top: 0x3a86e0, hor: 0xe8eef4, fog: [100, 600], sunPos: [-0.4, 0.8, 0.5], sunCol: 0xfff4e0, sunI: 2.7, hemiSky: 0xcce0ff, hemiGround: 0x8a7050, hemiI: 1.15, exposure: 1.0 };
  L.LIGHTS.grove = { top: 0x6aa0d8, hor: 0xf8dcb0, fog: [60, 400], sunPos: [-0.6, 0.45, 0.6], sunCol: 0xffd8a0, sunI: 2.7, hemiSky: 0xd8e8ff, hemiGround: 0x6a8a40, hemiI: 1.2, exposure: 1.02 };

  // ---- COURSE (x=0): dirt road along -z through dry fields, fence posts, trees
  scene.add(L.ground(1600));
  scene.add(patch(0, -150, 60, 340, '#c8b070', ['#b8a060', '#d8c088', '#a89050'], 3, 10));
  scene.add(patch(0, -150, 5, 340, '#b8946a', ['#a8845a', '#c8a47a', '#9a7a52'], 5, 4));
  for (let i = 0; i < 70; i++) for (const s of [-1, 1]) { const p = L.mesh(new THREE.BoxGeometry(0.15, 1.1, 0.15), 0x7a5a3a, { ink: 0.006, shadow: false }); p.position.set(s * 4.2, 0.55, 10 - i * 4.5); scene.add(p); }
  for (const s of [-1, 1]) { const rail = L.mesh(new THREE.BoxGeometry(0.06, 0.08, 320), 0x7a5a3a, { ink: 0, shadow: false }); rail.position.set(s * 4.2, 0.9, -150); scene.add(rail); }
  for (let i = 0; i < 24; i++) { const r = rng(i + 3); const tr = L.tree(i + 5, 1.2 + r() * 0.5); tr.position.set((i % 2 ? 1 : -1) * (12 + r() * 14), 0, 10 - i * 13); scene.add(tr); }
  const dust = []; for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshToonMaterial({ color: 0xd8c09a, transparent: true, opacity: 0.7 })); scene.add(d); dust.push(d); }

  // ---- STADIUM (x=300): track, grandstand with crowd, bunting, finish tape
  scene.add(patch(SX, 0, 80, 80, '#5a9a40', ['#4a8a34', '#6aaa4a'], 8, 10));
  scene.add(patch(SX, 2, 80, 7, '#b0683e', ['#a05a32', '#c07a4a'], 9, 4));
  for (let k = 0; k < 4; k++) { const st = L.mesh(new THREE.BoxGeometry(60, 1.1, 2.2), 0xd8d0c0, { ink: 0.02 }); st.position.set(SX, 0.55 + k * 1.1, -6 - k * 2.2); st.scale.y = 1 + k * 1.0; st.position.y = (1.1 * (1 + k)) / 2; scene.add(st); }
  const crowdGrp = new THREE.Group(); scene.add(crowdGrp); const fans = [];
  { const r = rng(21); for (let k = 0; k < 4; k++) for (let i = 0; i < 34; i++) { const f = new THREE.Group(); const b = L.mesh(new THREE.CapsuleGeometry(0.3, 0.5, 4, 8), [0x2a2a3a, 0xf4f0e6, 0x8a3a2a, 0x3a5a8a, 0x5a4a3a][(i + k) % 5], { ink: 0.015, shadow: false }); b.position.y = 0.55; f.add(b);
      const hd = L.mesh(new THREE.SphereGeometry(0.24, 10, 8), [0xf0b48a, 0xe8a882, 0xd89a70][i % 3], { ink: 0.01, shadow: false }); hd.position.y = 1.2; f.add(hd);
      const hat = L.mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 12), [0xe8d8a0, 0x2a2a2a][i % 2], { ink: 0, shadow: false }); hat.position.y = 1.4; f.add(hat);
      f.position.set(SX - 28 + i * 1.7 + r() * 0.4, 1.1 * (k + 1), -6 - k * 2.2); f.userData.ph = r() * 6; crowdGrp.add(f); fans.push(f); } }
  scene.add(bunting(SX - 30, SX + 30, 6.8, -11.5));
  for (const x of [-3.4, 3.4]) { const p = L.mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8), 0xf4f0e6, { ink: 0.01 }); p.position.set(SX + x, 1.6, 2); scene.add(p); }
  const banner = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.8, 0.06), new THREE.MeshToonMaterial({ map: labelTex('FINISH', '#f4f0e6', '#c01e1e', 512, 64) })); banner.position.set(SX, 3.0, 2); scene.add(banner);
  const tapeL = L.mesh(new THREE.BoxGeometry(3.4, 0.08, 0.02), 0xf4f0e6, { ink: 0, shadow: false }), tapeR = tapeL.clone(); scene.add(tapeL); scene.add(tapeR);
  const podium = L.mesh(new THREE.BoxGeometry(1.6, 0.6, 1.4), 0xf4f0e6, { ink: 0.02 }); podium.position.set(SX + 6, 0.3, 5); scene.add(podium);
  const medal = new THREE.Group(); { const m = L.mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), 0xf2c14e, { ink: 0.008 }); m.rotation.x = Math.PI / 2; medal.add(m);
    const rib = L.mesh(new THREE.BoxGeometry(0.1, 0.5, 0.02), 0x2a4ab0, { ink: 0 }); rib.position.y = 0.32; medal.add(rib); } scene.add(medal);

  // ---- ORCHARD (x=600)
  scene.add(patch(OX, 0, 60, 60, '#6aa84a', ['#5a9a3e', '#7ab85a'], 12, 8));
  for (let i = 0; i < 14; i++) { const r = rng(i + 40); const t = appleTree(i); t.position.set(OX - 14 + (i % 5) * 7 + r() * 1.5, 0, -4 - Math.floor(i / 5) * 7 + r()); scene.add(t); }
  for (let i = 0; i < 16; i++) { const r = rng(i + 90); const a = L.mesh(new THREE.SphereGeometry(0.16, 10, 8), i % 3 ? 0x8a3a1e : 0xb0281e, { ink: 0.006 }); a.position.set(OX - 3 + r() * 6, 0.16, -1 + r() * 4); scene.add(a); }
  const roadO = patch(OX, 8, 60, 3.5, '#b8946a', ['#a8845a', '#c8a47a'], 14, 4); scene.add(roadO);
  const apple = L.mesh(new THREE.SphereGeometry(0.17, 12, 10), 0x9a4a1e, { ink: 0.008 }); scene.add(apple);
  const zz = []; for (let i = 0; i < 3; i++) { const z = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: labelTex('Z', 'rgba(0,0,0,0)', '#ffffff', 128, 128), transparent: true, fog: false })); scene.add(z); zz.push(z); }

  // ---- cast
  const runner = (shirt, skin, o = {}) => L.human({ shirt, pants: 0xf4f0e6, boots: 0x3a2a20, hat: 'none', skin, ...o });
  const lorz = runner(0xf4f0e6, 0xf2c0a0, { pants: 0x1a2a6a });
  const hicks = runner(0x2a3a8a, 0xf0b48a, { moustache: '#5a3a22' });
  const carv = runner(0xf4f0e6, 0xd89a70, { pants: 0x3a3a3a, moustache: '#2a1a12' });
  const pack = [0xc02a2a, 0x3a7a3a, 0xd8a030].map((c, i) => runner(c, [0xe8a882, 0xf4c0a0, 0xd89a70][i]));
  const driver = L.human({ shirt: 0x4a3a2a, pants: 0x3a2a1a, hat: 'cap', hatCol: 0x4a3a2a, skin: 0xf0b48a, moustache: '#6a4a2a' });
  const helpers = [0, 1].map(i => L.human({ shirt: [0x2a2a2a, 0x5a4a3a][i], pants: 0x2a2a2a, hat: 'wide', hatCol: [0x2a2a2a, 0xd8c890][i], skin: [0xf0b48a, 0xe8a882][i], moustache: i ? '#3a2a1a' : null }));
  const official = L.human({ shirt: 0x1a1a2a, pants: 0x1a1a2a, hat: 'wide', hatCol: 0x111111, skin: 0xf2c4a4, moustache: '#d8d8d8', belly: 1.2 });
  const poison = bottle(0x2a7a3a, 'POISON', '#f4f0e6'), brandy = bottle(0x7a4a1a, 'BRANDY', '#f0d8a0'); scene.add(poison); scene.add(brandy);
  const CAR = car(); scene.add(CAR.root);
  const actors = [lorz, hicks, carv, ...pack, driver, ...helpers, official];
  for (const h of actors) { scene.add(h.root); h.root.visible = false; }
  const place = (h, x, z, yaw, pose = {}) => { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(pose.rx || 0, yaw, pose.rz || 0); L.poseHuman(h, pose); };
  const sit = h => { h.legL.rotation.x = h.legR.rotation.x = -1.45; };
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  function hideAll() { for (const a of actors) a.root.visible = false; CAR.root.visible = false; dust.forEach(d => d.visible = false); [poison, brandy, medal, apple, ...zz].forEach(o => o.visible = false);
    tapeL.visible = tapeR.visible = true; tapeL.position.set(SX - 1.7, 1.2, 2); tapeR.position.set(SX + 1.7, 1.2, 2); tapeL.rotation.set(0, 0, 0); tapeR.rotation.set(0, 0, 0); }
  const carAt = (z, t) => { CAR.root.visible = true; CAR.root.position.set(0, 0, z); CAR.wheels.forEach(w => w.rotation.x = -z / 0.46);
    dust.forEach((d, i) => { const k = (t * 1.4 + i / dust.length) % 1; d.visible = true; d.position.set(Math.sin(i * 2.3) * 0.9, 0.4 + k * 1.2, z + 2 + k * 6); d.scale.setScalar(0.5 + k * 2); d.material.opacity = 0.7 * (1 - k); }); };
  const ride = (z, t, lzPose = {}) => { carAt(z, t); place(driver, -0.4, z + 0.45, Math.PI, { expr: 'determined', blink: blink(t, 5), armL: [-1.2, 0.1], armR: [-1.2, -0.1], y: 0.55 }); sit(driver);
    place(lorz, 0.42, z + 0.45, Math.PI, { y: 0.55, expr: 'smug', blink: blink(t, 1), ...lzPose }); sit(lorz); };
  const fans_ = t => fans.forEach(f => { f.position.y = Math.floor(f.position.y / 1.1 + 0.01) * 1.1 + Math.abs(Math.sin(t * 9 + f.userData.ph)) * 0.25; });
  const breakTape = (t, tc) => { if (t < tc) return; const k = ease(clamp((t - tc) / 0.35)); tapeL.rotation.y = k * 1.2; tapeR.rotation.y = -k * 1.2; tapeL.position.x = SX - 1.7 - k * 0.6; tapeR.position.x = SX + 1.7 + k * 0.6; };
  const S = []; const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };

  // S0 HOOK — frame 0: an Olympic runner riding in a car down the course, passing the runners on foot
  const tCar = wt('hook', 'car'); sfx(0, 'pistol', 0.8); sfx(0.15, 'ahooga', 0.9); sfx(tCar, 'ahooga', 1);
  shot('hook', 'hot', (t, lt) => {
    const z = -t * 7.5; ride(z, t, { armR: [-2.7 + 0.3 * Math.sin(t * 9), -0.3] });
    pack.forEach((p, i) => place(p, -1.6 + i * 1.6, z + 5 + i * 1.2 + t * 1.5, Math.PI, { walk: t * 1.6 + i * 0.3, walkAmp: 0.7, expr: 'shocked', blink: blink(t, i + 2), lean: 0.12 }));
    return { cam: { p: v3(1.4, 2.3, z - 6.6), l: v3(0, 1.6, z + 1.2), fov: 50, roll: 0 }, sun: v3(0, 0, z), shadowR: 14 };
  });

  // S1 lift: hops out of the car near the end, then cut to the stadium — jogs in first, breaks the tape
  const t11 = wt('lift', '11', 'eleven'), tJog = wt('lift', 'jogged'); sfx(t11, 'stamp', 0.8); sfx(tJog, 'crowd', 0.9);
  shot('lift', 'hot', (t, lt) => {
    if (t < tJog) { const z = -40 - (t - BT('lift')) * 6; ride(z, t, { expr: 'happy', armR: [-2.5, -0.3] });
      return { cam: { p: v3(5.2, 2.6, z - 3.2), l: v3(0, 1.4, z + 0.6), fov: 48, roll: 0 }, sun: v3(0, 0, z), shadowR: 14, light: 'hot' }; }
    const u = t - tJog; const x = SX; const z = 4.6 - u * 2.2; fans_(t); breakTape(t, tJog + 1.0);
    place(lorz, x, z, Math.PI, { walk: t * 1.5, walkAmp: 0.6, expr: 'happy', blink: blink(t, 1), armL: [-2.7, 0.3], armR: [-2.7, -0.3] });
    return { cam: L.camAt([{ t: 0, p: [SX + 1.8, 2.3, -2.4], l: [SX, 1.8, 4], fov: 48 }, { t: 1.5, p: [SX + 1.6, 2.3, -2.6], l: [SX, 1.8, 2.5], fov: 48 }], u), sun: v3(SX, 0, 2), shadowR: 18, light: 'arena' };
  });

  // S2 medal: the official holds out the gold medal to a grinning Lorz on the podium
  const tGold = wt('medal', 'gold'); sfx(tGold, 'coin', 1); sfx(tGold + 0.05, 'stamp', 0.6);
  shot('medal', 'arena', (t, lt) => {
    fans_(t); place(lorz, SX + 6, 5, -0.6, { y: 0.6, expr: 'smug', blink: blink(t, 1), armL: [-2.6, 0.4], armR: [-0.3, 0] });
    place(official, SX + 4.4, 5.9, 1.0, { expr: 'happy', blink: blink(t, 3), armR: [-1.5, -0.2] });
    medal.visible = true; medal.position.set(SX + 5.05, 1.95 + 0.04 * Math.sin(t * 8), 5.9); medal.rotation.y = 1.0;
    return { cam: L.camAt([{ t: 0, p: [SX + 5.3, 2.4, 11.4], l: [SX + 5.3, 2.1, 5.4], fov: 44 }, { t: 1.1, p: [SX + 5.3, 2.4, 10.6], l: [SX + 5.3, 2.1, 5.4], fov: 44 }], lt), sun: v3(SX + 5, 0, 5), shadowR: 10 };
  });

  // S3 poison: on the course, Hicks staggers while a trainer runs alongside holding POISON and BRANDY bottles
  const tRat = wt('poison', 'rat', 'poison'), tBr = wt('poison', 'brandy'); sfx(tRat, 'jam_clunk', 0.6); sfx(tRat + 0.05, 'stamp', 0.8); sfx(tBr, 'clink', 1);
  shot('poison', 'hot', (t, lt) => {
    const u = t - BT('poison'); const z = -100 - u * 3;
    place(hicks, 0.1, z, Math.PI, { walk: t * 1.1, walkAmp: 0.45, expr: t > tRat ? 'worried' : 'sad', blink: blink(t, 1), headRoll: 0.2 * Math.sin(t * 3), lean: 0.2 });
    place(helpers[0], -1.3, z + 0.3, Math.PI - 0.5, { walk: t * 1.1 + 0.3, walkAmp: 0.4, expr: 'determined', blink: blink(t, 2), armL: [-1.6, 0.4] });
    poison.visible = t > tRat - 0.3; poison.position.set(-0.75, 2.0, z - 0.5); poison.rotation.z = -0.4;
    brandy.visible = t > tBr - 0.15; brandy.position.set(-1.9, 2.0, z - 0.4); brandy.rotation.z = 0.3;
    if (t > tBr - 0.15) place(helpers[1], -2.4, z + 0.6, Math.PI - 0.3, { walk: t * 1.1, walkAmp: 0.4, expr: 'happy', blink: blink(t, 3), armR: [-1.6, -0.4] });
    return { cam: L.camAt([{ t: 0, p: [-0.6, 2.4, z - 5.6], l: [-0.9, 1.9, z], fov: 48 }, { t: 2.4, p: [-0.7, 2.3, z - 5.0], l: [-0.9, 1.9, z], fov: 48 }], lt), sun: v3(0, 0, z), shadowR: 12 };
  });

  // S4 finish: two men hold Hicks up, his feet dragging, across the finish line
  const tHeld = wt('finish', 'held', 'two'); sfx(BT('finish'), 'crowd', 1); sfx(tHeld, 'stamp', 0.7);
  shot('finish', 'arena', (t, lt) => {
    const u = t - BT('finish'); const z = 6 - u * 1.4; fans_(t); breakTape(t, BT('finish') + 0.9);
    place(hicks, SX, z, Math.PI, { y: 0.15, expr: 'worried', blink: 0.6, headRoll: 0.35, headPitch: 0.3, armL: [-0.2, 1.3], armR: [-0.2, -1.3] }); hicks.legL.rotation.x = 0.35; hicks.legR.rotation.x = 0.2;
    helpers.forEach((h, i) => place(h, SX + (i ? 0.95 : -0.95), z + 0.05, Math.PI, { walk: t * 1.2 + i * 0.5, walkAmp: 0.35, expr: 'determined', blink: blink(t, i + 2), armL: i ? [-0.6, 0.9] : undefined, armR: i ? undefined : [-0.6, -0.9] }));
    return { cam: L.camAt([{ t: 0, p: [SX + 0.6, 2.3, -4.0], l: [SX, 1.8, 4], fov: 46 }, { t: 1.4, p: [SX + 0.5, 2.3, -3.4], l: [SX, 1.8, 3], fov: 46 }], lt), sun: v3(SX, 0, 3), shadowR: 14 };
  });

  // S5 nap: in the orchard, Carvajal bites an apple, then lies down and snores
  const tNap = wt('nap', 'took', 'nap'), tApp = wt('nap', 'rotten', 'apples'); sfx(tApp, 'crate_slam', 0.3); sfx(tNap, 'snore', 1);
  shot('nap', 'grove', (t, lt) => {
    if (t < tNap) { place(carv, OX, 1.5, 0.2, { expr: 'happy', blink: blink(t, 1), armR: [-2.2, -0.5], talk: 0.5 + 0.5 * Math.sin(t * 14) });
      apple.visible = true; apple.position.set(OX + 0.08, 2.0, 1.86); }
    else { const k = ease(clamp((t - tNap) / 0.4)); place(carv, OX, lerp(1.5, 1.0, k), 0.2, { rx: -k * Math.PI / 2, y: k * 0.32, expr: 'sad', blink: 1, armL: [-0.1, 0.2], armR: [-0.1, -0.2] });
      zz.forEach((z, i) => { const p = ((t * 0.7 + i / 3) % 1); z.visible = k > 0.9; z.position.set(OX + 0.5 + p * 1.2, 1.0 + p * 1.6, -0.6); z.scale.setScalar(0.5 + p * 0.6); z.lookAt(OX + 0.4, 1.5, 6); }); }
    return { cam: L.camAt([{ t: 0, p: [OX + 0.6, 2.2, 6.4], l: [OX, 1.4, 0.6], fov: 46 }, { t: 1.9, p: [OX + 0.4, 2.6, 5.8], l: [OX, 1.0, 0.4], fov: 46 }], lt), sun: v3(OX, 0, 0), shadowR: 12 };
  });

  // S6 end: Carvajal jogs across the line, the crowd cheers — 4TH
  const tFour = wt('end', 'fourth'); sfx(BT('end'), 'crowd', 0.9); sfx(tFour, 'stamp', 1);
  shot('end', 'arena', (t, lt) => {
    const u = t - BT('end'); fans_(t); tapeL.visible = tapeR.visible = false;
    place(carv, SX + 0.4, 6.0 - u * 2.4, Math.PI, { walk: t * 1.6, walkAmp: 0.6, expr: 'happy', blink: blink(t, 1), armL: [-2.7, 0.3], armR: [-2.7, -0.3] });
    return { cam: L.camAt([{ t: 0, p: [SX + 1.0, 2.4, -2.6], l: [SX, 1.9, 5], fov: 48 }, { t: 1.7, p: [SX + 1.0, 2.5, -3.0], l: [SX, 1.9, 3], fov: 48 }], lt), sun: v3(SX, 0, 1), shadowR: 18 };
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
    L.stamp('st1904', '1904', t < 2.0, 0, t);
    L.stamp('st11', '11 <small>MILES</small>', has('lift') && t >= t11 && t < tJog, t11, t);
    L.stamp('stfirst', '1ST?', has('lift') && t >= tJog && t < BT('medal') - 0.05, tJog, t);
    L.stamp('stgold', 'GOLD?', has('medal') && t >= tGold && t < BT('poison') - 0.05, tGold, t);
    L.stamp('strat', 'RAT <small>POISON</small>', has('poison') && t >= tRat && t < tBr, tRat, t);
    L.stamp('stbr', '+ BRANDY', has('poison') && t >= tBr && t < BT('finish') - 0.05, tBr, t);
    L.stamp('stwin', 'WINNER', has('finish') && t >= tHeld && t < BT('nap') - 0.05, tHeld, t);
    L.stamp('stzzz', 'NAP', has('nap') && t >= tNap && t < BT('end') - 0.05, tNap, t);
    L.stamp('st4', '4TH', has('end') && t >= tFour, tFour, t);
    L.captions(TL.words, t, new Set(['1904', 'OLYMPIC', 'CAR', '11', 'MILES', 'FIRST', 'GOLD', 'RAT', 'POISON', 'BRANDY', 'TWO', 'ROTTEN', 'APPLES', 'NAP', 'FOURTH']));
  }
  return { frame, SFX };
}
