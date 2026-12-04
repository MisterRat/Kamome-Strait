/* a gun's range table at sea level: [elevation, range] for 0 to 45 degrees (for the 3"/50's sight) */
function gunTable(s) {
  const T = [];
  for (let e = 0; e <= 45.01; e += 0.5) T.push([e * D2R, BAL.fly(s.mv, s.k, e * D2R, 0, 0, 0.02, 120).x]) /* the one drag law (BAL) */;
  return T;
}
