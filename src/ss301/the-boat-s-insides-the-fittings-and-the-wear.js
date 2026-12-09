/* =====================================================================================================================
   RONCADOR'S INSIDES: THE FITTINGS (and, through the shared weathering's 'inside' kind, the wear of a war patrol on all of it).
   What every compartment has, from the museum boats' photographs (Pampanito, Bowfin, Cod), laid out in outline:
     the pipe runs' hangers to the hull, every other frame, and their valves' handwheels hanging under them;
     the ventilation supply trunk along the overhead to starboard, its diffusers;
     junction boxes on the hull's sides with their conduit running up to the overhead, the lamps' wire guards;
     at every watertight door: the battle lantern and the sound-powered telephone box beside it, a CO2 extinguisher low by it, the
     bulkhead's ventilation flapper valve high up, and a name plate over it with the compartment beyond;
   and what each has of its own: the torpedo rooms' bunks over the reloads and their loading rails overhead, the tube gauges; the
   engines' lube oil lines and the chain falls' rails over them; the control room's IC switchboard and the hydraulic accumulator;
   the after battery's battery well hatches in the deck, the mess tables' mugs, the berthing's lockers and the gear hung on them.
   ===================================================================================================================== */
{
  const { part, bx, cyl } = GX,
    P = SUBIN.P,
    F = SUBIN.F,
    R = SUBIN.R,
    AX = SUBIN.AX,
    D = SUBIN.DECK,
    XL = SUBIN.XL;
  const RED = 0xa33a30,
    BRASS = 0xb08a3c,
    BLACK = 0x1d1f20,
    MACH = 0x6c7a70,
    GREY = 0x8a8e88,
    WHITE = 0xd9d8cc,
    YEL = 0xc9a43a,
    LENS = 0xf2ecd0;
  /* the compartments: [from, to (feet from her stern), the hull's inside radius, what it is] */
  const C = [
    [14, 38, R * 0.9, 'atr'],
    [38, 60, R * 0.98, 'man'],
    [60, 94, R, 'er'],
    [94, 128, R, 'er'],
    [128, 170, R, 'ab'],
    [170, 198, R, 'cr'],
    [198, 250, R, 'fb'],
    [250, 283, R * 0.95, 'ftr'],
  ];
  const hw = (r, y) => Math.sqrt(Math.max(0, r * r - (y - AX) * (y - AX))) /* the hull's half-width at height y */;
  /* the pipe runs as the compartments lay them: [angle from the top, radius, colour] (THE BOAT'S INSIDES, room()) */
  const RUNS = [[0.55, 0.05], [-0.55, 0.045], [0.85, 0.035], [-0.85, 0.06], [1.25, 0.03]];
  for (const [f0, f1, r, kind] of C) {
    const x0 = F(f0),
      x1 = F(f1),
      clear = (x) => kind !== 'cr' || x < XL - 0.9 || x > XL + 0.3 /* the hatch to the conning tower */;
    /* the hangers, every other frame, from each pipe to the hull */
    for (let x = x0 + 0.6; x < x1 - 0.2; x += 2.44)
      for (const [th, rad] of RUNS) {
        const a = r - 0.12 - rad,
          m = (a + r) / 2;
        P.push(part(bx(0.035, r - a + 0.02, 0.05), GREY, x, AX + m * Math.cos(th), m * Math.sin(th), th, 0, 0));
      }
    /* the valves on the pipes, staggered, their handwheels hanging under them */
    let k = 0;
    for (let x = x0 + 1.8; x < x1 - 0.8; x += 3.1, k++) {
      const [th, rad] = RUNS[k % 4],
        a = r - 0.12 - rad,
        y = AX + a * Math.cos(th),
        z = a * Math.sin(th);
      if (!clear(x)) continue;
      P.push(part(cyl(rad + 0.03, rad + 0.03, 0.14, 10), k % 2 ? BRASS : MACH, x, y, z, 0, 0, Math.PI / 2) /* the valve's body */);
      P.push(part(cyl(0.012, 0.012, 0.16, 6), MACH, x, y - rad - 0.08, z) /* its stem */);
      P.push(part(new THREE.TorusGeometry(0.075, 0.013, 4, 14), k % 3 ? RED : BLACK, x, y - rad - 0.16, z, Math.PI / 2, 0, 0) /* its handwheel */);
    }
    /* the ventilation supply trunk to starboard of the overhead, a diffuser under it every 3 m */
    const ta = 0.24,
      tr = r - 0.27,
      ty = AX + tr * Math.cos(ta),
      tz = tr * Math.sin(ta);
    const segs = kind === 'cr' ? [[x0, XL - 0.9], [XL + 0.3, x1]] : [[x0, x1]];
    for (const [a, b] of segs) {
      P.push(part(bx(b - a - 0.1, 0.2, 0.34), GREY, (a + b) / 2, ty, tz));
      for (let x = a + 1.4; x < b - 0.6; x += 3.0) P.push(part(bx(0.28, 0.06, 0.22), BLACK, x, ty - 0.12, tz), part(bx(0.3, 0.02, 0.02), GREY, x, ty - 0.155, tz));
    }
    /* the hangers of the trunk, up to the hull */
    for (const [a, b] of segs) for (let x = a + 0.6; x < b - 0.3; x += 2.44) P.push(part(bx(0.04, r - tr - 0.08, 0.04), GREY, x, AX + (tr + 0.1 + (r - tr - 0.08) / 2) * Math.cos(ta), (tr + 0.1 + (r - tr - 0.08) / 2) * Math.sin(ta), ta, 0, 0));
    /* the lamps' wire guards */
    if (kind !== 'er') for (let x = x0 + 1.2; x < x1 - 0.6; x += 2.4) if (clear(x)) P.push(part(new THREE.TorusGeometry(0.125, 0.008, 3, 12), BLACK, x, AX + r - 0.095, 0, Math.PI / 2, 0, 0), part(bx(0.25, 0.008, 0.008), BLACK, x, AX + r - 0.095, 0));
    /* junction boxes on the hull's sides, alternately, their conduit up to the overhead */
    let s = 1;
    for (let x = x0 + 2.0; x < x1 - 1.0; x += 3.7, s = -s) {
      if (kind === 'fb' || (kind === 'cr' && s < 0) || kind === 'man') continue /* behind the joiner work; the diving station's boards */;
      const y = D + 1.75,
        z = s * (hw(r, y) - 0.06),
        y2 = AX + r * 0.82,
        z2 = s * (hw(r, y2) - 0.06);
      P.push(part(bx(0.24, 0.3, 0.12), 0x5d6a62, x, y, z), part(bx(0.1, 0.06, 0.02), BLACK, x, y + 0.05, z - s * 0.065));
      P.push(GX.rod([x, y + 0.15, z + s * 0.01], [x, y2, z2], 0.018, GREY));
    }
  }
  /* at every watertight door (both faces): the battle lantern, the telephone box, the flapper valve high up, the name plate over the
     door; a CO2 extinguisher on the aft face of each, low */
  const NAME = { 38: ['AFTER TORPEDO ROOM', 'MANEUVERING ROOM'], 60: ['MANEUVERING ROOM', 'AFTER ENGINE ROOM'], 94: ['AFTER ENGINE ROOM', 'FORWARD ENGINE ROOM'], 128: ['FORWARD ENGINE ROOM', 'AFTER BATTERY - CREW'], 170: ['AFTER BATTERY - CREW', 'CONTROL ROOM'], 198: ['CONTROL ROOM', 'FORWARD BATTERY - OFFICERS'], 250: ['FORWARD BATTERY - OFFICERS', 'FORWARD TORPEDO ROOM'] };
  for (const ft of [38, 60, 94, 128, 170, 198, 250]) {
    const xb = F(ft);
    for (const sg of [-1, 1]) {
      const x = xb + sg * 0.06 /* -1: on its aft face, +1: its forward face */;
      P.push(part(bx(0.12, 0.16, 0.2), YEL, x, D + 1.9, -0.78), part(cyl(0.065, 0.065, 0.05, 12), LENS, x + sg * 0.07, D + 1.9, -0.78, 0, 0, Math.PI / 2) /* the battle lantern */);
      P.push(part(bx(0.1, 0.32, 0.22), 0x5a645e, x - sg * 0.01, D + 1.35, -0.8), part(cyl(0.02, 0.02, 0.18, 6), BLACK, x + sg * 0.05, D + 1.4, -0.8) /* the telephone and its handset */);
      P.push(part(cyl(0.16, 0.16, 0.12, 14), GREY, x, D + 2.55, 0.55, 0, 0, Math.PI / 2), part(new THREE.TorusGeometry(0.06, 0.012, 4, 12), RED, x + sg * 0.08, D + 2.55, 0.55, 0, Math.PI / 2, 0) /* the flapper valve */);
      /* the plate faces the compartment it hangs in, and names the one through the door */
      SUBIN.PLATES.push({ text: NAME[ft][sg < 0 ? 1 : 0], x: xb + sg * 0.045, y: D + 1.93, z: 0, ry: sg < 0 ? -Math.PI / 2 : Math.PI / 2 });
    }
    P.push(part(cyl(0.075, 0.075, 0.5, 12), RED, xb - 0.08, D + 0.28, -1.0), part(cyl(0.02, 0.02, 0.1, 6), BLACK, xb - 0.08, D + 0.58, -1.0), part(bx(0.12, 0.03, 0.03), BLACK, xb - 0.08, D + 0.63, -0.97) /* the CO2 extinguisher */);
  }
  /* a rail overhead (an I-beam) from x0 to x1 at height y, z across, hung from the hull (radius r) at its ends and middle */
  const rail = (a, b, y, z, r) => {
    P.push(part(bx(b - a, 0.14, 0.07), MACH, (a + b) / 2, y, z), part(bx(b - a, 0.02, 0.16), MACH, (a + b) / 2, y - 0.07, z));
    const yh = AX + Math.sqrt(r * r - z * z);
    for (const t of [0.08, 0.5, 0.92]) P.push(part(bx(0.04, yh - y, 0.04), MACH, a + (b - a) * t, (y + yh) / 2, z));
  };
  /* the torpedo rooms: bunks over the reloads (and along the after room's sides), the loading rails overhead, the tubes' gauges */
  for (const [f0, f1, n, rr, xt, gy] of [[262, 280, 3, R * 0.95, F(283), AX + 0.45], [17, 34, 2, R * 0.9, F(14), AX + 0.85]]) {
    for (const sg of [-1, 1]) {
      for (let i = 0; i < n; i++) SUBIN.bunks(F(f0) + 1.0 + i * 2.05, sg * 1.38, 1, 1.25);
      rail(F(f0), F(f1), AX + rr - 0.6, sg * 0.75, rr);
    }
    const fw = xt > 0 ? -1 : 1;
    for (let i = 0; i < 3; i++) P.push(part(cyl(0.09, 0.09, 0.05, 14), BRASS, xt + fw * 0.03, gy, -0.18 + i * 0.18, 0, 0, Math.PI / 2), part(cyl(0.077, 0.077, 0.02, 14), LENS, xt + fw * 0.06, gy, -0.18 + i * 0.18, 0, 0, Math.PI / 2), part(bx(0.01, 0.06, 0.012), BLACK, xt + fw * 0.072, gy + 0.015, -0.18 + i * 0.18, i * 0.8, 0, 0));
  }
  /* the engine rooms: the lube oil lines along the engines' feet, the chain falls' rails over them */
  for (const x0 of [F(60), F(94)])
    for (const sg of [-1, 1]) {
      P.push(part(cyl(0.035, 0.035, 6.0, 8), 0x8a6a3a, x0 + 5.35, D + 0.36, sg * 0.69, 0, 0, Math.PI / 2), part(cyl(0.025, 0.025, 6.0, 8), BRASS, x0 + 5.35, D + 0.5, sg * 0.7, 0, 0, Math.PI / 2));
      rail(x0 + 1.5, x0 + 8.5, AX + R - 0.85, sg * 1.2, R) /* the chain falls' rail over the engine */;
    }
  /* the control room: the IC switchboard aft on the port side, its meters and switches; the hydraulic accumulator by it */
  {
    const x = F(173),
      z = -(hw(R, D + 1.2) - 0.2);
    P.push(part(bx(1.5, 1.5, 0.3), 0x4a5650, x, D + 1.05, z));
    for (let i = 0; i < 6; i++) SUBIN.gauge(x - 0.6 + i * 0.24, D + 1.55, z + 0.16, 0.07, -1);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) P.push(part(bx(0.04, 0.07, 0.04), BLACK, x - 0.6 + j * 0.2, D + 0.7 + i * 0.2, z + 0.17));
    P.push(part(cyl(0.2, 0.2, 1.6, 14), GREY, F(176.5), D + 0.85, -1.75), part(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), GREY, F(176.5), D + 1.65, -1.75));
  }
  /* the after battery: the battery well hatches in the deck, mugs on the mess tables, lockers and gear hung by the bunks */
  for (const ft of [137, 152, 164]) {
    const x = F(ft);
    for (const [w, d, dx, dz] of [[1.0, 0.03, 0, 0.42], [1.0, 0.03, 0, -0.42], [0.03, 0.84, 0.5, 0], [0.03, 0.84, -0.5, 0]]) P.push(part(bx(w, 0.012, d), BLACK, x + dx, D + 0.035, dz));
    P.push(part(bx(0.14, 0.015, 0.04), GREY, x + 0.3, D + 0.04, 0.2) /* its lifting ring */);
  }
  for (const sg of [-1, 1])
    for (const ft of [149, 155])
      for (let i = 0; i < 4; i++) P.push(part(cyl(0.04, 0.035, 0.09, 8), i % 2 ? WHITE : 0xc8c0a8, F(ft) - 0.6 + i * 0.4, D + 0.83, sg * (1.3 + (i % 2 ? 0.18 : -0.2))));
  for (const sg of [-1, 1]) {
    for (const ft of [129.3, 145.2]) P.push(part(bx(0.5, 1.7, 0.55), 0x7a7e76, F(ft), D + 0.85, sg * 1.6) /* the lockers at the tiers' ends */);
    P.push(part(bx(0.22, 0.48, 0.06), sg > 0 ? 0x4f5a46 : 0x2e3440, F(129.3) - 0.08, D + 1.25, sg * 1.295) /* a foul-weather jacket hung on one */, part(bx(0.28, 0.34, 0.12), 0x6a6250, F(145.2) + 0.05, D + 1.2, sg * 1.265) /* a ditty bag on the other */);
  }
}
