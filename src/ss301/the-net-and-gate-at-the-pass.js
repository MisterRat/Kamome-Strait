/* =====================================================================================================================
   THE NET AND GATE AT THE PASS (PLAN_Roncador_SS-301 4; War Instructions 303: anchorages protected by nets and patrols): an anti-
   submarine net across Lockwood's pass on a line of floats, the reef's gap 460 m wide; in its middle an 80 m gate, its section hinged
   at one end and hauled open and shut by the gate vessel lying there (an Aloe-class net layer). The gate opens (a minute and a half)
   for a boat leaving the lagoon, or for one entering that has answered the signal station's challenge (J), when she is within 1.5 km;
   it shuts again when she is 2 km clear. A boat that meets the net, or the shut gate, fouls it: she is brought up all standing, a
   little damage, a mark in the patrol report.
   ===================================================================================================================== */
const SNET = { grp: null, gate: null, open: 0, want: 0, side: null, fouled: 0 };
/* the pass's frame: its middle, the net's line across it (unit A), the way out to sea (unit S) */
function snetFrame() {
  const At = FS.ATOLL,
    [cx, cz] = At.on(At.TP),
    sx = Math.cos(At.TP),
    sz = Math.sin(At.TP);
  return { c: [cx, cz], S: [sx, sz], A: [-sz, sx], PW: At.PW };
}
function snetBuild() {
  const F = snetFrame(),
    sea = OCEAN.Y,
    grp = new THREE.Group(),
    floatG = new THREE.CylinderGeometry(0.45, 0.45, 0.7, 10),
    floatM = new THREE.MeshLambertMaterial({ color: 0x9a8a5a }),
    wireM = new THREE.LineBasicMaterial({ color: 0x2a2a2a });
  const yaw = Math.atan2(-F.A[1], F.A[0]);
  /* the two fixed sections, each from the reef to the gate */
  const section = (u0, u1, parent, local) => {
    const g = new THREE.Group();
    for (let u = u0; u <= u1 + 0.1; u += 9) {
      const f = new THREE.Mesh(floatG, floatM);
      f.rotation.z = Math.PI / 2;
      f.position.set(u, 0.15, 0);
      g.add(f);
    }
    const pts = [new THREE.Vector3(u0, 0.35, 0), new THREE.Vector3(u1, 0.35, 0)];
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM));
    parent.add(g);
    return g;
  };
  grp.position.set(F.c[0], sea, F.c[1]);
  grp.rotation.y = yaw;
  section(-F.PW - 20, -40, grp);
  section(40, F.PW + 20, grp);
  /* the gate: 80 m, hinged at its east end (u = 40), swinging seaward */
  const hinge = new THREE.Group();
  hinge.position.set(40, 0, 0);
  grp.add(hinge);
  section(-80, 0, hinge);
  /* the gate vessel at the hinge, lying along the net seaward of it */
  const gv = new THREE.Mesh(new GX.Acc().add(MODELS.get('us-an-aloe')).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  gv.position.set(66, 0, -14);
  gv.rotation.y = Math.PI;
  grp.add(gv);
  scene.add(grp);
  SNET.grp = grp;
  SNET.gate = hinge;
}
function snetStep(h) {
  if (!started || typeof FS === 'undefined' || !FS.ATOLL) return;
  if (!SNET.grp) snetBuild();
  const F = snetFrame(),
    dx = pos.x - F.c[0],
    dz = pos.z - F.c[1],
    u = dx * F.A[0] + dz * F.A[1],
    s = dx * F.S[0] + dz * F.S[1] /* seaward + */,
    r = Math.hypot(dx, dz),
    inside = s < 0;
  /* open for her: leaving, or entering with the challenge answered */
  SNET.want = r < 1500 && (inside || SUBB.chalOK) ? 1 : r > 2000 ? 0 : SNET.want;
  SNET.open += Math.max(-h / 90, Math.min(h / 90, SNET.want - SNET.open));
  SNET.gate.rotation.y = -SNET.open * 1.45 /* about 83 degrees, swung seaward */;
  /* the net against her: her bow crossing the line inside the reef's gap, the gate not open there */
  const f = subFwd(new THREE.Vector3()),
    bx = pos.x + f.x * 47,
    bz = pos.z + f.z * 47,
    bu = (bx - F.c[0]) * F.A[0] + (bz - F.c[1]) * F.A[1],
    bs = (bx - F.c[0]) * F.S[0] + (bz - F.c[1]) * F.S[1];
  if (SNET.side !== null && Math.sign(bs) !== Math.sign(SNET.side) && Math.abs(bu) < F.PW + 20 && Math.abs(bs) < 60 /* not a jump across (a mission placing her) */) {
    const inGate = bu > -40 && bu < 40 && SNET.open > 0.85;
    if (!inGate) {
      /* fouled: brought up, backed off a few metres */
      pos.x -= f.x * 4;
      pos.z -= f.z * 4;
      SUBP.u = 0;
      SUBP.dmg = Math.min(1, SUBP.dmg + 0.02);
      if ((SNET.fouled = (SNET.fouled || 0) + 1) && typeof subLog === 'function') subLog('Fouled the net at the pass.');
      subSay(bu > -40 && bu < 40 ? 'THE GATE IS SHUT! WE HAVE FOULED THE NET. BACK HER OFF' : 'WE HAVE RUN INTO THE NET: COME TO THE GATE, IN THE MIDDLE OF THE PASS', 'OOD');
      return;
    }
  }
  SNET.side = bs;
  if (r < 2000 && SNET.want && SNET.open > 0.98 && !SNET.said) (SNET.said = true), subSay('THE GATE IS OPEN: STEER FOR THE MIDDLE OF THE PASS', 'SIGNALMAN');
  if (r > 2200) SNET.said = false;
}
