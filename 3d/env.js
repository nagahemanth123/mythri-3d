// Mythri Enclave 3D · environment (workstream B): everything outside the compound wall line.
// buildEnvironment(scene, THREE, surroundings, opts) -> { group, update(palette), landmarks, approach, dispose(), stats }
// World per data/frame.js: metres, +X east, +Y up, -Z north. Ground at y -0.02. No lights, camera, fog or DOM in the scene graph.
// Three draw calls: flat (terrain, fields, roads, water: one shader), solids (walls, sheds, rail embankment, masts), trees (instanced).
// update() only writes uniforms (no geometry, no texture uploads).

export const SURROUNDINGS_URL = '../data/surroundings.json';

/* flat kinds (attribute aR.x) and their depth layers */
const K = { LAND: 0, WATER: 1, TRACK: 2, GRAVEL: 3, LAYOUT: 4, SHOULDER: 5, MINOR: 6, TERT: 7, JUNC: 8, MAIN: 9 };
const LAYER = [0, 1, 2, 3, 3, 4, 5, 6, 6, 7];
/* solid kinds */
const SK = { NWALL: 0, BWALL: 1, ROOF: 2, ROOFRED: 3, SHEDROOF: 4, EMBANK: 5, BALLAST: 6, RAIL: 7, MAST: 8, BRIDGE: 9 };

const hyp = Math.hypot, D2R = Math.PI / 180;
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function sstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function segClosest(px, pz, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-9;
  let t = ((px - a.x) * dx + (pz - a.z) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = a.x + dx * t, qz = a.z + dz * t; return { d: hyp(px - qx, pz - qz), qx, qz, t };
}
function inPoly(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (((a.z > z) !== (b.z > z)) && (x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x)) c = !c; }
  return c;
}
function ringClosest(x, z, P) { let m = null; for (let i = 0; i < P.length; i++) { const r = segClosest(x, z, P[i], P[(i + 1) % P.length]); if (!m || r.d < m.d) { m = r; m.i = i; } } return m; }
function lineClosest(x, z, L) { let m = null; for (let i = 0; i < L.length - 1; i++) { const r = segClosest(x, z, L[i], L[i + 1]); if (!m || r.d < m.d) { m = r; m.i = i; } } return m; }
function cumLen(L) { const c = [0]; for (let i = 1; i < L.length; i++) c.push(c[i - 1] + hyp(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z)); return c; }
function resample(L, step) {
  const c = cumLen(L), tot = c[c.length - 1]; if (tot < 1e-6) return L.slice();
  const n = Math.max(1, Math.round(tot / step)), out = []; let j = 0;
  for (let k = 0; k <= n; k++) {
    const s = tot * k / n; while (j < L.length - 2 && c[j + 1] < s) j++;
    const t = (s - c[j]) / Math.max(1e-9, c[j + 1] - c[j]); out.push({ x: L[j].x + (L[j + 1].x - L[j].x) * t, z: L[j].z + (L[j + 1].z - L[j].z) * t });
  }
  return out;
}
function chaikin(L, it) {
  for (let k = 0; k < it; k++) {
    if (L.length < 3) return L;
    const o = [L[0]];
    for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; o.push({ x: a.x * .75 + b.x * .25, z: a.z * .75 + b.z * .25 }, { x: a.x * .25 + b.x * .75, z: a.z * .25 + b.z * .75 }); }
    o.push(L[L.length - 1]); L = o;
  }
  return L;
}
function edgeOut(P, i) {
  const a = P[i], b = P[(i + 1) % P.length], L = hyp(b.x - a.x, b.z - a.z) || 1; let n = { x: (b.z - a.z) / L, z: -(b.x - a.x) / L };
  if (inPoly((a.x + b.x) / 2 + n.x * .05, (a.z + b.z) / 2 + n.z * .05, P)) n = { x: -n.x, z: -n.z };
  return n;
}
function offsetRing(P, d) {
  const N = P.map((_, i) => edgeOut(P, i));
  return P.map((p, i) => {
    const n1 = N[(i - 1 + P.length) % P.length], n2 = N[i]; let bx = n1.x + n2.x, bz = n1.z + n2.z; const l = hyp(bx, bz) || 1; bx /= l; bz /= l;
    const k = d / Math.max(.35, bx * n1.x + bz * n1.z); return { x: p.x + bx * k, z: p.z + bz * k };
  });
}
function centroid(P) { let x = 0, z = 0; P.forEach(p => { x += p.x; z += p.z; }); return { x: x / P.length, z: z / P.length }; }
function segX(a, b, c, d) { // intersection of a-b and c-d -> {t,u} or null
  const r = { x: b.x - a.x, z: b.z - a.z }, s = { x: d.x - c.x, z: d.z - c.z }, den = r.x * s.z - r.z * s.x; if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * s.z - (c.z - a.z) * s.x) / den, u = ((c.x - a.x) * r.z - (c.z - a.z) * r.x) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u } : null;
}
// move a polyline so need(p) is satisfied: each point takes the largest nearby requirement under a cosine taper
// (an upper envelope, so the clearance is exact where needed and the road bends smoothly, with no build-up)
function pushLine(L, need, R = 30) {
  for (let it = 0; it < 3; it++) {
    const off = L.map(need), amt = off.map(o => hyp(o[0], o[1]));
    if (!amt.some(v => v > 1e-3)) break;
    const out = L.map(p => ({ x: p.x, z: p.z }));
    for (let i = 0; i < L.length; i++) {
      let best = 0, bj = -1;
      for (let j = Math.max(0, i - R); j <= Math.min(L.length - 1, i + R); j++) { if (!amt[j]) continue; const v = amt[j] * (.5 + .5 * Math.cos(Math.PI * Math.abs(i - j) / R)); if (v > best) { best = v; bj = j; } }
      if (bj >= 0) { out[i].x += off[bj][0] / amt[bj] * best; out[i].z += off[bj][1] / amt[bj] * best; }
    }
    L = out;
  }
  return L;
}
function clipRadius(L, R) { const out = []; let cur = []; for (const p of L) { if (p.x * p.x + p.z * p.z < R * R) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = []; } } if (cur.length > 1) out.push(cur); return out; }
function hexRGB(h) { h = String(h || '#888888').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixHex(a, b, t) { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

/* ---------- palette -> environment look (all derived from palettes.js values) ---------- */
function look(P) {
  const g = P.ground || '#E2DDD3', e = P.env || {}, M = mixHex, maj = e.majorRoad || '#CAC5BC', min = e.minorRoad || '#D5D0C7';
  const fol = P.foliage || ['#F1EEE8', '#E9E5DD', '#E1DCD2'], bld = e.building || ['#F2EFE9', '#E9E5DD', '#DFDAD1'];
  if (P.id === 'daylight') return {
    soilA: M(g, '#9b8d76', .5), soilB: M(g, (P.plot && P.plot.base) || '#A9664A', .4), furrow: M(g, '#55453a', .38), landK: [.6, 1, .55],
    water: e.water, track: M(g, '#cdb99b', .42), gravel: M(g, '#c4b59c', .5), layout: M(g, P.road || '#BDB9B1', .3), shoulder: M(g, '#c1ad8f', .45),
    minor: M(min, g, .28), tert: M(maj, min, .45), main: maj, paint: '#E4E0D6', paintK: .8, hair: maj, hairK: 0,
    nwall: M(P.wall || '#E8E1D4', g, .5), bwall: bld[1], roof: e.roof, roofRed: '#975440', shedRoof: M(e.roof || '#BDB4A4', '#d9d7d2', .45),
    embank: M(g, '#8b7d6a', .35), ballast: e.ballast, rail: e.rail, mast: '#8B8A86', bridge: M(e.flyover || '#C4C0B8', '#ffffff', .1),
    fol, trunk: P.trunk, treeAO: .6,
  };
  if (P.id === 'royal') return {
    soilA: g, soilB: M(g, '#3B1E4E', .75), furrow: M(g, '#5A3A72', .45), landK: [.55, .35, .5],
    water: e.water, track: M(g, '#6A4C80', .38), gravel: M(g, '#5A3A70', .4), layout: M(g, P.kerb || '#F4ECDD', .1), shoulder: M(g, maj, .6),
    minor: min, tert: M(min, maj, .5), main: maj, paint: P.kerb || '#F4ECDD', paintK: .5, hair: P.coping || '#C9A04A', hairK: .75,
    nwall: M(g, P.wall || '#F4ECDD', .32), bwall: bld[1], roof: e.roof, roofRed: e.roof, shedRoof: e.roof,
    embank: M(g, e.ballast || '#3A2148', .6), ballast: e.ballast, rail: M(e.rail || '#C9A04A', g, .45), mast: M(e.rail || '#C9A04A', g, .35), bridge: e.flyover,
    fol, trunk: M(P.trunk || '#C9A04A', fol[1], .5), treeAO: .8,
  };
  return { // gallery and any other palette: white card model
    soilA: g, soilB: M(g, '#F7F4EF', .5), furrow: M(g, '#B5AC9D', .4), landK: [.6, .4, .42],
    water: e.water, track: M(g, '#F8F6F2', .55), gravel: M(g, P.road || '#D3CFC7', .5), layout: M(g, P.road || '#D3CFC7', .3), shoulder: M(g, P.road || '#D3CFC7', .35),
    minor: min, tert: M(min, maj, .5), main: maj, paint: '#F8F7F3', paintK: .65, hair: P.roadJoint || '#A49F96', hairK: .45,
    nwall: M(P.wall || '#F2EFE8', g, .4), bwall: bld[0], roof: e.roof, roofRed: e.roof, shedRoof: e.roof,
    embank: M(g, e.ballast || '#CFC9BE', .45), ballast: e.ballast, rail: e.rail, mast: M(e.rail || '#9C968C', g, .3), bridge: e.flyover,
    fol, trunk: P.trunk, treeAO: .82,
  };
}

/* ---------- shader chunks ---------- */
const COMMON_V = 'varying vec3 vEW;\nuniform vec2 uBias;\n';
const WORLD_V = `
vec4 eWP = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
eWP = instanceMatrix * eWP;
#endif
eWP = modelMatrix * eWP; vEW = eWP.xyz;
`;
const COMMON_F = `varying vec3 vEW; uniform vec3 uFadeCol; uniform vec2 uFadeR;
float envFade(){ return smoothstep(uFadeR.x, uFadeR.y, length(vEW.xz)); }
`;
const FLAT_F = `
uniform sampler2D uLand, uDir, uNoise; uniform float uExt;
uniform vec3 uSoilA, uSoilB, uFurrow; uniform vec3 uLandK;
uniform vec3 uKcol[10]; uniform vec3 uPaint, uHair; uniform vec2 uLineK; uniform vec2 uGap[6];
uniform vec4 uApron, uApronAx;
varying vec4 vR;
`;
const FLAT_MAIN = `
vec2 pw = vEW.xz;
vec2 luv = pw / (2.0 * uExt) + 0.5;
vec4 L = texture2D(uLand, luv);
float nLow = texture2D(uNoise, pw / 211.0).r, nMid = texture2D(uNoise, pw / 47.0).g, nHi = texture2D(uNoise, pw / 5.3).b, nFine = texture2D(uNoise, pw / 1.7).b;
float tint = clamp(L.r + (nLow - 0.5) * 0.5 + (nMid - 0.5) * 0.2, 0.0, 1.0);
vec3 land = mix(uSoilA, uSoilB, tint);
vec2 de = texture2D(uDir, luv).rg * 2.0 - 1.0;
float fa = atan(de.y, de.x + 1e-5) * 0.5;
vec2 dn = vec2(-sin(fa), cos(fa));
float acr = dot(pw, dn);
float ph = acr / 2.7 + (nLow - 0.5) * 0.3;
float fwP = fwidth(ph);
float fur = 0.5 + 0.5 * cos(6.2831853 * ph);
fur = mix(fur, 0.5, smoothstep(0.16, 0.42, fwP));
float band = 0.5 + 0.5 * cos(6.2831853 * (acr / 19.0 + nLow * 3.0));
land = mix(land, uFurrow, L.g * uLandK.x * (fur * 0.72 + band * 0.28));
land *= 1.0 + ((nHi - 0.5) * 0.14 + (nFine - 0.5) * 0.08 + (nMid - 0.5) * 0.06) * uLandK.y;
land *= 1.0 - L.b * uLandK.z;
float fwA = max(fwidth(vR.z), 1e-4), fwL = max(fwidth(vR.y), 1e-4);
int k = int(vR.x + 0.5);
float ax = abs(vR.z), w = vR.w;
vec3 col = land;
if (k > 0) {
  vec3 rc = uKcol[k];
  if (k == ${K.TRACK}) {
    float e = 1.0 - smoothstep(w * 0.3, w, ax);
    float rut = 1.0 - smoothstep(0.12, 0.32, abs(ax - 0.78));
    col = mix(land, rc * (1.0 - 0.1 * rut), e * 0.88);
  } else if (k == ${K.SHOULDER} || k == ${K.GRAVEL}) {
    col = mix(land, rc * (1.0 + (nHi - 0.5) * 0.12), 1.0 - smoothstep(w - 0.8, w, ax));
  } else if (k == ${K.WATER}) {
    col = rc * (1.0 + (nMid - 0.5) * 0.08);
  } else {
    col = rc * (1.0 + (nFine - 0.5) * 0.05 + (nMid - 0.5) * 0.05);
  }
  if (k >= ${K.LAYOUT} && k != ${K.SHOULDER} && w > 0.0) { // hairline at the hard edge (model palettes)
    float dh = w - ax, cov = clamp(1.0 - dh / (fwA * 1.1), 0.0, 1.0);
    col = mix(col, uHair, uLineK.y * cov);
  }
  if (k == ${K.MAIN}) {
    float gap = 1.0;
    for (int i = 0; i < 6; i++) gap *= 1.0 - step(uGap[i].x, vR.y) * step(vR.y, uGap[i].y);
    float lw = 0.15, lwp = max(lw, fwA), d = abs(ax - (w - 0.3));
    float ce = (1.0 - smoothstep(lwp * 0.5 - fwA * 0.5, lwp * 0.5 + fwA * 0.5, d)) * lw / lwp;
    float cw = 0.12, cwp = max(cw, fwA);
    float cc = (1.0 - smoothstep(cwp * 0.5 - fwA * 0.5, cwp * 0.5 + fwA * 0.5, ax)) * cw / cwp;
    float dash = mix(step(fract(vR.y / 7.5), 0.4), 0.4, smoothstep(0.1, 0.5, fwL / 7.5));
    col = mix(col, uPaint, uLineK.x * gap * max(ce, cc * dash * 0.8));
  }
}
vec2 ad = pw - uApron.xy; float as_ = dot(ad, uApronAx.xy), at_ = dot(ad, uApronAx.zw);
if (abs(as_) < uApron.z && at_ > -2.5 && at_ < uApron.w) discard;
diffuseColor.rgb *= mix(col, uFadeCol, envFade());
`;

export function buildEnvironment(scene, THREE, sur, opts = {}) {
  const t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
  const group = new THREE.Group(); group.name = 'environment';
  const disposables = [];
  const res = {
    group, landmarks: [], approach: [], stats: { triangles: 0, drawCalls: 0, trees: 0, ms: 0 }, update() {},
    dispose() { if (group.parent) group.parent.remove(group); disposables.forEach(d => d.dispose && d.dispose()); },
  };
  const B = (opts.boundary || []).map(p => ({ x: +p.x, z: +p.z }));
  if (scene) scene.add(group);
  if (!sur || B.length < 3 || typeof document === 'undefined') return res;

  const low = opts.tier === 'low';
  const EXT = 1000, RD = 985, FADE = [540, 950], Y = -0.02, TREE_R = 760;
  const rnd = rng(20261209);
  const gate = opts.gate ? { x: +opts.gate.x, z: +opts.gate.z } : centroid(B);
  const BO = offsetRing(B, 2);                              // keep-out line: nothing inside, terrain hole
  const bSigned = (x, z) => { const q = ringClosest(x, z, B); return inPoly(x, z, B) ? -q.d : q.d; };
  // gate edge, its direction and outward normal (matches the app's apron)
  let ei = 0, ed = Infinity; for (let i = 0; i < B.length; i++) { const r = segClosest(gate.x, gate.z, B[i], B[(i + 1) % B.length]); if (r.d < ed) { ed = r.d; ei = i; } }
  const eA = B[ei], eB = B[(ei + 1) % B.length], eL = hyp(eB.x - eA.x, eB.z - eA.z) || 1, eDir = { x: (eB.x - eA.x) / eL, z: (eB.z - eA.z) / eL }, nOut = edgeOut(B, ei);

  /* ================= roads ================= */
  const toP = a => a.map(([x, z]) => ({ x: +x, z: +z }));
  const raw = (sur.roads || []).filter(r => Array.isArray(r.pts) && r.pts.length > 1);
  const pref = raw.find(r => r.prefer) || null;
  const satLines = raw.filter(r => r.source === 'satellite').map(r => toP(r.pts));
  const items = [];
  for (const r of raw) {
    const pts = toP(r.pts);
    if (pref && r !== pref && r.source !== 'satellite' && r.name && r.name === pref.name) {
      // the satellite trace wins: drop the OSM copy wherever it runs within 9 m of a satellite road
      let cur = [];
      for (const p of resample(pts, 3)) {
        if (satLines.some(L => lineClosest(p.x, p.z, L).d < 9)) { if (cur.length > 1) items.push({ r, pts: cur }); cur = []; } else cur.push(p);
      }
      if (cur.length > 1) items.push({ r, pts: cur });
    } else items.push({ r, pts });
  }
  const mainIt = pref ? items.find(it => it.r === pref) : null;
  if (mainIt) {
    mainIt.main = true;
    for (let again = true; again;) {
      again = false;
      for (const it of items) {
        if (it === mainIt || it.dead) continue;
        const same = it.r.name && it.r.name === pref.name; if (!same && it.r.type !== pref.type) continue;
        const tol = same ? 25 : 2, a = it.pts[0], b = it.pts[it.pts.length - 1], s = mainIt.pts[0], e = mainIt.pts[mainIt.pts.length - 1];
        if (hyp(a.x - e.x, a.z - e.z) < tol) { mainIt.pts = mainIt.pts.concat(it.pts); it.dead = again = true; }
        else if (hyp(b.x - s.x, b.z - s.z) < tol) { mainIt.pts = it.pts.concat(mainIt.pts); it.dead = again = true; }
      }
    }
  }
  const CLS = {
    main: { kind: K.MAIN, sh: 2.0 }, tert: { kind: K.TERT, sh: 1.2 }, minor: { kind: K.MINOR, sh: .8 },
    gravel: { kind: K.GRAVEL, sh: 0 }, track: { kind: K.TRACK, sh: 0 }, layout: { kind: K.LAYOUT, sh: 0 },
  };
  const clsOf = it => {
    if (it.main) return 'main'; const t = it.r.type;
    if (/^(tertiary|secondary|primary|trunk)/.test(t)) return 'tert';
    if (t === 'service' || t === 'construction') return 'gravel';
    if (t === 'track' || t === 'path') return 'track';
    if (t === 'layout_road') return 'layout';
    return 'minor';
  };
  let roads = [];
  for (const it of items) {
    if (it.dead) continue;
    const c = clsOf(it), w = +it.r.width_m || 5;
    let half = c === 'main' ? 3.5 : c === 'track' ? Math.max(1.5, w / 2) + .4 : c === 'gravel' ? w / 2 + (it.r.type === 'construction' ? 1.5 : .3) : w / 2;
    const form = half + CLS[c].sh;
    let L = resample(chaikin(it.pts, 2), c === 'main' ? 3.5 : c === 'layout' ? 4 : 6);
    const req = c === 'main' ? 9.5 : 2 + form + .5;
    L = pushLine(L, p => {
      const q = ringClosest(p.x, p.z, B), inside = inPoly(p.x, p.z, B), d = inside ? -q.d : q.d;
      if (d >= req) return [0, 0];
      let dx = p.x - q.qx, dz = p.z - q.qz, l = hyp(dx, dz);
      if (inside || l < 1e-6) { const n = edgeOut(B, q.i); dx = n.x; dz = n.z; l = 1; }
      return [dx / l * (req - d), dz / l * (req - d)];
    });
    for (const piece of clipRadius(L, RD)) roads.push({ c, kind: CLS[c].kind, half, sh: CLS[c].sh, form, pts: piece, layer: +it.r.layer || 0, src: it.r });
  }
  const main = roads.filter(r => r.c === 'main').sort((a, b) => b.pts.length - a.pts.length)[0] || null;

  /* ================= neighbouring walled layout ================= */
  let nRing = null;
  const nb = (sur.landuse || []).find(l => l.type === 'plotted_layout' && Array.isArray(l.pts) && l.pts.length > 2);
  if (nb) {
    let P = toP(nb.pts); if (hyp(P[0].x - P[P.length - 1].x, P[0].z - P[P.length - 1].z) < .5) P.pop();
    const ctr = centroid(P), ring = [];
    for (let i = 0; i < P.length; i++) { const seg = resample([P[i], P[(i + 1) % P.length]], 4); seg.pop(); ring.push(...seg); }
    // the wall stands clear of every public road it runs beside (main road, junction link): pushed to the layout's side
    for (const rd of roads) {
      if (rd.c === 'layout' || rd.c === 'track') continue;
      const R = rd.pts, sideOf = (p, q) => { const a = R[q.i], b = R[q.i + 1]; return Math.sign((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)); };
      const req = rd.form + 1.6;
      for (const p of ring) {
        const q = lineClosest(p.x, p.z, R); if (q.d > req + 2 || q.t <= 0 && q.i === 0 || q.t >= 1 && q.i === R.length - 2) continue;
        const cs = sideOf(ctr, lineClosest(ctr.x, ctr.z, R)), d = sideOf(p, q) === cs ? q.d : -q.d;
        if (d < req) { const a = R[q.i], b = R[q.i + 1], l = hyp(b.x - a.x, b.z - a.z) || 1; let nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l; if (Math.sign(nx * (ctr.x - q.qx) + nz * (ctr.z - q.qz)) < 0) { nx = -nx; nz = -nz; } p.x += nx * (req - d); p.z += nz * (req - d); }
      }
    }
    if (ring.every(p => bSigned(p.x, p.z) > 2.5)) nRing = ring;
  }
  // layout roads live only inside the neighbour's wall
  roads = roads.flatMap(r => {
    if (r.c !== 'layout') return [r];
    if (!nRing) return [];
    const keep = []; let cur = [];
    for (const p of resample(r.pts, 2)) { if (inPoly(p.x, p.z, nRing) && ringClosest(p.x, p.z, nRing).d > .8) cur.push(p); else { if (cur.length > 1) keep.push(cur); cur = []; } }
    if (cur.length > 1) keep.push(cur);
    return keep.map(pts => ({ ...r, pts }));
  });

  /* main-road along coordinate, junction gaps in the edge lines */
  const mainCum = main ? cumLen(main.pts) : null, gaps = [];
  const pads = [];
  if (main) {
    for (const r of roads) {
      if (r === main) continue;
      for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) {
        const q = lineClosest(p.x, p.z, main.pts); if (q.d > main.form + 4) continue;
        const s = mainCum[q.i] + (mainCum[q.i + 1] - mainCum[q.i]) * q.t;
        if (gaps.length < 6) gaps.push([s - r.form - 6, s + r.form + 6]);
      }
    }
  }
  { // round pads where three or more asphalt/gravel ends meet
    const ends = [];
    roads.forEach(r => { if (r.c === 'track' || r.c === 'layout') return; ends.push({ p: r.pts[0], r }, { p: r.pts[r.pts.length - 1], r }); });
    const used = new Set();
    ends.forEach((e, i) => {
      if (used.has(i)) return; const grp = [e];
      ends.forEach((f, j) => { if (j !== i && !used.has(j) && hyp(e.p.x - f.p.x, e.p.z - f.p.z) < 12) { grp.push(f); used.add(j); } });
      if (grp.length >= 3) { const c = centroid(grp.map(g => g.p)); pads.push({ x: c.x, z: c.z, r: Math.max(...grp.map(g => g.r.half)) + 3.2 }); }
    });
  }
  // flat segment table with bounding boxes (tree tests run a few thousand times)
  const RS = []; for (const r of roads) for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1]; RS.push(a.x, a.z, b.x, b.z, r.form); }
  const roadClear = (x, z) => {
    let m = 1e9;
    for (let i = 0; i < RS.length; i += 5) {
      const ax = RS[i], az = RS[i + 1], bx = RS[i + 2], bz = RS[i + 3], f = RS[i + 4];
      if (x < Math.min(ax, bx) - m - f || x > Math.max(ax, bx) + m + f || z < Math.min(az, bz) - m - f || z > Math.max(az, bz) + m + f) continue;
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = hyp(x - ax - dx * t, z - az - dz * t) - f; if (d < m) m = d;
    }
    return m;
  };

  /* ================= trees ================= */
  const trees = [];
  const landuse = (sur.landuse || []).filter(l => Array.isArray(l.pts) && l.pts.length > 2);
  const polyOf = l => { const P = toP(l.pts); if (hyp(P[0].x - P[P.length - 1].x, P[0].z - P[P.length - 1].z) < .5) P.pop(); return P; };
  const longest = P => { let best = 0, d = { x: 1, z: 0 }; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = hyp(b.x - a.x, b.z - a.z); if (l > best) { best = l; d = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; } } return d; };
  const treeOK = (x, z, r) => {
    if (x * x + z * z > TREE_R * TREE_R) return false;
    if (hyp(x - gate.x, z - gate.z) < 60) return false;   // keep the arch view and arrival corridor clear
    if (bSigned(x, z) < 2.5 + r) return false;
    if (nRing && (inPoly(x, z, nRing) || ringClosest(x, z, nRing).d < r + .8)) return false;
    return roadClear(x, z) > r * .75 + .6;
  };
  const addTree = (x, z, r, h, tone) => { if (treeOK(x, z, r)) { trees.push({ x, z, r, h, tone, rot: rnd() * 6.283 }); return true; } return false; };
  for (const l of landuse) {
    const P = polyOf(l), nm = (l.name || '').toLowerCase();
    if (l.type === 'orchard') {
      const d = longest(P), pp = { x: -d.z, z: d.x };
      let su = 11, sv = 11, r0 = 2.6, r1 = 3.1, h0 = 5.6, h1 = 6.6, tone = 1;
      if (nm.includes('mango')) { su = 11.5; sv = 11.5; r0 = 3.5; r1 = 4.4; h0 = 6.8; h1 = 8.2; tone = 0; }
      else if (nm.includes('young') || nm.includes('dense')) { su = 7; sv = 9.5; r0 = 1.55; r1 = 1.95; h0 = 3.6; h1 = 4.3; tone = 2; }
      else if (nm.includes('sparse')) { su = 14; sv = 13; r0 = 2.3; r1 = 2.9; h0 = 5; h1 = 6; tone = 1; }
      else if (nm.includes('plantation')) { su = 9; sv = 10; r0 = 1.9; r1 = 2.4; h0 = 4.2; h1 = 5; tone = 2; }
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      P.forEach(p => { const u = p.x * d.x + p.z * d.z, v = p.x * pp.x + p.z * pp.z; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); });
      for (let v = v0 + sv * .5; v < v1; v += sv) for (let u = u0 + su * .5; u < u1; u += su) {
        const x = d.x * u + pp.x * v + (rnd() - .5) * .9, z = d.z * u + pp.z * v + (rnd() - .5) * .9;
        if (!inPoly(x, z, P) || ringClosest(x, z, P).d < 2) continue;
        if (rnd() < .07) continue;
        addTree(x, z, r0 + rnd() * (r1 - r0), h0 + rnd() * (h1 - h0), rnd() < .8 ? tone : (rnd() * 3 | 0));
      }
    } else if (l.type === 'trees') {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
      for (let z = z0 + 4; z < z1; z += 9.5) for (let x = x0 + 4 + (rnd() * 4); x < x1; x += 9.5) {
        const jx = x + (rnd() - .5) * 6, jz = z + (rnd() - .5) * 6; if (!inPoly(jx, jz, P) || rnd() < .25) continue;
        addTree(jx, jz, 2.8 + rnd() * 1.8, 6 + rnd() * 3.2, rnd() * 3 | 0);
      }
    }
  }
  // tree lines along farm tracks and, sparsely, the old tamarind-style roadside rows
  for (const r of roads) {
    if (r.c !== 'track' && r.c !== 'tert' && r.c !== 'main' && r.c !== 'minor') continue;
    const step = r.c === 'track' ? 15 : 34, keep = r.c === 'track' ? .62 : .42, cum = cumLen(r.pts), tot = cum[cum.length - 1];
    let j = 0;
    for (let s = step * rnd(); s < tot; s += step * (.75 + rnd() * .5)) {
      while (j < r.pts.length - 2 && cum[j + 1] < s) j++;
      const a = r.pts[j], b = r.pts[j + 1], l = hyp(b.x - a.x, b.z - a.z) || 1, t = (s - cum[j]) / l, n = { x: -(b.z - a.z) / l, z: (b.x - a.x) / l };
      for (const sd of [-1, 1]) {
        if (rnd() > keep) continue;
        const rr = r.c === 'track' ? 2.4 + rnd() * 1.4 : 3.6 + rnd() * 1.6, off = r.form + rr * .8 + 1 + rnd() * 1.5;
        addTree(a.x + (b.x - a.x) * t + n.x * off * sd, a.z + (b.z - a.z) * t + n.z * off * sd, rr, r.c === 'track' ? 5.5 + rnd() * 2 : 8 + rnd() * 2.5, rnd() < .5 ? 0 : 1);
      }
    }
  }
  // scattered neem / tamarind standing alone in the fields
  for (let i = 0, n = 0; i < 400 && n < 46; i++) {
    const a = rnd() * 6.283, d = 140 + Math.sqrt(rnd()) * 600;
    if (addTree(Math.cos(a) * d, Math.sin(a) * d, 3.8 + rnd() * 1.9, 8.5 + rnd() * 3, rnd() < .5 ? 0 : 2)) n++;
  }
  const CAP = low ? 360 : 520;
  if (trees.length > CAP) { trees.sort((p, q) => (p.x * p.x + p.z * p.z) - (q.x * q.x + q.z * q.z)); trees.length = CAP; }

  /* ================= solids ================= */
  const SO = { p: [], n: [], k: [] };
  const sTri = (a, b, c, k, hint) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
    for (const v of [a, b, c]) { SO.p.push(v[0], v[1], v[2]); SO.n.push(nx, ny, nz); SO.k.push(k); }
  };
  const sQuad = (a, b, c, d, k, hint) => { sTri(a, b, c, k, hint); sTri(a, c, d, k, hint); };
  const wallSeg = (a, b, y0, y1, t, k, caps = true) => {
    const dx = b.x - a.x, dz = b.z - a.z, l = hyp(dx, dz) || 1, ux = dx / l, uz = dz / l, px = -uz * t / 2, pz = ux * t / 2;
    const A0 = [a.x + px, y0, a.z + pz], A1 = [a.x - px, y0, a.z - pz], B0 = [b.x + px, y0, b.z + pz], B1 = [b.x - px, y0, b.z - pz];
    const up = v => [v[0], y1, v[2]];
    sQuad(A0, B0, up(B0), up(A0), k, [-uz, 0, ux]); sQuad(A1, B1, up(B1), up(A1), k, [uz, 0, -ux]);
    sQuad(up(A0), up(B0), up(B1), up(A1), k, [0, 1, 0]);
    if (caps) { sQuad(A0, A1, up(A1), up(A0), k, [-ux, 0, -uz]); sQuad(B0, B1, up(B1), up(B0), k, [ux, 0, uz]); }
  };
  // neighbour: quiet 1.2 m wall, one gate gap where its layout meets the main road
  if (nRing) {
    let gp = null;
    if (main) { let bd = Infinity; for (const r of roads) if (r.c === 'layout') for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) { const d = lineClosest(p.x, p.z, main.pts).d; if (d < bd) { bd = d; gp = ringClosest(p.x, p.z, nRing); } } }
    for (let i = 0; i < nRing.length; i++) {
      const a = nRing[i], b = nRing[(i + 1) % nRing.length];
      if (gp && hyp((a.x + b.x) / 2 - gp.qx, (a.z + b.z) / 2 - gp.qz) < 5.2) continue;
      wallSeg(a, b, 0, 1.2, .23, SK.NWALL, false);
    }
  }
  // farm buildings: 3.2 m per level, gabled tile roof on the farmhouse, flat sheet roof on sheds
  const blds = [];
  for (const b of sur.buildings || []) {
    if (b.inside_site || !Array.isArray(b.pts) || b.pts.length < 3) continue;
    const P = polyOf(b); if (P.some(p => bSigned(p.x, p.z) < 3 || hyp(p.x, p.z) > 900)) continue;
    const wallH = Math.min(+b.h_m || 3.2, 3.2), farm = b.type === 'farmhouse';
    for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], n = edgeOut(P, i); sQuad([a.x, 0, a.z], [c.x, 0, c.z], [c.x, wallH, c.z], [a.x, wallH, a.z], SK.BWALL, [n.x, 0, n.z]); }
    if (farm && P.length === 4) {
      const l0 = hyp(P[1].x - P[0].x, P[1].z - P[0].z), l1 = hyp(P[2].x - P[1].x, P[2].z - P[1].z);
      const Q = l0 >= l1 ? P : [P[1], P[2], P[3], P[0]], rise = 1.5, Ht = wallH + rise;
      const mid = (a, b) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }), r0 = mid(Q[3], Q[0]), r1 = mid(Q[1], Q[2]), C = centroid(Q);
      const v = (p, y) => [p.x, y, p.z];
      const h1 = mid(Q[0], Q[1]), h2 = mid(Q[2], Q[3]);
      sQuad(v(Q[0], wallH), v(Q[1], wallH), v(r1, Ht), v(r0, Ht), SK.ROOFRED, [h1.x - C.x, 2, h1.z - C.z]);
      sQuad(v(Q[2], wallH), v(Q[3], wallH), v(r0, Ht), v(r1, Ht), SK.ROOFRED, [h2.x - C.x, 2, h2.z - C.z]);
      sTri(v(Q[1], wallH), v(Q[2], wallH), v(r1, Ht), SK.BWALL, [r1.x - C.x, 0, r1.z - C.z]);
      sTri(v(Q[3], wallH), v(Q[0], wallH), v(r0, Ht), SK.BWALL, [r0.x - C.x, 0, r0.z - C.z]);
    } else {
      const tris = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p.x, p.z)), []);
      for (const [i, j, k] of tris) sTri([P[i].x, wallH, P[i].z], [P[j].x, wallH, P[j].z], [P[k].x, wallH, P[k].z], SK.SHEDROOF, [0, 1, 0]);
    }
    blds.push(P);
  }
  // broad-gauge line: low ballast bank, up on an embankment over the road underpass, OHE masts every 60 m
  let railPts = null;
  {
    const rl = (sur.rail || []).filter(r => Array.isArray(r.pts) && r.pts.length > 1).map(r => toP(r.pts));
    if (rl.length) {
      let L = rl[0].slice();
      for (let k = 1; k < rl.length; k++) { const a = rl[k]; const e = L[L.length - 1]; if (hyp(a[0].x - e.x, a[0].z - e.z) < 3) L = L.concat(a.slice(1)); else if (hyp(a[a.length - 1].x - L[0].x, a[a.length - 1].z - L[0].z) < 3) L = a.concat(L.slice(1)); }
      const piece = clipRadius(resample(L, 8), 940).sort((a, b) => b.length - a.length)[0];
      if (piece && piece.length > 3) railPts = piece;
    }
  }
  if (railPts) {
    const cum = cumLen(railPts), tot = cum[cum.length - 1], cross = [];
    for (const r of roads) for (let i = 0; i < r.pts.length - 1; i++) for (let j = 0; j < railPts.length - 1; j++) {
      const x = segX(railPts[j], railPts[j + 1], r.pts[i], r.pts[i + 1]);
      if (x) cross.push({ s: cum[j] + (cum[j + 1] - cum[j]) * x.t, half: r.form, rub: r.layer < 0 });
    }
    const at = s => { let j = 0; while (j < railPts.length - 2 && cum[j + 1] < s) j++; const a = railPts[j], b = railPts[j + 1], l = hyp(b.x - a.x, b.z - a.z) || 1, t = (s - cum[j]) / l; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l }; };
    const hAt = s => { let h = .7; for (const c of cross) { const d = Math.abs(s - c.s); if (c.rub) h += 4.7 * (1 - sstep(25, 200, d)); else h = Math.min(h, .12 + .58 * sstep(c.half + 2, 55, d)); } return h; };
    const cuts = cross.map(c => [c.s - c.half - (c.rub ? 2.5 : 1.2), c.s + c.half + (c.rub ? 2.5 : 1.2), c]);
    const inCut = s => cuts.find(c => s > c[0] && s < c[1]);
    const S = []; for (let s = 0; s <= tot; s += 8) S.push(s); cuts.forEach(c => S.push(c[0], c[1])); S.push(tot); S.sort((a, b) => a - b);
    const sec = s => { const p = at(s), h = hAt(s), px = -p.uz, pz = p.ux, tw = 3, bw = tw + 1.6 * h; return { p, h, BL: [p.x - px * bw, 0, p.z - pz * bw], TL: [p.x - px * tw, h, p.z - pz * tw], TR: [p.x + px * tw, h, p.z + pz * tw], BR: [p.x + px * bw, 0, p.z + pz * bw], RL: [p.x - px * .95, h + .14, p.z - pz * .95], RR: [p.x + px * .95, h + .14, p.z + pz * .95] }; };
    for (let i = 0; i < S.length - 1; i++) {
      if (S[i + 1] - S[i] < .05) continue;
      const a = sec(S[i]), b = sec(S[i + 1]), c = inCut((S[i] + S[i + 1]) / 2);
      if (c) {
        const cr = c[2];
        if (cr.rub) { // deck over the underpass, rail on top
          const ht = a.h, p = a.p, q = b.p, px = -p.uz, pz = p.ux;
          const D = (pt, side, y) => [pt.x + px * 3.6 * side, y, pt.z + pz * 3.6 * side];
          sQuad(D(p, -1, ht - 1.1), D(q, -1, ht - 1.1), D(q, -1, ht), D(p, -1, ht), SK.BRIDGE, [-px, 0, -pz]);
          sQuad(D(p, 1, ht - 1.1), D(q, 1, ht - 1.1), D(q, 1, ht), D(p, 1, ht), SK.BRIDGE, [px, 0, pz]);
          sQuad(D(p, -1, ht), D(q, -1, ht), D(q, 1, ht), D(p, 1, ht), SK.BRIDGE, [0, 1, 0]);
          sQuad(D(p, -1, ht - 1.1), D(q, -1, ht - 1.1), D(q, 1, ht - 1.1), D(p, 1, ht - 1.1), SK.BRIDGE, [0, -1, 0]);
          sQuad(a.RL, b.RL, b.RR, a.RR, SK.RAIL, [0, 1, 0]);
        } else sQuad([a.RL[0], .05, a.RL[2]], [b.RL[0], .05, b.RL[2]], [b.RR[0], .05, b.RR[2]], [a.RR[0], .05, a.RR[2]], SK.RAIL, [0, 1, 0]);
        continue;
      }
      const up = [0, 1, 0], px = -a.p.uz, pz = a.p.ux;
      sQuad(a.BL, b.BL, b.TL, a.TL, SK.EMBANK, [-px, 1, -pz]);
      sQuad(a.TL, b.TL, b.TR, a.TR, SK.BALLAST, up);
      sQuad(a.TR, b.TR, b.BR, a.BR, SK.EMBANK, [px, 1, pz]);
      sQuad(a.RL, b.RL, b.RR, a.RR, SK.RAIL, up);
      // close the bank where it stops at a crossing
      const cl = inCut(S[i] - .1) || inCut(S[i + 1] + .1);
      if (cl && Math.abs(S[i + 1] - cl[0]) < .01) sQuad(b.BL, b.TL, b.TR, b.BR, SK.EMBANK, [b.p.ux, 0, b.p.uz]);
      if (cl && Math.abs(S[i] - cl[1]) < .01) sQuad(a.BL, a.TL, a.TR, a.BR, SK.EMBANK, [-a.p.ux, 0, -a.p.uz]);
    }
    for (let s = 30; s < tot; s += 60) {
      if (inCut(s) || cuts.some(c => Math.abs(s - c[0]) < 8 || Math.abs(s - c[1]) < 8)) continue;
      const p = at(s), h = hAt(s), px = -p.uz, pz = p.ux, m = { x: p.x + px * (3 + 1.6 * h * .4 + 1.2), z: p.z + pz * (3 + 1.6 * h * .4 + 1.2) };
      wallSeg({ x: m.x - p.ux * .15, z: m.z - p.uz * .15 }, { x: m.x + p.ux * .15, z: m.z + p.uz * .15 }, 0, h + 7.6, .3, SK.MAST);
      wallSeg(m, { x: p.x - px * .3, z: p.z - pz * .3 }, h + 6.7, h + 6.9, .16, SK.MAST);
    }
  }

  /* ================= land texture (data, palette-free) ================= */
  const TS = low ? 1024 : 2048, ppm = TS / (2 * EXT), DS = 512, dpm = DS / (2 * EXT);
  const mk = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
  const cT = mk(TS), cF = mk(TS), cH = mk(TS), cD = mk(DS);
  const ctx2 = c => c.getContext('2d', { willReadFrequently: true });
  const gT = ctx2(cT), gF = ctx2(cF), gH = ctx2(cH), gD = cD.getContext('2d');
  const gray = v => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${n},${n},${n})`; };
  const dirCol = d => { const a = Math.atan2(d.z, d.x) * 2; return `rgb(${Math.round((Math.cos(a) * .5 + .5) * 255)},${Math.round((Math.sin(a) * .5 + .5) * 255)},0)`; };
  const path = (g, P, k) => { g.beginPath(); P.forEach((p, i) => { const x = (p.x + EXT) * k, y = (p.z + EXT) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
  gT.fillStyle = gray(.42); gT.fillRect(0, 0, TS, TS); gF.fillStyle = '#000'; gF.fillRect(0, 0, TS, TS); gH.fillStyle = '#000'; gH.fillRect(0, 0, TS, TS);
  gD.fillStyle = dirCol({ x: 1, z: 0 }); gD.fillRect(0, 0, DS, DS);
  const parcel = (P, tint, f, dir, opt = {}) => {
    path(gT, P, ppm); gT.fillStyle = gray(tint); gT.fill();
    path(gF, P, ppm); gF.fillStyle = gray(f); gF.fill();
    path(gD, P, dpm); gD.fillStyle = dirCol(dir); gD.fill();
    if (opt.clearH) { path(gH, P, ppm); gH.fillStyle = '#000'; gH.fill(); }
    if (opt.bund) { path(gH, P, ppm); gH.strokeStyle = 'rgba(255,255,255,.26)'; gH.lineWidth = Math.max(1, 1.1 * ppm); gH.stroke(); }
  };
  const headlands = [];
  // synthetic field strips beyond the traced area, aligned to the road grain (~60 deg)
  {
    const A = { x: Math.sin(60 * D2R), z: -Math.cos(60 * D2R) }, Bv = { x: -A.z, z: A.x }, LIM = 1450, r = rng(91);
    for (let v = -LIM; v < LIM;) {
      const hv = 70 + r() * 95; const jit = (r() - .5) * 4 * D2R;
      const Aj = { x: A.x * Math.cos(jit) - A.z * Math.sin(jit), z: A.x * Math.sin(jit) + A.z * Math.cos(jit) }, Bj = { x: -Aj.z, z: Aj.x };
      for (let u = -LIM - r() * 150; u < LIM;) {
        const hu = 55 + r() * 170, nS = 1 + (r() * 3 | 0), alongU = hu > hv;
        for (let s = 0; s < nS; s++) {
          const u0 = alongU ? u : u + hu * s / nS, u1 = alongU ? u + hu : u + hu * (s + 1) / nS, v0 = alongU ? v + hv * s / nS : v, v1 = alongU ? v + hv * (s + 1) / nS : v + hv;
          const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => ({ x: Aj.x * a + Bj.x * b, z: Aj.z * a + Bj.z * b }));
          const c = centroid(P); if (hyp(c.x, c.z) > 1150) continue;
          const longU = (u1 - u0) > (v1 - v0), dir = r() < .82 ? (longU ? Aj : Bj) : (longU ? Bj : Aj), roll = r(), dc = hyp(c.x, c.z);
          if (roll < .09 && dc > 420) { // far orchard: tree dots on red soil, painted only
            parcel(P, .78 + r() * .15, .12, dir, { bund: true });
            const su = 8.5, step = su * ppm, rr = 2.4 * ppm;
            gH.save(); path(gH, P, ppm); gH.clip(); gH.fillStyle = 'rgba(255,255,255,.55)';
            for (let a = Math.min(u0, u1) + 4; a < Math.max(u0, u1); a += su) for (let b = Math.min(v0, v1) + 4; b < Math.max(v0, v1); b += su) {
              const x = (Aj.x * a + Bj.x * b + EXT) * ppm, y = (Aj.z * a + Bj.z * b + EXT) * ppm; gH.beginPath(); gH.arc(x, y, rr, 0, 6.283); gH.fill();
            }
            gH.restore(); void step;
          } else if (roll < .22) { // fallow with scrub
            parcel(P, .5 + r() * .25, .06, dir, { bund: true });
            gH.save(); path(gH, P, ppm); gH.clip(); gH.fillStyle = 'rgba(255,255,255,.4)';
            const n = Math.abs((u1 - u0) * (v1 - v0)) / 260;
            for (let k = 0; k < n; k++) { const a = u0 + (u1 - u0) * r(), b = v0 + (v1 - v0) * r(); gH.beginPath(); gH.arc((Aj.x * a + Bj.x * b + EXT) * ppm, (Aj.z * a + Bj.z * b + EXT) * ppm, (.8 + r() * 1.4) * ppm, 0, 6.283); gH.fill(); }
            gH.restore();
          } else parcel(P, .12 + r() * .55, .45 + r() * .55, dir, { bund: true });
          headlands.push(P);
        }
        u += hu;
      }
      v += hv;
    }
  }
  // traced land use on top
  for (const l of landuse) {
    const P = polyOf(l), nm = (l.name || '').toLowerCase(), d = longest(P);
    if (l.type === 'farmland') parcel(P, .22 + rnd() * .25, .95, d, { clearH: true, bund: true });
    else if (l.type === 'fallow') {
      parcel(P, .58, .05, d, { clearH: true });
      gH.save(); path(gH, P, ppm); gH.clip(); gH.fillStyle = 'rgba(255,255,255,.35)';
      for (let k = 0; k < 160; k++) { const c = P[k % P.length], e = P[(k + 2) % P.length], t = rnd(), x = c.x + (e.x - c.x) * t + (rnd() - .5) * 40, z = c.z + (e.z - c.z) * t + (rnd() - .5) * 40; gH.beginPath(); gH.arc((x + EXT) * ppm, (z + EXT) * ppm, (.7 + rnd() * 1.3) * ppm, 0, 6.283); gH.fill(); }
      gH.restore();
    } else if (l.type === 'orchard') parcel(P, nm.includes('mango') ? .95 : .66, nm.includes('mango') ? .2 : .4, d, { clearH: true, bund: true });
    else if (l.type === 'trees') { parcel(P, .7, 0, d, { clearH: true }); path(gH, P, ppm); gH.fillStyle = 'rgba(255,255,255,.18)'; gH.fill(); }
    else if (l.type === 'plotted_layout') parcel(nRing || P, .88, 0, d, { clearH: true });
    else if (l.type === 'boundary_wall' && !(nRing && ringClosest(l.pts[0][0], l.pts[0][1], nRing).d < 6)) { // trench / new wall lines: a quiet line in the ground
      const L = toP(l.pts); gH.beginPath(); L.forEach((p, i) => { const x = (p.x + EXT) * ppm, y = (p.z + EXT) * ppm; i ? gH.lineTo(x, y) : gH.moveTo(x, y); }); gH.strokeStyle = 'rgba(255,255,255,.5)'; gH.lineWidth = Math.max(1, 1.2 * ppm); gH.stroke();
    }
    if (l.type !== 'boundary_wall') headlands.push(P);
  }
  // headlands: no furrows within ~4 m of a field edge (hides direction blending)
  gF.strokeStyle = '#000'; gF.lineWidth = 8.5 * ppm; gF.lineJoin = 'round';
  for (const P of headlands) { path(gF, P, ppm); gF.stroke(); }
  // contact shade: trees, buildings, neighbour wall
  for (const t of trees) {
    const x = (t.x + EXT) * ppm, y = (t.z + EXT) * ppm, R = t.r * 1.3 * ppm, G = gH.createRadialGradient(x, y, 0, x, y, R);
    G.addColorStop(0, 'rgba(255,255,255,.62)'); G.addColorStop(.6, 'rgba(255,255,255,.32)'); G.addColorStop(1, 'rgba(255,255,255,0)'); gH.fillStyle = G; gH.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  gH.save(); gH.filter = `blur(${Math.max(1, 1.6 * ppm)}px)`; gH.fillStyle = 'rgba(255,255,255,.55)';
  for (const P of blds) { path(gH, offsetRing(P, 1.2), ppm); gH.fill(); }
  if (nRing) { path(gH, nRing, ppm); gH.strokeStyle = 'rgba(255,255,255,.35)'; gH.lineWidth = 1.6 * ppm; gH.stroke(); }
  gH.restore();
  const iT = gT.getImageData(0, 0, TS, TS).data, iF = gF.getImageData(0, 0, TS, TS).data, iH = gH.getImageData(0, 0, TS, TS).data;
  const land = new Uint8Array(TS * TS * 4);
  for (let i = 0; i < land.length; i += 4) { land[i] = iT[i]; land[i + 1] = iF[i]; land[i + 2] = iH[i]; land[i + 3] = 255; }
  const texLand = new THREE.DataTexture(land, TS, TS, THREE.RGBAFormat, THREE.UnsignedByteType);
  texLand.generateMipmaps = true; texLand.minFilter = THREE.LinearMipmapLinearFilter; texLand.magFilter = THREE.LinearFilter; texLand.anisotropy = 4; texLand.needsUpdate = true;
  const texDir = new THREE.CanvasTexture(cD); texDir.flipY = false; texDir.minFilter = THREE.LinearFilter; texDir.generateMipmaps = false; texDir.needsUpdate = true;
  const texNoise = (() => {
    const N = 128, d = new Uint8Array(N * N * 4), r = rng(7), cells = [4, 16, 32];
    cells.forEach((G, ch) => {
      const g = Float32Array.from({ length: G * G }, () => r()), at = (i, j) => g[((j % G + G) % G) * G + ((i % G + G) % G)];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const gx = x / N * G, gy = y / N * G, x0 = Math.floor(gx), y0 = Math.floor(gy); let fx = gx - x0, fy = gy - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const v = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
        d[(y * N + x) * 4 + ch] = Math.round(v * 255);
      }
    });
    for (let i = 3; i < d.length; i += 4) d[i] = 255;
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  })();
  disposables.push(texLand, texDir, texNoise);

  /* ================= flat mesh: terrain + roads + water ================= */
  const FA = { p: [], r: [], l: [] };
  const fv = (x, z, k, along, across, w) => { FA.p.push(x, Y, z); FA.r.push(k, along, across, w); FA.l.push(LAYER[k]); };
  const fTri = (a, b, c) => { if ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) < 0) { const t = b; b = c; c = t; } for (const v of [a, b, c]) fv(v.x, v.z, v.k, v.s || 0, v.o || 0, v.w || 0); };
  { // terrain disc with the site (plus 2 m) cut out
    const C = []; for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2; C.push(new THREE.Vector2(Math.cos(a) * RD, Math.sin(a) * RD)); }
    const H = BO.map(p => new THREE.Vector2(p.x, p.z)), all = C.concat(H);
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(C, [H])) fTri(...[i, j, k].map(n => ({ x: all[n].x, z: all[n].y, k: K.LAND })));
  }
  for (const wa of sur.water || []) { // river water area (the river line itself is covered by it)
    if (wa.type !== 'water_area' || !Array.isArray(wa.pts) || wa.pts.length < 4) continue;
    const P = polyOf(wa); const V = P.map(p => new THREE.Vector2(p.x, p.z));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V, [])) fTri(...[i, j, k].map(n => ({ x: P[n].x, z: P[n].z, k: K.WATER })));
  }
  const strip = (L, bands, cum) => {
    const n = L.length; if (n < 2) return;
    const N = L.map((p, i) => {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = hyp(b.x - a.x, b.z - a.z) || 1; let nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
      const c = L[Math.min(n - 1, i + 1)], d = L[i]; const sl = hyp(c.x - d.x, c.z - d.z) || 1, snx = -(c.z - d.z) / sl, snz = (c.x - d.x) / sl;
      const k = 1 / Math.max(.6, nx * snx + nz * snz); return { x: nx * k, z: nz * k };
    });
    for (const [o0, o1, k, w] of bands) for (let i = 0; i < n - 1; i++) {
      const P = (j, o) => ({ x: L[j].x + N[j].x * o, z: L[j].z + N[j].z * o, k, s: cum[j], o, w });
      const a = P(i, o0), b = P(i + 1, o0), c = P(i + 1, o1), d = P(i, o1);
      fTri(a, b, c); fTri(a, c, d);
    }
  };
  for (const r of roads) {
    const cum = cumLen(r.pts), h = r.half, f = r.form;
    const bands = r.sh > 0 ? [[-f, -h, K.SHOULDER, f], [-h, h, r.kind, h], [h, f, K.SHOULDER, f]] : [[-h, h, r.kind, h]];
    strip(r.pts, bands, cum);
  }
  for (const p of pads) { const n = 20; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; fTri({ x: p.x, z: p.z, k: K.JUNC }, { x: p.x + Math.cos(a) * p.r, z: p.z + Math.sin(a) * p.r, k: K.JUNC }, { x: p.x + Math.cos(b) * p.r, z: p.z + Math.sin(b) * p.r, k: K.JUNC }); } }

  /* ================= materials ================= */
  const U = {
    uFadeCol: { value: new THREE.Color('#E2DDD3') }, uFadeR: { value: new THREE.Vector2(FADE[0], FADE[1]) },
    uBias: { value: new THREE.Vector2(3e-6, 1.6e-6) },
    uLand: { value: texLand }, uDir: { value: texDir }, uNoise: { value: texNoise }, uExt: { value: EXT },
    uSoilA: { value: new THREE.Color() }, uSoilB: { value: new THREE.Color() }, uFurrow: { value: new THREE.Color() }, uLandK: { value: new THREE.Vector3(.6, .5, .5) },
    uKcol: { value: Array.from({ length: 10 }, () => new THREE.Color()) }, uPaint: { value: new THREE.Color() }, uHair: { value: new THREE.Color() }, uLineK: { value: new THREE.Vector2() },
    uGap: { value: Array.from({ length: 6 }, (_, i) => new THREE.Vector2(...(gaps[i] || [-1e6, -1e6 + 1]))) },
    uApron: { value: new THREE.Vector4(gate.x, gate.z, 7.55, 9.06) }, uApronAx: { value: new THREE.Vector4(eDir.x, eDir.z, nOut.x, nOut.z) },
    uSol: { value: Array.from({ length: 10 }, () => new THREE.Color()) },
    uFol0: { value: new THREE.Color() }, uFol1: { value: new THREE.Color() }, uFol2: { value: new THREE.Color() }, uTrunk: { value: new THREE.Color() }, uTreeAO: { value: .7 },
  };
  const patch = (mat, key, vDecl, vBody, fDecl, fBody, extra) => {
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON_V + vDecl)
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + WORLD_V + vBody);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON_F + fDecl);
      sh.fragmentShader = fBody(sh.fragmentShader);
      if (extra) extra(sh);
    };
    disposables.push(mat); return mat;
  };
  const flatMat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), 'env-flat-1',
    'attribute vec4 aR; attribute float aL; varying vec4 vR;\n', 'vR = aR; gl_Position.z -= (uBias.x + aL * uBias.y) * gl_Position.w;\n',
    FLAT_F, f => f.replace('#include <map_fragment>', FLAT_MAIN)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nif (int(vR.x + 0.5) == ${K.WATER}) roughnessFactor = 0.42; else if (int(vR.x + 0.5) >= ${K.MINOR}) roughnessFactor = 0.9;`));
  const solidMat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, metalness: 0 }), 'env-solid-1',
    'attribute float aK; varying float vK;\n', 'vK = aK;\n', 'uniform vec3 uSol[10]; varying float vK;\n',
    f => f.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(uSol[int(vK + 0.5)], uFadeCol, envFade());'));
  const treeMat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0 }), 'env-tree-1',
    'attribute float aPart; attribute float aTone; varying float vPart; varying float vTone; varying float vTY;\n', 'vPart = aPart; vTone = aTone; vTY = position.y;\n',
    'uniform vec3 uFol0, uFol1, uFol2, uTrunk; uniform float uTreeAO; varying float vPart; varying float vTone; varying float vTY;\n',
    f => f.replace('#include <color_fragment>', `#include <color_fragment>
vec3 fc = vTone < 0.5 ? uFol0 : (vTone < 1.5 ? uFol1 : uFol2);
fc *= mix(uTreeAO, 1.0, smoothstep(0.2, 1.0, vTY));
diffuseColor.rgb *= mix(mix(fc, uTrunk, step(0.5, vPart)), uFadeCol, envFade());`));

  /* ================= meshes ================= */
  let tris = 0, calls = 0;
  {
    const g = new THREE.BufferGeometry(), n = FA.p.length / 3, nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(FA.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aR', new THREE.Float32BufferAttribute(FA.r, 4)); g.setAttribute('aL', new THREE.Float32BufferAttribute(FA.l, 1));
    const m = new THREE.Mesh(g, flatMat); m.name = 'env-ground'; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -0.5;
    group.add(m); disposables.push(g); tris += n / 3; calls++;
  }
  if (SO.p.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(SO.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(SO.n, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(SO.k, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, solidMat); m.name = 'env-solids'; m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
    group.add(m); disposables.push(g); tris += SO.p.length / 9; calls++;
  }
  if (trees.length) {
    const can = new THREE.SphereGeometry(1, 8, 4), cp = can.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), lump = 1 + .05 * Math.sin(3.3 * x + 1.7 * z + .6) * Math.cos(2.6 * z - 1.9 * y) + .03 * Math.sin(6.1 * y + 2.2 * x);
      cp.setXYZ(i, x * lump, y * .4 * lump + .6, z * lump);
    }
    can.computeVertexNormals();
    const trunk = new THREE.CylinderGeometry(.055, .085, .5, 3, 1, true).translate(0, .25, 0);
    const parts = [can.toNonIndexed(), trunk.toNonIndexed()]; can.dispose(); trunk.dispose();
    const pos = [], nor = [], part = [];
    parts.forEach((g, pi) => { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) part.push(pi); g.dispose(); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
    const tone = new Float32Array(trees.length);
    const im = new THREE.InstancedMesh(g, treeMat, trees.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Yax = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Sc = new THREE.Vector3();
    trees.forEach((t, i) => { Q.setFromAxisAngle(Yax, t.rot); M.compose(V.set(t.x, Y, t.z), Q, Sc.set(t.r, t.h, t.r * (.9 + (i % 5) * .05))); im.setMatrixAt(i, M); tone[i] = t.tone; });
    g.setAttribute('aTone', new THREE.InstancedBufferAttribute(tone, 1));
    im.instanceMatrix.needsUpdate = true; im.name = 'env-trees'; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false;
    group.add(im); disposables.push(g); tris += (pos.length / 9) * trees.length; calls++;
  }
  group.traverse(o => { o.updateMatrix && o.updateMatrix(); });
  group.updateMatrixWorld(true);

  /* ================= landmarks + arrival approach ================= */
  if (main) {
    const q = lineClosest(gate.x, gate.z, main.pts), sGate = mainCum[q.i] + (mainCum[q.i + 1] - mainCum[q.i]) * q.t, tot = mainCum[mainCum.length - 1];
    const at = s => { s = Math.max(0, Math.min(tot, s)); let j = 0; while (j < main.pts.length - 2 && mainCum[j + 1] < s) j++; const a = main.pts[j], b = main.pts[j + 1], t = (s - mainCum[j]) / Math.max(1e-6, mainCum[j + 1] - mainCum[j]); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; };
    // which end leads to Proddatur: the end nearer the town POIs
    const pois = sur.pois || [], town = pois.find(p => /post office/i.test(p.name || '')) || pois.find(p => /^Proddatur$/i.test(p.name || ''));
    const e0 = main.pts[0], e1 = main.pts[main.pts.length - 1];
    let dirP = 1; if (town) dirP = hyp(e1.x - town.x, e1.z - town.z) < hyp(e0.x - town.x, e0.z - town.z) ? 1 : -1;
    const lp = at(sGate + dirP * 340);
    if (town) res.landmarks.push({ name: 'To Proddatur', kind: 'direction', x: lp.x, z: lp.z, y: 1, distanceM: Math.round(hyp(town.x - gate.x, town.z - gate.z) / 100) * 100 });
    const jn = pois.find(p => p.type === 'junction');
    if (jn) {
      const jq = lineClosest(jn.x, jn.z, main.pts), sj = mainCum[jq.i] + (mainCum[jq.i + 1] - mainCum[jq.i]) * jq.t;
      res.landmarks.push({ name: 'Junction · to Kalamalla / RTPP', kind: 'junction', x: jn.x, z: jn.z, y: 1, distanceM: Math.round(Math.abs(sGate - sj) + nOut.x * 0 + 10) });
    }
    res.approach = [[900, 150], [480, 70], [200, 24]].map(([d, y]) => { const p = at(sGate + dirP * d); return { x: p.x, y, z: p.z }; });
  }

  /* ================= palette ================= */
  const setC = (c, v, fb) => c.set(v || fb || '#888888');
  res.update = P => {
    if (!P) return;
    const L = look(P);
    setC(U.uFadeCol.value, P.ground);
    setC(U.uSoilA.value, L.soilA); setC(U.uSoilB.value, L.soilB); setC(U.uFurrow.value, L.furrow); U.uLandK.value.set(L.landK[0], L.landK[1], L.landK[2]);
    const kc = U.uKcol.value;
    setC(kc[K.WATER], L.water); setC(kc[K.TRACK], L.track); setC(kc[K.GRAVEL], L.gravel); setC(kc[K.LAYOUT], L.layout); setC(kc[K.SHOULDER], L.shoulder);
    setC(kc[K.MINOR], L.minor); setC(kc[K.TERT], L.tert); setC(kc[K.JUNC], L.tert); setC(kc[K.MAIN], L.main);
    setC(U.uPaint.value, L.paint); setC(U.uHair.value, L.hair); U.uLineK.value.set(L.paintK, L.hairK);
    const sc = U.uSol.value;
    setC(sc[SK.NWALL], L.nwall); setC(sc[SK.BWALL], L.bwall); setC(sc[SK.ROOF], L.roof); setC(sc[SK.ROOFRED], L.roofRed); setC(sc[SK.SHEDROOF], L.shedRoof);
    setC(sc[SK.EMBANK], L.embank); setC(sc[SK.BALLAST], L.ballast); setC(sc[SK.RAIL], L.rail); setC(sc[SK.MAST], L.mast); setC(sc[SK.BRIDGE], L.bridge);
    setC(U.uFol0.value, L.fol[0]); setC(U.uFol1.value, L.fol[1]); setC(U.uFol2.value, L.fol[2] || L.fol[1]); setC(U.uTrunk.value, L.trunk); U.uTreeAO.value = L.treeAO;
  };

  res.stats = { mainGateM: main ? +lineClosest(gate.x, gate.z, main.pts).d.toFixed(1) : null, mainMinM: main ? +Math.min(...main.pts.map(p => bSigned(p.x, p.z))).toFixed(1) : null, triangles: Math.round(tris), drawCalls: calls, trees: trees.length, roads: roads.length, ms: Math.round((typeof performance !== 'undefined' ? performance.now() : 0) - t0) };
  return res;
}
