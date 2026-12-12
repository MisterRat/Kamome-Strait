/* ---------- USS RONCADOR (SS-301), a Balao-class fleet submarine, as commissioned (27 March 1945) ----------
   Built by Cramp, Philadelphia. From her own Booklet of General Plans, 1945 (References/Balao Class/ss301bogp1945v2.pdf: plate 1, her
   builder's photograph on the Delaware; plate 3, the outboard profile at 1/8" = 1 ft; the main deck plan and the typical sections) and
   NavSource: 311 ft 8 in (95.0 m) overall, 27 ft 3 in (8.31 m) beam, 15 ft 3 in (4.65 m) draught; one 5"/25 deck gun, one 40 mm,
   two .50 cal (the user's choice, 2026-11-21: the American submarine is Roncador, mid-1944 to mid-1945).
   Measured off the profile (feet from her stern, heights from the waterline): the casing deck 7.5 ft up amidships, rising to 12 ft
   at the bow; the bridge fairing from 167 to 210 ft, its gun decks 13.75 ft up, the bridge 18.3 ft; the lookout platform on the
   periscope shears 31.7 ft; No. 2 periscope at 189.8 ft and No. 1 at 192.5 ft, raised to 52 ft; the SJ radar mast at 187.5 ft, 41.7
   ft to its head, the SJ's dish at 32 ft; the 5"/25 aft of the fairing at 150 ft (trained aft as drawn), the 40 mm on the forward gun
   deck at 205 ft, a 20 mm on the after one at 173 ft. The stem meets the waterline at 305 ft (the bow overhangs it); the stern
   tapers to a round tail at the waterline with the screws, the stern planes and the rudder under it.
   The hull: the sections' shape, an egg of the outer hull round the pressure hull, widest a little below the waterline, with the
   narrow free-flooding casing on top (about 58% of the beam, from the deck plan), its sides drawn in a little toward the deck's
   rounded edge.
   THE DETAIL (SS-301 0.36, the user's: "the exterior really needs some detailing ... to the quality of the P-51 and PCE"), all from
   plate 3, the deck plan, the builder's photograph and the Type 1A fairwater photograph (References/Balao Class/conning tower type 1a):
   - the limber holes as the profile draws them: the long row of oval free-flooding holes under the deck edge from the stern to the
     bow, the lower rows of square holes under the fairwater and the block of them by the anchor; the engines' exhaust ports aft;
   - the deck: the wood grating (painted black, its slats and gaps) from the stern to "end of wood grating" at 238 ft, the steel
     deck forward of it; the hatches (torpedo loading and escape, fore and aft), the capstans, the cleats and roller chocks, the
     marker buoys, the bow buoyancy tank vent, the torpedo derricks stowed flat, the stern chock and the stern anchor light;
   - the lifelines on their stanchions along both sides, the radio antennas from the shears to the jackstaff and to the stern;
   - the bow: the bow diving planes rigged out (and their housings), the anchor in its port (starboard), the six bow tubes'
     shutters below the waterline and the draught marks; the four stern tubes' shutters and the stern's marks;
   - the fairwater as a faired shell: the rounded front, the finely tapered trailing edge, its sides drawn in toward the top, the
     flooding holes along its foot; the bridge's bulwark round its forward half, the target bearing transmitter, the conning tower
     hatch; the periscope shears in their streamlined support, the periscope sleeves up to the lookout platform; the SJ's dish and
     its mast with the SD antenna at the head, the radio direction finder's loop, the masthead light and the signal searchlight;
   - the ensign on its staff at the after end of the fairwater, as the PCE-842 flies hers, and her number, 301, on the fairwater's
     sides (the digits are the PCE's, GX.seg7).
   PAINT: Measure 32/3SS-B, the "light grey job" (BuShips-2 supplement 2, mid-1944; NavSource's camouflage page, shipcamouflage.com,
   the measure's painting instructions), which fits her builder's photograph (Delaware River, 1945: light grey sides): the vertical
   faces Haze Gray (5-H) from the bow to just abaft the conning tower, blending into Ocean Gray (5-O) and that into Dull Black
   aft; the conning tower's rounded forward end and the periscope shears Ocean Gray; the deck gloss black and the other flat faces
   Dull Black; black below the waterline.
   Bow toward +x, the waterline at y = 0. o.far: the distant form (fewer stations, no small fittings). */
(() => {
  const { part, bx, cyl } = GX,
    FT = 0.3048,
    LOA = 311.67,
    F = (ft) => (ft - LOA / 2) * FT /* feet from her stern to x */,
    SIDE = 0x7f878c /* Haze Gray 5-H: where the grading below does not reach */,
    HAZE = 0x7f878c,
    OCEAN = 0x596166 /* Ocean Gray 5-O */,
    DULL = 0x232527 /* Dull Black #82 */,
    DECK = 0x1e2022 /* the deck's gloss black */,
    GRATE = 0x2a2826 /* the wood grating, painted black: a little warmer than the steel */,
    GAP = 0x0b0b0c /* the gaps between its slats, the dark of the casing under them */,
    BOOT = 0x26292b,
    GUN = 0x4a5054,
    DARK = 0x1c1e20,
    HOLE = 0x0e0f10 /* a free-flooding opening: the dark inside the casing */,
    WHITE = 0xe8e8e2,
    BRASS = 0x8a7448,
    GLASS = 0xc9d6c8;
  /* a table lookup with straight-line interpolation: [[t, v], ...] */
  const tab = (T) => (t) => {
    if (t <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++)
      if (t <= T[i][0]) {
        const [a, va] = T[i - 1],
          [b, vb] = T[i];
        return va + ((vb - va) * (t - a)) / (b - a);
      }
    return T[T.length - 1][1];
  };
  /* t: 0 the stern, 1 the bow; from the plans' sections (half-breadth as a fraction of the beam), the keel and the deck from the profile */
  const B = 8.31 / 2,
    W = tab([[0, 0.04], [0.03, 0.2], [0.067, 0.35], [0.088, 0.5], [0.15, 0.65], [0.24, 0.8], [0.3, 0.93], [0.39, 1], [0.6, 1], [0.68, 0.9], [0.75, 0.8], [0.81, 0.62], [0.87, 0.5], [0.92, 0.32], [0.97, 0.12], [1, 0.01]]),
    KD = tab([[0, -0.1], [0.03, -1.2], [0.06, -2.2], [0.1, -2.7], [0.2, -3.96], [0.3, -4.5], [0.35, -4.65], [0.75, -4.65], [0.85, -4.3], [0.92, -3.5], [0.96, -2.2], [0.978, 0], [1, 2.6]]),
    DH = tab([[0, 0.9], [0.04, 1.2], [0.08, 1.55], [0.15, 1.85], [0.3, 2.15], [0.5, 2.29], [0.7, 2.5], [0.8, 2.75], [0.9, 3.1], [0.97, 3.45], [1, 3.66]]);
  /* the outer hull's half-section, keel to the top of the side (u: height fraction, v: breadth fraction), as the sections draw it */
  const SH = [[0, 0], [0.03, 0.29], [0.11, 0.55], [0.25, 0.79], [0.42, 0.95], [0.58, 1], [0.74, 0.96], [0.87, 0.84], [0.95, 0.7], [1, 0.58]];
  /* the casing's top: its upright side drawn in a little, then the deck's rounded edge (the deck's half-breadth is EDGE of the casing's) */
  const EDGE = 0.88;
  const sect = (t) => {
    const w = W(t) * B,
      kd = KD(t),
      dh = DH(t),
      yT = Math.min(0.9, dh - 0.45),
      vee = Math.max(0, Math.min(1, (t - 0.85) / 0.15)) /* the bow's sections run to a V */,
      cw = Math.min(2.4, 0.95 * w),
      P = SH.map(([u, v]) => [kd + u * (Math.max(yT, kd + 0.2) - kd), w * (v * (1 - vee) + u * 0.58 * vee)]),
      y0 = P[P.length - 1][0] + 0.15;
    P.push([y0, cw], [(y0 + dh - 0.16) / 2, cw * 0.995], [dh - 0.16, cw * 0.975], [dh - 0.06, cw * 0.94], [dh, cw * EDGE]);
    return P;
  };
  /* the hull's half-breadth at height y, station t (for fittings on her side) */
  const sideZ = (t, y) => {
    const P = sect(t);
    for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (y - P[i - 1][0])) / (P[i][0] - P[i - 1][0] || 1);
    return P[P.length - 1][1];
  };
  const tOf = (ft) => ft / LOA,
    tX = (x) => (x / FT + LOA / 2) / LOA,
    dY = (ft) => DH(tOf(ft)) /* the deck's height at ft */,
    deckHW = (ft) => Math.min(2.4, 0.95 * W(tOf(ft)) * B) * EDGE /* the deck's half-breadth at ft */;
  /* a flat opening or mark lying on a surface: its outline in (x, y) (a rounded slot: length L, height H, end radius r; r 0 a
     rectangle), each corner pushed out to the surface's half-breadth zf(x, y) on side s (1 starboard, -1 port), a fan from its middle.
     The surface's own slope is followed point by point, so it lies flat on a curved hull. */
  const decal = (x0, y0, L, H, r, s, zf, hex, off) => {
    const pts = [],
      hl = L / 2,
      hh = H / 2,
      rr = Math.min(r, hl, hh);
    if (rr > 0) {
      const n = 5;
      for (const [cx, cy, a0] of [[hl - rr, hh - rr, 0], [-hl + rr, hh - rr, Math.PI / 2], [-hl + rr, -hh + rr, Math.PI], [hl - rr, -hh + rr, (3 * Math.PI) / 2]])
        for (let i = 0; i <= n; i++) {
          const a = a0 + (i / n) * (Math.PI / 2);
          pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
    } else pts.push([hl, hh], [-hl, hh], [-hl, -hh], [hl, -hh]);
    const o = off == null ? 0.012 : off,
      P3 = (px, py) => {
        const x = x0 + px,
          y = y0 + py;
        return [x, y, s * (zf(x, y) + o)];
      },
      c = P3(0, 0),
      pos = [];
    for (let i = 0; i < pts.length; i++) {
      const a = P3(...pts[i]),
        b = P3(...pts[(i + 1) % pts.length]);
      if (s > 0) pos.push(...c, ...a, ...b);
      else pos.push(...c, ...b, ...a);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return part(g, hex, 0, 0, 0);
  };
  const hullZ = (x, y) => sideZ(tX(x), y);
  /* THE FAIRWATER'S PLAN: the half-breadth at k (0 its after end, 1 its fore end) of a shell hw wide: a round front over its fore
     fifth, the full breadth through the middle, the finely tapered trailing edge over its after two-fifths (the Type 1A photograph) */
  const fairHW = (k, hw, nose, tail) => {
    nose = nose || 0.2;
    tail = tail || 0.4;
    if (k > 1 - nose) return hw * Math.sqrt(Math.max(0, 1 - ((k - (1 - nose)) / nose) ** 2));
    if (k < tail) return hw * (0.1 + 0.9 * Math.sin(((k / tail) * Math.PI) / 2));
    return hw;
  };
  /* a faired shell from a to b ft, hw half-breadth at its foot, drawn in to `tin` of it at the top; from y0 (a number or a function of
     ft) to y1; n points down each side. Its sides (one smooth grid, so it shades round) and its top. Returns parts and zAt(ft, y). */
  const shell = (a, b, hw, y0, y1, tin, n, hex, o) => {
    o = o || {};
    const Y0 = typeof y0 === 'function' ? y0 : () => y0,
      ring = (y, f) => {
        const R = [];
        for (let i = 0; i <= n; i++) {
          const k = i / n,
            ft = a + (b - a) * k;
          R.push([F(ft), typeof y === 'function' ? y(ft) : y, fairHW(k, hw, o.nose, o.tail) * f]);
        }
        for (let i = n; i >= 0; i--) {
          const k = i / n,
            ft = a + (b - a) * k;
          R.push([F(ft), typeof y === 'function' ? y(ft) : y, -fairHW(k, hw, o.nose, o.tail) * f]);
        }
        R.push(R[0].slice());
        return R;
      };
    const P = [GX.grid([ring(Y0, 1), ring(y1, tin)], hex)];
    if (o.top !== false) {
      const top = [];
      for (let i = 0; i <= n; i++) top.push([F(a + (b - a) * (i / n)), fairHW(i / n, hw, o.nose, o.tail) * tin]);
      for (let i = n; i >= 0; i--) top.push([F(a + (b - a) * (i / n)), -fairHW(i / n, hw, o.nose, o.tail) * tin]);
      P.push(GX.plan(top, 0.03, o.topHex == null ? hex : o.topHex, y1 - 0.03));
    }
    const zAt = (ft, y) => {
      const k = (ft - a) / (b - a),
        y0v = Y0(ft),
        f = 1 - (1 - tin) * Math.max(0, Math.min(1, (y - y0v) / (y1 - y0v)));
      return fairHW(Math.max(0, Math.min(1, k)), hw, o.nose, o.tail) * f;
    };
    return { P, zAt };
  };
  /* her three guns as moving mounts, in the form the PCE's are (PCEM.mounts): T places each (its rest bearing included), base stays with
     the hull, train turns about the mount's vertical, elev about the trunnions at pivot, pm is the crewman the player replaces, eye
     the player's eye (in the training frame, or the elevating frame when eyeEl), muzzles in the elevating frame, rest its elevation
     at rest. The 40 mm and the 20 mm are the PCE's own (the single 40 mm Mk 3 and the 20 mm Mk 4); the 5"/25 Mk 17 is built here: the
     wet mount's pedestal, the carriage with the pointer's and trainer's seats, hand wheels and telescopes, the slide, the 25-calibre
     barrel (3.2 m) and its recoil cylinders, the crew (PCEM.crew) */
  const MOUNTS = () => {
    const yg = 13.75 * FT,
      gy = DH(tOf(150)),
      { part, bx, cyl } = GX,
      G5 = 0x4a5054,
      DK = 0x2a2e31,
      ST = 0x6b7276,
      g40 = PCEM.parts40s(),
      g20 = PCEM.parts20(false),
      crew = (x, y, z, yaw, pose, arms) => (PCEM.crew ? PCEM.crew(x, y, z, yaw, pose, arms) : []);
    const base5 = [part(cyl(0.42, 0.55, 0.55, 14), G5, 0, 0.27, 0), part(cyl(0.7, 0.7, 0.04, 18), ST, 0, 0.02, 0)],
      train5 = [
        part(cyl(0.48, 0.48, 0.18, 18), G5, 0, 0.64, 0) /* the training base */,
        ...[-1, 1].map((k) => part(bx(1.0, 0.72, 0.08), G5, 0, 1.08, k * 0.34)) /* the carriage's cheeks */,
        ...[-1, 1].flatMap((k) => [
          part(bx(0.42, 0.05, 0.36), ST, -0.35, 0.86, k * 0.78) /* the layers' seats on their arms */,
          part(bx(0.5, 0.05, 0.08), ST, -0.1, 0.84, k * 0.55),
          part(new THREE.TorusGeometry(0.13, 0.018, 4, 14), DK, 0.05, 1.12, k * 0.62, 0, Math.PI / 2, 0) /* the hand wheels */,
          part(cyl(0.045, 0.045, 0.55, 8), DK, 0.08, 1.48, k * 0.6, 0, 0, Math.PI / 2) /* the telescopes */,
        ]),
        ...crew(-0.38, 0.48, 0.78, 0, 'sit', 'wheel') /* the trainer (right) */,
        ...crew(-1.4, 0, 0.25, 0, 'stand', 'clip') /* the loader with a round */,
      ],
      elev5 = [
        part(bx(1.4, 0.36, 0.44), G5, -0.15, 0, 0) /* the slide */,
        part(bx(0.5, 0.42, 0.4), DK, -0.95, 0.02, 0) /* the breech */,
        part(cyl(0.085, 0.115, 3.2, 12), G5, 1.65, 0.04, 0, 0, 0, -Math.PI / 2) /* the barrel, 25 calibres */,
        part(cyl(0.11, 0.11, 0.12, 12), DK, 3.25, 0.04, 0, 0, 0, -Math.PI / 2) /* the muzzle */,
        ...[-1, 1].map((k) => part(cyl(0.06, 0.06, 1.1, 8), ST, 0.35, -0.2, k * 0.12, 0, 0, -Math.PI / 2)) /* the recoil cylinders */,
      ];
    return [
      { id: '5in25', T: GX.xf(F(150), gy, 0, Math.PI), ry0: Math.PI, base: base5, train: train5, elev: elev5, pm: crew(-0.38, 0.48, -0.78, 0, 'sit', 'wheel'), pivot: [0, 1.25, 0], rest: 0.04, eye: [-0.3, 1.62, -0.62], muzzles: [[3.3, 0.04, 0]] },
      { id: '40s', T: GX.xf(F(205), yg, 0, 0), ry0: 0, ...g40, pivot: PCEM.T40_PIV, rest: 0.12, eye: [-0.3, 0.42, -0.75], eyeEl: true, muzzles: [[3.0, 0.06, 0]] },
      { id: '20', T: GX.xf(F(173), yg, 0, Math.PI), ry0: Math.PI, ...g20, pivot: PCEM.O20_PIV, rest: 0.3, eye: [-0.4, 0.45, -0.1], eyeEl: true, muzzles: [[1.9, 0, 0]] },
    ];
  };
  MODELS.add(
    'us-roncador',
    (o) => {
      o = o || {};
      const far = !!o.far,
        P = GX.loft({ L: LOA * FT, X0: F(0), N: far ? 18 : 90, sect, paint: (y) => (y < -0.05 ? BOOT : SIDE), deck: DECK, transom: null }),
        yg = 13.75 * FT /* the gun decks */,
        yb = 18.3 * FT /* the bridge */,
        yl = 31.7 * FT /* the lookout platform */,
        rod = (a, b, r, hex, n) => GX.rod(a, b, r, hex, null, n || 6);
      /* ---------- THE HULL'S SIDES: the free-flooding holes, the exhaust ports, the bow and the stern ---------- */
      if (!far) {
        const EXH = [96, 112] /* the engines' exhaust ports, port and starboard (plate 3: "exhaust P/S") */;
        /* the long row of oval holes under the deck's edge, 18 to 262 ft */
        for (let ft = 18; ft < 263; ft += 4.1) {
          if (EXH.some((e) => Math.abs(ft - e) < 2.6)) continue;
          const y = dY(ft) - 0.5;
          for (const s of [1, -1]) P.push(decal(F(ft), y, 0.52, 0.2, 0.1, s, hullZ, HOLE));
        }
        for (const e of EXH)
          for (const s of [1, -1]) {
            const y = dY(e) - 0.5;
            P.push(decal(F(e), y, 0.56, 0.56, 0.28, s, hullZ, DULL, 0.012), decal(F(e), y, 0.38, 0.38, 0.19, s, hullZ, HOLE, 0.024));
          }
        /* the lower rows of square holes under the fairwater, 182 to 228 ft, and the block by the anchor, 266 to 279 ft */
        for (let ft = 182; ft <= 228; ft += 2.1)
          for (const dy of [-0.95, -1.3])
            for (const s of [1, -1]) {
              const y = dY(ft) + dy;
              if (y > 1.02) P.push(decal(F(ft), y, 0.32, 0.2, 0.04, s, hullZ, HOLE));
            }
        for (let ft = 266; ft <= 279; ft += 1.9)
          for (const dy of [-0.95, -1.3])
            for (const s of [1, -1]) {
              if (s > 0 && ft > 274) continue; /* the anchor's port on the starboard bow */
              P.push(decal(F(ft), dY(ft) + dy, 0.34, 0.26, 0.04, s, hullZ, HOLE));
            }
        /* the anchor in its port (starboard bow, 278 to 283 ft): the recess, the stockless anchor in it, its chain pipe */
        {
          const x = F(280.5),
            y = dY(280.5) - 1.15;
          P.push(decal(x, y, 1.15, 1.05, 0.25, 1, hullZ, HOLE));
          const z = hullZ(x, y) + 0.05;
          P.push(part(bx(0.14, 0.75, 0.1), GUN, x, y + 0.1, z) /* the shank */, part(bx(0.62, 0.16, 0.14), GUN, x, y - 0.3, z) /* the crown */);
          for (const k of [-1, 1]) P.push(part(bx(0.14, 0.36, 0.12), GUN, x + k * 0.27, y - 0.17, z, 0, 0, k * 0.3) /* the flukes */);
          P.push(part(new THREE.TorusGeometry(0.1, 0.03, 4, 10), GUN, x, y + 0.5, z) /* the shackle */);
        }
        /* the bow diving planes rigged out (plate 3 and the deck plan, 248 to 256 ft): each a tapered plate on its shaft, out from her
           side at her waterline's height, with the dark housing it folds into above it */
        for (const s of [1, -1]) {
          const x0 = F(248.5),
            x1 = F(255.5),
            y = 0.55,
            z0 = hullZ(F(252), y) - 0.1,
            span = 2.0;
          P.push(decal(F(252), 1.25, 2.4, 1.6, 0.5, s, hullZ, DULL));
          const pl = GX.plan(
            [
              [x0, s * z0],
              [x1, s * z0],
              [x1 - 0.5, s * (z0 + span)],
              [x0 + 0.25, s * (z0 + span)],
            ],
            0.12,
            DULL,
            y - 0.06,
          );
          P.push(pl, ...GX.both(pl).slice(1));
          P.push(rod([F(252), y, s * (z0 - 0.15)], [F(252), y, s * (z0 + 0.3)], 0.1, GUN, 8) /* the shaft's guard */);
        }
        /* the torpedo tubes' shutters: six at the bow (three a side, 292 ft), four at the stern (two a side, 20 ft), below the waterline */
        for (const s of [1, -1]) {
          for (const y of [-0.75, -1.55, -2.3]) P.push(decal(F(292), y, 0.75, 0.6, 0.28, s, hullZ, DARK, 0.01));
          for (const y of [-0.7, -1.45]) P.push(decal(F(21), y, 0.7, 0.55, 0.26, s, hullZ, DARK, 0.01));
        }
        /* the draught marks at the stem and the stern: a white bar every 2 ft, from 6 ft below the waterline to 4 ft above */
        for (const [ft, w, lo] of [[299, 0.28, -6], [14, 0.28, -4]])
          for (let d = lo; d <= 4; d += 2) {
            const y = d * FT;
            for (const s of [1, -1]) P.push(decal(F(ft), y, w, 0.1, 0, s, hullZ, WHITE, 0.015));
          }
      }
      /* ---------- THE DECK: the wood grating and its slats, the steel deck forward; the fittings ---------- */
      if (!far) {
        const G0 = 22,
          G1 = 238 /* "end of wood grating" (the deck plan) */,
          gy = (ft) => dY(ft) + 0.018,
          ghw = (ft) => Math.min(deckHW(ft) * 0.86, 1.5),
          N = 60,
          row = (zf, dy) => {
            const R = [];
            for (let i = 0; i <= N; i++) {
              const ft = G0 + ((G1 - G0) * i) / N;
              R.push([F(ft), gy(ft) + (dy || 0), zf(ft)]);
            }
            return R;
          };
        /* the grating's face (upward), then its gaps: dark strips every 0.25 m across it, each its own strip a hair above */
        P.push(GX.grid([row((ft) => ghw(ft)), row((ft) => -ghw(ft))], GRATE));
        for (let z = -1.375; z <= 1.38; z += 0.25)
          P.push(
            GX.grid(
              [
                row((ft) => Math.max(-ghw(ft), Math.min(ghw(ft), z + 0.02)), 0.004),
                row((ft) => Math.max(-ghw(ft), Math.min(ghw(ft), z - 0.02)), 0.004),
              ],
              GAP,
            ),
          );
        /* the grating's battens across it, every 6 ft (its sections' ends, where the portable plates lift) */
        for (let ft = G0 + 6; ft < G1; ft += 6) P.push(part(bx(0.05, 0.012, ghw(ft) * 2), GAP, F(ft), gy(ft) + 0.004, 0));
        /* the fittings: y at the deck */
        const at = (ft) => gy(ft) + 0.004,
          hatch = (ft, l, w, z) => {
            P.push(part(bx(l + 0.12, 0.08, w + 0.12), DULL, F(ft), at(ft) + 0.04, z || 0), part(bx(l, 0.04, w), DECK, F(ft), at(ft) + 0.1, z || 0));
            P.push(part(bx(0.06, 0.05, 0.12), GUN, F(ft) - l / 2 + 0.1, at(ft) + 0.14, (z || 0) + w / 2 - 0.08) /* the dogs */, part(bx(0.06, 0.05, 0.12), GUN, F(ft) + l / 2 - 0.1, at(ft) + 0.14, (z || 0) - w / 2 + 0.08));
          },
          escape = (ft) => {
            P.push(part(cyl(0.48, 0.52, 0.22, 16), DULL, F(ft), at(ft) + 0.11, 0), part(cyl(0.42, 0.44, 0.06, 16), DECK, F(ft), at(ft) + 0.25, 0));
            P.push(part(new THREE.TorusGeometry(0.12, 0.02, 4, 10), GUN, F(ft), at(ft) + 0.3, 0, Math.PI / 2, 0, 0) /* the handwheel */);
          },
          capstan = (ft) => P.push(part(cyl(0.3, 0.36, 0.08, 14), GUN, F(ft), at(ft) + 0.04, 0), part(cyl(0.22, 0.26, 0.42, 14), GUN, F(ft), at(ft) + 0.29, 0), part(cyl(0.27, 0.25, 0.06, 14), GUN, F(ft), at(ft) + 0.53, 0)),
          cleat = (ft, z, l) => {
            l = l || 0.76;
            P.push(part(bx(0.16, 0.08, 0.12), GUN, F(ft), at(ft) + 0.04, z), part(bx(l, 0.06, 0.09), GUN, F(ft), at(ft) + 0.1, z));
          },
          chock = (ft, s) => {
            const z = s * (deckHW(ft) - 0.12);
            P.push(part(bx(0.5, 0.1, 0.18), GUN, F(ft), dY(ft) + 0.05, z));
            for (const k of [-1, 1]) P.push(part(cyl(0.07, 0.07, 0.24, 8), GUN, F(ft) + k * 0.16, dY(ft) + 0.2, z));
          },
          buoy = (ft, z) => P.push(part(cyl(0.42, 0.42, 0.06, 18), DULL, F(ft), at(ft) + 0.03, z), part(new THREE.TorusGeometry(0.32, 0.07, 6, 16), 0xb7b3a6, F(ft), at(ft) + 0.1, z, Math.PI / 2, 0, 0), part(cyl(0.18, 0.2, 0.1, 12), 0xb7b3a6, F(ft), at(ft) + 0.09, z)),
          derrick = (ft, z, dir) => {
            /* a torpedo derrick stowed flat on the deck: its boom and its post's foot */
            P.push(part(cyl(0.14, 0.16, 0.18, 10), GUN, F(ft), at(ft) + 0.09, z));
            P.push(rod([F(ft), at(ft) + 0.14, z], [F(ft) + dir * 4.2, at(ft + (dir * 4.2) / FT) + 0.1, z], 0.06, GUN));
          };
        /* forward: the torpedo loading hatch, the escape hatch, the marker buoy, the capstan, the cleats and chocks, the buoyancy vent */
        hatch(229, 2.1, 0.85);
        escape(243);
        buoy(251, -0.85);
        derrick(219, 0.75, 1);
        capstan(268);
        for (const s of [1, -1]) {
          cleat(273, s * (deckHW(273) - 0.4));
          chock(274.5, s);
          cleat(297, s * (deckHW(297) - 0.32), 0.6);
          cleat(215, s * (deckHW(215) - 0.35));
        }
        P.push(part(bx(0.55, 0.16, 0.42), GUN, F(283), dY(283) + 0.08, 0), part(bx(0.35, 0.06, 0.3), DULL, F(283), dY(283) + 0.18, 0)) /* the bow buoyancy tank's vent */;
        P.push(part(bx(1.4, 0.02, 0.9), DULL, F(287), dY(287) + 0.01, 0)) /* the portable plate */;
        /* aft: the cleats by the 5"/25, the derrick, the after torpedo loading hatch, the chocks, the escape hatch, the capstan,
           the marker buoy, the stern chock */
        for (const s of [1, -1]) {
          cleat(140, s * (deckHW(140) - 0.4));
          cleat(55, s * (deckHW(55) - 0.35));
          chock(53, s);
          chock(26, s);
        }
        derrick(84, -0.75, 1);
        hatch(63, 2.1, 0.85);
        buoy(49, 0.85);
        escape(44);
        capstan(37);
        /* the 5"/25's ready-service lockers on the deck either side of her, and the mount's deck ring */
        for (const s of [1, -1]) P.push(part(bx(0.9, 0.55, 0.45), DULL, F(143), at(143) + 0.28, s * 1.05), part(bx(0.92, 0.04, 0.47), GUN, F(143), at(143) + 0.57, s * 1.05));
        /* THE LIFELINES: stanchions along both sides, one wire along their heads (aft of the fairwater 24 to 165 ft, forward of it 213 to
           276 ft), as plate 3 draws them */
        for (const [a, b] of [[24, 165], [213, 276]])
          for (const s of [1, -1]) {
            const n = Math.round((b - a) / 10),
              pts = [];
            for (let i = 0; i <= n; i++) {
              const ft = a + ((b - a) * i) / n,
                z = s * (deckHW(ft) - 0.14);
              pts.push([F(ft), dY(ft) + 0.9, z]);
              P.push(rod([F(ft), dY(ft), z], [F(ft), dY(ft) + 0.92, z], 0.022, GUN));
            }
            for (let i = 0; i < n; i++) P.push(rod(pts[i], pts[i + 1], 0.009, 0x8c9094, 4));
          }
      }
      /* ---------- THE FAIRWATER, 167 to 210 ft, its gun decks 13.75 ft up; the bridge on it, 178 to 200 ft, to 18.3 ft ---------- */
      const fw = shell(167, 210, 1.5, (ft) => dY(ft) - 0.05, yg, 0.94, far ? 8 : 22, SIDE, { topHex: DECK, nose: 0.18, tail: 0.3 }),
        br = shell(178, 200, 1.25, yg - 0.05, yb, 0.95, far ? 6 : 18, SIDE, { topHex: DECK, nose: 0.22, tail: 0.32 });
      P.push(...fw.P, ...br.P);
      /* the periscope shears' streamlined support, 186 to 195 ft (clear of the OOD's place at 197 ft), from the bridge to 24 ft; Ocean Gray (the grading below) */
      const sh = shell(186, 195, 0.62, yb - 0.02, 24 * FT, 0.8, far ? 6 : 14, SIDE, { nose: 0.3, tail: 0.45 });
      P.push(...sh.P);
      /* the periscope sleeves from the support to the lookout platform, the platform across them */
      for (const ft of [189.8, 192.5]) P.push(part(cyl(0.2, 0.26, yl - 24 * FT, far ? 6 : 12), OCEAN, F(ft), (yl + 24 * FT) / 2, 0));
      P.push(part(bx(F(195.5) - F(186.5), 0.08, 1.7), DECK, (F(186.5) + F(195.5)) / 2, yl, 0));
      /* the periscopes, raised (52 ft): No. 2 the search scope, No. 1 the thin attack scope; the heads' windows */
      P.push(part(cyl(0.09, 0.12, 52 * FT - yl, far ? 5 : 10), GUN, F(189.8), (52 * FT + yl) / 2, 0));
      P.push(part(cyl(0.05, 0.1, 52 * FT - yl, far ? 5 : 10), GUN, F(192.5), (52 * FT + yl) / 2, 0));
      if (!far) for (const ft of [189.8, 192.5]) P.push(part(bx(0.03, 0.1, 0.06), GLASS, F(ft) + (ft > 190 ? 0.05 : 0.09), 52 * FT - 0.3, 0));
      /* the SJ radar's mast (41.7 ft) with its dish at 32 ft, the SD's antenna at its head */
      P.push(part(cyl(0.07, 0.11, 41.7 * FT - 24 * FT, far ? 5 : 8), GUN, F(187.5), (41.7 * FT + 24 * FT) / 2, 0));
      if (far) P.push(part(bx(0.18, 0.55, 1.05), GUN, F(187.5) + 0.15, 32 * FT, 0));
      else {
        const pr = [];
        for (let i = 0; i <= 6; i++) {
          const r = (i / 6) * 0.55;
          pr.push(new THREE.Vector2(r, (r * r) / 1.7));
        }
        const dish = new THREE.LatheGeometry(pr, 16);
        P.push(part(dish, GUN, F(187.5) + 0.12, 32 * FT, 0, 0, 0, -Math.PI / 2), ...GX.both(part(dish, GUN, F(187.5) + 0.12, 32 * FT, 0, 0, 0, -Math.PI / 2)).slice(1));
        P.push(rod([F(187.5) + 0.12, 32 * FT, 0], [F(187.5) + 0.42, 32 * FT, 0], 0.02, GUN) /* the feed */, part(bx(0.2, 0.25, 0.25), GUN, F(187.5) + 0.02, 32 * FT, 0) /* its drive */);
        const yh = 41.7 * FT;
        P.push(part(bx(0.06, 0.06, 1.3), GUN, F(187.5), yh, 0) /* the SD's dipoles */, part(bx(0.06, 0.5, 0.06), GUN, F(187.5), yh + 0.25, 0));
        for (const k of [-1, 1]) P.push(part(cyl(0.04, 0.04, 0.12, 6), WHITE, F(187.5), yh, k * 0.66, Math.PI / 2, 0, 0) /* the insulators */);
      }
      if (!far) {
        /* the guard rails round the lookout platform, the gun decks' rails */
        const rail = (x0, x1, hw, y, h) => {
          for (const s of [1, -1]) P.push(rod([x0, y + h, s * hw], [x1, y + h, s * hw], 0.025, GUN), rod([x0, y + h * 0.5, s * hw], [x1, y + h * 0.5, s * hw], 0.016, GUN));
          for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.2))) for (const s of [1, -1]) P.push(rod([x, y, s * hw], [x, y + h, s * hw], 0.02, GUN));
        };
        rail(F(186.5), F(195.5), 0.82, yl, 0.9);
        /* the gun decks' rails follow the fairwater's edge (its tapered tail, its round nose), closed across the after deck's end */
        const edgeRail = (a, b, n, close) => {
          const z = (ft) => fw.zAt(ft, yg) - 0.08;
          for (const s of [1, -1]) {
            let prev = null;
            for (let i = 0; i <= n; i++) {
              const ft = a + ((b - a) * i) / n,
                q = [F(ft), yg, s * z(ft)];
              P.push(rod(q, [q[0], yg + 1.0, q[2]], 0.02, GUN));
              if (prev) P.push(rod([prev[0], yg + 1.0, prev[2]], [q[0], yg + 1.0, q[2]], 0.025, GUN), rod([prev[0], yg + 0.5, prev[2]], [q[0], yg + 0.5, q[2]], 0.016, GUN));
              prev = q;
            }
          }
          if (close) P.push(rod([F(a), yg + 1.0, -z(a)], [F(a), yg + 1.0, z(a)], 0.025, GUN), rod([F(a), yg + 0.5, -z(a)], [F(a), yg + 0.5, z(a)], 0.016, GUN));
        };
        edgeRail(168.5, 178, 8, true);
        edgeRail(200, 209.2, 9, false);
        /* the bridge's bulwark round its forward half (190 to 200 ft): plating 1.05 m high, its inner face and its capping */
        {
          const a = 178,
            b = 200,
            hw = 1.25 * 0.95,
            k0 = (190 - a) / (b - a),
            n = 14,
            ring = (y, d) => {
              const R = [];
              for (let i = 0; i <= n; i++) {
                const k = k0 + ((1 - k0) * i) / n;
                R.push([F(a + (b - a) * k), y, Math.max(0, fairHW(k, hw, 0.22, 0.32) - d)]);
              }
              for (let i = n - 1; i >= 0; i--) {
                const k = k0 + ((1 - k0) * i) / n;
                R.push([F(a + (b - a) * k), y, -Math.max(0, fairHW(k, hw, 0.22, 0.32) - d)]);
              }
              return R;
            },
            yt = yb + 1.05;
          P.push(GX.grid([ring(yb, 0), ring(yt, 0.02)], SIDE), GX.grid([ring(yt, 0.07), ring(yb, 0.06)], SIDE), GX.grid([ring(yt, 0.02), ring(yt, 0.07)], DULL));
          /* the windscreen's glass ahead of the OOD */
          P.push(part(bx(0.03, 0.22, 1.2), GLASS, F(198.8), yt + 0.1, 0, 0, 0, -0.35));
        }
        /* on the bridge: the target bearing transmitter (its pedestal and binoculars), the gyro repeater, the conning tower hatch */
        P.push(part(cyl(0.07, 0.1, 1.05, 8), GUN, F(199), yb + 0.52, 0.42), part(bx(0.28, 0.16, 0.3), DARK, F(199), yb + 1.12, 0.42));
        P.push(part(cyl(0.06, 0.08, 0.9, 8), GUN, F(198.6), yb + 0.45, -0.45), part(cyl(0.16, 0.16, 0.08, 12), BRASS, F(198.6), yb + 0.92, -0.45));
        P.push(part(cyl(0.38, 0.4, 0.14, 14), DULL, F(183), yb + 0.07, 0), part(cyl(0.33, 0.33, 0.04, 14), DECK, F(183), yb + 0.16, 0));
        /* on the shears: the radio direction finder's loop over the platform, the masthead light, the signal searchlight on the platform's
           fore end (port) */
        P.push(rod([F(195.2), yl + 0.04, 0], [F(195.2), yl + 1.62, 0], 0.025, GUN), part(new THREE.TorusGeometry(0.32, 0.03, 5, 18), GUN, F(195.2), yl + 1.92, 0, 0, Math.PI / 2, 0));
        P.push(part(cyl(0.07, 0.07, 0.18, 8), WHITE, F(189.8), 34.2 * FT, 0.24), part(bx(0.06, 0.06, 0.1), GUN, F(189.8), 34.2 * FT, 0.17));
        P.push(part(cyl(0.06, 0.08, 0.3, 8), GUN, F(195.3), yl + 0.19, -0.45), part(cyl(0.2, 0.2, 0.42, 12), GUN, F(195.3), yl + 0.5, -0.45, 0, 0, Math.PI / 2), part(cyl(0.18, 0.18, 0.02, 12), GLASS, F(195.3) + 0.22, yl + 0.5, -0.45, 0, 0, Math.PI / 2));
        /* the flooding holes along the fairwater's foot, both sides, and a second row under the bridge (the Type 1A photograph) */
        for (let ft = 169.5; ft < 208.5; ft += 2.4)
          for (const s of [1, -1]) {
            const y = dY(ft) + 0.42;
            P.push(decal(F(ft), y, 0.34, 0.26, 0.13, s, (x, yy) => fw.zAt(x / FT + LOA / 2, yy), HOLE));
          }
        for (let ft = 180; ft < 196; ft += 2.6)
          for (const s of [1, -1]) P.push(decal(F(ft), yg + 0.32, 0.4, 0.22, 0.11, s, (x, yy) => br.zAt(x / FT + LOA / 2, yy), HOLE));
        /* her number, 301, white on each side of the fairwater, read from outside (GX.seg7: the PCE-842's digits) */
        {
          const HN = 0.8,
            WN = 0.5,
            pitch = 0.66,
            xc = F(187),
            y0 = dY(187) + 0.75;
          for (const s of [1, -1])
            for (const g of GX.seg7('301')) {
              /* on the starboard side she reads stern to bow (left to right from outside), on the port side bow to stern */
              const x = s > 0 ? xc - pitch + g.di * pitch + (g.x - 0.5) * WN : xc + pitch - g.di * pitch - (g.x - 0.5) * WN,
                y = y0 + g.y * HN;
              P.push(decal(x, y, g.w * WN, g.h * HN, 0, s, (xx, yy) => fw.zAt(xx / FT + LOA / 2, yy), WHITE, 0.014));
            }
        }
        /* the ensign on its staff at the after end of the fairwater, as the PCE-842 flies hers */
        if (typeof FLG !== 'undefined') P.push(...FLG.pole('us', 2.6, 1.25, F(168.6), yg, 0, Math.PI));
        /* the jackstaff at the bow, the stern's anchor light post */
        P.push(rod([F(274), dY(274), 0], [F(274), dY(274) + 3.2, 0], 0.04, GUN));
        P.push(rod([F(31), dY(31), 0], [F(31), dY(31) + 1.4, 0], 0.05, GUN), part(cyl(0.07, 0.07, 0.16, 8), WHITE, F(31), dY(31) + 1.48, 0));
        /* the radio antennas: from the lookout platform's fore end down to the jackstaff's head, and from its after end to the stern
           post; their insulators */
        {
          const fA = [F(195.5), yl + 0.9, 0],
            fB = [F(274), dY(274) + 3.2, 0],
            aA = [F(186.5), yl + 0.9, 0],
            aB = [F(31), dY(31) + 1.4, 0];
          P.push(rod(fA, fB, 0.008, 0x8c9094, 4), rod(aA, aB, 0.008, 0x8c9094, 4));
          for (const [A, Bp] of [[fA, fB], [aA, aB]])
            for (const k of [0.08, 0.92]) P.push(part(cyl(0.035, 0.035, 0.2, 6), WHITE, A[0] + (Bp[0] - A[0]) * k, A[1] + (Bp[1] - A[1]) * k, 0, 0, 0, Math.atan2(Bp[0] - A[0], -(Bp[1] - A[1]))));
        }
        /* a life ring on the forward gun deck's rail */
        P.push(part(new THREE.TorusGeometry(0.33, 0.07, 6, 16), WHITE, F(206), yg + 0.62, fw.zAt(206, yg) - 0.04, 0, 0.35, 0));
      }
      /* THE GUNS: the 5"/25 aft of the fairwater (150 ft), trained aft; the 40 mm on the forward gun deck (205 ft), trained ahead; the 20 mm
         on the after one (173 ft), trained aft. Near: the real mounts (MOUNTS below: the PCE's single 40 mm and 20 mm Mk 4, her own
         5"/25) at rest, unless o.noGuns (the player's boat carries them as moving parts); far: their simple shapes */
      if (!o.noGuns && !far && typeof PCEM !== 'undefined' && PCEM.parts40s)
        for (const d of MOUNTS()) {
          const Te = new GX.M4().multiplyMatrices(d.T, new GX.M4().compose(new THREE.Vector3(...d.pivot), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, d.rest)), new THREE.Vector3(1, 1, 1)));
          for (const [L, T] of [[d.base, d.T], [d.train, d.T], [d.pm, d.T], [d.elev, Te]]) for (const q of L) (q.m = q.m ? new GX.M4().multiplyMatrices(T, q.m) : T.clone()), P.push(q);
        }
      else if (!o.noGuns) {
        const gy = DH(tOf(150));
        P.push(part(cyl(0.32, 0.4, 0.9, far ? 6 : 12), GUN, F(150), gy + 0.45, 0));
        P.push(part(bx(1.2, 0.5, 0.75), GUN, F(150) - 0.2, gy + 1.15, 0));
        P.push(part(cyl(0.085, 0.11, 3.2, far ? 5 : 10), GUN, F(150) - 0.5 - 1.6, gy + 1.25, 0, 0, 0, Math.PI / 2 + 0.04));
        if (!far) for (const s of [1, -1]) P.push(part(bx(0.5, 0.06, 0.45), GUN, F(150) + 0.1, gy + 0.85, s * 0.65)); /* the pointer's and trainer's seats */
        /* the 40 mm on the forward gun deck (205 ft), trained ahead; the 20 mm on the after one (173 ft), trained aft */
        P.push(part(cyl(0.3, 0.35, 0.7, far ? 6 : 10), GUN, F(205), yg + 0.35, 0));
        P.push(part(bx(0.9, 0.45, 0.8), GUN, F(205), yg + 0.95, 0));
        P.push(part(cyl(0.05, 0.06, 2.25, 6), GUN, F(205) + 1.4, yg + 1.15, 0, 0, 0, -Math.PI / 2 + 0.08));
        P.push(part(cyl(0.12, 0.15, 1.0, 6), GUN, F(173), yg + 0.5, 0));
        P.push(part(cyl(0.03, 0.04, 1.7, 5), GUN, F(173) - 0.9, yg + 1.1, 0, 0, 0, Math.PI / 2 - 0.15));
        if (!far) P.push(part(bx(0.06, 0.6, 0.9), GUN, F(173) - 0.15, yg + 1.0, 0)); /* the 20 mm's shield */
      }
      /* UNDER THE TAIL: the two screws (19 ft), the stern diving planes and the rudder */
      for (const s of [1, -1]) {
        P.push(GX.rod([F(19), -2.3, s * 1.55], [F(40), -2.6, s * 1.2], 0.12, BOOT)); /* the shaft */
        P.push(part(cyl(0.22, 0.22, 0.5, 8), 0x6b5a3a, F(19), -2.3, s * 1.55, 0, 0, Math.PI / 2));
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + (s > 0 ? 0 : 0.4);
          P.push(part(bx(0.12, 1.0, 0.35), 0x6b5a3a, F(19) - 0.05, -2.3 + Math.cos(a) * 0.55, s * 1.55 + Math.sin(a) * 0.55, a, 0, 0.35));
        }
      }
      /* the stern planes: under the tail between 7 and 15 ft, at the screws' depth (8 ft down); the rudder: the tail's end, 1 to 9 ft,
         from 3.4 ft above the waterline to 5 ft below it (the profile's rectangle) */
      P.push(part(bx(2.4, 0.12, 5.0), BOOT, F(11), -2.5, 0));
      P.push(part(bx(2.4, 2.55, 0.16), BOOT, F(5), -0.25, 0));
      /* Measure 32/3SS-B on her grey faces: graded by place along her (feet from the stern); the conning tower's rounded forward end and
         the shears Ocean Gray */
      const mix = (a, b, k) => {
          k = Math.max(0, Math.min(1, k));
          const c = (h, s) => (h >> s) & 255;
          return (Math.round(c(a, 16) + (c(b, 16) - c(a, 16)) * k) << 16) | (Math.round(c(a, 8) + (c(b, 8) - c(a, 8)) * k) << 8) | Math.round(c(a, 0) + (c(b, 0) - c(a, 0)) * k);
        },
        grade = (x, y) => {
          const ft = x / FT + LOA / 2;
          if (y > yb + 0.05 || (ft > 203 && ft < 211 && y > 2.5)) return OCEAN;
          if (ft > 160) return HAZE;
          if (ft > 135) return mix(OCEAN, HAZE, (ft - 135) / 25);
          if (ft > 100) return OCEAN;
          if (ft > 60) return mix(DULL, OCEAN, (ft - 60) / 40);
          return DULL;
        };
      P.forEach((q) => q && q.hex === SIDE && ((q.cf = (x, y) => grade(x, y)), (q.cfE = 2.0)));
      return P;
    },
    { kind: 'ship', title: 'USS Roncador (SS-301), Balao class, 1945', mounts: () => MOUNTS() },
  );
})();
