/* THE M4A3'S VOICES EACH FRAME (PLAN_M4A3_Sherman_Tank 14, T9), on the shared synthesised voices (SND: everything synthesised, no
   files). The Ford GAA, a V8: four firings a revolution, from its idle (about 550 rpm) to its governed 2,600, a heavy exhaust beat; the
   tracks: a clatter that quickens with her speed (a track link's pitch, 6 in: about 6.6 links a second at 1 m/s) and their squeal
   in a turn; the ground's rumble. Inside (first person) the engine is muffled at the forward stations and loud at none (the engine is
   behind the fighting compartment's bulkhead); head out, more of the tracks. The one-shot sounds are where they happen: the 75's
   report (heavier inside the turret), the machine guns (the shared gun voice), a hit ringing on her armour (tdRing). */
SIMS.add({
  id: 'm4a3',
  sound: (S, { t, set, live, cockpit }) => {
    const e = S.e,
      run = live && DRV.engine && !(TDMG && TDMG.out),
      rpm = run ? Math.max(500, DRV.rpm || 550) : 0,
      fire = (rpm / 60) * 4,
      v = Math.abs(DRV.v || 0),
      sv = camMode === 1 ? STATION.view() : null,
      headOut = !cockpit || (sv && (sv.out || (!sv.blk && !sv.peri && !sv.inside && !sv.sight && !sv.tur && !sv.map)));
    set(e.o1.frequency, Math.max(20, fire));
    set(e.o2.frequency, Math.max(20, fire * 1.008));
    set(e.o3.frequency, Math.max(10, fire / 2));
    set(e.bl.frequency, Math.max(10, (rpm / 60) * 2));
    set(e.lfo.frequency, 3 + (rpm / 60) * 0.2);
    set(e.lfoG.gain, 0.08 + 0.1 * (1 - (DRV.thr || 0)));
    set(e.f.frequency, (180 + (DRV.thr || 0) * 300 + rpm * 0.05) * (headOut ? 1 : 0.6));
    set(e.raspG.gain, 0.08 + (DRV.thr || 0) * 0.25);
    set(e.out.gain, run ? (0.3 + 0.35 * (DRV.thr || 0)) * S.eng * (headOut ? 1 : 0.7) : 0, 0.15);
    /* the tracks: the clatter's pitch with her speed, louder head out; their squeal in a turn */
    const turn = Math.max(DRV.latL || 0, DRV.latR || 0, Math.abs((DRV.ai && DRV.ai.tu) || 0));
    set(S.w.f.frequency, 180 + v * 45 + turn * 900);
    set(S.w.g.gain, live ? Math.min(0.5, v / 8) * (headOut ? 0.5 : 0.3) * S.eng * 3 + (live && v > 0.5 ? turn * 0.08 : 0) : 0, 0.08);
    set(S.r.g.gain, live ? Math.min(1, v / 6) * 0.6 : 0, 0.1);
    set(S.wg.gain, 0, 0.05);
  },
});
/* a hit on her armour: a shell's or a bomb's a clang, then the ring dying away; a bullet's a short sharp tick, no ring (the user's,
   2026-12-12: under the MG nests the bullets' rings, one a second or more, sounded like beeping) */
function tdRing(big) {
  if (!SND.on || !SND.ctx) return;
  if (!big) return void SND.burst(3200, 1600, 0.035, 0.07, 3, 'bandpass');
  SND.burst(2200, 900, 0.25, 0.5, 4, 'bandpass');
  SND.tone(1450, 1380, 0.9, 0.12, 'triangle');
}
