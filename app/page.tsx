import { fetchAllPatients } from "@/lib/demomed";
import { runAssessment } from "@/lib/risk";
import type { AssessmentResult } from "@/lib/types";

export const dynamic = "force-dynamic";

async function loadAssessment(): Promise<{ assessment: AssessmentResult | null; error: string | null }> {
  try {
    const patients = await fetchAllPatients();
    const assessment = runAssessment(patients);
    return { assessment, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return { assessment: null, error: message };
  }
}

export default async function HomePage() {
  const { assessment, error } = await loadAssessment();
  if (assessment) {
    return (
      <main>
        <h1>DemoMed Healthcare Assessment</h1>
        <p className="muted">
          This sample uses Next.js API integration, retry logic, TypeScript scoring, and basic reporting.
        </p>

        <section className="panel">
          <h2>Stats</h2>
          <ul>
            <li>Total patients: {assessment.stats.totalPatients}</li>
            <li>High-risk (score &gt;= 4): {assessment.stats.highRiskCount}</li>
            <li>Fever patients (temp &gt;= 99.6): {assessment.stats.feverCount}</li>
            <li>Data quality issues: {assessment.stats.dataQualityIssueCount}</li>
          </ul>
        </section>

        <section className="panel">
          <h2>Alert Lists</h2>
          <p>High-risk patients</p>
          <code>{JSON.stringify(assessment.alerts.high_risk_patients)}</code>
          <p>Fever patients</p>
          <code>{JSON.stringify(assessment.alerts.fever_patients)}</code>
          <p>Data quality issues</p>
          <code>{JSON.stringify(assessment.alerts.data_quality_issues)}</code>
        </section>

        <section className="panel">
          <h2>Local API Endpoints</h2>
          <ul>
            <li>
              <code>GET /api/analyze</code> - returns scored results and required lists.
            </li>
            <li>
              <code>POST /api/submit-assessment</code> - submits computed lists to DemoMed API.
            </li>
          </ul>
        </section>
      </main>
    );
  }

  return (
    <main>
      <h1>DemoMed Healthcare Assessment</h1>
      <section className="panel">
        <h2>Configuration Needed</h2>
        <p>Unable to run analysis.</p>
        <p>
          Set <code>DEMOMED_API_KEY</code> in <code>.env.local</code> and reload.
        </p>
        <p className="muted">{error}</p>
      </section>
    </main>
  );
}
