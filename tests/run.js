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
console.log(fails ? '\n' + fails + ' failed' : '\nAll scanner tests passed.');
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fails ? 1 : 0);
