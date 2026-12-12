export type GradingCompany = 'PSA' | 'BGS' | 'CGC' | 'SGC' | 'TAG';

export interface GradeDefinition {
  grade: number;
  label: string;
  tier: string;
  summary: string;
  variant?: string;
  digRange?: [number, number];
}

export interface CompanyScale {
  name: string;
  website: string;
  usesSubgrades: boolean;
  subgrades?: string[];
  usesHalfGrades: boolean;
  halfGradeNotes: string;
  grades: GradeDefinition[];
}

export interface BgsSubgrades {
  centering: number;
  corners: number;
  edges: number;
  surface: number;
}

export interface BgsGradeResult {
  subgrades: BgsSubgrades;
  lowestSubgrade: number;
  average: number;
  finalGrade: number;
  label: string;
  labelColor: 'black' | 'gold' | 'silver' | 'white';
  rationale: string;
}

export interface DefectEntry {
  id: string;
  name: string;
  pillar: 'centering' | 'corners' | 'edges' | 'surface' | 'authenticity';
  severity: 'low' | 'moderate' | 'high' | 'severe' | 'disqualifying';
  typicalCeiling: number;
  range: [number, number];
  summary: string;
}

export interface DefectAssessment {
  defects: DefectEntry[];
  disqualified: boolean;
  estimatedCeiling: number;
  compoundAdjustment: number;
  pillarsAffected: string[];
  limitingDefect?: string;
  summary: string;
}

export interface CrosswalkResult {
  source: GradeDefinition & { company: GradingCompany };
  equivalents: Record<
    GradingCompany,
    { grade: number; label: string; variant?: string; digRange?: [number, number] } | null
  >;
  disclaimer: string;
}

export interface CertVerificationResult {
  company: GradingCompany;
  providerName: string;
  certNumber: string;
  formatValid: boolean;
  lookupType: 'direct_url' | 'portal_form';
  url: string;
  notes?: string;
}

export declare const COMPANIES: readonly GradingCompany[];
export declare const DEFECT_IDS: readonly string[];

export declare function listCompanies(): GradingCompany[];
export declare function getScale(company: string): CompanyScale;
export declare function describeGrade(
  company: string,
  grade: number,
  variant?: string,
): (GradeDefinition & { company: GradingCompany }) | null;
export declare function calculateBgsGrade(subgrades: BgsSubgrades): BgsGradeResult;
export declare function listDefects(): DefectEntry[];
export declare function assessDefects(defectIds?: string[]): DefectAssessment;
export declare function crosswalkGrade(
  company: string,
  grade: number,
  variant?: string,
): CrosswalkResult;
export declare function getCertVerificationUrl(
  company: string,
  certNumber: string | number,
): CertVerificationResult;
