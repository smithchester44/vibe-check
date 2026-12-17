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

expectIds('slop-scan finds the template tells', run('slop-scan.js', F('slop')), ['COL-1', 'COL-2', 'COL-4', 'COL-9', 'TYP-1', 'CMP-3', 'ICN-1', 'ICN-2', 'CPY-1', 'CPY-2', 'CPY-3', 'CPY-4', 'CPY-5', 'CPY-8', 'MOT-1', 'MOT-2', 'MOT-6', 'CMP-1']);
expectQuiet('slop-scan is quiet on a designed page', run('slop-scan.js', F('clean')), ['P0', 'P1']);
expectIds('code-scan finds the habits', run('code-scan.js', F('code')), ['ENG-S1', 'ENG-16', 'ENG-17', 'ENG-X1', 'ENG-X3', 'ENG-44', 'ENG-45']);
expectQuiet('code-scan accepts an explained catch and escaped markup', run('code-scan.js', F('clean/list.js')), ['P0', 'P1']);
const self = run('slop-scan.js', path.join(__dirname, '..', 'tools')), selfCode = run('code-scan.js', path.join(__dirname, '..', 'tools'));
expectQuiet('the tools do not flag their own rule lists', { findings: self.findings.concat(selfCode.findings) }, ['P0', 'P1']);
const { auditPage } = require('../tools/render-audit.js');
if (typeof auditPage === 'function' && /LAY-1/.test(auditPage.toString())) console.log('ok   render-audit loads'); else { fails++; console.log('FAIL render-audit'); }
console.log(fails ? '\n' + fails + ' failed' : '\nAll scanner tests passed.');
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fails ? 1 : 0);
