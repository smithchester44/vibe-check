#!/usr/bin/env node
/** @vibe-check-tool (the scanners skip files carrying this marker: their rule lists would match themselves)
 * inspect: the automated half of a vibe-check. Surveys a target repo, runs the scanners (and the page audit when given a URL), and writes
 * <target>/vibe-check/report.md and report.json: every finding with its rule, evidence, and the skill that fixes it. The judgement half
 * (screens, code review, behaviour contracts) is the agent's, following AGENTS.md; it appends to the same report.
 *
 *   node tools/inspect.js [target=.] [--url http://localhost:3000 [--url ...]] [--out vibe-check] [--json]
 *   node tools/inspect.js [target=.] --survey      print the survey (stack, kit, recommended kit) as JSON and write nothing:
 *                                                   what the agent needs for the foundation decision (docs/ui/foundations.md)
 *
 * Exit code 0 whatever it finds (it is an inspection, not a gate), 2 when the target does not exist; the gates are slop-scan and code-scan with --strict.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const KIT = path.resolve(__dirname, '..');
const slop = require('./slop-scan.js');
const code = require('./code-scan.js');

// Which skill fixes which family of rule, and where the rule is written down.
const ROUTE = [
  [/^CMP-(1[6-9]|2[0-3])$/, 'component-kit', 'docs/ui/kits.md', 'as the foundation decision says'],
  [/^(COL|TYP)-/, 'deslop', 'docs/ui/tells.md', 'ui-direction first when colour or type needs a new direction'],
  [/^(LAY|CMP|ICN|MOT|VIZ|DRK)-/, 'deslop', 'docs/ui/tells.md', ''],
  [/^MOB-/, 'phone-fit', 'docs/ui/mobile.md', ''],
  [/^CPY-/, 'deslop', 'docs/ui/tells.md', 'copy pass'],
  [/^STA-/, 'component-contract', 'docs/ui/contracts.md', ''],
  [/^ENG-S/, 'ship-check', 'docs/eng/guardrails.md', 'rotate first, then remove'],
  [/^ENG-(T|30|33|47)/, 'tdd', 'docs/eng/principles.md', ''],
  [/^ENG-(C|46b)/, 'ship-check', 'docs/eng/guardrails.md', ''],
  [/^ENG-D/, 'vibe-check', 'AGENTS.md', 'install the working agreement'],
  [/^ENG-/, 'diff-review', 'docs/eng/anti-patterns.md', 'then cut-complexity'],
];
const route = id => { const r = ROUTE.find(x => x[0].test(id)) || [null, 'diff-review', 'docs/', '']; return { skill: r[1], doc: r[2], note: r[3] }; };

// Not the app: agent workspaces (copies of the repo some coding agents keep inside it), the installed kit and its report folder.
const NOT_APP = /(^|\/)(\.claude|\.cursor|\.worktrees|\.codex|\.vibe-check|vibe-check)\//;

// Component kits by package (a name ending in / is a scope prefix). docs/ui/kits.md says which to choose.
const KITS = [
  ['@base-ui/react', 'Base UI'], ['@base-ui-components/react', 'Base UI (pre-1.0 package name)'], ['radix-ui', 'Radix'], ['@radix-ui/', 'Radix'],
  ['react-aria-components', 'React Aria'], ['@ark-ui/', 'Ark UI'], ['reka-ui', 'Reka UI'], ['radix-vue', 'Radix Vue (now Reka UI)'], ['bits-ui', 'Bits UI'],
  ['@kobalte/core', 'Kobalte'], ['@angular/aria', 'Angular Aria'], ['@angular/cdk', 'Angular CDK'], ['@spartan-ng/', 'Spartan'], ['@nuxt/ui', 'Nuxt UI'],
  ['@awesome.me/webawesome', 'Web Awesome'], ['@shoelace-style/shoelace', 'Shoelace (sunset: move to Web Awesome)'], ['@headlessui/', 'Headless UI'],
  ['@mantine/core', 'Mantine'], ['@chakra-ui/react', 'Chakra UI'], ['@heroui/', 'HeroUI'], ['@nextui-org/', 'NextUI (now HeroUI)'],
  ['primevue', 'PrimeVue (check its licence)'], ['primereact', 'PrimeReact (check its licence)'], ['primeng', 'PrimeNG (check its licence)'], ['@material/web', 'Material Web (maintenance mode)'],
];
const HANDROLLED = /^CMP-(1[6-9]|2[0-2])$/;

/** The UI stack, the kits present (package.json, shadcn's components.json, a kit loaded from a CDN) and the kit docs/ui/kits.md recommends. */
function kitSurvey(root, deps, uiFiles, hasUi, componentsJson) {
  const d = n => !!deps[n];
  const stack = d('next') ? 'Next.js' : d('react') || d('react-dom') || d('preact') ? 'React' : d('nuxt') ? 'Nuxt' : d('vue') ? 'Vue'
    : d('@sveltejs/kit') || d('svelte') ? 'Svelte' : d('solid-js') ? 'Solid' : d('@angular/core') ? 'Angular' : d('@builder.io/qwik') ? 'Qwik'
    : uiFiles.some(f => /\.[jt]sx$/.test(f)) ? 'React' : uiFiles.some(f => /\.vue$/.test(f)) ? 'Vue' : uiFiles.some(f => /\.svelte$/.test(f)) ? 'Svelte' : hasUi ? 'no framework' : 'none'; // no manifest: go by file types
  const kits = [];
  for (const [pkg, name] of KITS) if ((pkg.endsWith('/') ? Object.keys(deps).some(k => k.startsWith(pkg)) : d(pkg)) && !kits.includes(name)) kits.push(name);
  // neu is copied in by the shadcn CLI and has no package of its own: its folder is the only sign of it.
  if (uiFiles.some(f => /[\\/]ui[\\/]neu[\\/]/.test(f))) kits.push('neu');
  for (const f of uiFiles) {
    if (!/\.html?$/i.test(f)) continue;
    let t = ''; try { t = fs.readFileSync(f, 'utf8'); } catch (e) { continue; } // unreadable file: nothing to learn from it
    if (/@awesome\.me\/webawesome|webawesome\.(loader|css)|<wa-[a-z]/.test(t) && !kits.includes('Web Awesome')) kits.push('Web Awesome');
    if (/@shoelace-style\/shoelace|<sl-[a-z]/.test(t) && !kits.some(k => /^Shoelace/.test(k))) kits.push('Shoelace (sunset: move to Web Awesome)');
  }
  let shadcn = null;
  for (const f of ['components.json', 'apps/web/components.json'].concat(componentsJson || [])) {
    const p = path.join(root, f); if (!fs.existsSync(p)) continue;
    let style = ''; try { style = String(JSON.parse(fs.readFileSync(p, 'utf8')).style || ''); } catch (e) { style = '?'; } // an unreadable components.json still says shadcn is there
    shadcn = { file: f, style, flavour: kits.includes('Base UI') ? 'Base UI' : kits.includes('Radix') ? 'Radix' : '' };
  }
  const own = {
    'React': ['shadcn/ui on Base UI', 'npx shadcn@latest init'], 'Next.js': ['shadcn/ui on Base UI', 'npx shadcn@latest init'],
    'Vue': ['shadcn-vue on Reka UI', 'npx shadcn-vue@latest init'], 'Nuxt': ['Nuxt UI', 'npx nuxi module add ui'],
    'Svelte': ['shadcn-svelte on Bits UI', 'npx shadcn-svelte@latest init'], 'Solid': ['Kobalte', 'npm i @kobalte/core'],
    'Angular': ['Angular Aria + CDK (or Spartan)', 'ng add @angular/cdk && npm i @angular/aria'], 'Qwik': ['Qwik UI headless (pre-1.0)', 'npm i @qwik-ui/headless'],
    'no framework': ['native <dialog>, popover and <details> plus Web Awesome (free core)', 'a pinned <link> and <script type="module"> from jsDelivr (docs/ui/kits.md)'],
  }[stack] || null;
  const react = stack === 'React' || stack === 'Next.js';
  const full = kits.filter(k => /^(Base UI|React Aria|Mantine|Chakra UI|HeroUI|Ark UI)$/.test(k));
  let foundation;
  if (stack === 'none') foundation = { option: '-', text: 'no interface: skip both questions' };
  else if (react && kits.includes('neu')) foundation = { option: 'B', text: 'stay on neu (shadcn on Radix); replace the hand-rolled copies beside it' };
  else if (react && shadcn && shadcn.flavour === 'Radix') foundation = { option: 'B', text: 'stay on shadcn with Radix; move a component to Base UI only when it is touched' };
  else if (react && full.length) foundation = { option: 'B', text: 'stay on ' + full[0] + '; replace the hand-rolled copies beside it' };
  else if (react) foundation = { option: 'A', text: 'adopt shadcn/ui on Base UI in place' };
  else foundation = { option: 'A', text: 'rebuild in React with shadcn/ui on Base UI (staying: ' + (own ? own[0] : 'the stack\'s kit') + ')' };
  return { stack, kits, shadcn, recommended: own ? { kit: own[0], install: own[1] } : null, foundation };
}

function sh(cmd, args, cwd) { try { return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024 }).trim(); } catch (e) { return ''; } }

/** What the target is: languages, frameworks, commands, tests, CI, UI, size and history; and the mode that fits. */
function survey(root) {
  const s = { root, git: !!sh('git', ['rev-parse', '--is-inside-work-tree'], root), branch: sh('git', ['branch', '--show-current'], root), commits: +(sh('git', ['rev-list', '--count', 'HEAD'], root) || 0), dirty: !!sh('git', ['status', '--porcelain'], root) };
  // -z: without it git quotes and escapes names that are not plain ASCII.
  const files = sh('git', ['ls-files', '-co', '--exclude-standard', '-z'], root).split('\0').filter(f => f && !NOT_APP.test(f));
  s.files = files.length;
  const ext = {}; files.forEach(f => { const m = f.match(/\.(\w+)$/); if (m) ext[m[1].toLowerCase()] = (ext[m[1].toLowerCase()] || 0) + 1; });
  s.extensions = Object.fromEntries(Object.entries(ext).sort((a, b) => b[1] - a[1]).slice(0, 12));
  let pkg = null; try { pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); } catch (e) { /* not node */ }
  // The app may live in a subfolder (web/, apps/*, packages/*, frontend/): every package.json up to three levels down counts.
  const deps = {};
  [pkg].concat(files.filter(f => /(^|\/)package\.json$/.test(f) && f !== 'package.json' && f.split('/').length <= 4 && !/node_modules/.test(f)).map(f => { try { return JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); } catch (e) { return null; } }))
    .filter(Boolean).forEach(p => Object.assign(deps, p.dependencies, p.devDependencies));
  s.componentsJson = files.filter(f => /(^|\/)components\.json$/.test(f) && f.split('/').length <= 4);
  const has = n => fs.existsSync(path.join(root, n));
  s.packageManager = has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : has('bun.lockb') || has('bun.lock') ? 'bun' : has('package-lock.json') ? 'npm' : pkg ? 'npm (no lockfile)' : '';
  s.frameworks = ['next', 'react', 'vue', 'nuxt', 'svelte', '@sveltejs/kit', 'astro', 'solid-js', 'angular', '@angular/core', 'remix', '@remix-run/react', 'vite', 'express', 'fastify', 'hono', 'tailwindcss', '@shadcn/ui', '@radix-ui/react-dialog', '@base-ui-components/react', 'framer-motion', 'motion', 'expo', 'react-native', 'electron', 'prisma', 'drizzle-orm', '@supabase/supabase-js', 'firebase']
    .filter(d => deps[d]);
  if (has('pyproject.toml') || has('requirements.txt')) s.frameworks.push('python');
  if (has('go.mod')) s.frameworks.push('go'); if (has('Cargo.toml')) s.frameworks.push('rust'); if (has('Gemfile')) s.frameworks.push('ruby');
  s.scripts = pkg ? pkg.scripts || {} : {};
  s.deps = deps; s.hasPackageJson = !!pkg;
  const pick = re => Object.keys(s.scripts).find(k => re.test(k));
  s.commands = { dev: pick(/^(dev|start|serve)$/), build: pick(/^build$/), test: pick(/^test$/), lint: pick(/^lint$/), types: pick(/^(typecheck|types|tsc)$/), check: pick(/^(check|verify|ci)$/) };
  s.ui = /html|jsx|tsx|vue|svelte|astro|css/.test(Object.keys(ext).join(' ')) || s.frameworks.some(f => /react|vue|svelte|astro|next|nuxt|angular|solid|expo/.test(f));
  s.tests = files.filter(f => /(^|\/)(tests?|__tests__|spec|e2e)\/|[._-](test|spec)\.\w+$|_test\.(go|py)$/.test(f)).length;
  s.ci = files.filter(f => /^\.github\/workflows\/|\.gitlab-ci\.yml$|^\.circleci\//.test(f)).length;
  s.agentRules = ['AGENTS.md', 'CLAUDE.md', '.cursorrules', '.cursor/rules', '.windsurfrules', '.github/copilot-instructions.md'].filter(has);
  s.vibeCheckInstalled = has('.slopscan.json') || has('scripts/slop-scan.js') || has('scripts/slop-scan.cjs');
  const code = Object.entries(ext).filter(([e]) => /^(js|jsx|ts|tsx|vue|svelte|astro|py|rb|go|rs|java|kt|php|cs|swift|html|css)$/.test(e)).reduce((n, [, c]) => n + c, 0);
  s.codeFiles = code;
  // One commit says little by itself: an exported or freshly uploaded app has one too. Under 15 code files it is a scaffold.
  s.mode = code === 0 || (s.commits < 2 && code < 15) ? 'REGULATIONS' : 'RENOVATION';
  s.modeWhy = s.mode === 'REGULATIONS' ? 'Early project (' + code + ' code files, ' + s.commits + ' commits): set the rules and gates before features are built.' : 'Built app (' + code + ' code files, ' + s.commits + ' commits): inspect, fix in passes, then install the gates so it stays fixed.';
  return s;
}

/** Every file the scanners read, skipping dependencies, build output and the report folder. */
function uiFiles(target) {
  const files = [];
  (function walk(d) { for (const n of fs.readdirSync(d)) { if (/^(node_modules|\.git|dist|build|out|coverage|vendor|\.next|\.nuxt|\.svelte-kit|vibe-check|\.vibe-check|\.claude|\.cursor|\.worktrees|\.codex)$/.test(n)) continue; const f = path.join(d, n); let st; try { st = fs.statSync(f); } catch (e) { continue; } if (st.isDirectory()) walk(f); else if (/\.(html?|css|scss|less|js|mjs|cjs|jsx|ts|tsx|vue|svelte|astro)$/i.test(n) && !/\.min\.(js|css)$/.test(n)) files.push(f); } })(target);
  return files;
}

function renderAudit(urls, outDir, root) {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'render-audit.js'), ...urls, '--out', path.join(outDir, 'screens'), '--json'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status === 2 || !r.stdout.trim()) return { error: (r.stderr || 'render-audit did not run').trim().slice(0, 400) };
  try { return JSON.parse(r.stdout); } catch (e) { return { error: 'render-audit output unreadable' }; }
}

function main() {
  const args = process.argv.slice(2);
  const opt = k => { const out = []; args.forEach((a, i) => { if (a === k && args[i + 1]) out.push(args[i + 1]); }); return out; };
  const target = path.resolve(args.find((a, i) => !a.startsWith('--') && !(i > 0 && /^--(url|out)$/.test(args[i - 1]))) || '.');
  const outDir = path.resolve(target, opt('--out')[0] || 'vibe-check');
  const urls = opt('--url');
  if (!fs.existsSync(target)) { console.error('Not found: ' + target); process.exit(2); }
  const s = survey(target);
  if (args.includes('--survey')) {
    s.ui = s.ui || uiFiles(target).some(f => /\.(html?|jsx|tsx|vue|svelte|astro)$/i.test(f));
    const k = kitSurvey(target, s.deps, uiFiles(target), s.ui, s.componentsJson);
    delete s.deps;
    console.log(JSON.stringify(Object.assign(s, { kit: k }), null, 2));
    return;
  }
  fs.mkdirSync(outDir, { recursive: true });

  // The scanners read their config from the target (cwd), so run them from there.
  const here = process.cwd(); process.chdir(target);
  const cfgOf = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
  const files = uiFiles(target);
  const ui = slop.scan(files, Object.assign({ ignore: [] }, cfgOf('.slopscan.json'), { ignore: (cfgOf('.slopscan.json').ignore || []).concat(['vibe-check/**']) }), target);
  const eng = code.run(['.'], { config: fs.existsSync('.codescan.json') ? '.codescan.json' : null });
  process.chdir(here);
  const page = urls.length ? renderAudit(urls, outDir, target) : null;
  s.ui = s.ui || files.some(f => /\.(html?|jsx|tsx|vue|svelte|astro)$/i.test(f));
  const kit = kitSurvey(target, s.deps, files, s.ui, s.componentsJson); delete s.deps; s.kit = kit;

  const all = [];
  ui.forEach(f => all.push(Object.assign({ source: 'slop-scan' }, f, route(f.id))));
  eng.findings.forEach(f => all.push(Object.assign({ source: 'code-scan' }, f, route(f.id), f.skill ? { skill: f.skill } : {})));
  // Project-level: an interface with no kit at all, and hand-rolled primitives in it.
  const handRolled = ui.filter(f => HANDROLLED.test(f.id));
  if (s.ui && !kit.kits.length && !kit.shadcn && handRolled.length) all.push(Object.assign({ source: 'inspect', id: 'CMP-23', sev: 'P1', file: s.hasPackageJson ? 'package.json' : '(project)', line: 0, match: '', msg: 'Interface built from hand-rolled components; no component kit (' + handRolled.length + ' hand-rolled primitives found)', fix: 'Adopt the kit the foundation decision chose' + (kit.recommended ? ' (for ' + kit.stack + ': ' + kit.recommended.kit + ')' : '') }, route('CMP-23')));
  if (page && page.pages) page.pages.forEach(p => p.findings.forEach(f => all.push({ source: 'render-audit', id: f.id, sev: f.sev, file: p.url + ' @' + p.width + 'px', line: 0, match: f.el, msg: f.msg, fix: '', ...route(f.id), screenshot: path.relative(target, p.screenshot) })));
  const order = { P0: 0, P1: 1, P2: 2 }; all.sort((a, b) => order[a.sev] - order[b.sev] || a.id.localeCompare(b.id));
  const n = { P0: 0, P1: 0, P2: 0 }; all.forEach(f => n[f.sev]++);
  const byRule = {}; all.forEach(f => { const k = f.id; (byRule[k] = byRule[k] || { id: k, sev: f.sev, msg: f.msg, skill: f.skill, doc: f.doc, count: 0, where: [] }); byRule[k].count++; if (byRule[k].where.length < 6) byRule[k].where.push(f.file + (f.line ? ':' + f.line : '')); });

  // A re-inspection keeps what the agent wrote and compares with the first inspection (report-before.json, kept once).
  const mdPath = path.join(outDir, 'report.md'), jsonPath = path.join(outDir, 'report.json'), beforePath = path.join(outDir, 'report-before.json');
  let judgement = '', foundation = '', before = null;
  if (fs.existsSync(mdPath)) {
    const old = fs.readFileSync(mdPath, 'utf8'), i = old.indexOf('## Judgement findings'), f = old.indexOf('## Foundation decision');
    if (i > -1) judgement = old.slice(i);
    if (f > -1) { const end = old.indexOf('\n## ', f + 5); const sec = old.slice(f, end > -1 ? end : (i > f ? i : old.length)).trimEnd(); if (sec.indexOf('foundation:pending') < 0) foundation = sec; }
  }
  if (fs.existsSync(jsonPath) && !fs.existsSync(beforePath)) fs.copyFileSync(jsonPath, beforePath);
  try { before = JSON.parse(fs.readFileSync(beforePath, 'utf8')); } catch (e) { before = null; } // first inspection: nothing to compare yet
  const report = { kit: 'vibe-check', at: new Date().toISOString(), survey: s, counts: n, pageAudit: page && page.error ? { error: page.error } : page ? { counts: page.counts, screenshots: page.pages.map(p => path.relative(target, p.screenshot)) } : null, rules: Object.values(byRule), findings: all };
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n');

  const L = [];
  L.push('# vibe-check report', '', 'Inspected ' + report.at.slice(0, 16).replace('T', ' ') + ' UTC. Automated part by `tools/inspect.js`; judgement findings are added below by the agent.', '');
  if (foundation) L.push(foundation, '');
  else if (s.ui) L.push('## Foundation decision', '', '<!-- foundation:pending: replace this section with the answers; inspect.js keeps it from then on -->', 'Not recorded yet. Ask the two questions in `docs/ui/foundations.md` before fixing anything (or, told not to ask, take the recommended options and say so).', '', '- Interface foundation, recommended for this stack (' + kit.stack + '): **' + kit.foundation.option + '**, ' + kit.foundation.text + '.', '- Look and feel: recommend a reference from what the app is (foundations.md, Question 2).', '');
  L.push('## The building', '');
  L.push('| | |', '|---|---|');
  L.push('| Mode | **' + s.mode + '**: ' + s.modeWhy + ' |');
  L.push('| Stack | ' + (s.frameworks.join(', ') || 'not detected') + (s.packageManager ? ' (' + s.packageManager + ')' : '') + ' |');
  L.push('| Size | ' + s.files + ' files, ' + s.codeFiles + ' code; ' + s.commits + ' commits' + (s.dirty ? '; uncommitted changes present' : '') + ' |');
  L.push('| Commands | ' + (Object.entries(s.commands).filter(([, v]) => v).map(([k, v]) => k + ': `' + (s.packageManager || 'npm').split(' ')[0] + ' run ' + v + '`').join(', ') || 'none found') + ' |');
  L.push('| Tests / CI | ' + s.tests + ' test files, ' + s.ci + ' CI workflows |');
  L.push('| Interface | ' + (s.ui ? 'yes (' + kit.stack + ')' : 'no UI found') + ' |');
  if (s.ui) {
    L.push('| Component kit | ' + (kit.kits.concat(kit.shadcn ? ['shadcn (`' + kit.shadcn.file + '`' + (kit.shadcn.style ? ', style ' + kit.shadcn.style : '') + ')'] : []).join(', ') || '**none**') + '; hand-rolled primitives found: ' + all.filter(f => HANDROLLED.test(f.id)).length + ' |');
    L.push('| Kit for this stack | ' + (kit.recommended ? kit.recommended.kit + ' (`' + kit.recommended.install.replace(/\|/g, '/') + '`)' : 'see docs/ui/kits.md') + '; foundation recommended: ' + kit.foundation.option + ', ' + kit.foundation.text + ' |');
  }
  L.push('| Agent rules | ' + (s.agentRules.join(', ') || 'none') + ' |', '');
  if (before && before.counts) {
    const bc = before.counts, gone = (before.rules || []).filter(r => !report.rules.some(x => x.id === r.id)).map(r => r.id);
    L.push('## Before and after', '', '| | P0 | P1 | P2 |', '|---|---|---|---|', '| First inspection (' + String(before.at || '').slice(0, 10) + ') | ' + bc.P0 + ' | ' + bc.P1 + ' | ' + bc.P2 + ' |', '| Now | ' + n.P0 + ' | ' + n.P1 + ' | ' + n.P2 + ' |', '');
    if (gone.length) L.push('Rules with no findings left: ' + gone.join(', ') + '.', '');
  }
  L.push('## Summary', '', '**P0 ' + n.P0 + '** (fix before anything else), **P1 ' + n.P1 + '**, **P2 ' + n.P2 + '**. A hit is a candidate: confirm it on the screen or in the hunk before changing it; a clean area is a valid result.', '');
  if (page && page.error) L.push('Page audit not run: ' + page.error, '');
  else if (!urls.length && s.ui) L.push('Page audit not run (no `--url`). Start the app and run `node <kit>/tools/render-audit.js <url>` for each main screen, or use the ui-audit skill.', '');
  L.push('## By rule', '', '| Sev | Rule | What | Count | Where (first few) | Fix with |', '|---|---|---|---|---|---|');
  report.rules.sort((a, b) => order[a.sev] - order[b.sev] || b.count - a.count).forEach(r => L.push('| ' + r.sev + ' | ' + r.id + ' | ' + r.msg.replace(/\|/g, '/') + ' | ' + r.count + ' | ' + r.where.map(w => '`' + w + '`').join(' ') + ' | `' + r.skill + '` (' + r.doc + ') |'));
  L.push('', '## Plan', '');
  const skills = [...new Set(report.rules.filter(r => r.sev !== 'P2').map(r => r.skill))];
  L.push(s.mode === 'RENOVATION'
    ? '1. Fix every P0, smallest risk first (' + (skills.join(', ') || 'none needed') + ').\n2. `ui-direction` before any restyle; `component-kit` replaces hand-rolled primitives with the kit the foundation decision chose; then `deslop` passes in order; code with `diff-review`, `cut-complexity`, `tdd`.\n3. Run the project\'s own checks after each pass; one commit per pass on the `vibe-check/` branch.\n4. Re-run this inspection and compare.\n5. Install the regulations: `templates/AGENTS.md`, `.slopscan.json`, the scanners in the check command and CI, a baseline for anything waived.'
    : '1. `ui-direction`: choose the direction and tokens before building screens; then `component-kit` installs the chosen kit and themes it before any screen is built.\n2. Install the regulations now: `templates/AGENTS.md` (fill in Project facts), the scanners in the check command and CI (`templates/ci-vibe-check.yml`).\n3. Build with the rules in force; fix any P0 above first.');
  if (judgement) L.push('', judgement.trimEnd()); else L.push('', '## Judgement findings', '', '_Added by the agent after looking at the screens and reading the code (ui-audit, diff-review, component-contract). Re-running inspect.js keeps this section._', '');
  fs.writeFileSync(mdPath, L.join('\n') + '\n');

  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('vibe-check inspection of ' + target);
    console.log('  mode ' + s.mode + ': ' + s.modeWhy);
    console.log('  stack ' + (s.frameworks.join(', ') || '?') + '; tests ' + s.tests + '; CI ' + s.ci + '; UI ' + (s.ui ? 'yes (' + kit.stack + ')' : 'no'));
    if (s.ui) console.log('  component kit ' + (kit.kits.join(', ') || (kit.shadcn ? 'shadcn' : 'none')) + '; recommended ' + (kit.recommended ? kit.recommended.kit : '?'));
    console.log('  findings P0 ' + n.P0 + ', P1 ' + n.P1 + ', P2 ' + n.P2 + (page ? (page.error ? '; page audit: ' + page.error.split('\n')[0] : '; page audit included') : ''));
    console.log('  report: ' + path.relative(process.cwd(), path.join(outDir, 'report.md')));
  }
}

if (require.main === module) main();
module.exports = { survey, route, kitSurvey };
