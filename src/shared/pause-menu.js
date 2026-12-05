/* ---- pause menu ---- */
let pmOpen = false,
  pmPrev = false,
  pmTab = 'set',
  pmFocus = 0;
function pmBuild() {
  const l = $$('pmList');
  let h = '',
    g = '';
  for (const i of UI.items) {
    if (!UI.applies(i)) continue;
    if (i.g !== g) {
      g = i.g;
      h += '<div class="gh">' + g.toUpperCase() + '</div>';
    }
    h +=
      '<label><input type="checkbox" data-id="' +
      i.id +
      '" ' +
      (UI.vis(i.id) ? 'checked' : '') +
      '> ' +
      (MOB ? i.label.replace(/ \([A-Z]\)$/, '') : i.label) +
      '</label>';
  }
  l.innerHTML = h;
  l.querySelectorAll('input').forEach((c) => (c.onchange = () => UI.set(c.dataset.id, c.checked)));
  $$('pmGfx')
    .querySelectorAll('button')
    .forEach((b) => b.classList.toggle('on', b.dataset.q === QL.mode));
}
const PM_PANE = { set: 'pmPaneS', trn: 'pmPaneT', mis: 'pmPaneM', about: 'pmPaneA', ctl: 'pmPaneC', ops: 'pmPaneO', hc: 'pmPaneH' },
  PM_BTN = { set: 'pmTabS', trn: 'pmTabT', mis: 'pmTabM', about: 'pmTabA', ctl: 'pmTabC', ops: 'pmTabO', hc: 'pmTabH' },
  PM_TABS = ['set', 'trn', 'mis', 'about', 'ctl', 'ops', 'hc'].filter((k) => $$(PM_BTN[k])) /* Training only on a page that has it */,
  INFO_TABS = ['about', 'ctl', 'ops', 'hc'];
let pmInfo = SIMS.cur.docsTab; /* the help page the info tabs open on */
function pmSetTab(tab) {
  pmTab = tab;
  if (INFO_TABS.includes(tab)) pmInfo = tab;
  menuOpen = pmOpen && (tab === 'mis' || tab === 'trn');
  for (const k of PM_TABS) {
    $$(PM_PANE[k]).style.display = k === tab ? '' : 'none';
    $$(PM_BTN[k]).classList.toggle('on', k === tab);
  }
  $$('pm').classList.add('wide'); /* every tab uses the wide box, so the whole tab row fits */
  $$('pmBox').scrollTop = 0;
  try {
    $$(PM_BTN[tab]).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } catch (e) {
    logWarn('tab scroll', e);
  }
  if (tab === 'set') {
    pmBuild();
    pmFocus = 0;
    pmMark();
  } else if (tab === 'trn') {
    trainBuild();
    menuHi(0);
  } else if (tab === 'mis') {
    menuUse(menuList);
    menuHi(Math.max(0, MENU.findIndex((m) => m[0] === trn.mode)));
  }
}
function pmCycle(d) {
  pmSetTab(PM_TABS[(PM_TABS.indexOf(pmTab) + d + PM_TABS.length) % PM_TABS.length]);
}
function pmShow(v, tab) {
  if (v) {
    if (docsOpen) return;
    if (!pmOpen) {
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock() /* the menu needs the pointer */;
      pmPrev = paused;
      paused = true;
      pmOpen = true;
      $$('pm').style.display = 'flex';
    }
    pmSetTab(tab || pmTab);
  } else if (pmOpen) {
    pmOpen = false;
    menuOpen = false;
    $$('pm').style.display = 'none';
    paused = pmPrev;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
}
function pauseMenu(v) {
  v = !!v;
  if (v) {
    if (!started) return;
    pmShow(true, 'set');
  } else pmShow(false);
}
/* the pause menu's Main Menu: leaves the game for the main menu (the page without a simulator chosen: Kamome Strait's menu, or a
   game's own start screen). The first press asks for a second, so a stray click does not end a game. */
{
  const b = document.createElement('button');
  b.id = 'pmMain';
  b.textContent = 'Main Menu';
  let armed = 0;
  b.onclick = () => {
    if (performance.now() - armed < 3000) return void (location.href = location.pathname);
    armed = performance.now();
    b.textContent = 'Leave the game? Press again';
    setTimeout(() => (b.textContent = 'Main Menu'), 3000);
  };
  if ($$('pmRestart')) $$('pmRestart').after(b);
}
