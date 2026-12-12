/* ---------- the trees are solid (PHYS.field): pines, broadleaf trees and palms, wherever they grow ----------
   There are far too many to hold as solids, so they are made solid only round what can strike them (an aircraft, a ship, a tank:
   PHYS's actives), a little ahead of it, and let go behind. Each tree is its trunk (a capsule from its foot to its crown, leaning
   with it) and the core of its crown (a ball a third of the crown's width), from the tree's own model and its size: brushing the
   tip of a frond is not a crash, flying into the tree is. Shrubs and trees under 3 m are left out (the ground is the gear's).
   The trees come from three places: the home map's pines and broadleaf trees (NT), its palms (the instanced buckets, TREEM), and
   every far-world chunk's trees as it is built (TREESRC, kept by the far world as chunks come and go). */
const TREESRC = new Set() /* the far world's tree sets now in the scene: { src: { key, mats, n, grid }, im } */;
/* FELLED TREES (the user's, 2026-12-12: "a game session is a permanent state: a flattened tree stays flat until I start a new
   mission"). A tree pushed over (a tank's: TFELL.fell) lies on its side the way it was pushed, wherever it is drawn (the home map's
   trees, its palms, a far-world chunk's, again each time that chunk comes back), and is no longer solid; TFELL.clear() (a new mission,
   a drill, a restart) stands them all up again. Kept by where each tree's foot is, so a chunk built afresh finds its fallen ones. */
const TFELL = (() => {
  const L = [] /* { x, z, dx, dz, at: [[mats, o, orig, im]] } */,
    K = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2),
    SET = new Map(),
    M = new THREE.Matrix4(),
    R = new THREE.Matrix4(),
    T = new THREE.Matrix4(),
    AX = new THREE.Vector3(),
    ANG = 1.45 /* about 83 degrees: down on the ground */;
  /* lay the tree at mats[o] over toward (dx, dz), about its foot */
  const lay = (mats, o, e) => {
    const x = mats[o + 12],
      y = mats[o + 13],
      z = mats[o + 14];
    M.fromArray(mats, o);
    R.makeRotationAxis(AX.set(e.dz, 0, -e.dx).normalize(), ANG);
    T.makeTranslation(x, y, z).multiply(R).multiply(M.setPosition(0, 0, 0));
    T.setPosition(x, y, z);
    T.toArray(mats, o);
  };
  /* every place this tree is drawn from, now: [mats, offset, im or null] */
  const places = (x, z) => {
    const out = [],
      C = (typeof NT !== 'undefined' && NT.cell) || 150,
      gk = (Math.floor(x / C) + 512) * 1024 + Math.floor(z / C) + 512,
      at = (sr, im) => {
        const l = sr.grid && sr.grid.get(gk);
        if (l) for (const i of l) if (Math.abs(sr.mats[i * 16 + 12] - x) < 0.3 && Math.abs(sr.mats[i * 16 + 14] - z) < 0.3) out.push([sr.mats, i * 16, im]);
      };
    if (typeof NT !== 'undefined') for (const sp of NT.sp || []) at(sp, null);
    for (const t of TREESRC) at(t.src, t.im);
    if (typeof TREEM !== 'undefined')
      for (const B of TREEM) {
        const A = B.m.instanceMatrix.array,
          n = B.full || B.m.count;
        for (let i = 0; i < n; i++) if (Math.abs(A[i * 16 + 12] - x) < 0.3 && Math.abs(A[i * 16 + 14] - z) < 0.3) out.push([A, i * 16, B.m]);
      }
    return out;
  };
  const apply = (e, list) => {
    for (const [mats, o, im] of list) {
      if (e.at.some((a) => a[0] === mats && a[1] === o)) continue;
      e.at.push([mats, o, mats.slice(o, o + 16), im]);
      lay(mats, o, e);
      if (im) im.instanceMatrix.needsUpdate = true;
    }
    if (typeof NT !== 'undefined') NT.gx = 1e9 /* the detailed trees refilled at once */;
  };
  return {
    felled: (x, z) => SET.has(K(x, z)),
    /* push over the tree whose foot is at (x, z), toward (dx, dz) */
    fell(x, z, dx, dz) {
      const k = K(x, z);
      if (SET.has(k)) return;
      const l = Math.hypot(dx, dz) || 1,
        e = { x, z, dx: dx / l, dz: dz / l, at: [] };
      SET.set(k, e);
      L.push(e);
      apply(e, places(x, z));
    },
    /* a far-world chunk's trees came into the scene: its fallen ones laid down again */
    chunk(t) {
      for (const e of L) {
        e.at = e.at.filter((a) => a[3] !== t.im) /* that chunk's set was built afresh */;
        const C = (typeof NT !== 'undefined' && NT.cell) || 150,
          l = t.src.grid && t.src.grid.get((Math.floor(e.x / C) + 512) * 1024 + Math.floor(e.z / C) + 512);
        if (l) apply(e, places(e.x, e.z).filter((p) => p[2] === t.im));
      }
    },
    /* a new mission: every tree up again */
    clear() {
      for (const e of L)
        for (const [mats, o, orig, im] of e.at) {
          /* only where it is still that tree (a far chunk's set may hold another chunk's trees by now) */
          if (Math.abs(mats[o + 12] - e.x) > 0.3 || Math.abs(mats[o + 14] - e.z) > 0.3) continue;
          mats.set(orig, o);
          if (im) im.instanceMatrix.needsUpdate = true;
        }
      L.length = 0;
      SET.clear();
      if (typeof NT !== 'undefined') NT.gx = 1e9;
    },
    n: () => L.length,
  };
})();
{
  const add0 = TREESRC.add.bind(TREESRC);
  TREESRC.add = (t) => (add0(t), TFELL.chunk(t), TREESRC);
}
{
  const DIM = new WeakMap(),
    M = new THREE.Matrix4(),
    V = THREE.Vector3;
  /* the size of a tree model: its height, its crown's width and centre (model frame) */
  const dims = (g) => {
    let d = DIM.get(g);
    if (d) return d;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox;
    d = { h: b.max.y, w: Math.max(b.max.x - b.min.x, b.max.z - b.min.z), cx: (b.min.x + b.max.x) / 2, cz: (b.min.z + b.max.z) / 2 };
    DIM.set(g, d);
    return d;
  };
  /* a tree's primitives from its model and its instance matrix (mats at o) */
  const tree = (g, mats, o) => () => {
    const d = dims(g);
    M.fromArray(mats, o);
    const sy = Math.hypot(mats[o + 4], mats[o + 5], mats[o + 6]),
      sx = Math.hypot(mats[o], mats[o + 1], mats[o + 2]),
      H = d.h * sy;
    if (H < 3) return null;
    if (TFELL.felled(mats[o + 12], mats[o + 14])) return null /* pushed over: not solid */;
    const foot = new V(0, 0, 0).applyMatrix4(M),
      top = new V(d.cx, d.h * 0.62, d.cz).applyMatrix4(M),
      crown = new V(d.cx, d.h * 0.78, d.cz).applyMatrix4(M);
    return [
      { cap: [foot, top], r: Math.min(0.45, Math.max(0.15, 0.03 * H)) },
      { ball: crown, r: Math.max(0.5, 0.32 * d.w * sx) },
    ];
  };
  const ids = new WeakMap();
  let nid = 0;
  const idOf = (o) => ids.get(o) || (ids.set(o, ++nid), nid);
  /* every tree of a gridded source (mats, grid by NT.cell) within R of (x, z) */
  const grid = (sr, x, z, R, emit, key, geoAt) => {
    const C = NT.cell || 150,
      c0 = Math.floor((x - R) / C),
      c1 = Math.floor((x + R) / C),
      d0 = Math.floor((z - R) / C),
      d1 = Math.floor((z + R) / C),
      R2 = R * R,
      id = idOf(sr);
    for (let a = c0; a <= c1; a++)
      for (let b = d0; b <= d1; b++) {
        const l = sr.grid.get((a + 512) * 1024 + (b + 512));
        if (!l) continue;
        for (const i of l) {
          const o = i * 16,
            dx = sr.mats[o + 12] - x,
            dz = sr.mats[o + 14] - z;
          if (dx * dx + dz * dz < R2) emit(key + id + ':' + i, tree(geoAt(i), sr.mats, o));
        }
      }
  };
  if (typeof PHYS !== 'undefined')
    PHYS.field({
      name: 'TREE',
      kind: 'tree',
      near(x, z, R, emit) {
        /* the home map's pines and broadleaf trees */
        if (typeof NT !== 'undefined') for (const sp of NT.sp) if (sp.grid && sp.vars) grid(sp, x, z, R, emit, sp.key, (i) => sp.vars[i % 3].geometry);
        /* the far world's chunks (every kind but the shrubs) */
        if (typeof GEO !== 'undefined')
          for (const T of TREESRC) {
            const k = T.src.key;
            if (k !== 'shr' && GEO[k]) grid(T.src, x, z, R, emit, k, () => GEO[k]);
          }
        /* the home map's palms: instanced buckets */
        if (typeof TREEM !== 'undefined')
          for (const B of TREEM) {
            if (B.key !== 'palm') continue;
            const im = B.m,
              A = im.instanceMatrix.array,
              n = B.full || im.count;
            if (!B.box) {
              let x0 = 1e9,
                x1 = -1e9,
                z0 = 1e9,
                z1 = -1e9;
              for (let i = 0; i < n; i++) ((x0 = Math.min(x0, A[i * 16 + 12])), (x1 = Math.max(x1, A[i * 16 + 12])), (z0 = Math.min(z0, A[i * 16 + 14])), (z1 = Math.max(z1, A[i * 16 + 14])));
              B.box = [x0, x1, z0, z1];
            }
            const b = B.box;
            if (x + R < b[0] || x - R > b[1] || z + R < b[2] || z - R > b[3]) continue;
            const R2 = R * R,
              id = idOf(B);
            for (let i = 0; i < n; i++) {
              const dx = A[i * 16 + 12] - x,
                dz = A[i * 16 + 14] - z;
              if (dx * dx + dz * dz < R2) emit('palm' + id + ':' + i, tree(im.geometry, A, i * 16));
            }
          }
      },
    });
}
