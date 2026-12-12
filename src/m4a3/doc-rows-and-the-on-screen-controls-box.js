/* THE M4A3'S DOC ROWS AND ITS ON-SCREEN CONTROLS BOX (as the PCE's): the Controls page's keyboard and controller tables (kbDoc, padDoc:
   [label, binding ids or literal html, note, box line, 'box' = box only]; the shared help builds them), and the controls box (H): short,
   only what the player needs where he is (the chase view or his station), for the keyboard and the controller (from the controller's
   table, TPX). */
SIMS.add({
  id: 'm4a3',
  kbDoc: [
    ['Drive', 'W accelerator &middot; S brakes (stopped: backs her) &middot; A / D the left / right laterals', 'from the chase view and the driver; at the other stations the commander orders the AI driver', 0],
    ['Stations', ['st1', 'st2', 'st3', 'st4', 'st5'], 'press again for the next view', 0],
    ['Commander (1)', 'G the orders (again: the gunner\'s fire commands, the radio, closed) &middot; Q / E choose &middot; Space gives it &middot; head out: Q / E the grease gun or a grenade, F fires or throws &middot; 1 again: buttoned up, the map board', '', 0],
    ['Map board (1, third view)', 'mouse: place, pick or drag a waypoint, drag the chart, wheel zooms &middot; Enter engages the route &middot; Backspace removes a waypoint &middot; 1 back to head out', '', 0],
    ['Gunner (2)', 'click the view, then the mouse aims the main gun &middot; Space or the left button fires it &middot; F or the right button, held: the machine gun beside it &middot; Z the stabilizer (Hardcore: holds the gun steady while she rocks on the move, but the loader is slower with the breech bobbing; in the game it is always on) &middot; Q / E the next round (AP armour-piercing, HE high-explosive, smoke) &middot; 2 again: the next sight', '', 0],
    ['Loader (3)', 'Space takes the round, rams it, closes the breech &middot; Q / E the round (Hardcore: where your hand goes) &middot; 3 again: head out, F the .50, held', '', 0],
    ['Driver (4)', ['parkBrake'], 'parking brake; 4 again: buttoned up, the controls', 0],
    ['Driver, Hardcore', ['gearUp', 'gearDn', 'clutch', 'starter', 'battery'], 'E / Q gears, Shift clutch, R starter, V battery', 0],
    ['Bow gunner (5)', 'F fires the bow gun, held (at the periscope: 5 twice); head out, Q / E the weapon in hand (the grease gun, a grenade) and F fires it or throws', '', 0],
    ['Small arms', 'the commander and the bow gunner head out: an M3 grease gun and hand grenades (Q / E choose, F fires or throws); bailing out, the crew take them', '', 0],
    ['Damage', ['ext', 'bail'], 'the extinguishers have two goes', 0],
    ['Driving into things', 'she rolls over tents, crates, people, jeeps, trucks and guns and flattens them; buildings, tanks and sandbag revetments stop her, coral walls give way &middot; anything of ours she crushes comes off the mission\'s or drill\'s score', '', 0],
    ['Centre the turret', ['targets'], 'at every station and from the chase view: the gun turned to the front and level (the controller: click the right stick, R3)', 0],
    ['Sight rings', 'at the gunner\'s sights and at the machine guns: an orange ring on each enemy in reach shows where to aim, allowing for the round\'s drop, its flight time and his movement; grey: out of range &middot; Display options &gt; Sight rings (Hardcore: none)', '', 0],
    ['Where to go', 'a green marker shows where the mission or drill wants her next, with its distance; off the screen, an arrow points the way to turn &middot; Display options &gt; Aids', '', 0],
    ['Missions and training drills', ['pause'], 'the menu\'s Missions and Training tabs', 0],
    ['Camera', ['camera', 'clear'], '', 0],
    ['Photo mode', ['photo'], '', 0],
    ['Mouse', 'chase: drag to circle, wheel to zoom &middot; station: drag to look round &middot; sights: aims the main gun &middot; Esc frees it', '', 0],
    ['Restart', ['restart'], '', 0],
    ['Menus', ['pause', 'manual'], '', 0],
    ['Display', ['help', 'map', 'mapOut', 'mapIn', 'quality', 'mute'], '', 0],
  ],
  padDoc: [
    ['Drive', 'Left stick: up the accelerator, down the brakes (stopped: backs her), left / right the laterals', '', 0],
    ['Look round', 'Right stick: the view stays where you leave it; at the gunner\'s sights it aims the main gun; click the stick (R3) to centre the turret', '', 0],
    ['Stations', 'LB / RB: the station before / after; from the chase view, back to the station', '', 0],
    ['Camera', ['camera'], 'chase / station', 0],
    ...tankPadDoc(),
    ['Bail out', 'LB and RB held together for a second and a half', '', 0],
    ['Restart', ['restart'], '', 0],
    ['Menus', () => padText('pause') + ' opens the pause menu &middot; LB / RB switch tabs &middot; D-pad up / down and A choose &middot; B closes &middot; right stick scrolls these pages &middot; ' + padText('manual') + ' opens this manual', '', 0],
  ],
  helpBody: () => {
    TBOX.ctx = '';
    tankHelpBox();
  },
});
/* the controls box, rebuilt when the player's place changes */
const TBOX = { ctx: '' };
function tankHelpBox() {
  const c = tpxCtx(),
    key = c + (camMode == 1 ? STATION.sub : '') + (FM.on ? 'h' : '') + (c === 'cmd' && CMD.menu ? 'o' : '');
  if (key === TBOX.ctx) return;
  TBOX.ctx = key;
  const kb = {
    chase: ['<b>W / S</b> accelerator / brakes &middot; <b>A / D</b> laterals', '<b>1-5</b> stations: commander, gunner, loader, driver, bow gunner', '<b>O</b> minimap'],
    cmd: ['<b>G</b> orders (again: gunner, radio) &middot; <b>Q / E</b> choose &middot; <b>Space</b> give', STATION.sub === 0 ? '<b>Q / E</b> the weapon in hand (the grease gun, a grenade) &middot; <b>F</b> fire it (a grenade: throw) &middot; <b>1</b> buttoned up' : '<b>1</b> the map board', 'drag to look round'],
    map: ['Mouse: waypoints, drag the chart, wheel zooms', '<b>Enter</b> engage the route &middot; <b>Backspace</b> remove a waypoint', '<b>1</b> back to head out'],
    gun: ['Click the view, then the mouse aims the main gun', '<b>Left click</b> / <b>Space</b> fire the main gun &middot; <b>Right click</b> / <b>F</b>, held: the machine gun', '<b>Q / E</b> the next round &middot; ' + (FM.on ? '<b>Z</b> stabilizer &middot; ' : '') + '<b>2</b> next sight &middot; <b>Esc</b> the menu'],
    ldr: ['<b>Space</b> take the round, ram it, close the breech', '<b>Q / E</b> the round' + (FM.use('load') ? ' your hand goes to' : '')],
    drv: ['<b>W / S</b> accelerator / brakes &middot; <b>A / D</b> laterals &middot; <b>B</b> parking brake', FM.use('gearbox') || FM.use('start') ? '<b>E / Q</b> gears &middot; <b>Shift</b> clutch &middot; <b>V</b> battery &middot; <b>R</b> starter' : '', '<b>4</b> next view'],
    bow: [STATION.sub === 0 ? '<b>Q / E</b> the weapon in hand (the grease gun, a grenade) &middot; <b>F</b> fire it (a grenade: throw)' : '<b>F</b> the bow gun, held', '<b>5</b> next view'],
  }[c];
  const tail = '<b>' + kbText('targets') + '</b> centre the turret &middot; <b>' + kbText('camera') + '</b> ' + (camMode == 1 ? 'chase view' : 'to the station') + ' &middot; <b>' + kbText('pause') + '</b> menu';
  $$('hkBody').innerHTML = '<b style="color:var(--acc)">CONTROLS</b> (' + kbText('help') + ' hides)<br>' + [...kb, tail].filter(Boolean).join('<br>');
  const hp = $$('hpBody');
  if (hp) hp.innerHTML = '<b style="color:var(--acc)">CONTROLS &ndash; CONTROLLER</b><br>' + [...tankPadHelp(c), '<b>Y</b> camera &middot; <b>Back</b> menu'].join('<br>');
}
if (SIMS.on('m4a3')) buildHelp();
