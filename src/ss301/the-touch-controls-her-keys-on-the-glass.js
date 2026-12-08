/* =====================================================================================================================
   RONCADOR'S TOUCH CONTROLS (phones and tablets; the shared MOB): buttons that press her keys (the shared PX, as the controller's).
   The left thumb has the conn and every FIRE (the user's rule: aiming and firing on different thumbs: the right thumb drags the
   view, which trains the periscope and the gun); the right side has the stations and the station's own buttons.
     left:  AHEAD / ASTERN (a bell), the course arrows (held), DIVE / SURFACE, DEEPER / SHALLOWER; at the periscope, the TDC and the
            gun: FIRE; at the 40 mm and the 20 mm: FIRE (held; the right thumb's drag aims), AHEAD, DIVE, ASTERN
     right: the stations 1-9 along the top; below them the station's own: the periscope's MARK, SCOPE, POWER; the TDC's AUTO and
            SALVO; sound's MARK and PING; the gun's RANGE + / -; the diving station's PLANES and RISE / DIVE (held); the radio's REPORT
   ===================================================================================================================== */
const STCH = { el: null, ctx: '' };
function subTouchBuild() {
  const el = document.createElement('div');
  el.id = 'subTouch';
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8;font:bold 12px sans-serif;color:#eee';
  el.innerHTML = '<div id="stL" style="position:absolute;left:10px;bottom:12px;display:grid;grid-template-columns:repeat(2,64px);gap:6px"></div><div id="stS" style="position:absolute;right:10px;top:58px;display:flex;gap:4px"></div><div id="stR" style="position:absolute;right:10px;bottom:12px;display:grid;grid-template-columns:repeat(2,64px);gap:6px"></div>';
  document.body.appendChild(el);
  const S = el.querySelector('#stS');
  for (let n = 1; n <= 9; n++) S.appendChild(subTouchBtn(String(n), 'Digit' + n, false, 34));
  return el;
}
function subTouchBtn(label, code, hold, w) {
  const b = document.createElement('div');
  b.textContent = label;
  b.style.cssText = 'pointer-events:auto;user-select:none;touch-action:none;background:rgba(20,28,36,.72);border:1px solid rgba(201,163,90,.7);border-radius:8px;height:' + (w ? 34 : 40) + 'px;' + (w ? 'width:' + w + 'px;' : '') + 'display:flex;align-items:center;justify-content:center;text-align:center';
  const id = 'st' + label + code;
  b.onpointerdown = (e) => (e.preventDefault(), hold ? pxHold(id, code, true) : pxTap(code), (b.style.background = 'rgba(201,163,90,.55)'));
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => (hold && pxHold(id, code, false), (b.style.background = 'rgba(20,28,36,.72)'));
  return b;
}
function subTouch() {
  if (!MOB) return;
  if (!STCH.el) STCH.el = subTouchBuild();
  const on = started && !paused && !PHOTO.on && !SUBB.refit;
  STCH.el.style.display = on ? '' : 'none';
  if (!on) return;
  const c = subPadCtx();
  if (c + SREC.on === STCH.ctx) return;
  STCH.ctx = c + SREC.on;
  pxRelease('st');
  const L = STCH.el.querySelector('#stL'),
    R = STCH.el.querySelector('#stR');
  L.innerHTML = R.innerHTML = '';
  const fire = c === 'scope' || c === 'tdc' || c === 'ct';
  const left = [['AHEAD', 'KeyW'], ['ASTERN', 'KeyS'], ['◀', 'KeyA', 1], ['▶', 'KeyD', 1], ['DIVE', 'KeyZ'], ['SURFACE', 'KeyX'], ['DEEPER', 'PageDown'], ['SHALLOWER', 'PageUp']];
  if (fire) left.splice(0, 2, ['FIRE', 'KeyF'], ['AHEAD', 'KeyW']);
  if (c === 'gun') left.splice(0, 8, ['FIRE', 'KeyF'], ['AHEAD', 'KeyW'], ['RANGE +', 'PageUp'], ['RANGE -', 'PageDown'], ['◀', 'KeyQ', 1], ['▶', 'KeyE', 1]);
  if (c === 'walk') left.splice(0, 8, ['FORWARD', 'KeyW', 1], ['BACK', 'KeyS', 1], ['◀', 'KeyA', 1], ['▶', 'KeyD', 1], ['RUN', 'ShiftLeft', 1]);
  if (c === 'aa') left.splice(0, 8, ['FIRE', 'KeyF', 1], ['AHEAD', 'KeyW'], ['DIVE', 'KeyZ'], ['ASTERN', 'KeyS']);
  for (const [t, k, h] of left) L.appendChild(subTouchBtn(t, k, !!h));
  const right = {
    scope: [[SREC.on ? 'PHOTO' : 'MARK', 'Space'], ['SCOPE', 'KeyR'], ['POWER', 'KeyL'], ['CAMERA', 'KeyC']],
    tdc: [['AUTO', 'KeyJ'], ['SALVO', 'Backspace'], ['SPEED -', 'BracketLeft'], ['SPEED +', 'BracketRight']],
    sound: [['MARK', 'Space'], ['PING', 'KeyR'], ['◀', 'KeyQ', 1], ['▶', 'KeyE', 1]],
    dive: [['PLANES', 'KeyT'], ['VENTS', 'KeyV'], ['RISE', 'KeyR', 1], ['DIVE', 'KeyF', 1]],
    radio: [['REPORT', 'Space'], ['CAMERA', 'KeyC']],
    chase: [['RIG', 'KeyM'], ['GO DEEP', 'KeyG'], ['TIME +', 'Home'], ['TIME 1x', 'End']],
  }[c] || [['RIG', 'KeyM'], ['CAMERA', 'KeyC']];
  for (const [t, k, h] of right) R.appendChild(subTouchBtn(t, k, !!h));
}
