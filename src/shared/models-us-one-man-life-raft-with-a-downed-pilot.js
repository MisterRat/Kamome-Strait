/* ---------- A ONE-MAN LIFE RAFT WITH A DOWNED PILOT (the AAF's AN-R-2 type, from the fighter pilot's seat pack) ----------
   A single yellow flotation tube round a fabric floor, about 6 ft long inflated (1.8 m; 0.95 m across), the CO2 bottle on its side,
   the sea anchor's line over the bow, the man sitting in it with his legs along it (PCEM.crew, seated). Yellow, as the rafts were,
   to be seen from the air and the sea. For the submarine's lifeguard mission. Bow toward +x, the sea at y = 0. */
(() => {
  const { part, cyl } = GX,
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
      P.push(GX.rod([0.9, 0.18, 0], [2.4, -0.05, 0], 0.008, 0x3a3226) /* the sea anchor's line */);
      if (typeof PCEM !== 'undefined' && PCEM.crew) P.push(...PCEM.crew(-0.35, -0.42, 0, 0, 'sit'));
      return P;
    },
    { kind: 'boat', title: 'One-man life raft (AN-R-2 type) with a downed pilot' },
  );
})();
