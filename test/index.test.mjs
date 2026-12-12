import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  COMPANIES,
  assessDefects,
  calculateBgsGrade,
  crosswalkGrade,
  describeGrade,
  getCertVerificationUrl,
  getScale,
  listCompanies,
  listDefects,
} from '../src/index.mjs';

test('supports all five major grading companies', () => {
  assert.deepEqual(listCompanies(), ['PSA', 'BGS', 'CGC', 'SGC', 'TAG']);
  for (const company of COMPANIES) {
    const scale = getScale(company);
    assert.ok(scale.grades.length >= 10, `${company} should expose full scale`);
  }
});

test('calculateBgsGrade handles Black Label, Pristine, Gem Mint, and Mint edge cases', () => {
  const black = calculateBgsGrade({ centering: 10, corners: 10, edges: 10, surface: 10 });
  assert.equal(black.finalGrade, 10);
  assert.equal(black.label, 'Black Label Pristine');
  assert.equal(black.labelColor, 'black');

  const pristine = calculateBgsGrade({ centering: 9.5, corners: 10, edges: 10, surface: 10 });
  assert.equal(pristine.finalGrade, 10);
  assert.equal(pristine.label, 'Pristine');
  assert.equal(pristine.labelColor, 'gold');

  const gemMintWith9 = calculateBgsGrade({ centering: 9, corners: 9.5, edges: 9.5, surface: 9.5 });
  assert.equal(gemMintWith9.finalGrade, 9.5);
  assert.equal(gemMintWith9.label, 'Gem Mint');

  const doubleNine = calculateBgsGrade({ centering: 9, corners: 9, edges: 9.5, surface: 9.5 });
  assert.equal(doubleNine.finalGrade, 9);
  assert.equal(doubleNine.label, 'Mint');

  const anchoredBy85 = calculateBgsGrade({ centering: 8.5, corners: 10, edges: 10, surface: 10 });
  assert.equal(anchoredBy85.finalGrade, 9);
  assert.equal(anchoredBy85.label, 'Mint');
});

test('assessDefects computes realistic ceilings and compounding penalty', () => {
  const clean = assessDefects([]);
  assert.equal(clean.estimatedCeiling, 10);
  assert.equal(clean.disqualified, false);

  const crease = assessDefects(['structural_crease', 'light_edge_whitening']);
  assert.equal(crease.estimatedCeiling, 4);
  assert.equal(crease.limitingDefect, 'structural_crease');

  const compound = assessDefects(['print_lines', 'light_edge_whitening', 'centering_60_40']);
  assert.equal(compound.compoundAdjustment, -1);
  assert.equal(compound.estimatedCeiling, 8);

  const altered = assessDefects(['trimming_or_alteration']);
  assert.equal(altered.disqualified, true);
  assert.equal(altered.estimatedCeiling, 0);

  assert.ok(listDefects().length >= 12);
});

test('crosswalkGrade aligns PSA, BGS, CGC, SGC, and TAG tiers', () => {
  const result = crosswalkGrade('BGS', 9.5);
  assert.equal(result.equivalents.PSA.grade, 10);
  assert.equal(result.equivalents.CGC.grade, 10);
  assert.equal(result.equivalents.SGC.grade, 10);
  assert.equal(result.equivalents.TAG.grade, 10);

  const blackCross = crosswalkGrade('BGS', 10, 'black');
  assert.equal(blackCross.source.label, 'Black Label Pristine');
  assert.equal(blackCross.equivalents.CGC.label, 'Pristine 10');

  assert.equal(describeGrade('PSA', 10).label, 'Gem Mint');
});

test('getCertVerificationUrl builds official lookup URLs and validates formats', () => {
  const psa = getCertVerificationUrl('psa', '#12345678');
  assert.equal(psa.url, 'https://www.psacard.com/cert/12345678');
  assert.equal(psa.formatValid, true);

  const tag = getCertVerificationUrl('TAG', 'P1234567');
  assert.equal(tag.url, 'https://my.taggrading.com/card/P1234567');
  assert.equal(tag.formatValid, true);

  const bad = getCertVerificationUrl('PSA', 'ABC');
  assert.equal(bad.formatValid, false);
});

test('CLI executes cleanly with --json output', () => {
  const cliPath = fileURLToPath(new URL('../bin/cli.mjs', import.meta.url));
  const out = execFileSync(process.execPath, [cliPath, 'bgs', '9.5,9.5,9.5,9', '--json'], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(out);
  assert.equal(parsed.finalGrade, 9.5);
});
