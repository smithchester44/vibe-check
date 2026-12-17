const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function render(el, items) {
  el.innerHTML = items.map(i => '<li>' + esc(i.name) + '</li>').join('');
}
export function load(raw) {
  try { return JSON.parse(raw); } catch (e) { /* a corrupt draft is discarded on purpose: the server copy is the source of truth */ }
  return null;
}
