/* WHERE A SHIP WENT DOWN (the user's, 2026-12-12: "a game session is a permanent state: whatever the player destroys stays that way until
   a new mission starts"). A ship that sinks (VEH's sinking, every simulator's: the PCE's kills, Roncador's marus and escorts, the
   P-51's) and a submarine sunk (SUBS: I-58, a fleet boat) leave their oil and wreckage on the sea where they went down: a dark slick
   (its size from her length) and flotsam on it (planks, crates, a raft or two), there whenever the player comes back, until a new
   mission (the shared reset: WRECK.clear). WRECK.add(x, z, len). WRECK.S: the settings, in one place. */
const WRECK = {
  S: { slick: 0.35 /* the slick's radius, of her length */, min: 14, max: 60, bits: 14, oil: 0x15130f },
  L: [],
  geo: null,
};
WRECK.add = (x, z, len) => {
  const S = WRECK.S,
    r = Math.max(S.min, Math.min(S.max, (len || 80) * S.slick)),
    y = (typeof OCEAN !== 'undefined' ? OCEAN.Y : 0) + 0.12,
    g = new THREE.Group();
  if (!WRECK.tex) {
    /* the slick's soft, ragged edge: a radial fade with a little noise in it, made once */
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x2 = c.getContext('2d'),
      gr = x2.createRadialGradient(64, 64, 4, 64, 64, 64);
    /* the alpha map is read from the grey level: white the full slick, black none */
    x2.fillStyle = '#000';
    x2.fillRect(0, 0, 128, 128);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.5, '#bbb');
    gr.addColorStop(1, '#000');
    x2.fillStyle = gr;
    x2.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) (x2.fillStyle = 'rgba(0,0,0,' + (0.1 + Math.random() * 0.3) + ')'), x2.beginPath(), x2.arc(Math.random() * 128, Math.random() * 128, 3 + Math.random() * 10, 0, 7), x2.fill();
    WRECK.tex = new THREE.CanvasTexture(c);
  }
  const slick = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: S.oil, alphaMap: WRECK.tex, transparent: true, opacity: 0.6, depthWrite: false }));
  slick.rotation.x = -Math.PI / 2;
  slick.scale.set(r, r * (0.6 + Math.random() * 0.3), 1);
  slick.rotation.z = Math.random() * Math.PI;
  g.add(slick);
  /* the flotsam: one geometry of planks and crates, scattered over the slick */
  const P = [];
  for (let i = 0; i < S.bits; i++) {
    const a = Math.random() * Math.PI * 2,
      d = Math.sqrt(Math.random()) * r * 0.8,
      crate = Math.random() < 0.35;
    P.push(GX.part(crate ? GX.bx(0.9, 0.5, 0.9) : GX.bx(2.4 + Math.random() * 2, 0.12, 0.3), crate ? 0x6a5a42 : 0x4a3e30, Math.cos(a) * d, 0.05, Math.sin(a) * d, 0, Math.random() * Math.PI, 0));
  }
  if (Math.random() < 0.6) P.push(GX.part(new THREE.TorusGeometry(0.5, 0.16, 5, 12), 0x8a8a7c, r * 0.3, 0.08, -r * 0.2, Math.PI / 2, 0, 0)) /* a life float */;
  g.add(new THREE.Mesh(new GX.Acc().add(P).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })));
  g.position.set(x, y, z);
  scene.add(g);
  WRECK.L.push(g);
  return g;
};
WRECK.clear = () => {
  for (const g of WRECK.L) {
    scene.remove(g);
    g.traverse((o) => o.geometry && o.geometry.dispose());
  }
  WRECK.L.length = 0;
};
