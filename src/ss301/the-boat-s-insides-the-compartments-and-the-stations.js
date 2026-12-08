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
    GREEN = 0x3e8a4a;
  const { part, bx, cyl } = GX;
  const P = [];
  /* a compartment: the hull's inside from x0 to x1 (a tube of radius r on axis y0), the deck, the bulkheads at both ends with their
     oval doors (drawn dark), the overhead's lamps */
  const room = (x0, x1, r, y0, deck) => {
    const L = x1 - x0,
      tube = new THREE.CylinderGeometry(r, r, L, 20, 1, true);
    P.push(part(tube, PAINT, (x0 + x1) / 2, y0, 0, 0, 0, Math.PI / 2));
    const w = 2 * Math.sqrt(Math.max(0.1, r * r - (deck - y0) * (deck - y0)));
    P.push(part(bx(L, 0.06, w), LINO, (x0 + x1) / 2, deck, 0));
    for (const x of [x0, x1]) {
      P.push(part(cyl(r, r, 0.05, 20), PAINT, x, y0, 0, 0, 0, Math.PI / 2));
      P.push(part(cyl(0.42, 0.42, 0.07, 14), 0x2a2e2c, x + (x === x0 ? 0.03 : -0.03), deck + 0.95, 0, 0, 0, Math.PI / 2, 1, 1, 1.45) /* the door */);
    }
    for (let x = x0 + 1.2; x < x1 - 0.6; x += 2.4) P.push(part(cyl(0.12, 0.12, 0.08, 10), 0xfff4d8, x, y0 + r - 0.05, 0));
    /* the frames, every 2 ft as the plates show, drawn every 4 */
    for (let x = x0 + 0.6; x < x1; x += 1.22) P.push(part(new THREE.TorusGeometry(r - 0.03, 0.035, 4, 20), 0xc8c6b8, x, y0, 0, 0, Math.PI / 2, 0));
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
  /* ---- the control room, 172 to 196 ft: the diving station on the port side ---- */
  const C0 = F(170),
    C1 = F(198);
  room(C0, C1, R, AX, DECK);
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
  for (let i = 0; i < 6; i++) P.push(part(bx(0.04, 0.04, 0.5), MACH, F(183), DECK + 0.3 + i * 0.4, 0));
  P.push(part(bx(0.05, 2.4, 0.05), MACH, F(183), DECK + 1.2, -0.25));
  P.push(part(bx(0.05, 2.4, 0.05), MACH, F(183), DECK + 1.2, 0.25));
  /* ---- the conning tower, 182 to 198 ft, an 8 ft tube over the control room (R2's attack centre) ---- */
  const CTA = 1.9,
    CTD = CTA - 1.0;
  room(F(182), F(197.5), 1.22, CTA, CTD);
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
  room(M0, M1, R * 0.98, AX, DECK);
  P.push(part(bx(3.6, 1.7, 1.0), 0x5d6a62, F(49), DECK + 0.85, -0.5) /* the cubicle */);
  for (let i = 0; i < 6; i++) P.push(part(bx(0.05, 0.5, 0.05), BLACK, F(49) - 1.4 + i * 0.56, DECK + 1.9, -0.05, 0.35, 0, 0) /* its levers */);
  for (let i = 0; i < 8; i++) gauge(F(49) - 1.5 + i * 0.43, DECK + 1.45, 0.03, 0.12, -1) /* the ammeters and voltmeters */;
  for (let i = 0; i < 2; i++) gauge(F(43) + i * 0.8, DECK + 1.9, 1.9, 0.16, 1) /* the telegraph repeaters */;
  /* ---- the forward torpedo room, 250 to 283 ft: six tubes in two columns (R2) ---- */
  const T0 = F(250),
    T1 = F(283);
  room(T0, T1, R * 0.95, AX, DECK);
  for (let i = 0; i < 3; i++)
    for (const z of [-0.62, 0.62]) {
      P.push(part(cyl(0.33, 0.33, 0.15, 16), BRASS, T1 - 0.1, AX - 0.9 + i * 0.85, z, 0, 0, Math.PI / 2) /* the tube's breech door */);
      P.push(part(cyl(0.29, 0.29, 0.17, 16), 0x7a7c74, T1 - 0.1, AX - 0.9 + i * 0.85, z, 0, 0, Math.PI / 2));
    }
  for (const z of [-1.4, 1.4]) P.push(part(cyl(0.27, 0.27, 6.3, 12), 0x5a6260, T1 - 4.2, DECK + 0.45, z, 0, 0, Math.PI / 2) /* the reloads on their skids */);
  /* ---- the after torpedo room, 20 to 52 ft: four tubes ---- */
  const A0 = F(14),
    A1 = F(38);
  room(A0, A1, R * 0.9, AX, DECK);
  for (let i = 0; i < 2; i++)
    for (const z of [-0.55, 0.55]) {
      P.push(part(cyl(0.33, 0.33, 0.15, 16), BRASS, A0 + 0.1, AX - 0.6 + i * 0.85, z, 0, 0, Math.PI / 2));
      P.push(part(cyl(0.29, 0.29, 0.17, 16), 0x7a7c74, A0 + 0.1, AX - 0.6 + i * 0.85, z, 0, 0, Math.PI / 2));
    }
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
    /* the inside, built once and carried by her hull */
    build(hull) {
      if (mesh) return mesh;
      const a = new GX.Acc();
      a.add(P, new GX.M4());
      mesh = new THREE.Mesh(a.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      mesh.layers.set(1);
      hull.add(mesh);
      return mesh;
    },
    mesh: () => mesh,
  };
})();
