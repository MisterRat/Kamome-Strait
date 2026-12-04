/* the guns' ballistics: the one drag law (BAL, shared by every gun), from the muzzle down to the sea */
function coastFly(p0, el, yaw, out) {
  const f = BAL.fly(COAST.MV, COAST.K, el, p0.y, coastSea() + 2, 0.05, 90);
  if (out) (out.r = f.x), (out.t = f.t);
  return f.x;
}
