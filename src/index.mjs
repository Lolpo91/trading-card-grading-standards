import { readFileSync } from 'node:fs';

const gradingScales = JSON.parse(
  readFileSync(new URL('../data/grading-scales.json', import.meta.url), 'utf8'),
);
const defectRubric = JSON.parse(
  readFileSync(new URL('../data/defect-rubric.json', import.meta.url), 'utf8'),
);
const certProviders = JSON.parse(
  readFileSync(new URL('../data/cert-providers.json', import.meta.url), 'utf8'),
);

export const COMPANIES = Object.freeze(Object.keys(gradingScales.companies));
export const DEFECT_IDS = Object.freeze(defectRubric.defects.map((d) => d.id));

function normalizeCompany(company) {
  if (typeof company !== 'string' || !company.trim()) {
    throw new Error(`Company is required. Supported: ${COMPANIES.join(', ')}`);
  }
  const key = company.trim().toUpperCase();
  if (!gradingScales.companies[key]) {
    throw new Error(`Unknown grading company "${company}". Supported: ${COMPANIES.join(', ')}`);
  }
  return key;
}

function validateHalfStepGrade(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1 || num > 10 || Math.round(num * 2) !== num * 2) {
    throw new Error(
      `Invalid ${fieldName} subgrade "${value}". Expected a number from 1 to 10 in 0.5 increments.`,
    );
  }
  return num;
}

function floorToHalf(value) {
  return Math.floor(value * 2 + 1e-9) / 2;
}

/**
 * List supported grading companies.
 * @returns {string[]}
 */
export function listCompanies() {
  return [...COMPANIES];
}

/**
 * Return the full scale definition for a grading company (PSA, BGS, CGC, SGC, TAG).
 * @param {string} company
 */
export function getScale(company) {
  const key = normalizeCompany(company);
  return structuredClone(gradingScales.companies[key]);
}

/**
 * Look up a specific grade entry on a grading company's scale.
 * @param {string} company
 * @param {number} grade
 * @param {string} [variant]
 */
export function describeGrade(company, grade, variant) {
  const key = normalizeCompany(company);
  const numericGrade = Number(grade);
  const entries = gradingScales.companies[key].grades.filter((g) => g.grade === numericGrade);
  if (entries.length === 0) {
    return null;
  }
  if (variant) {
    const normalizedVariant = variant.trim().toLowerCase();
    const matched = entries.find(
      (e) =>
        (e.variant && e.variant.toLowerCase().includes(normalizedVariant)) ||
        e.label.toLowerCase().includes(normalizedVariant),
    );
    if (matched) return { company: key, ...structuredClone(matched) };
  }
  return { company: key, ...structuredClone(entries[entries.length - 1]) };
}

/**
 * Estimate a Beckett (BGS) overall grade from its four 0.5-step subgrades.
 * Implements widely observed BGS anchor and bump rules (Beckett does not publish
 * an official closed-form algorithm).
 *
 * @param {{ centering: number, corners: number, edges: number, surface: number }} subgrades
 */
export function calculateBgsGrade(subgrades) {
  if (!subgrades || typeof subgrades !== 'object') {
    throw new Error('Expected an object with { centering, corners, edges, surface }.');
  }

  const normalized = {
    centering: validateHalfStepGrade(subgrades.centering, 'centering'),
    corners: validateHalfStepGrade(subgrades.corners, 'corners'),
    edges: validateHalfStepGrade(subgrades.edges, 'edges'),
    surface: validateHalfStepGrade(subgrades.surface, 'surface'),
  };

  const values = [
    normalized.centering,
    normalized.corners,
    normalized.edges,
    normalized.surface,
  ];
  const sorted = [...values].sort((a, b) => a - b);
  const [s0, s1, s2, s3] = sorted;
  const average = Number(((s0 + s1 + s2 + s3) / 4).toFixed(3));

  let finalGrade;
  let label;
  let labelColor;
  let rationale;

  if (s0 === 10) {
    finalGrade = 10;
    label = 'Black Label Pristine';
    labelColor = 'black';
    rationale = 'All four subgrades are 10.';
  } else if (s0 === 9.5 && s1 === 10 && s2 === 10 && s3 === 10) {
    finalGrade = 10;
    label = 'Pristine';
    labelColor = 'gold';
    rationale = 'Three 10 subgrades and one 9.5 subgrade qualify for BGS 10 Pristine.';
  } else if (s0 === 9.5) {
    finalGrade = 9.5;
    label = 'Gem Mint';
    labelColor = 'gold';
    rationale = 'All subgrades are 9.5 or higher, with fewer than three 10s.';
  } else if (s0 === 9 && s1 >= 9.5) {
    finalGrade = 9.5;
    label = 'Gem Mint';
    labelColor = 'gold';
    rationale = 'Three subgrades of 9.5+ lift a single 9.0 lowest subgrade by +0.5 to Gem Mint 9.5.';
  } else if (s0 === s1) {
    finalGrade = s0;
    label = describeGrade('BGS', finalGrade)?.label ?? `BGS ${finalGrade}`;
    labelColor = finalGrade >= 9.5 ? 'gold' : finalGrade >= 8.5 ? 'silver' : 'white';
    rationale = `Two or more subgrades are tied at ${s0}, anchoring the final grade at ${s0}.`;
  } else {
    const flooredAvg = floorToHalf(average);
    const maxBump = s0 <= 8 && s1 >= s0 + 1.5 ? 1 : 0.5;
    const bumped = Math.min(flooredAvg, s0 + maxBump);
    finalGrade = Math.max(s0, bumped);
    label = describeGrade('BGS', finalGrade)?.label ?? `BGS ${finalGrade}`;
    labelColor = finalGrade >= 9.5 ? 'gold' : finalGrade >= 8.5 ? 'silver' : 'white';
    rationale =
      finalGrade > s0
        ? `Lowest subgrade (${s0}) anchors the ceiling, lifted by +${(finalGrade - s0).toFixed(1)} from stronger supporting subgrades.`
        : `Supporting subgrades do not lift the overall grade above the ${s0} anchor.`;
  }

  return {
    subgrades: normalized,
    lowestSubgrade: s0,
    average,
    finalGrade,
    label,
    labelColor,
    rationale,
  };
}

/**
 * List all defect entries from the open defect rubric.
 */
export function listDefects() {
  return structuredClone(defectRubric.defects);
}

/**
 * Assess one or more physical card defects and return the resulting grade ceiling
 * and per-pillar breakdown (PSA-equivalent scale).
 *
 * @param {string[]} defectIds
 */
export function assessDefects(defectIds = []) {
  if (!Array.isArray(defectIds)) {
    throw new Error('defectIds must be an array of defect IDs.');
  }

  const byId = new Map(defectRubric.defects.map((d) => [d.id, d]));
  const matched = [];

  for (const rawId of defectIds) {
    const id = String(rawId).trim();
    if (!id) continue;
    const entry = byId.get(id);
    if (!entry) {
      throw new Error(`Unknown defect ID "${id}". Valid IDs: ${DEFECT_IDS.join(', ')}`);
    }
    if (!matched.some((m) => m.id === id)) {
      matched.push(entry);
    }
  }

  if (matched.length === 0) {
    return {
      defects: [],
      disqualified: false,
      estimatedCeiling: 10,
      compoundAdjustment: 0,
      pillarsAffected: [],
      summary: 'No defects reported; card remains eligible for Gem Mint 10 pending full inspection.',
    };
  }

  const disqualifying = matched.find((d) => d.severity === 'disqualifying');
  const pillarsAffected = [...new Set(matched.map((d) => d.pillar))];

  if (disqualifying) {
    return {
      defects: structuredClone(matched),
      disqualified: true,
      estimatedCeiling: 0,
      compoundAdjustment: 0,
      pillarsAffected,
      summary: disqualifying.summary,
    };
  }

  const lowestCeiling = Math.min(...matched.map((d) => d.typicalCeiling));
  // Multiple distinct defects across pillars commonly pull grades down by 1 additional point.
  const compoundAdjustment = matched.length >= 3 ? -1 : 0;
  const estimatedCeiling = Math.max(1, lowestCeiling + compoundAdjustment);
  const limitingDefect = matched.find((d) => d.typicalCeiling === lowestCeiling);

  return {
    defects: structuredClone(matched),
    disqualified: false,
    estimatedCeiling,
    compoundAdjustment,
    pillarsAffected,
    limitingDefect: limitingDefect.id,
    summary:
      compoundAdjustment < 0
        ? `Primary cap from "${limitingDefect.name}" (<= ${lowestCeiling}), reduced by 1 point due to ${matched.length} compounding defects.`
        : `Primary cap from "${limitingDefect.name}" (typical ceiling: ${lowestCeiling}).`,
  };
}

/**
 * Crosswalk a grade from one company to nearest tier equivalents across PSA, BGS, CGC, SGC, and TAG.
 * Note: Cross-company tiers reflect label alignment, not guaranteed crossover outcomes.
 *
 * @param {string} company
 * @param {number} grade
 * @param {string} [variant]
 */
export function crosswalkGrade(company, grade, variant) {
  const source = describeGrade(company, grade, variant);
  if (!source) {
    throw new Error(`Grade ${grade} was not found on the ${company} scale.`);
  }

  const targetTierFallback = {
    pristine_black: ['pristine_black', 'pristine', 'gem_mint'],
    pristine: ['pristine', 'pristine_black', 'gem_mint'],
    gem_mint: ['gem_mint', 'mint_plus', 'mint'],
    mint_plus: ['mint_plus', 'gem_mint', 'mint'],
    mint: ['mint'],
    nm_mt_plus: ['nm_mt_plus', 'nm_mt'],
    nm_mt: ['nm_mt'],
    nm: ['nm'],
    ex_mt: ['ex_mt'],
    ex: ['ex'],
    vg_ex: ['vg_ex'],
    vg: ['vg'],
    good: ['good'],
    fair: ['fair', 'poor'],
    poor: ['poor'],
  };

  const priorities = targetTierFallback[source.tier] ?? [source.tier];
  const equivalents = {};

  for (const targetCompany of COMPANIES) {
    const scale = gradingScales.companies[targetCompany].grades;
    let found = null;
    for (const tier of priorities) {
      found = scale.find((g) => g.tier === tier);
      if (found) break;
    }
    equivalents[targetCompany] = found
      ? {
          grade: found.grade,
          label: found.label,
          ...(found.variant ? { variant: found.variant } : {}),
          ...(found.digRange ? { digRange: found.digRange } : {}),
        }
      : null;
  }

  return {
    source,
    equivalents,
    disclaimer:
      'Tier crosswalks align published grading labels only and do not guarantee crossover grades between companies.',
  };
}

/**
 * Build the official slab certification lookup URL for PSA, BGS, CGC, SGC, or TAG.
 *
 * @param {string} company
 * @param {string|number} certNumber
 */
export function getCertVerificationUrl(company, certNumber) {
  const key = normalizeCompany(company);
  const provider = certProviders.providers[key];
  const cleaned = String(certNumber ?? '').trim().replace(/^#/, '');

  if (!cleaned) {
    throw new Error('A certification number is required.');
  }

  const regex = new RegExp(provider.pattern);
  const formatValid = regex.test(cleaned);
  const url = provider.urlTemplate.includes('{cert}')
    ? provider.urlTemplate.replace('{cert}', encodeURIComponent(cleaned))
    : provider.urlTemplate;

  return {
    company: key,
    providerName: provider.name,
    certNumber: cleaned,
    formatValid,
    lookupType: provider.lookupType,
    url,
    ...(provider.notes ? { notes: provider.notes } : {}),
  };
}
