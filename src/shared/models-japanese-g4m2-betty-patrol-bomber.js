/* ---------- MITSUBISHI G4M2 "BETTY" (Navy Type 1 Attack Bomber, Model 22), the enemy's sea patrol over the convoys ----------
   The user's choice, 2026-12-08 ("Betty"): the patrol aircraft that hunts a surfaced submarine. Real size: span 24.89 m, length
   19.63 m, height 4.90 m level (airpages.ru G4M2 Model 22 table; all-aero.com; Pacific Wrecks gives 19.97 m for the G4M1). The
   cigar fuselage (about 2.2 m across at its widest), the glazed nose, the dorsal 20 mm turret aft of the wing, the tail cone's
   cannon; the wing mid-set, tapered, its root chord about 5 m; two Kasei 21 radials in long nacelles 4.1 m out, four-bladed
   propellers 3.4 m across; the tall fin. Paint (1944-45): dark green above, grey below, the hinomaru on the upper wings and the
   fuselage sides. Nose along +x, the thrust line at y = 0, starboard +z. o.far: the distant form (no small parts). */
(() => {
  const { part, bx, cyl } = GX,
    GRN = 0x34422f,
    GRY = 0xa9aca2,
    GLZ = 0x9fb6c2,
    BLK = 0x1b1c1d,
    RED = 0xb02a22,
    WHT = 0xe8e6de,
    MET = 0x6c6f70;
  /* the fuselage's radius along it (x from the nose back), as the G4M2's drawings show it */
  const FUS = [[9.82, 0.05], [9.4, 0.55], [8.6, 0.85], [7.4, 1.05], [5.5, 1.1], [1, 1.1], [-3, 1.02], [-6, 0.8], [-8.2, 0.52], [-9.4, 0.3], [-9.81, 0.16]];
  const lathe = (T, hex, n) =>
    part(new THREE.LatheGeometry(T.map(([x, r]) => new THREE.Vector2(r, x)).reverse(), n || 18), hex, 0, 0, 0, 0, 0, -Math.PI / 2);
  /* a flat tapered panel (a wing or a tailplane half) in the x-z plane: its outline [[x, z], ...] and thickness, at height y */
  const panel = (pts, th, y, hex) => {
    const sh = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false });
    return part(g, hex, 0, y + th / 2, 0, Math.PI / 2, 0, 0);
  };
  const build = (o) => {
    o = o || {};
    const P = [];
    P.push(lathe(FUS, GRN, o.far ? 10 : 18));
    /* the grey belly: a slightly narrower lathe a hair lower, showing below */
    const belly = lathe(FUS.map(([x, r]) => [x, r * 0.985]), GRY, o.far ? 10 : 18);
    belly.m.premultiply(new THREE.Matrix4().makeTranslation(0, -0.06, 0));
    P.push(belly);
    /* the wing, mid-set: each half from the root (chord 5.0 m) to the tip (1.6 m) at 12.45 m, a little dihedral */
    for (const s of [-1, 1]) {
      const pts = [[2.6, 0.9 * s], [0.75, 12.45 * s], [-0.85, 12.45 * s], [-2.4, 0.9 * s]];
      const w = panel(pts, 0.34, -0.35, GRN),
        u = panel(pts, 0.02, -0.55, GRY);
      const dih = new THREE.Matrix4().makeRotationX(s * -0.07);
      w.m.premultiply(dih);
      u.m.premultiply(dih);
      P.push(w, u);
      /* the hinomaru on the upper wing, near the tip */
      if (!o.far) {
        const d = GX.disc(0, -0.35 + 0.17 + 0.012, 9.5 * s, 0.95, RED, 0, -Math.PI / 2) /* on the wing's top, turned with its dihedral */;
        d.m.premultiply(dih);
        P.push(d);
      }
      /* the engine nacelle: the Kasei's cowling, the long nacelle aft over the wing */
      const nz = 4.1 * s,
        ny = -0.1 + 4.1 * 0.07;
      P.push(part(cyl(0.78, 0.72, 1.5, 16), BLK, 4.0, ny, nz, 0, 0, Math.PI / 2));
      P.push(part(cyl(0.72, 0.3, 5.2, 14), GRN, 0.6, ny, nz, 0, 0, Math.PI / 2));
      P.push(part(cyl(0.3, 0.3, 0.5, 10), MET, 4.95, ny, nz, 0, 0, Math.PI / 2) /* the spinner */);
      if (!o.far) for (let k = 0; k < 2; k++) P.push(part(bx(0.06, 3.4, 0.24), BLK, 5.1, ny, nz, (k * Math.PI) / 2 + 0.3, 0, 0) /* the propeller's four blades: two bars across the hub */);
    }
    /* the tailplane (8 m across) and the fin (to 4.9 m over the belly's lowest) */
    for (const s of [-1, 1]) P.push(panel([[-7.4, 0.3 * s], [-8.6, 4.0 * s], [-9.5, 4.0 * s], [-9.6, 0.3 * s]], 0.16, 0.25, GRN));
    {
      const sh = new THREE.Shape();
      [[-7.0, 0.6], [-8.9, 3.75], [-9.75, 3.75], [-9.75, 0.3]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
      P.push(part(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }), GRN, 0, 0, -0.08));
    }
    if (!o.far) {
      /* the glazing: the nose, the cockpit, the dorsal turret's dome, the waist blisters, the tail cone */
      P.push(part(new THREE.SphereGeometry(0.7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), GLZ, 9.15, 0.05, 0, 0, 0, -Math.PI / 2, 1.1, 1, 1));
      P.push(part(new THREE.CylinderGeometry(0.6, 0.6, 2.6, 12, 1, false, 0, Math.PI), GLZ, 6.8, 0.72, 0, 0, 0, Math.PI / 2) /* the cockpit's glazed roof */);
      P.push(part(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), GLZ, -2.2, 1.0, 0));
      for (const s of [-1, 1]) P.push(part(new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI), GLZ, -4.6, 0.25, 0.93 * s, 0, s > 0 ? 0 : Math.PI, 0, 1.4, 1, 0.6));
      P.push(part(cyl(0.2, 0.3, 0.6, 10), GLZ, -9.55, 0.1, 0, 0, 0, Math.PI / 2));
      P.push(part(cyl(0.035, 0.035, 0.5, 6), BLK, -9.8, 0.1, 0, 0, 0, Math.PI / 2) /* the tail cannon's barrel */);
      /* the hinomaru on the fuselage sides, with its white surround, ahead of the tail */
      for (const s of [-1, 1]) {
        P.push(GX.disc(-6.4, 0.05, 0.79 * s, 0.46, WHT, s > 0 ? 0 : Math.PI) /* clear of the curved side (radius 0.75 there) */);
        P.push(GX.disc(-6.4, 0.05, 0.797 * s, 0.38, RED, s > 0 ? 0 : Math.PI));
      }
    }
    return P;
  };
  MODELS.add('jp-g4m', build, { L: 19.63, W: 24.89, D: 4.9, name: 'Mitsubishi G4M2 "Betty"' });
})();
