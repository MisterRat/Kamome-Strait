/* the mission menu: built from the current simulator's missions (its role's missions: [id, title, what it is, ...]); picking one
   closes the menu, starts the game the first time, and hands the mission to the role (missionPick) */
let MENU = [],
  menuOpen = false,
  menuSel = 0; /* menuOpen = the pause popup is showing its Missions (or Training) tab */
const menuList = $$('menuList');
let menuEl = menuList; /* the list the keys work on: the missions', or the Training tab's (trainList) */
function menuFill(el, list) {
  el.innerHTML = '';
  list.forEach((it, i) => {
    const b = document.createElement('button');
    b.innerHTML = '<b>' + it[1] + '</b><span>' + it[2] + '</span>';
    b.onclick = () => (menuUse(el), menuPick(i));
    b.onmouseenter = () => (menuUse(el), menuHi(i));
    el.appendChild(b);
  });
}
/* which list the keys work on; the Training tab's is filled as it opens (every drill is in by then) */
function menuUse(el) {
  menuEl = el;
  MENU = el === menuList ? SIMS.cur.missions : SIMS.cur.training();
}
function menuBuild() {
  menuFill(menuList, SIMS.cur.missions);
  menuUse(menuList);
}
function trainBuild() {
  const el = $$('trainList');
  if (!el) return;
  menuFill(el, SIMS.cur.training());
  menuUse(el);
}
menuBuild();
function menuHi(i) {
  if (!MENU.length) return;
  menuSel = (i + MENU.length) % MENU.length;
  [...menuEl.children].forEach((b, j) => b.classList.toggle('sel', j === menuSel));
}
function menuMove(d) {
  menuHi(menuSel + d);
}
function toggleMenu() {
  if (docsOpen) return;
  if (pmOpen && pmTab === 'mis') pmShow(false);
  else pmShow(true, 'mis');
}
function menuPick(i) {
  const it = MENU[i];
  pmOpen = false;
  menuOpen = false;
  $$('pm').style.display = 'none';
  pmPrev = false;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const first = !started;
  if (first) {
    started = true;
    audio();
    $$('start').style.display = 'none';
  }
  SIMS.cur.missionPick(it, first);
}
$$('goMenu').onclick = () => toggleMenu();

reset();
