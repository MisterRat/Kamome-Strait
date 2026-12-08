/* =====================================================================================================================
   THE GUNS' SHARED PARTS: the figures, the shells' splashes and bursts, their sounds, the tracers. First written for the PCE-842's
   gunner (station 4, her 3"/50, 20 mm and twin 40 mm) and now shared with Roncador's guns (her station 8: the 5"/25, the single
   40 mm and the 20 mm). Each simulator keeps its own mounts, sights and targets; these are what they have in common.
     GSPEC                          each gun's figures (NavWeaps / OP 945: muzzle velocity, rate, magazines, the mounts' rates, the drag
                                    factor fitted to the range table, tracers, the kill zones)
     GUN                            the PCE gunner's state; its B (shells in flight) and F (splashes, bursts, smoke) lists
     rldK()                         reload times: Hardcore the real average, game mode half of it
     gunTable(s), gunSE(s, R)       a gun's range table, and the elevation that puts a shell into the sea at R m
     gunFx, gunSplash, gunBurst     a puff (glow sprite), a shell into the sea, a burst in the air or on a target
     gunSnd(what, p, k)             their sounds ('3in', '40', '20', 'splash', 'burst')
     trcMake(N), trcPut(T, b, s), trcEnd(T)   a pool of tracer lines: one per shell in flight, from it back along its path
     gunFxStep(dt)                  the splashes, bursts and smoke grow and fade (call once a frame)
   ===================================================================================================================== */
const GSPEC = {
  '3in': {
    name: '3"/50 Mk 22',
    mv: 823 /* 2,700 ft/s */,
    k: 1.53e-4 /* fitted: 14,590 yd (13,341 m) at 43 deg */,
    dt: 60 / 17.5 /* 15 - 20 rounds a minute, hand loaded: the average (game mode: half the time) */,
    hand: true,
    trR: 20 * D2R,
    elR: 15 * D2R /* hand wheels: manual training and elevating only (rates estimated) */,
    elMin: -15 * D2R,
    elMax: 85 * D2R,
    trLim: 155 * D2R /* train stops either side of ahead */,
    sight: 'scope',
    fov: 10 /* the pointer's telescope (field estimated) */,
    life: 60,
    spread: 0.0007,
    kr: [0.48, 2.39] /* the kill zone round the sleeve (m), Hardcore / game: a VT burst only kills if the shell passes this close (see ptHit) */,
    h2k: 1,
    tracer: 0,
    vt: 22 /* AA common with the VT (proximity) fuze: bursts within this many metres of an aircraft */,
    hit: 14,
    blast: [10, 30],
    splash: 1,
    flash: 3.2,
    rec: 0.28 /* recoil, m */,
  },
  20: {
    name: '20 mm Oerlikon Mk 4',
    mv: 835 /* 2,725 ft/s, an average gun (OP 945) */,
    k: 5.96e-4 /* fitted: 4,734 yd (4,329 m) at 35.3 deg */,
    dt: 60 / 450 /* 450 rounds a minute cyclic */,
    mag: 60 /* the drum */,
    reload: 7.5 /* a drum change by a trained loader, 5 - 10 s: the average (game mode: half) */,
    trR: 120 * D2R,
    elR: 100 * D2R /* free swinging: the gunner swings it with his body */,
    free: true,
    elMin: -5 * D2R,
    elMax: 87 * D2R /* Mk 4 mount */,
    trLim: 170 * D2R,
    sight: 'ring',
    fov: 65,
    life: 14,
    spread: 0.0028,
    kr: [0.085, 0.42] /* the kill zone round the sleeve (m), Hardcore / game */,
    h2k: 2 /* a quarter-pound shell: it takes two hits */,
    tracer: [1, 0.36, 0.2],
    trOut: 2000 /* tracer burn-out, m (estimated) */,
    hit: 1.5,
    blast: null,
    splash: 0.2,
    flash: 0.75,
    rec: 0.02,
  },
  40: {
    name: 'twin 40 mm Bofors Mk 1',
    mv: 881 /* 2,890 ft/s */,
    k: 2.22e-4 /* fitted: 11,019 yd (10,076 m) at 42 deg */,
    dt: 0.5 /* 120 rounds a minute a barrel; the two barrels fire alternately */,
    auto: 8 /* each autoloader holds two four-round clips */,
    feed: 2.67 /* a loader puts in a clip every 2.67 s: the 80 - 100 rounds a minute a barrel a good crew kept up (game mode: half the time; the gun's 120 a minute still caps it) */,
    trR: 26 * D2R,
    elR: 24 * D2R /* power drive */,
    elMin: -15 * D2R,
    elMax: 90 * D2R,
    trLim: 160 * D2R,
    sight: 'ring',
    fov: 65,
    life: 22,
    spread: 0.0012,
    kr: [0.185, 0.91] /* the kill zone round the sleeve (m), Hardcore / game */,
    h2k: 1,
    tracer: [1, 0.55, 0.22],
    trOut: 4570 /* the tracer burns out at 5,000 yd */,
    sd: 4100 /* HE-SD: self-destructs at 4,000 - 5,000 yd */,
    hit: 4,
    blast: [4, 8],
    splash: 0.45,
    flash: 1.5,
    rec: 0.07,
  },
  /* Roncador's guns (her station 8): the single 40 mm Mk 3 on the forward gun deck, the 20 mm (above) on the after one, and the 5"/25 */
  '40s': {
    name: '40 mm Bofors Mk 3 (single)',
    mv: 881,
    k: 2.22e-4 /* the twin's barrel and round: the same ballistics */,
    dt: 0.5 /* 120 rounds a minute */,
    auto: 8 /* the hopper holds two four-round clips */,
    feed: 2.67 /* the loader puts in a clip every 2.67 s, as on the twin (game mode: half the time) */,
    single: true,
    trR: 30 * D2R,
    elR: 25 * D2R /* hand worked: the pointer and the trainer at their handwheels (rates estimated) */,
    elMin: -5 * D2R,
    elMax: 90 * D2R,
    sight: 'ring',
    fov: 65,
    life: 22,
    spread: 0.0012,
    h2k: 1,
    tracer: [1, 0.55, 0.22],
    trOut: 4570,
    sd: 4100,
    hit: 4,
    blast: [4, 8],
    splash: 0.45,
    flash: 1.5,
    rec: 0.07,
    snd: '40',
  },
  '5in25': {
    name: '5"/25 Mk 17',
    mv: 655,
    k: 1.1655e-4 /* fitted: about 14,500 yd at 40 deg */,
    dt: 4 /* a round every 4 s with a good crew (game mode: 3) */,
    sight: 'scope',
    life: 60,
    spread: 0.0009 /* the mount's dispersion, about half a per cent of the range (game mode: two thirds of it) */,
    hit: 14 /* a 54 lb shell */,
    blast: null,
    splash: 1.2,
    flash: 3,
    rec: 0.3,
    snd: '3in',
  },
};

/* the gunner's state (station 4; see THE GUNNER above the loop) */
const GUN = {
  M: [] /* the mounts */,
  cur: null /* the mount the player is on (station 4, first person) */,
  look: false /* looking up from the sight */,
  rng: 2000 /* the 3"/50's sight range, m */,
  rmb: false /* right mouse button held: fire */,
  B: [] /* shells in flight */,
  F: [] /* splashes, bursts, smoke */,
  geo: null,
  pos: null,
  col: null,
  V: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
  sp: new THREE.Vector3(),
  up: new THREE.Vector3(0, 1, 0),
};

/* reload times: Hardcore the real average, game mode half of it */
function rldK() {
  return FM.use('reload') ? 1 : 0.5;
}

/* a gun's range table at sea level: [elevation, range] for 0 to 45 degrees (for the 3"/50's sight) */
function gunTable(s) {
  const T = [];
  for (let e = 0; e <= 45.01; e += 0.5) T.push([e * D2R, BAL.fly(s.mv, s.k, e * D2R, 0, 0, 0.02, 120).x]) /* the one drag law (BAL) */;
  return T;
}

/* the gun elevation that puts a shell into the sea at range R (m) */
function gunSE(s, R) {
  const T = s.tab || (s.tab = gunTable(s));
  if (R <= T[1][1]) return (T[1][0] * R) / T[1][1];
  for (let i = 2; i < T.length; i++)
    if (R <= T[i][1]) return T[i - 1][0] + ((T[i][0] - T[i - 1][0]) * (R - T[i - 1][1])) / (T[i][1] - T[i - 1][1]);
  return T[T.length - 1][0];
}

function gunFx(p, col, s0, s1, life, vy, add) {
  if (GUN.F.length > 220) {
    const o = GUN.F.shift();
    scene.remove(o.s);
    o.s.material.dispose();
  }
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }),
  );
  s.position.copy(p);
  s.scale.set(s0, s0, 1);
  scene.add(s);
  GUN.F.push({ s, t: 0, life, s0, s1, vy });
}

/* the guns' sounds, made in the moment (Web Audio, like the P-51's): near ones loud and at once, far ones late */
function gunSnd(what, p, k) {
  if (!SND.ctx) return;
  const d = p ? p.distanceTo(cam.position) : 0,
    dl = Math.min(4, d / 340),
    v = 1 / (1 + d / 250);
  if (what === '3in') {
    SND.burst(2400, 70, 0.9, 0.95, 0.7);
    SND.tone(80, 28, 0.6, 0.6, 'sine');
    SND.burst(5000, 1500, 0.08, 0.4, 1, 'bandpass');
  } else if (what === '40') {
    SND.burst(1300, 90, 0.32, 0.6, 0.8);
    SND.tone(120, 45, 0.22, 0.35, 'sine');
  } else if (what === '20') {
    SND.burst(3000, 300, 0.08, 0.38, 1.2, 'bandpass');
    SND.burst(700, 90, 0.11, 0.3);
  } else if (what === 'splash') {
    if (v * k < 0.004) return;
    SND.burst(900, 120, 0.35 + k * 0.6, Math.min(0.5, v * k), 0.8, 'lowpass', dl);
  } else if (what === 'burst') {
    if (v * k < 0.004) return;
    SND.burst(1100, 60, 0.4 + k, Math.min(0.8, v * k * 1.4), 0.7, 'lowpass', dl);
  }
}

/* a shell into the sea: a column of water (and a burst for the 3"/50's point-detonating fuze) */
function gunSplash(p, s) {
  const k = s.splash,
    y = OCEAN.Y;
  for (let i = 0; i < 1 + Math.round(k * 4); i++)
    gunFx(GUN.sp.set(p.x + (Math.random() - 0.5) * k * 3, y + i * k * 3.2, p.z + (Math.random() - 0.5) * k * 3), 0xe9eef0, k * 4, k * 13, 1.2 + k * 1.6, k * 9 * (1 - i * 0.12), false);
  gunFx(GUN.sp.set(p.x, y + 0.5, p.z), 0xf4f7f8, k * 10, k * 24, 0.9 + k, 0, false);
  if (s.blast) gunFx(GUN.sp.set(p.x, y + 1, p.z), 0xffa040, k * 3, k * 9, 0.25, 0, true);
  gunSnd('splash', p, k);
}
function gunBurst(p, s, air) {
  gunFx(p, 0xffb040, s.splash * 6, s.splash * 16, 0.3, 0, true);
  if (FM.use('smoke')) gunFx(p, air ? 0x1c1c1c : 0x4a4038, s.splash * 6, s.splash * 26, air ? 6 : 3, air ? 0.3 : 2, false);
  else gunFx(p, air ? 0x303030 : 0x4a4038, s.splash * 3, s.splash * 7, 0.8, 0, false) /* game mode: a small, short puff */;
  if (s.blast) blast(p, s.blast[0], s.blast[1]);
  gunSnd('burst', p, s.splash);
}

/* tracers: a pool of N line segments, one per shell in flight (b: { p, v, r: its run so far }), from the shell back along its path,
   fading as the tracer burns out */
function trcMake(N) {
  const T = { N, n: 0, pos: new Float32Array(N * 6), col: new Float32Array(N * 6), geo: new THREE.BufferGeometry() };
  T.geo.setAttribute('position', new THREE.BufferAttribute(T.pos, 3).setUsage(THREE.DynamicDrawUsage));
  T.geo.setAttribute('color', new THREE.BufferAttribute(T.col, 3).setUsage(THREE.DynamicDrawUsage));
  T.geo.setDrawRange(0, 0);
  const L = new THREE.LineSegments(T.geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  L.frustumCulled = false;
  L.userData.cs = 1;
  scene.add(L);
  return T;
}
function trcPut(T, b, s) {
  if (!s.tracer || b.r >= s.trOut || T.n >= T.N) return;
  const o = T.n * 6,
    c = s.tracer,
    f = Math.min(1, (s.trOut - b.r) / 300);
  T.pos[o] = b.p.x;
  T.pos[o + 1] = b.p.y;
  T.pos[o + 2] = b.p.z;
  T.pos[o + 3] = b.p.x - b.v.x * 0.03;
  T.pos[o + 4] = b.p.y - b.v.y * 0.03;
  T.pos[o + 5] = b.p.z - b.v.z * 0.03;
  for (let j = 0; j < 2; j++) {
    T.col[o + j * 3] = c[0] * f;
    T.col[o + j * 3 + 1] = c[1] * f * (j ? 0.6 : 1);
    T.col[o + j * 3 + 2] = c[2] * f * (j ? 0.4 : 1);
  }
  T.n++;
}
function trcEnd(T) {
  T.geo.setDrawRange(0, T.n * 2);
  T.geo.attributes.position.needsUpdate = true;
  T.geo.attributes.color.needsUpdate = true;
  T.n = 0;
}
/* splashes, bursts and smoke: they grow, rise and fade */
function gunFxStep(dt) {
  for (let i = GUN.F.length - 1; i >= 0; i--) {
    const f = GUN.F[i];
    f.t += dt;
    const k = f.t / f.life;
    if (k >= 1) {
      scene.remove(f.s);
      f.s.material.dispose();
      GUN.F.splice(i, 1);
      continue;
    }
    const sz = f.s0 + (f.s1 - f.s0) * Math.sqrt(k);
    f.s.scale.set(sz, sz, 1);
    f.s.material.opacity = 1 - k * k;
    f.s.position.y += f.vy * dt;
    f.vy *= 1 - Math.min(1, dt * 0.8);
  }
}
