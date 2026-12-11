// GARAGE: Lackierungen + Felgen (nur am Spielerauto; geteilte Modell-Materialien werden nie verändert, sondern ersetzt)
// und 3D-Garage (Drehscheibe + Kamerafahrt um das Auto).
// Gespeichert: trv_carStyle = { [autoIndex]: { paint, rim } }, trv_customsOwned = { p3: true, r2: true, ... } (gekaufte Lacke/Felgen gelten für alle Autos)
import * as THREE from 'three';
import { FINISHES, normalizeStyle } from './tuning.js';

export const PAINTS = [
  { name: 'ORIGINAL',      price: 0 },
  { name: 'RACING ROT',    color: 0xc4121d, rough: .28, metal: .45, price: 1200 },
  { name: 'MIDNIGHT BLAU', color: 0x0d1d4a, rough: .25, metal: .6,  price: 1200 },
  { name: 'GIFTGRÜN',      color: 0x8be000, rough: .3,  metal: .35, price: 1200 },
  { name: 'SUNSET ORANGE', color: 0xff6a00, rough: .3,  metal: .4,  price: 1200 },
  { name: 'MATT SCHWARZ',  color: 0x111214, rough: .78, metal: .2,  price: 1500 },
  { name: 'PERLWEISS',     color: 0xf2f0ea, rough: .22, metal: .35, price: 1500 },
  { name: 'VIOLETT',       color: 0x5a1a9e, rough: .25, metal: .65, price: 1500 },
  { name: 'PETROL',        color: 0x0b6e74, rough: .28, metal: .6,  price: 1500 },
  { name: 'PINK',          color: 0xff2d8a, rough: .3,  metal: .45, price: 1800 },
  { name: 'GOLD',          color: 0xc99a2e, rough: .2,  metal: .95, price: 3500 },
  { name: 'CHROM',         color: 0xdfe5ec, rough: .06, metal: 1,   price: 5000 }
];
export const RIMS = [
  { name: 'ORIGINAL',     price: 0 },
  { name: 'SCHWARZ MATT', color: 0x16171a, rough: .7,  metal: .4,  price: 900 },
  { name: 'GUNMETAL',     color: 0x3a3f46, rough: .35, metal: .9,  price: 900 },
  { name: 'BRONZE',       color: 0x8a5a2b, rough: .3,  metal: .9,  price: 1200 },
  { name: 'GOLD',         color: 0xd4a537, rough: .18, metal: 1,   price: 2500 },
  { name: 'CHROM',        color: 0xf0f3f7, rough: .05, metal: 1,   price: 3000 },
  { name: 'NEON',         color: 0x39ff88, rough: .3,  metal: .3,  price: 4000, glow: true }
];

// OPTISCHES TUNING: [Name, Preis] je Stufe (Index 0 = Serie, kostenlos)
export const OPTICS = {
  spoiler: { label: 'SPOILER',        items: [['SERIE', 0], ['LIPPE', 800], ['GT-FLÜGEL', 2500], ['DRAG-FLÜGEL', 3500]] },
  lower:   { label: 'TIEFERLEGUNG',   items: [['SERIE', 0], ['-4 CM', 600], ['-7 CM', 1200]] },
  neon:    { label: 'UNTERBODEN-NEON', items: [['AUS', 0], ['CYAN', 1500], ['MAGENTA', 1500], ['GIFTGRÜN', 1500], ['ROT', 1500], ['WEISS', 1500]] },
  tint:    { label: 'SCHEIBENTÖNUNG', items: [['AUS', 0], ['LEICHT', 500], ['DUNKEL', 900], ['LIMO', 1200]] },
  stripe:  { label: 'RENNSTREIFEN',   items: [['KEINE', 0], ['WEISS', 1000], ['SCHWARZ', 1000], ['ROT', 1000], ['GOLD', 1600]] },
  caliper: { label: 'BREMSSÄTTEL',    items: [['SERIE', 0], ['ROT', 500], ['GELB', 500], ['BLAU', 500], ['GRÜN', 500]] }
};
const NEON_COLORS = [0, 0x19e6ff, 0xff2bd6, 0x8bff1a, 0xff2020, 0xffffff];
const STRIPE_COLORS = [0, 0xf4f4f0, 0x0c0c0e, 0xc4121d, 0xd4a537];
const CALIPER_COLORS = [0, 0xd01616, 0xffcc00, 0x1d5bff, 0x2fd14a];
const TINT = [null, { c: .55, o: .72 }, { c: .3, o: .84 }, { c: .12, o: .94 }];

const isPaint = m => /^paint/i.test(m?.name || '');
const isGlass = m => /^glass$/i.test(m?.name || '');
const isCaliper = m => /^caliper/i.test(m?.name || '');
const isRim = m => /^alloy/i.test(m?.name || '');

function restyle(o, test, def, cacheKey) {
  const list = Array.isArray(o.material) ? o.material : [o.material];
  if (!list.some(test)) return;
  o.userData[cacheKey] = o.userData[cacheKey] || list.slice();          // Original-Materialien merken
  const orig = o.userData[cacheKey];
  const next = orig.map(m => {
    if (!test(m)) return m;
    if (!def.color && !def.stripe && !def.tint && !def.solid && !def.finish) return m;   // ORIGINAL
    const c = m.clone();
    if (def.tint) { c.color = m.color.clone().multiplyScalar(def.tint.c); c.transparent = true; c.opacity = Math.max(m.opacity ?? 1, def.tint.o); c.needsUpdate = true; return c; }
    if (def.solid) { c.color = new THREE.Color(def.solid); c.map = null; c.needsUpdate = true; return c; }
    if (def.color) { c.color = new THREE.Color(def.color); if (c.map) c.map = null; }   // Farbtextur würde die neue Farbe einfärben
    if (def.finish) {
      c.roughness = def.finish.rough; c.metalness = def.finish.metal;
      if (c.clearcoat !== undefined) { c.clearcoat = def.finish.coat; c.clearcoatRoughness = def.finish === FINISHES.matte ? .8 : .08; }
      if (def.finish.sheen && c.sheen !== undefined) { c.sheen = .6; c.sheenColor = new THREE.Color(0xffffff); }
      if (def.finish === FINISHES.matte) c.envMapIntensity = .35;
    } else if (def.rough !== undefined) { c.roughness = def.rough; c.metalness = def.metal; }
    if (def.glow) { c.emissive = new THREE.Color(def.color); c.emissiveIntensity = .9; }
    if (def.stripe) addStripe(c, o, def.stripe);
    c.needsUpdate = true;
    return c;
  });
  o.material = Array.isArray(o.material) ? next : next[0];
}

// Doppelter Rennstreifen in Fahrzeuglängsrichtung, in Objekt-Koordinaten des Lack-Meshes (Breitenachse automatisch ermittelt)
function addStripe(mat, mesh, stripe) {
  const color = stripe.c, type = stripe.t;
  const g = mesh.geometry; g.computeBoundingBox();
  const bb = g.boundingBox, root = findStyleRoot(mesh);
  // welche Geometrie-Achse zeigt in Fahrzeug-Querrichtung (x der Spielergruppe)?
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
  let axis = 0, best = -1;
  ['x', 'y', 'z'].forEach((k, i) => { const d = new THREE.Vector3(i === 0, i === 1, i === 2).transformDirection(m); if (Math.abs(d.x) > best) { best = Math.abs(d.x); axis = i; } });
  const lo = bb.min.getComponent(axis), hi = bb.max.getComponent(axis), center = (lo + hi) / 2, W = hi - lo;
  const col = new THREE.Color(color);
  mat.onBeforeCompile = sh => {
    sh.uniforms.uStripeC = { value: col };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vStripe;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvStripe = abs(position.${'xyz'[axis]} - (${center.toFixed(5)})) / ${W.toFixed(5)};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStripe; uniform vec3 uStripeC;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sA = ${type === 2 ? '1.0 - smoothstep(0.082, 0.086, vStripe)' : 'smoothstep(0.018, 0.022, vStripe) * (1.0 - smoothstep(0.098, 0.102, vStripe))'};
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripeC, sA);`);
  };
  mat.customProgramCacheKey = () => 'stripe' + type + axis + center.toFixed(3) + W.toFixed(3) + color;
  mat.map = null;
}
function inWheel(o) { for (let p = o; p; p = p.parent) { if (/^Wheel_/i.test(p.name)) return true; if (p.userData?.styleRoot) return false; } return false; }
function findStyleRoot(o) { let r = o; while (r.parent && !r.userData.styleRoot) r = r.parent; return r; }

const carbon = () => new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: .55, metalness: .15, envMapIntensity: .35 });
let glowTex = null;
function neonTexture() {
  if (glowTex) return glowTex;
  const S = 64, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const r = Math.hypot((x - S / 2 + .5) / (S / 2), (y - S / 2 + .5) / (S / 2)); d.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 1.6)], (y * S + x) * 4); }
  glowTex = new THREE.DataTexture(d, S, S); glowTex.magFilter = glowTex.minFilter = THREE.LinearFilter; glowTex.needsUpdate = true; return glowTex;
}

// Maße der Karosserie im Koordinatensystem der Spieler-/Showroom-Gruppe (Heck = +z)
function bodyMetrics(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), v = new THREE.Vector3(), pts = [], meshes = [];
  root.traverse(o => {
    if (!o.isMesh || o.userData.styleAddon || !o.geometry?.attributes?.position || inWheel(o)) return;
    const mats = o.userData.origPaint || (Array.isArray(o.material) ? o.material : [o.material]);
    // Oberfläche: alle festen Karosserieteile (Lack, Carbon, Zierleisten) – aber kein Glas
    if (!mats.every(m => /^(glass|lens|lens_smoke)$/i.test(m?.name || ''))) meshes.push(o);
    if (!mats.some(isPaint)) return;
    const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 6000));
    for (let i = 0; i < p.count; i += step) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).clone());
  });
  if (!pts.length) return null;
  const box = new THREE.Box3().setFromPoints(pts);
  // Oberfläche von oben abtasten (lokale Koordinaten -> Welt -> Strahl nach unten)
  const paintMeshes = meshes.filter(o => (o.userData.origPaint || (Array.isArray(o.material) ? o.material : [o.material])).some(isPaint));
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0).transformDirection(root.matrixWorld);
  const cast = list => (x, z) => {
    const from = new THREE.Vector3(x, box.max.y + 2, z).applyMatrix4(root.matrixWorld);
    ray.set(from, down); ray.far = 10;
    const hit = ray.intersectObjects(list, false).find(h => h.face);
    return hit ? hit.point.clone().applyMatrix4(inv).y : null;
  };
  const surface = cast(meshes), paintSurface = cast(paintMeshes);
  // Strahl in beliebiger Richtung (lokale Koordinaten) -> erster Treffer { p, mat }
  const probe = (o, d, list = meshes) => {
    ray.set(o.clone().applyMatrix4(root.matrixWorld), d.clone().transformDirection(root.matrixWorld)); ray.far = 20;
    const hit = ray.intersectObjects(list, false).find(h => h.face);
    if (!hit) return null;
    const m = hit.object.material, mat = Array.isArray(m) ? m[hit.face.materialIndex] || m[0] : m;
    return { p: hit.point.clone().applyMatrix4(inv), mat };
  };
  // Projektion: alle Karosserie-Dreiecke einmal auf ein Raster (Achsen a,b) abbilden und je Rasterpunkt
  // den kleinsten/größten Wert der Achse c merken = wie viele Strahlen auf einmal, aber viel schneller
  let TR = null, TP = null;
  const tris = () => {
    if (TR) return;
    let n = 0; meshes.forEach(o => { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; });
    TR = new Float32Array(n * 9); TP = new Uint8Array(n); let t = 0;
    const a = new THREE.Vector3(), mm = new THREE.Matrix4();
    for (const o of meshes) {
      const g = o.geometry, p = g.attributes.position, ix = g.index, cnt = ix ? ix.count : p.count;
      const paint = (o.userData.origPaint || [].concat(o.material)).some(isPaint) ? 1 : 0;
      mm.multiplyMatrices(inv, o.matrixWorld);
      for (let k = 0; k < cnt; k += 3, t++) {
        for (let q = 0; q < 3; q++) { a.fromBufferAttribute(p, ix ? ix.getX(k + q) : k + q).applyMatrix4(mm); TR[t * 9 + q * 3] = a.x; TR[t * 9 + q * 3 + 1] = a.y; TR[t * 9 + q * 3 + 2] = a.z; }
        TP[t] = paint;
      }
    }
  };
  const field = (A, B, C, a0, a1, na, b0, b1, nb, useMax, paintOnly = false) => {
    tris();
    const F = new Float32Array((na + 1) * (nb + 1)).fill(NaN), da = (a1 - a0) / na || 1, db = (b1 - b0) / nb || 1;
    for (let t = 0, T = TP.length; t < T; t++) {
      if (paintOnly && !TP[t]) continue;
      const o = t * 9, Aa = TR[o + A], Ab = TR[o + B], Ba = TR[o + 3 + A], Bb = TR[o + 3 + B], Ca = TR[o + 6 + A], Cb = TR[o + 6 + B];
      const ia0 = Math.max(0, Math.ceil((Math.min(Aa, Ba, Ca) - a0) / da - 1e-6)), ia1 = Math.min(na, Math.floor((Math.max(Aa, Ba, Ca) - a0) / da + 1e-6));
      if (ia0 > ia1) continue;
      const ib0 = Math.max(0, Math.ceil((Math.min(Ab, Bb, Cb) - b0) / db - 1e-6)), ib1 = Math.min(nb, Math.floor((Math.max(Ab, Bb, Cb) - b0) / db + 1e-6));
      if (ib0 > ib1) continue;
      const den = (Bb - Cb) * (Aa - Ca) + (Ca - Ba) * (Ab - Cb);
      if (Math.abs(den) < 1e-12) continue;
      const Ac = TR[o + C], Bc = TR[o + 3 + C], Cc = TR[o + 6 + C];
      for (let ia = ia0; ia <= ia1; ia++) {
        const pa = a0 + ia * da;
        for (let ib = ib0; ib <= ib1; ib++) {
          const pb = b0 + ib * db;
          const w0 = ((Bb - Cb) * (pa - Ca) + (Ca - Ba) * (pb - Cb)) / den, w1 = ((Cb - Ab) * (pa - Ca) + (Aa - Ca) * (pb - Cb)) / den, w2 = 1 - w0 - w1;
          if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
          const v = w0 * Ac + w1 * Bc + w2 * Cc, i = ia * (nb + 1) + ib, cur = F[i];
          if (cur !== cur || (useMax ? v > cur : v < cur)) F[i] = v;
        }
      }
    }
    return (ia, ib) => { const v = F[ia * (nb + 1) + ib]; return v === v ? v : null; };
  };
  const paintMat = () => paintMeshes.map(o => [].concat(o.material).find(isPaint)).find(Boolean);
  // Breite der Karosserie bei Höhe z (ohne Spiegel: nur Punkte unterhalb 85 % der Höhe am Heck)
  const widthAt = z => { const xs = pts.filter(p => Math.abs(p.z - z) < .2).map(p => Math.abs(p.x)); return xs.length ? 2 * Math.max(...xs) : box.max.x - box.min.x; };
  return { box, pts, surface, paintSurface, probe, field, paintMat, widthAt, rearZ: box.max.z, width: box.max.x - box.min.x, length: box.max.z - box.min.z };
}

function addSpoiler(root, M, type) {
  const g = new THREE.Group(); g.userData.styleAddon = true;
  const mat = carbon();
  const box = (w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; m.userData.styleAddon = true; g.add(m); return m; };
  // hinterste Stelle suchen, an der die Karosserie oben noch eine Fläche hat (Kofferraumdeckel / Dachkante bei Kombis)
  let zw = M.rearZ - .12, yC = null;
  const minDeck = M.box.min.y + (M.box.max.y - M.box.min.y) * .62;      // Stoßstange überspringen -> Kofferraum bzw. Dachkante bei Kombis
  for (let z = M.rearZ - .08; z > M.rearZ - 1.4; z -= .04) { const y = M.surface(0, z); if (y !== null && y > minDeck) { zw = z; yC = y; break; } }
  if (yC === null) return;
  const Wz = M.widthAt(zw);
  if (type === 1) {
    // Lippe direkt auf der Abrisskante, folgt der Breite des Hecks
    const zl = zw - .05, yl0 = M.surface(0, zl), yl = yl0 !== null && yl0 > yC - .1 ? yl0 : yC;
    box(Wz * .72, .035, .16, 0, yl + .03, zl - .02, -.32);
  } else {
    const h = type === 2 ? .2 : .36, chord = type === 2 ? .3 : .42;
    // Stützen-Position suchen: beide Seiten müssen auf fester Karosserie stehen (nicht auf Glas / nicht neben dem Heck)
    let zs = null, xs = 0, yL = null, yR = null;
    search: for (let dz = chord * .5; dz < .7; dz += .04) for (const f of [.26, .22, .18, .14]) {
      const z = zw - dz, x = Wz * f, a = M.surface(-x, z + .03), b = M.surface(x, z + .03);
      if (a !== null && b !== null && a > yC - .12 && b > yC - .12) { zs = z; xs = x; yL = a; yR = b; break search; }
    }
    if (zs === null) return;
    const base = Math.max(yL, yR), top = base + h;
    const span = Math.min(Wz * .96, M.widthAt(zs) * .98);
    box(span, .035, chord, 0, top, zs + .02, -.1);                 // Flügelblatt
    for (const sgn of [-1, 1]) {
      box(.02, .13, chord + .04, sgn * span / 2, top + .02, zs + .02);     // Endplatten
      const yb = sgn < 0 ? yL : yR, hh = top - yb;
      box(.04, hh + .02, .07, sgn * xs, yb + hh / 2, zs + .03);           // Stütze bis auf die Oberfläche
    }
  }
  root.add(g);
}

function addNeon(root, M, color) {
  const g = new THREE.Group(); g.userData.styleAddon = true;
  color = new THREE.Color(color);
  const mat = new THREE.MeshBasicMaterial({ color, map: neonTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .95 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(M.width * 1.5, M.length * 1.15), mat);
  plane.rotation.x = -Math.PI / 2; plane.position.set(0, .035, (M.box.min.z + M.box.max.z) / 2); plane.userData.styleAddon = true; plane.renderOrder = 2;
  g.add(plane);
  // Leuchtstreifen unter den Schwellern
  const tube = new THREE.MeshBasicMaterial({ color });
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, M.length * .62), tube); t.position.set(s * M.width * .36, .13, (M.box.min.z + M.box.max.z) / 2); t.userData.styleAddon = true; g.add(t); }
  root.add(g);
}

// Werksflügel (Carbon-Dreiecke hinten über dem Kofferraumdeckel) ausblenden, solange ein eigener Spoiler montiert ist.
// Diffusor, Splitter usw. im selben Bauteil bleiben stehen. Die Geometrie wird nur für dieses Auto kopiert.
function hideFactoryWing(root, hide) {
  const carbonMeshes = [];
  root.traverse(o => { if (o.isMesh && !o.userData.styleAddon && !inWheel(o) && (Array.isArray(o.material) ? o.material : [o.material]).some(m => /^carbon$/i.test(m?.name || ''))) carbonMeshes.push(o); });
  carbonMeshes.forEach(o => { if (o.userData.origGeo) { o.geometry = o.userData.origGeo; delete o.userData.origGeo; } });
  if (!hide || !carbonMeshes.length) return;
  const M = bodyMetrics(root); if (!M) return;
  let deck = -Infinity;
  for (let z = M.rearZ - .05; z > M.rearZ - .8; z -= .05) { const y = M.paintSurface(0, z); if (y !== null) deck = Math.max(deck, y); }
  if (!Number.isFinite(deck)) return;
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  for (const o of carbonMeshes) {
    const g = o.geometry, pos = g.attributes.position, idx = g.index;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const tri = idx ? idx.count / 3 : pos.count / 3, keep = [];
    let removed = 0;
    for (let t = 0; t < tri; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      a.fromBufferAttribute(pos, i0).applyMatrix4(m); b.fromBufferAttribute(pos, i1).applyMatrix4(m); c.fromBufferAttribute(pos, i2).applyMatrix4(m);
      const cz = (a.z + b.z + c.z) / 3, cy = (a.y + b.y + c.y) / 3;
      if (cz > M.rearZ - .8 && cy > deck + .03) { removed++; continue; }
      keep.push(i0, i1, i2);
    }
    if (!removed) continue;
    const ng = g.clone(); ng.setIndex(keep); ng.computeBoundingSphere(); ng.computeBoundingBox();
    o.userData.origGeo = g; o.geometry = ng;
  }
}

// ---------- Räder: Drehpunkt (Pivot) je Rad für Spurbreite, Sturz, Felgengröße und Tieferlegung ----------
const WHEEL_RE = /^Wheel_(FL|FR|RL|RR)$/i;
const hexNum = c => typeof c === 'string' ? parseInt(c.slice(1), 16) : c;
// Vektor v (Koordinaten der Auto-Gruppe) als Verschiebung im lokalen System von node
function deltaIn(node, root, v) {
  const a = root.localToWorld(new THREE.Vector3()), b = root.localToWorld(v.clone());
  return node.worldToLocal(b).sub(node.worldToLocal(a));
}
function ensurePivot(w) {
  if (w.userData.pivot) return w.userData.pivot;
  const p = new THREE.Group(); p.name = 'Pivot_' + w.name; p.userData.wheelPivot = true;
  w.parent.add(p); p.position.copy(w.position); p.userData.base = p.position.clone();
  w.position.set(0, 0, 0); p.add(w); w.userData.pivot = p;
  return p;
}
// Lage der Räder im Ruhezustand (einmal je Auto gemessen)
function wheelRest(root, wheels) {
  if (root.userData.wheelRest) return root.userData.wheelRest;
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const rest = wheels.map(w => {
    const bb = new THREE.Box3(), v = new THREE.Vector3();
    w.traverse(o => { if (!o.isMesh || o.userData.styleAddon) return; const p = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), st = Math.max(1, Math.floor(p.count / 1500)); for (let i = 0; i < p.count; i += st) bb.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m)); });
    const c = bb.getCenter(new THREE.Vector3());
    return { w, center: c, radius: (bb.max.y - bb.min.y) / 2, side: Math.sign(c.x) || 1, bottom: bb.min.y };
  });
  // Bodenfreiheit der Karosserie (ohne Räder) -> begrenzt die Tieferlegung
  let bottom = Infinity; const v = new THREE.Vector3();
  root.traverse(o => { if (!o.isMesh || !o.visible || o.userData.styleAddon || inWheel(o)) return; const p = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), st = Math.max(1, Math.floor(p.count / 3000)); for (let i = 0; i < p.count; i += st) bottom = Math.min(bottom, v.fromBufferAttribute(p, i).applyMatrix4(m).y); });
  rest.bodyBottom = Number.isFinite(bottom) ? bottom : 0;
  root.userData.wheelRest = rest;
  return rest;
}

// Felgen-Designs: Abdeckung auf der Außenseite der Felge, dreht sich mit dem Rad
// ---------- Felgen-Designs: tiefe Felge mit Felgenbett, konkaven Speichen und Radmuttern ----------
// Die Serienfelge (Alloy/Bolt/Cap/Chrome am Rad) wird ausgeblendet; Reifen und Bremsscheibe bleiben sichtbar.
const RIM_HIDE = /^(alloy|bolt|cap|chrome)/i;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const V2s = (r, pts) => pts.map(([a, b]) => new THREE.Vector2(a * r, b * r));
// Speiche entlang +z von Radius r0 bis r1, Breite w0 -> w1, Dicke t, Höhe y0 (Nabe) -> y1 (Felgenhorn) = konkav
function spokeGeo(r0, r1, w0, w1, t, y0, y1) {
  const sh = new THREE.Shape();
  sh.moveTo(-w0 / 2, r0); sh.lineTo(w0 / 2, r0); sh.lineTo(w1 / 2, r1); sh.lineTo(-w1 / 2, r1); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, steps: 1, bevelEnabled: true, bevelThickness: t * .3, bevelSize: Math.min(w0, w1) * .14, bevelSegments: 2, curveSegments: 1 });
  g.rotateX(Math.PI / 2); g.translate(0, t, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.clamp((p.getZ(i) - r0) / (r1 - r0), 0, 1); p.setY(i, p.getY(i) + y0 + (y1 - y0) * Math.sqrt(k)); }
  g.computeVertexNormals();
  return g;
}
function addRimDesign(root, info, design, rimDef) {
  const w = info.w;
  w.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(w.matrixWorld).invert(), v = new THREE.Vector3();
  const all = new THREE.Box3(), alloy = [];
  w.traverse(o => {
    if (!o.isMesh || o.userData.styleAddon) return;
    const p = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), st = Math.max(1, Math.floor(p.count / 1500));
    const rimMesh = (o.userData.origRim || (Array.isArray(o.material) ? o.material : [o.material])).some(isRim);
    for (let i = 0; i < p.count; i += st) { v.fromBufferAttribute(p, i).applyMatrix4(m); all.expandByPoint(v); if (rimMesh) alloy.push(v.clone()); }
  });
  const size = all.getSize(new THREE.Vector3()), center = all.getCenter(new THREE.Vector3());
  const axis = size.x <= size.y && size.x <= size.z ? 0 : size.y <= size.z ? 1 : 2;           // Achse = kürzeste Ausdehnung (Reifenbreite)
  const outDir = deltaIn(w, root, new THREE.Vector3(info.side, 0, 0)).normalize(), sgn = Math.sign(outDir.getComponent(axis)) || 1;
  const radial = p => { const q = p.clone().sub(center); q.setComponent(axis, 0); return q.length(); };
  const tyreR = Math.max(...[0, 1, 2].filter(i => i !== axis).map(i => size.getComponent(i))) / 2;
  let r = tyreR * .66, face = center.getComponent(axis) + sgn * size.getComponent(axis) * .4;
  if (alloy.length) { r = Math.max(...alloy.map(radial)); face = sgn > 0 ? Math.max(...alloy.map(p => p.getComponent(axis))) : Math.min(...alloy.map(p => p.getComponent(axis))); }
  r = Math.min(r, tyreR * .82);
  const T = size.getComponent(axis);
  // Serienfelge ausblenden
  w.traverse(o => { if (o.isMesh && !o.userData.styleAddon && [].concat(o.material).every(m => RIM_HIDE.test(m?.name || ''))) { o.visible = false; o.userData.rimHidden = true; } });

  const g = new THREE.Group(); g.userData.styleAddon = true; g.userData.rimDesign = true;
  const dir = new THREE.Vector3(); dir.setComponent(axis, sgn);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.position.copy(center); g.position.setComponent(axis, face);
  const fin = rimDef.finish || FINISHES.metallic, col = new THREE.Color(rimDef.color ?? 0xc9ced6);
  const metal = new THREE.MeshStandardMaterial({ color: col, roughness: fin.rough ?? .25, metalness: fin.metal ?? .85 });
  const inner = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(.42), roughness: .5, metalness: .7, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: .75, metalness: .2, side: THREE.DoubleSide });
  const nutMat = new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: .2, metalness: 1 });
  const add = (geo, mat, y = 0, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.rotation.y = ry; m.castShadow = true; m.userData.styleAddon = true; g.add(m); return m; };
  // Felgenhorn mit Stufe (gedrehtes Profil) + tiefes Felgenbett + dunkle Rückwand
  add(new THREE.LatheGeometry(V2s(r, [[.84, -.07], [.88, -.02], [.93, .005], [.985, .012], [1.0, -.01], [.995, -.06], [.95, -.08]]), 56), metal);
  const bed = T * .72;
  add(new THREE.CylinderGeometry(r * .9, r * .84, bed, 48, 1, true), inner, -r * .07 - bed / 2);
  add(new THREE.CircleGeometry(r * .86, 40).rotateX(-Math.PI / 2), dark, -r * .07 - bed);
  // Nabe: gewölbter Nabenteller, 5 Radmuttern, Nabendeckel
  const hubY = -r * .24;
  add(new THREE.LatheGeometry(V2s(r, [[0, .07], [.13, .068], [.21, .05], [.27, .015], [.29, -.04], [.27, -.07]]), 40), metal, hubY);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, nut = add(new THREE.CylinderGeometry(r * .028, r * .032, r * .05, 6), nutMat, hubY + r * .085);
    nut.position.x = Math.sin(a) * r * .17; nut.position.z = Math.cos(a) * r * .17;
  }
  add(new THREE.CylinderGeometry(r * .075, r * .075, r * .03, 24), dark, hubY + r * .08);
  // Speichen (konkav: an der Nabe tief, am Felgenhorn außen)
  if (design === 1) {
    // Aero-Scheibe: gewölbte Turbinenscheibe mit Luftschlitzen
    add(new THREE.LatheGeometry(V2s(r, [[.27, -.18], [.4, -.15], [.6, -.09], [.78, -.045], [.87, -.03]]), 64), metal);
    for (let i = 0; i < 12; i++) {
      const slot = add(spokeGeo(r * .42, r * .8, r * .04, r * .085, r * .012, hubY + r * .085 - r * .01, -r * .045), dark, 0, i / 12 * Math.PI * 2 + .12);
      slot.renderOrder = 1;
    }
  } else if (design === 2) {
    for (let i = 0; i < 5; i++) add(spokeGeo(r * .22, r * .9, r * .19, r * .25, r * .07, hubY + r * .0, -r * .06), metal, 0, i / 5 * Math.PI * 2);
  } else {
    // 10 Speichen paarweise (Doppelspeichen)
    for (let i = 0; i < 5; i++) for (const o of [-.17, .17]) add(spokeGeo(r * .23, r * .9, r * .075, r * .1, r * .06, hubY + r * .0, -r * .06), metal, 0, i / 5 * Math.PI * 2 + o);
  }
  w.add(g);
}

// ---------- Bodykit: passgenau an der echten Karosserie (per Strahlen abgetastet) ----------
const smooth = (arr, k = 2) => arr.map((_, i) => { let s = 0, n = 0; for (let j = -k; j <= k; j++) if (arr[i + j] !== undefined && arr[i + j] !== null) { s += arr[i + j]; n++; } return n ? s / n : arr[i]; });
// Profil-Querschnitte entlang eines Weges zu einem Körper verbinden (harte Kanten im Profil, weich in Längsrichtung)
function loftGeo(slices) {
  const n = slices[0].length, pos = [], idx = []; let base = 0;
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    for (const sl of slices) pos.push(sl[j].x, sl[j].y, sl[j].z, sl[j2].x, sl[j2].y, sl[j2].z);
    for (let i = 0; i < slices.length - 1; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    base += slices.length * 2;
  }
  for (const sl of [slices[0], slices[slices.length - 1]]) {
    const b = base; sl.forEach(p => pos.push(p.x, p.y, p.z)); base += n;
    for (let j = 1; j < n - 1; j++) idx.push(b, b + j, b + j + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Platte aus Umriss (x,z-Punkte) mit Dicke t nach unten
function plateGeo(outline, t) {
  const sh = new THREE.Shape(outline.map(p => new THREE.Vector2(p.x, p.z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, steps: 1, bevelEnabled: true, bevelThickness: t * .25, bevelSize: .006, bevelSegments: 2, curveSegments: 1 });
  g.rotateX(Math.PI / 2); g.computeVertexNormals();
  return g;
}
// Lack der Karosserie als eigenes Material (gleiche Farbe/Oberfläche, Rennstreifen läuft mit)
function kitPaint(M, st) {
  const src = M.paintMat() || new THREE.MeshStandardMaterial({ color: 0x888888 });
  const m = new THREE.MeshPhysicalMaterial({ color: src.color.clone(), roughness: src.roughness ?? .3, metalness: src.metalness ?? .5,
    clearcoat: src.clearcoat ?? .6, clearcoatRoughness: src.clearcoatRoughness ?? .1, envMapIntensity: src.envMapIntensity ?? 1, side: THREE.DoubleSide, map: src.map || null });
  if (st.stripe?.t) {
    const col = new THREE.Color(st.stripe.c), W = M.width, type = st.stripe.t;
    m.onBeforeCompile = sh => {
      sh.uniforms.uStripeC = { value: col };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vStripe;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvStripe = abs(position.x) / ${W.toFixed(5)};`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStripe; uniform vec3 uStripeC;').replace('#include <color_fragment>', `#include <color_fragment>
        float sA = ${type === 2 ? '1.0 - smoothstep(0.082, 0.086, vStripe)' : 'smoothstep(0.018, 0.022, vStripe) * (1.0 - smoothstep(0.098, 0.102, vStripe))'};
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripeC, sA);`);
    };
    m.customProgramCacheKey = () => 'kitstripe' + type + W.toFixed(3) + st.stripe.c;
  }
  return m;
}
function addBodyKit(root, M, st, rest) {
  const g = new THREE.Group(); g.userData.styleAddon = true; g.userData.bodyKit = true;
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .38, metalness: .35, envMapIntensity: .6, side: THREE.DoubleSide });
  const paint = kitPaint(M, st);
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x030304, roughness: .9, metalness: 0, side: THREE.DoubleSide });
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.userData.styleAddon = true; g.add(m); return m; };
  const H = M.box.max.y - M.box.min.y, W2 = M.width / 2, front = M.box.min.z, rear = M.box.max.z;
  const X = 0, Y = 1, Z = 2;
  // tiefster Punkt der Karosserie im Bereich x0..x1 / z0..z1 (wie Strahlen von unten)
  const lowAt = (x0, x1, z0, z1) => {
    const f = M.field(X, Z, Y, x0, x1, 4, z0, z1, 2, false); let y = Infinity;
    for (let i = 0; i <= 4; i++) for (let k = 0; k <= 2; k++) { const v = f(i, k); if (v !== null && v < M.box.min.y + H * .5) y = Math.min(y, v); }
    return isFinite(y) ? y : null;
  };
  // Kontur der Karosserie vorne (dirZ=+1, kleinstes z) bzw. hinten (dirZ=-1, größtes z) in Höhe y
  const contour = (y, dirZ, limit) => {
    const f = M.field(X, Y, Z, -W2, W2, 40, y, y + .01, 1, dirZ < 0), xs = [], zs = [];
    for (let i = 0; i <= 40; i++) { const v = f(i, 0); if (v !== null && (dirZ > 0 ? v < limit : v > limit)) { xs.push(-W2 + M.width * i / 40); zs.push(v); } }
    return { xs, zs: smooth(zs, 2) };
  };

  if (st.splitter) {
    const yb = lowAt(-.4, .4, front + .08, front + .3) ?? M.box.min.y;
    const top = Math.max(.07, yb - .004);
    const c = contour(Math.max(yb + .03, top + .03), 1, front + .5);
    if (c.xs.length >= 6) {
      const xmax = Math.max(...c.xs.map(Math.abs)) * .97;
      const pts = c.xs.map((x, i) => ({ x: THREE.MathUtils.clamp(x, -xmax, xmax), z: c.zs[i] })).filter((p, i, a) => i === 0 || p.x !== a[i - 1].x);
      const out = p => .05 * (1 - Math.pow(Math.abs(p.x) / xmax, 4)) + .012;      // in der Mitte 6 cm vor, an den Ecken knapp
      const frontEdge = pts.map(p => ({ x: p.x, z: p.z - out(p) }));
      const backEdge = pts.slice().reverse().map(p => ({ x: p.x * .96, z: p.z + .24 }));
      const plate = mesh(plateGeo(frontEdge.concat(backEdge), .02), carbonMat); plate.position.y = top;
      // Seitenfinnen an den Enden, entlang der Kontur ausgerichtet
      for (const end of [pts[0], pts[pts.length - 1]]) {
        const fin = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(.2, 0), new THREE.Vector2(.2, .05), new THREE.Vector2(.06, .075)]);
        const fg = new THREE.ExtrudeGeometry(fin, { depth: .01, bevelEnabled: false }); fg.rotateY(-Math.PI / 2);
        const f = mesh(fg, carbonMat); f.position.set(end.x + (end.x > 0 ? -.012 : .002), top, end.z - out(end));
      }
    }
  }

  if (st.skirts && rest.length >= 4) {
    const zs = rest.map(r => r.center.z), R = Math.max(...rest.map(r => r.radius));
    const zA = Math.min(...zs) + R * 1.12, zB = Math.max(...zs) - R * 1.12;
    if (zB - zA > .4) for (const s of [-1, 1]) {
      const N = 30, zz = [], yb = [], xo = [];
      // Unterkante der Seitenwand: seitlich anpeilen, von unten nach oben der erste Treffer
      const y0 = Math.max(.03, M.box.min.y), ny = Math.ceil(H * .35 / .01), side = M.field(Z, Y, X, zA, zB, N, y0, y0 + ny * .01, ny, s > 0);
      for (let i = 0; i <= N; i++) {
        let hit = null;
        for (let k = 0; k <= ny && !hit; k++) { const v = side(i, k); if (v !== null && Math.abs(v) > W2 * .6) hit = { x: v, y: y0 + k * .01 }; }
        zz.push(zA + (zB - zA) * i / N); yb.push(hit ? hit.y : null); xo.push(hit ? Math.abs(hit.x) : null);
      }
      // Ausreißer (Sicken, Lufteinlässe) glätten: Unterkante als Gerade, Seitenlinie stark geglättet
      const okI = yb.map((y, i) => y !== null ? i : -1).filter(i => i >= 0);
      if (okI.length < 6) continue;
      const med = a => { const q = a.slice().sort((x, y) => x - y); return q[Math.floor(q.length / 2)]; };
      const yMed = med(okI.map(i => yb[i])), keep = okI.filter(i => Math.abs(yb[i] - yMed) < .05);
      const mz = keep.reduce((t, i) => t + zz[i], 0) / keep.length, my = keep.reduce((t, i) => t + yb[i], 0) / keep.length;
      const slope = keep.reduce((t, i) => t + (zz[i] - mz) * (yb[i] - my), 0) / (keep.reduce((t, i) => t + (zz[i] - mz) ** 2, 0) || 1);
      const ys = zz.map(z => my + slope * (z - mz));
      const xMed = med(okI.map(i => xo[i]));
      let xs = xo.map(x => x === null || Math.abs(x - xMed) > .06 ? xMed : x);
      for (let k = 0; k < 3; k++) xs = smooth(xs, 4);
      const body = [], lip = [];
      ys.forEach((y0, i) => {
        const t = i / N, f = THREE.MathUtils.smoothstep(t, 0, .16) * THREE.MathUtils.smoothstep(1 - t, 0, .16);
        const drop = Math.min(.035 * f + .006, Math.max(0, y0 - .045));        // nicht tiefer als 4,5 cm über dem Boden
        const P = (o, u) => V3(s * (xs[i] + o), y0 + u, zz[i]);
        body.push([P(-.11, .05), P(-.012, .095), P(.004 + .012 * f, .075), P(.008 + .026 * f, .025), P(.006 + .028 * f, -drop), P(-.11, -drop)]);
        lip.push([P(-.09, -drop), P(.012 + .04 * f, -drop), P(.012 + .04 * f, -drop - .012), P(-.09, -drop - .012)]);
      });
      mesh(loftGeo(body), paint); mesh(loftGeo(lip), carbonMat);
    }
  }

  if (st.diffuser) {
    const yb = lowAt(-.4, .4, rear - .35, rear - .08) ?? M.box.min.y;
    const top = Math.max(.1, yb - .004);
    const c = contour(Math.max(yb + .03, top + .03), -1, rear - .5);
    if (c.xs.length >= 6) {
      const xmax = Math.max(...c.xs.map(Math.abs)) * .8;
      const pts = c.xs.map((x, i) => ({ x, z: c.zs[i] })).filter(p => Math.abs(p.x) <= xmax);
      if (pts.length >= 4) {
        const backEdge = pts.map(p => ({ x: p.x, z: p.z + .03 }));
        const frontEdge = pts.slice().reverse().map(p => ({ x: p.x * .9, z: p.z - .5 }));
        const plate = mesh(plateGeo(backEdge.concat(frontEdge), .018), carbonMat); plate.position.y = top;
        const zAt = x => { let b = pts[0]; for (const p of pts) if (Math.abs(p.x - x) < Math.abs(b.x - x)) b = p; return b.z; };
        const fh = Math.max(.012, Math.min(.045, top - .06));
        for (let i = 0; i < 6; i++) {
          const x = (i - 2.5) / 2.5 * xmax * .82, ze = zAt(x) + .03;
          const sh = new THREE.Shape([new THREE.Vector2(-ze, 0), new THREE.Vector2(-ze, -fh), new THREE.Vector2(-ze + .06, -fh), new THREE.Vector2(-(ze - .36), 0)]);
          const fg = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }); fg.rotateY(Math.PI / 2);
          const f = mesh(fg, carbonMat); f.position.set(x - .006, top - .018, 0);
        }
        // Regenlicht in der Mitte (wie im Motorsport)
        const lamp = mesh(new THREE.BoxGeometry(.11, .035, .012), new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1a1a, emissiveIntensity: 1.2 }));
        lamp.position.set(0, top - .045, zAt(0) + .02);
      }
    }
  }

  if (st.scoop) {
    // vordere Haube suchen: Lack-Oberfläche ohne Glas darüber
    let best = null;
    const nz = Math.ceil((M.length * .38 - .45) / .03), fp = M.field(X, Z, Y, -.005, .005, 1, front + .45, front + .45 + nz * .03, nz, true, true), fs = M.field(X, Z, Y, -.005, .005, 1, front + .45, front + .45 + nz * .03, nz, true);
    for (let k = 0; k <= nz; k++) {
      const z = front + .45 + k * .03, yp = fp(0, k), ys = fs(0, k);
      const ok = yp !== null && ys !== null && Math.abs(yp - ys) < .01 && yp > M.box.min.y + H * .45;
      if (ok) { if (!best) best = { z0: z, z1: z }; else best.z1 = z; }
      else if (best) break;
    }
    if (best && best.z1 - best.z0 > .35) {
      const L = Math.min(.7, (best.z1 - best.z0) * .75), w = Math.min(.6, M.width * .3), Hs = .07;
      const zf = (best.z0 + best.z1) / 2 - L * .42, NX = 22, NZ = 26;
      const hood = M.field(X, Z, Y, -w / 2, w / 2, NX, zf, zf + L, NZ, true, true);
      const surf = []; let last = hood(NX / 2, 0) ?? M.box.max.y;
      for (let iz = 0; iz <= NZ; iz++) { const row = []; for (let ix = 0; ix <= NX; ix++) { const y = hood(ix, iz); row.push(y ?? last); if (y !== null) last = y; } surf.push(row); }
      const across = x => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * x / w), 2.6)), .6);
      const along = u => Math.pow(1 - u, 1.25) * (.86 + .14 * Math.min(1, u * 12));     // vorne Öffnung, nach hinten flach auslaufend
      const pos = [], idx = [];
      for (let iz = 0; iz <= NZ; iz++) for (let ix = 0; ix <= NX; ix++) {
        const u = iz / NZ, x = -w / 2 + w * ix / NX;
        pos.push(x, surf[iz][ix] + .003 + Hs * along(u) * across(x), zf + L * u);
      }
      for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) { const a = iz * (NX + 1) + ix, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const shell = new THREE.BufferGeometry(); shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); shell.setIndex(idx); shell.computeVertexNormals();
      mesh(shell, paint);
      // dunkle Öffnung etwas zurückgesetzt
      const zo = zf + .035, uo = .035 / L, op = [], oi = [], rowO = M.field(X, Z, Y, -w / 2 * .96, w / 2 * .96, NX, zo, zo + .001, 1, true, true);
      for (let ix = 0; ix <= NX; ix++) {
        const x = (-w / 2 + w * ix / NX) * .96, base = rowO(ix, 0) ?? surf[1][ix];
        op.push(x, base + .002, zo, x, base + Math.max(.002, Hs * along(uo) * across(x / .96) - .008), zo);
        if (ix < NX) { const a = ix * 2; oi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); og.setIndex(oi); og.computeVertexNormals();
      mesh(og, blackMat);
      // zwei Lamellen in der Öffnung
      for (const k of [.38, .68]) { const bar = mesh(new THREE.BoxGeometry(w * .8, .006, .012), carbonMat); bar.position.set(0, (rowO(NX / 2, 0) ?? surf[1][NX / 2]) + Hs * along(uo) * k, zo - .004); }
    }
  }
  root.add(g);
}

// ---------- WERKS-LOOK „NEON COAST EDITION“ ----------
// Jedes Auto hat ab Werk eine eigene Lackierung, Ausstattung und eine Neon-Signaturlinie (Seiten + Front-/Heck-Leuchtband).
// Werte gelten nur, solange der Spieler in der Kategorie nichts Eigenes gewählt hat. Die Signaturlinie ist immer da.
// [Lackfarbe, Finish, Streifen-Typ, Streifenfarbe, Felgen-Design, Felgenfarbe, Spoiler, Kit-Teile, Neon-Signatur]
const FACTORY = [
  ['#f2f0ea', 'pearl',    2, '#19c8ff', 1, ['#16171a', 'gloss'],    0, ['splitter', 'diffuser'], '#19e6ff'], // AURORA X1
  ['#c4121d', 'gloss',    1, '#f4f4f0', 2, ['#111214', 'matte'],    2, ['splitter', 'skirts'],   '#ff3b5c'], // SALERNO R
  ['#0b6e74', 'metallic', 0, '',        3, ['#d4a537', 'metallic'], 1, ['skirts'],               '#2affd2'], // POSITANO GT
  ['#3a3f46', 'matte',    2, '#ff6a00', 2, ['#111214', 'gloss'],    3, ['splitter', 'skirts', 'diffuser'], '#ff7a1a'], // VESUVIO WIDE
  ['#0d1d4a', 'gloss',    1, '#f2f0ea', 2, ['#dfe5ec', 'chrome'],   0, [],                       '#7aa8ff'], // AMALFI 68
  ['#f2f0ea', 'gloss',    1, '#19c8ff', 1, ['#9aa3ad', 'metallic'], 1, ['diffuser'],             '#19c8ff'], // VOLTA E
  ['#5a1a9e', 'metallic', 0, '',        3, ['#16171a', 'gloss'],    1, ['splitter'],             '#c26bff'], // CAPRI V12
  ['#ffcc00', 'gloss',    1, '#111214', 2, ['#111214', 'matte'],    0, ['skirts'],               '#ffe14a'], // RAVELLO TARGA
  ['#14b86a', 'gloss',    2, '#f2f0ea', 2, ['#f2f0ea', 'gloss'],    2, ['scoop', 'skirts'],      '#8bff1a'], // SORRENTO RALLY
  ['#1d5bff', 'metallic', 1, '#f2f0ea', 3, ['#3a3f46', 'metallic'], 1, ['splitter', 'skirts'],   '#4d8bff'], // NAPOLI S
  ['#ff6a00', 'gloss',    2, '#111214', 1, ['#111214', 'gloss'],    3, ['scoop', 'diffuser'],    '#ffb000'], // ETNA DRAG
  ['#ff2d8a', 'gloss',    1, '#f2f0ea', 2, ['#f2f0ea', 'gloss'],    1, ['skirts'],               '#ff4fd8'], // ISCHIA MINI
];
function carIndexOf(root) { let idx = null; root.traverse(o => { if (idx === null && Number.isInteger(o.userData?.carIndex)) idx = o.userData.carIndex; }); return idx; }
function factoryFill(st, F) {
  if (!st.paint.c && st.paint.f === 'stock') st.paint = { c: F[0], f: F[1] };
  if (!st.stripe.t && F[2]) st.stripe = { t: F[2], c: F[3] };
  if (!st.rimDesign) st.rimDesign = F[4];
  if (!st.rim.c && st.rim.f === 'stock') st.rim = { c: F[5][0], f: F[5][1] };
  if (!st.spoiler) st.spoiler = F[6];
  for (const k of F[7]) st[k] = 1;
}
// Neon-Signaturlinie: tastet die Karosserie mit Strahlen ab und legt eine dünne Leuchtröhre direkt auf die Oberfläche
function addSignature(root, M, color) {
  const g = new THREE.Group(); g.userData.styleAddon = true;
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), toneMapped: false });
  const H = M.box.max.y - M.box.min.y, L = M.length, z0 = M.box.min.z, z1 = M.box.max.z;
  const tube = pts => {
    if (pts.length < 3) return;
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, .014, 6, false), mat);
    m.userData.styleAddon = true; g.add(m);
  };
  // Treffer zu zusammenhängenden Stücken verbinden (Lücken = Radhaus, Tür-Spalt …)
  const run = (samples, maxJump) => {
    let seg = [], prev = null;
    for (const p of samples) {
      if (!p || (prev && p.distanceTo(prev) > maxJump)) { tube(seg); seg = []; prev = null; if (!p) continue; }
      seg.push(p); prev = p;
    }
    tube(seg);
  };
  const out = (hit, n) => hit ? hit.p.clone().addScaledVector(n, .012) : null;
  // Seiten: Gürtellinie knapp unter den Fenstern
  const ys = M.box.min.y + H * .5;
  for (const sg of [-1, 1]) {
    const n = new THREE.Vector3(sg, 0, 0), d = new THREE.Vector3(-sg, 0, 0), sm = [];
    for (let i = 0; i <= 40; i++) { const z = z0 + L * (.1 + .8 * i / 40); sm.push(out(M.probe(new THREE.Vector3(sg * (M.width + 1), ys, z), d), n)); }
    run(sm, .25);
  }
  // Front (−z) und Heck (+z): Leuchtband quer über das Auto
  for (const [zs, sg, yf] of [[z0 - 1, 1, .42], [z1 + 1, -1, .55]]) {
    const n = new THREE.Vector3(0, 0, -sg), d = new THREE.Vector3(0, 0, sg), sm = [];
    for (let i = 0; i <= 24; i++) { const x = M.width * (-.36 + .72 * i / 24); sm.push(out(M.probe(new THREE.Vector3(x, M.box.min.y + H * yf, zs), d), n)); }
    run(sm, .2);
  }
  root.add(g);
}

export function applyCarStyle(player, rawStyle = {}) {
  const st = normalizeStyle(rawStyle);
  const factory = FACTORY[carIndexOf(player)];
  if (factory) factoryFill(st, factory);
  player.userData.styleRoot = true;
  player.updateMatrixWorld(true);
  const paintFin = st.paint.f !== 'stock' ? FINISHES[st.paint.f] : null, rimFin = st.rim.f !== 'stock' ? FINISHES[st.rim.f] : null;
  const paintDef = { color: st.paint.c ? hexNum(st.paint.c) : null, finish: paintFin, stripe: st.stripe.t ? { t: st.stripe.t, c: hexNum(st.stripe.c) } : 0 };
  const rimDef = { color: st.rim.c ? hexNum(st.rim.c) : null, finish: rimFin };
  const tint = [null, { c: .55, o: .72 }, { c: .3, o: .84 }, { c: .12, o: .94 }][st.tint];
  player.traverse(o => {
    if (!o.isMesh || !o.material || o.userData.styleAddon) return;
    restyle(o, isPaint, paintDef, 'origPaint');
    if (inWheel(o)) restyle(o, isRim, rimDef, 'origRim');       // 'Alloy' gibt es auch an Auspuff/Zierteilen -> nur Räder
    restyle(o, isGlass, tint ? { tint } : {}, 'origGlass');
    restyle(o, isCaliper, st.caliper ? { solid: hexNum(st.caliper) } : {}, 'origCaliper');
  });
  // alte Anbauteile entfernen (auch Felgen-Abdeckungen an den Rädern)
  const old = []; player.traverse(o => { if (o.userData.styleAddon && (o.parent === player || o.userData.rimDesign)) old.push(o); });
  old.forEach(o => o.parent.remove(o));
  player.traverse(o => { if (o.userData.rimHidden) { o.visible = true; delete o.userData.rimHidden; } });

  // Fahrwerk: Karosserie absenken, Räder bleiben am Boden; Spur, Sturz, Felgengröße am Rad-Pivot
  let drop = 0;
  const body = player.getObjectByName('Body');
  const wheels = []; player.traverse(o => { if (WHEEL_RE.test(o.name)) wheels.push(o); });
  wheels.forEach(w => { const p = w.userData.pivot; if (p) { p.position.copy(p.userData.base); p.quaternion.identity(); p.scale.setScalar(1); } });
  const shift = (o, dy) => {
    if (!o.userData.basePos) o.userData.basePos = o.position.clone();
    o.position.copy(o.userData.basePos);
    if (dy) { o.parent.updateMatrixWorld(true); o.position.add(deltaIn(o.parent, player, new THREE.Vector3(0, dy, 0))); }
  };
  if (body) shift(body, 0);
  player.updateMatrixWorld(true);
  const rest = wheelRest(player, wheels);
  // höchstens so tief, dass die Karosserie 1,5 cm über dem Boden bleibt
  player.userData.maxRide = Math.max(0, Math.floor((rest.bodyBottom - .015) * 100));
  drop = Math.min(st.ride, player.userData.maxRide) / 100;
  if (body) shift(body, -drop);
  player.updateMatrixWorld(true);
  const grow = 1 + st.wheel / 100, camber = THREE.MathUtils.degToRad(st.camber);
  for (const r of rest) {
    const p = ensurePivot(r.w), parent = p.parent;
    parent.updateMatrixWorld(true);
    p.position.copy(p.userData.base).add(deltaIn(parent, player, new THREE.Vector3(r.side * st.track / 100, drop + r.radius * (grow - 1), 0)));
    const ax = deltaIn(parent, player, new THREE.Vector3(0, 0, 1)).normalize();
    p.scale.setScalar(grow);
    if (camber) {
      // Oberkante des Rads nach innen (negativer Sturz). Richtung prüfen: Radachse (lokal x) zeigt nach außen und muss dabei nach unten kippen
      p.quaternion.setFromAxisAngle(ax, r.side * camber);
      p.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(player.matrixWorld).invert();
      const axle = new THREE.Vector3(1, 0, 0).transformDirection(new THREE.Matrix4().multiplyMatrices(inv, r.w.matrixWorld));
      if (axle.x * r.side < 0) axle.negate();
      if (axle.y > 0) p.quaternion.setFromAxisAngle(ax, -r.side * camber);
    }
  }
  player.updateMatrixWorld(true);
  if (st.rimDesign) for (const r of rest) addRimDesign(player, r, st.rimDesign, rimDef);

  // Anbauteile neu setzen
  hideFactoryWing(player, !!st.spoiler);
  const M = bodyMetrics(player);
  if (!M) return;
  if (st.spoiler) addSpoiler(player, M, st.spoiler);
  if (st.neon) addNeon(player, M, st.neon);
  if (st.splitter || st.skirts || st.diffuser || st.scoop) addBodyKit(player, M, st, rest);
  if (factory) addSignature(player, M, st.neon || factory[8]);
}

// ---------- 3D-Garage ----------
export function createGarageStage(scene) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.75, .1, 64), new THREE.MeshStandardMaterial({ color: 0x0c1118, roughness: .35, metalness: .7 }));
  disc.position.y = -.04; disc.receiveShadow = true; g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.68, .045, 8, 96), new THREE.MeshBasicMaterial({ color: 0xd9ff3f }));
  ring.rotation.x = Math.PI / 2; ring.position.y = .02; g.add(ring);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(2.6, .02, 6, 96), new THREE.MeshBasicMaterial({ color: 0x45d5ff, transparent: true, opacity: .6 }));
  inner.rotation.x = Math.PI / 2; inner.position.y = .02; g.add(inner);
  g.visible = false;
  scene.add(g);
  let open = false, angle = .6, blend = 0;
  return {
    get open() { return open; },
    setOpen(v) { open = !!v; },
    // gibt true zurück, wenn die Garage-Kamera aktiv ist (dann übernimmt sie die Kamera)
    update(dt, camera, player) {
      if (!open) { blend = 0; g.visible = false; return false; }
      blend = Math.min(1, blend + dt * 2.2);
      g.visible = blend > .01;
      if (!g.visible) return false;
      g.position.set(player.position.x, 0, player.position.z);
      ring.material.color.setHSL(.2, 1, .45 + Math.sin(performance.now() * .003) * .08);
      angle += dt * .32;
      const e = blend * blend * (3 - 2 * blend);
      const target = new THREE.Vector3(player.position.x + Math.sin(angle) * 8.2, 2.6, player.position.z + Math.cos(angle) * 8.2);
      camera.position.lerp(target, e);
      camera.fov = THREE.MathUtils.lerp(camera.fov, 46, e); camera.updateProjectionMatrix();
      camera.lookAt(player.position.x, .85, player.position.z);
      return e > .02;
    }
  };
}
