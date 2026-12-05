// Actually Happened — Ep5 "The Man Who Sold the Eiffel Tower" (Victor Lustig, Paris 1925)
// New world vs ep1-4: 1920s Paris — the tower, Haussmann blocks, a gilded hotel salon, a steam train station. New cast: a top-hatted con man, scrap dealers, gendarmes.
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

const HX = 300, SX = 600; // set offsets: Paris at 0, hotel at x=300, station at x=600

function patch(x, z, w, d, base, cols, seed, rep = 12) {
  const tex = L.canvasTex(512, 512, (g, W, H) => L.speckle(g, W, H, base, cols, 900, 3, 12, seed), { repeat: [w / rep, d / rep] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); m.receiveShadow = true; m.renderOrder = 1; return m;
}
function textBoard(text, w, h, bg, fg, frame = '#2a1a10') {
  const tex = L.canvasTex(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = frame; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14);
    g.fillStyle = fg; let fs = Math.round(H * 0.56); g.font = `900 ${fs}px Cap, Inter, sans-serif`; while (g.measureText(text).width > W * 0.86) { fs -= 4; g.font = `900 ${fs}px Cap, Inter, sans-serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), [L.toon(0x3a2a1a), L.toon(0x3a2a1a), L.toon(0x3a2a1a), L.toon(0x3a2a1a), new THREE.MeshToonMaterial({ map: tex }), L.toon(0x3a2a1a)]);
  m.castShadow = true; return m;
}
const latticeTex = (rep) => L.canvasTex(256, 256, (g, W, H) => { g.fillStyle = '#a0704c'; g.fillRect(0, 0, W, H); g.strokeStyle = '#5a3a24'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(W, H); g.moveTo(W, 0); g.lineTo(0, H); g.stroke(); g.lineWidth = 14; g.strokeRect(0, 0, W, H); }, { repeat: rep });
function tower() {
  const g = new THREE.Group(); const col = 0x9a6a48;
  const lat = (geo, rep) => { const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: latticeTex(rep) })); m.castShadow = true; L.outline(m, 0.05); return m; };
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { // four legs leaning in
    const leg = lat(new THREE.BoxGeometry(3.2, 15, 3.2), [1, 5]); leg.position.set(sx * 7.6, 7.2, sz * 7.6); leg.rotation.set(sz * 0.26, 0, -sx * 0.26); g.add(leg); }
  for (let i = 0; i < 4; i++) { const arch = L.mesh(new THREE.TorusGeometry(5.4, 0.45, 8, 24, Math.PI), col, { ink: 0.03 }); arch.position.y = 4.6; arch.rotation.y = i * Math.PI / 2; arch.translateZ(8.3); g.add(arch); }
  const p1 = L.mesh(new THREE.BoxGeometry(15, 1.4, 15), 0x8a5a3a, { ink: 0.05 }); p1.position.y = 14.4; g.add(p1);
  const s2 = lat(new THREE.CylinderGeometry(3.6, 6.8, 15, 4, 1), [4, 5]); s2.rotation.y = Math.PI / 4; s2.position.y = 22; g.add(s2);
  const p2 = L.mesh(new THREE.BoxGeometry(7.6, 1, 7.6), 0x8a5a3a, { ink: 0.04 }); p2.position.y = 29.6; g.add(p2);
  const s3 = lat(new THREE.CylinderGeometry(0.9, 3.4, 30, 4, 1), [3, 9]); s3.rotation.y = Math.PI / 4; s3.position.y = 45; g.add(s3);
  const cab = L.mesh(new THREE.BoxGeometry(2.2, 1.6, 2.2), 0x8a5a3a, { ink: 0.02 }); cab.position.y = 60.6; g.add(cab);
  const ant = L.mesh(new THREE.CylinderGeometry(0.12, 0.2, 5, 6), 0x5a3a24, { ink: 0.01 }); ant.position.y = 63.8; g.add(ant);
  return g;
}
function haussmann(seed) {
  const r = rng(seed), g = new THREE.Group(); const w = 10 + r() * 4, h = 13 + r() * 3, d = 10;
  const tex = L.canvasTex(256, 256, (c, W, H) => { c.fillStyle = ['#efe2c8', '#f2e8d4', '#e8dcc4'][seed % 3]; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4a5a6e'; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) c.fillRect(30 + x * 78, 30 + y * 78, 36, 52);
    c.fillStyle = '#2a2a2a'; for (let y = 0; y < 3; y++) c.fillRect(10, 86 + y * 78, W - 20, 5); }, { repeat: [Math.round(w / 6), Math.round(h / 6)] });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshToonMaterial({ map: tex })); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; L.outline(body, 0.05); g.add(body);
  const roof = L.mesh(new THREE.CylinderGeometry(w * 0.52, w * 0.72, 3.4, 4), 0x6a7888, { ink: 0.05 }); roof.rotation.y = Math.PI / 4; roof.scale.z = d / w; roof.position.y = h + 1.7; g.add(roof);
  return g;
}
function topHat(h) { const brim = L.mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 28), 0x111111, { ink: 0.012 }); brim.position.y = 0.27; h.headG.add(brim);
  const crown = L.mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.62, 24), 0x111111, { ink: 0.012 }); crown.position.y = 0.58; h.headG.add(crown);
  const band = L.mesh(new THREE.CylinderGeometry(0.335, 0.32, 0.1, 24), 0x7a1a1a, { ink: 0 }); band.position.y = 0.34; h.headG.add(band); const hat = new THREE.Group(); return { brim, crown }; }
function moneyBag() { const g = new THREE.Group(); const b = L.mesh(new THREE.SphereGeometry(0.42, 18, 14), 0xc8a060, { ink: 0.015 }); b.scale.set(1, 1.05, 0.9); g.add(b);
  const neck = L.mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.25, 12), 0xb08a50, { ink: 0.01 }); neck.position.y = 0.48; g.add(neck);
  const tex = L.canvasTex(128, 128, (c, W, H) => { c.fillStyle = '#c8a060'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a6a2a'; c.font = '900 96px Cap, Inter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', W / 2, H / 2 + 6); });
  const lab = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), new THREE.MeshToonMaterial({ map: tex })); lab.position.z = 0.385; g.add(lab); return g; }
function poster() { // the fake "the tower will be scrapped" pitch
  const tex = L.canvasTex(384, 512, (c, W, H) => { c.fillStyle = '#f4ead0'; c.fillRect(0, 0, W, H); c.strokeStyle = '#3a2a1a'; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12);
    c.fillStyle = '#7a4a2a'; c.beginPath(); c.moveTo(W / 2, 60); c.lineTo(W / 2 + 90, 420); c.lineTo(W / 2 + 40, 420); c.lineTo(W / 2, 330); c.lineTo(W / 2 - 40, 420); c.lineTo(W / 2 - 90, 420); c.closePath(); c.fill();
    c.strokeStyle = '#d01e1e'; c.lineWidth = 30; c.beginPath(); c.moveTo(70, 120); c.lineTo(W - 70, 400); c.moveTo(W - 70, 120); c.lineTo(70, 400); c.stroke();
    c.fillStyle = '#d01e1e'; c.font = '900 62px Cap, Inter'; c.textAlign = 'center'; c.fillText('SCRAP', W / 2, 482); });
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, 0.08), [L.toon(0x3a2a1a), L.toon(0x3a2a1a), L.toon(0x3a2a1a), L.toon(0x3a2a1a), new THREE.MeshToonMaterial({ map: tex }), L.toon(0x3a2a1a)]); b.position.y = 2.5; b.castShadow = true; g.add(b);
  for (const s of [-1, 1]) { const l = L.mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), 0x5a3a20, { ink: 0.008 }); l.position.set(s * 0.8, 1.2, -0.15); l.rotation.z = s * 0.12; g.add(l); }
  return g;
}
function train() {
  const g = new THREE.Group();
  const loco = new THREE.Group(); g.add(loco);
  const boiler = L.mesh(new THREE.CylinderGeometry(1.1, 1.1, 6, 20), 0x1e1e24, { ink: 0.03 }); boiler.rotation.z = Math.PI / 2; boiler.position.set(3, 2.4, 0); loco.add(boiler);
  const cab = L.mesh(new THREE.BoxGeometry(2.6, 3.4, 2.6), 0x1e1e24, { ink: 0.03 }); cab.position.set(-1.2, 3, 0); loco.add(cab);
  const roofc = L.mesh(new THREE.BoxGeometry(3, 0.25, 3), 0x8a1a1a, { ink: 0.01 }); roofc.position.set(-1.2, 4.8, 0); loco.add(roofc);
  const chim = L.mesh(new THREE.CylinderGeometry(0.42, 0.3, 1.4, 14), 0x1e1e24, { ink: 0.015 }); chim.position.set(5, 4.1, 0); loco.add(chim);
  const band = L.mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.25, 20), 0xd0a040, { ink: 0 }); band.rotation.z = Math.PI / 2; band.position.set(4.8, 2.4, 0); loco.add(band);
  const wheels = [];
  for (const x of [-1.2, 1.2, 3.4, 5.2]) for (const z of [-1, 1]) { const w = L.mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.25, 18), 0xb82a2a, { ink: 0.015 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.8, z); loco.add(w); wheels.push(w); }
  const car = new THREE.Group(); car.position.x = -9.6; g.add(car);
  const ctex = L.canvasTex(512, 160, (c, W, H) => { c.fillStyle = '#2a5a3e'; c.fillRect(0, 0, W, H); c.fillStyle = '#f4e4b0'; for (let i = 0; i < 4; i++) c.fillRect(30 + i * 122, 34, 86, 64); c.fillStyle = '#d0a040'; c.fillRect(0, H - 22, W, 8); });
  const body = new THREE.Mesh(new THREE.BoxGeometry(11, 3.6, 2.8), [L.toon(0x2a5a3e), L.toon(0x2a5a3e), L.toon(0x5a2a2a), L.toon(0x2a5a3e), new THREE.MeshToonMaterial({ map: ctex }), new THREE.MeshToonMaterial({ map: ctex })]);
  body.position.y = 2.9; body.castShadow = true; L.outline(body, 0.03); car.add(body);
  for (const x of [-4, -2, 2, 4]) for (const z of [-1, 1]) { const w = L.mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.22, 16), 0x2a2a2a, { ink: 0.01 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.6, z); car.add(w); wheels.push(w); }
  const balc = L.mesh(new THREE.BoxGeometry(1.4, 0.2, 2.8), 0x3a3a3a, { ink: 0.01 }); balc.position.set(-6.2, 1.1, 0); car.add(balc); // rear balcony where the con man stands
  const rail = L.mesh(new THREE.BoxGeometry(0.08, 0.9, 2.8), 0xd0a040, { ink: 0 }); rail.position.set(-6.85, 1.65, 0); car.add(rail);
  return { root: g, wheels };
}

export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  L.LIGHTS.paris = { top: 0x5a96e0, hor: 0xf0e4d8, fog: [120, 700], sunPos: [0.45, 0.7, 0.55], sunCol: 0xfff2dc, sunI: 2.7, hemiSky: 0xd0e0ff, hemiGround: 0x9a8a70, hemiI: 1.1, exposure: 1.0 };
  L.LIGHTS.salon = { top: 0x6a4a3a, hor: 0xe8c89a, fog: [60, 300], sunPos: [-0.3, 0.8, 0.5], sunCol: 0xffd8a0, sunI: 2.4, hemiSky: 0xffe0b8, hemiGround: 0x7a4a3a, hemiI: 1.5, exposure: 1.05 };
  L.LIGHTS.station = { top: 0x5a6ab8, hor: 0xffc890, fog: [60, 420], sunPos: [-0.6, 0.3, 0.7], sunCol: 0xffbc7a, sunI: 2.9, hemiSky: 0xb0b0e8, hemiGround: 0x8a6a5a, hemiI: 1.35, exposure: 1.03 };
  L.LIGHTS.escape = { top: 0x2a2a6a, hor: 0xe8907a, fog: [50, 380], sunPos: [-0.7, 0.18, 0.6], sunCol: 0xff9a60, sunI: 2.8, hemiSky: 0x8a8ad8, hemiGround: 0x6a4a5a, hemiI: 1.5, exposure: 1.08 };

  // ---- PARIS set (x=0): Champ de Mars lawn, gravel path, the tower, Haussmann blocks
  scene.add(L.ground(1600));
  scene.add(patch(0, -20, 70, 120, '#6aa04a', ['#5a9040', '#7ab058', '#62983e'], 4, 10));
  scene.add(patch(0, -10, 12, 100, '#c8c4bc', ['#b8b4ac', '#d4d0c8'], 6, 6));
  const TW = tower(); TW.position.set(0, 0, -48); scene.add(TW);
  for (let i = 0; i < 6; i++) { const a = haussmann(i); a.position.set(-40, 0, 20 - i * 16); a.rotation.y = Math.PI / 2; scene.add(a); const b = haussmann(i + 10); b.position.set(40, 0, 20 - i * 16); b.rotation.y = -Math.PI / 2; scene.add(b); }
  const sold = textBoard('SOLD', 8, 3, '#d01e1e', '#ffffff', '#f4ead0'); sold.position.set(0, 18.4, -40.2); scene.add(sold);
  const policeHQ = haussmann(30); policeHQ.position.set(-22, 0, -6); policeHQ.rotation.y = Math.PI / 2; scene.add(policeHQ);
  const polSign = textBoard('POLICE', 5, 1.3, '#1a2a6a', '#ffffff', '#f4ead0'); polSign.position.set(-16.9, 5.2, -6); polSign.rotation.y = Math.PI / 2; scene.add(polSign);
  const door = L.mesh(new THREE.BoxGeometry(0.2, 3.6, 2.4), 0x3a2a1a, { ink: 0.01 }); door.position.set(-16.95, 1.8, -6); scene.add(door);

  // ---- HOTEL salon (x=300): checker floor, panelled walls, chandelier, table, scrap poster
  { const ftex = L.canvasTex(256, 256, (c, W, H) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#2a2a2a' : '#f0e8d8'; c.fillRect(x * 64, y * 64, 64, 64); } }, { repeat: [8, 8] });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshToonMaterial({ map: ftex })); fl.rotation.x = -Math.PI / 2; fl.position.set(HX, 0.02, 0); fl.receiveShadow = true; scene.add(fl);
    const wtex = L.canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#7a2a3a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#d8b060'; c.lineWidth = 10; c.strokeRect(30, 40, W - 60, H - 80); }, { repeat: [6, 2] });
    for (const [x, z, ry, w] of [[HX, -12, 0, 40], [HX - 14, 0, Math.PI / 2, 40], [HX + 14, 0, -Math.PI / 2, 40], [HX, 16, Math.PI, 40]]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(w, 12), new THREE.MeshToonMaterial({ map: wtex })); wl.position.set(x, 6, z); wl.rotation.y = ry; wl.receiveShadow = true; scene.add(wl); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), L.toon(0xe8d8b8)); ceil.rotation.x = Math.PI / 2; ceil.position.set(HX, 12, 0); scene.add(ceil);
    for (const x of [-8, 0, 8]) { const win = textBoard('', 3, 4.6, '#9ac8f0', '#9ac8f0', '#d8b060'); win.position.set(HX + x, 5.4, -11.9); scene.add(win); }
    const ch = new THREE.Group(); ch.position.set(HX, 9.2, -2); scene.add(ch);
    const chB = L.mesh(new THREE.SphereGeometry(0.7, 16, 10), 0xe0b040, { ink: 0.01 }); ch.add(chB);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const c = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); c.position.set(Math.cos(a) * 1.4, -0.3, Math.sin(a) * 1.4); ch.add(c); }
    const chain = L.mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6), 0xb08a30, { ink: 0 }); chain.position.y = 1.4; ch.add(chain);
    const tb = L.mesh(new THREE.BoxGeometry(7, 0.25, 2.6), 0xf4f0e6, { ink: 0.02 }); tb.position.set(HX, 1.55, -2.6); scene.add(tb);
    for (const sx of [-3, 3]) for (const sz of [-1, 1]) { const lg = L.mesh(new THREE.BoxGeometry(0.2, 1.5, 0.2), 0x5a3a20, { ink: 0.005 }); lg.position.set(HX + sx, 0.75, -2.6 + sz); scene.add(lg); } }
  const PST = poster(); PST.position.set(HX - 4.6, 0, -5.4); PST.rotation.y = 0.35; scene.add(PST);

  // ---- STATION (x=600): platform, rails, canopy, departure sign, steam train
  { scene.add(patch(SX, 0, 120, 40, '#6a6058', ['#5a5048', '#7a7068'], 9, 8));
    const pf = L.mesh(new THREE.BoxGeometry(120, 1, 8), 0xb8aa98, { ink: 0.02 }); pf.position.set(SX, 0.5, 6); scene.add(pf);
    const edge = L.mesh(new THREE.BoxGeometry(120, 0.06, 0.5), 0xe8c040, { ink: 0 }); edge.position.set(SX, 1.03, 2.4); scene.add(edge);
    for (const z of [-0.75, 0.75]) { const r = L.mesh(new THREE.BoxGeometry(160, 0.15, 0.15), 0x8a8a8a, { ink: 0 }); r.position.set(SX, 0.1, z - 2); scene.add(r); }
    for (let i = 0; i < 40; i++) { const s = L.mesh(new THREE.BoxGeometry(0.4, 0.08, 2.6), 0x5a3a24, { ink: 0, shadow: false }); s.position.set(SX - 80 + i * 4, 0.04, -2); scene.add(s); }
    for (let i = 0; i < 5; i++) { const b = haussmann(50 + i); b.position.set(SX - 40 + i * 20, 0, -22); scene.add(b); } }
  const depSign = textBoard('TO AUSTRIA', 5.2, 1.2, '#1a1a1a', '#ffd23a', '#d0a040'); depSign.position.set(SX + 2, 5.2, 9.6); depSign.rotation.y = Math.PI; scene.add(depSign);
  const depSign2 = textBoard('TO AUSTRIA', 5.2, 1.2, '#1a1a1a', '#ffd23a', '#d0a040'); depSign2.position.set(SX - 10, 7.4, -5.2); scene.add(depSign2);
  const TR = train(); scene.add(TR.root);
  const steam = []; for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshToonMaterial({ color: 0xf0f0f0, transparent: true, opacity: 0.85 })); scene.add(s); steam.push(s); }

  // ---- cast
  const lustig = L.human({ shirt: 0x1c1c26, pants: 0x1c1c26, boots: 0x111111, hat: 'none', moustache: '#2a1a12', skin: 0xf2c4a4 }); topHat(lustig);
  const tie = L.mesh(new THREE.BoxGeometry(0.12, 0.4, 0.04), 0xb01e2e, { ink: 0 }); tie.position.set(0, 1.55, 0.29); lustig.body.add(tie);
  const dealers = [0, 1, 2, 3].map(i => L.human({ shirt: [0x6a4a2e, 0x4a4a52, 0x5a5a3a, 0x3a3a52][i], pants: 0x3a3028, hat: 'wide', hatCol: [0x2a2a2a, 0x4a3a2a, 0x3a3a3a, 0x2a2a3a][i], skin: [0xf0b48a, 0xe8a882, 0xf4c0a0, 0xd89a70][i], moustache: i % 2 ? '#6a4a2a' : null, belly: 1.15 + i * 0.05 }));
  const poisson = dealers[0];
  const cops = [0, 1].map(i => L.human({ shirt: 0x1a2a5a, pants: 0x1a2a5a, hat: 'cap', hatCol: 0x1a2a5a, skin: [0xf0b48a, 0xe8a882][i], moustache: '#3a2a1a' }));
  const bag = moneyBag(); scene.add(bag);
  const actors = [lustig, ...dealers, ...cops];
  for (const h of actors) { scene.add(h.root); h.root.visible = false; }
  const place = (h, x, z, yaw, pose = {}) => { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(0, yaw, 0); L.poseHuman(h, pose); };
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  function hideAll() { TR.root.visible = false; for (const a of actors) a.root.visible = false; bag.visible = false; steam.forEach(s => s.visible = false); }
  const puff = (x, y, z, t) => steam.forEach((s, i) => { const k = ((t * 0.9 + i / steam.length) % 1); s.visible = true; s.position.set(x - k * 6, y + k * 4.5, z + Math.sin(i * 2.1) * 0.6); s.scale.setScalar(0.6 + k * 2.2); s.material.opacity = 0.85 * (1 - k); });
  const S = []; const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };
  const trainAt = (x, t) => { TR.root.visible = true; TR.root.position.set(x, 0, -2); TR.wheels.forEach(w => w.rotation.y = -x * 1.3); };

  // S0 HOOK — frame 0: the con man presents the tower, a giant SOLD sign on it; the dealer hands over the cash
  const tSold = wt('hook', 'sold'); sfx(0, 'coin', 0.9); sfx(tSold, 'stamp', 0.9);
  shot('hook', 'paris', (t, lt) => {
    place(lustig, -0.95, 4, 0.3, { expr: 'smug', blink: blink(t, 1), armR: [-1.9 - 0.25 * Math.sin(t * 5), -0.9], armL: [-0.5, 0.1], headRoll: 0.1 * Math.sin(t * 3), talk: 0 });
    place(poisson, 1.0, 3.6, -0.45, { expr: t > tSold ? 'happy' : 'shocked', blink: blink(t, 2), armL: [-1.2, 0.2], look: [0, 0.6], headPitch: -0.25 });
    bag.visible = true; bag.position.set(0.45, 1.65 + 0.05 * Math.sin(t * 6), 3.9);
    return { cam: L.camAt([{ t: 0, p: [0.3, 1.7, 11.2], l: [0, 7.5, -24], fov: 50, roll: 3 }, { t: 2.9, p: [0.1, 1.6, 10.4], l: [0, 9.5, -30], fov: 50, roll: -2 }], lt), sun: v3(0, 0, -10), shadowR: 30 };
  });

  // S1 pitch: hotel salon, the con man points at a SCRAP poster, four dealers listen
  const tScrap = wt('pitch', 'scrap'), tDown = wt('pitch', 'tearing', 'down'); sfx(tScrap, 'stamp', 0.7); sfx(tDown, 'crate_slam', 0.6);
  shot('pitch', 'salon', (t, lt) => {
    place(lustig, HX - 2.6, -5.0, 0.25, { expr: 'smug', blink: blink(t, 1), armR: [-1.4, -0.7], armL: [-0.3, 0], talk: 0.5 + 0.5 * Math.sin(t * 13), headYaw: 0.3 });
    dealers.forEach((d, i) => place(d, HX - 1.0 + i * 1.6, -0.2 - (i % 2) * 0.6, -0.55 - i * 0.12, { expr: t > tDown ? 'shocked' : 'neutral', blink: blink(t, i + 2), look: [-0.5, 0] }));
    return { cam: L.camAt([{ t: 0, p: [HX + 3.8, 3.0, 6.8], l: [HX - 2.2, 2.2, -4.2], fov: 46 }, { t: 2.2, p: [HX + 3.0, 2.9, 5.8], l: [HX - 2.4, 2.2, -4.6], fov: 44 }], lt), sun: v3(HX, 0, -2), shadowR: 14 };
  });

  // S2 paid: Poisson hands the money bag over; at "fled" cut to the train pulling away with him waving
  const tPaid = wt('paid', 'paid'), tFled = wt('paid', 'fled'); sfx(tPaid, 'coin', 1); sfx(tFled, 'chuff', 0.9);
  shot('paid', 'salon', (t, lt) => {
    if (t < tFled) {
      const k = ease(clamp((t - BT('paid')) / 0.6));
      place(poisson, HX + 0.85, -1.2, -0.9, { expr: 'happy', blink: blink(t, 2), armR: [-1.5, 0.1], armL: [-1.5, -0.1] });
      place(lustig, HX - 0.75, -1.6, 0.9, { expr: 'smug', blink: blink(t, 1), armL: [-1.3, 0.1], armR: [-1.3, -0.1] });
      bag.visible = true; bag.position.set(lerp(HX + 0.35, HX - 0.2, k), 1.7, lerp(-1.0, -1.25, k));
      return { cam: L.camAt([{ t: 0, p: [HX + 0.3, 2.6, 6.2], l: [HX, 1.8, -1.4], fov: 46 }, { t: 1.2, p: [HX + 0.2, 2.5, 5.4], l: [HX, 1.8, -1.4], fov: 46 }], lt), sun: v3(HX, 0, -1), shadowR: 10, light: 'salon' };
    }
    const u = t - tFled; const x = SX + 2 + u * u * 3.2 + u * 2; trainAt(x, t); puff(x + 5, 5, -2, t);
    place(lustig, x - 15.8, -2, Math.PI / 2 + 0.9, { y: 1.2, expr: 'happy', blink: blink(t, 1), armR: [-2.8 + 0.3 * Math.sin(t * 12), -0.3] }); bag.visible = true; bag.position.set(x - 15.9, 2.2, -1.4);
    return { cam: { p: v3(SX - 10.5, 3.2, 9.5), l: v3(SX - 11.5, 2.8, -2), fov: 50, roll: 0 }, sun: v3(SX - 6, 0, 0), shadowR: 22, light: 'station' };
  });

  // S3 shame: Poisson outside the police HQ, red-faced, turns away and walks off
  const tEmb = wt('shame', 'embarrassed', 'too'); sfx(tEmb, 'sad_trombone', 0.8);
  shot('shame', 'paris', (t, lt) => {
    const u = t - BT('shame'); const k = clamp((t - tEmb - 0.4) / 1.2);
    place(poisson, -14.6 + k * 1.5, -5.2 + k * 1.6, lerp(-Math.PI / 2, 0.6, ease(clamp((t - tEmb) / 0.35))), { walk: k > 0 ? t * 1.8 : null, expr: t > tEmb ? 'worried' : 'neutral', blink: blink(t, 2), armL: t > tEmb ? [-2.2, 0.55] : [-0.2, 0], armR: t > tEmb ? [-2.2, -0.55] : [-0.2, 0], headPitch: t > tEmb ? 0.35 : 0 });
    poisson.root.children[0].children.forEach(() => {});
    return { cam: L.camAt([{ t: 0, p: [-8.2, 2.6, 0.8], l: [-15.2, 2.4, -5.4], fov: 44 }, { t: 1.8, p: [-8.8, 2.4, 0.0], l: [-14.6, 2.2, -4.6], fov: 42 }], lt), sun: v3(-14, 0, -5), shadowR: 14 };
  });

  // S4 again: the train rolls back in, the con man hops off grinning — AGAIN
  const tAgain = wt('again', 'again'); sfx(BT('again'), 'chuff', 0.7); sfx(tAgain, 'hero_sting', 0.8);
  shot('again', 'station', (t, lt) => {
    const u = t - BT('again'); const k = ease(clamp(u / 1.0)); const x = lerp(SX + 16, SX + 9, k); trainAt(x, t); puff(x + 5, 5, -2, t);
    if (u < 1.0) place(lustig, x - 15.8, -2, Math.PI / 2 - 0.9, { y: 1.2, expr: 'smug', blink: blink(t, 1), armR: [-2.6, -0.3] });
    else { const w = clamp((u - 1.0) / 0.6); place(lustig, lerp(x - 16.0, x - 17.0, w), lerp(-2, 3.6, w), 0.2, { y: lerp(1.2, 1.0, w), walk: t * 1.7, expr: 'happy', blink: blink(t, 1), armR: [-2.9, -0.2] }); }
    place(dealers[2], SX - 12.5, 5, 0.9, { expr: 'neutral', blink: blink(t, 3) });
    return { cam: L.camAt([{ t: 0, p: [SX - 6, 3.4, 13], l: [SX - 7.8, 2.6, -1], fov: 50 }, { t: 2.2, p: [SX - 7, 3.0, 11.5], l: [SX - 8, 2.4, 1], fov: 48 }], lt), sun: v3(SX - 7, 0, 0), shadowR: 20 };
  });

  // S5 police: salon round 2 — the new buyer points, two gendarmes burst in blowing whistles
  const tPol = wt('police', 'police'); sfx(tPol, 'pwhistle', 1); sfx(tPol + 0.05, 'stamp', 0.6);
  shot('police', 'salon', (t, lt) => {
    const run = clamp((t - BT('police') - 0.15) / 1.2);
    place(lustig, HX - 2.6, -5.0, 0.6, { expr: t > tPol ? 'shocked' : 'smug', blink: 0, armL: t > tPol ? [-2.6, 0.5] : [-0.3, 0], armR: t > tPol ? [-2.6, -0.5] : [-1.4, -0.7] });
    place(dealers[2], HX - 0.6, -1.6, -1.0, { expr: 'angry', blink: blink(t, 3), armR: [-1.55, 0.15] });
    cops.forEach((c, i) => place(c, lerp(HX + 9 + i * 1.2, HX + 2.4 + i * 1.4, run), lerp(4, 0.6 - i * 1.6, run), -1.4, { walk: t * 2.6 + i * 0.3, walkAmp: 0.8, expr: 'angry', blink: 0, armR: i === 0 ? [-2.4, -0.2] : undefined }));
    return { cam: L.camAt([{ t: 0, p: [HX + 1.2, 3.2, 7.8], l: [HX - 0.8, 2.0, -2.4], fov: 50 }, { t: 1.4, p: [HX + 0.8, 3.0, 7.0], l: [HX - 0.8, 2.0, -2.4], fov: 50 }], lt), shake: t > tPol && t < tPol + 0.22 ? 1 : 0, sun: v3(HX, 0, -1), shadowR: 14 };
  });

  // S6 end: dusk station, the train pulls out with him waving his hat; the gendarmes run out of platform
  const tEsc = wt('end', 'escaped'); sfx(BT('end'), 'chuff', 0.9); sfx(tEsc, 'stamp', 1);
  shot('end', 'escape', (t, lt) => {
    const u = t - BT('end'); const x = SX + 4 + u * u * 2.6 + u * 3.2; trainAt(x, t); puff(x + 5, 5, -2, t);
    place(lustig, x - 15.8, -2, Math.PI / 2 + 1.0, { y: 1.2, expr: 'smug', blink: blink(t, 1), armR: [-2.9 + 0.25 * Math.sin(t * 10), -0.3] });
    cops.forEach((c, i) => place(c, SX - 13.5 + u * 4.6 - i * 1.6, 4.2 + i * 1.3, Math.PI / 2, { y: 1.0, walk: t * 2.6 + i * 0.4, walkAmp: 0.8, expr: 'angry', blink: 0, armR: [-2.6, -0.2] }));
    return { cam: L.camAt([{ t: 0, p: [SX - 10, 3.4, 15], l: [SX - 10, 2.8, -1], fov: 52 }, { t: 1.6, p: [SX - 8, 3.6, 16.5], l: [SX - 8, 2.8, -1], fov: 54 }], lt), sun: v3(SX - 8, 0, 0), shadowR: 24 };
  });

  S.sort((a, b) => a.t0 - b.t0); S[0].t0 = -1; S.forEach((s, i) => s.t1 = i + 1 < S.length ? S[i + 1].t0 : TL.total + 0.1);
  ctx.renderer.render(scene, ctx.camera); // pre-upload canvas textures so frame 0 (the thumbnail) has its ground textures
  let curLight = '';
  function frame(t) {
    const i = S.findIndex(s => t >= s.t0 && t < s.t1); const s = S[i < 0 ? S.length - 1 : i];
    hideAll();
    const out = s.fn(t, t - s.t0, s); const lt = out.light || s.light;
    if (lt !== curLight) { L.setLight(ctx, L.LIGHTS[lt]); curLight = lt; }
    L.aimSun(ctx, out.sun || out.cam.l, out.shadowR || 25);
    L.applyCam(ctx.camera, out.cam, out.shake || 0, t);
    L.stamp('stsold', 'SOLD', t < 2.2, 0, t);
    L.stamp('stscrap', 'SCRAP <small>SALE</small>', has('pitch') && t >= tScrap && t < BT('paid') - 0.05, tScrap, t);
    L.stamp('stpaid', 'PAID', has('paid') && t >= tPaid && t < tFled, tPaid, t);
    L.stamp('staus', 'BYE!', has('paid') && t >= tFled && t < BT('shame') - 0.05, tFled, t);
    L.stamp('stshh', 'NO <small>POLICE</small>', has('shame') && t >= tEmb && t < BT('again') - 0.05, tEmb, t);
    L.stamp('stagain', 'AGAIN?!', has('again') && t >= tAgain && t < BT('police') - 0.05, tAgain, t);
    L.stamp('stpol', 'POLICE!', has('police') && t >= tPol && t < BT('end') - 0.05, tPol, t);
    L.stamp('stesc', 'ESCAPED', has('end') && t >= tEsc, tEsc, t);
    L.captions(TL.words, t, new Set(['1925', 'SOLD', 'EIFFEL', 'TOWER', 'SCRAP', 'DOWN', 'PAID', 'AUSTRIA', 'EMBARRASSED', 'POLICE', 'AGAIN', 'ESCAPED']));
  }
  return { frame, SFX };
}
