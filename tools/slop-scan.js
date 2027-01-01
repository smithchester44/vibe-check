#!/usr/bin/env node
/** @vibe-check-tool (the scanners skip files carrying this marker: their rule lists would match themselves)
 * slop-scan: finds the source-level tells of machine-made UI (docs/ui/tells.md) in HTML, CSS, JS/TS, JSX/TSX, Vue, Svelte and Astro.
 * No dependencies. A hit is a candidate, not a verdict: confirm it on the rendered page (tools/render-audit.js) before fixing.
 *
 *   node tools/slop-scan.js [paths...]           scan (default: .), print findings, exit 1 when any P0 is found
 *   --strict                                     also exit 1 on P1
 *   --json                                       machine-readable output
 *   --config <file>                              default .slopscan.json if present
 *   --write-baseline <file>                      record today's findings (per file and rule) and exit 0
 *   --baseline <file>                            report and fail only on findings above the baseline (adopt on an existing app)
 *   --rules                                      list the rules
 *
 * .slopscan.json: { "ignore": ["dist/**", "src/generated.css"], "off": ["TYP-12"], "severity": { "COL-5": "P1" },
 *                   "allow": { "ICN-3": ["src/legacy/**"] }, "why": { "TYP-12": "reasons are kept here, read by people" } }
 * A rule with `needs` runs only in a file matching every `needs` pattern; one with `unless` is skipped in a file matching any of them.
 * Inline: a line containing `slop-ok` (optionally `slop-ok: ID`) is skipped for that rule.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const EXT = /\.(html?|css|scss|less|js|mjs|cjs|jsx|ts|tsx|vue|svelte|astro)$/i;
const SKIP_DIR = /^(node_modules|\.git|dist|build|out|coverage|\.next|\.nuxt|\.svelte-kit|vendor|\.turbo|\.cache|\.vibe-check|vibe-check|\.claude|\.cursor|\.worktrees|\.codex)$/;
// Not the project's interface: text rules (emoji, symbols, copy) skip scripts, tests, tools and docs; every rule skips vendored libraries.
const NOT_UI = /(^|\/)(scripts?|tests?|__tests__|spec|e2e|cypress|playwright|bin|cli|tools|migrations?|fixtures?)\/|[._-](test|spec|stories)\.\w+$|\.(mjs|cjs)$/i;
const VENDOR_NAME = /(^|\/)(vendors?|third[_-]party|bower_components)\/|(jquery|swiper|bootstrap|lodash|moment|chart|d3|three|gsap|slick|owl\.carousel|select2|popper|tailwind)([.-][\w.-]*)?\.(js|css)$|[.-]bundle\.(js|css)$/i;
const vendored = (rel, src) => VENDOR_NAME.test(rel) || /^\s*\/\*[!*][\s\S]{0,400}(@license|\(c\)|copyright|MIT License|v\d+\.\d+\.\d+)/i.test(src.slice(0, 600));

// A file that imports or uses a component kit: the hand-rolled-primitive rules stay quiet there (the kit's own wrappers look hand-rolled).
// A JSX name that is an icon: it ends in Icon, or the file imports it from an icon library (MOT-13; view switches are not icon swaps).
const ICON_LIB_RE = /import\s*\{([^}]*)\}\s*from\s*['"](?:lucide-react|lucide-vue-next|lucide-svelte|@tabler\/icons-react|@heroicons\/react[^'"]*|react-icons[^'"]*|@phosphor-icons\/react|@radix-ui\/react-icons)['"]/g;
const iconCache = new Map();
function isIcon(name, src) {
  if (/Icon$/.test(name)) return true;
  if (!src) return false;
  let set = iconCache && iconCache.get(src);
  if (!set) { set = new Set(); ICON_LIB_RE.lastIndex = 0; let m; while ((m = ICON_LIB_RE.exec(src))) m[1].split(',').forEach(x => { const n = x.trim().split(/\s+as\s+/).pop(); if (n) set.add(n); }); if (iconCache) { if (iconCache.size > 200) iconCache.clear(); iconCache.set(src, set); } }
  return set.has(name);
}
const KIT_RE = /\bfrom\s+['"](?:@base-ui\/react|@base-ui-components\/react|radix-ui|@radix-ui\/|react-aria-components|react-aria\b|@react-aria\/|@ark-ui\/|reka-ui|radix-vue|bits-ui|@kobalte\/core|@angular\/aria|@angular\/cdk|@spartan-ng\/|@nuxt\/ui|@awesome\.me\/webawesome|@shoelace-style\/shoelace|@headlessui\/|@mantine\/|@chakra-ui\/|@heroui\/|@nextui-org\/|@zag-js\/|vaul|cmdk|sonner|vue-sonner|svelte-sonner|react-hot-toast|react-toastify|notistack|(?:@|~|\$lib)\/components\/ui\/|(?:\.{1,2}\/)+components\/ui\/)|<(?:wa|sl)-[a-z]|\bwebawesome\b|\bdata-bs-toggle\b/;

// where: 'src' = the whole file text; 'text' = visible strings only (text nodes between tags and string literals).
const RULES = [
  // Colour and surface
  { id: 'COL-1', sev: 'P0', where: 'src', re: /\b(from|via|to)-(indigo|violet|purple|fuchsia|pink)-\d{2,3}\b/g, msg: 'Violet/indigo/pink gradient stop: the default "AI" gradient', fix: 'One brand colour, flat; a gradient only if the brand has one, used once' },
  { id: 'COL-2', sev: 'P0', where: 'src', re: /\bbg-clip-text\b|background-clip:\s*text|-webkit-text-fill-color:\s*transparent/g, msg: 'Gradient text', fix: 'Solid ink; hierarchy from size and weight' },
  { id: 'COL-3', sev: 'P1', where: 'src', re: /--radius:\s*0\.(5|625)rem/g, msg: 'Untouched component-kit defaults', fix: 'Choose radius and neutrals from the product, record them as tokens' },
  { id: 'COL-4', sev: 'P1', where: 'src', re: /\bshadow-(indigo|violet|purple|fuchsia|pink|blue|sky|cyan|emerald|teal)-\d{2,3}\b|\bdrop-shadow-\[0_0_|box-shadow:\s*0(px)?\s+0(px)?\s+(\d{2,})px[^;}]*rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/g, test: m => !m[3] || (+m[3] >= 16 && Math.max(+m[4], +m[5], +m[6]) - Math.min(+m[4], +m[5], +m[6]) > 40), msg: 'Coloured glow shadow', fix: 'Neutral, small, offset shadow for elevation only, or a border' },
  { id: 'COL-9', sev: 'P1', where: 'src', re: /\bbackdrop-blur(-\w+)?\b|backdrop-filter:\s*blur/g, msg: 'Glassmorphism (backdrop blur)', fix: 'Opaque surface; blur only on a sticky bar over scrolling content, if at all' },
  { id: 'COL-10', sev: 'P2', where: 'src', re: /\bborder-[lt]-(2|4|8)\b[^"'`\n]{0,60}\bborder-[lt]?-?(indigo|violet|purple|blue|sky|emerald|teal|green|pink|rose|amber|orange)-\d{3}\b/g, msg: 'Accent stripe on a card or note', fix: 'Neutral rule, or colour only where it carries a state (warning, error)' },
  { id: 'COL-5', sev: 'P2', where: 'src', re: /(?<![\w-])(#000000|#ffffff|#000|#fff)\b(?!-)/gi, msg: 'Pure black or white outside the tokens', fix: 'Use the ink and surface tokens' },
  // Typography
  { id: 'TYP-1', sev: 'P0', where: 'src', re: /\buppercase\b[^"'`\n]{0,80}\btracking-(wide|wider|widest|\[)|\btracking-(wide|wider|widest|\[[^\]]+\])[^"'`\n]{0,80}\buppercase\b|text-transform:\s*uppercase[^}]{0,200}letter-spacing:\s*(0?\.\d+(em|rem)|[1-9]\d*(\.\d+)?px)|letter-spacing:\s*(0?\.\d+(em|rem)|[1-9]px)[^}]{0,200}text-transform:\s*uppercase/g, msg: 'Tracked uppercase label or eyebrow', fix: 'Sentence case at the label size; drop eyebrows the navigation already says' },
  { id: 'TYP-8', sev: 'P2', where: 'src', re: /\btracking-(tight|tighter)\b[^"'`\n]{0,60}\btext-(xs|sm|\[1[0-5]px\])\b|\btext-(xs|sm|\[1[0-5]px\])\b[^"'`\n]{0,60}\btracking-(tight|tighter)\b/g, msg: 'Negative tracking on small text', fix: 'Tighten only display sizes' },
  { id: 'TYP-12', sev: 'P2', where: 'text', re: /\s--\s|(?<=[a-z])\.\.\.(?=\s*$|\s+[a-z])/g, msg: 'Raw typographic punctuation ("--", "...")', fix: 'A word or a comma; an ellipsis character only for truncation or an action that opens more' },
  // Layout
  { id: 'LAY-5', sev: 'P2', where: 'src', re: /(?<![\w-])-?(m|p)[trblxy]?-\[(\d+)px\]|(?<![\w-])gap(-[xy])?-\[(\d+)px\]/g, test: m => { const n = +(m[2] || m[4]); return n % 4 !== 0 && n !== 1 && n !== 2 && n !== 6; }, msg: 'Spacing off the 4px scale', fix: 'Use the spacing scale' },
  // Components
  { id: 'CMP-3', sev: 'P1', where: 'src', re: /\brounded-(xl|2xl|3xl)\b[^"'`\n]{0,120}\bshadow-(md|lg|xl|2xl)\b|\bshadow-(md|lg|xl|2xl)\b[^"'`\n]{0,120}\brounded-(xl|2xl|3xl)\b/g, msg: 'Big radius plus big shadow on a surface', fix: 'Pick one: a border, or a small shadow for things that float' },
  { id: 'CMP-5', sev: 'P2', where: 'src', re: /\b(h|w|size)-(1\.5|2)\b[^"'`\n]{0,40}\brounded-full\b[^"'`\n]{0,40}\b(bg-current|bg-\w+-\d{3})\b/g, msg: 'Decorative dot before a label', fix: 'A dot only for a live state; otherwise tint and word are enough' },
  { id: 'CMP-6', sev: 'P1', where: 'src', re: /#ff5f57|#febc2e|#28c840/gi, msg: 'Fake window chrome (traffic-light dots)', fix: 'Show the real product, or nothing' },
  { id: 'CMP-7', sev: 'P1', where: 'src', re: /\b(Spotlight|BackgroundBeams|AnimatedBeam|ShimmerButton|NumberTicker|BorderBeam|Meteors|SparklesCore|AuroraBackground|RetroGrid|TypewriterEffect|MagicCard|ShineBorder|RainbowButton|MovingBorder)\b/g, msg: 'Stock effect-library component', fix: 'Remove; let content and layout carry the page' },
  { id: 'CMP-10', sev: 'P1', where: 'src', re: /(?<![\w.$])(window\.)?(alert|confirm|prompt)\(\s*['"`]/g, msg: 'Native alert/confirm/prompt', fix: 'An in-app dialog for destructive actions, undo for reversible ones' },
  { id: 'CMP-12', sev: 'P1', where: 'src', ui: true, re: /dicebear|pravatar|boring-avatars|ui-avatars\.com|robohash|randomuser\.me|placehold\.co|via\.placeholder|picsum\.photos|unsplash\.com\/random|Lorem ipsum/gi, msg: 'Placeholder identity or media', fix: 'Real data, or an honest empty state' },
  { id: 'CMP-13', sev: 'P1', where: 'src', re: /lovable-tagger|lovable\.dev|gpt-engineer|v0\.(dev|app)|bolt\.new|<meta\s+name=["']generator/gi, msg: 'Builder fingerprint left in', fix: 'Remove it' },
  // Hand-rolled primitives (docs/ui/kits.md): the piece a component kit already does properly, built by hand. Skipped in a file that uses a kit.
  { id: 'CMP-16', sev: 'P1', where: 'src', ui: true, unless: [KIT_RE, /<dialog\b|showModal\s*\(/], re: /<(?:div|section|aside|article|form)\b[^>]*?\s(?:role\s*=\s*\{?\s*["'`](?:alert)?dialog["'`]|aria-modal\s*=)|setAttribute\(\s*['"](?:role['"]\s*,\s*['"](?:alert)?dialog|aria-modal)['"]/g, msg: 'Hand-rolled dialog: role="dialog" or aria-modal on a div, no <dialog> and no kit', fix: 'The kit\'s Dialog (or native <dialog> with showModal()); delete the hand-rolled focus and Escape code' },
  { id: 'CMP-17', sev: 'P1', where: 'src', ui: true, unless: [KIT_RE], re: /\b(?:class|className)\s*=\s*\{?\s*["'`]([^"'`]*)["'`]|\{([^{}]*position:\s*fixed[^{}]*)\}/g, test: m => m[1] !== undefined ? /(^|\s)fixed(\s|$)/.test(m[1]) && /(^|\s)inset-0(\s|$)/.test(m[1]) && /(^|\s)bg-(black|gray|slate|zinc|neutral|stone)(-\d{2,3})?\/\d{1,3}(\s|$)|(^|\s)bg-opacity-\d+/.test(m[1]) : /inset:\s*0\b|top:\s*0\b[^}]*left:\s*0\b|left:\s*0\b[^}]*top:\s*0\b/.test(m[2]) && /background(-color)?:\s*rgba?\(\s*0[\s,]+0[\s,]+0\s*[,/]/.test(m[2]), msg: 'Full-screen fixed backdrop built by hand for a modal', fix: 'The kit\'s Dialog backdrop (or dialog::backdrop); one layering system for every overlay' },
  { id: 'CMP-18', sev: 'P1', where: 'src', ui: true, needs: [/mouse(enter|over)\b|onMouse(Enter|Over)\b/i], unless: [KIT_RE], re: /\b(?:class|className|id)\s*=\s*\{?\s*["'`][^"'`\n]*tooltip|getElementById\(\s*['"][\w-]*tooltip|querySelector\(\s*['"][.#][\w-]*tooltip|classList\.(?:add|toggle)\(\s*['"][\w-]*tooltip/gi, msg: 'Custom tooltip shown on mouse hover', fix: 'The kit\'s Tooltip: opens on focus too, Escape closes it, describes its trigger' },
  { id: 'CMP-19', sev: 'P1', where: 'src', ui: true, needs: [/\bon[Cc]lick\b|@click\b|on:click\b|v-on:click\b|\(click\)|addEventListener\(\s*['"]click/], unless: [KIT_RE], re: /\brole\s*=\s*\{?\s*["'`]menu["'`]|\b(?:class|className)\s*=\s*\{?\s*["'`][^"'`\n]*\bdropdown(?:-menu|-content|-list)?\b/g, msg: 'Hand-rolled dropdown or menu toggled on click', fix: 'The kit\'s Menu (arrow keys, type-ahead, Escape, focus back to the button)' },
  { id: 'CMP-20', sev: 'P1', where: 'src', ui: true, re: /<(div|span)\b([^>]*?\s(?:onClick|onclick|@click|v-on:click|on:click|\(click\))\s*=[^>]*)>/g, test: m => !/\brole\s*=/.test(m[2]), msg: 'Clickable div or span used as a button (no keyboard, no role)', fix: 'A real <button type="button"> or <a href>, or the kit\'s Button' },
  { id: 'CMP-21', sev: 'P2', where: 'src', ui: true, unless: [KIT_RE], re: /\bpeer-checked:(?:after:)?translate-x-[\w[\].\/-]+|input(?:\[type=["']?checkbox["']?\])?:checked\s*\+\s*[.\w-]*(?:slider|switch|toggle|knob)[^{]*\{[^}]*transform:\s*translateX/g, msg: 'Toggle switch built from a hidden checkbox and a sliding knob', fix: 'The kit\'s Switch, or <input type="checkbox" role="switch">' },
  { id: 'CMP-22', sev: 'P2', where: 'src', ui: true, needs: [/\bsetTimeout\s*\(/, /(^|[\s"'`])fixed(\s|["'`]|$)|position:\s*fixed/], unless: [KIT_RE], re: /\b(?:class|className|id)\s*=\s*\{?\s*["'`][^"'`\n]*\b(?:toast|snackbar)s?\b|classList\.add\(\s*['"](?:toast|snackbar)/gi, msg: 'Toast system built from a fixed container and setTimeout', fix: 'The kit\'s toast (announced to screen readers, pauses on hover and focus, errors stay)' },
  // Icons
  { id: 'ICN-1', sev: 'P0', where: 'text', re: /[\u{1F300}-\u{1FAFF}\u{1F000}-\u{1F2FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]\uFE0F?/gu, msg: 'Emoji in interface text', fix: 'An SVG icon from the one icon set, or no icon' },
  { id: 'ICN-2', sev: 'P1', where: 'text', re: /[\u2190-\u21FF\u2713-\u2717\u00D7\u2605\u2606\u260E\u2709\u27A4\u279C]|&(times|rarr|larr|check|hellip);/g, msg: 'Symbol character used as an icon', fix: 'An SVG icon, or a word' },
  { id: 'ICN-3', sev: 'P2', where: 'src', re: /\u2728|\u2726|\u2727|['"]sparkles?['"]|\bSparkles\b/g, msg: 'Sparkles as the sign for "AI"', fix: 'Name the action ("Rewrite") with a plain icon' },
  { id: 'ICN-5', sev: 'P2', where: 'src', re: /import\s*\{[^}]*\b(Zap|Rocket|Shield|BarChart3|CheckCircle2|Sparkles|Star)\b[^}]*\}\s*from\s*['"]lucide/g, msg: 'The worn generic feature icons', fix: 'Icons that name this product\'s objects, or none' },
  // Copy
  { id: 'CPY-1', sev: 'P1', where: 'text', re: /\b(Trusted|Loved|Used) by\b|\b\d{1,3}(,\d{3})*\+ (teams|users|customers|companies)\b/g, msg: 'Proof that may be invented', fix: 'Only numbers you can source; otherwise remove' },
  { id: 'CPY-2', sev: 'P0', where: 'text', re: /\b(Elevate|Supercharge|Unleash|Unlock|Reimagine|Revolutioni[sz]e) (your|the)\b|\ball-in-one (platform|solution)\b|\bBuild the future\b|\bnext[- ]generation\b/gi, msg: 'Copy that fits any product (swap test fails)', fix: 'Say what this product does for whom, with its own nouns' },
  { id: 'CPY-3', sev: 'P1', where: 'text', re: /\b(seamless(ly)?|effortless(ly)?|cutting-edge|world-class|best-in-class|game-?changing|blazing(ly)? fast|next-level|state-of-the-art|revolutionary|future-proof|AI-powered)\b/gi, msg: 'Hype vocabulary', fix: 'A concrete claim or nothing' },
  { id: 'CPY-4', sev: 'P1', where: 'text', re: /\b(Welcome back|Hey there|Oops)\b|(?<![\w:/[\]().-])[A-Za-z][A-Za-z']*!\s*$/g, msg: 'Greeting headline or exclamation', fix: 'State the content; no exclamation marks in UI' },
  { id: 'CPY-5', sev: 'P2', where: 'text', re: /^\s*(Get started|Learn more|Submit|Click here|Read more)\s*([\u2190-\u21FF\u2794-\u27BF>]|&rarr;)?\s*$/g, msg: 'Generic action label', fix: 'Verb plus object: "Save draft", "Import contacts"' },
  { id: 'CPY-8', sev: 'P2', where: 'src', ui: true, re: /placeholder=["'][^"']{30,}["']/g, msg: 'Instructional placeholder', fix: 'A label for the instruction; a short example or nothing as placeholder' },
  { id: 'CPY-10', sev: 'P1', where: 'text', re: /\bSomething went wrong\b|^\s*No (results|data|items)( found)?\.?\s*$/g, msg: 'Error or empty state that says nothing', fix: 'What happened, why, and what to do next' },
  { id: 'CPY-11', sev: 'P2', where: 'text', re: /\b(delve|pivotal|showcase|testament|underscores?|vibrant|foster|tapestry|serves as|stands as)\b/gi, msg: 'Machine prose', fix: 'Plain words' },
  // Motion
  { id: 'MOT-2', sev: 'P1', where: 'src', re: /\btransition-all\b|transition(-property)?:\s*all\b|transition:[^;}"']*\b(width|height|top|left|margin|padding)\b/g, msg: 'transition: all, or animating layout', fix: 'Transition opacity and transform, named properties only' },
  { id: 'MOT-3', sev: 'P2', where: 'src', re: /\banimate-(pulse|ping|bounce)\b/g, msg: 'Looping decorative animation', fix: 'Loop only for a live process (a loader)' },
  { id: 'MOT-5', sev: 'P1', where: 'src', re: /easeOutBack|easeInOutBack|easeInBack|\belastic\b|cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/g, test: m => !m[1] || +m[2] > 1 || +m[4] > 1 || +m[2] < 0 || +m[4] < 0, msg: 'Overshoot or bounce easing on UI state', fix: 'ease-out (enter), ease-in (exit), no overshoot' },
  { id: 'MOT-6', sev: 'P1', where: 'src', re: /\bhover:(scale-\d+|-?translate-y-[\w.[\]]+)\b/g, msg: 'Hover lift or scale', fix: 'A background or border change on interactive elements only' },
  { id: 'MOT-7', sev: 'P1', where: 'src', re: /\b(CountUp|NumberTicker|useCountUp)\b/g, msg: 'Count-up numbers', fix: 'Show the number' },
  { id: 'MOT-13', sev: 'P2', where: 'src', ui: true, re: /\?\s*<([A-Z][\w.]*)\b[^<>]*?\/>\s*:\s*<([A-Z][\w.]*)\b[^<>]*?\/>/g, test: (m, src) => m[1] !== m[2] && isIcon(m[1], src) && isIcon(m[2], src), msg: 'One icon swapped hard for another', fix: 'Crossfade with a blur (both mounted, ~200ms; Swap in templates/ui/feel.tsx); a disclosure turns one chevron' },
  { id: 'MOT-14', sev: 'P2', where: 'src', re: /\boverscroll-(?:[xy]-)?none\b|overscroll-behavior(?:-[xy])?:\s*none\b/g, msg: 'A dead stop at the scroll edge', fix: 'Keep the elastic overscroll (overscroll-behavior: contain stops chaining); nudge at the ends of keyboard navigation' },
  { id: 'MOT-17', sev: 'P2', where: 'src', re: /\bduration-(?:[5-9]\d\d|\d{4,})\b|\b(?:transition|animation)(?:-duration)?:[^;}"'`]*?(?<![\w.-])(?:0?\.[5-9]\d*s|[1-9]\d*(?:\.\d+)?s|[5-9]\d\dms|\d{4,}ms)\b[^;}"'`]*/g, test: m => !/infinite|spin|progress|shimmer|skeleton|sweep|marquee/i.test(m[0]), msg: 'Interface motion of 500ms or longer', fix: 'Press ~120ms, swaps ~200ms, entrances under 300ms (Doherty threshold: answer within 400ms)' },
  { id: 'STA-10', sev: 'P2', where: 'src', re: /await\s+(?:sleep|delay|wait)\(\s*\d{3,}\s*\)|new Promise\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*setTimeout\(\s*\1\s*,\s*\d{3,}\s*\)/g, msg: 'A wait in the code before the answer shows', fix: 'Show the change at once; never an artificial delay (a retry back-off is fine: say so with vibe-ok)' },
  // Data viz
  { id: 'VIZ-3', sev: 'P2', where: 'src', re: /\b(PieChart|DoughnutChart)\b|type:\s*['"](pie|doughnut)['"]|\byAxisID\b|\bsecondaryAxis\b/g, msg: 'Pie/donut or dual axes', fix: 'Bars sorted by value; small multiples instead of two axes' },
  // Dark mode
  { id: 'DRK-2', sev: 'P1', where: 'src', re: /filter:\s*invert\(/g, msg: 'Dark mode by inversion', fix: 'Design the dark tokens' },
  { id: 'DRK-5', sev: 'P2', where: 'src', re: /\bbg-white\b(?![/\w-])|\btext-black\b(?![/\w-])/g, msg: 'Fixed colour that breaks in the other theme', fix: 'Use the surface and ink tokens' },
];

// Project-wide rules: the tell is the absence of something anywhere in the scanned code.
const PROJECT_RULES = [
  { id: 'MOT-1', sev: 'P0', has: /@keyframes|animation:|transition:|\btransition(-\w+)?\b|\banimate-/, lacks: /prefers-reduced-motion|useReducedMotion|motion-reduce:|motion-safe:/, msg: 'Motion with no prefers-reduced-motion path anywhere', fix: 'Add a reduced-motion rule that removes movement (keep opacity changes)' },
  { id: 'CMP-1', sev: 'P0', has: /outline:\s*(none|0)\b|\boutline-none\b/, lacks: /focus-visible/, msg: 'Focus outline removed and no :focus-visible style anywhere', fix: 'A visible :focus-visible ring on every interactive element' },
];

function parseArgs(argv) {
  const o = { paths: [], json: false, strict: false, config: null, baseline: null, writeBaseline: null, rules: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true; else if (a === '--strict') o.strict = true; else if (a === '--rules') o.rules = true;
    else if (a === '--config') o.config = argv[++i]; else if (a === '--baseline') o.baseline = argv[++i];
    else if (a === '--write-baseline') o.writeBaseline = argv[++i];
    else if (a.startsWith('--')) { console.error('Unknown option ' + a); process.exit(2); } else o.paths.push(a);
  }
  if (!o.paths.length) o.paths.push('.');
  return o;
}

function globRe(g) {
  return new RegExp('^' + g.split('**').map(p => p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')).join('.*') + '$');
}

function walk(p, out) {
  let st; try { st = fs.statSync(p); } catch (e) { console.error('Not found: ' + p); process.exit(2); }
  if (st.isFile()) { out.push(p); return; }
  for (const name of fs.readdirSync(p)) {
    const full = path.join(p, name);
    let s; try { s = fs.statSync(full); } catch (e) { continue; }
    if (s.isDirectory()) { if (!SKIP_DIR.test(name)) walk(full, out); } else if (EXT.test(name) && !/\.min\.(js|css)$/.test(name)) out.push(full);
  }
}

/** Visible strings: text between tags, and string literals of at least two characters that contain a letter or a symbol. */
function textSegments(src) {
  const segs = [];
  const tagText = />([^<>{}]{2,600})</g; let m;
  while ((m = tagText.exec(src))) segs.push({ at: m.index + 1, s: m[1] });
  const lit = /'((?:[^'\\\n]|\\.){2,600})'|"((?:[^"\\\n]|\\.){2,600})"|`((?:[^`\\]|\\.){2,1200})`/g;
  while ((m = lit.exec(src))) {
    const s = m[1] || m[2] || m[3] || '';
    if (/^[\w./:@#?&=%-]+$/.test(s) && !/\s/.test(s)) continue; // identifiers, paths, URLs, class tokens
    { const toks = s.trim().split(/\s+/); if (toks.length >= 2 && toks.filter(t => /^[!\w[\]:/.%#()&>*@,=+'"-]+$/.test(t) && /[-:[]/.test(t)).length / toks.length >= 0.6) continue; } // a class list
    const inner = s.split(/<[^>]*>/); let off = m.index + 1;
    for (const part of inner) { if (part.trim()) segs.push({ at: off, s: part }); off += part.length; }
  }
  return segs;
}

/**
 * Comments blanked out (same length, newlines kept, so offsets and line numbers hold): JS/CSS block and line comments and HTML comments.
 * Strings, template literals and regex literals are stepped over so a "//" or quote inside them is not taken for a comment.
 */
function stripComments(src) {
  const out = src.split(''), n = src.length, blank = (i, j) => { for (let k = i; k < j && k < n; k++) if (out[k] !== '\n') out[k] = ' '; };
  let i = 0, prev = '';
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '<' && src.startsWith('<!--', i)) { const e = src.indexOf('-->', i + 4); const j = e < 0 ? n : e + 3; blank(i, j); i = j; continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); const j = e < 0 ? n : e + 2; blank(i, j); i = j; continue; }
    if (c === '/' && d === '/' && src[i - 1] !== ':') { let j = src.indexOf('\n', i); if (j < 0) j = n; blank(i, j); i = j; continue; }
    if (c === '"' || c === "'" || c === '`') { let j = i + 1; while (j < n && src[j] !== c) { if (src[j] === '\\') j++; else if (src[j] === '\n' && c !== '`') break; j++; } i = j + 1; prev = c; continue; }
    if (c === '/' && /[(,=:[!&|?{};+\-*%<>~^]$|^$/.test(prev)) { let j = i + 1, cls = false; while (j < n && src[j] !== '\n') { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; else if (src[j] === '/' && !cls) break; j++; } if (src[j] === '/') { i = j + 1; prev = 'x'; continue; } }
    if (!/\s/.test(c)) prev = c;
    i++;
  }
  return out.join('');
}

function lineOf(src, idx) { let n = 1; for (let i = 0; i < idx && i < src.length; i++) if (src.charCodeAt(i) === 10) n++; return n; }

function scan(files, cfg, root) {
  const off = new Set(cfg.off || []), allow = cfg.allow || {}, sevOver = cfg.severity || {};
  const ignore = (cfg.ignore || []).map(globRe);
  const allowRe = Object.fromEntries(Object.entries(allow).map(([k, v]) => [k, v.map(globRe)]));
  const findings = [], proj = PROJECT_RULES.map(r => ({ r, has: null, lacks: false }));
  for (const file of files) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (ignore.some(re => re.test(rel))) continue;
    const raw = fs.readFileSync(file, 'utf8'), src = stripComments(raw);
    if (vendored(rel, raw) || raw.slice(0, 400).indexOf('@vibe-check-tool') > -1) continue;
    const uiText = !NOT_UI.test(rel);
    const lines = raw.split('\n');
    const text = uiText ? textSegments(src) : [];
    for (const r of RULES) {
      if (off.has(r.id) || (allowRe[r.id] || []).some(re => re.test(rel)) || (r.ui && !uiText)) continue;
      if ((r.needs && !r.needs.every(re => re.test(src))) || (r.unless && r.unless.some(re => re.test(src)))) continue;
      const hits = [];
      if (r.where === 'src') { r.re.lastIndex = 0; let m; while ((m = r.re.exec(src))) { if (!r.test || r.test(m, src)) hits.push({ at: m.index, match: m[0] }); if (m[0] === '') r.re.lastIndex++; } }
      else for (const seg of text) { r.re.lastIndex = 0; let m; while ((m = r.re.exec(seg.s))) { if (!r.test || r.test(m)) hits.push({ at: seg.at + m.index, match: m[0] }); if (m[0] === '') r.re.lastIndex++; } }
      for (const h of hits) {
        const line = lineOf(src, h.at), lt = lines[line - 1] || '';
        if (/slop-ok(?!:)/.test(lt) || new RegExp('slop-ok:\\s*[\\w, -]*\\b' + r.id + '\\b').test(lt)) continue;
        findings.push({ id: r.id, sev: sevOver[r.id] || r.sev, file: rel, line, match: h.match.slice(0, 80), msg: r.msg, fix: r.fix });
      }
    }
    for (const p of proj) { if (off.has(p.r.id)) continue; if (!p.has && p.r.has.test(src)) p.has = rel; if (p.r.lacks.test(src)) p.lacks = true; }
  }
  for (const p of proj) if (p.has && !p.lacks) findings.push({ id: p.r.id, sev: sevOver[p.r.id] || p.r.sev, file: p.has, line: 0, match: '', msg: p.r.msg, fix: p.r.fix });
  return findings;
}

function counts(findings) { const c = {}; for (const f of findings) { const k = f.file + '\u0000' + f.id; c[k] = (c[k] || 0) + 1; } return c; }

function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.rules) { for (const r of RULES.concat(PROJECT_RULES)) console.log(r.id.padEnd(7) + r.sev + '  ' + r.msg); return; }
  const root = process.cwd();
  const cfgPath = o.config || (fs.existsSync('.slopscan.json') ? '.slopscan.json' : null);
  const cfg = cfgPath ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
  const files = []; for (const p of o.paths) walk(p, files);
  let findings = scan(files, cfg, root);
  if (o.writeBaseline) {
    const c = counts(findings), out = {};
    for (const k of Object.keys(c).sort()) { const [f, id] = k.split('\u0000'); (out[f] = out[f] || {})[id] = c[k]; }
    fs.mkdirSync(path.dirname(o.writeBaseline), { recursive: true });
    fs.writeFileSync(o.writeBaseline, JSON.stringify(out, null, 2) + '\n');
    console.log('Baseline written: ' + findings.length + ' findings in ' + Object.keys(out).length + ' files -> ' + o.writeBaseline);
    return;
  }
  if (o.baseline) {
    const base = JSON.parse(fs.readFileSync(o.baseline, 'utf8')), seen = {};
    // A project-wide finding is filed under whichever file came first, so it is known when the baseline has it anywhere.
    const wide = new Set(PROJECT_RULES.map(r => r.id)), known = id => Object.values(base).some(b => b[id]);
    findings = findings.filter(f => { if (wide.has(f.id)) return !known(f.id); const k = f.file + '\u0000' + f.id; seen[k] = (seen[k] || 0) + 1; return seen[k] > ((base[f.file] || {})[f.id] || 0); });
  }
  const order = { P0: 0, P1: 1, P2: 2 };
  findings.sort((a, b) => order[a.sev] - order[b.sev] || a.file.localeCompare(b.file) || a.line - b.line);
  const n = { P0: 0, P1: 0, P2: 0 }; findings.forEach(f => n[f.sev]++);
  if (o.json) console.log(JSON.stringify({ files: files.length, counts: n, findings }, null, 2));
  else {
    for (const f of findings) console.log(f.sev + ' ' + f.id.padEnd(7) + f.file + (f.line ? ':' + f.line : '') + '  ' + f.msg + (f.match ? '  [' + f.match.replace(/\s+/g, ' ') + ']' : '') + '\n       fix: ' + f.fix);
    console.log('\nslop-scan: ' + files.length + ' files, P0 ' + n.P0 + ', P1 ' + n.P1 + ', P2 ' + n.P2 + (o.baseline ? ' (new since baseline)' : '') + '. Hits are candidates: confirm on the rendered page.');
  }
  if (n.P0 || (o.strict && n.P1)) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { RULES, PROJECT_RULES, KIT_RE, scan, textSegments, stripComments };
