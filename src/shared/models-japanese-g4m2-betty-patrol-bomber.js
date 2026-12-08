/* ---------- MITSUBISHI G4M2 "BETTY" (Navy Type 1 Attack Bomber, Model 22), the enemy's sea patrol over the convoys ----------
   The user's choice, 2026-12-08 ("Betty"); rebuilt the same day from the user's References/Mitsubishi G4M: the G4M1 Model 11
   three-view with its 10 m scale, the G4M1 / G4M2e / G4M3 three-views, the G4M2a profile of the 762nd Air Group, and the G4M2e
   Model 24 Tei annotated profile. Real size: span 24.89 m, length 19.63 m, height 4.90 m level (airpages.ru G4M2 Model 22 table).
   Measured off the scaled three-view: the fuselage a deep oval, about 2.7 m deep and 2.0 m wide at the wing, the nose a framed
   glazed dome, the long stepped cockpit greenhouse (lofted onto the fuselage, as the P-51's canopy), the dorsal 20 mm turret's dome over the wing's trailing edge, flat waist windows,
   the glazed tail cone with its 20 mm; the wing's root chord about 5.6 m tapering to about 2 m at the rounded tips; the Kasei
   nacelles long and slung under the wing 3.2 m out, reaching 2.5 m ahead of it, four-bladed propellers 3.4 m across; the tailplane
   about 9 m across; the fin (2.9 m above the thrust line), its leading edge straight and swept, its top rounded. Paint: dark green above, grey below, the
   hinomaru (white surround) on the fuselage behind the wing, the upper wings near the tips. Nose +x, the thrust line at y = 0,
   starboard +z. o.far: the distant form (no small parts). */
(() => {
  const { part, bx, cyl } = GX,
    GRN = 0x34422f,
    GRY = 0xa3a69c,
    GLZ = 0x5d7a8c /* the glazing, seen from outside: dark, sky-tinted */,
    FRM = 0x2c3428,
    BLK = 0x1b1c1d,
    COWL = 0x24282a,
    CYL = 0x4a4c4c /* the cylinders' finned heads */,
    SOOT = 0x262622,
    OIL = 0x1f201c,
    RED = 0xb02a22,
    WHT = 0xe8e6de,
    MET = 0x6c6f70,
    WR = 0.74 /* the fuselage's width over its depth */;
  /* the fuselage's half-depth along it (x, from the nose back), from the three-view */
  const FUS = [[9.82, 0.12], [9.6, 0.62], [9.1, 0.95], [8.3, 1.15], [7.2, 1.28], [5.2, 1.35], [1.0, 1.36], [-2.5, 1.26], [-5.0, 1.06], [-7.0, 0.82], [-8.6, 0.56], [-9.5, 0.36], [-9.81, 0.2]];
  const R = (x) => {
    for (let i = 1; i < FUS.length; i++) if (x >= FUS[i][0]) return FUS[i][1] + ((FUS[i - 1][1] - FUS[i][1]) * (x - FUS[i][0])) / (FUS[i - 1][0] - FUS[i][0]);
    return 0.2;
  };
  /* a round lathe: [r, x] from the back forward, its axis along y (part turns it onto x) */
  const lathe = (T, n) => new THREE.LatheGeometry(T.map(([r, x]) => new THREE.Vector2(r, x)), n);
  /* the nacelle's profile, [r, x] from the cowl gills back; a streak lying on it, a hair proud, from x0 back to x1 at angle a round
     it (from the top, a = 0, towards starboard), w radians wide */
  const NAC = [[0.75, 4.16], [0.79, 4.0], [0.78, 3.5], [0.75, 2.6], [0.68, 1.4], [0.58, 0.2], [0.45, -0.9], [0.28, -2.0], [0.1, -2.8], [0.02, -3.0]];
  const nacR = (x) => {
    for (let i = 1; i < NAC.length; i++) if (x >= NAC[i][1]) return NAC[i][0] + ((NAC[i - 1][0] - NAC[i][0]) * (x - NAC[i][1])) / (NAC[i - 1][1] - NAC[i][1]);
    return 0.02;
  };
  const streak = (x0, x1, a, w) => {
    const T = [];
    for (let i = 0; i <= 8; i++) {
      const x = x1 + ((x0 - x1) * i) / 8;
      T.push(new THREE.Vector2(nacR(x) * 1.008 + 0.004, x));
    }
    return new THREE.LatheGeometry(T, 3, a - Math.PI / 2 - w / 2, w);
  };
  /* a propeller blade: 0.25 m from the hub out to 1.7 m, widest a third of the way out, its tip rounded; turned to its pitch */
  const BLADE = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.09, 0.25);
    sh.lineTo(-0.14, 0.7);
    sh.quadraticCurveTo(-0.13, 1.6, 0, 1.7);
    sh.quadraticCurveTo(0.1, 1.6, 0.1, 0.7);
    sh.lineTo(0.08, 0.25);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -0.0175);
    g.rotateY(Math.PI / 2 - 0.45) /* its chord turned from the thrust line into the disc, at about 25 degrees of pitch */;
    return g;
  })();
  /* an oval lathe along x: its half-depth profile, its width WR times it */
  const body = (T, hex, n, dy, k) => {
    const p = part(new THREE.LatheGeometry(T.map(([x, r]) => new THREE.Vector2(r * (k || 1), x)).reverse(), n || 20), hex, 0, dy || 0, 0, 0, 0, -Math.PI / 2, 1, 1, WR);
    return p;
  };
  /* a decal on the fuselage's side, bent onto its oval (a flat disc would stand off its curve) */
  const sideDisc = (xc, yc, r, hex, s, lift) => {
    const g = new THREE.RingGeometry(0.001, r, 32, 8) /* rings, so it can follow the curve between its centre and its rim */,
      a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = xc + a.getX(i),
        y = yc + a.getY(i),
        h = R(x);
      a.setXYZ(i, x, y, s * (WR * h * Math.sqrt(Math.max(0, 1 - (y / h) ** 2)) + lift));
    }
    if (s < 0 && g.index) g.setIndex([...g.index.array].reverse()) /* the port side's faces turned outward */;
    /* the oval's own normals (outward), not ones worked from the bent triangles */
    const nn = g.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i),
        z = a.getZ(i),
        h = R(a.getX(i)),
        v = new THREE.Vector3(0, y / (h * h), z / (WR * WR * h * h)).normalize();
      nn.setXYZ(i, v.x, v.y, v.z);
    }
    return part(g, hex, 0, 0, 0);
  };
  /* THE CANOPY, lofted onto the fuselage as the P-51's is (one teardrop sitting on the cockpit's sill): at each station its base
     stands on the oval's own surface 55% of the way up, and its top follows CANT (x, rise above the fuselage's top), measured off
     the G4M2a profile (the greenhouse from 3.0 to 5.8 m behind the nose, about 0.37 m proud at its highest); the cross-section a
     squared ellipse. off: pushed out (the frames lie on the glass). */
  const CANT = [[7.25, 0], [6.95, 0.18], [6.6, 0.33], [6.1, 0.38], [5.2, 0.37], [4.6, 0.3], [4.15, 0.16], [3.8, 0]];
  const canTop = (x) => {
    for (let i = 1; i < CANT.length; i++)
      if (x >= CANT[i][0]) {
        const [a, va] = CANT[i],
          [b, vb] = CANT[i - 1],
          t = (x - a) / (b - a);
        return va + (vb - va) * (t * t * (3 - 2 * t));
      }
    return 0;
  };
  const SILL = 0.55;
  const canLoft = (x0, x1, nx, off) => {
    const NM = 16,
      pos = [],
      idx = [];
    for (let i = 0; i <= nx; i++) {
      const x = x1 - ((x1 - x0) * i) / nx,
        h = R(x),
        sill = 1 - (1 - SILL) * Math.min(1, canTop(x) / 0.3) /* the glass's lower edge sweeps up to a point at both ends: a teardrop */,
        ys = h * sill,
        hw = WR * h * Math.sqrt(Math.max(0, 1 - sill * sill)),
        top = h + canTop(x);
      for (let j = 0; j <= NM; j++) {
        const a = (j / NM) * Math.PI,
          c = Math.cos(a),
          sn = Math.sin(a),
          k = 0.6 /* squareness: under 1 squares the section's shoulders */,
          z = Math.sign(c) * Math.abs(c) ** k * (hw + off),
          y = ys + sn ** k * (top - ys + off);
        pos.push(x, y, z);
      }
    }
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < NM; j++) {
        const a = i * (NM + 1) + j,
          b = a + NM + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1) /* wound so the faces point outward */;
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  /* a flat panel (a wing or tailplane half) in the x-z plane from its outline, th thick, at height y */
  const panel = (pts, th, y, hex) => {
    const sh = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z)));
    return part(new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 6 }), hex, 0, y + th / 2, 0, Math.PI / 2, 0, 0);
  };
  /* a rounded tip: points round a quarter-ellipse from (x0, z0) at the leading edge to (x1, z1) at the trailing edge */
  const tip = (x0, x1, z, rz, s) => {
    const P = [];
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI;
      P.push([(x0 + x1) / 2 + ((x0 - x1) / 2) * Math.cos(a), (z + rz * Math.sin(a)) * s]);
    }
    return P;
  };
  const build = (o) => {
    o = o || {};
    const P = [],
      n = o.far ? 10 : 28;
    P.push(body(FUS, GRN, n));
    P.push(body(FUS, GRY, n, -0.08, 0.98) /* the grey belly showing below the green */);
    /* the wing: mid-set, the root chord 5.6 m, tapering to 2 m at the rounded tips (12.45 m out), a little dihedral */
    const WY = -0.35;
    for (const s of [-1, 1]) {
      const pts = [[2.8, 0.9 * s], [1.0, 11.9 * s], ...tip(1.0, -1.0, 11.9, 0.55, s).slice(1, -1), [-1.0, 11.9 * s], [-2.8, 0.9 * s]],
        dih = new THREE.Matrix4().makeRotationX(s * -0.06);
      const w = panel(pts, 0.5, WY, GRN),
        u = panel(pts, 0.02, WY - 0.27, GRY);
      w.m.premultiply(dih);
      u.m.premultiply(dih);
      P.push(w, u);
      if (!o.far) {
        const d = GX.disc(-0.1, WY + 0.25 + 0.012, 9.4 * s, 0.85, RED, 0, -Math.PI / 2);
        d.m.premultiply(dih);
        P.push(d);
      }
      /* the nacelle, slung under the wing 3.2 m out: the cowling well ahead of it, the long fairing back past its trailing edge */
      const nz = 3.2 * s,
        ny = WY - 0.32 + 3.2 * 0.06;
      /* the Kasei 21 (1.34 m across) in a cowling 1.5 m across: a rounded intake lip, the cowl gills at its back; the nacelle behind it
         one smooth round fairing, fattest just aft of the gills, tapering back past the wing's trailing edge over the wheel well */
      P.push(part(lathe([[0.02, 5.31], [0.6, 5.31], [0.66, 5.34], [0.72, 5.3], [0.755, 5.2], [0.765, 5.0], [0.76, 4.5], [0.75, 4.15]].reverse(), 28), COWL, 0, ny, nz, 0, 0, -Math.PI / 2) /* the cowling */);
      P.push(part(lathe(NAC.slice().reverse(), 24), GRN, 0, ny, nz, 0, 0, -Math.PI / 2) /* the nacelle */);
      P.push(part(lathe([[0.0, 5.95], [0.1, 5.9], [0.2, 5.78], [0.29, 5.6], [0.34, 5.42], [0.35, 5.3]].reverse(), 18), MET, 0, ny, nz, 0, 0, -Math.PI / 2) /* the spinner */);
      if (!o.far) {
        /* in the intake: the engine's front row of cylinders round the reduction gear */
        P.push(part(cyl(0.62, 0.62, 0.04, 20), BLK, 5.2, ny, nz, 0, 0, Math.PI / 2));
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + 0.2;
          P.push(part(bx(0.1, 0.22, 0.17), CYL, 5.25, ny + Math.cos(a) * 0.48, nz + Math.sin(a) * 0.48, a, 0, 0));
        }
        /* the exhaust stubs just aft of the gills, on both sides and below */
        for (const a of [1.3, 1.75, 2.2, 2.65, -1.3, -1.75, -2.2, -2.65]) P.push(part(cyl(0.045, 0.055, 0.32, 6), BLK, 3.98, ny + Math.cos(a) * 0.79, nz + Math.sin(a) * 0.79, 0, 0, Math.PI / 2));
        /* the exhaust's soot, a dark streak running back from each stub along the nacelle; the oil streaked back along its belly */
        for (const a of [1.3, 1.75, 2.2, 2.65, -1.3, -1.75, -2.2, -2.65]) P.push(part(streak(3.85, 1.9 + 0.3 * Math.abs(Math.sin(a * 3)), a, 0.2), SOOT, 0, ny, nz, 0, 0, -Math.PI / 2));
        P.push(part(streak(4.1, 0.6, Math.PI, 0.32), OIL, 0, ny, nz, 0, 0, -Math.PI / 2));
        /* the carburettor intake on top of the cowling */
        P.push(part(bx(0.55, 0.12, 0.2), COWL, 4.75, ny + 0.8, nz));
        /* four blades, each tapered and twisted to its pitch, 3.4 m across */
        for (let k = 0; k < 4; k++) P.push(part(BLADE, BLK, 5.42, ny, nz, (k * Math.PI) / 2 + 0.3, 0, 0));
      }
    }
    /* the tailplane, 9 m across, rounded tips, on the fuselage's centre line */
    for (const s of [-1, 1]) P.push(panel([[-6.6, 0.6 * s], [-7.7, 4.0 * s], ...tip(-7.7, -9.0, 4.0, 0.5, s).slice(1, -1), [-9.0, 4.0 * s], [-9.2, 0.5 * s]], 0.16, 0.15, GRN));
    /* the fin: its leading edge straight and swept from the fuselage's back, its top rounded, 2.9 m above the thrust line (the
       scaled three-view) */
    {
      const sh = new THREE.Shape(),
        pts = [[-5.2, 0.95], [-8.0, 2.75]];
      for (let i = 1; i <= 6; i++) {
        const a = (i / 6) * Math.PI;
        pts.push([-8.75 + 0.75 * Math.cos(a), 2.75 + 0.15 * Math.sin(a)]);
      }
      pts.push([-9.75, 2.6], [-9.75, 0.25], [-6.0, 0.5]);
      pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
      P.push(part(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), GRN, 0, 0, -0.1));
    }
    if (!o.far) {
      /* the glazing: the nose's framed dome, the long cockpit greenhouse, the dorsal turret, the waist windows, the tail cone */
      /* the glazed nose: the fuselage's own oval from 8.35 m forward, in glass a hair proud of it, with its frames on it */
      P.push(body(FUS.filter(([x]) => x >= 8.3), GLZ, 28, 0, 1.012));
      for (const xf of [9.55, 9.25, 8.9, 8.55]) P.push(body([[xf + 0.035, R(xf + 0.035)], [xf - 0.035, R(xf - 0.035)]], FRM, 28, 0, 1.025));
      P.push(part(canLoft(3.8, 7.25, 30, 0), GLZ, 0, 0, 0) /* the cockpit greenhouse, lofted onto the fuselage */);
      /* its frames: hoops across it (the windscreen's, the sliding hatch's) lying on the glass */
      for (const xf of [6.85, 6.45, 6.0, 5.55, 5.1, 4.65, 4.25]) P.push(part(canLoft(xf - 0.03, xf + 0.03, 1, 0.012), FRM, 0, 0, 0));
      P.push(part(new THREE.SphereGeometry(0.58, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), GLZ, -2.0, 1.2, 0) /* the dorsal turret's dome */);
      P.push(part(cyl(0.04, 0.04, 1.3, 6), BLK, -1.3, 1.55, 0, 0, 0, Math.PI / 2 + 0.15) /* its 20 mm */);
      for (const s of [-1, 1]) P.push(part(bx(0.8, 0.55, 0.05), GLZ, -1.9, 0.4, s * (WR * R(-1.9) * Math.sqrt(1 - (0.4 / R(-1.9)) ** 2) + 0.02)) /* the waist window, between the wing and the hinomaru (the G4M2e profile) */);
      P.push(part(new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), GLZ, -9.55, 0.05, 0, 0, 0, Math.PI / 2, 1, 1, 1) /* the tail cone */);
      P.push(part(cyl(0.035, 0.035, 0.3, 6), BLK, -9.8, 0.05, 0, 0, 0, Math.PI / 2) /* the tail 20 mm, just out of its cone */);
      /* the hinomaru on the fuselage sides behind the wing, bent onto the oval */
      for (const s of [-1, 1]) P.push(sideDisc(-3.6, 0.05, 1.0, WHT, s, 0.035), sideDisc(-3.6, 0.05, 0.86, RED, s, 0.05)) /* lifted clear of the lathe's flat facets */;
    }
    return P;
  };
  MODELS.add('jp-g4m', build, { L: 19.63, W: 24.89, D: 4.9, name: 'Mitsubishi G4M2 "Betty"' });
})();
