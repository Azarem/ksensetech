export type PatientRecord = {
  patient_id?: string;
  name?: string | null;
  age?: number | string | null;
  gender?: string | null;
  blood_pressure?: string | null;
  temperature?: number | string | null;
  visit_date?: string | null;
  diagnosis?: string | null;
  medications?: string | null;
  [key: string]: unknown;
};

export type AlertsPayload = {
  high_risk_patients: string[];
  fever_patients: string[];
  data_quality_issues: string[];
};

export type ScoredPatient = {
  patientId: string;
  bpScore: number;
  tempScore: number;
  ageScore: number;
  totalRisk: number;
  hasDataQualityIssue: boolean;
  hasFever: boolean;
  source: PatientRecord;
};

export type AssessmentResult = {
  patients: ScoredPatient[];
  alerts: AlertsPayload;
  stats: {
    totalPatients: number;
    highRiskCount: number;
    feverCount: number;
    dataQualityIssueCount: number;
  };
};
