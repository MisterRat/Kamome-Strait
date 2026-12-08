/* =====================================================================================================================
   RONCADOR'S CONTROLLER: its buttons press her keys (the shared PX: the controller can never disagree with the keyboard). The
   shared ones stay as in every simulator (Y the camera, Start the menu, Back the manual, R3 centres the view; the right stick looks).
   Everywhere: LB / RB the station before / after; the D-pad up / down the bells, left / right the ordered depth (shallower / deeper);
   the left stick left / right comes left / right; A dive, B surface, X rig for depth charge. At a station its own buttons take over:
     periscope: A mark, X up / down scope, B low / high power, the left stick trains, the right trigger FIRES
     TDC: A the operator / you, X the salvo size, the D-pad left / right the target's speed, the right trigger FIRES
     sound / radar: A to the TDC, X one ping (sound), the left stick trains
     the deck gun: the right trigger fires, the D-pad left / right the range, the left stick trains
     the diving station: X takes / gives the planes, the left stick up / down: rise / dive
     radio: A sends a contact report
   ===================================================================================================================== */
const SPAD = { ctx: '' };
function subPadCtx() {
  if (camMode != 1) return 'chase';
  const s = STATION.stn;
  return s === 0 ? 'walk' : s === 2 ? (STATION.sub ? 'ct' : 'scope') : s === 3 ? 'tdc' : s === 4 ? 'sound' : s === 5 ? 'dive' : s === 8 ? (STATION.sub ? 'aa' : 'gun') : s === 9 ? 'radio' : 'any';
}
/* [button, key, hold?] for each place; anything not listed falls back to 'all' */
const SPAD_ROWS = {
  all: [[0, 'KeyZ'], [1, 'KeyX'], [2, 'KeyM'], [12, 'KeyW'], [13, 'KeyS'], [14, 'PageUp'], [15, 'PageDown']],
  scope: [[0, 'Space'], [2, 'KeyR'], [1, 'KeyL'], [7, 'KeyF'], [12, 'KeyW'], [13, 'KeyS']],
  tdc: [[0, 'KeyJ'], [2, 'Backspace'], [7, 'KeyF'], [14, 'BracketLeft'], [15, 'BracketRight'], [12, 'KeyW'], [13, 'KeyS']],
  sound: [[0, 'Space'], [2, 'KeyR'], [1, 'KeyX'], [12, 'KeyW'], [13, 'KeyS']],
  gun: [[7, 'KeyF'], [14, 'PageDown'], [15, 'PageUp'], [0, 'KeyZ'], [12, 'KeyW'], [13, 'KeyS']],
  aa: [[7, 'KeyF'], [0, 'KeyZ'], [12, 'KeyW'], [13, 'KeyS']],
  dive: [[2, 'KeyT'], [0, 'KeyZ'], [1, 'KeyX'], [12, 'KeyW'], [13, 'KeyS'], [14, 'PageUp'], [15, 'PageDown']],
  radio: [[0, 'Space'], [12, 'KeyW'], [13, 'KeyS']],
  walk: [[0, 'KeyZ'], [1, 'KeyX'], [14, 'PageUp'], [15, 'PageDown']] /* on foot: the left stick walks */,
};
function subPad(gp, edge, held) {
  if (PHOTO.on || ROAM.on || SUBB.refit) return pxRelease('s');
  const c = subPadCtx(),
    a = gp.axes,
    lx = Math.abs(a[0] || 0) > 0.45 ? Math.sign(a[0]) : 0,
    ly = Math.abs(a[1] || 0) > 0.45 ? Math.sign(a[1]) : 0;
  if (c !== SPAD.ctx) (pxRelease('s'), (SPAD.ctx = c));
  /* LB / RB: the station before / after, among those she has */
  if (edge(4) || edge(5)) {
    const L = Object.keys(SUBIN.STN).map(Number).filter((x) => x > 0).sort((x, y) => x - y),
      i = L.indexOf(STATION.stn),
      n = camMode == 1 ? L[(i + (edge(5) ? 1 : -1) + L.length) % L.length] : STATION.stn;
    pxTap('Digit' + n);
  }
  const rows = SPAD_ROWS[c] || SPAD_ROWS.all;
  for (const [b, code] of rows) {
    if (b === 7) pxHold('sRT', code, !!(gp.buttons[7] && gp.buttons[7].value > 0.3));
    else if (edge(b)) pxTap(code);
  }
  /* the left stick: the course, or a station's training, or the planes */
  const train = c === 'scope' || c === 'sound' || c === 'gun';
  pxHold('sL', train ? 'KeyQ' : 'KeyA', lx < 0);
  pxHold('sR', train ? 'KeyE' : 'KeyD', lx > 0);
  pxHold('sU', c === 'walk' ? 'KeyW' : 'KeyR', (c === 'dive' || c === 'walk') && ly < 0);
  pxHold('sD', c === 'walk' ? 'KeyS' : 'KeyF', (c === 'dive' || c === 'walk') && ly > 0);
}
SIMS.add({
  id: 'ss301',
  padStep: (gp, edge, held) => subPad(gp, edge, held),
  padDoc: [
    ['Everywhere', 'LB / RB stations &middot; D-pad up / down the bells, left / right the ordered depth &middot; left stick: come left / right &middot; A dive, B surface, X rig for depth charge', '', 0],
    ['Periscope', 'A mark &middot; X up / down scope &middot; B low / high power &middot; left stick trains &middot; right trigger FIRES', '', 0],
    ['TDC', 'A the operator / you &middot; X salvo size &middot; D-pad left / right target speed &middot; right trigger FIRES', '', 0],
    ['Sound and radar', 'A to the TDC &middot; X one ping &middot; left stick trains', '', 0],
    ['Deck gun', 'right trigger fires &middot; D-pad left / right range &middot; left stick trains', '', 0],
    ['40 mm and 20 mm (8 again)', 'right stick aims (the gun follows the view) &middot; right trigger fires (held) &middot; A dive', '', 0],
    ['Diving station', 'X the planes &middot; left stick up / down: rise / dive', '', 0],
    ['Look round', 'Right stick: the view stays where you leave it; click the stick (R3) to centre it', '', 0],
    ['Camera', ['camera'], 'chase / station', 0],
    ['Restart', ['restart'], '', 0],
  ],
});
