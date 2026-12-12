#!/usr/bin/env node
import {
  COMPANIES,
  DEFECT_IDS,
  assessDefects,
  calculateBgsGrade,
  crosswalkGrade,
  getCertVerificationUrl,
} from '../src/index.mjs';

function printUsage() {
  console.log(`trading-card-grading-standards — PSA, BGS, CGC, SGC & TAG reference CLI

Usage:
  card-grading-standards bgs <centering,corners,edges,surface> [--json]
  card-grading-standards defects <id1,id2,...> [--json]
  card-grading-standards defects --list
  card-grading-standards crosswalk <company> <grade> [variant] [--json]
  card-grading-standards cert <company> <certNumber> [--json]

Examples:
  card-grading-standards bgs 9.5,9.5,9.5,9
  card-grading-standards defects light_edge_whitening,print_lines
  card-grading-standards crosswalk BGS 9.5
  card-grading-standards cert PSA 12345678

Supported companies: ${COMPANIES.join(', ')}
More guides & AI photo pre-grading: https://cardgradingai.app`);
}

const rawArgs = process.argv.slice(2);
const asJson = rawArgs.includes('--json');
const args = rawArgs.filter((a) => a !== '--json');
const command = args[0];

if (!command || command === '-h' || command === '--help') {
  printUsage();
  process.exit(0);
}

try {
  if (command === 'bgs') {
    const rawValues = args[1];
    if (!rawValues) throw new Error('Provide 4 comma-separated subgrades, e.g. 9.5,9.5,9.5,9');
    const parts = rawValues.split(',').map((s) => Number(s.trim()));
    if (parts.length !== 4) {
      throw new Error('Expected exactly 4 subgrades: centering,corners,edges,surface');
    }
    const result = calculateBgsGrade({
      centering: parts[0],
      corners: parts[1],
      edges: parts[2],
      surface: parts[3],
    });
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`BGS Estimate: ${result.finalGrade} (${result.label} — ${result.labelColor} label)`);
      console.log(
        `Subgrades:    Centering ${result.subgrades.centering} | Corners ${result.subgrades.corners} | Edges ${result.subgrades.edges} | Surface ${result.subgrades.surface}`,
      );
      console.log(`Average:      ${result.average} (Lowest anchor: ${result.lowestSubgrade})`);
      console.log(`Rationale:    ${result.rationale}`);
    }
  } else if (command === 'defects') {
    if (args[1] === '--list' || !args[1]) {
      console.log('Available defect IDs:\n  - ' + DEFECT_IDS.join('\n  - '));
      process.exit(0);
    }
    const ids = args[1].split(',').map((s) => s.trim()).filter(Boolean);
    const result = assessDefects(ids);
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
    } else if (result.disqualified) {
      console.log('Estimated ceiling: UNGRADABLE / AUTHENTIC ALTERED');
      console.log(`Reason:            ${result.summary}`);
    } else {
      console.log(`Estimated PSA-equivalent ceiling: <= ${result.estimatedCeiling}`);
      console.log(`Pillars affected:                 ${result.pillarsAffected.join(', ')}`);
      console.log(`Summary:                          ${result.summary}`);
    }
  } else if (command === 'crosswalk') {
    const company = args[1];
    const grade = Number(args[2]);
    const variant = args[3];
    if (!company || !Number.isFinite(grade)) {
      throw new Error('Usage: card-grading-standards crosswalk <company> <grade> [variant]');
    }
    const result = crosswalkGrade(company, grade, variant);
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`Source: ${result.source.company} ${result.source.grade} — ${result.source.label}`);
      for (const [comp, eq] of Object.entries(result.equivalents)) {
        const extra = eq?.digRange ? ` (DIG ${eq.digRange[0]}-${eq.digRange[1]})` : '';
        console.log(`  ${comp.padEnd(4)} -> ${eq ? `${eq.grade} ${eq.label}${extra}` : 'N/A'}`);
      }
      console.log(`\nNote: ${result.disclaimer}`);
    }
  } else if (command === 'cert') {
    const company = args[1];
    const certNumber = args[2];
    if (!company || !certNumber) {
      throw new Error('Usage: card-grading-standards cert <company> <certNumber>');
    }
    const result = getCertVerificationUrl(company, certNumber);
    if (asJson) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`${result.providerName}: ${result.url}`);
      console.log(`Format valid: ${result.formatValid ? 'yes' : 'no (double-check digits)'}`);
      if (result.notes) console.log(`Note:         ${result.notes}`);
    }
  } else {
    throw new Error(`Unknown command "${command}". Run with --help for usage.`);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
