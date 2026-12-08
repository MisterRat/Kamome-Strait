/* RONCADOR'S BODY in the world's collision layer (PHYS, as the PCE's): her hull as it lies in the water now (down, it is under the
   ships and the piers: she can pass beneath them; the bottom is her machinery's own). What she strikes stops her way into it and
   eases her off; a hard blow damages her (her hull's pressure tightness: a small part of a dent is a leak). Alongside the tender with
   her lines out she rides against the fenders: nothing. */
const SCOL = { t: -9 };
function subBlock(info) {
  if (!info.p) return;
  const fx = -Math.sin(SUB.hdg),
    fz = -Math.cos(SUB.hdg),
    dx = info.p.x - pos.x,
    dz = info.p.z - pos.z,
    ahead = dx * fx + dz * fz;
  /* only a blow on her bow (going ahead) or her stern (going astern) stops her way: alongside something she slides off it */
  if ((ahead > 25 && SUBP.u > 0) || (ahead < -25 && SUBP.u < 0)) (SUBP.u = 0), (SUBP.r *= 0.5);
  const l = Math.hypot(dx, dz) || 1;
  pos.x -= (dx / l) * 0.05;
  pos.z -= (dz / l) * 0.05;
}
SIMS.add({
  id: 'ss301',
  body: () =>
    SUB.s && !SUBP.lost
      ? {
          o: SUB.s.m,
          m: 1.55e6 /* about 1,526 tons surfaced */,
          name: 'USS Roncador',
          D: 6,
          hit: (o, info) => {
            if (SUBB.moored) return;
            subBlock(info);
            if (info.v < 0.3 || SUBP.t - SCOL.t < 2) return;
            SCOL.t = SUBP.t;
            note('COLLISION - ' + (o.name || 'OBSTACLE'));
            const h = Math.min(0.25, (info.E / 1e6) * 0.03);
            SUBP.dmg = Math.min(1, SUBP.dmg + h);
            if (h > 0.05) DMGI.leak = Math.max(DMGI.leak, 240);
          },
          touch: (o, info) => SUBB.moored || subBlock(info),
        }
      : null,
});
