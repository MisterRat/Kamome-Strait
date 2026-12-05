/* Roam camera (Y): a free camera that works like photo mode's, but the flight carries on and every flight key still works.
   Only the mouse moves it: left-drag looks, right-drag moves along the ground, middle-drag up and down, wheel in and out
   (hold ` = six times bigger steps; there is no wheel zoom). It shares its position and angles with PHOTO. */
const ROAM = { on: false, fov0: 65 };
function roamEnter() {
  if (ROAM.on || PHOTO.on || !started || SIMS.cur.busy() || RPL.on) return;
  ROAM.on = true;
  ROAM.fov0 = cam.fov;
  camMode = 0;
  orbitOn = false;
  PHE.setFromQuaternion(cam.quaternion, 'YXZ');
  PHOTO.pos.copy(cam.position);
  PHOTO.yaw = PHE.y;
  PHOTO.pitch = PHE.x;
  PHOTO.fov = cam.fov;
  note('ROAM CAMERA - MOUSE MOVES IT, ' + kbText('clear') + ' RETURNS TO CHASE');
}
function roamExit(quiet) {
  if (!ROAM.on) return;
  ROAM.on = false;
  PHOTO.drag = false;
  cam.fov = ROAM.fov0;
  cam.far = 40000;
  cam.near = 1;
  cam.updateProjectionMatrix();
  if (SEAP) {
    SEAP.position.set(0, SEA.PLANE, 0);
    SEAP.scale.set(1, 1, 1);
    SEAP.updateMatrix();
  }
  WX.apply();
  orbReset();
  camMode = 0;
  if (!quiet) note('CHASE CAMERA');
}
const PHE_R = new THREE.Euler();
function roamCam() {
  cam.position.copy(PHOTO.pos);
  cam.quaternion.setFromEuler(PHE_R.set(PHOTO.pitch, PHOTO.yaw, 0, 'YXZ'));
  if (Math.abs(cam.fov - PHOTO.fov) > 0.01) {
    cam.fov = PHOTO.fov;
    cam.updateProjectionMatrix();
  }
}
cv.addEventListener('mousedown', (e) => {
  if (PHOTO.on || ROAM.on) {
    PHOTO.drag = e.button === 2 ? 2 : e.button === 1 ? 3 : 1; /* left drag looks around, right drag moves the camera along the ground, middle drag moves it up and down */
    e.preventDefault();
    return;
  }
  if (docsOpen || UI.editing || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return;
  orbDrag = true;
  if (SIMS.cur.mouseDown(e)) return; /* the simulator's own use of the mouse (the PCE's gun) */
  e.preventDefault() /* the orbit starts with the drag itself (mousemove), not the click */;
});
/* a left double-click centres the view: first person back to straight ahead, the orbit camera back to the chase view */
cv.addEventListener('dblclick', (e) => {
  if (e.button !== 0 || PHOTO.on || ROAM.on || docsOpen) return;
  viewHold = false;
  if (camMode != 1) orbReset();
});
addEventListener('mouseup', () => {
  orbDrag = false;
  SIMS.cur.mouseUp();
  PHOTO.drag = false;
});
addEventListener('mousemove', (e) => {
  if (PHOTO.on || ROAM.on) {
    if (PHOTO.drag === 2 || PHOTO.drag === 3) {
      /* right-drag moves the camera horizontally (sideways and forward / back along the ground, whichever way it is looking),
         middle-drag moves it up and down; the picture follows the cursor. Steps are a fraction of the distance to the aircraft or
         the ground, whichever is nearer, so they stay fine near the ground; holding ` makes each one six times bigger */
      const ref = Math.max(
          0.3,
          Math.min(cam.position.distanceTo(pos), cam.position.y - H(cam.position.x, cam.position.z) + 1.5),
        ),
        k = ((2 * Math.tan((PHOTO.fov * Math.PI) / 360) * ref) / innerHeight) * (keys.Backquote ? 6 : 1) /* hold ` for six times bigger steps (Shift and Ctrl are the throttle) */,
        sy = Math.sin(PHOTO.yaw),
        cy = Math.cos(PHOTO.yaw);
      if (PHOTO.drag === 2) {
        PHOTO.pos.x += cy * -e.movementX * k + -sy * e.movementY * k;
        PHOTO.pos.z += -sy * -e.movementX * k + -cy * e.movementY * k;
      } else PHOTO.pos.y += e.movementY * k;
      PHOTO.pos.y = Math.max(PHOTO.pos.y, H(PHOTO.pos.x, PHOTO.pos.z) + 0.4);
    } else if (PHOTO.drag) {
      const k = 0.0035 * (PHOTO.fov / 65);
      PHOTO.yaw -= e.movementX * k;
      PHOTO.pitch = Math.max(-1.55, Math.min(1.55, PHOTO.pitch - e.movementY * k));
    }
    return;
  }
  if (SIMS.cur.mouseMove(e)) return;
  if (!orbDrag || docsOpen) return;
  if (SIMS.cur.dragLook(e)) {
    /* a camera of the simulator's own took the drag (the P-51's parachute descent) */
  } else if (camMode == 1) {
    /* first person: free look (slower through binoculars, SIMS.cur.lookScale) */
    const k = 0.0045 * SIMS.cur.lookScale();
    viewHold = true /* let go, the view stays where it was dragged */;
    viewYaw += e.movementX * k;
    viewPitch = Math.max(-1.2, Math.min(1.2, viewPitch - e.movementY * k));
  }
  else {
    if (!orbitOn && Math.abs(e.movementX) + Math.abs(e.movementY) < 2) return /* a click's jitter is not a drag */;
    orbFromCam();
    orbYaw -= e.movementX * 0.006;
    orbEl = Math.max(-1.45, Math.min(1.45, orbEl + e.movementY * 0.006));
  }
});
cv.addEventListener(
  'wheel',
  (e) => {
    if (PHOTO.on || ROAM.on) {
      e.preventDefault();
      {
        /* the wheel flies the camera along the view line in small steps (a few percent of the distance to the aircraft or to the
           ground, whichever is nearer, so it stays fine near the ground); holding ` makes the steps six times bigger */
        const ref = Math.max(
            0.3,
            Math.min(cam.position.distanceTo(pos), cam.position.y - H(cam.position.x, cam.position.z) + 1.5),
          ),
          dd = ref * (Math.exp(Math.max(-150, Math.min(150, e.deltaY)) * 0.0004 * (keys.Backquote ? 6 : 1)) - 1);
        PHOTO.pos.addScaledVector(PHV1.set(0, 0, -1).applyQuaternion(cam.quaternion), -dd);
      }
      return;
    }
    if (!docsOpen && SIMS.cur.wheel(e)) return;
    if (docsOpen || camMode == 1) return;
    e.preventDefault();
    orbFromCam();
    orbDist = Math.max(SIMS.cur.orbitMin, Math.min(900, orbDist * Math.exp(e.deltaY * 0.0015)));
  },
  { passive: false },
);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
