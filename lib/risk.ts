import type { AssessmentResult, PatientRecord, ScoredPatient } from "@/lib/types";

type ParsedBloodPressure = {
  systolic: number;
  diastolic: number;
};

export function parseNumeric(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string") {
    const normalized = value.trim();
    if (!normalized) {
      return null;
    }

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function parseBloodPressure(value: unknown): ParsedBloodPressure | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  if (!normalized) {
    return null;
  }

  const parts = normalized.split("/");
  if (parts.length !== 2) {
    return null;
  }

  const systolic = parseNumeric(parts[0]?.trim());
  const diastolic = parseNumeric(parts[1]?.trim());

  if (systolic === null || diastolic === null || systolic < 0 || diastolic < 0) {
    return null;
  }

  return { systolic, diastolic };
}

export function bloodPressureRiskScore(bloodPressure: unknown): number {
  const parsed = parseBloodPressure(bloodPressure);
  if (!parsed) {
    return 0;
  }

  const { systolic, diastolic } = parsed;

  if (systolic >= 140 || diastolic >= 90) {
    return 4;
  }

  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return 3;
  }

  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return 2;
  }

  if (systolic < 120 && diastolic < 80) {
    return 1;
  }

  return 0;
}

export function temperatureRiskScore(temperature: unknown): number {
  const parsed = parseNumeric(temperature);
  if (parsed === null || parsed < 0) {
    return 0;
  }

  if (parsed >= 101.0) {
    return 2;
  }

  if (parsed >= 99.6 && parsed <= 100.9) {
    return 1;
  }

  return 0;
}

export function ageRiskScore(age: unknown): number {
  const parsed = parseNumeric(age);
  if (parsed === null || parsed < 0) {
    return 0;
  }

  if (parsed > 65) {
    return 2;
  }

  return 1;
}

function buildPatientId(patient: PatientRecord, index: number): string {
  const fromRecord = typeof patient.patient_id === "string" ? patient.patient_id.trim() : "";
  return fromRecord || `UNKNOWN_${index + 1}`;
}

export function scorePatient(patient: PatientRecord, index: number): ScoredPatient {
  const patientId = buildPatientId(patient, index);

  const bpScore = bloodPressureRiskScore(patient.blood_pressure);
  const tempScore = temperatureRiskScore(patient.temperature);
  const ageScore = ageRiskScore(patient.age);

  const hasInvalidBp = parseBloodPressure(patient.blood_pressure) === null;
  const numericTemp = parseNumeric(patient.temperature);
  const hasInvalidTemp = numericTemp === null || numericTemp < 0;
  const numericAge = parseNumeric(patient.age);
  const hasInvalidAge = numericAge === null || numericAge < 0;

  const totalRisk = bpScore + tempScore + ageScore;

  return {
    patientId,
    bpScore,
    tempScore,
    ageScore,
    totalRisk,
    hasDataQualityIssue: hasInvalidBp || hasInvalidTemp || hasInvalidAge,
    hasFever: numericTemp !== null && numericTemp >= 99.6,
    source: patient,
  };
}

export function runAssessment(patients: PatientRecord[]): AssessmentResult {
  const scoredPatients = patients.map(scorePatient);

  const highRiskPatients = scoredPatients
    .filter((patient) => patient.totalRisk >= 4)
    .map((patient) => patient.patientId);

  const feverPatients = scoredPatients
    .filter((patient) => patient.hasFever)
    .map((patient) => patient.patientId);

  const dataQualityIssues = scoredPatients
    .filter((patient) => patient.hasDataQualityIssue)
    .map((patient) => patient.patientId);

  return {
    patients: scoredPatients,
    alerts: {
      high_risk_patients: highRiskPatients,
      fever_patients: feverPatients,
      data_quality_issues: dataQualityIssues,
    },
    stats: {
      totalPatients: scoredPatients.length,
      highRiskCount: highRiskPatients.length,
      feverCount: feverPatients.length,
      dataQualityIssueCount: dataQualityIssues.length,
    },
  };
}
