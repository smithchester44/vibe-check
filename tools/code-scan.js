#!/usr/bin/env node
/** @vibe-check-tool (the scanners skip files carrying this marker: their rule lists would match themselves)
 * code-scan: finds the source-level habits of agent-written code (docs/eng/anti-patterns.md) in any repo. No dependencies.
 * A hit is a candidate: read the hunk before changing it (the diff-review skill). Most of what makes code bad needs judgement; this catches
 * what a regex can, plus a few project-wide facts (no tests, no check command, secrets in the tree).
 *
 *   node tools/code-scan.js [paths...]           scan (default: .), exit 1 when any P0 is found
 *   --strict | --json | --config <file> (default .codescan.json) | --baseline <file> | --write-baseline <file> | --rules
 *
 * .codescan.json: { "ignore": ["legacy/**"], "off": ["ENG-44"], "severity": {}, "allow": { "ENG-44": ["scripts/**"] }, "why": {} }
 * Inline: a line containing `vibe-ok` (or `vibe-ok: ENG-16`) is skipped.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const CODE = /\.(js|mjs|cjs|jsx|ts|tsx|vue|svelte|astro|py|rb|go|java|kt|kts|rs|php|cs|swift|scala|dart|ex|exs|sh|gs)$/i;
const OTHER = /(\.(ya?ml|toml|json|md|mdx|env(\.\w+)?|ini|cfg|properties|tf)$)|(^|\/)\.env(\.[\w.-]+)?$|(^|\/)Dockerfile$/i;
const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|out|coverage|\.next|\.nuxt|\.svelte-kit|vendor|\.venv|venv|__pycache__|target|\.turbo|\.cache|\.vibe-check|vibe-check|\.claude|\.cursor|\.worktrees|\.codex)(\/|$)/;
const TEST_FILE = /(^|\/)(tests?|__tests__|spec|e2e|cypress|playwright)(\/|$)|[._-](test|spec)\.[a-z]+$|_test\.(go|py)$|^test_.*\.py$/i;
const CONFIG_FILE = /\.config\.[cm]?[jt]s$/i;
// Languages where // and /* are not comments (floor division, file globs): blanking them would hide the rest of the line or file.
const HASH_LANG = /\.(py|rb|sh|ex|exs)$/i;
const DOC_FILE = /\.(md|mdx)$/i;

// kind: 'code' (code files, comments blanked), 'raw' (code files incl. comments), 'any' (every scanned file), 'docs' (markdown), 'ci'.
const RULES = [
  // Secrets and safety
  { id: 'ENG-S1', sev: 'P0', kind: 'any', re: /\b(AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16})\b|\bsk-(live|proj|ant)?-?[A-Za-z0-9_-]{20,}|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bxox[abprs]-[A-Za-z0-9-]{10,}|-----BEGIN (RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----|\bAIza[0-9A-Za-z_-]{35}\b|\b(sk|pk|rk)_live_[0-9a-zA-Z]{20,}/g, test: m => !m[0].startsWith('sk-') || (/\d/.test(m[0]) && /[A-Z]|[A-Za-z0-9]{16,}/.test(m[0])), /* not a CSS class such as sk-folding-cube */ msg: 'A secret or API key in the tree', fix: 'Rotate it now, move it to the environment or a secret store, purge it from history', skill: 'ship-check' },
  { id: 'ENG-S2', sev: 'P1', kind: 'code', re: /\b(password|passwd|secret|api_?key|token|auth)\s*[:=]\s*['"][^'"\s]{8,}['"]/gi, test: m => !/example|placeholder|changeme|your[_-]|xxx|\*\*\*|<|\$\{|process\.env|os\.environ/i.test(m[0]), msg: 'Credential-looking literal', fix: 'Read it from the environment; never commit values', skill: 'ship-check' },
  // Injection: markup built from strings is the usual vibe-coded security hole (stored XSS through a saved field).
  { id: 'ENG-X1', sev: 'P1', kind: 'code', prod: true, re: /\.(innerHTML|outerHTML)\s*\+?=\s*[^;\n]*(\+\s*[\w$.[\]()]+|\$\{)|\binsertAdjacentHTML\([^;\n]*(\+\s*[\w$.[\]()]+|\$\{)|\bdocument\.write\(/g, test: m => !/\b(esc|escape|escapeHtml|sanitize|DOMPurify|encode)\w*\(/i.test(m[0]), msg: 'HTML built from strings with no escaping in sight', fix: 'Use textContent or DOM nodes; if markup is needed, escape every value (one shared esc helper) or sanitise', skill: 'diff-review' },
  { id: 'ENG-X2', sev: 'P1', kind: 'code', prod: true, re: /dangerouslySetInnerHTML|v-html=|\{@html\s|\beval\(|new Function\(/g, msg: 'Raw HTML or code evaluated from data', fix: 'Render as text; if HTML is required, sanitise it first; never eval data', skill: 'diff-review' },
  { id: 'ENG-X3', sev: 'P2', kind: 'code', prod: true, re: /['"`][^'"`\n]*\bon(click|change|input|submit|load|error|mouseover)\s*=\s*\\?["'][^'"`\n]*['"`]\s*\+/gi, msg: 'Inline event handler built into a string', fix: 'One delegated listener reading data- attributes', skill: 'cut-complexity' },
  // Error handling
  { id: 'ENG-16', sev: 'P1', kind: 'raw', re: /catch\s*(\(\s*\w*\s*\))?\s*\{\s*\}|except(\s+\w[\w.]*(\s+as\s+\w+)?)?\s*:\s*\n?\s*pass\b|rescue\s*(=>\s*\w+)?\s*nil\b|\b_\s*=\s*err\b/g, msg: 'Swallowed exception (nothing says why)', fix: 'Handle it or let it fail loudly; a deliberate empty catch says why in a comment', skill: 'diff-review' },
  { id: 'ENG-17', sev: 'P1', kind: 'raw', re: /catch\s*(\(\s*\w*\s*\))?\s*\{\s*return\s+(\[\]|\{\}|null|undefined|0|false|''|""|-1)\s*;?\s*\}|except[^:\n]*:\s*\n?\s*return\s+(None|\[\]|\{\}|0|False|''|"")\s*$/gm, msg: 'Catch and return a default', fix: 'Propagate the failure; a default only when the caller genuinely treats it as "none"', skill: 'diff-review' },
  { id: 'ENG-24', sev: 'P2', kind: 'code', re: /\.message\s*\.(includes|indexOf|startsWith|match)\(|str\(e\)\s+in\b|\bin\s+str\(e\)/g, msg: 'Error message text used as control flow', fix: 'Branch on an error type or code', skill: 'diff-review' },
  { id: 'ENG-25', sev: 'P2', kind: 'code', re: /catch\s*\(\s*(Exception|Throwable|Error)\s+\w+\s*\)|except\s+(Exception|BaseException)\s*(as\s+\w+)?\s*:|except\s*:/g, msg: 'Catch-everything exception', fix: 'Catch the specific failure you handle', skill: 'diff-review' },
  // Tests
  { id: 'ENG-30', sev: 'P1', kind: 'code', tests: true, re: /\b(describe|it|test|context)\.(only|skip)\s*\(|\b(xit|xdescribe|xtest|fit|fdescribe)\s*\(|@(pytest\.mark\.)?skip\b|@Disabled\b|@Ignore\b|\bt\.Skip\(/g, msg: 'Skipped or focused test left in', fix: 'Fix or delete the test; never ship .only or .skip', skill: 'tdd' },
  { id: 'ENG-33', sev: 'P2', kind: 'code', tests: true, re: /expect\(\s*true\s*\)\.toBe\(\s*true\s*\)|assert\s+True\s*$|assertTrue\(\s*true\s*\)|expect\((\w+)\)\.toBe\(\1\)/gm, msg: 'Assertion that cannot fail', fix: 'Assert the behaviour, with a value from the spec', skill: 'tdd' },
  // Hygiene
  { id: 'ENG-44', sev: 'P2', kind: 'code', prod: true, re: /\bconsole\.(log|debug)\(|\bdebugger\s*;|\bdbg!\(|^\s*print\(\s*f?['"](debug|DEBUG|here|>>>|---)/gm, msg: 'Leftover debug output', fix: 'Remove it, or use the project logger at the right level', skill: 'cut-complexity' },
  { id: 'ENG-45', sev: 'P2', kind: 'raw', prod: true, re: /\b(TODO|FIXME|XXX|HACK)\b|not implemented|NotImplementedError|unimplemented!\(|throw new Error\(['"]Not implemented/g, msg: 'Placeholder left in product code', fix: 'Finish it, or remove the stub and open an issue', skill: 'diff-review' },
  { id: 'ENG-46', sev: 'P1', kind: 'raw', re: /@ts-(ignore|nocheck)\b|eslint-disable(-next-line|-line)?\b|#\s*noqa\b|#\s*type:\s*ignore\b|@SuppressWarnings\(|\/\/\s*nolint\b|--no-verify\b/g, msg: 'Check suppressed to get green', fix: 'Fix the cause; a suppression needs a reason on the line', skill: 'diff-review' },
  { id: 'ENG-47', sev: 'P1', kind: 'code', prod: true, config: false, re: /process\.env\.NODE_ENV\s*===?\s*['"]test['"]|process\.env\.(CI|JEST_WORKER_ID|VITEST)\b|os\.environ(\.get)?\(?\[?['"]PYTEST_CURRENT_TEST/g, msg: 'Product code that behaves differently under test', fix: 'Inject the dependency instead', skill: 'tdd' },
  { id: 'ENG-38', sev: 'P2', kind: 'raw', re: /(\/\/|#)\s*(added (for|to)|updated (to|for)|new:|fixed (a )?bug|changed (to|from)|now (uses|we)|was:)\b/gi, msg: 'Change-log comment in code', fix: 'Put history in the commit message; comments say why, not what changed', skill: 'cut-complexity' },
  { id: 'ENG-39', sev: 'P2', kind: 'raw', re: /(^[ \t]*(\/\/|#)[ \t]*(const|let|var|if|for|return|await|import|def|class|function|print|console)\b[^\n]*\n){3,}/gm, msg: 'Commented-out code', fix: 'Delete it; git keeps history', skill: 'cut-complexity' },
  { id: 'ENG-42', sev: 'P2', kind: 'docs', re: /\b(robust|seamless(ly)?|leverag(e|es|ing)|comprehensive|delve|crucial|cutting-edge|game-?changing|empower(s|ing)?|effortless(ly)?|elevate)\b/gi, msg: 'Machine prose in docs', fix: 'Plain, specific words', skill: 'diff-review' },
  // CI
  { id: 'ENG-46b', sev: 'P1', kind: 'ci', re: /continue-on-error:\s*true|\|\|\s*true\b|allow_failure:\s*true/g, msg: 'A CI step allowed to fail', fix: 'Make the gate real, or remove the step', skill: 'ship-check' },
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
function globRe(g) { return new RegExp('^' + g.split('**').map(p => p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')).join('.*') + '$'); }

/** Files to scan: tracked files when the path is inside a git work tree (respects .gitignore), else a walk. */
function listFiles(p) {
  const abs = path.resolve(p);
  let st; try { st = fs.statSync(abs); } catch (e) { console.error('Not found: ' + p); process.exit(2); }
  if (st.isFile()) return [abs];
  try {
    const out = execFileSync('git', ['-C', abs, 'ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\0').filter(Boolean).map(f => path.join(abs, f)).filter(f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } });
  } catch (e) {
    const files = [];
    (function walk(d) { for (const n of fs.readdirSync(d)) { const f = path.join(d, n); let s; try { s = fs.statSync(f); } catch (x) { continue; } if (s.isDirectory()) { if (!SKIP_DIR.test('/' + n + '/')) walk(f); } else files.push(f); } })(abs);
    return files;
  }
}

function stripComments(src) {
  // Vendored as .cjs or .js next to this file (a "type": "module" project needs .cjs).
  for (const f of ['./slop-scan.cjs', './slop-scan.js']) { try { return require(f).stripComments(src); } catch (e) { /* try the other name */ } }
  return src;
}
function lineOf(src, idx) { let n = 1; for (let i = 0; i < idx && i < src.length; i++) if (src.charCodeAt(i) === 10) n++; return n; }

function scan(files, cfg, root) {
  const off = new Set(cfg.off || []), sevOver = cfg.severity || {};
  const ignore = (cfg.ignore || []).map(globRe);
  const allowRe = Object.fromEntries(Object.entries(cfg.allow || {}).map(([k, v]) => [k, v.map(globRe)]));
  const findings = [], facts = { files: 0, code: 0, tests: 0, ci: 0, langs: {} };
  for (const file of files) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (SKIP_DIR.test('/' + rel) || ignore.some(re => re.test(rel))) continue;
    const base = path.basename(rel), isCode = CODE.test(base), isCi = /(^|\/)\.github\/workflows\/|\.gitlab-ci\.yml$|(^|\/)\.circleci\//.test(rel);
    if (!isCode && !OTHER.test(rel)) continue;
    let st; try { st = fs.statSync(file); } catch (e) { continue; }
    if (st.size > 1024 * 1024) continue;
    const raw = fs.readFileSync(file, 'utf8');
    if (raw.indexOf('\0') > -1 || raw.slice(0, 400).indexOf('@vibe-check-tool') > -1) continue;
    if (/(jquery|swiper|bootstrap|lodash|moment|chart|d3|three|gsap|slick|select2|popper)([.-][\w.-]*)?\.js$|[.-]bundle\.js$|(^|\/)(vendors?|third[_-]party)\//i.test(rel) || /^\s*\/\*[!*][\s\S]{0,400}(@license|\(c\)|copyright|MIT License|v\d+\.\d+\.\d+)/i.test(raw.slice(0, 600))) continue; // vendored library
    facts.files++;
    const isTest = TEST_FILE.test(rel), isDoc = DOC_FILE.test(base);
    if (isCode) { facts.code++; const ext = (base.match(/\.(\w+)$/) || [])[1]; facts.langs[ext] = (facts.langs[ext] || 0) + 1; }
    if (isCode && isTest) facts.tests++;
    if (isCi) facts.ci++;
    const code = isCode && !HASH_LANG.test(base) ? stripComments(raw) : raw, lines = raw.split('\n');
    for (const r of RULES) {
      if (off.has(r.id) || (allowRe[r.id] || []).some(re => re.test(rel))) continue;
      if (r.kind === 'code' && !isCode) continue; if (r.kind === 'raw' && !isCode) continue;
      if (r.kind === 'docs' && !isDoc) continue; if (r.kind === 'ci' && !isCi) continue;
      if (r.tests && !isTest) continue; if (r.prod && isTest) continue;
      if (r.config === false && CONFIG_FILE.test(base)) continue; // playwright.config.ts and the like read CI by design
      if (r.prod && /(^|\/)(scripts?|bin|tools|cli|tasks)\//.test(rel) && /^ENG-4[45]$/.test(r.id)) continue; // tooling may print and keep notes
      if (r.kind === 'any' && /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/.test(rel)) continue;
      const text = r.kind === 'code' ? code : raw;
      r.re.lastIndex = 0; let m;
      while ((m = r.re.exec(text))) {
        if (m[0] === '') { r.re.lastIndex++; continue; }
        if (r.test && !r.test(m)) continue;
        const line = lineOf(text, m.index), lt = lines[line - 1] || '';
        if (/vibe-ok(?!:)/.test(lt) || new RegExp('vibe-ok:\\s*[\\w, -]*\\b' + r.id + '\\b').test(lt)) continue;
        findings.push({ id: r.id, sev: sevOver[r.id] || r.sev, file: rel, line, match: (r.id === 'ENG-S1' || r.id === 'ENG-S2') ? m[0].slice(0, 6) + '<REDACTED>' : m[0].trim().slice(0, 80), msg: r.msg, fix: r.fix, skill: r.skill });
      }
    }
  }
  // Project-wide facts
  const has = n => fs.existsSync(path.join(root, n));
  const tracked = files.map(f => path.relative(root, f).split(path.sep).join('/'));
  const envFiles = tracked.filter(f => /(^|\/)\.env(\.(?!example|sample|template)[\w.-]+)?$/.test(f));
  envFiles.forEach(f => findings.push({ id: 'ENG-S3', sev: 'P0', file: f, line: 0, match: '', msg: 'An .env file is committed, or would be: .gitignore does not cover it', fix: 'Remove it from git, add it to .gitignore, rotate what it held, commit an .env.example instead', skill: 'ship-check' }));
  let pkg = null; try { pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); } catch (e) { /* not a node project */ }
  const scripts = (pkg && pkg.scripts) || {};
  if (facts.code >= 5 && !facts.tests && !Object.keys(scripts).some(k => /^test/.test(k) && !/no test specified/.test(scripts[k]))) findings.push({ id: 'ENG-T0', sev: 'P1', file: '.', line: 0, match: '', msg: 'No tests', fix: 'Add a test runner and a first test for the most important behaviour', skill: 'tdd' });
  if (facts.code >= 5 && pkg && !['check', 'lint', 'typecheck', 'test', 'verify'].some(k => scripts[k])) findings.push({ id: 'ENG-C0', sev: 'P2', file: 'package.json', line: 0, match: '', msg: 'No single check command', fix: 'Add a "check" script that runs lint, types, tests and the vibe-check scans', skill: 'ship-check' });
  if (facts.code >= 5 && !facts.ci) findings.push({ id: 'ENG-C1', sev: 'P2', file: '.', line: 0, match: '', msg: 'No CI', fix: 'Add templates/ci-vibe-check.yml (or the project\'s own) so the gate runs on every push', skill: 'ship-check' });
  if (!has('README.md') && !has('README')) findings.push({ id: 'ENG-D0', sev: 'P2', file: '.', line: 0, match: '', msg: 'No README', fix: 'What it is, how to run it, how to check it', skill: 'handoff' });
  if (!has('AGENTS.md') && !has('CLAUDE.md') && !has('.cursorrules') && !has('.cursor/rules')) findings.push({ id: 'ENG-D1', sev: 'P2', file: '.', line: 0, match: '', msg: 'No working agreement for agents', fix: 'Install templates/AGENTS.md and fill in its Project facts', skill: 'vibe-check' });
  return { findings, facts };
}

function counts(findings) { const c = {}; for (const f of findings) { const k = f.file + '\u0000' + f.id; c[k] = (c[k] || 0) + 1; } return c; }

function run(paths, o) {
  o = o || {};
  const root = process.cwd();
  const cfgPath = o.config || (fs.existsSync('.codescan.json') ? '.codescan.json' : null);
  const cfg = cfgPath ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
  const files = []; for (const p of paths) files.push(...listFiles(p));
  const res = scan(files, cfg, root);
  if (o.baseline) {
    const base = JSON.parse(fs.readFileSync(o.baseline, 'utf8')), seen = {};
    res.findings = res.findings.filter(f => { const k = f.file + '\u0000' + f.id; seen[k] = (seen[k] || 0) + 1; return seen[k] > ((base[f.file] || {})[f.id] || 0); });
  }
  const order = { P0: 0, P1: 1, P2: 2 };
  res.findings.sort((a, b) => order[a.sev] - order[b.sev] || a.file.localeCompare(b.file) || a.line - b.line);
  return res;
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.rules) { for (const r of RULES) console.log(r.id.padEnd(8) + r.sev + '  ' + r.msg); return; }
  const res = run(o.paths, o);
  if (o.writeBaseline) {
    const c = counts(res.findings), out = {};
    for (const k of Object.keys(c).sort()) { const [f, id] = k.split('\u0000'); (out[f] = out[f] || {})[id] = c[k]; }
    fs.mkdirSync(path.dirname(o.writeBaseline), { recursive: true });
    fs.writeFileSync(o.writeBaseline, JSON.stringify(out, null, 2) + '\n');
    console.log('Baseline written: ' + res.findings.length + ' findings -> ' + o.writeBaseline); return;
  }
  const n = { P0: 0, P1: 0, P2: 0 }; res.findings.forEach(f => n[f.sev]++);
  if (o.json) console.log(JSON.stringify({ facts: res.facts, counts: n, findings: res.findings }, null, 2));
  else {
    for (const f of res.findings) console.log(f.sev + ' ' + f.id.padEnd(8) + f.file + (f.line ? ':' + f.line : '') + '  ' + f.msg + (f.match ? '  [' + f.match.replace(/\s+/g, ' ') + ']' : '') + '\n        fix: ' + f.fix + ' (skill: ' + f.skill + ')');
    console.log('\ncode-scan: ' + res.facts.files + ' files (' + res.facts.code + ' code, ' + res.facts.tests + ' tests), P0 ' + n.P0 + ', P1 ' + n.P1 + ', P2 ' + n.P2 + (o.baseline ? ' (new since baseline)' : '') + '. Hits are candidates: read the hunk.');
  }
  if (n.P0 || (o.strict && n.P1)) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { RULES, run, scan };
