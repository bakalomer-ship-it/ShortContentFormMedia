// Actually Happened — shared 3D toolkit (three.js). Toy-like toon world, painted faces, captions.
import * as THREE from 'three';
export { THREE };

export const W = 1080, H = 1920, FPS = 30;
export const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10); // smootherstep
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------------------------------------------------------------- renderer / scene
export function setup(opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  document.getElementById('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 2000);
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x8a5a3a, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 300;
  scene.add(sun); scene.add(sun.target);
  const sky = makeSky(); scene.add(sky);
  scene.fog = new THREE.Fog(0xcfe0ee, 60, 520);
  return { renderer, scene, camera, hemi, sun, sky };
}

export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x3f86d8) }, hor: { value: new THREE.Color(0xcfe0ee) }, sunDir: { value: v3(0.3, 0.4, -1).normalize() }, sunCol: { value: new THREE.Color(0xfff2d0) } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP;
      void main(){ float h = clamp(vP.y,0.0,1.0); vec3 c = mix(hor, top, pow(h,0.55));
        float s = max(dot(vP, sunDir),0.0); c += sunCol*pow(s,400.0)*1.2 + sunCol*pow(s,8.0)*0.18;
        gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
      }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat); m.renderOrder = -10; return m;
}

export function setLight(ctx, L) {
  // L: {top, hor, fog:[near,far], sunPos:[x,y,z], sunCol, sunI, hemiSky, hemiGround, hemiI, exposure}
  const { sky, scene, sun, hemi, renderer } = ctx;
  sky.material.uniforms.top.value.set(L.top); sky.material.uniforms.hor.value.set(L.hor);
  scene.fog.color.set(L.hor); scene.fog.near = L.fog[0]; scene.fog.far = L.fog[1];
  const sp = v3(...L.sunPos).normalize(); sky.material.uniforms.sunDir.value.copy(sp);
  sky.material.uniforms.sunCol.value.set(L.sunCol);
  sun.color.set(L.sunCol); sun.intensity = L.sunI; hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = L.hemiI;
  renderer.toneMappingExposure = L.exposure ?? 1.05; ctx.sunDirVec = sp;
}
export function aimSun(ctx, center, radius = 30) {
  const { sun } = ctx; const c = center.clone();
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(ctx.sunDirVec, 150);
  const s = sun.shadow.camera; s.left = -radius; s.right = radius; s.top = radius; s.bottom = -radius; s.updateProjectionMatrix();
}
export const LIGHTS = {
  day: { top: 0x3a7fd6, hor: 0xd6e4ee, fog: [80, 600], sunPos: [0.55, 0.75, 0.45], sunCol: 0xfff1dc, sunI: 2.7, hemiSky: 0xc4dcff, hemiGround: 0x9a6440, hemiI: 1.05, exposure: 1.0 },
  golden: { top: 0x5a78c8, hor: 0xffc585, fog: [60, 520], sunPos: [-0.6, 0.16, -0.75], sunCol: 0xffb36b, sunI: 3.0, hemiSky: 0xa0a0e8, hemiGround: 0x9a5a4a, hemiI: 1.35, exposure: 1.02 },
  dusk: { top: 0x3a4aa8, hor: 0xb8b0e8, fog: [80, 600], sunPos: [0.45, 0.8, 0.35], sunCol: 0xe0e4ff, sunI: 2.4, hemiSky: 0xaab8ff, hemiGround: 0x7a5a7a, hemiI: 1.6, exposure: 1.12 },
};

// ---------------------------------------------------------------- materials
const grad = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const matCache = new Map();
export function toon(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!extra.map && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
  if (!extra.map) matCache.set(key, m); return m;
}
const INK = new THREE.MeshBasicMaterial({ color: 0x1c1418, side: THREE.BackSide });
export function outline(mesh, w = 0.025) {
  const o = new THREE.Mesh(mesh.geometry, INK); o.scale.setScalar(1);
  o.onBeforeRender = () => {}; o.userData.ink = true;
  // inflate along normals using a custom geometry copy
  const g = mesh.geometry.clone(); const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w);
  o.geometry = g; o.castShadow = false; mesh.add(o); return o;
}
export function mesh(geo, color, { ink = 0.02, shadow = true, recv = true, mat } = {}) {
  const m = new THREE.Mesh(geo, mat || toon(color)); m.castShadow = shadow; m.receiveShadow = recv;
  if (ink) outline(m, ink); return m;
}

// ---------------------------------------------------------------- canvas textures
export function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.userData = { canvas: c, ctx: g }; return t;
}
export function speckle(g, w, h, base, cols, n, rmin, rmax, seed = 1) {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.25 + r() * 0.5; g.beginPath(); g.ellipse(r() * w, r() * h, rmin + r() * (rmax - rmin), (rmin + r() * (rmax - rmin)) * 0.6, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- faces
// Painted faces on a cap that hugs the head sphere. expr: neutral happy smug worried shocked sad angry determined
export function drawFace(g, S, f) {
  g.clearRect(0, 0, S, S);
  const ink = '#1c1418', cx = S / 2, ey = S * 0.42, ex = S * (f.eyeGap ?? 0.17), er = S * (f.eyeR ?? 0.095);
  const e = f.expr || 'neutral', blink = f.blink || 0, lx = (f.look?.[0] || 0) * er * 0.45, ly = (f.look?.[1] || 0) * er * 0.4;
  const open = { shocked: 1.25, happy: 0.75, smug: 0.55, sad: 0.8, angry: 0.75, determined: 0.7, worried: 1, neutral: 1 }[e] * (1 - blink);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    if (open < 0.12) { g.strokeStyle = ink; g.lineWidth = S * 0.022; g.beginPath(); g.moveTo(x - er, ey); g.quadraticCurveTo(x, ey + er * 0.4, x + er, ey); g.stroke(); continue; }
    g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = S * 0.016;
    g.beginPath(); g.ellipse(x, ey, er * 0.88, er * open * 1.05, 0, 0, 7); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.ellipse(x, ey, er * 0.88, er * open * 1.05, 0, 0, 7); g.clip();
    g.fillStyle = ink; g.beginPath(); g.arc(x + lx, ey + ly + er * 0.08, er * (e === 'shocked' ? 0.3 : 0.45), 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + lx + er * 0.15, ey + ly - er * 0.12, er * 0.12, 0, 7); g.fill();
    if (e === 'smug') { g.fillStyle = f.lid || '#e8b08a'; g.fillRect(x - er, ey - er * 1.3, er * 2, er * 0.95); g.strokeStyle = ink; g.beginPath(); g.moveTo(x - er, ey - er * 0.36); g.lineTo(x + er, ey - er * 0.36); g.stroke(); }
    g.restore();
    // brows
    g.strokeStyle = ink; g.lineWidth = S * (f.browW ?? 0.03); const by = ey - er * 1.45;
    const tilt = { angry: 0.5, determined: 0.35, worried: -0.45, sad: -0.4, shocked: -0.1, smug: 0.15, happy: -0.05, neutral: 0 }[e] * (f.browMul ?? 1);
    const lift = e === 'shocked' ? -er * 0.45 : 0;
    const xo = x + s * er * 0.85, xi = x - s * er * 0.85; // outer / inner brow ends
    g.beginPath(); g.moveTo(xo, by + lift - tilt * er * 0.55); g.lineTo(xi, by + lift + tilt * er * 0.55); g.stroke();
  }
  // moustache
  if (f.moustache) { g.fillStyle = f.moustache; g.beginPath(); const my = S * 0.66; g.moveTo(cx, my - S * 0.02);
    g.bezierCurveTo(cx - S * 0.1, my - S * 0.07, cx - S * 0.22, my - S * 0.02, cx - S * 0.26, my - S * 0.07);
    g.bezierCurveTo(cx - S * 0.22, my + S * 0.06, cx - S * 0.08, my + S * 0.04, cx, my + S * 0.02);
    g.bezierCurveTo(cx + S * 0.08, my + S * 0.04, cx + S * 0.22, my + S * 0.06, cx + S * 0.26, my - S * 0.07);
    g.bezierCurveTo(cx + S * 0.22, my - S * 0.02, cx + S * 0.1, my - S * 0.07, cx, my - S * 0.02); g.fill(); }
  if (f.noMouth) return;
  // mouth
  const my = S * (f.mouthY ?? 0.72), mw = S * 0.11, talk = f.talk || 0;
  g.strokeStyle = ink; g.lineWidth = S * 0.022; g.fillStyle = '#5a1e22';
  if (talk > 0.15 || e === 'shocked') { const o = e === 'shocked' ? 0.09 : 0.035 + talk * 0.05; g.beginPath(); g.ellipse(cx, my, mw * 0.55, S * o, 0, 0, 7); g.fill(); g.stroke(); }
  else if (e === 'happy') { g.beginPath(); g.arc(cx, my - S * 0.05, mw, 0.25, Math.PI - 0.25); g.stroke(); }
  else if (e === 'smug') { g.beginPath(); g.moveTo(cx - mw * 0.8, my); g.quadraticCurveTo(cx + mw * 0.2, my + S * 0.03, cx + mw, my - S * 0.04); g.stroke(); }
  else if (e === 'sad' || e === 'worried') { g.beginPath(); g.arc(cx, my + S * 0.06, mw * 0.8, Math.PI + 0.4, -0.4); g.stroke(); }
  else if (e === 'angry' || e === 'determined') { g.beginPath(); g.moveTo(cx - mw * 0.8, my); g.lineTo(cx + mw * 0.8, my); g.stroke(); }
  else { g.beginPath(); g.moveTo(cx - mw * 0.6, my); g.quadraticCurveTo(cx, my + S * 0.02, cx + mw * 0.6, my); g.stroke(); }
}
export function faceCap(r, S = 256, opts = {}) {
  const tex = canvasTex(S, S, () => {});
  const geo = new THREE.SphereGeometry(r * 1.012, 32, 20, Math.PI / 2 - 1.0, 2.0, Math.PI / 2 - 0.95, 1.9);
  const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: tex, transparent: true, gradientMap: grad, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 2; m.userData.tex = tex; m.userData.S = S; m.userData.base = opts; m.userData.key = '';
  m.userData.set = (f) => { const ff = { ...opts, ...f }; const k = JSON.stringify(ff); if (k === m.userData.key) return; m.userData.key = k; drawFace(tex.userData.ctx, S, ff); tex.needsUpdate = true; };
  m.userData.set({}); return m;
}

// ---------------------------------------------------------------- characters
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
export function human(o = {}) {
  const P = { skin: 0xf0b48a, shirt: 0xa8925a, pants: 0x6e6040, boots: 0x3a2a20, hat: 'slouch', hatCol: 0x8a7a50, scale: 1, moustache: null, belly: 1, ...o };
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const legL = new THREE.Group(), legR = new THREE.Group();
  for (const [lg, x] of [[legL, -0.15], [legR, 0.15]]) {
    lg.position.set(x, 0.95, 0); const l = mesh(capsule(0.13, 0.6), P.pants); l.position.y = -0.42; lg.add(l);
    const b = mesh(new THREE.SphereGeometry(0.16, 16, 10), P.boots); b.scale.set(1, 0.6, 1.4); b.position.set(0, -0.88, 0.06); lg.add(b); body.add(lg);
  }
  const torso = mesh(capsule(0.33 * P.belly, 0.42), P.shirt); torso.position.y = 1.32; torso.scale.set(1, 1, 0.85); body.add(torso);
  const belt = mesh(new THREE.CylinderGeometry(0.335 * P.belly, 0.335 * P.belly, 0.08, 24), 0x3a2a1a, { ink: 0 }); belt.position.y = 1.08; belt.scale.z = 0.85; body.add(belt);
  const armL = new THREE.Group(), armR = new THREE.Group();
  for (const [a, s] of [[armL, -1], [armR, 1]]) {
    a.position.set(s * 0.4, 1.62, 0); const u = mesh(capsule(0.1, 0.5), P.shirt); u.position.y = -0.32; a.add(u);
    const hnd = mesh(new THREE.SphereGeometry(0.11, 14, 10), P.skin); hnd.position.y = -0.68; a.add(hnd); a.rotation.z = s * 0.12; body.add(a);
  }
  const headG = new THREE.Group(); headG.position.y = 2.02; body.add(headG);
  const head = mesh(new THREE.SphereGeometry(0.36, 32, 24), P.skin, { ink: 0.022 }); head.scale.set(1, 1.06, 0.96); headG.add(head);
  const nose = mesh(new THREE.SphereGeometry(0.075, 14, 10), P.skin, { ink: 0.012 }); nose.position.set(0, -0.04, 0.35); headG.add(nose);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.08, 12, 8), P.skin, { ink: 0.012 }); e.position.set(s * 0.35, 0, 0); e.scale.set(0.6, 1, 1); headG.add(e); }
  const face = faceCap(0.36, 256, { moustache: P.moustache, lid: '#' + new THREE.Color(P.skin).getHexString() }); face.scale.copy(head.scale); headG.add(face);
  if (P.hat === 'slouch' || P.hat === 'wide') {
    const brim = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 32), P.hatCol, { ink: 0.015 }); brim.position.y = 0.24; headG.add(brim);
    const crown = mesh(new THREE.CylinderGeometry(0.3, 0.37, 0.3, 24), P.hatCol, { ink: 0.015 }); crown.position.y = 0.4; headG.add(crown);
    const band = mesh(new THREE.CylinderGeometry(0.372, 0.372, 0.07, 24), 0x4a3a22, { ink: 0 }); band.position.y = 0.29; headG.add(band);
    if (P.hat === 'slouch') { brim.rotation.z = 0.0; const flap = new THREE.Group(); brim.rotation.x = 0; brim.geometry = brim.geometry; brim.scale.set(1, 1, 1); brim.rotation.z = 0.18; }
  } else if (P.hat === 'cap') {
    const crown = mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.2, 28), P.hatCol, { ink: 0.015 }); crown.position.set(0, 0.36, -0.03); crown.scale.z = 1.05; headG.add(crown);
    const band = mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.1, 28), 0x8a1a1a, { ink: 0.01 }); band.position.set(0, 0.24, 0); headG.add(band);
    const peak = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24, 1, false, -Math.PI / 2, Math.PI), 0x1a1a1a, { ink: 0.01 }); peak.position.set(0, 0.2, 0.2); peak.rotation.x = 0.25; headG.add(peak);
  }
  root.scale.setScalar(P.scale);
  const H = { root, body, legL, legR, armL, armR, headG, face, P, talkT: [] };
  return H;
}
// pose a human. p: {walk:phase|null, speed, armL:[x,z], armR:[x,z], lean, headYaw, headPitch, bob, expr, look, talk, blink}
export function poseHuman(h, p = {}) {
  const ph = p.walk; const amp = p.walkAmp ?? 0.5;
  if (ph != null) { const s = Math.sin(ph * Math.PI * 2); h.legL.rotation.x = s * amp; h.legR.rotation.x = -s * amp; h.body.position.y = Math.abs(Math.cos(ph * Math.PI * 2)) * 0.06;
    h.armL.rotation.x = -s * amp * 0.8; h.armR.rotation.x = s * amp * 0.8; }
  else { h.legL.rotation.x = h.legR.rotation.x = 0; h.body.position.y = p.bob || 0; h.armL.rotation.x = 0; h.armR.rotation.x = 0; }
  if (p.armL) { h.armL.rotation.x = p.armL[0]; h.armL.rotation.z = -0.12 + (p.armL[1] || 0); } else h.armL.rotation.z = -0.12;
  if (p.armR) { h.armR.rotation.x = p.armR[0]; h.armR.rotation.z = 0.12 + (p.armR[1] || 0); } else h.armR.rotation.z = 0.12;
  h.body.rotation.x = p.lean || 0; h.headG.rotation.y = p.headYaw || 0; h.headG.rotation.x = p.headPitch || 0; h.headG.rotation.z = p.headRoll || 0;
  h.face.userData.set({ expr: p.expr || 'neutral', look: p.look || [0, 0], talk: p.talk || 0, blink: p.blink || 0 });
}

// ------------------------------------------- emu
let emuTex = null;
function emuBodyGeo(seed) {
  const g = new THREE.SphereGeometry(1, 20, 14); const p = g.attributes.position, r = rng(seed);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 + (y < 0.2 ? (r() * 0.16) : r() * 0.06); p.setXYZ(i, p.getX(i) * k, y * (y < -0.3 ? 1 + r() * 0.25 : 1), p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
const EMU_GEO = { body: null, neck: null, head: null, beak: null, shin: null, foot: null };
function emuGeos() {
  if (EMU_GEO.body) return EMU_GEO;
  EMU_GEO.body = emuBodyGeo(7);
  const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(0, 0.35, 0.08), v3(0, 0.7, 0.05), v3(0, 0.95, 0.12)]);
  EMU_GEO.neck = new THREE.TubeGeometry(curve, 16, 0.085, 10); EMU_GEO.head = new THREE.SphereGeometry(0.16, 20, 14);
  EMU_GEO.beak = new THREE.ConeGeometry(0.06, 0.2, 10); EMU_GEO.beak.rotateX(Math.PI / 2);
  EMU_GEO.shin = new THREE.CylinderGeometry(0.035, 0.03, 0.55, 8); EMU_GEO.foot = new THREE.BoxGeometry(0.16, 0.04, 0.22);
  return EMU_GEO;
}
export function emu(o = {}) {
  const P = { body: 0x4f4034, neck: 0x8796ad, lod: 0, scale: 1, ...o }; const G = emuGeos(); const ink = P.lod ? 0 : 0.02;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const torso = mesh(G.body, P.body, { ink: P.lod ? 0 : 0.03 }); torso.scale.set(0.5, 0.42, 0.7); torso.position.set(0, 1.25, -0.05); torso.rotation.x = -0.12; body.add(torso);
  const tail = mesh(new THREE.SphereGeometry(0.28, 12, 8), P.body, { ink }); tail.position.set(0, 1.28, -0.65); tail.scale.set(0.9, 0.9, 0.6); body.add(tail);
  const neckG = new THREE.Group(); neckG.position.set(0, 1.42, 0.42); body.add(neckG);
  const neck = mesh(G.neck, P.neck, { ink }); neckG.add(neck);
  const ruff = mesh(new THREE.SphereGeometry(0.17, 12, 8), P.body, { ink }); ruff.position.set(0, 0.06, 0.02); ruff.scale.set(1, 1.3, 1); neckG.add(ruff);
  const headG = new THREE.Group(); headG.position.set(0, 0.98, 0.12); neckG.add(headG);
  const head = mesh(G.head, P.neck, { ink: P.lod ? 0 : 0.014 }); head.scale.set(1, 0.95, 1.1); headG.add(head);
  const beak = mesh(G.beak, 0x3a3030, { ink: P.lod ? 0 : 0.01 }); beak.position.set(0, -0.03, 0.22); headG.add(beak);
  const tuft = mesh(new THREE.SphereGeometry(0.07, 8, 6), 0x3a3030, { ink: 0 }); tuft.position.set(0, 0.15, -0.02); headG.add(tuft);
  let face = null;
  if (!P.lod) { headG.scale.setScalar(1.5); face = faceCap(0.16, 192, { eyeGap: 0.2, eyeR: 0.16, noMouth: true, browW: 0.05, lid: '#8796ad' }); face.scale.copy(head.scale); headG.add(face); }
  else { headG.scale.setScalar(1.35); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); e.position.set(s * 0.065, 0.04, 0.13); headG.add(e); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })); pu.position.set(s * 0.065, 0.04, 0.17); headG.add(pu); } }
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.17, 1.05, 0); body.add(hip);
    const thigh = mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.5, 8), 0x6a6a70, { ink: P.lod ? 0 : 0.012 }); thigh.position.y = -0.25; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.5; hip.add(knee);
    const shin = mesh(G.shin, 0x6a6a70, { ink: P.lod ? 0 : 0.012 }); shin.position.y = -0.27; knee.add(shin);
    const foot = mesh(G.foot, 0x4a4a50, { ink: 0 }); foot.position.set(0, -0.55, 0.06); knee.add(foot);
    legs.push({ hip, knee, foot });
  }
  root.scale.setScalar(P.scale);
  return { root, body, neckG, headG, face, legs, P, isEmu: true };
}
// p: {phase, run(0..1 speed factor), peck(0..1), look, expr, blink, neckX}
export function poseEmu(e, p = {}) {
  const ph = (p.phase ?? 0) * Math.PI * 2, run = p.run ?? 0;
  e.legs.forEach((l, i) => {
    const s = Math.sin(ph + i * Math.PI), c = Math.cos(ph + i * Math.PI);
    const a = run * 0.75; l.hip.rotation.x = -s * a - 0.15 * run; l.knee.rotation.x = Math.max(0, c) * a * 1.3 + 0.1;
    l.foot.rotation.x = -l.hip.rotation.x - l.knee.rotation.x;
  });
  e.body.position.y = run ? Math.abs(Math.sin(ph)) * 0.12 * run - 0.05 * run : (p.bob || 0);
  e.body.rotation.x = run * 0.22 + (p.lean || 0);
  const peck = p.peck || 0; e.neckG.rotation.x = run * 0.35 + peck * 1.75 + (p.neckX || 0); e.headG.rotation.x = -peck * 0.6 - run * 0.2 + (p.headX || 0);
  e.headG.rotation.y = p.headYaw || 0; e.headG.rotation.z = p.headRoll || 0;
  if (e.face) e.face.userData.set({ expr: p.expr || 'neutral', look: p.look || [0, 0], blink: p.blink || 0 });
}

// ---------------------------------------------------------------- props
export function tree(seed = 1, s = 1) {
  const r = rng(seed), g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.18 * s, 0.32 * s, 5 * s, 8), 0xd8d0c0, { ink: 0.04 }); trunk.position.y = 2.5 * s; trunk.rotation.z = (r() - 0.5) * 0.2; g.add(trunk);
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.IcosahedronGeometry((1.3 + r() * 0.9) * s, 1), [0x6f8a4a, 0x7b9450, 0x5e7a42][i % 3], { ink: 0.05 }); c.position.set((r() - 0.5) * 2.6 * s, (5 + r() * 1.6) * s, (r() - 0.5) * 2.2 * s); c.scale.y = 0.7; g.add(c); }
  return g;
}
export function house() {
  const g = new THREE.Group();
  const wall = mesh(new THREE.BoxGeometry(8, 3.2, 6), 0xe9dcc0, { ink: 0.05 }); wall.position.y = 1.6; g.add(wall);
  const roofG = new THREE.CylinderGeometry(0.01, 6.2, 2.4, 4, 1); roofG.rotateY(Math.PI / 4); const roof = mesh(roofG, 0xa9b4b8, { ink: 0.05 }); roof.scale.set(1.3, 1, 1); roof.position.y = 4.4; g.add(roof);
  const ver = mesh(new THREE.BoxGeometry(8.6, 0.15, 2.2), 0x8a8f90, { ink: 0.03 }); ver.position.set(0, 2.9, 4.0); ver.rotation.x = 0.12; g.add(ver);
  for (const x of [-4, 0, 4]) { const p = mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 6), 0x7a5a3a, { ink: 0.02 }); p.position.set(x, 1.45, 5); g.add(p); }
  const door = mesh(new THREE.BoxGeometry(1.1, 2.1, 0.1), 0x6a4a2a, { ink: 0.02 }); door.position.set(-1.5, 1.05, 3.02); g.add(door);
  for (const x of [1.2, 2.9]) { const w = mesh(new THREE.BoxGeometry(1.1, 1, 0.1), 0x3a5a7a, { ink: 0.02 }); w.position.set(x, 1.8, 3.02); g.add(w); }
  const tank = mesh(new THREE.CylinderGeometry(1.1, 1.1, 2, 16), 0xb8c0c4, { ink: 0.04 }); tank.position.set(5.6, 1, 1.5); g.add(tank);
  return g;
}
export function fence(x0, z0, x1, z1, col = 0x7a5a3a) {
  const g = new THREE.Group(); const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 3);
  for (let i = 0; i <= n; i++) { const p = mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.4, 6), col, { ink: 0.02 }); p.position.set(lerp(x0, x1, i / n), 0.7, lerp(z0, z1, i / n)); g.add(p); }
  for (const y of [0.6, 1.15]) { const r = mesh(new THREE.CylinderGeometry(0.025, 0.025, d, 4), 0x5a5a5a, { ink: 0 }); r.rotation.z = Math.PI / 2; r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); r.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); g.add(r); }
  return g;
}
export function mesa(w, h, d, col = 0xb8583a) {
  const g = new THREE.Group(); const m = mesh(new THREE.CylinderGeometry(w * 0.8, w, h, 9), col, { ink: 0.3, shadow: false }); m.scale.z = d / w; m.position.y = h / 2; g.add(m); return g;
}
export function wheatField(x0, z0, x1, z1, n, seed = 3) {
  const geo = new THREE.ConeGeometry(0.09, 1.0, 5); geo.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, toon(0xe0b850), n); m.castShadow = false; m.receiveShadow = true; const r = rng(seed), d = new THREE.Object3D(), c = new THREE.Color();
  const pts = [];
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), z = lerp(z0, z1, r()); pts.push([x, z]); d.position.set(x, 0, z); d.rotation.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3); d.scale.set(1, 0.7 + r() * 0.5, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    c.setHSL(0.11 + r() * 0.03, 0.62, 0.52 + r() * 0.12); m.setColorAt(i, c); }
  m.userData.pts = pts; m.userData.r = r; return m;
}
export function setWheatHeight(m, f) { // f: 1 full, 0.15 stubble
  const d = new THREE.Object3D(), r = rng(9);
  m.userData.pts.forEach(([x, z], i) => { d.position.set(x, 0, z); d.rotation.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3); d.scale.set(1, (0.7 + r() * 0.5) * f, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.instanceMatrix.needsUpdate = true;
}
export function truck() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const col = 0x5f6b3e;
  const chassis = mesh(new THREE.BoxGeometry(2.2, 0.3, 6), 0x2a2a2a, { ink: 0.03 }); chassis.position.y = 0.9; body.add(chassis);
  const hood = mesh(new THREE.BoxGeometry(1.5, 1.0, 1.9), col, { ink: 0.04 }); hood.position.set(0, 1.5, 2.15); body.add(hood);
  const grill = mesh(new THREE.BoxGeometry(1.3, 0.9, 0.1), 0x2a2a2a, { ink: 0.02 }); grill.position.set(0, 1.5, 3.12); body.add(grill);
  const cab = mesh(new THREE.BoxGeometry(2.1, 1.5, 1.5), col, { ink: 0.04 }); cab.position.set(0, 1.8, 0.6); body.add(cab);
  const roof = mesh(new THREE.BoxGeometry(2.2, 0.12, 1.7), 0x4a5530, { ink: 0.03 }); roof.position.set(0, 2.6, 0.6); body.add(roof);
  const win = mesh(new THREE.BoxGeometry(1.7, 0.6, 0.06), 0x9ec4d8, { ink: 0.015 }); win.position.set(0, 2.1, 1.36); body.add(win);
  const bed = mesh(new THREE.BoxGeometry(2.2, 0.15, 3.1), 0x7a5a3a, { ink: 0.03 }); bed.position.set(0, 1.12, -1.6); body.add(bed);
  for (const s of [-1, 1]) { const side = mesh(new THREE.BoxGeometry(0.1, 0.55, 3.1), 0x8a6a44, { ink: 0.02 }); side.position.set(s * 1.07, 1.45, -1.6); body.add(side); }
  const back = mesh(new THREE.BoxGeometry(2.2, 0.55, 0.1), 0x8a6a44, { ink: 0.02 }); back.position.set(0, 1.45, -3.12); body.add(back);
  for (const s of [-1, 1]) for (const z of [2.0, -1.9]) { const f = mesh(new THREE.SphereGeometry(0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x2f3520, { ink: 0.02 }); f.position.set(s * 0.98, 0.95, z); f.scale.set(0.45, 0.6, 1); body.add(f); }
  const lamp = (s) => { const l = mesh(new THREE.SphereGeometry(0.17, 12, 8), 0xf0e8c0, { ink: 0.015 }); l.position.set(s * 0.6, 2.05, 3.05); body.add(l); }; lamp(-1); lamp(1);
  const wheels = [];
  for (const s of [-1, 1]) for (const z of [2.0, -1.9]) { const w = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 18), 0x1e1e1e, { ink: 0.02 }); w.rotation.z = Math.PI / 2; w.position.set(s * 1.0, 0.55, z); g.add(w);
    const hub = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.37, 10), 0x8a8a7a, { ink: 0 }); w.add(hub); wheels.push(w); }
  return { root: g, body, wheels };
}
export function lewisGun() {
  const g = new THREE.Group();
  const shroud = mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 14), 0x2b2b2e, { ink: 0.015 }); shroud.rotation.x = Math.PI / 2; shroud.position.set(0, 0, 0.35); g.add(shroud);
  const barrel = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 8), 0x1a1a1a, { ink: 0.01 }); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0, 1.05); g.add(barrel);
  const recv = mesh(new THREE.BoxGeometry(0.14, 0.18, 0.55), 0x333335, { ink: 0.015 }); recv.position.set(0, 0, -0.38); g.add(recv);
  const drum = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 20), 0x3a3a3c, { ink: 0.015 }); drum.position.set(0, 0.14, -0.3); g.add(drum);
  const stock = mesh(new THREE.BoxGeometry(0.1, 0.2, 0.55), 0x6a4426, { ink: 0.015 }); stock.position.set(0, -0.06, -0.88); stock.rotation.x = 0.12; g.add(stock);
  for (const s of [-1, 1]) { const leg = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), 0x2a2a2a, { ink: 0.008 }); leg.position.set(s * 0.13, -0.27, 0.7); leg.rotation.z = s * 0.35; g.add(leg); }
  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.95, fog: false }));
  flash.rotation.x = Math.PI / 2; flash.position.set(0, 0, 1.5); flash.visible = false; g.add(flash);
  const tri = new THREE.Group(); tri.position.set(0, -0.1, 0.1); g.add(tri);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; const l = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 6), 0x2a2a2a, { ink: 0.01 }); l.position.set(Math.sin(a) * 0.28, -0.68, Math.cos(a) * 0.28); l.rotation.set(Math.cos(a) * -0.38, 0, Math.sin(a) * 0.38); tri.add(l); }
  tri.visible = false;
  return { root: g, flash, drum, tri };
}
export function crate(label = 'ARMY', w = 1.4, h = 1, d = 1) {
  const tex = canvasTex(256, 192, (g, W, H) => { g.fillStyle = '#7a8a4a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#4a5a2a'; g.lineWidth = 10; g.strokeRect(6, 6, W - 12, H - 12);
    for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, i * H / 4 - 2, W, 4); }
    g.fillStyle = '#f0e8c8'; g.font = 'bold 54px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, W / 2, H / 2); });
  const m = mesh(new THREE.BoxGeometry(w, h, d), 0xffffff, { ink: 0.025, mat: new THREE.MeshToonMaterial({ map: tex, gradientMap: grad }) }); m.position.y = h / 2;
  const g = new THREE.Group(); g.add(m); return g;
}
export function ground(size = 900) {
  const tex = canvasTex(512, 512, (g, w, h) => speckle(g, w, h, '#c4703c', ['#b25e30', '#d4824a', '#a8562c', '#d99a5a', '#9a7a4a'], 900, 3, 14, 5), { repeat: [size / 18, size / 18] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshToonMaterial({ map: tex, gradientMap: grad })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
export function road(x0, x1, z, w = 6) {
  const tex = canvasTex(256, 256, (g, W, H) => speckle(g, W, H, '#d8a070', ['#c89060', '#e0b080', '#b88050'], 300, 2, 9, 11), { repeat: [(x1 - x0) / 12, 1] });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, w), new THREE.MeshToonMaterial({ map: tex, gradientMap: grad })); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.02, z); m.receiveShadow = true; return m;
}
export function pond(x, z, r) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CircleGeometry(r + 2.5, 40), toon(0xa88a5a)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.03; rim.receiveShadow = true; g.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshToonMaterial({ color: 0x4a9ac8, gradientMap: grad, emissive: 0x103a5a })); water.rotation.x = -Math.PI / 2; water.position.y = 0.06; water.receiveShadow = true; g.add(water);
  g.position.set(x, 0, z); return g;
}
export function shrub(seed, s = 1) { const r = rng(seed); const m = mesh(new THREE.IcosahedronGeometry(0.7 * s, 0), [0x8a9a5a, 0x9aa060, 0x7a8a50][Math.floor(r() * 3)], { ink: 0.03 }); m.scale.set(1.2, 0.6, 1); m.position.y = 0.3 * s; m.rotation.y = r() * 6; return m; }

// ---------------------------------------------------------------- fx sprites
const puffTex = (() => { let t; return () => t || (t = canvasTex(128, 128, (g) => { g.fillStyle = '#ffffff'; for (const [x, y, r] of [[64, 70, 40], [40, 60, 26], [88, 58, 28], [62, 40, 28]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(70, 82, 30, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(52, 50, 26, 0, 7); g.fill(); })); })();
export class Puffs {
  constructor(scene, n = 120) { this.list = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: 0xd8b088, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); this.list.push(s); } this.ev = []; }
  clear() { this.ev = []; }
  // emit a burst at time t0 at pos
  burst(t0, pos, { n = 6, col = 0xd8b088, size = 1.2, spread = 1, life = 0.9, rise = 0.8, seed = 1 } = {}) { const r = rng(seed); for (let i = 0; i < n; i++) this.ev.push({ t0: t0 + r() * 0.08, p: pos.clone().add(v3((r() - 0.5) * spread, r() * 0.4, (r() - 0.5) * spread)), v: v3((r() - 0.5) * 1.6, rise * (0.5 + r()), (r() - 0.5) * 1.6), col, size: size * (0.6 + r() * 0.8), life: life * (0.7 + r() * 0.6) }); }
  update(t) { let k = 0; for (const e of this.ev) { const a = (t - e.t0) / e.life; if (a < 0 || a > 1 || k >= this.list.length) continue; const s = this.list[k++]; s.visible = true; s.position.copy(e.p).addScaledVector(e.v, a * e.life); const sc = e.size * (0.35 + Math.sqrt(a) * 1.1) * (a > 0.75 ? 1 - (a - 0.75) * 3 : 1); s.scale.set(sc, sc, sc); s.material.color.set(e.col); s.material.opacity = 0.92; }
    for (; k < this.list.length; k++) this.list[k].visible = false; }
}

// ---------------------------------------------------------------- camera rig
// keys: [{t, p:[x,y,z], l:[x,y,z], fov}] ; glides with smootherstep between consecutive keys; holds creep toward next.
export function camAt(keys, t) {
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i].t && t <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
  if (t < keys[0].t) b = a; const u = a === b ? 0 : ease((t - a.t) / (b.t - a.t));
  const p = v3(...a.p).lerp(v3(...b.p), u), l = v3(...a.l).lerp(v3(...b.l), u), fov = lerp(a.fov ?? 40, b.fov ?? 40, u), roll = lerp(a.roll ?? 0, b.roll ?? 0, u);
  return { p, l, fov, roll };
}
export function applyCam(cam, c, shake = 0, t = 0) {
  cam.position.copy(c.p); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(c.l);
  if (c.roll) cam.rotateZ(c.roll * Math.PI / 180);
  if (shake) { const f = Math.floor(t * 30); const s = (f % 2 ? 1 : -1) * shake; cam.rotateZ(s * 0.012); cam.rotateX(s * 0.008); }
}

// ---------------------------------------------------------------- captions & overlays
export function captions(words, t, hl = new Set()) {
  const el = document.getElementById('cap');
  const w = words.find(w => t >= w.t0 - 0.03 && t < w.t1 + 0.12);
  if (!w) { el.style.opacity = 0; return; }
  const clean = w.w.replace(/[.,?!]$/, '').toUpperCase();
  const pop = clamp((t - w.t0 + 0.03) / 0.08); el.style.opacity = 1;
  el.textContent = clean; el.style.transform = `translate(-50%,-50%) scale(${0.82 + 0.18 * ease(pop)})`;
  el.style.color = hl.has(clean.replace(/[^A-Z0-9]/g, '')) ? '#ffd23a' : '#ffffff';
}
export function stamp(id, html, show, t0, t) {
  let el = document.getElementById(id); if (!el) { el = document.createElement('div'); el.id = id; el.className = 'stamp'; document.getElementById('ui').appendChild(el); }
  if (!show) { el.style.opacity = 0; return; } el.innerHTML = html; const a = clamp((t - t0) / 0.18); el.style.opacity = 1;
  el.style.transform = `translate(-50%,-50%) scale(${lerp(1.6, 1, ease(a))}) rotate(-4deg)`;
}
