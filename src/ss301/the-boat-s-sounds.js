/* =====================================================================================================================
   RONCADOR'S SOUNDS (R9, PLAN_Roncador_SS-301 12): made from the shared synthesiser (SND.tone, SND.burst, SND.boom), nothing
   recorded. The diving alarm's two blasts (the klaxon's "ah-oo-gah"), the escorts' pinging on the hull, the high-pressure air
   blowing, a torpedo leaving the tube (the impulse air), the depth charges (SND.boom: the escorts' piece), the bells answered.
   ===================================================================================================================== */
const SUBSND = { ping: -99, blowT: 0 };
const sndOn = () => typeof SND !== 'undefined' && SND.on && started && !paused;
function sndAlarm() {
  if (!sndOn()) return;
  for (const d of [0, 0.75]) (SND.tone(330, 520, 0.55, 0.16, 'sawtooth', d), SND.tone(165, 260, 0.55, 0.08, 'square', d));
}
function sndTube() {
  if (sndOn()) SND.burst(900, 120, 0.9, 0.18, 1.2, 'lowpass'), SND.tone(90, 40, 0.6, 0.12, 'sine');
}
function sndBell() {
  if (sndOn()) SND.tone(1320, 1320, 0.25, 0.05, 'triangle'), SND.tone(1320, 1320, 0.25, 0.05, 'triangle', 0.3);
}
/* each frame: the pinging she hears, the air blowing */
function sndTick(dt) {
  if (!sndOn()) return;
  if (SASW.ping > SUBSND.ping) {
    SUBSND.ping = SASW.ping;
    const near = SHIPPING.L.some((s) => s.esc && s.esc.mode !== 'screen' && Math.hypot(s.m.position.x - pos.x, s.m.position.z - pos.z) < 3000);
    SND.tone(1450, 1400, near ? 0.5 : 0.35, near ? 0.09 : 0.035, 'sine');
  }
  if (SUBP.blow) {
    SUBSND.blowT -= dt;
    if (SUBSND.blowT <= 0) (SUBSND.blowT = 0.9), SND.burst(2400, 1800, 1.0, 0.06, 0.6, 'highpass');
  }
}
