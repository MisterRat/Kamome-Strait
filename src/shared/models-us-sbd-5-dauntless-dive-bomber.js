/* ---------- THE DOUGLAS SBD-5 DAUNTLESS: the Marines' dive bomber on Submarine Base Lockwood's coral strip (the user's, 2026-12-13:
   "aircraft on the coral strip"; Majuro's Dalop and Uliga strips flew Marine SBDs of MAG-13 in 1944-45, PLAN_Roncador_SS-301 4.2) ----------
   Built to the published figures (Douglas SBD-5 Standard Aircraft Characteristics, NavAer 1335; Smithsonian NASM's SBD-6; the
   Pacific Aviation Museum's SBD-5): span 41 ft 6 1/4 in (12.66 m), length 33 ft 1 1/4 in (10.09 m), height 13 ft 7 in (4.14 m,
   on its wheels with the tail down), wing area 325 sq ft (30.2 m^2), a Wright R-1820-60 Cyclone in a 1.42 m cowl, a three-blade
   Hamilton Standard propeller 10 ft 10 in (3.30 m); main wheels 30 in, a solid tailwheel.
   The shape: the long round fuselage from the cowl's ring back to the tail cone; the long greenhouse canopy over the pilot and the
   radio-gunner; the low wing, its centre section flat and the outer panels with 6 degrees of dihedral, tapered on both edges to
   rounded tips, 15% thick at the root and 9% at the tip; the split dive flaps along the trailing edge inboard of the ailerons, above and
   below, perforated (the SBD's own: 3 in holes to stop the tail buffeting in a dive); the main gear swinging inward into the wing,
   the tailwheel; two .50s in the cowl's top, the radio-gunner's twin .30s on their ring stowed pointing aft and down; the antenna
   mast and its wire to the fin, the pitot on the left wing.
   Paint: the 1944-45 tri-colour (Navy SR-2c): Non-specular Sea Blue on the upper faces, Intermediate Blue on the sides and the fin,
   Insignia White underneath; the national insignia (the white star and bars with the blue surround) on both sides of the fuselage,
   the upper left wing and the lower right wing; a white number on each side of the fuselage (o.num), as the Marine squadrons painted
   theirs.
   Frame: x forward along the thrust line, y up, z to starboard, origin about the centre of gravity. MODELS 'us-sbd5' gives it parked on
   its three wheels (wheels on y = 0, nose toward +x, the tail down about 14 degrees); o.flight in the flying frame, wheels down;
   o.far the distant form (fewer segments, no small fittings). */
(() => {
  const { part, bx, cyl } = GX,
    D2R = Math.PI / 180,
    SEA = 0x2c3d52 /* Non-specular Sea Blue */,
    INT = 0x56697e /* Intermediate Blue */,
    WHT = 0xd8dcd8 /* Insignia White */,
    INS = 0x1f3561 /* the insignia's blue */,
    GLASS = 0x8fa6b0,
    FRAME = 0x2c3d52,
    DARK = 0x1d2023,
    METAL = 0x6b7073,
    TYRE = 0x1b1b1b,
    HOLE = 0x101214;
  /* a table lookup, smooth between its rows: [[x, a, b, ...], ...] (rows by x, descending or ascending) */
  const tab = (T, x, k) => {
    const asc = T[0][0] < T[T.length - 1][0],
      R = asc ? T : T.slice().reverse();
    if (x <= R[0][0]) return R[0][k];
    for (let i = 1; i < R.length; i++)
      if (x <= R[i][0]) {
        const a = R[i - 1],
          b = R[i],
          t = (x - a[0]) / (b[0] - a[0]),
          u = t * t * (3 - 2 * t);
        return a[k] + (b[k] - a[k]) * (0.5 * t + 0.5 * u);
      }
    return R[R.length - 1][k];
  };
  /* the fuselage's sections, nose to tail: [x, half-width, height above the middle line, depth below it, middle line's height] */
  const FUS = [
    [4.55, 0.7, 0.7, 0.7, 0],
    [4.0, 0.74, 0.74, 0.74, 0],
    [3.3, 0.72, 0.74, 0.76, 0],
    [2.6, 0.66, 0.72, 0.8, 0],
    [1.6, 0.62, 0.7, 0.78, 0],
    [0.0, 0.58, 0.66, 0.72, 0],
    [-1.5, 0.5, 0.6, 0.6, 0.03],
    [-3.0, 0.36, 0.48, 0.42, 0.09],
    [-4.3, 0.22, 0.34, 0.26, 0.15],
    [-5.45, 0.05, 0.12, 0.07, 0.19],
  ];
  const fw = (x) => tab(FUS, x, 1),
    fht = (x) => tab(FUS, x, 2),
    fhb = (x) => tab(FUS, x, 3),
    fyc = (x) => tab(FUS, x, 4);
  /* the fuselage's surface at x, angle a (-90 the keel, 0 the side, 90 the top): [y, z] (a rounded box: a superellipse) */
  const fpt = (x, a) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      e = 0.75,
      cz = Math.sign(c) * Math.pow(Math.abs(c), e),
      sy = Math.sign(s) * Math.pow(Math.abs(s), e);
    return [fyc(x) + (s > 0 ? fht(x) : fhb(x)) * sy, fw(x) * cz];
  };
  /* the wing: the leading and trailing edges and the dihedral at z (metres out from the middle) */
  const SPAN = 12.66 / 2,
    CS = 1.6 /* the flat centre section's half-span */,
    WY = -0.62 /* the wing's chord plane under the thrust line */,
    LE = (z) => (z <= CS ? 1.55 : 1.55 - ((z - CS) / (SPAN - CS)) * 0.8),
    TE = (z) => (z <= CS ? -1.65 : -1.65 + ((z - CS) / (SPAN - CS)) * 1.05),
    WYz = (z) => WY + Math.max(0, z - CS) * Math.tan(6 * D2R),
    TC = (z) => 0.15 - (0.06 * z) / SPAN;
  /* the section's thickness (NACA four-digit form) and a little camber, at chord fraction u */
  const yt = (u, t) => 5 * t * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1036 * u * u * u * u),
    cam = (u) => 0.02 * (u < 0.4 ? (2 * 0.4 * u - u * u) / 0.16 : (1 - 0.8 + 2 * 0.4 * u - u * u) / 0.36);
  /* the wing's surface at span z, chord fraction u (0 the leading edge), upper (s 1) or lower (s -1): [x, y] */
  const wpt = (z, u, s) => {
    const le = LE(z),
      te = TE(z),
      c = le - te,
      /* the rounded tip: over the last 0.5 m the chord closes in toward the line 40% back */
      tip = Math.max(0, (z - (SPAN - 0.5)) / 0.5),
      k = Math.sqrt(Math.max(0, 1 - tip * tip)),
      mid = le - 0.4 * c,
      x0 = mid + (le - mid) * k,
      x1 = mid + (te - mid) * k,
      cc = x0 - x1;
    return [x0 - u * cc, WYz(z) + (cam(u) * c * 0.5 + s * yt(u, TC(z)) * c) * Math.max(k, 0.05)];
  };
  /* a surface from rows of points: GX.grid, with its rows' order chosen so it faces the way asked (sign of n's y or z) */
  const sheet = (rows, hex, flip) => GX.grid(flip ? rows.slice().reverse() : rows, hex);
  /* a flat shape (an insignia, a number) in its own plane: pts [[a, b], ...] -> part facing +z (it is placed by its matrix) */
  const flat = (pts, hex) => {
    const sh = new THREE.Shape();
    pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
    return part(new THREE.ShapeGeometry(sh), hex, 0, 0, 0);
  };
  const star = (r) => {
    const P = [];
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5,
        rr = i % 2 ? r * 0.382 : r;
      P.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    return P;
  };
  /* the national insignia (1943-47): a white star in a blue disc, white bars either side, the whole outlined in blue. r: the disc's
     radius. Parts facing +z, in its plane; T places it */
  const insignia = (r, T) => {
    const b = r / 8,
      disc = (rr, hex, dz) => part(new THREE.CircleGeometry(rr, 24), hex, 0, 0, dz),
      bar = (w, h, hex, dz) => [part(new THREE.PlaneGeometry(w, h), hex, -(r + w / 2) + 0.001, 0, dz), part(new THREE.PlaneGeometry(w, h), hex, r + w / 2 - 0.001, 0, dz)],
      P = [disc(r + b, INS, 0), ...bar(r + b, r / 2 + 2 * b, INS, 0), disc(r, INS, 0.002), ...bar(r, r / 2, WHT, 0.002)];
    const s = flat(star(r), WHT);
    s.m.setPosition(0, 0, 0.004);
    P.push(s);
    return P.map((q) => ({ ...q, m: new GX.M4().multiplyMatrices(T, q.m) }));
  };
  const build = (o) => {
    o = o || {};
    const far = !!o.far,
      P = [],
      NA = far ? 10 : 20 /* points round the fuselage's half */,
      NX = far ? 12 : 30;
    /* THE FUSELAGE: lofted, painted by its bands (white below, Intermediate Blue on the sides, Sea Blue on top) */
    {
      const angs = [];
      for (let i = 0; i <= NA; i++) angs.push(-Math.PI / 2 + (i / NA) * Math.PI);
      const colour = (k) => {
        const a = (angs[k] + angs[k + 1]) / 2;
        return a < -0.55 ? WHT : a < 0.55 ? INT : SEA;
      };
      P.push(
        ...GX.loft({
          L: 4.55 + 5.45,
          X0: -5.45,
          N: NX,
          sect: (t) => {
            const x = -5.45 + t * 10;
            return angs.map((a) => fpt(x, a));
          },
          paint: (ym, k) => colour(k),
          deck: null,
          transom: null,
        }),
      );
    }
    /* the cowl: the lip, the engine's face (its cylinders), the cowl flaps' ring, the carburettor air scoop, the exhaust stacks */
    P.push(part(new THREE.TorusGeometry(0.69, 0.05, 6, far ? 12 : 28), INT, 4.56, 0, 0, 0, Math.PI / 2, 0));
    P.push(part(cyl(0.66, 0.66, 0.06, far ? 12 : 28), DARK, 4.52, 0, 0, 0, 0, Math.PI / 2));
    if (!far) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        P.push(part(cyl(0.11, 0.13, 0.28, 8), 0x3a3d40, 4.5, Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0, 0, Math.PI / 2));
      }
      P.push(part(cyl(0.2, 0.22, 0.12, 14), METAL, 4.56, 0, 0, 0, 0, Math.PI / 2) /* the reduction gear's case */);
      P.push(part(new THREE.TorusGeometry(0.735, 0.025, 4, 28), DARK, 3.32, 0, 0, 0, Math.PI / 2, 0) /* the cowl flaps' edge */);
      P.push(part(bx(0.9, 0.16, 0.3), SEA, 3.95, 0.78, 0) /* the carburettor scoop */, part(bx(0.02, 0.12, 0.24), DARK, 4.41, 0.78, 0));
      for (const s of [1, -1])
        for (let i = 0; i < 3; i++) P.push(part(cyl(0.05, 0.06, 0.32, 6), 0x3d3329, 3.1 - i * 0.18, -0.42 + i * 0.06, s * 0.74, 0, 0, Math.PI / 2 + 0.25) /* the exhaust stacks */);
      /* the two .50s: their barrels out of the troughs in the cowl's top */
      for (const s of [1, -1]) P.push(part(cyl(0.025, 0.03, 0.9, 6), DARK, 4.45, 0.58, s * 0.16, 0, 0, Math.PI / 2));
    }
    /* THE CANOPY: the long greenhouse over the two cockpits, its frames; the windscreen's armour glass */
    {
      const C0 = -1.75,
        C1 = 2.0,
        sc = (x) => {
          const t = (x - C0) / (C1 - C0);
          return Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t < 0.82 ? t * 0.61 : 0.5 + ((t - 0.82) / 0.18) * 0.5)))), 0.6);
        },
        top = (x) => fyc(x) + fht(x),
        cpt = (x, a) => {
          const s = sc(x),
            w = 0.38 * s + 0.04,
            h = 0.5 * s;
          return [top(x) - 0.12 + (h + 0.12) * Math.sin(a), w * Math.cos(a)];
        },
        NC = far ? 6 : 12,
        NL = far ? 8 : 24,
        rows = [];
      for (let i = 0; i <= NL; i++) {
        const x = C0 + ((C1 - C0) * i) / NL,
          r = [];
        for (let j = 0; j <= NC; j++) {
          const [y, z] = cpt(x, (j / NC) * (Math.PI / 2));
          r.push([x, y, z]);
        }
        rows.push(r);
      }
      const T = rows[0].map((_, j) => rows.map((r) => r[j]));
      for (let j = 0; j < NC; j++) {
        const a = T[j],
          b = T[j + 1],
          m = (p) => [p[0], p[1], -p[2]];
        P.push(GX.grid([b, a], GLASS), GX.grid([a.map(m), b.map(m)], GLASS));
      }
      if (!far)
        for (const x of [1.85, 1.45, 0.95, 0.55, 0.05, -0.45, -0.95, -1.4]) {
          const r1 = [],
            r2 = [];
          for (let j = 0; j <= NC; j++) {
            const a = (j / NC) * (Math.PI / 2),
              [y1, z1] = cpt(x, a),
              [y2, z2] = cpt(x + 0.05, a);
            r1.push([x, y1 + 0.006, z1 + 0.006]);
            r2.push([x + 0.05, y2 + 0.006, z2 + 0.006]);
          }
          const m = (p) => [p[0], p[1], -p[2]];
          P.push(GX.grid([r2, r1], FRAME), GX.grid([r1.map(m), r2.map(m)], FRAME));
          /* the long rails along the canopy's sides */
        }
      if (!far) for (const s of [1, -1]) P.push(GX.rod([C0 + 0.2, top(C0 + 0.2) + 0.05, s * 0.3], [C1 - 0.2, top(C1 - 0.2) + 0.05, s * 0.36], 0.018, FRAME));
    }
    /* THE WING: both halves, upper Sea Blue and lower white, from the fuselage out to the rounded tips */
    {
      const NZ = far ? 8 : 22,
        NU = far ? 8 : 18,
        zs = [];
      for (let j = 0; j <= NZ; j++) zs.push(0.45 + (SPAN - 0.45) * Math.pow(j / NZ, 0.9));
      const us = [];
      for (let i = 0; i <= NU; i++) us.push(0.5 - 0.5 * Math.cos((i / NU) * Math.PI));
      for (const side of [1, -1]) {
        const up = zs.map((z) => us.map((u) => {
            const [x, y] = wpt(z, u, 1);
            return [x, y, side * z];
          })),
          lo = zs.map((z) => us.map((u) => {
            const [x, y] = wpt(z, u, -1);
            return [x, y, side * z];
          }));
        P.push(sheet(up, SEA, side < 0), sheet(lo, WHT, side > 0));
      }
      /* the dive flaps (split, above and below the trailing edge, 0.6 to 3.9 m out) and their perforations; the ailerons' gap lines */
      if (!far)
        for (const side of [1, -1])
          for (const s of [1, -1]) {
            for (let z = 0.75; z < 3.85; z += 0.2)
              for (const u of [0.78, 0.85, 0.92]) {
                const [x, y] = wpt(z + (u === 0.85 ? 0.1 : 0), u, s);
                P.push(part(new THREE.CircleGeometry(0.035, 8), HOLE, x, y + s * 0.006, side * (z + (u === 0.85 ? 0.1 : 0)), -s * Math.PI / 2, 0, 0));
              }
            for (const [z0, z1, u] of [[0.6, 3.95, 0.72], [4.0, 6.0, 0.78]]) {
              const row = [];
              for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 8) {
                const [x, y] = wpt(z, u, s);
                row.push([x, y + s * 0.004, side * z]);
              }
              const row2 = row.map((p) => [p[0] - 0.03, p[1], p[2]]);
              P.push(sheet([row, row2], DARK, (side > 0) !== (s > 0)));
            }
          }
      /* the pitot on the left wing's leading edge, the navigation lights at the tips */
      if (!far) {
        const [px, py] = wpt(5.4, 0, 1);
        P.push(GX.rod([px - 0.1, py - 0.03, -5.4], [px + 0.45, py - 0.03, -5.4], 0.015, METAL));
        for (const s of [1, -1]) {
          const [lx, ly] = wpt(SPAN - 0.05, 0.3, 1);
          P.push(part(GX.sph(6), s > 0 ? 0x2e8b3a : 0xb8302a, lx, ly, s * (SPAN - 0.02), 0, 0, 0, 0.06, 0.05, 0.06));
        }
      }
    }
    /* THE TAIL: the tailplane and elevators, the fin and rudder (Intermediate Blue on the fin's sides, the tailplane's upper face Sea
       Blue, its lower white), their hinge lines */
    {
      const HS = 2.15,
        hLE = (z) => -4.05 - (z / HS) * 0.35,
        hTE = (z) => -5.4 + (z / HS) * 0.25,
        hy = 0.2,
        NZ = far ? 5 : 12,
        NU = far ? 6 : 12;
      const hp = (z, u, s) => {
        const tip = Math.max(0, (z - (HS - 0.3)) / 0.3),
          k = Math.sqrt(Math.max(0, 1 - tip * tip)),
          le = hLE(z),
          te = hTE(z),
          mid = le - 0.35 * (le - te),
          x0 = mid + (le - mid) * k,
          x1 = mid + (te - mid) * k,
          c = x0 - x1;
        return [x0 - u * c, hy + s * yt(u, 0.09) * c * Math.max(k, 0.05)];
      };
      const us = [];
      for (let i = 0; i <= NU; i++) us.push(0.5 - 0.5 * Math.cos((i / NU) * Math.PI));
      for (const side of [1, -1]) {
        const zs = [];
        for (let j = 0; j <= NZ; j++) zs.push(0.12 + (HS - 0.12) * (j / NZ));
        const up = zs.map((z) => us.map((u) => [...hp(z, u, 1), side * z])),
          lo = zs.map((z) => us.map((u) => [...hp(z, u, -1), side * z]));
        P.push(sheet(up, SEA, side < 0), sheet(lo, WHT, side > 0));
        if (!far) for (const s of [1, -1]) {
          const row = zs.map((z) => {
            const [x, y] = hp(z, 0.62, s);
            return [x, y + s * 0.004, side * z];
          });
          P.push(sheet([row, row.map((p) => [p[0] - 0.025, p[1], p[2]])], DARK, (side > 0) !== (s > 0)));
        }
      }
      /* the fin: from the fuselage's top (0.15 m up there) to 1.75 m, leading edge swept, rounded top */
      const FH = 1.75,
        y0 = (x) => fyc(x) + fht(x) - 0.05,
        vLE = (h) => -3.85 - (h / FH) * 0.95,
        vTE = (h) => -5.5 + (h / FH) * 0.2,
        NH = far ? 5 : 12;
      const vp = (h, u, s) => {
        const tip = Math.max(0, (h - (FH - 0.35)) / 0.35),
          k = Math.sqrt(Math.max(0, 1 - tip * tip)),
          le = vLE(h),
          te = vTE(h),
          mid = le - 0.4 * (le - te),
          x0 = mid + (le - mid) * k,
          x1 = mid + (te - mid) * k,
          c = x0 - x1,
          x = x0 - u * c;
        return [x, y0(-4.6) + h, s * yt(u, 0.09) * c * Math.max(k, 0.05)];
      };
      for (const s of [1, -1]) {
        const rows = [];
        for (let j = 0; j <= NH; j++) rows.push(us.map((u) => vp((j / NH) * FH, u, s)));
        P.push(sheet(rows, INT, s > 0));
        if (!far) {
          const row = [];
          for (let j = 0; j <= NH; j++) row.push(vp((j / NH) * FH * 0.97, 0.6, s));
          P.push(sheet([row.map((p) => [p[0], p[1], p[2] + s * 0.004]), row.map((p) => [p[0] - 0.025, p[1], p[2] + s * 0.004])], DARK, s < 0));
        }
      }
    }
    /* THE UNDERCARRIAGE: the main legs from the wing out at 1.75 m to the wheels (30 in), their doors; the tailwheel */
    const wheel = (x, y, z, r, w) => [part(cyl(r, r, w, far ? 10 : 18), TYRE, x, y, z, Math.PI / 2, 0, 0), part(cyl(r * 0.55, r * 0.55, w + 0.02, 12), METAL, x, y, z, Math.PI / 2, 0, 0)];
    for (const s of [1, -1]) {
      const top = [0.55, WYz(1.75) - 0.05, s * 1.75],
        ax = [0.72, -1.85, s * 2.02];
      P.push(GX.rod(top, [ax[0], ax[1] + 0.32, ax[2]], 0.07, METAL), GX.rod([top[0] + 0.35, top[1], top[2]], [ax[0], ax[1] + 0.45, ax[2]], 0.03, METAL) /* the drag strut */);
      P.push(part(bx(0.04, 0.4, 0.15), METAL, ax[0], ax[1] + 0.25, ax[2] - s * 0.11) /* the fork */);
      P.push(...wheel(ax[0], ax[1], ax[2], 0.38, 0.18));
      if (!far) P.push(part(bx(0.7, 0.9, 0.02), SEA, top[0] + 0.05, top[1] - 0.5, top[2] + s * 0.1, 0, 0, 0) /* the leg's door */);
    }
    P.push(GX.rod([-4.75, fyc(-4.75) - fhb(-4.75) + 0.05, 0], [-4.92, -0.8, 0], 0.045, METAL), ...wheel(-4.92, -0.8, 0, 0.15, 0.09));
    /* the radio-gunner's twin .30s on their ring, stowed aft and down; the antenna mast and its wire to the fin; the step */
    if (!far) {
      const gy = fyc(-1.25) + fht(-1.25) + 0.12;
      P.push(part(new THREE.TorusGeometry(0.34, 0.025, 4, 18), METAL, -1.25, gy - 0.05, 0, Math.PI / 2, 0, 0));
      for (const s of [1, -1]) P.push(GX.rod([-1.15, gy + 0.05, s * 0.07], [-2.25, gy - 0.12, s * 0.07], 0.022, DARK));
      P.push(part(bx(0.25, 0.14, 0.24), DARK, -1.15, gy + 0.05, 0));
      const mt = [2.15, fyc(2.15) + fht(2.15) + 0.42, 0];
      P.push(GX.rod([2.15, fyc(2.15) + fht(2.15) - 0.02, 0], mt, 0.025, SEA), GX.rod(mt, [-5.0, fyc(-4.6) + fht(-4.6) + 1.55, 0], 0.006, DARK, null, 4));
    }
    /* THE PROPELLER: the Hamilton Standard's three blades (black, yellow tips), one straight up as she was left; the hub */
    {
      const hx = 4.72;
      P.push(part(cyl(0.16, 0.19, 0.3, 12), METAL, hx, 0, 0, 0, 0, Math.PI / 2), part(GX.sph(10), METAL, hx + 0.15, 0, 0, 0, 0, 0, 0.14, 0.14, 0.14));
      for (let i = 0; i < 3; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / 3;
        const T = new GX.M4().compose(new THREE.Vector3(hx, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(a - Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1));
        const blade = [part(bx(0.06, 1.35, 0.24), DARK, 0, 0.82, 0, 0, 0.35, 0), part(bx(0.062, 0.2, 0.22), 0xd8b02a, 0, 1.57, 0, 0, 0.35, 0)] /* the blade's pitch: a turn about its own length */;
        for (const q of blade) P.push({ ...q, m: new GX.M4().multiplyMatrices(T, q.m) });
      }
    }
    /* THE MARKINGS: the insignia on the fuselage's sides (behind the wing), the upper left wing and the lower right wing; the number */
    if (!far) {
      const xi = -2.7,
        zi = fw(xi) + 0.012,
        yi = fyc(xi) + 0.04;
      for (const s of [1, -1]) {
        const T = new GX.M4().compose(new THREE.Vector3(xi, yi, s * zi), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s > 0 ? 0 : Math.PI, 0)), new THREE.Vector3(1, 1, 1));
        P.push(...insignia(0.3, T));
      }
      for (const [s, up] of [[-1, 1], [1, -1]]) {
        /* in the wing's own plane (its dihedral), one point of the star forward, the bars across the span */
        const z = 4.4,
          [x, y] = wpt(z, 0.42, up),
          /* outboard along the skin itself: the dihedral plus the section thinning toward the tip */
          [, ya] = wpt(z - 1, 0.42, up),
          [, yb] = wpt(z + 1, 0.42, up),
          out = new THREE.Vector3(0, yb - ya, s * 2).normalize(),
          ax = out.clone().multiplyScalar(s * up) /* the bars' line, chosen so the face looks up (upper) or down (lower) */,
          ay = new THREE.Vector3(1, 0, 0),
          az = new THREE.Vector3().crossVectors(ax, ay),
          T = new GX.M4().makeBasis(ax, ay, az).setPosition(new THREE.Vector3(x, y, s * z).addScaledVector(az, 0.012));
        P.push(...insignia(0.48, T));
      }
      if (o.num) {
        const HN = 0.36,
          WN = 0.24,
          pitch = 0.3;
        for (const s of [1, -1])
          for (const g of GX.seg7(String(o.num))) {
            const n = String(o.num).length,
              /* read from outside: on the right side the nose is on the right (digits run toward the nose), on the left the other way */
              x = -0.55 + (s > 0 ? -(n - 1) / 2 + g.di : (n - 1) / 2 - g.di) * pitch + (s > 0 ? 1 : -1) * (g.x - 0.5) * WN,
              y = fyc(x) - 0.1 + (g.y - 0.5) * HN;
            P.push(part(new THREE.PlaneGeometry(g.w * WN, g.h * HN), WHT, x, y, s * (fw(x) + 0.012), 0, s > 0 ? 0 : Math.PI, 0));
          }
      }
    }
    return P;
  };
  /* parked: on its three wheels, the tail down; the wheels' bottoms on y = 0 (main wheels 0.38 m, the tailwheel 0.15 m) */
  const parked = (P) => {
    const m = [0.72, -1.85 - 0.38],
      t = [-4.92, -0.8 - 0.15],
      a = Math.atan2(t[1] - m[1], m[0] - t[0]) /* the nose-up attitude that puts both on the ground */,
      R = new GX.M4().makeRotationZ(a),
      p = new THREE.Vector3(m[0], m[1], 0).applyMatrix4(R),
      T = new GX.M4().makeTranslation(0, -p.y, 0).multiply(R);
    return P.map((q) => ({ ...q, m: q.m ? new GX.M4().multiplyMatrices(T, q.m) : T.clone() }));
  };
  MODELS.add('us-sbd5', (o) => (o && o.flight ? build(o) : parked(build(o))), { name: 'Douglas SBD-5 Dauntless (USMC, 1944-45)', L: 10.09, W: 12.66 });
})();
