/* =====================================================================================================================
   RONCADOR'S INSIDES AND HER STATIONS (PLAN_Roncador_SS-301 5): the compartments a station is in, built from the Booklet of General
   Plans' frames (feet from her stern, as the exterior model) and the museum boats' photographs (Pampanito, Bowfin, Cod), and the
   crew's places for the shared STATION (keys 1-9; the same key again: the station's next view).
   The pressure hull is a tube 16 ft across, its axis about 1.75 m below the waterline; the decks of the control room, the torpedo
   rooms and maneuvering about 1.05 m below that; the conning tower is an 8 ft tube over the control room, inside the fairwater.
   Every compartment is one baked mesh on layer 1, a child of her hull: at an inside station the camera draws only layer 1, so nothing
   of the sea or the sky shows through her walls (the PCE's sealed engine room, the same way).
   ===================================================================================================================== */
const SUBIN = (() => {
  const FT = 0.3048,
    F = (ft) => (ft - 311.67 / 2) * FT /* feet from her stern to x, the model's frame (bow +x) */,
    R = 2.44 /* the pressure hull's inside radius */,
    AX = -1.75 /* its axis below the waterline */,
    DECK = AX - 1.05,
    PAINT = 0xd9d8cc /* the white-enamel inside of the hull */,
    LINO = 0x3c4a40,
    MACH = 0x6c7a70,
    GAUGE = 0xe8e4d4,
    BRASS = 0xb08a3c,
    BLACK = 0x1d1f20,
    RED = 0xa33a30,
    GREEN = 0x3e8a4a,
    CTA = 1.9 /* the conning tower's axis */,
    CTD = CTA - 1.0 /* its deck */,
    XL = F(184) /* the ladder from the control room up to the conning tower */,
    XB = F(195.2) /* the one from the conning tower up through the upper hatch to the bridge */;
  const { part, bx, cyl } = GX;
  const P = [];
  /* a compartment: the hull's inside from x0 to x1 (a tube of radius r on axis y0), the deck, the bulkheads at both ends, each with its
     oval watertight door open (o.doors [aft, forward]: a real opening he walks through, its door swung back against the forward one),
     the frames, the overhead's lamps and the pipe runs along it. o.cut: [[xa, xb, top, half]], an opening in the tube for a hatch
     (top or bottom, half its angle); o.hole: [xa, xb, half-width], one in the deck; o.deck: the deck's colour; o.pipes: false for none */
  const SEAM = 0x2a2e2c;
  const bulk = (r, y0, deck, door) => {
    const sh = new THREE.Shape();
    sh.absarc(0, y0, r, 0, Math.PI * 2, false);
    if (door) {
      const h = new THREE.Path();
      h.absellipse(0, deck + 1.05, 0.33, 0.7, 0, Math.PI * 2, true);
      sh.holes.push(h);
    }
    return new THREE.ShapeGeometry(sh, 24);
  };
  const room = (x0, x1, r, y0, deck, o = {}) => {
    const cuts = (o.cut || []).map(([a, b, top, h]) => [Math.max(x0, a), Math.min(x1, b), top, h]).filter((c) => c[1] > c[0]),
      inCut = (x) => cuts.some((c) => x > c[0] - 0.1 && x < c[1] + 0.1),
      xs = [...new Set([x0, x1, ...cuts.flatMap((c) => [c[0], c[1]])])].sort((p, q) => p - q);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i],
        b = xs[i + 1],
        c = cuts.find((k) => (a + b) / 2 > k[0] && (a + b) / 2 < k[1]),
        t0 = c ? (c[2] ? Math.PI / 2 : -Math.PI / 2) + c[3] : 0,
        tl = c ? Math.PI * 2 - 2 * c[3] : Math.PI * 2;
      P.push(part(new THREE.CylinderGeometry(r, r, b - a, 24, 1, true, t0, tl), PAINT, (a + b) / 2, y0, 0, 0, 0, Math.PI / 2));
    }
    const w = 2 * Math.sqrt(Math.max(0.1, r * r - (deck - y0) * (deck - y0))),
      dk = o.deck || LINO,
      hl = o.hole && [Math.max(x0, o.hole[0]), Math.min(x1, o.hole[1]), o.hole[2]];
    if (hl) {
      P.push(part(bx(hl[0] - x0, 0.06, w), dk, (x0 + hl[0]) / 2, deck, 0), part(bx(x1 - hl[1], 0.06, w), dk, (hl[1] + x1) / 2, deck, 0));
      for (const sg of [-1, 1]) P.push(part(bx(hl[1] - hl[0], 0.06, w / 2 - hl[2]), dk, (hl[0] + hl[1]) / 2, deck, sg * (w / 2 + hl[2]) / 2));
    } else P.push(part(bx(x1 - x0, 0.06, w), dk, (x0 + x1) / 2, deck, 0));
    const doors = o.doors || [false, false];
    [x0, x1].forEach((x, k) => {
      P.push(part(bulk(r, y0, deck, doors[k]), PAINT, x, 0, 0, 0, Math.PI / 2, 0));
      if (!doors[k]) return;
      P.push(part(new THREE.TorusGeometry(1, 0.06, 6, 28), SEAM, x, deck + 1.05, 0, 0, Math.PI / 2, 0, 0.35, 0.73, 1) /* its coaming */);
      if (k) P.push(part(cyl(1, 1, 0.06, 24), 0xc2c0b2, x - 0.07, deck + 1.05, 0.76, 0, 0, Math.PI / 2, 0.72, 1, 0.36) /* the door, swung back */, part(bx(0.1, 0.06, 0.12), SEAM, x - 0.1, deck + 1.05, 0.42) /* its dogs' handle */);
    });
    for (let x = x0 + 1.2; x < x1 - 0.6; x += 2.4) if (!inCut(x)) P.push(part(cyl(0.12, 0.12, 0.08, 10), 0xfff4d8, x, y0 + r - 0.05, 0));
    /* the frames, every 2 ft as the plates show, drawn every 4 */
    for (let x = x0 + 0.6; x < x1; x += 1.22) if (!inCut(x)) P.push(part(new THREE.TorusGeometry(r - 0.03, 0.035, 4, 20), 0xc8c6b8, x, y0, 0, 0, Math.PI / 2, 0));
    /* the pipe runs and the cable trays along the overhead, either side of the middle (clear of any hatch) */
    if (o.pipes !== false)
      for (const [th, rad, col] of [[0.55, 0.05, 0x8a8e80], [-0.55, 0.045, 0xb0784a], [0.85, 0.035, 0x5d6a62], [-0.85, 0.06, 0x8a8e80], [1.25, 0.03, 0x404642]]) {
        const rr = r - 0.12 - rad;
        P.push(part(cyl(rad, rad, x1 - x0 - 0.1, 8), col, (x0 + x1) / 2, y0 + rr * Math.cos(th), rr * Math.sin(th), 0, 0, Math.PI / 2));
      }
  };
  const gauge = (x, y, z, rad, face) => {
    /* a round gauge on the port (face -1: looking to starboard) or starboard side */
    P.push(part(cyl(rad + 0.03, rad + 0.03, 0.06, 18), BRASS, x, y, z, Math.PI / 2, 0, 0));
    P.push(part(cyl(rad, rad, 0.02, 18), GAUGE, x, y, z - face * 0.035, Math.PI / 2, 0, 0)) /* its face, clear of the rim */;
  };
  const wheel = (x, y, z, rad) => {
    P.push(part(new THREE.TorusGeometry(rad, 0.035, 6, 20), BLACK, x, y, z));
    for (let k = 0; k < 3; k++) P.push(part(bx(rad * 2, 0.04, 0.04), BLACK, x, y, z, 0, 0, (k * Math.PI) / 3));
    P.push(part(cyl(0.05, 0.05, 0.5, 8), MACH, x, y, z - 0.25, Math.PI / 2, 0, 0));
  };
  /* a ladder at x, from y0 up to y1, its rungs athwartships: he climbs it facing forward */
  const ladder = (x, y0, y1) => {
    for (const z of [-0.22, 0.22]) P.push(part(bx(0.05, y1 - y0, 0.05), MACH, x, (y0 + y1) / 2, z));
    for (let y = y0 + 0.3; y < y1 - 0.1; y += 0.3) P.push(part(bx(0.035, 0.035, 0.44), MACH, x, y, 0));
  };
  /* ---- the control room, 172 to 196 ft: the diving station on the port side ---- */
  const C0 = F(170),
    C1 = F(198);
  room(C0, C1, R, AX, DECK, { doors: [true, true], cut: [[XL - 0.7, XL + 0.1, true, 0.17]] }) /* the lower conning tower hatch over the ladder */;
  /* the bow and stern planes' wheels, forward and aft on the port side, the planesmen facing outboard */
  wheel(F(190), DECK + 1.05, -1.45, 0.42);
  wheel(F(186.5), DECK + 1.05, -1.45, 0.42);
  P.push(part(bx(3.4, 1.0, 0.18), MACH, F(188.2), DECK + 1.95, -2.05) /* the gauge board over them */);
  gauge(F(190), DECK + 1.95, -1.94, 0.22, -1) /* the 0-165 ft depth gauge */;
  gauge(F(186.5), DECK + 1.95, -1.94, 0.22, -1) /* the 0-600 ft one */;
  gauge(F(188.25), DECK + 2.15, -1.94, 0.1, -1) /* the bubble (inclinometer) */;
  gauge(F(191.5), DECK + 1.95, -1.94, 0.09, -1);
  gauge(F(185), DECK + 1.95, -1.94, 0.09, -1) /* the planes' angle indicators */;
  /* the Christmas tree: the hull openings' lights, forward of the planes */
  P.push(part(bx(0.9, 0.7, 0.08), BLACK, F(193.5), DECK + 1.8, -2.0));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) P.push(part(cyl(0.025, 0.025, 0.02, 6), j % 2 ? GREEN : RED, F(193.5) - 0.33 + j * 0.13, DECK + 1.58 + i * 0.14, -1.95, Math.PI / 2, 0, 0));
  /* the vent and flood levers (the hydraulic manifold) and the high-pressure air manifold on the starboard side */
  P.push(part(bx(2.6, 1.2, 0.3), MACH, F(188), DECK + 1.3, 1.95));
  for (let i = 0; i < 9; i++) P.push(part(cyl(0.02, 0.02, 0.4, 6), RED, F(188) - 1.1 + i * 0.27, DECK + 1.75, 1.75, 0.5, 0, 0));
  for (let i = 0; i < 7; i++) P.push(part(new THREE.TorusGeometry(0.09, 0.02, 4, 12), BRASS, F(184) + i * 0.3, DECK + 1.55, 1.95, 0, Math.PI / 2, 0));
  /* the trim manifold aft on the port side, the gyrocompass, the chart desk */
  P.push(part(bx(1.2, 1.0, 0.3), MACH, F(181), DECK + 1.2, -2.0));
  P.push(part(cyl(0.35, 0.4, 1.0, 12), MACH, F(178), DECK + 0.55, 1.2));
  P.push(part(bx(1.0, 0.06, 0.8), 0x6b5a3c, F(175), DECK + 1.0, 1.7));
  /* the periscope wells through the middle, the ladder up to the conning tower */
  P.push(part(cyl(0.2, 0.2, 2.6, 12), 0x8c9090, F(189.8), DECK + 1.3, 0));
  P.push(part(cyl(0.18, 0.18, 2.6, 12), 0x8c9090, F(192.5), DECK + 1.3, 0));
  ladder(XL, DECK, CTD + 0.9);
  P.push(part(new THREE.CylinderGeometry(0.38, 0.38, CTD - (AX + R) + 0.14, 16, 1, true), 0x8a8e88, XL - 0.3, (AX + R + CTD) / 2 - 0.05, 0) /* the hatch's trunk */);
  /* ---- the conning tower, 182 to 198 ft, an 8 ft tube over the control room (R2's attack centre) ---- */
  room(F(182), F(197.5), 1.22, CTA, CTD, { pipes: false, cut: [[XL - 0.7, XL + 0.1, false, 0.33], [XB - 0.66, XB + 0.16, true, 0.33]], hole: [XL - 0.7, XL + 0.1, 0.4] });
  ladder(XB, CTD, CTD + 2.5);
  P.push(part(new THREE.CylinderGeometry(0.38, 0.38, 5.35 - (CTA + 1.1), 16, 1, true), 0x8a8e88, XB - 0.25, (5.35 + CTA + 1.1) / 2, 0) /* the upper hatch's trunk up through the fairwater to the bridge */);
  P.push(part(cyl(0.11, 0.11, 2.4, 10), 0x8c9090, F(189.8), CTD + 1.2, 0));
  P.push(part(cyl(0.09, 0.09, 2.4, 10), 0x8c9090, F(192.5), CTD + 1.2, 0));
  /* the Torpedo Data Computer Mk III against the starboard side aft: its cabinet, the position keeper's dials across the top of
     its face and the angle solver's below (OP 1056's face photographs: about a dozen dials in two rows, the hand cranks along the
     front), the firing panel's ten tube lamps beside it */
  {
    const x0 = F(185),
      zF = 0.47 /* the face, toward the middle */;
    P.push(part(bx(1.3, 1.45, 0.5), 0x46524c, x0, CTD + 0.73, 0.75));
    P.push(part(bx(1.3, 0.08, 0.55), 0x2e3632, x0, CTD + 1.49, 0.75));
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 5; i++) {
        const x = x0 - 0.48 + i * 0.24,
          y = CTD + 1.2 - r * 0.34;
        P.push(part(cyl(0.09, 0.09, 0.03, 14), BRASS, x, y, zF, Math.PI / 2, 0, 0));
        P.push(part(cyl(0.078, 0.078, 0.02, 14), r ? 0xe6e0c8 : GAUGE, x, y, zF - 0.02, Math.PI / 2, 0, 0));
        P.push(part(bx(0.012, 0.07, 0.01), BLACK, x, y + 0.02, zF - 0.035, 0, 0, i * 0.7 + r));
      }
    for (let i = 0; i < 4; i++) P.push(part(cyl(0.035, 0.035, 0.16, 8), BLACK, x0 - 0.45 + i * 0.3, CTD + 0.62, zF - 0.06, Math.PI / 2, 0, 0)) /* the hand cranks */;
    P.push(part(bx(0.5, 0.45, 0.06), BLACK, x0 - 0.95, CTD + 1.15, 1.05, 0, -0.5, 0) /* the firing panel */);
    for (let i = 0; i < 10; i++) P.push(part(cyl(0.022, 0.022, 0.02, 6), i < 6 ? GREEN : RED, x0 - 1.1 + (i % 5) * 0.075, CTD + 1.2 - Math.floor(i / 5) * 0.1, 1.0, Math.PI / 2, 0, 0.5));
  }
  /* the sonar console (JK / QC) forward on the port side: the training handwheel, the bearing dial, the headset hung on its hook */
  {
    const x0 = F(194);
    P.push(part(bx(0.6, 1.2, 0.5), 0x46524c, x0, CTD + 0.6, -0.75));
    P.push(part(cyl(0.13, 0.13, 0.03, 16), BRASS, x0, CTD + 1.0, -0.49, Math.PI / 2, 0, 0), part(cyl(0.115, 0.115, 0.02, 16), GAUGE, x0, CTD + 1.0, -0.47, Math.PI / 2, 0, 0));
    wheel(x0, CTD + 0.65, -0.35, 0.14);
    P.push(part(new THREE.TorusGeometry(0.08, 0.012, 4, 12, Math.PI), BLACK, x0 + 0.22, CTD + 1.15, -0.49));
  }
  /* the SJ radar's PPI and A-scope beside it, the radar repeater's hood */
  P.push(part(bx(0.55, 0.9, 0.45), 0x46524c, F(192.8), CTD + 0.75, 0.82), part(cyl(0.14, 0.17, 0.2, 16), BLACK, F(192.8), CTD + 1.0, 0.55, Math.PI / 2, 0, 0), part(cyl(0.12, 0.12, 0.02, 16), 0x0a3a1e, F(192.8), CTD + 1.0, 0.45, Math.PI / 2, 0, 0));
  /* the periscopes' training handles, folded, and the gyro repeater by the helm */
  for (const [x, r] of [[F(189.8), 0.11], [F(192.5), 0.09]]) P.push(part(bx(0.6, 0.05, 0.05), BLACK, x, CTD + 1.45, 0), part(cyl(r + 0.03, r + 0.03, 0.25, 10), 0x6c7070, x, CTD + 1.45, 0));
  P.push(part(cyl(0.11, 0.11, 0.04, 14), BRASS, F(196.6), CTD + 1.55, 0, Math.PI / 2, 0, 0), part(cyl(0.095, 0.095, 0.02, 14), GAUGE, F(196.6), CTD + 1.55, -0.025, Math.PI / 2, 0, 0));
  wheel(F(196.6), CTD + 1.1, 0, 0.32) /* the helm, forward */;
  /* ---- the maneuvering room, 40 to 58 ft: the electrician's control cubicle ---- */
  const M0 = F(38),
    M1 = F(60);
  room(M0, M1, R * 0.98, AX, DECK, { doors: [true, true] });
  P.push(part(bx(3.6, 1.7, 1.0), 0x5d6a62, F(49), DECK + 0.85, -0.5) /* the cubicle */);
  for (let i = 0; i < 6; i++) P.push(part(bx(0.05, 0.5, 0.05), BLACK, F(49) - 1.4 + i * 0.56, DECK + 1.9, -0.05, 0.35, 0, 0) /* its levers */);
  for (let i = 0; i < 8; i++) gauge(F(49) - 1.5 + i * 0.43, DECK + 1.45, 0.03, 0.12, -1) /* the ammeters and voltmeters */;
  for (let i = 0; i < 2; i++) gauge(F(43) + i * 0.8, DECK + 1.9, 1.9, 0.16, 1) /* the telegraph repeaters */;
  /* ---- the forward torpedo room, 250 to 283 ft: six tubes in two columns (R2) ---- */
  const T0 = F(250),
    T1 = F(283);
  room(T0, T1, R * 0.95, AX, DECK, { doors: [true, false] });
  for (let i = 0; i < 3; i++)
    for (const z of [-0.62, 0.62]) {
      P.push(part(cyl(0.33, 0.33, 0.15, 16), BRASS, T1 - 0.1, AX - 0.9 + i * 0.85, z, 0, 0, Math.PI / 2) /* the tube's breech door */);
      P.push(part(cyl(0.29, 0.29, 0.17, 16), 0x7a7c74, T1 - 0.1, AX - 0.9 + i * 0.85, z, 0, 0, Math.PI / 2));
    }
  for (const z of [-1.4, 1.4]) P.push(part(cyl(0.27, 0.27, 6.3, 12), 0x5a6260, T1 - 4.2, DECK + 0.45, z, 0, 0, Math.PI / 2) /* the reloads on their skids */);
  /* ---- the after torpedo room, 20 to 52 ft: four tubes ---- */
  const A0 = F(14),
    A1 = F(38);
  room(A0, A1, R * 0.9, AX, DECK, { doors: [false, true] });
  for (let i = 0; i < 2; i++)
    for (const z of [-0.55, 0.55]) {
      P.push(part(cyl(0.33, 0.33, 0.15, 16), BRASS, A0 + 0.1, AX - 0.6 + i * 0.85, z, 0, 0, Math.PI / 2));
      P.push(part(cyl(0.29, 0.29, 0.17, 16), 0x7a7c74, A0 + 0.1, AX - 0.6 + i * 0.85, z, 0, 0, Math.PI / 2));
    }
  /* ---- the after battery compartment, 128 to 170 ft: the crew's galley and mess over the after battery, their berthing aft ---- */
  const PAN = 0x9c8a68 /* the joiner work's panels */,
    CURT = 0x56705c,
    STEEL = 0xb8bcbc,
    BLANK = 0x4a5560,
    PILLOW = 0xe4e2d8,
    side = (sg, w) => sg * (0.45 + w / 2) /* across the passage (0.9 m wide down the middle) to a space of width w on that side */;
  room(F(128), C0, R, AX, DECK, { doors: [true, true] });
  /* the galley, starboard, just aft of the control room: the electric range, the ovens, the sink and the steam table, pots hung over */
  P.push(part(bx(1.5, 0.9, 0.7), 0x3a3d3c, F(166.5), DECK + 0.45, 1.75), part(bx(1.5, 0.03, 0.7), 0x202222, F(166.5), DECK + 0.915, 1.75));
  P.push(part(bx(2.4, 0.9, 0.6), STEEL, F(161.5), DECK + 0.45, 1.8), part(bx(0.5, 0.18, 0.42), 0x8a8e8e, F(160.5), DECK + 0.84, 1.8) /* the sink */);
  P.push(part(bx(3.6, 0.04, 0.4), STEEL, F(164), DECK + 1.75, 1.95) /* the shelf */);
  for (let i = 0; i < 5; i++) P.push(part(cyl(0.13 + (i % 2) * 0.04, 0.12, 0.2, 12), STEEL, F(160) + i * 0.6, DECK + 1.55, 1.75));
  /* port, opposite: the dishwashing counter and the cold-store's hatch in the deck */
  P.push(part(bx(2.6, 0.9, 0.55), STEEL, F(163), DECK + 0.45, -1.8), part(bx(0.8, 0.02, 0.6), SEAM, F(158), DECK + 0.04, -1.2));
  P.push(part(cyl(0.16, 0.16, 0.5, 14), STEEL, F(165.5), DECK + 1.15, -1.75) /* the coffee urn */);
  /* the crew's mess: four tables, two a side, benches either side of each (it seats about 24; three sittings a meal) */
  for (const sg of [-1, 1])
    for (const x of [F(149), F(155)]) {
      P.push(part(bx(1.75, 0.05, 0.72), 0x5e7466, x, DECK + 0.76, sg * 1.3), part(bx(0.08, 0.72, 0.08), MACH, x, DECK + 0.38, sg * 1.3));
      for (const dz of [-0.6, 0.6]) P.push(part(bx(1.75, 0.06, 0.3), 0x5a4a38, x, DECK + 0.45, sg * 1.3 + dz), part(bx(0.06, 0.42, 0.06), MACH, x, DECK + 0.21, sg * 1.3 + dz));
    }
  /* the berthing: bunks three high either side, fore and aft (pipe frames, canvas, a grey blanket, a pillow), lockers under the deck */
  const bunks = (x, z, n, b = 0.38 /* the lowest's height */) => {
    for (let k = 0; k < n; k++) {
      const y = DECK + b + k * 0.6;
      P.push(part(bx(1.9, 0.1, 0.68), BLANK, x, y, z), part(bx(0.35, 0.08, 0.5), PILLOW, x + 0.72, y + 0.08, z));
      for (const dz of [-0.36, 0.36]) P.push(part(cyl(0.02, 0.02, 1.95, 6), MACH, x, y - 0.03, z + dz, 0, 0, Math.PI / 2));
    }
    for (const dx of [-0.98, 0.98]) for (const dz of [-0.36, 0.36]) P.push(part(cyl(0.022, 0.022, b + 0.02 + n * 0.6, 6), MACH, x + dx, DECK + (b + 0.02 + n * 0.6) / 2, z + dz));
  };
  for (const sg of [-1, 1]) for (const x of [F(133), F(139.6)]) bunks(x, sg * 1.35, 3);
  /* ---- the engine rooms, 60 to 94 ft (the after) and 94 to 128 ft (the forward): two main diesels each, a generator on each, the
     passage between them; their control stands' gauge boards face the passage ---- */
  const ENG = 0x5d6a62,
    ENG2 = 0x46524c,
    LAG = 0xd8d5c8,
    PLATE = 0x666a68;
  const engines = (x0, x1) => {
    room(x0, x1, R, AX, DECK, { doors: [true, true], deck: PLATE });
    const xe = x0 + 4.45 /* the engine's middle, its generator aft of it */;
    for (const sg of [-1, 1]) {
      const z = sg * 1.2;
      P.push(part(bx(6.2, 1.25, 1.05), ENG, xe + 0.9, DECK + 0.72, z) /* the block */, part(bx(6.4, 0.25, 1.15), ENG2, xe + 0.9, DECK + 0.15, z) /* the oil pan */);
      /* the banks of the V: eight cylinder covers a side, leaning out */
      for (const b of [-1, 1]) for (let i = 0; i < 8; i++) P.push(part(bx(0.62, 0.16, 0.34), ENG2, xe - 1.95 + i * 0.7, DECK + 1.43, z + b * 0.28, b * -0.45, 0, 0));
      P.push(part(bx(6.0, 0.12, 0.2), ENG, xe + 0.9, DECK + 1.42, z) /* the camshafts' covers down the vee */);
      P.push(part(cyl(0.68, 0.68, 2.0, 20), 0x55625a, xe - 3.3, DECK + 0.9, z, 0, 0, Math.PI / 2), part(cyl(0.6, 0.6, 2.1, 20), ENG2, xe - 3.3, DECK + 0.9, z, 0, 0, Math.PI / 2) /* the generator */);
      P.push(part(cyl(0.16, 0.16, 6.6, 12), LAG, xe + 0.6, DECK + 1.98, sg * 1.82, 0, 0, Math.PI / 2) /* the exhaust, lagged */);
      /* the gauge board at the engine's forward end, facing the passage */
      P.push(part(bx(0.9, 0.62, 0.06), BLACK, xe + 3.4, DECK + 1.35, sg * 0.66));
      for (let i = 0; i < 3; i++) gauge(xe + 3.1 + i * 0.3, DECK + 1.45, sg * 0.62, 0.1, sg), gauge(xe + 3.15 + i * 0.3, DECK + 1.2, sg * 0.62, 0.07, sg);
      /* the throttle wheel by it */
      P.push(part(new THREE.TorusGeometry(0.18, 0.025, 5, 16), RED, xe + 3.9, DECK + 1.1, sg * 0.66, 0, 0, 0));
    }
    P.push(part(cyl(0.3, 0.3, x1 - x0 - 0.3, 14), 0x8a8e80, (x0 + x1) / 2, AX + R - 0.45, 0, 0, 0, Math.PI / 2) /* the main air induction overhead */);
  };
  engines(F(60), F(94));
  engines(F(94), F(128));
  /* ---- the forward battery compartment, 198 to 250 ft: officers' country over the forward battery. The passage down the middle,
     the wardroom and the staterooms either side behind their panels and curtains, the chief petty officers' quarters forward ---- */
  room(C1, F(250), R, AX, DECK, { doors: [true, true] });
  const HT = 1.95;
  const cell = (f0, f1, sg, kind) => {
    const a = F(f0),
      b = F(f1),
      L = b - a,
      xm = (a + b) / 2,
      w = 1.75,
      zc = side(sg, w);
    /* the partitions at its ends and its front on the passage, a doorway in the middle with its curtain half drawn */
    for (const x of [a, b]) P.push(part(bx(0.04, HT, w), PAN, x, DECK + HT / 2, zc));
    const dw = 0.62,
      pl = (L - dw) / 2;
    for (const dx of [-1, 1]) P.push(part(bx(pl, HT, 0.04), PAN, xm + dx * (dw / 2 + pl / 2), DECK + HT / 2, sg * 0.45));
    P.push(part(bx(0.34, HT - 0.2, 0.02), CURT, xm - 0.14, DECK + (HT - 0.2) / 2 + 0.15, sg * 0.47), part(cyl(0.012, 0.012, dw + 0.1, 6), STEEL, xm, DECK + HT - 0.02, sg * 0.47, 0, 0, Math.PI / 2));
    const zo = sg * (2.0 - 0.36) /* against the hull */;
    if (kind === 'state' || kind === 'cpo') {
      bunks(xm, zo - sg * 0.02, kind === 'cpo' ? 3 : 2);
      if (kind === 'state') P.push(part(bx(0.55, 0.04, 0.42), 0x6b5a3c, a + 0.4, DECK + 0.8, zc - sg * 0.35) /* the fold-down desk */, part(bx(0.45, 1.5, 0.42), 0x8a8c84, b - 0.3, DECK + 0.75, zc - sg * 0.32) /* the locker */);
    } else if (kind === 'ward') {
      P.push(part(bx(2.2, 0.06, 0.9), 0x3f5a45, xm, DECK + 0.76, zc) /* the table, green baize */, part(bx(0.1, 0.72, 0.1), MACH, xm, DECK + 0.38, zc));
      P.push(part(bx(2.5, 0.42, 0.5), 0x5a4a38, xm, DECK + 0.21, zo), part(bx(2.5, 0.5, 0.12), 0x5a4a38, xm, DECK + 0.65, zo + sg * 0.22) /* the settee */);
      for (const dx of [-0.75, 0, 0.75]) P.push(part(bx(0.42, 0.45, 0.42), 0x5a4a38, xm + dx, DECK + 0.23, zc - sg * 0.6) /* the chairs */);
      P.push(part(bx(1.0, 0.6, 0.06), 0x2e3a33, xm, DECK + 1.45, zo + sg * 0.3) /* the bookshelf over the settee */);
    } else if (kind === 'pantry') {
      P.push(part(bx(L - 0.2, 0.9, 0.55), STEEL, xm, DECK + 0.45, zo), part(cyl(0.15, 0.15, 0.45, 14), STEEL, xm - 0.4, DECK + 1.12, zo));
      P.push(part(bx(L - 0.2, 0.5, 0.35), 0x8a8c84, xm, DECK + 1.6, zo + sg * 0.1) /* the dish locker */);
    } else if (kind === 'office') {
      P.push(part(bx(1.2, 0.75, 0.55), 0x8a8c84, xm, DECK + 0.375, zo), part(bx(0.42, 0.16, 0.36), 0x2a2c2c, xm, DECK + 0.83, zo) /* the typewriter */);
      P.push(part(bx(0.5, 1.3, 0.55), 0x7a7c74, b - 0.35, DECK + 0.65, zo) /* the filing cabinet */);
    }
  };
  for (const [f0, f1, sg, k] of [
    [198.5, 212, 1, 'ward'],
    [212, 219, 1, 'state'],
    [219, 226, 1, 'state'],
    [226, 233, 1, 'state'],
    [233, 240, 1, 'office'],
    [240, 249.5, 1, 'cpo'],
    [198.5, 205, -1, 'pantry'],
    [205, 212, -1, 'state'],
    [212, 219, -1, 'state'],
    [219, 226, -1, 'state'],
    [226, 233, -1, 'state'],
    [233, 240, -1, 'office'],
    [240, 249.5, -1, 'cpo'],
  ])
    cell(f0, f1, k === 'ward' ? 1 : sg, k);
  /* the stations: each view { name, e: the eye (model frame), yaw (+ to the left, from ahead), pitch, inside, fov } */
  const STN = {
    1: [
      { name: 'BRIDGE - OFFICER OF THE DECK', e: [F(197), 18.3 * FT + 1.6, 0], yaw: 0, pitch: -0.05 },
      { name: 'BRIDGE - LOOKOUT ON THE SHEARS', e: [F(191), 31.7 * FT + 1.55, 0.5], yaw: 0, pitch: -0.03 },
      { name: 'BRIDGE - BINOCULARS (7 x 50)', e: [F(197), 18.3 * FT + 1.6, 0], yaw: 0, pitch: -0.01, fov: 7.1 },
    ],
    5: [
      { name: 'DIVING STATION - THE PLANES', e: [F(188.2), DECK + 1.6, 0.35], yaw: Math.PI / 2, pitch: -0.12, inside: true, fov: 72, panel: 'dive' },
      { name: 'DIVING STATION - THE MANIFOLDS', e: [F(188.2), DECK + 1.6, -0.35], yaw: -Math.PI / 2, pitch: -0.1, inside: true, fov: 72, panel: 'dive' },
    ],
    6: [{ name: 'MANEUVERING ROOM', e: [F(49), DECK + 1.62, 1.35], yaw: Math.PI / 2, pitch: -0.15, inside: true, fov: 72, panel: 'eng' }],
  };
  let mesh = null;
  return {
    STN,
    P /* its parts: other pieces add theirs before she is first built (the radio room, R5) */,
    F,
    DECK,
    CTD,
    AX,
    R,
    CTA,
    gauge,
    wheel,
    bunks /* the shared pieces the fittings use (THE FITTINGS AND THE WEAR) */,
    PLATES: [] /* the name plates over the doors: { text, x, y, z, ry }, drawn as their own textured meshes */,
    XL,
    XB,
    BULK: [14, 38, 60, 94, 128, 170, 198, 250, 283].map(F) /* the bulkheads: he stoops through their doors */,
    /* the inside, built once and carried by her hull */
    build(hull) {
      if (mesh) return mesh;
      const a = new GX.Acc();
      a.add(GX.wx(P, 'inside') /* worn by a war patrol's living: the shared weathering's kind for a boat's insides */, new GX.M4());
      mesh = new THREE.Mesh(a.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      mesh.layers.set(1);
      hull.add(mesh);
      /* the name plates: black letters on a white-painted plate, each its own small textured mesh, on layer 1 with the rest */
      for (const t of this.PLATES) {
        const cv = document.createElement('canvas');
        cv.width = 512;
        cv.height = 64;
        const g = cv.getContext('2d');
        g.fillStyle = '#e6e2d2';
        g.fillRect(0, 0, 512, 64);
        g.strokeStyle = '#222';
        g.lineWidth = 4;
        g.strokeRect(4, 4, 504, 56);
        g.fillStyle = '#1b1b1b';
        g.font = 'bold ' + (t.text.length > 22 ? 26 : 34) + 'px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(t.text, 256, 34);
        const tx = new THREE.CanvasTexture(cv);
        tx.anisotropy = 4;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.12), new THREE.MeshLambertMaterial({ map: tx }));
        m.position.set(t.x, t.y, t.z);
        m.rotation.y = t.ry;
        m.layers.set(1);
        mesh.add(m);
      }
      return mesh;
    },
    mesh: () => mesh,
  };
})();
