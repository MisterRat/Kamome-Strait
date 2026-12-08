/* ---------- AN ALOE-CLASS NET LAYING SHIP: THE GATE VESSEL AT A NET ----------
   USS Aloe (AN-6) and her 31 sisters (DANFS, NavSource, Wikipedia: 163 ft 2 in (49.73 m) overall, 30 ft 6 in (9.3 m) beam, 11 ft 8 in
   (3.56 m) draught; one 3"/50 forward of the bridge; diesel-electric, 12.5 knots). Their mark: the bow appliance, two tall horns over
   the stem carrying the sheaves the nets ran over; a low well deck forward, the deckhouse and bridge amidships, a pole mast with a
   heavy boom for the net gear, a short stack aft. Navy grey (Measure 21's navy blue in the forward areas; grey at a rear base), black
   boot-top. Bow toward +x, the waterline at y = 0. At a harbour net she lies at the gate and hauls it open and shut. */
(() => {
  const { part, bx, cyl } = GX,
    L = 49.73,
    B = 9.3 / 2,
    T = 3.56,
    GRY = 0x7c858b,
    DK = 0x4b5257,
    BOOT = 0x232527,
    DECK = 0x5b5f5c;
  /* the half-beam along her (t: 0 the stern, 1 the bow) and the deck's height (the sheer) */
  const hb = (t) => B * (t < 0.12 ? 0.62 + (t / 0.12) * 0.38 : t > 0.6 ? Math.max(0.04, 1 - ((t - 0.6) / 0.4) ** 1.7) : 1),
    dh = (t) => 2.3 + 1.6 * Math.max(0, (t - 0.65) / 0.35) ** 2 + 0.3 * Math.max(0, (0.15 - t) / 0.15);
  /* the hull: sections from the deck edge down round the bilge to the keel, both sides, as one surface */
  const hull = () => {
    const NS = 30,
      NM = 12,
      pos = [],
      idx = [];
    for (let i = 0; i <= NS; i++) {
      const t = i / NS,
        x = (t - 0.5) * L,
        b = hb(t),
        d = dh(t),
        k = -T * (t > 0.9 ? 1 - (t - 0.9) * 6 : 1);
      for (let j = 0; j <= NM; j++) {
        const a = (j / NM) * Math.PI /* port deck edge, round the keel, to the starboard deck edge */,
          s = Math.cos(a),
          c = Math.sin(a);
        pos.push(x, d + (k - d) * Math.pow(c, 0.45), -s * b * (1 - 0.15 * Math.pow(c, 3)));
      }
    }
    for (let i = 0; i < NS; i++)
      for (let j = 0; j < NM; j++) {
        const a = i * (NM + 1) + j,
          b2 = a + NM + 1;
        idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  MODELS.add(
    'us-an-aloe',
    (o) => {
      o = o || {};
      const P = [part(hull(), GRY, 0, 0, 0)];
      P.push(part(hull(), BOOT, 0, -0.01, 0, 0, 0, 0, 1.004, 0.36, 1.01) /* the boot-top and bottom, below the waterline */);
      /* the deck: the plan's outline at the deck's height, in strips along her */
      for (let i = 0; i < 20; i++) {
        const t = (i + 0.5) / 20,
          w = hb(t) * 2 - 0.2;
        if (w > 0.3) P.push(part(bx(L / 20 + 0.05, 0.08, w), DECK, (t - 0.5) * L, dh(t) - 0.02, 0));
      }
      /* the deckhouse and bridge amidships, the pilothouse on it */
      P.push(part(bx(13, 2.4, 6.6), GRY, -1.5, dh(0.47) + 1.2, 0));
      P.push(part(bx(5.2, 2.2, 5.4), GRY, 1.8, dh(0.5) + 3.5, 0));
      P.push(part(bx(5.3, 0.25, 5.6), DK, 1.8, dh(0.5) + 4.7, 0));
      for (const z of [-1.6, 0, 1.6]) P.push(part(bx(0.06, 0.55, 1.1), 0x2a3034, 4.42, dh(0.5) + 3.8, z) /* the bridge windows */);
      /* the short stack aft of the house */
      P.push(part(cyl(0.65, 0.75, 3.2, 12), DK, -7.8, dh(0.34) + 2.4 + 1.6, 0));
      /* the pole mast and its net boom, forward of the house */
      P.push(part(cyl(0.18, 0.25, 15, 10), DK, 6.2, dh(0.62) + 7.5, 0));
      if (!o.far) P.push(GX.rod([6.2, dh(0.62) + 1.5, 0], [14.5, dh(0.62) + 6.5, 0], 0.14, DK) /* the boom, topped up */);
      /* the 3"/50 on the forecastle */
      P.push(part(cyl(0.4, 0.5, 0.8, 12), DK, 10.5, dh(0.71) + 0.4, 0));
      P.push(part(cyl(0.06, 0.08, 3.6, 8), DK, 12.4, dh(0.71) + 1.0, 0, 0, 0, -Math.PI / 2 + 0.1));
      /* THE BOW APPLIANCE: two horns over the stem with the sheaves between their heads */
      const xs = L / 2 - 2.2,
        yb = dh(0.96);
      for (const s of [-1, 1]) P.push(GX.rod([xs - 2.6, yb, s * 1.3], [xs + 1.4, yb + 6.2, s * 0.9], 0.22, DK) /* the horn */);
      P.push(part(cyl(0.1, 0.1, 2.0, 8), DK, xs + 1.4, yb + 6.2, 0, Math.PI / 2, 0, 0) /* the crosshead */);
      for (const s of [-0.45, 0.45]) P.push(part(cyl(0.45, 0.45, 0.18, 16), 0x3a3f43, xs + 1.6, yb + 6.0, s, Math.PI / 2, 0, 0) /* the sheaves */);
      return P;
    },
    { kind: 'ship', title: 'USS Aloe-class net laying ship (AN), the gate vessel' },
  );
})();
