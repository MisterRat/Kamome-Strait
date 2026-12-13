/* ---------- THE FLEET RECREATION CENTRE: a ball diamond and a beer garden (the user's, 2026-12-13: Submarine Base Lockwood's details
   from PLAN_Roncador_SS-301 4.2; at Majuro the submariners between patrols had the fleet recreation centre on the camp's islet) ----------
   'us-ball-diamond': a regulation infield (90 ft between the bases, the pitcher's rubber 60 ft 6 in from home), the coral-sand infield
   and its grass square, the foul lines out to the outfield's fence (a low board fence at about 300 ft), the backstop of posts and
   wire behind home, two plank bleachers along the lines, a bench for each side, and a pick-up game in progress (the crews' figures:
   pitcher, catcher, batter, the infield and the outfield, a few watching). Home plate at the origin, center field toward +x.
   'us-beer-garden': beside the camp's beer hall: a palm-thatched shade on posts over four plank tables with their benches, the bar
   counter with the beer in its cases (two cans a man a day, the ration), a few sailors at the tables and the bar. Its middle at the
   origin, the bar toward -x.
   Scenery, not real-world models with plans: no blueprints (the user's, 2026-11-19: blueprints for vehicles, ships, aircraft and
   guns). Built on y = 0 (the ground), nose (center field / the bar's front) along +x. */
(() => {
  const { part, bx, cyl } = GX,
    SAND = 0x9a7350 /* the infield's dirt, darker than the coral round it */,
    GRASS = 0x5f7f3c,
    OUTF = 0x7c8a52 /* the outfield's worn grass */,
    LIME = 0xeeeee8,
    WOOD = 0x8a6a46,
    DWOOD = 0x6b5034,
    POST = 0x5c5a56,
    WIRE = 0x7a7c7e,
    THATCH = 0x9c8a5a,
    CAN = 0x7a6a3a,
    CRATE = 0x8f7448;
  const crew = (x, z, yaw, pose, i) => {
    if (!MODELS.has('crew')) return [];
    const T = GX.xf(x, 0, z, yaw);
    return MODELS.get('crew', 'us', pose, i).map((q) => ({ ...q, m: q.m ? new GX.M4().multiplyMatrices(T, q.m) : T.clone() }));
  };
  /* a flat patch on the ground, its top at height y: a thin slab standing on the ground (so it touches it), pts [[x, z], ...] */
  const patch = (pts, hex, y) => GX.plan(pts, y, hex, 0);
  const line = (a, b, w, hex, y) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz);
    return part(bx(L, y, w), hex, (a[0] + b[0]) / 2, y / 2 + 0.002, (a[1] + b[1]) / 2, 0, -Math.atan2(dz, dx), 0) /* a strip standing on the ground, its top at y */;
  };
  MODELS.add('us-ball-diamond', () => {
    const P = [],
      B = 27.43 /* 90 ft */,
      d = B / Math.SQRT2,
      FEN = 92 /* the outfield fence */,
      Y = 0.14 /* each layer a few centimetres over the last: seen from far up, no layer fights the ground for the same depth */;
    /* the outfield's grass out to the fence; the infield: the dirt fan out to 95 ft past the bases' line, the grass square inside the
       base paths, the mound and home's circle */
    const fanOf = (r, a0) => {
      const f = [[0, 0]];
      for (let a = -a0; a <= a0 + 0.01; a += 3) f.push([Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]);
      return f;
    };
    P.push(patch(fanOf(FEN, 45), OUTF, Y - 0.03));
    P.push(patch(fanOf(44, 47), SAND, Y)) /* past second base (38.8 m) */;
    const g = 0.86;
    P.push(patch([[d - d * g, 0], [d, d * g], [d + d * g, 0], [d, -d * g]], GRASS, Y + 0.03));
    P.push(part(cyl(2.74, 2.9, 0.25, 20), SAND, 18.44, Y + 0.12, 0) /* the mound */, part(bx(0.15, 0.03, 0.61), LIME, 18.44, Y + 0.26, 0) /* the rubber */);
    P.push(part(cyl(3.96, 3.96, 0.02, 24), SAND, 0, Y + 0.04, 0) /* the circle round home */);
    /* home plate and the three bases */
    P.push(part(cyl(0.3, 0.3, 0.03, 5), LIME, 0, Y + 0.065, 0, 0, Math.PI, 0));
    for (const [x, z] of [[d, -d], [2 * d, 0], [d, d]]) P.push(part(bx(0.38, 0.08, 0.38), LIME, x, Y + 0.035, z, 0, Math.PI / 4, 0)) /* on the dirt */;
    /* the foul lines out to the fence, the batter's and catcher's boxes */
    for (const s of [1, -1]) P.push(line([0, 0], [FEN * Math.SQRT1_2, s * FEN * Math.SQRT1_2], 0.08, LIME, Y + 0.06));
    for (const s of [1, -1]) {
      const z = s * 0.9;
      P.push(line([-0.9, z - s * 0.6], [0.9, z - s * 0.6], 0.06, LIME, Y + 0.06), line([-0.9, z + s * 0.6], [0.9, z + s * 0.6], 0.06, LIME, Y + 0.06));
      P.push(line([-0.9, z - s * 0.6], [-0.9, z + s * 0.6], 0.06, LIME, Y + 0.06), line([0.9, z - s * 0.6], [0.9, z + s * 0.6], 0.06, LIME, Y + 0.06));
    }
    /* the backstop: posts and wire on an arc 18 m behind home, 4 m high */
    {
      const R = 18,
        pts = [];
      for (let a = 140; a <= 220; a += 10) pts.push([Math.cos((a * Math.PI) / 180) * R, Math.sin((a * Math.PI) / 180) * R]);
      for (const [x, z] of pts) P.push(part(cyl(0.06, 0.07, 4, 6), POST, x, 2, z));
      for (let i = 1; i < pts.length; i++)
        for (const h of [0.15, 1.3, 2.6, 3.95]) P.push(GX.rod([pts[i - 1][0], h, pts[i - 1][1]], [pts[i][0], h, pts[i][1]], 0.025, POST));
      /* the wire: a fine mesh, drawn as close-set strands */
      for (let i = 1; i < pts.length; i++)
        for (let h = 0.4; h < 3.9; h += 0.25) P.push(GX.rod([pts[i - 1][0], h, pts[i - 1][1]], [pts[i][0], h, pts[i][1]], 0.006, WIRE, null, 3));
    }
    /* the outfield fence: boards on posts, 1.2 m, from foul line to foul line */
    {
      const pts = [];
      for (let a = -45; a <= 45; a += 5) pts.push([Math.cos((a * Math.PI) / 180) * FEN, Math.sin((a * Math.PI) / 180) * FEN]);
      for (const [x, z] of pts) P.push(part(cyl(0.07, 0.08, 1.4, 6), DWOOD, x, 0.7, z));
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        P.push(part(bx(L, 0.9, 0.04), WOOD, (a[0] + b[0]) / 2, 0.75, (a[1] + b[1]) / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0));
      }
    }
    /* the bleachers: three plank tiers along each line, behind the benches */
    for (const s of [1, -1]) {
      const T = GX.xf(16 * Math.SQRT1_2 - 3, 0, s * (16 * Math.SQRT1_2 + 9), s > 0 ? Math.PI / 4 : -Math.PI / 4),
        Q = [];
      for (let k = 0; k < 3; k++) {
        Q.push(part(bx(9, 0.06, 0.32), WOOD, 0, 0.45 + k * 0.42, s * k * 0.6) /* the seat plank */);
        Q.push(part(bx(9, 0.04, 0.26), DWOOD, 0, 0.2 + k * 0.42, s * (k * 0.6 - 0.25)) /* the footboard */);
      }
      for (const x of [-4.4, 0, 4.4])
        for (let k = 0; k < 3; k++) Q.push(part(bx(0.1, 0.45 + k * 0.42, 0.1), DWOOD, x, (0.45 + k * 0.42) / 2, s * k * 0.6), part(bx(0.1, 0.2 + k * 0.42, 0.1), DWOOD, x, (0.2 + k * 0.42) / 2, s * (k * 0.6 - 0.25)) /* the footboards' posts */);
      P.push(...Q.map((q) => ({ ...q, m: new GX.M4().multiplyMatrices(T, q.m) })));
      /* the bench for each side */
      {
        const ry = s * Math.PI / 4,
          ux = Math.cos(ry),
          uz = -Math.sin(ry) /* the bench's length, as its turn lays it */;
        P.push(part(bx(5, 0.06, 0.35), WOOD, 7, 0.45, s * 9.5, 0, ry, 0));
        for (const k of [-2.1, 2.1]) P.push(part(bx(0.08, 0.45, 0.3), DWOOD, 7 + ux * k, 0.225, s * 9.5 + uz * k, 0, ry, 0));
      }
    }
    /* a pick-up game: the pitcher, the catcher and the batter, the infield, three in the outfield, a few watching */
    P.push(...crew(18.2, 0, Math.PI, 'stand', 0), ...crew(-1.2, 0, 0, 'kneel', 1), ...crew(0, -0.9, Math.PI / 2, 'stand', 2));
    P.push(...crew(d + 1.5, -d + 2, Math.PI, 'stand', 3), ...crew(2 * d - 3, -6, Math.PI, 'stand', 0), ...crew(2 * d - 3, 6, Math.PI, 'stand', 1), ...crew(d + 1.5, d - 2, Math.PI, 'stand', 2));
    P.push(...crew(70, -32, Math.PI, 'stand', 3), ...crew(78, 0, Math.PI, 'stand', 0), ...crew(70, 32, Math.PI, 'stand', 1));
    P.push(...crew(5, -12, Math.PI / 2, 'stand', 2), ...crew(6.2, -12.6, Math.PI / 2, 'stand', 3), ...crew(6, 12, -Math.PI / 2, 'stand', 0));
    return P;
  });
  MODELS.add('us-beer-garden', () => {
    const P = [],
      W = 14,
      Dp = 10,
      H = 2.6;
    /* the shade: eight posts, the purlins, the palm-frond thatch sloping off to both sides */
    for (const x of [-W / 2, -W / 6, W / 6, W / 2]) for (const z of [-Dp / 2, Dp / 2]) P.push(part(cyl(0.09, 0.11, H, 6), DWOOD, x, H / 2, z));
    for (const z of [-Dp / 2, 0, Dp / 2]) P.push(part(bx(W + 0.4, 0.14, 0.14), DWOOD, 0, z ? H : H + 0.9, z));
    for (const x of [-W / 2, -W / 6, W / 6, W / 2]) P.push(part(cyl(0.07, 0.07, 0.9, 6), DWOOD, x, H + 0.45, 0));
    for (const s of [1, -1]) {
      const L = Math.hypot(Dp / 2 + 0.6, 1.0),
        a = Math.atan2(1.0, Dp / 2 + 0.6);
      P.push(part(bx(W + 1.2, 0.18, L), THATCH, 0, H + 0.45, (s * (Dp / 2 + 0.6)) / 2, s * a, 0, 0));
      /* the fronds' ragged edge along the eaves */
      for (let x = -W / 2 - 0.4; x <= W / 2 + 0.4; x += 0.6) P.push(part(bx(0.5, 0.4, 0.08), THATCH, x, H - 0.1, s * (Dp / 2 + 0.6), s * 0.3, 0, 0));
    }
    /* the tables and their benches, plank, two by two */
    for (const x of [-3.6, 3.6])
      for (const z of [-2.2, 2.2]) {
        P.push(part(bx(2.4, 0.06, 0.8), WOOD, x, 0.76, z));
        for (const dx of [-1, 1]) P.push(part(bx(0.08, 0.73, 0.7), DWOOD, x + dx * 1.0, 0.365, z));
        for (const s of [1, -1]) P.push(part(bx(2.4, 0.05, 0.3), WOOD, x, 0.45, z + s * 0.65), part(bx(0.08, 0.43, 0.28), DWOOD, x - 0.9, 0.215, z + s * 0.65), part(bx(0.08, 0.43, 0.28), DWOOD, x + 0.9, 0.215, z + s * 0.65));
        /* the cans on the table */
        for (let k = 0; k < 4; k++) P.push(part(cyl(0.035, 0.035, 0.12, 8), CAN, x - 0.8 + k * 0.5, 0.85, z + (k % 2 ? 0.2 : -0.2)));
      }
    /* the bar: the counter, its shelf, the beer cases stacked behind */
    P.push(part(bx(1.0, 1.1, 5.0), WOOD, -W / 2 + 1.3, 0.55, 0), part(bx(1.2, 0.06, 5.2), DWOOD, -W / 2 + 1.3, 1.13, 0));
    for (let i = 0; i < 6; i++) for (let k = 0; k < 2 + (i % 2); k++) P.push(part(bx(0.5, 0.3, 0.35), CRATE, -W / 2 + 0.35, 0.15 + k * 0.31, -2 + i * 0.8));
    for (let k = 0; k < 6; k++) P.push(part(cyl(0.035, 0.035, 0.12, 8), CAN, -W / 2 + 1.3, 1.22, -1.5 + k * 0.6));
    /* the sailors: two behind the bar, some at the tables and the bar */
    P.push(...crew(-W / 2 + 0.6, -1, 0, 'stand', 0), ...crew(-W / 2 + 2.3, 0.8, Math.PI, 'stand', 1), ...crew(-W / 2 + 2.3, -0.4, Math.PI, 'stand', 2));
    P.push(...crew(-3.6, -3.2, Math.PI / 2, 'stand', 3), ...crew(3.6, 1.2, -Math.PI / 2, 'stand', 0), ...crew(4.6, 3.2, Math.PI, 'stand', 1), ...crew(-2.4, 3.3, 0, 'stand', 2));
    return P;
  });
})();
