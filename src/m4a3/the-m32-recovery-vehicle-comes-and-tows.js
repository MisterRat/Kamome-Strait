/* THE M32: THE RECOVERY VEHICLE COMES AND TOWS (PLAN_M4A3_Sherman_Tank 12, mission 8; the user's item 5). The battalion's M32B3
   (MODELS 'us-m32b3') is called to a stalled tank: it drives up its route (the road, then off it to the tank: on the ground's own
   speed, a paddy at a crawl, as she is), stops short and turns its back to the tank, hooks up the tow bar (a V of two tubes from its
   rear pintle to the towed tank's towing ears: half a minute's work on the ground) and tows her back the way it came at a walk.
   The towed tank trails on the bar, nose to the M32. As the notes say (References/M32/M32B3 notes.md): it works near the front,
   often alone; its .50 and bow .30 cover it; it has no main gun (here it does not fire). The enemy's guns and tanks lay on it as on
   her (usTargets); knocked out, it stands. The walls stop it (aiWay).
     recSpawn(route, tow)  route: [[x, z], ...] from where it starts to beside the tank; tow: the tank's group (its yaw + 90 deg in
                           rotation.y, the models' nose +x), moved by the tow
     recStep(dt)           each frame while the mission runs; REC.e.st: 'drive', 'turn', 'hook', 'tow', 'done'; REC.e.towed metres */
/* var, not const: the game's reset runs once as the page loads, before this piece is read */
var REC = { e: null, S: { road: 8, field: 6, paddy: 1.2, tow: 2, turn: 0.3, gap: 8.5, hook: 30 } };
function recClear() {
  if (!REC || !REC.e) return;
  scene.remove(REC.e.g);
  for (const b of REC.e.bars) scene.remove(b);
  REC.e = null;
}
function recSpawn(route, tow) {
  recClear();
  const g = new THREE.Mesh(new GX.Acc().add(MODELS.get('us-m32b3'), GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(g);
  const [x, z] = route[0],
    bars = [0, 1].map(() => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), new THREE.MeshLambertMaterial({ color: 0x3b3a35 }));
      b.visible = false;
      scene.add(b);
      return b;
    });
  REC.e = { g, bars, x, z, h: Math.atan2(-(route[1][0] - x), -(route[1][1] - z)), v: 0, route, i: 1, st: 'drive', t: 0, tow, towed: 0, back: null };
  recPose();
}
/* its speed on the ground there */
function recVmax(x, z) {
  const k = BA.inArea(x, z) ? BA.kind(x, z) : -1,
    S = REC.S;
  return k === BA.K.paddy ? S.paddy : k === BA.K.road ? S.road : S.field * (1 - 0.35 * (DRV.wet || 0)) /* slower in the wet */;
}
/* steer toward (tx, tz) at up to v; true when within r */
function recDrive(e, tx, tz, v, r, dt) {
  const dx = tx - e.x,
    dz = tz - e.z,
    d = Math.hypot(dx, dz);
  if (d < r) return true;
  /* a wall or a building ahead: round it, slowly, or stand (aiWay: the platoon piece) */
  let hw = Math.atan2(-dx, -dz);
  const w = aiWay(e.x, e.z, e.h, hw);
  if (w === null) v = 0;
  else if (w !== hw) (hw = w), (v = Math.min(v, 2));
  const dh = wrapA(hw - e.h);
  e.h += Math.max(-REC.S.turn * dt, Math.min(REC.S.turn * dt, dh));
  e.v += Math.max(-2 * dt, Math.min(dt, Math.min(v, d * 0.5) - e.v));
  const go = Math.abs(dh) > 1.2 ? e.v * 0.3 : e.v;
  e.x += -Math.sin(e.h) * go * dt;
  e.z += -Math.cos(e.h) * go * dt;
  return false;
}
function recStep(dt) {
  const e = REC && REC.e;
  if (!e) return;
  /* knocked out (usHit): it stands, smoking */
  if (e.dead) return usSmoke(e, dt);
  const S = REC.S,
    w = e.tow;
  e.t += dt;
  if (e.st === 'drive') {
    const [tx, tz] = e.route[e.i];
    if (recDrive(e, tx, tz, recVmax(e.x, e.z), e.i === e.route.length - 1 ? 4 : 6, dt)) {
      if (e.i < e.route.length - 1) e.i++;
      else (e.st = 'turn'), (e.v = 0), iphSay('M32', 'SIX-FOUR, RECOVERY HERE. HOOKING UP - KEEP THEM OFF US. OUT', true);
    }
  } else if (e.st === 'turn') {
    /* its back to the tank, the gap for the bar: it eases round to face away from her and stands off */
    const ax = e.x - w.position.x,
      az = e.z - w.position.z,
      a = Math.hypot(ax, az) || 1,
      hw = Math.atan2(-ax / a, -az / a) /* facing away from her */,
      dh = wrapA(hw - e.h);
    e.h += Math.max(-S.turn * dt, Math.min(S.turn * dt, dh));
    const gx = w.position.x + (ax / a) * S.gap,
      gz = w.position.z + (az / a) * S.gap;
    e.x += (gx - e.x) * Math.min(1, dt * 0.5);
    e.z += (gz - e.z) * Math.min(1, dt * 0.5);
    if (Math.abs(dh) < 0.05 && Math.hypot(gx - e.x, gz - e.z) < 0.5) (e.st = 'hook'), (e.t = 0);
  } else if (e.st === 'hook') {
    if (e.t > S.hook) (e.st = 'tow'), (e.back = e.route.slice(0, -1).reverse()), (e.i = 0), iphSay('M32', 'SIX-FOUR, WE HAVE HER. TOWING HER OUT. OUT', true);
  } else if (e.st === 'tow' && e.back) {
    const [tx, tz] = e.back[e.i] || e.back[e.back.length - 1],
      x0 = e.x,
      z0 = e.z;
    if (recDrive(e, tx, tz, Math.min(S.tow, recVmax(e.x, e.z)), 6, dt)) {
      if (e.i < e.back.length - 1) e.i++;
      else e.st = 'done';
    }
    e.towed += Math.hypot(e.x - x0, e.z - z0);
    /* she trails on the bar, nose to it */
    const ax = e.x - w.position.x,
      az = e.z - w.position.z,
      a = Math.hypot(ax, az) || 1,
      L = S.gap;
    w.position.x = e.x - (ax / a) * L;
    w.position.z = e.z - (az / a) * L;
    w.position.y = BA.GH(w.position.x, w.position.z);
    w.rotation.y = Math.atan2(-ax, -az) + Math.PI / 2;
  }
  recPose();
}
/* on the ground, leaning with it; the tow bar's two tubes from its pintle to her towing ears while hooked */
function recPose() {
  const e = REC.e,
    fx = -Math.sin(e.h),
    fz = -Math.cos(e.h),
    rx = Math.cos(e.h),
    rz = -Math.sin(e.h),
    g = (a, b) => BA.GH(e.x + fx * a + rx * b, e.z + fz * a + rz * b);
  e.g.position.set(e.x, (g(2.5, -1.2) + g(2.5, 1.2) + g(-2.5, -1.2) + g(-2.5, 1.2)) / 4, e.z);
  e.g.rotation.order = 'YXZ';
  e.g.rotation.set(-Math.atan2(g(0, 1.2) - g(0, -1.2), 2.4), e.h + Math.PI / 2, Math.atan2(g(2.5, 0) - g(-2.5, 0), 5));
  e.g.updateMatrixWorld();
  const on = e.st === 'hook' || e.st === 'tow' || e.st === 'done';
  e.bars.forEach((b, i) => {
    b.visible = on;
    if (!on) return;
    const w = e.tow,
      P = M32B3.PINTLE,
      p = new THREE.Vector3(P[0], P[1], P[2]).applyMatrix4(e.g.matrixWorld),
      wh = w.rotation.y - Math.PI / 2,
      s = i ? 1 : -1,
      q = new THREE.Vector3(w.position.x - Math.sin(wh) * 2.95 + Math.cos(wh) * s * 0.75, w.position.y + 0.75, w.position.z - Math.cos(wh) * 2.95 - Math.sin(wh) * s * 0.75),
      d = q.clone().sub(p);
    b.position.copy(p).addScaledVector(d, 0.5);
    b.scale.set(1, d.length(), 1);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  });
}
