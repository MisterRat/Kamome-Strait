/* =====================================================================================================================
   THE ANTI-AIRCRAFT GUNS (R5's AA, PLAN_Roncador_SS-301 5.8): station 8 again for the single 40 mm Bofors Mk 3 on the forward gun
   deck, again for the 20 mm Oerlikon on the after one (the model's guns, from her 1945 booklet). Their figures, shells, splashes,
   bursts, tracers and sounds are the PCE's (GSPEC '40s' and '20', the guns' shared parts); the mounts and the Betty are hers.
   THE MOUNTS are the PCE's own moving ones (PCEM.mounts: the single 40 mm Mk 3 and the 20 mm Mk 4, with their crews), children of her
   mesh; they turn and elevate as laid, and the player's eye rides the gun (the 40 mm pointer's seat, the 20 mm gunner in its rests).
   THE GUN FOLLOWS THE VIEW: look (drag, the right stick, or the touch drag) and the gun follows at its mount's rates (the 40 mm's
   handwheels, the free-swinging 20 mm); F, Space, the right trigger or FIRE (held) fires. The sight is the gun's own cartwheel ring
   sight (the PCE's): its rings are the lead for a crossing target at 100, 200 and 300 knots (a Betty attacks at 200), so put a
   crossing plane on the ring for its speed, ahead of it, and walk the tracer on. Surfaced only; the crews take 15 s to come up.
   CUTOUTS: the 40 mm cannot fire aft low over the bridge and the shears, the 20 mm forward low over them.
   AMMUNITION (estimated: a fleet boat's stowage): 40 mm 640 rounds, fed by hand in four-round clips; 20 mm 1,800, in 60-round
   drums (a drum change 7.5 s, game mode half). Refilled at the refit.
   THE BETTY: a hit anywhere on it counts (Hardcore: within 6 m of its middle for the 40 mm, 5 for the 20 mm; game mode 10 and 9).
   A 40 mm hit does 3, a 20 mm hit 1; it goes down at 7 (the G4M burned easily). Hit for 3 or more on its run in, its bomb-aimer is
   spoiled: the bombs fall 40-100 m wide.
   ===================================================================================================================== */
{
  const F = SUBIN.F,
    yg = 13.75 * 0.3048 /* the gun decks */;
  SUBIN.STN[8].push(
    { name: 'THE 40 MM (FORWARD GUN DECK)', e: [F(205) - 1.2, yg + 1.55, -0.6], yaw: 0, pitch: 0.3, aa: 0, gm: '40s', fov: 65, panel: 'aa' },
    { name: 'THE 20 MM (AFTER GUN DECK)', e: [F(173) - 0.7, yg + 1.6, 0.35], yaw: Math.PI, pitch: 0.3, aa: 1, gm: '20', fov: 65, panel: 'aa' },
  );
}
const SAA = {
  man: 0,
  trig: false,
  B: [] /* shells in flight */,
  trc: null,
  hits: 0,
  down: 0,
  G: [
    { id: '40s', x: 205, home: 0, cutDir: Math.PI, tr: 0, el: 0.12, ft: 0, al: 8, feedT: 0, mag: 640, cut: false },
    { id: '20', x: 173, home: Math.PI, cutDir: 0, tr: Math.PI, el: 0.3, ft: 0, rnd: 60, rl: 0, mag: 1800, cut: false },
  ],
};
const subAtAA = () => camMode == 1 && !orbitOn && !PHOTO.on && !ROAM.on && STATION.stn === 8 && STATION.sub > 0;
function saaReset() {
  for (const g of SAA.G) Object.assign(g, { tr: g.home, el: g.id === '20' ? 0.3 : 0.12, ft: 0, cut: false }, g.id === '20' ? { rnd: 60, rl: 0, mag: 1800 } : { al: 8, feedT: 0, mag: 640 });
  SAA.B.length = 0;
  Object.assign(SAA, { man: 0, trig: false, hits: 0, down: 0 });
}
/* the gun's line in her frame (x ahead, y up, z to starboard) at train tr (from ahead, + to port, as the view's yaw) and elevation el */
const saaDir = (tr, el, out) => out.set(Math.cos(el) * Math.cos(tr), Math.sin(el), -Math.cos(el) * Math.sin(tr));
const saaWrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function saaStep(h) {
  const on = subAtAA() && started && !paused,
    up = !subUnder() && SUBP.d < 1 && SUBP.state === 'surf';
  SAA.man = on && up ? Math.min(1, SAA.man + h / 15) : up ? SAA.man : 0;
  const G = on ? SAA.G[STATION.sub - 1] : null;
  for (const g of SAA.G) {
    const s = GSPEC[g.id];
    if (g === G) {
      /* the line of sight is the view; the gun follows at its mount's rates */
      const v = STATION.view(),
        trT = saaWrap((v.yaw || 0) - viewYaw),
        elT = Math.max(s.elMin, Math.min(s.elMax, (v.pitch || 0) + viewPitch));
      g.tr += Math.max(-s.trR * h, Math.min(s.trR * h, saaWrap(trT - g.tr)));
      g.el += Math.max(-s.elR * h, Math.min(s.elR * h, elT - g.el));
    }
    g.cut = Math.abs(saaWrap(g.tr - g.cutDir)) < 0.55 && g.el < 0.45;
    /* the loaders */
    if (s.auto && g.al <= s.auto - 4 && g.mag > 0) {
      if ((g.feedT += h) >= s.feed * rldK()) (g.feedT = 0), (g.al += Math.min(4, g.mag)), (g.mag -= Math.min(4, g.mag));
    } else g.feedT = 0;
    if (s.mag && g.rnd <= 0 && !(g.rl > 0) && g.mag > 0) g.rl = s.reload * rldK();
    if (s.mag && g.rl > 0 && (g.rl -= h) <= 0) (g.rl = 0), (g.rnd = Math.min(s.mag, g.mag)), (g.mag -= g.rnd);
    g.ft = Math.max(-0.001, g.ft - h);
  }
  /* fire */
  if (G && SAA.trig && SAA.man >= 1 && !G.cut) {
    const s = GSPEC[G.id];
    let n = 0;
    while (G.ft <= 0 && n++ < 6) {
      if (s.mag) {
        if (G.rnd <= 0) break;
        G.rnd--;
      } else {
        if (G.al <= 0) break;
        G.al--;
      }
      saaShot(G, s);
      G.ft += s.dt;
    }
  }
  /* the shells */
  for (let i = SAA.B.length - 1; i >= 0; i--) {
    const b = SAA.B[i],
      s = b.s;
    b.a.copy(b.p);
    b.r += BAL.step(b.p, b.v, s.k, h) * h;
    b.t += h;
    let dead = b.t > s.life;
    if (!dead && s.sd && b.r > s.sd) (gunBurst(b.p, s, true), (dead = true));
    if (!dead)
      for (const a of SAIR.L) {
        if (a.mode === 'down') continue;
        const kr = s === GSPEC['40s'] ? (FM.use('aa') ? 6 : 10) : FM.use('aa') ? 5 : 9;
        if (b.a.distanceToSquared(a.p) > (kr + 300) ** 2 || !segHit(b.a, b.p, a.p, kr)) continue;
        gunBurst(b.p, s, true);
        saaHit(a, s === GSPEC['40s'] ? 3 : 1);
        dead = true;
        break;
      }
    if (!dead && b.p.y < OCEAN.Y) (gunSplash(b.p, s), (dead = true));
    if (dead) SAA.B.splice(i, 1);
  }
}
function saaShot(G, s) {
  const d = SUB.toW(saaDir(G.tr, G.el, new THREE.Vector3()), true),
    p = subMuzzle(G.id);
  d.x += (Math.random() - 0.5) * 2 * s.spread;
  d.y += (Math.random() - 0.5) * 2 * s.spread;
  d.z += (Math.random() - 0.5) * 2 * s.spread;
  d.normalize();
  SAA.B.push({ p, a: p.clone(), v: d.multiplyScalar(s.mv).add(vel), t: 0, r: 0, s });
  gunFx(p, 0xffb050, s.flash * 0.5, s.flash, 0.06, 0, true) /* the flash */;
  gunSnd(s.snd || G.id, null, 1);
}
/* a hit on a Betty */
function saaHit(a, n) {
  a.dmg = (a.dmg || 0) + n;
  SAA.hits++;
  if (a.dmg >= 7) {
    a.mode = 'down';
    a.vy = 0;
    SAA.down++;
    subSay('SPLASH ONE BETTY! IT IS GOING IN', 'LOOKOUT');
    if (typeof subLog === 'function') subLog('Shot down a Betty with the ' + (n === 3 ? '40 mm' : '20 mm') + '.');
  } else if (a.dmg >= 3 && !a.smoke) (a.smoke = true), subSay('HITS ON THE BETTY! SMOKE FROM ONE ENGINE', 'LOOKOUT');
  else note('A HIT ON THE BETTY');
}
/* each frame: the tracers and the puffs */
function saaPose(dt) {
  subGunsPose();
  if (!SAA.trc) SAA.trc = trcMake(300);
  for (const b of SAA.B) trcPut(SAA.trc, b, b.s);
  trcEnd(SAA.trc);
  gunFxStep(dt);
}
/* the sight is the gun's own (the PCE's cartwheel ring sights on the mounts: the eye rides them); over the view only the cutout's warning */
function saaOverlay() {
  let c = document.getElementById('saaOv');
  if (!c) {
    c = document.createElement('div');
    c.id = 'saaOv';
    c.style.cssText = 'position:fixed;left:50%;top:62%;transform:translateX(-50%);pointer-events:none;z-index:4;display:none;font:bold 14px sans-serif;color:#e65a46;text-shadow:0 0 4px #000';
    c.textContent = 'CUTOUT: THE LINE OF FIRE IS ON THE BRIDGE';
    document.body.appendChild(c);
  }
  const G = subAtAA() && started && !paused ? SAA.G[STATION.sub - 1] : null;
  c.style.display = G && G.cut ? '' : 'none';
}
function saaPanel(g) {
  const G = SAA.G[STATION.sub - 1],
    s = GSPEC[G.id];
  g.textAlign = 'left';
  g.font = '14px sans-serif';
  g.fillStyle = '#d8d4c4';
  const up = !subUnder() && SUBP.d < 1;
  let near = 1e9;
  for (const a of SAIR.L) if (a.mode !== 'down') near = Math.min(near, a.p.distanceTo(pos));
  const L = [
    s.name + (G.cut ? ' · CUTOUT' : ''),
    !up ? 'SHE IS DOWN: THE GUN IS UNDER WATER' : SAA.man < 1 ? 'THE CREW IS COMING UP (' + Math.round((1 - SAA.man) * 15) + ' s)' : 'MANNED · F / Space (held) fires · the gun follows your view',
    s.mag ? (G.rl > 0 ? 'CHANGING DRUM' : G.rnd + ' in the drum') + ' · ' + G.mag + ' below' : G.al + ' in the hopper · ' + G.mag + ' below',
    'Elevation ' + Math.round((G.el * 180) / Math.PI) + '° · the rings lead 100 / 200 / 300 kt' + (near < 1e8 ? ' · a Betty at ' + Math.round(near / 0.9144) + ' yd' : ''),
    SAA.hits + ' hits · ' + SAA.down + ' shot down',
  ];
  L.forEach((l, i) => g.fillText(l, 16, 30 + i * 22));
}
window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyF' || e.code === 'Space') SAA.trig = false;
});
