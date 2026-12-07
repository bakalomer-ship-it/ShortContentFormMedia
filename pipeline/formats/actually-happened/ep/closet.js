// Actually Happened — Ep7 "Someone Was Living in His Closet" (Kasuya, Fukuoka, Japan, 2008)
// New world vs ep1-6: a modern Japanese one-person home (tatami, fridge, oshiire closet), an office, a tiled bathroom. Indoor night/day palettes.
import * as L from '../engine/lib.js';
const { THREE, v3, ease, clamp, lerp, rng } = L;

const OX = 300, BX = 600; // office at x=300, bathroom at x=600; the house is at x=0

function floor(x, z, w, d, draw, rep) { const tex = L.canvasTex(256, 256, draw, { repeat: rep });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshToonMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); m.receiveShadow = true; return m; }
function wall(x, y, z, w, h, ry, draw, rep) { const tex = L.canvasTex(256, 256, draw, { repeat: rep });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; return m; }
const tatami = (g, W, H) => { g.fillStyle = '#c8c890'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a8a870'; g.lineWidth = 2; for (let y = 4; y < H; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = '#3a4a2a'; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10); };
const plaster = (g, W, H) => { g.fillStyle = '#efe6d4'; g.fillRect(0, 0, W, H); g.fillStyle = '#8a6a44'; g.fillRect(0, 0, 16, H); g.fillRect(0, H - 22, W, 22); };
const tiles = (g, W, H) => { g.fillStyle = '#cfe6ee'; g.fillRect(0, 0, W, H); g.strokeStyle = '#9ab8c4'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, H); g.moveTo(0, i * 64); g.lineTo(W, i * 64); g.stroke(); } };
function fusumaTex(seed) { return L.canvasTex(256, 384, (g, W, H) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#6a4a2e'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14);
  g.strokeStyle = '#9ab0a0'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(30, 120 + i * 60 + seed * 10); g.bezierCurveTo(90, 80 + i * 60, 160, 170 + i * 60, 226, 120 + i * 60); } g.stroke();
  g.fillStyle = '#3a2a1a'; g.beginPath(); g.ellipse(seed % 2 ? 36 : W - 36, H / 2, 10, 16, 0, 0, 7); g.fill(); }); }
function fridge() {
  const g = new THREE.Group(); const body = L.mesh(new THREE.BoxGeometry(1.4, 3.0, 1.2), 0xe8eef0, { ink: 0.03 }); body.position.y = 1.5; g.add(body);
  const inside = L.mesh(new THREE.BoxGeometry(1.2, 2.8, 0.1), 0xf8fcff, { ink: 0 }); inside.position.set(0, 1.5, 0.56); g.add(inside);
  for (const y of [0.9, 1.6, 2.3]) { const sh = L.mesh(new THREE.BoxGeometry(1.2, 0.05, 0.6), 0xb8d8e8, { ink: 0, shadow: false }); sh.position.set(0, y, 0.32); g.add(sh); }
  const milk = L.mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), 0xf4f4f4, { ink: 0.01 }); milk.position.set(-0.35, 1.88, 0.35); g.add(milk);
  const jar = L.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 12), 0xd85a3a, { ink: 0.01 }); jar.position.set(0.35, 1.04, 0.35); g.add(jar);
  const crumbs = L.mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 12), 0xb8b0a0, { ink: 0 }); crumbs.position.set(0.1, 2.34, 0.35); g.add(crumbs);
  const pivot = new THREE.Group(); pivot.position.set(-0.7, 0, 0.62); g.add(pivot);
  const door = L.mesh(new THREE.BoxGeometry(1.4, 3.0, 0.1), 0xe0e8ec, { ink: 0.03 }); door.position.set(0.7, 1.5, 0); pivot.add(door);
  const handle = L.mesh(new THREE.BoxGeometry(0.06, 0.8, 0.08), 0x8a9aa4, { ink: 0 }); handle.position.set(1.25, 1.7, 0.08); pivot.add(handle);
  return { root: g, pivot };
}
function oshiire() {
  const g = new THREE.Group(); const W = 3.6, H = 4.0, D = 1.8; const wood = 0x7a5a3a;
  const back = L.mesh(new THREE.BoxGeometry(W, H, 0.1), 0x5a4a3a, { ink: 0 }); back.position.set(0, H / 2, -D / 2); g.add(back);
  for (const s of [-1, 1]) { const sd = L.mesh(new THREE.BoxGeometry(0.1, H, D), wood, { ink: 0.01 }); sd.position.set(s * W / 2, H / 2, 0); g.add(sd); }
  const top = L.mesh(new THREE.BoxGeometry(W, 0.12, D), wood, { ink: 0.01 }); top.position.set(0, H, 0); g.add(top);
  const mid = L.mesh(new THREE.BoxGeometry(W, 0.12, D), wood, { ink: 0.01 }); mid.position.set(0, 1.6, 0); g.add(mid);
  for (let i = 0; i < 3; i++) { const b = L.mesh(new THREE.BoxGeometry(0.9, 0.7, 1.0), [0xc8a070, 0xb89060, 0xd8b080][i], { ink: 0.01 }); b.position.set(-1.1 + i * 1.1, 0.35, -0.2); g.add(b); }
  const futon = L.mesh(new THREE.BoxGeometry(3.2, 0.3, 1.5), 0xf4f0f8, { ink: 0.01 }); futon.position.set(0, 1.81, -0.05); g.add(futon);
  const quilt = L.mesh(new THREE.BoxGeometry(1.5, 0.2, 1.4), 0xd87a9a, { ink: 0.01 }); quilt.position.set(0.8, 2.0, -0.05); g.add(quilt);
  const pillow = L.mesh(new THREE.BoxGeometry(0.6, 0.18, 0.4), 0xf8f0c8, { ink: 0.01 }); pillow.position.set(-1.3, 2.05, -0.2); g.add(pillow);
  const cup = L.mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.18, 10), 0x4a7aa8, { ink: 0.005 }); cup.position.set(1.45, 2.06, 0.3); g.add(cup);
  const doors = [0, 1, 2, 3].map(i => { const d = new THREE.Mesh(new THREE.BoxGeometry(W / 2, H / 2 - 0.1, 0.08), new THREE.MeshToonMaterial({ map: fusumaTex(i) })); d.castShadow = true; g.add(d); return d; });
  const setDoors = (openTop) => { doors[0].position.set(-W / 4, H * 0.75, D / 2 + 0.06); doors[1].position.set(W / 4 - openTop * (W / 2 - 0.05), H * 0.75, D / 2 + 0.12);
    doors[2].position.set(-W / 4, H * 0.25 + 0.05, D / 2 + 0.06); doors[3].position.set(W / 4, H * 0.25 + 0.05, D / 2 + 0.12); };
  setDoors(0); return { root: g, setDoors };
}
function secCam() { const g = new THREE.Group(); const b = L.mesh(new THREE.BoxGeometry(0.42, 0.3, 0.36), 0xf4f4f4, { ink: 0.01 }); g.add(b);
  const lens = L.mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 16), 0x1a1a22, { ink: 0 }); lens.rotation.x = Math.PI / 2; lens.position.z = 0.22; g.add(lens);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 })); led.position.set(0.14, 0.09, 0.19); g.add(led); g.userData.led = led; return g; }
function phone() {
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 640; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(); const body = L.mesh(new THREE.BoxGeometry(0.9, 1.6, 0.08), 0x1a1a1e, { ink: 0.01 }); g.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.46), new THREE.MeshBasicMaterial({ map: tex })); scr.position.z = 0.045; g.add(scr);
  const draw = (x, on) => { const c = cv.getContext('2d'); c.fillStyle = '#20302a'; c.fillRect(0, 0, 360, 640);
    c.fillStyle = '#7a8a6a'; c.fillRect(0, 420, 360, 220); c.fillStyle = '#9aa894'; c.fillRect(40, 150, 90, 270); c.fillStyle = '#6a5a4a'; c.fillRect(210, 330, 120, 30);
    if (on) { c.fillStyle = '#0a0a0a'; c.beginPath(); c.ellipse(x, 300, 26, 30, 0, 0, 7); c.fill(); c.fillRect(x - 32, 330, 64, 130); c.fillRect(x - 26, 460, 20, 70); c.fillRect(x + 6, 460, 20, 70); }
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, 0, 360, 70); c.fillStyle = '#ff3030'; c.beginPath(); c.arc(30, 35, 11, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '900 34px Cap, Inter, sans-serif'; c.fillText('LIVE  CAM 1', 52, 47);
    c.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = 0; y < 640; y += 6) c.fillRect(0, y, 360, 1); tex.needsUpdate = true; };
  draw(0, false); return { root: g, draw };
}

export async function build(ctx, TL) {
  const { scene } = ctx;
  const LN = TL.lines; const B = TL.beats; const has = b => B[b] != null; const BT = b => LN[B[b]].t0;
  const wq = (b, ...ws) => { if (!has(b)) return null; for (const w of ws) { const x = TL.words.find(o => o.line === B[b] && o.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w)); if (x) return x.t0; } return null; };
  const wt = (b, ...ws) => wq(b, ...ws) ?? (has(b) ? BT(b) : -99);
  const blink = (t, s = 0) => (((t + s * 1.37) % 2.9) < 0.11 ? 1 : 0);
  L.LIGHTS.home = { top: 0x2a3a6a, hor: 0x6a5a7a, fog: [40, 200], sunPos: [0.3, 0.9, 0.5], sunCol: 0xffe4c0, sunI: 2.2, hemiSky: 0xfff0dc, hemiGround: 0x8a7a5a, hemiI: 1.6, exposure: 1.05 };
  L.LIGHTS.night = { top: 0x0a1030, hor: 0x2a2a5a, fog: [40, 200], sunPos: [0.4, 0.85, 0.5], sunCol: 0xc0d0ff, sunI: 1.8, hemiSky: 0x9aa8e8, hemiGround: 0x4a4a6a, hemiI: 1.5, exposure: 1.12 };
  L.LIGHTS.office = { top: 0x9ac0e8, hor: 0xe8f0f8, fog: [40, 200], sunPos: [-0.3, 0.9, 0.4], sunCol: 0xf4f8ff, sunI: 2.2, hemiSky: 0xe8f0ff, hemiGround: 0x8a8a9a, hemiI: 1.5, exposure: 1.02 };

  // ---- HOUSE (x=0)
  scene.add(floor(0, 0, 14, 12, tatami, [4, 4]));
  scene.add(wall(0, 3, -5, 14, 6, 0, plaster, [5, 1])); scene.add(wall(-7, 3, 1, 12, 6, Math.PI / 2, plaster, [4, 1])); scene.add(wall(7, 3, 1, 12, 6, -Math.PI / 2, plaster, [4, 1])); scene.add(wall(0, 3, 7, 14, 6, Math.PI, plaster, [5, 1]));
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), L.toon(0xd8ccb8)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 6, 1); scene.add(ceil);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.5, 16), new THREE.MeshBasicMaterial({ color: 0xfff4d8 })); lamp.position.set(0.5, 5.2, -0.5); scene.add(lamp);
  const FR = fridge(); FR.root.position.set(-4.6, 0, -4.2); scene.add(FR.root);
  const table = L.mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.12, 24), 0x8a5a34, { ink: 0.02 }); table.position.set(1.0, 0.75, 0.6); scene.add(table);
  for (const s of [-1, 1]) { const lg = L.mesh(new THREE.BoxGeometry(0.12, 0.7, 1.6), 0x6a4a2a, { ink: 0 }); lg.position.set(1.0 + s * 0.6, 0.35, 0.6); scene.add(lg); }
  const bowl = L.mesh(new THREE.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0xc83a3a, { ink: 0.01 }); bowl.position.set(1.0, 1.08, 1.45); scene.add(bowl);
  const cush = []; for (const [x, z] of [[1.0, 2.1], [-0.6, 0.4], [2.6, 0.4]]) { const c = L.mesh(new THREE.BoxGeometry(1.1, 0.18, 1.1), 0x3a5a8a, { ink: 0.01 }); c.position.set(x, 0.09, z); scene.add(c); cush.push(c); }
  const shelf = L.mesh(new THREE.BoxGeometry(2.0, 0.12, 0.6), 0x7a5a3a, { ink: 0.01 }); shelf.position.set(-2.0, 3.2, -4.68); scene.add(shelf);
  const CAM = secCam(); CAM.position.set(-2.0, 3.42, -4.55); scene.add(CAM);
  const OS = oshiire(); OS.root.position.set(3.0, 0, -4.05); scene.add(OS.root);

  // ---- OFFICE (x=300)
  scene.add(floor(OX, 0, 16, 14, (g, W, H) => { g.fillStyle = '#8a92a0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#7a8290'; g.lineWidth = 3; g.strokeRect(0, 0, W, H); }, [6, 6]));
  scene.add(wall(OX, 3, -5, 16, 6, 0, (g, W, H) => { g.fillStyle = '#e4e8ee'; g.fillRect(0, 0, W, H); g.fillStyle = '#9ac4ea'; g.fillRect(30, 40, 196, 130); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(30, 40, 196, 130); }, [3, 1]));
  const desk = L.mesh(new THREE.BoxGeometry(4.0, 0.12, 1.8), 0xd8c8a8, { ink: 0.02 }); desk.position.set(OX, 1.5, -2.4); scene.add(desk);
  const mon = L.mesh(new THREE.BoxGeometry(1.8, 1.1, 0.08), 0x1a1a1e, { ink: 0.01 }); mon.position.set(OX - 0.5, 2.3, -3.0); scene.add(mon);
  const monS = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.96), new THREE.MeshBasicMaterial({ map: L.canvasTex(256, 160, (g, W, H) => { g.fillStyle = '#eef4fa'; g.fillRect(0, 0, W, H); g.fillStyle = '#4a7ab8'; for (let i = 0; i < 6; i++) g.fillRect(16, 16 + i * 22, 120 + (i * 37) % 100, 10); }) })); monS.position.set(OX - 0.5, 2.3, -2.955); scene.add(monS);
  const chair = L.mesh(new THREE.BoxGeometry(1.0, 0.15, 1.0), 0x2a2a3a, { ink: 0.01 }); chair.position.set(OX, 0.95, -0.9); scene.add(chair);
  const PH = phone(); scene.add(PH.root);

  // ---- BATHROOM (x=600)
  scene.add(floor(BX, 0, 10, 10, tiles, [6, 6]));
  scene.add(wall(BX, 3, -3, 10, 6, 0, tiles, [6, 4])); scene.add(wall(BX - 3.2, 3, 1, 8, 6, Math.PI / 2, tiles, [5, 4]));
  const tub = L.mesh(new THREE.BoxGeometry(2.6, 1.0, 1.6), 0xf4f8fa, { ink: 0.02 }); tub.position.set(BX - 1.6, 0.5, -2.1); scene.add(tub);
  const pipe = L.mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), 0xb8c0c8, { ink: 0 }); pipe.position.set(BX - 1.6, 4.0, -2.9); scene.add(pipe);
  const head = L.mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.18, 16), 0xb8c0c8, { ink: 0.005 }); head.position.set(BX - 1.6, 4.7, -2.6); head.rotation.x = 0.6; scene.add(head);
  const drops = []; for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 4), new THREE.MeshBasicMaterial({ color: 0x9ad8ff })); scene.add(d); drops.push(d); }
  const steam = []; for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshToonMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); scene.add(s); steam.push(s); }
  const duck = L.mesh(new THREE.SphereGeometry(0.2, 12, 10), 0xffd23a, { ink: 0.01 }); duck.position.set(BX - 0.9, 1.08, -1.6); scene.add(duck);

  // ---- cast
  const man = L.human({ shirt: 0xf4f4f4, pants: 0x2a2a3a, hat: 'none', skin: 0xf2d0b0, boots: 0x2a2a2a });
  const tie = L.mesh(new THREE.BoxGeometry(0.12, 0.42, 0.04), 0x2a4a8a, { ink: 0 }); tie.position.set(0, 1.5, 0.29); man.body.add(tie);
  const hair = L.mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.3), 0x1a1a1a, { ink: 0.01 }); hair.position.y = 0.05; man.headG.add(hair);
  const woman = L.human({ shirt: 0x8a6aa8, pants: 0x5a4a6a, hat: 'none', skin: 0xf0c8a8, scale: 0.92 });
  const whair = L.mesh(new THREE.SphereGeometry(0.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.7), 0x4a4a4a, { ink: 0.01 }); whair.position.set(0, 0.06, -0.1); whair.rotation.x = -0.55; woman.headG.add(whair);
  const turban = L.mesh(new THREE.SphereGeometry(0.42, 16, 10), 0xf4a8c0, { ink: 0.01 }); turban.scale.set(1, 0.8, 1); turban.position.y = 0.32; woman.headG.add(turban);
  const towel = L.mesh(new THREE.TorusGeometry(0.33, 0.1, 8, 18), 0xf4a8c0, { ink: 0.01 }); towel.rotation.x = Math.PI / 2; towel.position.y = 1.78; woman.body.add(towel);
  const cops = [0, 1].map(i => L.human({ shirt: 0x1a2a5a, pants: 0x1a2a4a, hat: 'cap', hatCol: 0x1a2a5a, skin: [0xf2d0b0, 0xe8c0a0][i] }));
  const cup = L.mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.26, 14, 1, true), 0xf4f4f4, { ink: 0.01 }); cup.position.y = -0.82; man.armR.add(cup);
  const actors = [man, woman, ...cops];
  for (const h of actors) { scene.add(h.root); h.root.visible = false; }
  const place = (h, x, z, yaw, pose = {}) => { h.root.visible = true; h.root.position.set(x, pose.y || 0, z); h.root.rotation.set(0, yaw, 0); L.poseHuman(h, pose); };
  const sit = h => { h.legL.rotation.x = h.legR.rotation.x = -1.45; };
  const SFX = []; const sfx = (t, name, gain = 1) => SFX.push({ t: +t.toFixed(3), name, gain });
  function hideAll() { for (const a of actors) a.root.visible = false; PH.root.visible = false; drops.forEach(d => d.visible = false); steam.forEach(s => s.visible = false);
    turban.visible = towel.visible = false; cup.visible = false; whair.visible = true; OS.setDoors(0); FR.pivot.rotation.y = 0; CAM.userData.led.visible = true; }
  const S = []; const shot = (beat, light, fn) => { if (has(beat)) S.push({ beat, t0: BT(beat), light, fn }); };

  // S0 HOOK — frame 0: the fridge door is swinging open on a half-empty fridge; the man stares
  const tDis = wt('hook', 'disappearing', 'food'); sfx(0, 'jam_clunk', 0.5); sfx(tDis, 'stamp', 0.7); sfx(tDis + 0.1, 'sad_trombone', 0.5);
  shot('hook', 'night', (t, lt) => {
    FR.pivot.rotation.y = -lerp(0.5, 1.9, ease(clamp(t / 0.9)));
    const tT = -1, turn = ease(clamp((t - tT) / 0.35));
    place(man, -2.9, -3.0, lerp(-2.18, 0.25, turn), { expr: t > tT ? 'shocked' : 'worried', blink: blink(t, 1), armL: [-0.4, 0.5], armR: [-1.35 - 0.2 * Math.sin(t * 6), 0.35], look: [0.3, -0.2] }); cup.visible = true;
    return { cam: L.camAt([{ t: 0, p: [-2.0, 2.4, 2.4], l: [-3.5, 1.8, -3.6], fov: 46, roll: 2 }, { t: 3.2, p: [-2.2, 2.3, 1.6], l: [-3.4, 1.8, -3.5], fov: 44, roll: -1 }], lt), sun: v3(-3, 0, -3), shadowR: 8 };
  });

  // S1 alone: eats alone at the low table, empty cushions, side-eyes the room — WHO?
  const tWho = wt('alone', 'who'); sfx(tWho, 'stamp', 0.7);
  shot('alone', 'night', (t, lt) => {
    place(man, 1.0, 2.1, Math.PI, { y: 0.15, expr: 'worried', blink: blink(t, 1), look: [Math.sin(t * 2.6) > 0 ? 0.8 : -0.8, 0], headYaw: 0.5 * Math.sin(t * 2.6), armR: [-1.1, -0.1] }); sit(man);
    return { cam: L.camAt([{ t: 0, p: [1.0, 2.7, -3.6], l: [1.0, 1.3, 1.8], fov: 46 }, { t: 1.5, p: [1.0, 2.6, -3.1], l: [1.0, 1.3, 1.8], fov: 46 }], lt), sun: v3(1, 0, 1), shadowR: 8 };
  });

  // S2 cameras: he sets a small security camera on the shelf, its red light blinks
  const tCam = wt('cams', 'cameras', 'hid'); sfx(tCam, 'shutter', 1); sfx(wt('cams', 'phone'), 'ping', 0.7);
  shot('cams', 'home', (t, lt) => {
    place(man, -2.0, -3.6, Math.PI, { expr: 'determined', blink: blink(t, 1), armL: [-2.7, 0.15], armR: [-2.7, -0.15], headPitch: -0.3 });
    CAM.userData.led.visible = (t * 3) % 1 < 0.6;
    return { cam: L.camAt([{ t: 0, p: [-1.2, 3.3, -2.3], l: [-2.0, 3.3, -4.6], fov: 44 }, { t: 1.7, p: [-1.3, 3.4, -2.7], l: [-2.0, 3.3, -4.6], fov: 44 }], lt), sun: v3(-2, 0, -4), shadowR: 6 };
  });

  // S3 phone: at the office desk, his phone lights up — a figure walks across his empty living room
  const tSome = wt('phone', 'someone'); sfx(wt('phone', 'phone') - 0.05, 'ping', 1); sfx(tSome, 'stamp', 0.7);
  shot('phone', 'office', (t, lt) => {
    place(man, OX, -0.9, Math.PI, { y: 0.1, expr: t > tSome ? 'shocked' : 'neutral', blink: blink(t, 2), armL: [-1.5, 0.3], armR: [-1.5, -0.3], headPitch: 0.25 }); sit(man);
    const k = clamp((t - tSome + 0.2) / 1.8); PH.draw(lerp(-40, 400, k), t > tSome - 0.2);
    PH.root.visible = true; PH.root.position.set(OX + 0.15, 2.4, -1.6); PH.root.rotation.set(-0.2, 0, 0);
    return { cam: L.camAt([{ t: 0, p: [OX + 1.3, 3.0, 0.6], l: [OX + 0.1, 2.35, -1.6], fov: 44 }, { t: 2, p: [OX + 1.2, 2.95, 0.3], l: [OX + 0.1, 2.35, -1.6], fov: 42 }], lt), sun: v3(OX, 0, -1), shadowR: 6 };
  });

  // S4 police: two officers in the room, one slides open the top closet door
  const tOpen = wt('police', 'opened', 'closet'); sfx(BT('police'), 'drums', 0.5); sfx(tOpen, 'slide', 1);
  shot('police', 'home', (t, lt) => {
    const o = ease(clamp((t - tOpen) / 0.5)); OS.setDoors(o);
    place(cops[0], 3.4 + o * 1.0, -2.3, Math.PI - 0.2, { expr: 'determined', blink: blink(t, 2), armR: [-1.9, -0.3] });
    place(cops[1], 1.3, -1.5, Math.PI - 0.6, { expr: 'worried', blink: blink(t, 3), armL: [-0.7, 0.2] });
    return { cam: L.camAt([{ t: 0, p: [1.6, 3.0, 5.2], l: [3.0, 2.3, -3.6], fov: 50 }, { t: 1.5, p: [1.8, 3.0, 4.6], l: [3.0, 2.4, -3.8], fov: 50 }], lt), sun: v3(3, 0, -3), shadowR: 8 };
  });

  // S5 reveal: a woman sits on a futon in the top of the closet and gives a small wave; officers frozen
  const tYear = wt('reveal', 'year'); sfx(BT('reveal'), 'stamp', 0.8); sfx(tYear, 'harp', 0.7);
  shot('reveal', 'home', (t, lt) => {
    OS.setDoors(1);
    place(woman, 3.9, -4.3, -0.1, { y: 0.88, expr: 'worried', blink: blink(t, 1), armR: [-2.5 + 0.25 * Math.sin(t * 9), 0.7], armL: [-0.5, 0.1] }); sit(woman);
    place(cops[0], 5.0, -1.6, Math.PI - 0.5, { expr: 'shocked', blink: 0, armL: [-0.6, 0.3] });
    return { cam: L.camAt([{ t: 0, p: [3.6, 2.8, 2.4], l: [3.8, 2.4, -4.2], fov: 46 }, { t: 2.0, p: [3.6, 2.8, 1.6], l: [3.8, 2.4, -4.2], fov: 44 }], lt), sun: v3(3, 0, -4), shadowR: 7 };
  });

  // S6 end: the bathroom — shower running, steam, a towel turban; the officers peek in
  const tSh = wt('end', 'showers'); sfx(BT('end'), 'shower', 0.9); sfx(tSh, 'stamp', 1);
  shot('end', 'home', (t, lt) => {
    drops.forEach((d, i) => { const k = (t * 2.2 + i / drops.length) % 1; d.visible = true; d.position.set(BX - 1.6 + Math.sin(i * 2.3) * 0.32, 4.5 - k * 3.6, -2.4 + Math.cos(i * 1.7) * 0.3); });
    steam.forEach((s, i) => { const k = (t * 0.5 + i / steam.length) % 1; s.visible = true; s.position.set(BX - 2.4 + (i % 4) * 0.7, 1.4 + k * 3, -2.2 + Math.sin(i) * 0.4); s.scale.setScalar(0.6 + k * 1.4); s.material.opacity = 0.5 * (1 - k); });
    turban.visible = towel.visible = true; whair.visible = false;
    place(woman, BX + 0.3, -1.4, 0.0, { expr: 'happy', blink: blink(t, 1), armR: [-1.2, -0.3], armL: [-0.4, 0.1] });
    cops.forEach((c, i) => place(c, BX + 1.4 + i * 0.6, 0.4 + i * 1.0, -0.6, { expr: 'shocked', blink: 0, headYaw: -0.2 }));
    return { cam: L.camAt([{ t: 0, p: [BX + 0.7, 2.8, 5.0], l: [BX + 0.7, 2.0, -1.0], fov: 50 }, { t: 1.8, p: [BX + 0.7, 2.7, 4.4], l: [BX + 0.7, 2.0, -1.0], fov: 50 }], lt), sun: v3(BX, 0, -1), shadowR: 8 };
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
    L.stamp('st2008', '2008', t < 2.0, 0, t);
    L.stamp('stgone', 'GONE', has('hook') && t >= tDis && t < BT('alone') - 0.05, tDis, t);
    L.stamp('stwho', 'WHO?', has('alone') && t >= tWho && t < BT('cams') - 0.05, tWho, t);
    L.stamp('stcam', 'CAMERAS', has('cams') && t >= tCam && t < BT('phone') - 0.05, tCam, t);
    L.stamp('stlive', 'SOMEONE?!', has('phone') && t >= tSome && t < BT('police') - 0.05, tSome, t);
    L.stamp('stpol', 'POLICE', has('police') && t >= BT('police') && t < BT('reveal') - 0.05, BT('police'), t);
    L.stamp('styear', '~1 YEAR', has('reveal') && t >= tYear && t < BT('end') - 0.05, tYear, t);
    L.stamp('stshow', 'SHOWERS', has('end') && t >= tSh, tSh, t);
    L.captions(TL.words, t, new Set(['2008', 'JAPAN', 'FOOD', 'DISAPPEARING', 'ALONE', 'WHO', 'CAMERAS', 'PHONE', 'SOMEONE', 'POLICE', 'CLOSET', 'WOMAN', 'YEAR', 'SHOWERS']));
  }
  return { frame, SFX };
}
