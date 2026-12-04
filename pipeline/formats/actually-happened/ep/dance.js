// Actually Happened — Ep4 "The Dancing Plague" (Strasbourg, 1518)
// New world vs ep1-3: a medieval town square — pink sandstone cathedral, half-timbered houses, cobbles, a wooden stage, a night ending.
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

function cobbles(size) {
  const tex = L.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8c8478'; g.fillRect(0, 0, w, h); const r = rng(3);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = 120 + Math.floor(r() * 40); g.fillStyle = `rgb(${c + 12},${c + 4},${c - 6})`; g.beginPath(); g.ellipse(x * 32 + 16 + (y % 2) * 16, y * 32 + 16, 13, 12, 0, 0, 7); g.fill(); } }, { repeat: [size / 6, size / 6] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshToonMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
const timberTex = (seed, base) => L.canvasTex(256, 256, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); g.strokeStyle = '#4a2e1c'; g.lineWidth = 14;
  g.strokeRect(7, 7, W - 14, H - 14); g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H);
  if (seed % 2) { g.moveTo(0, 0); g.lineTo(W / 2, H / 2); g.moveTo(W, 0); g.lineTo(W / 2, H / 2); } else { g.moveTo(0, H); g.lineTo(W / 2, H / 2); g.moveTo(W, H); g.lineTo(W / 2, H / 2); } g.stroke();
  g.fillStyle = '#3a5a7a'; g.fillRect(W * 0.18, H * 0.6, W * 0.18, H * 0.22); g.fillRect(W * 0.64, H * 0.6, W * 0.18, H * 0.22); });
function townhouse(seed) {
  const r = rng(seed), g = new THREE.Group(); const w = 6 + r() * 2, h = 7 + r() * 4, d = 7;
  const base = ['#f2e6cc', '#f0dcc0', '#e8e0d0', '#f4d8c8', '#e6ead8'][seed % 5];
  const tex = timberTex(seed, base); tex.repeat.set(2, 3); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshToonMaterial({ map: tex })); wall.position.y = h / 2; wall.castShadow = wall.receiveShadow = true; g.add(wall); L.outline(wall, 0.04);
  const roofG = new THREE.CylinderGeometry(0.01, w * 0.72, 4.5, 4, 1); roofG.rotateY(Math.PI / 4); const roof = L.mesh(roofG, [0xa8483a, 0x8a3a30, 0xb85a40][seed % 3], { ink: 0.05 }); roof.scale.set(1, 1, d / w); roof.position.y = h + 2.2; g.add(roof);
  return g;
}
function cathedral() {
  const g = new THREE.Group(), col = 0xd9988a;
  const nave = L.mesh(new THREE.BoxGeometry(16, 22, 14), col, { ink: 0.12 }); nave.position.y = 11; g.add(nave);
  const rose = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshToonMaterial({ color: 0x5a3a7a, emissive: 0x2a1a3a })); rose.position.set(0, 14, 7.05); g.add(rose);
  const door = L.mesh(new THREE.BoxGeometry(4, 6, 0.3), 0x5a3a2a, { ink: 0 }); door.position.set(0, 3, 7.1); g.add(door);
  const tower = L.mesh(new THREE.BoxGeometry(6, 22, 6), col, { ink: 0.08 }); tower.position.set(-4.5, 33, 0); g.add(tower);
  const spire = L.mesh(new THREE.ConeGeometry(3.6, 20, 8), col, { ink: 0.08 }); spire.position.set(-4.5, 54, 0); g.add(spire);
  return g;
}
function stage() {
  const g = new THREE.Group();
  const deck = L.mesh(new THREE.BoxGeometry(9, 1.2, 5), 0x9a7048, { ink: 0.03 }); deck.position.y = 0.6; g.add(deck);
  for (let i = 0; i < 9; i++) { const plank = L.mesh(new THREE.BoxGeometry(0.06, 0.02, 5), 0x6a4a2e, { ink: 0, shadow: false }); plank.position.set(-4 + i, 1.21, 0); g.add(plank); }
  const back = L.mesh(new THREE.BoxGeometry(9, 4, 0.2), 0xb83a3a, { ink: 0.03 }); back.position.set(0, 3.2, -2.4); g.add(back);
  for (const s of [-1, 1]) { const p = L.mesh(new THREE.CylinderGeometry(0.15, 0.15, 5.4, 8), 0x6a4a2e, { ink: 0.01 }); p.position.set(s * 4.4, 2.7, -2.4); g.add(p); }
  return g;
}
function drum() { const g = new THREE.Group(); const b = L.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.55, 18), 0xc84a3a, { ink: 0.015 }); g.add(b);
  const top = L.mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 18), 0xf0e4c8, { ink: 0 }); top.position.y = 0.29; g.add(top); return g; }
function horn() { const g = new THREE.Group(); const t = L.mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.0, 8), 0xe0b040, { ink: 0.01 }); t.rotation.x = Math.PI / 2; t.position.z = 0.5; g.add(t);
  const bell = L.mesh(new THREE.ConeGeometry(0.22, 0.4, 14, 1, true), 0xe0b040, { ink: 0.01 }); bell.rotation.x = -Math.PI / 2; bell.position.z = 1.15; g.add(bell); return g; }
function lute() { const g = new THREE.Group(); const b = L.mesh(new THREE.SphereGeometry(0.32, 14, 10), 0xa86a30, { ink: 0.015 }); b.scale.set(1, 1.2, 0.5); g.add(b);
  const n = L.mesh(new THREE.BoxGeometry(0.09, 0.8, 0.05), 0x6a4020, { ink: 0 }); n.position.y = 0.7; g.add(n); return g; }
function noticeBoard(text) {
  const tex = L.canvasTex(512, 300, (g, W, H) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#6a3a20'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14);
    g.fillStyle = '#b01e1e'; g.font = '900 120px Cap, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 6); });
  const grp = new THREE.Group(); const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2, 0.1), new THREE.MeshToonMaterial({ map: tex })); board.position.y = 2.6; grp.add(board);
  const post = L.mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 6), 0x6a4a2e, { ink: 0.01 }); post.position.set(0, 1.3, -0.1); grp.add(post); return grp;
}
// a medieval dancer = lib human + skirt/hood dressing
function dancer(i, woman) {
  const r = rng(i + 7);
  const shirts = [0xb83a3a, 0x3a6ab8, 0x4a8a4a, 0xd8a03a, 0x8a4ab0, 0xc86a3a, 0x3a8a8a];
  const h = L.human({ shirt: shirts[i % shirts.length], pants: [0x5a4a3a, 0x3a3a4a, 0x6a5a3a][i % 3], hat: 'none', skin: [0xf0b48a, 0xe8a882, 0xf4c0a0, 0xd89a70][i % 4], moustache: !woman && i % 3 === 0 ? '#5a3a22' : null, belly: 0.95 + r() * 0.15 });
  if (woman) { const sk = L.mesh(new THREE.ConeGeometry(0.62, 1.15, 16, 1, true), h.P.shirt, { ink: 0.02 }); sk.position.y = 0.72; h.body.add(sk); h.skirt = sk;
    const scarf = L.mesh(new THREE.SphereGeometry(0.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.4), 0xf4f0e6, { ink: 0.015 }); scarf.rotation.x = -0.35; scarf.position.set(0, 0.06, -0.06); scarf.scale.set(1.02, 1.08, 1.02); h.headG.add(scarf); }
  else { const cap = L.mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), [0x4a3a2a, 0x8a2a2a, 0x2a4a2a][i % 3], { ink: 0.012 }); cap.position.y = 0.12; cap.scale.y = 0.75; h.headG.add(cap); }
  return h;
}
// dance pose: arms up and swinging, hops, spins
function dancePose(t, k, energy = 1, extra = {}) {
  const ph = t * 2.3 + k * 0.37, s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  return { armL: [-2.8 - 0.3 * s * energy, -0.55 - 0.25 * c], armR: [-2.8 + 0.3 * s * energy, 0.55 + 0.25 * c], bob: Math.abs(s) * 0.22 * energy, lean: 0.12 * c * energy, headRoll: 0.25 * s * energy,
    walk: ph * 0.5, walkAmp: 0.6 * energy, expr: extra.expr || 'happy', blink: extra.blink || 0, look: extra.look || [0, 0], talk: extra.talk || 0, headYaw: extra.headYaw || 0 };
}

export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  L.LIGHTS.summer = { top: 0x4a88e0, hor: 0xf4e0c4, fog: [90, 480], sunPos: [0.5, 0.75, 0.6], sunCol: 0xfff0d4, sunI: 2.7, hemiSky: 0xcce0ff, hemiGround: 0xa08a70, hemiI: 1.1, exposure: 1.0 };
  L.LIGHTS.hall = { top: 0x5a78c8, hor: 0xffcf98, fog: [70, 420], sunPos: [-0.5, 0.35, 0.7], sunCol: 0xffc488, sunI: 2.8, hemiSky: 0xb8b0e8, hemiGround: 0x8a6a5a, hemiI: 1.3, exposure: 1.03 };
  L.LIGHTS.night = { top: 0x0a1030, hor: 0x2a3a70, fog: [40, 300], sunPos: [0.3, 0.6, 0.7], sunCol: 0x9ab0ff, sunI: 1.5, hemiSky: 0x5a6ab8, hemiGround: 0x2a2a3a, hemiI: 1.5, exposure: 1.15 };

  // the square: cathedral at the far end (-z), houses on both sides, stage at the side
  scene.add(cobbles(400));
  const cat = cathedral(); cat.position.set(0, 0, -46); scene.add(cat);
  for (let i = 0; i < 8; i++) { const hL = townhouse(i); hL.position.set(-18, 0, 14 - i * 8); hL.rotation.y = Math.PI / 2; scene.add(hL); const hR = townhouse(i + 20); hR.position.set(18, 0, 14 - i * 8); hR.rotation.y = -Math.PI / 2; scene.add(hR); }
  for (let i = 0; i < 6; i++) { const h = townhouse(i + 40); h.position.set(-25 + i * 10, 0, 34); h.rotation.y = Math.PI; scene.add(h); }
  const well = L.mesh(new THREE.CylinderGeometry(1.2, 1.3, 1.0, 16), 0x9a948a, { ink: 0.03 }); well.position.set(9, 0.5, -14); scene.add(well);
  const STG = stage(); STG.position.set(0, 0, -20); scene.add(STG);
  const ban = noticeBoard('NO MUSIC'); ban.position.set(-3.2, 0, -9); ban.rotation.y = 0.25; scene.add(ban);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff4d0, fog: false })); moon.position.set(30, 70, -120); scene.add(moon);

  // cast
  const frau = dancer(0, true); frau.root.scale.setScalar(1.0);
  const crowd = Array.from({ length: 34 }, (_, i) => dancer(i + 1, i % 2 === 0));
  const watchers = Array.from({ length: 2 }, (_, i) => dancer(60 + i, i === 1));
  const official = L.human({ shirt: 0x1a1a2a, pants: 0x1a1a2a, hat: 'wide', hatCol: 0x1a1a1a, skin: 0xf2c2a8, moustache: '#d8d8d8', belly: 1.15 });
  const band = Array.from({ length: 3 }, (_, i) => dancer(80 + i, false));
  const inst = [drum(), horn(), lute()]; inst.forEach(x => scene.add(x));
  const scroll = L.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), 0xf4ead0, { ink: 0.01 }); scene.add(scroll);
  const actors = [frau, ...crowd, ...watchers, official, ...band];
  for (const h of actors) { scene.add(h.root); h.root.visible = false; }
  // "hundreds": low-poly peg dancers filling the square behind the main crowd
  const pegs = []; { const r = rng(55); for (let i = 0; i < 160; i++) { const g = new THREE.Group(); const b = L.mesh(new THREE.CapsuleGeometry(0.32, 0.9, 4, 8), [0xb83a3a, 0x3a6ab8, 0x4a8a4a, 0xd8a03a, 0x8a4ab0][i % 5], { ink: 0.02 }); b.position.y = 0.8; g.add(b);
    const hd = L.mesh(new THREE.SphereGeometry(0.28, 10, 8), [0xf0b48a, 0xe8a882, 0xd89a70][i % 3], { ink: 0.015 }); hd.position.y = 1.75; g.add(hd);
    const x = (r() - 0.5) * 30, z = -4 - r() * 34; g.userData.p = [x, z, r() * 6]; g.visible = false; scene.add(g); pegs.push(g); } }

  const place = (h, x, z, yaw, pose = {}) => { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(0, yaw + (pose.spin || 0), 0); L.poseHuman(h, pose); };
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  function hideAll() { for (const a of actors) a.root.visible = false; pegs.forEach(p => p.visible = false); inst.forEach(x => x.visible = false); scroll.visible = false; ban.visible = false; moon.visible = false; }
  const S = []; const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };
  const ring = (n, R, x0, z0, t, spd = 0.25) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + t * spd; return [x0 + Math.cos(a) * R, z0 + Math.sin(a) * R, -a]; });

  // S0 HOOK — frame 0: she is already dancing wildly in the empty square; two townsfolk stare
  const tStop = wt('hook', 'couldn', 'stop');
  sfx(0, 'drums', 0.8); if (has('hook')) sfx(tStop, 'stamp', 0.6);
  shot('hook', 'summer', (t, lt) => {
    place(frau, 0, 0, 0.2, { ...dancePose(t, 0, 1.15, { expr: t > tStop ? 'shocked' : 'happy', blink: blink(t, 1) }), spin: Math.sin(t * 3) * 0.6 });
    place(watchers[0], -2.6, -1.6, 0.6, { expr: 'shocked', blink: blink(t, 2), armL: [-0.4, 0.2], look: [0.5, 0] });
    place(watchers[1], 2.7, -1.2, -0.7, { expr: 'worried', blink: blink(t, 3), armR: [-1.8, -0.3], look: [-0.5, 0] });
    return { cam: L.camAt([{ t: 0, p: [0.8, 2.2, 5.6], l: [0, 1.8, 0], fov: 42, roll: 4 }, { t: 1.5, p: [0.4, 2.0, 4.8], l: [0, 1.7, 0], fov: 42, roll: -3 }, { t: 3.4, p: [0.2, 2.6, 7.2], l: [0, 2.0, -1], fov: 44, roll: 0 }], lt), sun: v3(0, 0, 0) };
  });

  // S1 34 join: a ring of dancers forms around her
  const t34 = wt('join', '34', 'thirty'); if (has('join')) { sfx(t34, 'stamp', 0.9); sfx(BT('join') + 0.05, 'drums', 0.7); }
  shot('join', 'summer', (t, lt) => {
    place(frau, 0, 0, 0, { ...dancePose(t, 0, 1.1, { blink: blink(t, 1) }), spin: t * 2 });
    const grow = clamp((t - BT('join')) / 1.2);
    ring(34, 4.2, 0, 0, t).forEach(([x, z, a], i) => { if (i / 34 > grow * 1.05) return; place(crowd[i], x, z, a - Math.PI / 2, dancePose(t, i + 1, 0.9 + (i % 3) * 0.1, { blink: blink(t, i) })); });
    return { cam: L.camAt([{ t: 0, p: [0, 13, 19], l: [0, 0.6, 0], fov: 44 }, { t: 2, p: [0, 12, 17.5], l: [0, 0.6, 0], fov: 44 }], lt), sun: v3(0, 0, 0) };
  });

  // S2 the plan: an official on the cathedral steps unrolls a scroll — "MORE MUSIC"
  const tMore = wt('plan', 'more'); if (has('plan')) { sfx(tMore, 'harp', 0.9); sfx(BT('plan') + 0.1, 'stamp', 0.5); }
  shot('plan', 'summer', (t, lt) => {
    place(official, 0, -37.5, 0, { expr: t > tMore ? 'smug' : 'determined', blink: blink(t, 4), armL: [-1.35, 0.25], armR: [-1.35, -0.25], talk: 0 });
    scroll.visible = true; scroll.position.set(0, 1.42, -37.0); scroll.rotation.set(0, 0, Math.PI / 2); scroll.scale.set(1, t > tMore - 0.2 ? 1.0 : 0.6, 1);
    crowd.slice(0, 8).forEach((h, i) => place(h, -6 + i * 1.7, -30 - (i % 2) * 1.2, Math.PI, dancePose(t, i, 0.9)));
    return { cam: L.camAt([{ t: 0, p: [1.2, 2.6, -29.5], l: [0, 1.8, -36], fov: 44 }, { t: 1.6, p: [0.8, 2.5, -30.5], l: [0, 2.0, -37.5], fov: 42 }], lt), sun: v3(0, 0, -36) };
  });

  // S3 stage + band: three musicians play, dancers in front
  if (has('stage')) { sfx(wt('stage', 'stage'), 'ammo_thud', 0.7); sfx(wt('stage', 'band'), 'drums', 0.9); }
  shot('stage', 'hall', (t, lt) => {
    const tb = wt('stage', 'band');
    band.forEach((h, i) => { const x = -2.6 + i * 2.6; place(h, x, -20.6, 0, { y: 1.2, expr: 'happy', blink: blink(t, i + 2), bob: Math.abs(Math.sin(t * 7 + i)) * 0.06, armL: [-1.0, 0.2], armR: [-1.1 + (i === 0 ? 0.5 * Math.sin(t * 14) : 0), -0.2], headRoll: Math.sin(t * 4 + i) * 0.15 }); });
    inst[0].visible = true; inst[0].position.set(-2.6, 2.05, -19.9); inst[1].visible = true; inst[1].position.set(0, 3.2, -20.5); inst[1].rotation.set(-0.35, 0, 0);
    inst[2].visible = true; inst[2].position.set(2.65, 2.4, -20.05); inst[2].rotation.set(0, 0, 0.6);
    const n = t > tb ? 12 : 6;
    crowd.slice(0, n).forEach((h, i) => place(h, -5 + (i % 6) * 2.0, -15.5 + Math.floor(i / 6) * 1.8, Math.PI, dancePose(t, i, 1)));
    return { cam: L.camAt([{ t: 0, p: [0.5, 3.6, -6.5], l: [0, 2.4, -18], fov: 44 }, { t: 1.6, p: [0.3, 3.4, -8.0], l: [0, 2.6, -19], fov: 44 }], lt), sun: v3(0, 0, -18), shadowR: 18 };
  });

  // S4 hundreds: high wide shot, the whole square packed with dancers
  const tH = wt('worse', 'hundreds'); if (has('worse')) { sfx(tH, 'stamp', 1); sfx(BT('worse'), 'drums', 1); }
  shot('worse', 'hall', (t, lt) => {
    crowd.forEach((h, i) => { const r = 3 + (i % 7) * 1.6, a = i * 2.4 + t * 0.3; place(h, Math.cos(a) * r, -12 + Math.sin(a) * r * 0.8, -a, dancePose(t, i, 1.1)); });
    pegs.forEach((p, i) => { const [x, z, ph] = p.userData.p; p.visible = true; p.position.set(x, Math.abs(Math.sin(t * 7 + ph)) * 0.35, z); p.rotation.set(0, t * 2 + ph, Math.sin(t * 6 + ph) * 0.15); });
    band.forEach((h, i) => place(h, -2.6 + i * 2.6, -20.6, 0, { y: 1.2, expr: 'happy', bob: Math.abs(Math.sin(t * 7 + i)) * 0.06, armL: [-1.0, 0.2], armR: [-1.1, -0.2] }));
    return { cam: L.camAt([{ t: 0, p: [0, 16, 12], l: [0, 0, -16], fov: 50 }, { t: 1.6, p: [0, 19, 15], l: [0, 0, -17], fov: 52 }], lt), sun: v3(0, 0, -16), shadowR: 30 };
  });

  // S5 ban: a NO MUSIC board, the band drops instruments, the music cuts (record scratch)
  const tBan = wt('ban', 'banned'); if (has('ban')) { sfx(BT('ban') + 0.02, 'scratch', 1); sfx(tBan, 'stamp', 1); }
  shot('ban', 'hall', (t, lt) => {
    ban.visible = true;
    place(official, -1.4, -9.8, 0.3, { expr: 'angry', blink: blink(t, 2), armR: [-1.6, -0.2], talk: 0 });
    band.forEach((h, i) => place(h, 0.8 + i * 1.5, -11.6, -0.4, { expr: 'shocked', blink: 0, armL: [-0.2, 0.1], armR: [-0.2, -0.1] }));
    inst[0].visible = true; inst[0].position.set(0.9, 0.28, -10.9); inst[1].visible = true; inst[1].position.set(2.3, 0.08, -10.8); inst[1].rotation.set(0, 0.7, Math.PI / 2);
    place(frau, 3.2, -8.3, -0.5, { ...dancePose(t, 0, 0.45, { expr: 'worried' }) });
    return { cam: L.camAt([{ t: 0, p: [0.6, 2.9, -1.4], l: [0.2, 2.1, -10], fov: 46 }, { t: 1.2, p: [0.5, 2.8, -2.3], l: [0.2, 2.1, -10], fov: 46 }], lt), shake: t > tBan && t < tBan + 0.2 ? 1 : 0, sun: v3(0, 0, -9), shadowR: 16 };
  });

  // S6 night: empty-ish square under the moon, exhausted dancers sit, she still sways — "nobody knows why"
  const t500 = wt('end', '500', 'five', 'over'), tWhy = wt('end', 'why', 'nobody');
  if (has('end')) { sfx(tWhy, 'harp', 0.8); }
  shot('end', 'night', (t, lt) => {
    moon.visible = true;
    place(frau, 0, -6, 0, { ...dancePose(t, 0, 0.35, { expr: 'sad', blink: blink(t, 1) }) });
    crowd.slice(0, 6).forEach((h, i) => { const a = -1.2 + i * 0.5; place(h, Math.sin(a) * 4.2, -6 - Math.cos(a) * 3.2 + 3, Math.PI + a * 0.5, { y: -0.55, expr: 'sad', blink: blink(t, i + 2), headPitch: 0.35, armL: [-0.6, 0.3], armR: [-0.6, -0.3] }); });
    return { cam: L.camAt([{ t: 0, p: [0.4, 2.4, 3.4], l: [0, 2.0, -6], fov: 44 }, { t: 2.4, p: [0.2, 4.2, 6.6], l: [0, 3.6, -8], fov: 46 }], lt), sun: v3(0, 0, -6) };
  });

  S.sort((a, b) => a.t0 - b.t0); S[0].t0 = -1; S.forEach((s, i) => s.t1 = i + 1 < S.length ? S[i + 1].t0 : TL.total + 0.1);
  let cur = -1;
  function frame(t) {
    const i = S.findIndex(s => t >= s.t0 && t < s.t1); const s = S[i < 0 ? S.length - 1 : i];
    if (i !== cur) { L.setLight(ctx, L.LIGHTS[s.light]); cur = i; }
    hideAll();
    const out = s.fn(t, t - s.t0, s);
    L.aimSun(ctx, out.sun || out.cam.l, out.shadowR || 25);
    L.applyCam(ctx.camera, out.cam, out.shake || 0, t);
    L.stamp('st1518', '1518', t < 1.8, 0, t);
    L.stamp('st34', '34 <small>DANCERS</small>', has('join') && t >= t34 && t < BT('plan') - 0.05, t34, t);
    L.stamp('stmore', 'MORE <small>MUSIC</small>', has('plan') && t >= tMore && t < BT('stage') - 0.05, tMore, t);
    L.stamp('sthund', 'HUNDREDS', has('worse') && t >= tH && t < BT('ban') - 0.05, tH, t);
    L.stamp('st500', '500+ <small>YEARS</small>', has('end') && t >= t500 && t < tWhy, t500, t);
    L.stamp('stwhy', '???', has('end') && t >= tWhy, tWhy, t);
    L.captions(TL.words, t, new Set(['1518', 'DANCING', 'STOP', '34', 'MORE', 'MUSIC', 'STAGE', 'BAND', 'HUNDREDS', 'BANNED', '500', 'WHY']));
  }
  return { frame, SFX };
}
