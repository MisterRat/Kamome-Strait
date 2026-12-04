/* coral walls you can see and fly over: rough walls of coral blocks round the dry fields that lie near the road (the user's, 2026-11-23:
   the Pacific, not Normandy: these were leafy hedgerows). 1.0-1.5 m high, 0.6-0.8 m thick, pale grey-cream coral with dark joints */
/* CORAL: the wall itself, shared: the home map's walls below and the battle area's (BA) round the far world's fields are built the same way.
   CORAL.mesh(items, H, sphere): items [x, z, yaw, length, height, thickness, shade], each standing on the lowest of H() under its ends
   and middle; sphere (THREE.Sphere) holds them all, for culling; returns the InstancedMesh (not yet in the scene). CORAL.LEN: a block's length.
   Every block is solid (PHYS, from the mesh's userData.boxes) while its mesh is in the scene. */
const CORAL = (() => {
  const lc = document.createElement('canvas');
  lc.width = lc.height = 64;
  const lg = lc.getContext('2d');
  lg.fillStyle = '#4a4a42'; /* the joints */
  lg.fillRect(0, 0, 64, 64);
  let sd = 5;
  const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  /* courses of rough blocks, each a little different in size and shade, pitted */
  for (let y = 0; y < 64; y += 11) {
    let x = -rn() * 10;
    while (x < 64) {
      const w = 9 + rn() * 9,
        v = 0.78 + rn() * 0.2;
      lg.fillStyle = 'rgb(' + Math.round(222 * v) + ',' + Math.round(214 * v) + ',' + Math.round(192 * v) + ')';
      lg.beginPath();
      lg.ellipse(x + w / 2, y + 5.5, w / 2 - 0.6, 4.8, 0, 0, 7);
      lg.fill();
      x += w;
    }
  }
  for (let i = 0; i < 260; i++) {
    lg.fillStyle = rn() < 0.6 ? 'rgba(90,88,76,.45)' : 'rgba(250,246,232,.35)';
    lg.fillRect(rn() * 64, rn() * 64, 1 + rn(), 1 + rn());
  }
  const lt = new THREE.CanvasTexture(lc);
  lt.wrapS = lt.wrapT = THREE.RepeatWrapping;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 8);
  }
  const mat = new THREE.MeshLambertMaterial({ map: lt, color: 0xffffff });
  const mesh = (items, H, sphere) => {
    const hm = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length) + SPARE) /* room for the pieces of breached walls */,
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      cc = new THREE.Color(),
      boxes = [];
    items.forEach((a, i) => {
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a[2]);
      /* on the lowest ground under it (both ends and the middle), 10 cm in: on a slope no end hangs in the air */
      const sx = Math.sin(a[2]) * a[3] * 0.48,
        sz = Math.cos(a[2]) * a[3] * 0.48,
        gy = Math.min(H(a[0], a[1]), H(a[0] + sx, a[1] + sz), H(a[0] - sx, a[1] - sz));
      M.compose(new THREE.Vector3(a[0], gy - 0.1, a[1]), Q, new THREE.Vector3(a[5], a[4], a[3]));
      boxes.push({ x: a[0], y: gy - 0.1 + a[4] / 2, z: a[1], yaw: a[2], hx: a[5] / 2, hy: a[4] / 2, hz: a[3] / 2, i, gy, sh: a[6] });
      hm.setMatrixAt(i, M);
      cc.setRGB(a[6], a[6] * 0.98, a[6] * 0.92);
      hm.setColorAt(i, cc);
    });
    hm.count = items.length;
    hm.instanceMatrix.needsUpdate = true;
    if (hm.instanceColor) hm.instanceColor.needsUpdate = true;
    /* an instanced mesh is culled by its geometry's sphere: each mesh gets its own copy round where its walls stand */
    hm.geometry = geo.clone();
    hm.geometry.boundingSphere = sphere;
    hm.frustumCulled = true;
    hm.userData.boxes = boxes; /* each block solid (PHYS) while the mesh is in the scene: a tank stops at it, an aircraft flown into it crashes */
    hm.userData.boxName = 'WALL';
    L.push(hm);
    return hm;
  };
  /* BREACH (the user's, 2026-12-03: a tank pushes a wall down): the block struck at p is broken open over w metres where it was
     struck: the two ends stand (the one piece in its own slot, the other in a spare one), the gap a low spill of rubble (not solid),
     and the colliders follow (PHYS.rebox). A block shorter than the gap goes altogether. True if a block was found */
  const SPARE = 48,
    L = [],
    _M = new THREE.Matrix4(),
    _Q = new THREE.Quaternion(),
    _UP = new THREE.Vector3(0, 1, 0);
  const put = (hm, k, x, z, gy, yaw, len, h, th, shade) => {
    _Q.setFromAxisAngle(_UP, yaw);
    _M.compose(new THREE.Vector3(x, gy - 0.1, z), _Q, new THREE.Vector3(th, h, Math.max(0.01, len)));
    hm.setMatrixAt(k, _M);
    hm.setColorAt(k, new THREE.Color().setRGB(shade, shade * 0.98, shade * 0.92));
  };
  const breach = (p, w) => {
    let best = null;
    for (const hm of L) {
      if (!hm.parent) continue;
      for (const b of hm.userData.boxes) {
        const ax = Math.sin(b.yaw),
          az = Math.cos(b.yaw),
          dx = p.x - b.x,
          dz = p.z - b.z,
          u = dx * ax + dz * az /* along the wall */,
          v = Math.abs(dx * az - dz * ax) /* across it */;
        if (Math.abs(u) > b.hz + 0.5 || v > b.hx + 2) continue;
        if (!best || v < best.v) best = { hm, b, u, v, ax, az };
      }
    }
    if (!best) return false;
    const { hm, b, u, ax, az } = best,
      a0 = -b.hz,
      a1 = b.hz,
      g0 = Math.max(a0, u - w / 2),
      g1 = Math.min(a1, u + w / 2),
      pieces = [
        [a0, g0],
        [g1, a1],
      ].filter(([s, e]) => e - s > 1.2),
      nb = [];
    const free = () => (hm.count < hm.instanceMatrix.count ? hm.count++ : -1);
    let slot = b.i;
    for (const [s, e] of pieces) {
      const k = slot >= 0 ? slot : free();
      slot = -1;
      if (k < 0) break;
      const m = (s + e) / 2,
        x = b.x + ax * m,
        z = b.z + az * m;
      put(hm, k, x, z, b.gy, b.yaw, e - s, b.hy * 2, b.hx * 2, b.sh);
      nb.push({ x, y: b.y, z, yaw: b.yaw, hx: b.hx, hy: b.hy, hz: (e - s) / 2, i: k, gy: b.gy, sh: b.sh });
    }
    if (slot >= 0) put(hm, slot, b.x, b.z, b.gy, b.yaw, 0, 0.01, 0.01, b.sh) /* nothing of it stands */;
    /* the rubble in the gap: low, wide, not solid */
    const r = free();
    if (r >= 0) {
      const m = (g0 + g1) / 2;
      put(hm, r, b.x + ax * m, b.z + az * m, b.gy + 0.05, b.yaw + 0.15, g1 - g0, 0.35, b.hx * 2 * 3.2, b.sh * 0.92);
    }
    hm.instanceMatrix.needsUpdate = true;
    if (hm.instanceColor) hm.instanceColor.needsUpdate = true;
    const B = hm.userData.boxes;
    B.splice(B.indexOf(b), 1, ...nb);
    if (typeof PHYS !== 'undefined' && PHYS.rebox) PHYS.rebox(hm, b, nb);
    return true;
  };
  return { mesh, LEN: 15.6, breach, L };
})();
/* the home map's walls: round the dry fields that lie near the road */
{
  const items = [];
  let sh = 11;
  const rnd = () => (sh = (sh * 16807) % 2147483647) / 2147483647;
  for (const s of FARM.walls) {
    const dx = s.x1 - s.x0,
      dz = s.z1 - s.z0,
      len = Math.hypot(dx, dz),
      n = Math.floor(len / 15.5),
      yaw = Math.atan2(dx, dz);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n,
        x = s.x0 + dx * u,
        z = s.z0 + dz * u;
      if (rnd() < 0.08) continue;
      if (Math.hypot(HR(x + 10, z) - HR(x - 10, z), HR(x, z + 10) - HR(x, z - 10)) / 20 > 0.1) continue;
      if (HR(x, z) < 3.2 || HR(x + 8, z) < 3.2 || HR(x - 8, z) < 3.2 || HR(x, z + 8) < 3.2 || HR(x, z - 8) < 3.2)
        continue;
      if (!nearRoad(x, z, 1800) || nearRoad(x, z, 26) || inCompound(x, z)) continue;
      items.push([
        x,
        z,
        yaw,
        15.6,
        1.0 + rnd() * 0.5 /* height */,
        0.6 + rnd() * 0.2 /* thickness */,
        0.86 + rnd() * 0.14,
      ]);
    }
  }
  const hm = CORAL.mesh(items, H, new THREE.Sphere(new THREE.Vector3((DEPOT[0] + BASE[0]) / 2, 40, (DEPOT[1] + BASE[1]) / 2), 3800));
  scene.add(hm);
  FARM.wallCount = items.length;
}
