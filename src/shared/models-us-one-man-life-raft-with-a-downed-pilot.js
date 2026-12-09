/* ---------- A ONE-MAN LIFE RAFT WITH A DOWNED PILOT (the AAF's AN-R-2 type, from the fighter pilot's seat pack) ----------
   A single yellow flotation tube round a fabric floor, about 6 ft long inflated (1.8 m; 0.95 m across), the CO2 bottle on its side,
   the sea anchor's line over the bow, the pilot sitting on its floor with his legs along it (flight suit, the yellow Mae West,
   leather helmet and goggles). Yellow, as the rafts were,
   to be seen from the air and the sea. For the submarine's lifeguard mission. Bow toward +x, the sea at y = 0. */
(() => {
  const { part, cyl, bx } = GX,
    YEL = 0xd3a823,
    FLR = 0x8f7420;
  MODELS.add(
    'us-raft',
    () => {
      const P = [];
      /* the tube: a torus stretched to 1.8 x 0.95 m, its tube 0.26 m thick */
      P.push(part(new THREE.TorusGeometry(0.42, 0.13, 8, 24), YEL, 0, 0.1, 0, Math.PI / 2, 0, 0, 1.64, 0.86, 1));
      P.push(part(cyl(0.42, 0.42, 0.02, 20), FLR, 0, 0.0, 0, 0, 0, 0, 1.64, 1, 0.86) /* the floor */);
      P.push(part(cyl(0.035, 0.035, 0.3, 8), 0x5b6268, -0.3, 0.12, 0.42, 0, 0, Math.PI / 2) /* the CO2 bottle */);
      P.push(GX.rod([0.9, 0.16, 0], [1.05, -0.25, 0], 0.008, 0x3a3226) /* the sea anchor's line, over the bow into the water */);
      /* the pilot, sitting on the floor with his legs along the raft: flight suit, the yellow Mae West, leather helmet and goggles */
      const SUIT = 0x6b5d3d,
        MW = 0xd8b23a,
        SKIN = 0xc48e68,
        LTH = 0x4a3322,
        BOOT = 0x241c16;
      for (const z of [-0.1, 0.1]) {
        P.push(part(bx(0.78, 0.13, 0.13), SUIT, 0.05, 0.09, z) /* the legs, along the floor */);
        P.push(part(bx(0.12, 0.16, 0.12), BOOT, 0.48, 0.12, z));
      }
      P.push(part(bx(0.3, 0.16, 0.36), SUIT, -0.42, 0.09, 0) /* his seat */);
      P.push(part(bx(0.24, 0.52, 0.38), SUIT, -0.44, 0.42, 0, 0, 0, 0.12) /* the torso, leaning back a little */);
      P.push(part(bx(0.12, 0.34, 0.4), MW, -0.3, 0.46, 0, 0, 0, 0.12) /* the Mae West */);
      /* his arms from the shoulders, the hands resting on the side tubes, the elbows out and back */
      for (const k of [-1, 1]) P.push(...GX.arm([-0.47, 0.62, k * 0.21], [-0.28, 0.25, k * 0.4], 0.29, 0.27, [-0.4, 0.2, k], SUIT, SKIN, 0.042));
      P.push(part(cyl(0.05, 0.055, 0.12, 8), SKIN, -0.47, 0.71, 0) /* the neck */);
      P.push(part(new THREE.SphereGeometry(0.11, 10, 8), SKIN, -0.48, 0.8, 0) /* the head */);
      P.push(part(new THREE.SphereGeometry(0.118, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), LTH, -0.49, 0.81, 0) /* the leather helmet */);
      P.push(part(bx(0.04, 0.05, 0.2), 0x2a2e31, -0.39, 0.86, 0) /* the goggles, pushed up */);
      return P;
    },
    { kind: 'boat', title: 'One-man life raft (AN-R-2 type) with a downed pilot' },
  );
})();
