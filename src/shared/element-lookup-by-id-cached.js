/* $$(id): the page's elements by id, looked up once and remembered */
const _el = {},
  $$ = (id) => _el[id] || (_el[id] = document.getElementById(id));
/* setHTML(e, html): an element's contents, written only when they differ from what this last wrote there: the same text put in again every
   frame made the browser take the element apart and lay the page out again for nothing. Returns true if it wrote. (An element written this
   way is written only this way.) */
const setHTML = (e, html) => {
  if (e._html === html) return false;
  e.innerHTML = e._html = html;
  return true;
};
