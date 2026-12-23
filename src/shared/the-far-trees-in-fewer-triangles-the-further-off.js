/* ---------- the far trees in fewer triangles, the further off they stand ----------
   The world's trees beyond the detailed ones (the home map's buckets, TREEM, and every far chunk's) are instanced models of 110 to 160
   triangles. Nearly all of them stand kilometres away, two or three pixels tall or less, and they were some 95% of every
   triangle drawn (4 to 9 million a frame). TLOD draws a whole bucket or chunk of them with a simpler model once its nearest edge is far
   enough: level 1 where a 10 m tree is under about 2.6 pixels tall, level 2 under about 1. Both cover the same area in the same mean colour as the
   full model (matched by rendering the one against the other), so the woods look the same.
   The distance is judged on the screen: a narrow field of view (a sight, binoculars, the periscope) or a bigger screen brings the trees nearer.
   Photo mode always draws the full models.
     TLOD.eff()                       the factor that turns metres into metres seen at 65 degrees on a 1080-line screen, this frame
     TLOD.set(im, key, metres * eff)  the level for one instanced mesh of trees (key: con, oak, shr, palm)
     TLOD.home()                      the home map's buckets: their level, and none drawn that lie wholly in the fog */
const TLOD = (() => {
  const D1 = 3200,
    D2 = 8000,
    oct = (r, x, y, z, sy, c) => {
      const g = new THREE.OctahedronGeometry(r, 0);
      g.scale(1, sy, 1);
      g.translate(x, y, z);
      return { g, c };
    },
    /* a trunk: three sides, leaning by lean at its top */
    trunk = (r0, r1, h, lean, c) => {
      const g = new THREE.CylinderGeometry(r0, r1, h, 3, 1, true),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) + lean);
      g.translate(0, h / 2, 0);
      g.computeVertexNormals();
      return { g, c };
    },
    /* a palm's crown: n drooping blades of two triangles each */
    blades = (n, len, w, drop, x, y, z, c) =>
      Array.from({ length: n }, (_, i) => {
        const g = new THREE.PlaneGeometry(len, w, 1, 1);
        g.translate(len / 2, 0, 0);
        g.rotateX(-Math.PI / 2);
        g.rotateZ(-drop);
        g.rotateY((i / n) * Math.PI * 2);
        g.translate(x, y, z);
        return { g, c };
      });
  /* [level 1, level 2] of each kind */
  const PARTS = {
    con: [
      [
        trunk(0.24, 0.42, 8.2, 0.9, [0.34, 0.24, 0.16]),
        oct(3.85, 1.0, 8.7, 0.1, 0.36, [0.12, 0.3, 0.12]),
        oct(2.9, -1.3, 7.7, 1.0, 0.4, [0.1, 0.27, 0.11]),
        oct(2.55, 1.9, 9.6, -1.0, 0.36, [0.14, 0.34, 0.13]),
        oct(2.0, -0.3, 10.3, -0.7, 0.42, [0.13, 0.32, 0.12]),
      ],
      [oct(4.3, 0.5, 8.8, 0, 0.5, [0.13, 0.3, 0.12]), trunk(0.24, 0.42, 7.5, 0.7, [0.34, 0.24, 0.16])],
    ],
    oak: [
      [
        trunk(0.45, 0.6, 3.8, 0, [0.3, 0.2, 0.12]),
        oct(3.85, 0, 5.9, 0, 0.85, [0.19, 0.41, 0.12]),
        oct(2.9, 1.9, 4.9, 0.8, 0.85, [0.24, 0.48, 0.14]),
        oct(2.8, -1.8, 5.1, -1.0, 0.85, [0.17, 0.37, 0.11]),
      ],
      [oct(4.9, 0, 5.4, 0, 0.75, [0.2, 0.42, 0.12])],
    ],
    shr: [[oct(1.2, 0, 1.45, 0, 0.42, [0.28, 0.42, 0.19])], [oct(1.2, 0, 1.45, 0, 0.42, [0.28, 0.42, 0.19])]],
    palm: [
      [trunk(0.32, 0.5, 9.5, 2.4, [0.42, 0.3, 0.18]), ...blades(8, 6.2, 2.7, 0.42, 2.4, 9.7, 0, [0.23, 0.485, 0.165])],
      [trunk(0.32, 0.5, 9.5, 2.4, [0.42, 0.3, 0.18]), ...blades(5, 6.2, 4.3, 0.42, 2.4, 9.7, 0, [0.225, 0.485, 0.165])],
    ],
  };
  const LV = {};
  for (const k in PARTS) LV[k] = PARTS[k].map((p) => mergeParts(p));
  /* an instanced mesh keeps a geometry of its own for each level (they share the model's buffers): its bounding ball is that of its trees */
  const own = (im, key, l) => {
    const S = im.userData.lods || (im.userData.lods = [im.geometry, null, null]);
    if (S[l]) return S[l];
    const g = new THREE.BufferGeometry(),
      src = LV[key][l - 1];
    for (const a in src.attributes) g.setAttribute(a, src.attributes[a]);
    if (src.index) g.setIndex(src.index);
    return (S[l] = g);
  };
  const T = {
    D1,
    D2,
    LV,
    on: true,
    eff() {
      return ((Math.tan((cam.fov * Math.PI) / 360) / 0.637) * 1080) / Math.max(200, innerHeight * QL.pr);
    },
    set(im, key, d) {
      const was = im.userData.lod || 0,
        /* a tenth further before it goes a level down than it came up at, so it never flickers between two */
        l = !T.on || PHOTO.on || !LV[key] ? 0 : d > D2 * (was === 2 ? 0.9 : 1) ? 2 : d > D1 * (was >= 1 ? 0.9 : 1) ? 1 : 0;
      if (l === was) return;
      const bs = im.geometry.boundingSphere;
      if (l) own(im, key, l);
      im.geometry = l ? im.userData.lods[l] : im.userData.lods[0];
      im.geometry.boundingSphere = bs;
      im.userData.lod = l;
    },
    home() {
      const m = cam.matrixWorld.elements,
        k = T.eff(),
        far = PHOTO.on || !scene.fog ? Infinity : scene.fog.far;
      for (const o of TREEM) {
        const s = o.m.geometry.boundingSphere,
          x = s.center.x - m[12],
          y = s.center.y - m[13],
          z = s.center.z - m[14];
        /* the fog is measured along the view: past its end nothing of the bucket shows */
        o.m.visible = -(x * m[8] + y * m[9] + z * m[10]) - s.radius < far;
        T.set(o.m, o.key, Math.max(0, Math.sqrt(x * x + y * y + z * z) - s.radius) * k);
      }
    },
  };
  return T;
})();
