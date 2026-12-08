/* ---------- LCR(S): THE NAVY'S SMALL RUBBER LANDING CRAFT, WITH A PARTY PADDLING ----------
   Landing Craft, Rubber (Small): 12 ft x 6 ft (3.66 x 1.83 m), seven men, carried deflated in a submarine's casing and inflated on deck
   for landing parties (the Marine raiders off Makin from Argonaut and Nautilus used the larger LCR(L)). A dark grey-black tube round a
   floor, its bow rounded up a little; the men sitting on the tubes, three a side and the coxswain aft, paddling. Bow toward +x, the sea
   at y = 0. For the submarine's landing party mission. */
(() => {
  const { part, cyl, bx } = GX,
    RUB = 0x2b2d2c,
    FLR = 0x1f201f,
    UNI = 0x46503a /* the raiders' green */,
    SKIN = 0x8a6a50 /* faces blackened for the night */,
    PAD = 0x5a4632;
  MODELS.add(
    'us-lcrs',
    () => {
      const P = [];
      /* the tube: a torus stretched to 3.66 x 1.83 m, 0.42 m thick */
      P.push(part(new THREE.TorusGeometry(0.71, 0.21, 8, 28), RUB, 0, 0.18, 0, Math.PI / 2, 0, 0, 1.98, 0.99, 1));
      P.push(part(cyl(0.71, 0.71, 0.03, 24), FLR, 0, 0.02, 0, 0, 0, 0, 1.98, 1, 0.99) /* the floor */);
      /* the men on the tubes: a body, a head in a soft cap, a paddle angled into the water */
      const man = (x, z, k) => {
        P.push(part(bx(0.26, 0.5, 0.3), UNI, x, 0.6, z, 0, 0, 0.1));
        P.push(part(new THREE.SphereGeometry(0.1, 8, 6), SKIN, x - 0.02, 0.95, z));
        P.push(part(new THREE.SphereGeometry(0.105, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), UNI, x - 0.02, 0.97, z));
        P.push(GX.rod([x + 0.1, 0.82, z * 0.85], [x - 0.15, -0.28, z + k * 0.22], 0.02, PAD) /* the paddle's shaft, dipping close alongside */);
        /* his arms: the upper hand on the paddle's grip, the lower a third of the way down its shaft */
        P.push(GX.rod([x + 0.02, 0.78, z * 0.9], [x + 0.1, 0.82, z * 0.85], 0.04, UNI));
        P.push(GX.rod([x + 0.02, 0.74, z * 1.04], [x + 0.02, 0.45, z * 0.85 + (z + k * 0.22 - z * 0.85) * 0.33], 0.04, UNI));
        P.push(part(bx(0.12, 0.3, 0.03), PAD, x - 0.16, -0.4, z + k * 0.22, 0, Math.PI / 2, 0) /* its blade on the shaft's end, in the water */);
      };
      for (const x of [0.9, 0.1, -0.7]) for (const k of [-1, 1]) man(x, k * 0.72, k);
      man(-1.45, 0, 1) /* the coxswain aft, steering */;
      return P;
    },
    { kind: 'boat', title: 'LCR(S) rubber landing boat with a landing party' },
  );
})();
