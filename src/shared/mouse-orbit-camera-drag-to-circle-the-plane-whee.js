/* ---------- mouse orbit camera: drag to circle the plane, wheel to zoom, Y returns to the normal view ---------- */
let orbitOn = false,
  orbYaw = 0,
  orbEl = 0.27,
  orbDist = SIMS.cur.orbitDist,
  orbDrag = false;
/* the orbit starts where the camera already is (round the vehicle, in its frame), so taking it never moves the view; a click alone does
   not start it, only a drag (or the wheel) */
function orbFromCam() {
  if (orbitOn) return;
  const o = new THREE.Vector3().subVectors(cam.position, pos).applyQuaternion(q.clone().invert()),
    d = o.length();
  if (d > 0.1) {
    orbDist = Math.max(SIMS.cur.orbitMin, d);
    orbEl = Math.max(-1.45, Math.min(1.45, Math.asin(o.y / d)));
    orbYaw = Math.atan2(o.x, o.z);
  }
  orbitOn = true;
}
function orbReset() {
  orbitOn = false;
  orbYaw = 0;
  orbEl = 0.27;
  orbDist = SIMS.cur.orbitDist;
}
