#!/usr/bin/env node
/** @vibe-check-tool (the scanners skip files carrying this marker: their rule lists would match themselves)
 * render-audit: checks what the browser actually painted, which no source scan can see (docs/ui/tells.md "dom:" detectors, docs/ui/gates.md).
 *
 * Two ways to run it:
 *  1. With Playwright (in the target project, or `npx -y playwright install chromium` once):
 *       node tools/render-audit.js <url> [--widths 1440,1024,390] [--out vibe-check/screens] [--theme dark] [--wait 800] [--json]
 *         [--storage key=value ...] (localStorage set before the page loads: a signed-in test user, a dismissed tour)
 *         [--before state.js] (run in the page after it loads, before measuring: open a dialog, fill a form, pick a tab;
 *          the file's code may return a promise)
 *     Screenshots each width into --out and prints findings; exit 1 on any P0.
 *     Several pages: pass several URLs. A page behind a login: start the app with a test user, or use way 2.
 *  2. Without Node: open the page, paste `auditPage` (printed by `node tools/render-audit.js --snippet`) into the console, read the table.
 *
 * Checks (each a candidate; look at the screenshot before fixing): horizontal overflow, clipped text, text contrast (painted background,
 * translucent layers composited), text under 12px, targets under 24px, controls without a name, images without alt, uppercase tracked small
 * labels, monospace on non-code text, figures without tabular numerals, fonts declared but not loaded, how many sizes/weights/families/
 * text colours, nested framed boxes (card in a card), focus with no visible ring, primary fills per region.
 * Widths under 600 open as a phone (touch on, 844 tall, 568 at 320 and under) and add the MOB checks (docs/ui/mobile.md): targets under
 * 44px, fields under 16px, zoom blocked, focus taken on load, bare 100vh, how much of the screen fixed bars take, page length, heading order.
 */
'use strict';
const path = require('path');

/* The audit itself: runs in the page, returns { findings, stats }. Kept dependency-free so it can be pasted into a console. */
function auditPage() {
  const out = [], stats = {}, openedOn = document.activeElement; // before the focus check moves it
  const add = (id, sev, el, msg, extra) => { if (out.length > 400) return; out.push({ id, sev, el: describe(el), msg: msg + (extra ? ' ' + extra : '') }); };
  function describe(el) {
    if (!el || !el.tagName) return '';
    const id = el.id ? '#' + el.id : '', cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    const t = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return el.tagName.toLowerCase() + id + cls + (t ? ' "' + t + '"' : '');
  }
  const visible = el => { const r = el.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2) return false; // also screen-reader-only text (1px)
    if (el.closest && el.closest('.sr-only, .visually-hidden, [hidden]')) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
  const rgba = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // The background a text element sits on: translucent layers composited over the nearest opaque one; null when an image or gradient is under it.
  function bgOf(el) {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
      const c = rgba(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; }
    }
    let base = [255, 255, 255];
    const root = rgba(getComputedStyle(document.documentElement).backgroundColor); if (root && root[3] > 0.99) base = root.slice(0, 3);
    for (let i = layers.length - 1; i >= 0; i--) { const c = layers[i]; base = [0, 1, 2].map(k => c[k] * c[3] + base[k] * (1 - c[3])); }
    return base;
  }
  const docW = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > docW + 1) add('LAY-1', 'P0', document.documentElement, 'The page scrolls sideways', document.documentElement.scrollWidth + 'px wide in ' + docW + 'px');

  const texts = new Set(), sizes = {}, weights = {}, families = {}, colours = {};
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const n = tw.currentNode; if (n.nodeValue.trim() && n.parentElement && !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(n.parentElement.tagName)) texts.add(n.parentElement); }
  let contrastFails = 0;
  for (const el of texts) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10), text = (el.innerText || el.textContent || '').trim();
    sizes[fs] = (sizes[fs] || 0) + 1; weights[fw] = (weights[fw] || 0) + 1;
    const fam = cs.fontFamily.split(',')[0].replace(/['"]/g, '').trim(); families[fam] = (families[fam] || 0) + 1;
    colours[cs.color] = (colours[cs.color] || 0) + 1;
    // Contrast: 4.5:1, or 3:1 for large text (24px, or 18.66px bold).
    const fg = rgba(cs.color), bg = bgOf(el);
    if (fg && bg && fg[3] > 0.3 && !el.closest('[aria-hidden="true"], [disabled], [aria-disabled="true"]')) {
      const large = fs >= 24 || (fs >= 18.66 && fw >= 700), need = large ? 3 : 4.5, r = ratio(fg, bg);
      if (r < need && contrastFails++ < 60) add('DRK-1', 'P0', el, 'Text contrast ' + r.toFixed(2) + ':1, needs ' + need + ':1');
    }
    if (fs < 12 && text.length > 1 && !/^\d{1,3}$/.test(text)) add('TYP-7', 'P1', el, 'Text under 12px (' + fs + 'px)');
    if (cs.textTransform === 'uppercase' && parseFloat(cs.letterSpacing) > 0.03 * fs && fs <= 15) add('TYP-1', 'P0', el, 'Tracked uppercase label');
    if (/mono|courier|consolas|menlo/i.test(cs.fontFamily) && !/[{}();=<>\/\\_$#@]|\d/.test(text) && !el.closest('pre, code, kbd, samp')) add('TYP-5', 'P2', el, 'Monospace on text that is not code or a figure');
    if (/^[\s$\u00A3\u20AC\u00A5+\-\u2212]*\d[\d,.\s%kKmMbB$\u00A3\u20AC\u00A5]*$/.test(text) && text.length >= 2 && !/tabular-nums/.test(cs.fontVariantNumeric) && el.closest('td, th, [class*="stat"], [class*="kpi"], [class*="metric"], [class*="count"]')) add('TYP-6', 'P2', el, 'Figure without tabular numerals');
    // Squeezed: a column so narrow the text breaks a word or two per line (cards crushed at phone width).
    if (text.length >= 12 && el.getBoundingClientRect().width < 3.2 * fs && el.getBoundingClientRect().height > 3.5 * (parseFloat(cs.lineHeight) || fs * 1.3)) add('LAY-1', 'P0', el, 'Text squeezed into a column ' + Math.round(el.getBoundingClientRect().width) + 'px wide');
    if (cs.overflow === 'hidden' || cs.overflowX === 'hidden') { if (el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && el.clientWidth > 0) add('LAY-1', 'P1', el, 'Text clipped by its box'); }
  }
  stats.fontSizes = Object.keys(sizes).length; stats.fontWeights = Object.keys(weights).length; stats.families = Object.keys(families); stats.textColours = Object.keys(colours).length;
  if (stats.fontSizes > 10) add('TYP-4', 'P2', document.body, stats.fontSizes + ' distinct font sizes on one screen');
  if (stats.fontWeights > 4) add('TYP-4', 'P2', document.body, stats.fontWeights + ' distinct font weights');
  if (stats.textColours > 9) add('COL-8', 'P2', document.body, stats.textColours + ' distinct text colours');
  if (document.fonts && document.fonts.check) for (const f of stats.families) { if (/^(system-ui|-apple-system|sans-serif|serif|monospace|ui-\w+|inherit|initial|Arial|Helvetica|Times New Roman|Georgia|Courier New|Segoe UI|Roboto)$/i.test(f)) continue; try { if (!document.fonts.check('16px "' + f + '"')) add('TYP-11', 'P1', document.body, 'Font "' + f + '" is declared but not loaded'); } catch (e) { /* odd family name */ } }

  // Controls: a name, a size you can hit, a visible focus ring.
  const controls = [...document.querySelectorAll('a[href], button, [role="button"], input:not([type="hidden"]), select, textarea, [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"]')].filter(visible);
  stats.controls = controls.length;
  for (const el of controls) {
    const name = (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.value || el.getAttribute('placeholder') || '').trim()
      || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) || el.closest('label') || el.getAttribute('aria-labelledby') || (el.querySelector('img[alt]:not([alt=""])'));
    if (!name) add('ICN-7', 'P0', el, 'Control with no accessible name');
    const r = el.getBoundingClientRect(), inline = /^inline$/.test(getComputedStyle(el).display) && !!(el.parentElement && (el.parentElement.innerText || '').trim().length > (el.innerText || '').trim().length); // a link in running text is exempt (WCAG 2.5.8)
    if (!inline && (r.width < 24 || r.height < 24) && !/^(checkbox|radio)$/.test(el.type)) add('CMP-9', 'P1', el, 'Target ' + Math.round(r.width) + 'x' + Math.round(r.height) + 'px, under 24x24');
  }
  // Phones: only where a finger is the pointer, on a screen narrow enough to be one (docs/ui/mobile.md). Before the focus check: focusing a field may put bars away.
  if (document.documentElement.clientWidth < 600 && matchMedia('(pointer: coarse)').matches) {
    const tall = document.documentElement.clientHeight, wide = document.documentElement.clientWidth, px = v => parseFloat(v) || 0;
    const inText = el => /^inline/.test(getComputedStyle(el).display) && !!el.parentElement && [...el.parentElement.childNodes].some(n => n.nodeType === 3 && /\w{2}/.test(n.nodeValue)); // a link in a sentence is exempt
    // What a finger can hit: the box, or a positioned pseudo-element that makes it bigger. A label counts for the box or field it names.
    const hit = el => {
      const boxes = [el, el.closest('label'), el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')].filter(Boolean).map(e => e.getBoundingClientRect()).map(r => [r.width, r.height]);
      for (const p of ['::before', '::after']) { const cs = getComputedStyle(el, p); if (cs.content !== 'none' && cs.position === 'absolute') boxes.push([px(cs.width), px(cs.height)]); }
      return boxes.find(b => b[0] >= 43.5 && b[1] >= 43.5) || boxes[0];
    };
    let small = 0;
    for (const el of controls) { if (inText(el)) continue; const b = hit(el); if (b[0] < 43.5 || b[1] < 43.5) { small++; add('MOB-1', 'P1', el, 'Touch target ' + Math.round(b[0]) + 'x' + Math.round(b[1]) + 'px, under 44x44'); } }
    const typed = 'textarea, select, input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"]):not([type="button"]):not([type="submit"]):not([type="reset"])';
    for (const el of document.querySelectorAll(typed)) { const fs = px(getComputedStyle(el).fontSize); if (visible(el) && fs < 16) add('MOB-2', 'P1', el, 'Field text ' + fs + 'px: iOS zooms the page when it is under 16px'); }
    const meta = document.querySelector('meta[name="viewport"]'), says = meta ? meta.content : '';
    if (!meta) add('MOB-3', 'P0', document.documentElement, 'No viewport tag: a phone shows the desktop page, shrunk');
    else if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*(0|1)(\.\d+)?\s*(,|$)/i.test(says)) add('MOB-3', 'P0', document.documentElement, 'Zoom is blocked by the viewport tag');
    if (openedOn && openedOn.matches(typed)) add('MOB-3', 'P1', openedOn, 'A field takes focus as the screen opens, so the keyboard covers it');
    // A later dvh or svh line replaces 100vh in the parsed rule, so what is left is bare.
    const rules = list => { for (const r of list) { if (r.cssRules && r.cssRules.length && !(r.media && !matchMedia(r.media.mediaText).matches)) rules(r.cssRules); if (!r.style || !r.selectorText) continue; for (const k of ['height', 'minHeight']) if (/^100vh$/.test(r.style[k])) { let el; try { el = [...document.querySelectorAll(r.selectorText)].find(visible); } catch (e) { continue; } if (el) add('MOB-4', 'P1', el, 'Bare 100vh is taller than the screen while the browser bar shows: use dvh or svh'); } } };
    for (const s of document.styleSheets) { let list; try { list = s.cssRules; } catch (e) { continue; } rules(list); } // another site's stylesheet cannot be read
    // Rows of the screen covered by bars that stay put. Whole-screen layers are not bars.
    const covered = new Set();
    for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if (!/^(fixed|sticky)$/.test(cs.position) || !visible(el) || cs.pointerEvents === 'none' || el.closest('[role="dialog"], dialog, [popover]')) continue; const r = el.getBoundingClientRect(); if (r.width < wide * 0.6 || r.height > tall * 0.7 || (cs.position === 'sticky' && r.top > 1 && r.bottom < tall - 1)) continue; for (let y = Math.max(0, Math.floor(r.top)); y < Math.min(tall, r.bottom); y++) covered.add(y); }
    const share = covered.size / tall; if (share > (wide < 360 ? 0.34 : 0.25)) add('MOB-5', 'P1', document.body, 'Fixed bars cover ' + Math.round(share * 100) + '% of the screen');
    // The longest thing that scrolls: the page, or an app's own scrolling area.
    const long = Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll('body *')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > tall * 0.4).map(e => e.scrollHeight)) / tall;
    stats.screensLong = Math.round(long * 10) / 10; stats.smallTargets = small; stats.fixedBars = Math.round(share * 100) + '%';
    if (long * tall > 8440) add('MOB-6', 'P2', document.body, 'The page is ' + stats.screensLong + ' phone screens long, over ten of an ordinary phone: change shapes, do not only stack them');
    const above = [];
    for (const el of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) { if (!visible(el)) continue; const n = +el.tagName[1], fs = px(getComputedStyle(el).fontSize); while (above.length && above[above.length - 1].n >= n) above.pop(); const up = above[above.length - 1]; if (up && fs > up.fs + 0.5) add('MOB-7', 'P1', el, 'A lower heading is larger (' + Math.round(fs) + 'px) than the ' + up.el.tagName.toLowerCase() + ' above it (' + Math.round(up.fs) + 'px)'); above.push({ n, fs, el }); }
  }
  // Focus ring: focus the first 40 controls and compare outline and shadow with the resting state.
  const prev = document.activeElement; let noRing = 0;
  for (const el of controls.slice(0, 40)) {
    const a = getComputedStyle(el), before = a.outlineStyle + a.outlineWidth + a.boxShadow + a.borderColor + a.backgroundColor;
    try { el.focus({ preventScroll: true }); } catch (e) { continue; }
    if (document.activeElement !== el) continue;
    const b = getComputedStyle(el), after = b.outlineStyle + b.outlineWidth + b.boxShadow + b.borderColor + b.backgroundColor;
    if (before === after || (b.outlineStyle === 'none' && b.boxShadow === 'none' && before === after)) { if (noRing++ < 10) add('CMP-1', 'P0', el, 'No visible focus style'); }
  }
  try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch (e) { /* page moved on */ }
  for (const img of document.querySelectorAll('img')) if (visible(img) && !img.hasAttribute('alt')) add('ICN-7', 'P1', img, 'Image with no alt');
  // Card in a card: a framed box (border or shadow, own background) inside another framed box.
  const framed = el => { const cs = getComputedStyle(el); return (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && parseFloat(cs.borderLeftWidth) > 0) || (cs.boxShadow !== 'none' && !/inset/.test(cs.boxShadow)); };
  let nested = 0;
  for (const el of document.querySelectorAll('div, section, article, aside, li')) {
    if (nested > 8 || !visible(el) || !framed(el) || el.getBoundingClientRect().height < 60) continue;
    if (el.matches('input, select, textarea, button, table *, [role="dialog"] > *')) continue;
    const parent = el.parentElement && el.parentElement.closest('div, section, article, aside');
    if (parent && framed(parent) && parent.getBoundingClientRect().height > el.getBoundingClientRect().height + 20 && !parent.matches('[role="dialog"], dialog, body')) { nested++; add('LAY-2', 'P1', el, 'A framed box inside a framed box'); }
  }
  // LAY-12: an app's content floating in a narrow centred column on a wide screen (empty gutters on both sides). Measured from the text
  // actually painted below the first 64px (headers often span the width).
  if (innerWidth >= 1600) {
    let l = Infinity, r = -Infinity;
    for (const el of texts) { if (!visible(el)) continue; const b = el.getBoundingClientRect(); if (b.top < 64 || b.width < 4) continue; l = Math.min(l, b.left); r = Math.max(r, b.right); }
    if (isFinite(l) && l > innerWidth * 0.12 && innerWidth - r > innerWidth * 0.12 && (r - l) < innerWidth * 0.7) add('LAY-12', 'P1', document.body, 'Content sits in a centred column ' + Math.round(r - l) + 'px wide with empty gutters (' + Math.round(l) + 'px and ' + Math.round(innerWidth - r) + 'px): fill the width, left-aligned; cap only reading text');
  }
  // COL-15: flat and monotonal. Nothing raised (a non-inset shadow) outside the floating layers, and the large regions of the screen within
  // 8 points of lightness (L*) of each other: nothing tells the eye where to look.
  {
    const area = innerWidth * innerHeight, tones = new Set(); let raised = false;
    const fixedEls = Array.from(document.querySelectorAll('body *')).filter(e => getComputedStyle(e).position === 'fixed');
    const floating = el => el.closest('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"], [role="status"], [role="alert"], [aria-live], dialog, [popover], [data-slot*="popover"], [data-slot*="menu"]') || fixedEls.some(f => f.contains(el));
    for (const el of document.querySelectorAll('body, body *')) {
      if (el.matches('script, style, svg *, input, button, textarea, select') || !visible(el) || floating(el)) continue;
      const b = el.getBoundingClientRect(), a = Math.max(0, Math.min(b.right, innerWidth) - Math.max(b.left, 0)) * Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0));
      if (a < area * 0.02) continue;
      const cs = getComputedStyle(el);
      if (cs.boxShadow !== 'none' && !/^\s*inset/.test(cs.boxShadow) && cs.boxShadow.split(/,(?![^(]*\))/).some(x => !/inset/.test(x))) raised = true;
      if (a < area * 0.06) continue;
      const bg = bgOf(el); if (bg) { const y = lum(bg); tones.add(Math.round(y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y)); } // perceptual lightness L*
    }
    const ls = Array.from(tones), span = ls.length ? Math.max(...ls) - Math.min(...ls) : 0;
    stats.surfaceLightness = ls.sort((x, y) => x - y); stats.raisedSurface = raised;
    if (!raised && span < 8) add('COL-15', 'P1', document.body, 'The screen is flat: its large regions span ' + span + ' points of lightness (L*) and nothing is raised; give chrome, canvas and the work their own levels (craft.md, Depth and texture)');
  }
  // Emoji painted as interface.
  for (const el of texts) { if (/\p{Extended_Pictographic}/u.test(el.textContent || '') && visible(el) && !el.closest('textarea, [contenteditable]')) { add('ICN-1', 'P0', el, 'Emoji in the interface'); break; } }
  return { url: location.href, width: innerWidth, theme: document.documentElement.dataset.theme || '', stats, findings: out };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--snippet')) { console.log('const auditPage = ' + auditPage.toString() + ';\nconsole.table(auditPage().findings);'); return; }
  const opt = (k, d) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : d; };
  const opts = k => args.map((a, i) => (a === k ? args[i + 1] : null)).filter(Boolean);
  const storage = opts('--storage').map(kv => { const i = kv.indexOf('='); return [kv.slice(0, i), kv.slice(i + 1)]; });
  const beforeFile = opt('--before', ''), before = beforeFile ? require('fs').readFileSync(beforeFile, 'utf8') : '';
  const urls = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !['--json'].includes(args[i - 1])));
  if (!urls.length) { console.error('Usage: node tools/render-audit.js <url> [more urls] [--widths 1440,1024,390] [--out vibe-check/screens] [--theme dark] [--json] | --snippet'); process.exit(2); }
  const widths = String(opt('--widths', '1440,1024,390')).split(',').map(Number), outDir = opt('--out', 'vibe-check/screens'), wait = +opt('--wait', 800), theme = opt('--theme', '');
  let chromium;
  // Playwright from the target, the kit, the global install, or NODE_PATH; so an existing install anywhere is used.
  const where = [process.cwd(), __dirname, path.join(__dirname, '..')];
  try { where.push(require('child_process').execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()); } catch (e) { /* no npm on PATH */ }
  (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean).forEach(p => where.push(p));
  for (const name of ['playwright', 'playwright-core', '@playwright/test']) { try { chromium = require(require.resolve(name, { paths: where })).chromium; break; } catch (e) { /* try the next */ } }
  if (!chromium) { console.error('Playwright is not installed here. Install it once (`npm i -g playwright && npx playwright install chromium`, or `npm i -D playwright` in the target), or use --snippet in a browser console.'); process.exit(2); }
  const fs = require('fs');
  fs.mkdirSync(outDir, { recursive: true });
  let browser;
  try { browser = await chromium.launch({ headless: true }); } catch (e) { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  const all = [];
  for (const url of urls) for (const w of widths) {
    const phone = w < 600;
    const page = await browser.newPage({ viewport: { width: w, height: phone ? (w <= 320 ? 568 : 844) : 900 }, hasTouch: phone, isMobile: phone, colorScheme: theme === 'dark' ? 'dark' : 'light' });
    const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    if (storage.length) await page.addInitScript(kv => { try { kv.forEach(([k, v]) => localStorage.setItem(k, v)); } catch (e) { /* no storage on this origin */ } }, storage);
    try { await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }); } catch (e) { await page.goto(url, { waitUntil: 'load', timeout: 30000 }); }
    await page.waitForTimeout(wait);
    if (before) { await page.evaluate(code => Promise.resolve((0, eval)(code)), before); await page.waitForTimeout(400); } // vibe-ok: ENG-X2 the operator's own setup script, never page data
    const slug = url.replace(/^https?:\/\//, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'page';
    const file = path.join(outDir, (theme ? theme + '-' : '') + w + '-' + slug + '.png');
    await page.screenshot({ path: file, fullPage: true });
    const res = await page.evaluate(auditPage);
    errors.slice(0, 5).forEach(m => res.findings.push({ id: 'STA-0', sev: 'P1', el: '', msg: 'Console error: ' + m.slice(0, 160) }));
    res.screenshot = file; all.push(res); await page.close();
  }
  await browser.close();
  const n = { P0: 0, P1: 0, P2: 0 }; all.forEach(r => r.findings.forEach(f => n[f.sev]++));
  if (args.includes('--json')) console.log(JSON.stringify({ counts: n, pages: all }, null, 2));
  else {
    for (const r of all) {
      console.log('\n' + r.url + ' at ' + r.width + 'px  (' + r.screenshot + ')  sizes ' + r.stats.fontSizes + ', weights ' + r.stats.fontWeights + ', text colours ' + r.stats.textColours + ', families ' + r.stats.families.join(' / ') + (r.stats.screensLong ? ', ' + r.stats.screensLong + ' screens long, fixed bars ' + r.stats.fixedBars : ''));
      const seen = {};
      for (const f of r.findings) { const k = f.id + f.msg.replace(/[\d.]+/g, '#'); seen[k] = (seen[k] || 0) + 1; if (seen[k] <= 3) console.log('  ' + f.sev + ' ' + f.id.padEnd(6) + f.msg + (f.el ? '  ' + f.el : '')); else if (seen[k] === 4) console.log('  ...more like the line above'); }
    }
    console.log('\nrender-audit: P0 ' + n.P0 + ', P1 ' + n.P1 + ', P2 ' + n.P2 + '. Look at the screenshots before fixing.');
  }
  if (n.P0) process.exitCode = 1;
}

if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(2); });
module.exports = { auditPage };
