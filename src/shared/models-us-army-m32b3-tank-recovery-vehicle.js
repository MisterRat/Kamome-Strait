/* ---------- the M32B3 tank recovery vehicle (PLAN_M4A3_Sherman_Tank 12, mission 8; the user's item 5) ----------
   us-m32b3  Tank Recovery Vehicle M32B3: the M32 recovery gear on the M4A3's hull, Ford GAA and VVSS, so its hull and running gear are
             the M4A3's own (M4A3.hull, M4A3.gear: the one builder). On them: the fixed, non-rotating turret (the early flat-plate
             kind: a low six-sided box to the rear of the hull's centre) with the .50 on its M49 ring at the front of the roof, the
             round escape hatch behind it and a spotlight at the right front; the 81 mm mortar on the front deck right of the turret,
             firing forward; the dragline door in the glacis with the cable roller before it and the front pintle low on the nose;
             the 18 ft A-frame boom hinged at the front corners, travelling folded back with its sheave resting in the rear A-frame
             on the rear plate; the lifting arms and cables to the lifting drums on the sprocket hubs; the hold-out bars across the rear
             plate, the tool box on the rear deck, the tow bar's two tubes stowed on the deck, the radio antenna.
   Sources (References/M32/): M32B3 notes.md (theshermantank.com, afvdatabase.com from Hunnicutt and TM 9-738, Wikipedia); the labelled
   drawings Pictures/06 (front right) and 07 (rear right); the hull as the M4A3 spec sheet (5.89 m long, 2.62 m wide without
   sandshields; this one has none, as in the drawings). Height: 2.65 m to the turret's roof (AFVDB's 104.2 in); the boom's top in
   travel about 3.3 m.
   In metres, nose along +x, ground at y = 0, the left (port) side at -z, as the M4A3. */
const M32B3 = (() => {
  const { part, bx, cyl } = GX,
    K = M4A3.K,
    OD = 0x4f5530,
    OD2 = 0x454b29,
    OD3 = 0x5c6238,
    DARK = 0x2c2e22,
    STEEL = 0x3b3a35,
    GLASS = 0x8a9aa2;
  /* a round bar from a to b ([x, y, z]), radius r */
  const tube = (a, b, r, hex) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz);
    return part(cyl(r, r, L, 8), hex, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, Math.atan2(-dz, dx), -Math.acos(dy / L));
  };
  /* the key places */
  const T = { x0: -1.25, x1: 0.35, w: 1.5 /* narrow enough for the boom's legs to pass either side of it in travel */, y0: K.DECK, h: 0.76 } /* the fixed turret: rear and front faces, width, its base and height */,
    BOOM = { L: 5.49 /* 18 ft */, foot: [2.3, 1.32, 1.25], tip: [-2.62, 3.3, 0] } /* the boom's feet at the front corners, its tip in travel */,
    roof = T.y0 + T.h;
  const turret = () => {
    const P = [],
      fx = T.x1,
      cz = T.w / 2,
      ch = 0.42 /* the front corners' chamfer */;
    /* the box, its front face narrowed by two angled cheek plates (six sides in plan) */
    P.push(part(bx(T.x1 - T.x0 - ch, T.h, T.w), OD2, (T.x0 + T.x1 - ch) / 2, T.y0 + T.h / 2, 0));
    P.push(part(bx(ch, T.h, T.w - 2 * ch), OD2, fx - ch / 2, T.y0 + T.h / 2, 0));
    for (const s of [-1, 1]) P.push(part(bx(0.06, T.h, ch * Math.SQRT2), OD2, fx - ch / 2, T.y0 + T.h / 2, s * (cz - ch / 2), 0, (s * Math.PI) / 4, 0));
    P.push(part(bx(T.x1 - T.x0 - 0.04, 0.05, T.w - 0.04), OD3, (T.x0 + T.x1) / 2 - 0.02, roof + 0.02, 0) /* the roof */);
    /* the .50's M49 ring at the front of the roof (an open ring, twelve segments), the gun on it, pointing ahead */
    const rc = [fx - 0.55, roof + 0.12, 0.15];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      P.push(part(bx(0.05, 0.05, 0.25), DARK, rc[0] + Math.cos(a) * 0.42, rc[1], rc[2] + Math.sin(a) * 0.42, 0, -a, 0));
    }
    for (const s of [-1, 1]) P.push(tube([rc[0] + s * 0.3, roof, rc[2]], [rc[0] + s * 0.3, rc[1], rc[2]], 0.025, DARK));
    P.push(tube([rc[0] + 0.2, rc[1] + 0.15, rc[2] - 0.42], [rc[0] + 1.6, rc[1] + 0.15, rc[2] - 0.42], 0.03, DARK) /* the barrel */);
    P.push(part(bx(0.5, 0.15, 0.12), DARK, rc[0] + 0.05, rc[1] + 0.15, rc[2] - 0.42) /* the receiver */);
    /* the escape hatch behind it, the spotlight at the right front */
    P.push(part(cyl(0.32, 0.32, 0.06, 16), OD3, T.x0 + 0.5, roof + 0.07, -0.2));
    P.push(tube([fx - 0.15, roof, cz - 0.25], [fx - 0.15, roof + 0.3, cz - 0.25], 0.025, DARK), part(cyl(0.11, 0.09, 0.16, 10), DARK, fx - 0.08, roof + 0.36, cz - 0.25, 0, 0, Math.PI / 2), part(cyl(0.09, 0.09, 0.02, 10), GLASS, fx + 0.01, roof + 0.36, cz - 0.25, 0, 0, Math.PI / 2));
    /* vision slots in the front and the sides */
    P.push(part(bx(0.04, 0.05, 0.3), DARK, fx + 0.01, T.y0 + T.h * 0.7, 0));
    return P;
  };
  const gear81 = () => {
    /* the 81 mm mortar on the front deck, right of the turret: its baseplate, the tube up and forward (60 deg), the bipod */
    const b = [1.05, K.DECK + 0.05, 0.75],
      m = [b[0] + Math.cos(1.05) * 1.25, b[1] + Math.sin(1.05) * 1.25, b[2]];
    return [part(bx(0.45, 0.06, 0.45), DARK, b[0], b[1], b[2]), tube(b, m, 0.05, DARK), tube([b[0] + 0.45, K.DECK, b[2] - 0.22], [b[0] + 0.35, b[1] + 0.6, b[2]], 0.015, DARK), tube([b[0] + 0.45, K.DECK, b[2] + 0.22], [b[0] + 0.35, b[1] + 0.6, b[2]], 0.015, DARK)];
  };
  const front = () => [
    /* the dragline door in the glacis, the cable roller (fairlead) before it, the front pintle low on the nose */
    part(bx(0.06, 0.4, 0.62), OD3, 2.35, 1.45, 0, 0, 0, -0.82),
    part(bx(0.3, 0.26, 0.7), OD2, 2.78, 1.08, 0),
    part(cyl(0.07, 0.07, 0.56, 10), STEEL, 2.95, 1.08, 0, Math.PI / 2, 0, 0),
    part(bx(0.25, 0.18, 0.3), STEEL, 2.98, 0.62, 0),
  ];
  const boom = () => {
    const P = [],
      [fx, fy, fz] = BOOM.foot,
      tip = BOOM.tip;
    /* the A: two tubes from the hinges at the front corners to the sheave; a cross-tie a third of the way up */
    for (const s of [-1, 1]) {
      P.push(part(bx(0.3, 0.3, 0.2), STEEL, fx, fy - 0.08, s * fz) /* the hinge bracket */);
      P.push(tube([fx, fy, s * fz], [tip[0] + 0.05, tip[1] - 0.06, s * 0.5], 0.07, OD));
    }
    const f = 0.35,
      q = (s) => [fx + (tip[0] - fx) * f, fy + (tip[1] - fy) * f, s * (fz + (0.5 - fz) * f)];
    P.push(tube(q(-1), q(1), 0.05, OD));
    /* the sheave at the tip */
    P.push(part(cyl(0.2, 0.2, 0.12, 14), STEEL, tip[0], tip[1], 0, Math.PI / 2, 0, 0), tube([tip[0], tip[1], -0.55], [tip[0], tip[1], 0.55], 0.05, STEEL) /* its axle across the legs' heads */);
    /* the rear A-frame on the rear plate, holding the tip */
    for (const s of [-1, 1]) P.push(tube([K.RP - 0.05, 1.25, s * 0.95], [tip[0] - 0.05, tip[1] - 0.2, s * 0.45], 0.055, OD2));
    /* the lifting arms: from the boom a third of the way up down to the lifting drums on the sprocket hubs, the cables beside them */
    const dz = K.TRK / 2 + K.TW / 2 + 0.03;
    for (const s of [-1, 1]) {
      P.push(part(cyl(0.26, 0.26, 0.16, 16), STEEL, K.SX, K.SY, s * dz, Math.PI / 2, 0, 0) /* the drum */);
      const top = q(s);
      P.push(tube([top[0], top[1], s * dz], [K.SX - 0.3, K.SY + 0.25, s * dz], 0.04, OD2));
      P.push(tube(top, [top[0], top[1], s * dz], 0.04, OD2));
      P.push(tube([top[0] - 0.1, top[1] + 0.05, s * (dz + 0.04)], [K.SX - 0.05, K.SY + 0.24, s * (dz + 0.04)], 0.012, STEEL) /* the lifting cable */);
    }
    return P;
  };
  const rear = () => [
    /* the hold-out bars in their tubes across the rear plate, the tool box on the rear deck, the tow bar's tubes stowed on the deck */
    tube([K.RP - 0.12, 1.55, -1.1], [K.RP - 0.12, 1.55, 1.1], 0.06, OD2),
    tube([K.RP - 0.12, 1.4, -1.1], [K.RP - 0.12, 1.4, 1.1], 0.06, OD2),
    part(bx(0.7, 0.42, 1.2), OD, -2.15, K.DECK + 0.21, 0),
    tube([-1.6, K.DECK + 0.06, -1.1], [1.6, K.DECK + 0.06, -1.1], 0.05, STEEL),
    tube([-1.6, K.DECK + 0.06, 1.1], [1.6, K.DECK + 0.06, 1.1], 0.05, STEEL),
    /* the radio antenna on the right of the hull roof */
    tube([0.75, K.DECK, 0.9], [0.75, K.DECK + 2.4, 0.9], 0.008, DARK),
    part(cyl(0.05, 0.06, 0.12, 8), DARK, 0.75, K.DECK + 0.06, 0.9),
  ];
  const whole = () => [...M4A3.hull(), ...M4A3.gear(-1), ...M4A3.gear(1), ...turret(), ...gear81(), ...front(), ...boom(), ...rear()];
  MODELS.add('us-m32b3', whole, { name: 'Tank Recovery Vehicle M32B3', L: 5.906, W: 2.62, H: 2.65 });
  /* where a towed tank's tow bar meets it: the rear pintle */
  return { K, T, BOOM, whole, PINTLE: [K.RP - 0.15, 0.75, 0] };
})();
