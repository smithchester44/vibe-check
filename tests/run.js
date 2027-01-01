#!/usr/bin/env node
// The scanners against fixtures: every rule a fixture is built to break must fire, the clean fixtures must stay quiet.
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os');
// Fixtures are copied out of tests/ first: the scanners rightly treat anything under tests/ as not the product.
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-check-test-'));
fs.cpSync(path.join(__dirname, 'fixtures'), path.join(TMP, 'app'), { recursive: true });
const F = p => path.join(TMP, 'app', p);
const run = (tool, target) => { try { return JSON.parse(execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', tool), target, '--json'], { encoding: 'utf8', cwd: TMP })); } catch (e) { return JSON.parse(e.stdout); } };
let fails = 0;
const expectIds = (label, res, ids) => { const got = new Set(res.findings.map(f => f.id)); const missing = ids.filter(i => !got.has(i)); if (missing.length) { fails++; console.log('FAIL ' + label + ': missing ' + missing.join(', ')); } else console.log('ok   ' + label + ' (' + ids.length + ' rules fire)'); };
const expectQuiet = (label, res, sevs) => { const bad = res.findings.filter(f => sevs.includes(f.sev)); if (bad.length) { fails++; console.log('FAIL ' + label + ': ' + bad.map(f => f.id + ' ' + f.file + ':' + f.line).join(', ')); } else console.log('ok   ' + label); };

expectIds('slop-scan finds the template tells', run('slop-scan.js', F('slop')), ['COL-1', 'COL-2', 'COL-4', 'COL-9', 'TYP-1', 'CMP-3', 'ICN-1', 'ICN-2', 'CPY-1', 'CPY-2', 'CPY-3', 'CPY-4', 'CPY-5', 'CPY-8', 'MOT-1', 'MOT-2', 'MOT-6', 'CMP-1', 'CMP-16', 'CMP-17', 'CMP-18', 'CMP-19', 'CMP-20', 'CMP-21', 'CMP-22', 'MOT-13', 'MOT-14', 'MOT-17', 'STA-10']);
expectQuiet('slop-scan is quiet on a designed page', run('slop-scan.js', F('clean')), ['P0', 'P1']);
expectIds('code-scan finds the habits', run('code-scan.js', F('code')), ['ENG-S1', 'ENG-16', 'ENG-17', 'ENG-X1', 'ENG-X3', 'ENG-44', 'ENG-45']);
expectQuiet('code-scan accepts an explained catch and escaped markup', run('code-scan.js', F('clean/list.js')), ['P0', 'P1']);
const self = run('slop-scan.js', path.join(__dirname, '..', 'tools')), selfCode = run('code-scan.js', path.join(__dirname, '..', 'tools'));
expectQuiet('the tools do not flag their own rule lists', { findings: self.findings.concat(selfCode.findings) }, ['P0', 'P1']);
// inspect: no kit plus hand-rolled primitives is a project finding; a recorded foundation decision survives a re-run.
const inspect = (target, extra) => { const args = [path.join(__dirname, '..', 'tools', 'inspect.js'), target, '--out', path.join(TMP, 'out-' + path.basename(target))].concat(extra || []); return execFileSync(process.execPath, args, { encoding: 'utf8', cwd: TMP }); };
inspect(F('slop'));
const rep = JSON.parse(fs.readFileSync(path.join(TMP, 'out-slop', 'report.json'), 'utf8'));
expectIds('inspect flags an interface with no component kit', rep, ['CMP-23']);
if (rep.survey.kit && rep.survey.kit.stack === 'React' && /Base UI/.test(rep.survey.kit.recommended.kit)) console.log('ok   inspect recommends the kit for the stack'); else { fails++; console.log('FAIL inspect kit survey: ' + JSON.stringify(rep.survey.kit)); }
const md = path.join(TMP, 'out-slop', 'report.md');
fs.writeFileSync(md, fs.readFileSync(md, 'utf8').replace(/## Foundation decision[\s\S]*?(?=\n## The building)/, '## Foundation decision\n\n| Interface foundation | A |\n'));
inspect(F('slop'));
if (/## Foundation decision\n\n\| Interface foundation \| A \|/.test(fs.readFileSync(md, 'utf8'))) console.log('ok   inspect keeps the foundation decision'); else { fails++; console.log('FAIL inspect dropped the foundation decision'); }
const survey = JSON.parse(inspect(F('clean'), ['--survey']));
if (survey.kit && !fs.existsSync(path.join(TMP, 'out-clean'))) console.log('ok   inspect --survey writes nothing'); else { fails++; console.log('FAIL inspect --survey'); }
// neu installs into components/ui/neu/ and has no package of its own: an app on it stays on it, not moved to Base UI.
const neu = JSON.parse(inspect(F('neu'), ['--survey'])).kit;
if (neu.kits.includes('neu') && neu.foundation.option === 'B' && /stay on neu/.test(neu.foundation.text)) console.log('ok   inspect keeps an app on neu'); else { fails++; console.log('FAIL inspect neu: ' + JSON.stringify(neu)); }
const { auditPage } = require('../tools/render-audit.js');
if (typeof auditPage === 'function' && /LAY-1/.test(auditPage.toString())) console.log('ok   render-audit loads'); else { fails++; console.log('FAIL render-audit'); }
// In a real browser: the phone checks fire on a page that breaks them all, and stay quiet on one that does not. Needs Playwright; says so when it is missing.
const phone = (page, width) => { try { return JSON.parse(execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'render-audit.js'), 'file://' + F(page), '--widths', width, '--wait', '50', '--json', '--out', path.join(TMP, 'screens')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); } catch (e) { if (e.status === 2) return null; return JSON.parse(e.stdout); } };
const broken = phone('phone/index.html', '390');
if (!broken) console.log('NOT RUN: the phone checks need Playwright and a browser (npm i -g playwright && npx playwright install chromium)');
else {
  expectIds('render-audit finds what is wrong on a phone', { findings: broken.pages[0].findings }, ['MOB-1', 'MOB-2', 'MOB-3', 'MOB-4', 'MOB-5', 'MOB-6', 'MOB-7']);
  expectIds('render-audit sees sideways scroll on a phone', { findings: phone('phone/wide.html', '390').pages[0].findings }, ['LAY-1']);
  expectQuiet('render-audit is quiet on a page made for a phone', { findings: phone('clean/phone.html', '390').pages[0].findings.filter(f => /^(MOB|LAY-1$)/.test(f.id)) }, ['P0', 'P1', 'P2']);
  expectQuiet('the phone checks leave a desktop alone', { findings: phone('phone/index.html', '1440').pages[0].findings.filter(f => /^MOB/.test(f.id)) }, ['P0', 'P1', 'P2']);
}
// Installing into a real project: a folder with a space in its name, and "type": "module" (every Vite app).
const check = (label, ok, got) => { if (ok) console.log('ok   ' + label); else { fails++; console.log('FAIL ' + label + (got === undefined ? '' : ': ' + got)); } };
const exec = (cmd, args, cwd) => { const r = require('child_process').spawnSync(cmd, args, { cwd, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
const tool = n => path.join(__dirname, '..', 'tools', n);
const repo = (name, files) => { const d = path.join(TMP, name); for (const [f, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); } exec('git', ['init', '-q'], d); return d; };
const commit = d => { exec('git', ['add', '-A'], d); exec('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'one'], d); };
const pages = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['src/Page' + i + '.tsx', 'export const Page' + i + ' = () => <p>Row</p>;\n']));
const app = repo('My App', Object.assign({ 'package.json': '{"type":"module","dependencies":{"react":"19"}}', 'src/Café.tsx': 'export const Cafe = 1;\n' }, pages));
const inst = exec('sh', [path.join(__dirname, '..', 'install.sh'), 'project', app], TMP);
check('install.sh takes a path with a space', inst.code === 0 && fs.existsSync(path.join(app, '.vibe-check', 'AGENTS.md')), inst.out.trim());
commit(app);
const own = exec(process.execPath, [path.join('.vibe-check', 'tools', 'inspect.js'), '.', '--survey'], app);
check('the installed tools run in a "type": "module" project', own.code === 0, own.out.split('\n').find(l => /Error/.test(l)));
const sv = JSON.parse(exec(process.execPath, [tool('inspect.js'), app, '--survey'], TMP).out);
check('the survey leaves out the kit and reads accented file names', sv.codeFiles === 21, sv.codeFiles + ' code files, expected 21');
check('a finished app with one commit is a renovation', sv.mode === 'RENOVATION', sv.mode);
const scaffold = repo('scaffold', { 'package.json': '{}', 'src/App.tsx': 'export const App = () => <p>Hi</p>;\n' }); commit(scaffold);
check('a one-commit scaffold is not', JSON.parse(exec(process.execPath, [tool('inspect.js'), scaffold, '--survey'], TMP).out).mode === 'REGULATIONS');
const gone = path.join(TMP, 'not-there');
check('inspect refuses a target that does not exist', exec(process.execPath, [tool('inspect.js'), gone], TMP).code === 2 && !fs.existsSync(gone));
const { route } = require('../tools/inspect.js');
check('phone findings go to phone-fit', route('MOB-1').skill === 'phone-fit', route('MOB-1').skill);
// code-scan: what it must not flag, and what it must still see.
const misc = repo('misc', {
  'playwright.config.ts': 'export default { retries: process.env.CI ? 2 : 0 };\n', 'src/mode.ts': 'export const ci = process.env.CI;\n',
  'src/Spinner.vue': '<template><i class="sk-folding-cube-loading-spinner" /></template>\n', 'src/key.ts': 'const k = "sk-' + 'proj-a8Kd03jfLq92LmZx71PwQe55";\n',
  'half.py': 'half = total // 2; eval(data)\n', 'copy.sh': 'cp src/* out\npassword="hunter2hunter2"\n' });
const found = JSON.parse(exec(process.execPath, [tool('code-scan.js'), '.', '--json'], misc).out).findings.map(f => f.id + ' ' + f.file);
for (const [f, want] of [['ENG-47 playwright.config.ts', false], ['ENG-47 src/mode.ts', true], ['ENG-S1 src/Spinner.vue', false], ['ENG-S1 src/key.ts', true], ['ENG-X2 half.py', true], ['ENG-S2 copy.sh', true]]) check('code-scan ' + (want ? 'finds ' : 'leaves alone ') + f, found.includes(f) === want);
// Baselines: the folder is made, and a project-wide finding stays known when a new file comes before the old one.
const base = repo('base', { 'z.css': 'a{transition: opacity .1s}\n' });
check('--write-baseline makes its folder', exec(process.execPath, [tool('slop-scan.js'), '--write-baseline', 'vibe-check/slop.json'], base).code === 0);
fs.writeFileSync(path.join(base, 'a.css'), 'b{transition: opacity .1s}\n');
const after = exec(process.execPath, [tool('slop-scan.js'), '--json', '--baseline', 'vibe-check/slop.json'], base);
check('a project-wide finding stays in the baseline', after.code === 0 && JSON.parse(after.out).findings.length === 0, after.out.slice(0, 200));
console.log(fails ? '\n' + fails + ' failed' : '\nAll scanner tests passed.');
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fails ? 1 : 0);
