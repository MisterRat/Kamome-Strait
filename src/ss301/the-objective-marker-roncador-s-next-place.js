/* RONCADOR'S NEXT PLACE for the shared objective marker (the user's, 2026-12-12: every mission that sends her somewhere makes it clear
   where). The role's goal(): [x, z, NAME] or null. Where the mission is to hold, wait or evade where she is, none. Her drills are all
   worked where she stands (the planes, the dive, the sound and TDC schools, the gunnery cards), so none of them needs one.
   War patrol: out through the pass (from anywhere in the lagoon), the patrol area, then the convoy the Fox reported (its nearest
   merchant ship, where it is now); with every torpedo gone, home: the pass, then Sperry's side. The attacks, the wolf pack and the
   gun action: the target (the nearest ship still afloat that is not an escort; the picket boats). Lifeguard: the raft where it was
   reported, then where it is once in sight. Reconnaissance: the next objective not yet photographed. The landing party: her spot
   1,400 yd off the beach, and back to it for the recovery. Minelaying: the line's start, then its end. Hunt I-58: her patrol area. */
const SUBOBJ = {
  /* inside the atoll's lagoon */
  inLagoon: () => {
    const A = FS.ATOLL,
      dx = pos.x - A.C.x,
      dz = pos.z - A.C.z;
    return Math.hypot(dx, dz) < A.R(Math.atan2(dz, dx));
  },
  /* the nearest ship still afloat (escorts left out unless esc) within r m */
  ship: (r, esc) => {
    let best = null,
      bd = r || 40000;
    for (const s of SHIPPING.L) {
      if (!s.t || s.t.dead || (!esc && s.esc)) continue;
      const d = Math.hypot(s.m.position.x - pos.x, s.m.position.z - pos.z);
      if (d < bd) (bd = d), (best = s);
    }
    return best;
  },
  empty: () => STUBE.T.every((t) => t.st === 'empty') && !STUBE.rack.f.length && !STUBE.rack.a.length,
};
function subGoal() {
  if (DRILL.on || SUBM.done || SUBB.refit) return null;
  const id = SUBM.id,
    A = FS.ATOLL,
    pass = () => {
      const [x, z] = A.on(A.TP);
      return [x, z, SUBB.chal === 1 ? 'THE PASS: ANSWER THE CHALLENGE (J)' : 'THE PASS'];
    };
  if (id === 'patrol') {
    if (SUBB.moored) return null;
    const home = SUBOBJ.empty() || SUBB.home;
    if (home) {
      if (!SUBOBJ.inLagoon()) return pass();
      const b = subBerth();
      return [b.x, b.z, 'ALONGSIDE SPERRY: SURFACED, UNDER 1 KNOT'];
    }
    if (SUBOBJ.inLagoon()) return pass();
    const s = SUBOBJ.ship(30000);
    if (s) return [s.m.position.x, s.m.position.z, 'THE CONVOY (THE FOX\'S REPORT)'];
    if (SUBB.area && Math.hypot(pos.x - SUBB.area[0], pos.z - SUBB.area[1]) > 18000) return [SUBB.area[0], SUBB.area[1], 'THE PATROL AREA'];
    return null;
  }
  if (id === 'lone' || id === 'zig' || id === 'wolf' || id === 'convoy' || id === 'night') {
    const s = SUBOBJ.ship(40000);
    return s ? [s.m.position.x, s.m.position.z, id === 'lone' || id === 'zig' ? 'THE MARU' : 'THE CONVOY'] : null;
  }
  if (id === 'gun') {
    const s = SUBOBJ.ship(40000, true);
    return s ? [s.m.position.x, s.m.position.z, 'THE PICKET BOATS'] : null;
  }
  if (id === 'lifeguard') {
    if (!SLG.p || SLG.aboard) return null;
    return SLG.seen ? [SLG.p.x, SLG.p.z, 'THE RAFT: STOP BESIDE HIM, UNDER 2 KNOTS'] : [SLG.rep[0], SLG.rep[1], 'THE RAFT, AS REPORTED'];
  }
  if (id === 'recon') {
    const t = SREC.T.find((o) => !o.q);
    return t ? [t.p[0], t.p[1], 'PHOTOGRAPH ' + t.name.toUpperCase()] : null;
  }
  if (id === 'landing') {
    if (!SLP.out) return null;
    if (SLP.st === 'closing') return [SLP.out[0], SLP.out[1], 'STOP HERE TO LAUNCH THE BOAT'];
    if (SLP.st === 'signal') return [SLP.out[0], SLP.out[1], 'BACK TO HER SPOT FOR THE RECOVERY'];
    return null;
  }
  if (id === 'mines') {
    if (!SMINE.line || !SMINE.left) return null;
    const [a, b] = SMINE.line;
    return SMINE.left === 12 ? [a[0], a[1], 'THE MINELAYING LINE: ITS START'] : [b[0], b[1], 'THE MINELAYING LINE: ITS END'];
  }
  if (id === 'hunt') {
    const s = SH58.s;
    return s && !s.sunk && Math.hypot(pos.x - s.c.x, pos.z - s.c.z) > 2500 ? [s.c.x, s.c.z, "I-58'S PATROL AREA"] : null;
  }
  return null;
}
SIMS.add({ id: 'ss301', goal: () => subGoal() });
