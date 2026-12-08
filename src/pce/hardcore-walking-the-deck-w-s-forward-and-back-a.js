/* Hardcore: walking the deck. W / S forward and back, A / D sidestep, Shift runs, the mouse (drag) turns his head */
function tpWalk(dt) {
  SHIP.look[0] += viewYaw;
  SHIP.look[1] = Math.max(-1.2, Math.min(1.0, SHIP.look[1] + viewPitch));
  viewYaw = viewPitch = 0;
  const a = SHIP.look[0],
    { fw, sd, run } = WALKER.input() /* the shared man on foot (WALKER) */,
    p = TPW.p;
  if (fw || sd) {
    const sp = (run ? 3.6 : 1.5) * (1 - 0.4 * Math.min(1, Math.abs(SHIPW.ro * SHIPW.k) * 5)) /* the roll slows him */,
      P = { x: p.x, y: 0, z: p.y };
    WALKER.step(tpLanes(), P, Math.cos(a), Math.sin(a), fw, sd, sp, dt, 0.5);
    p.set(P.x, P.z);
    TPW.bob += sp * dt * 2.2;
  }
  const f = tpFX(p.x);
  SHIP.EYE.set(p.y, tpDeck(f) + 1.65 + Math.sin(TPW.bob * 2) * 0.03, -p.x);
  const at = tpNear();
  if (at !== TPW.at && at >= 0) note(tpList()[at].name), tpFill(at);
  TPW.at = at;
  if (at >= 0) SHIP.sub = at;
}

