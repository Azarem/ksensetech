import { NextResponse } from "next/server";
import { fetchAllPatients, submitAssessment } from "@/lib/demomed";
import { runAssessment } from "@/lib/risk";
import type { AlertsPayload } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function getOptionalAlerts(payload: unknown): AlertsPayload | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const highRisk = (payload as { high_risk_patients?: unknown }).high_risk_patients;
  const fever = (payload as { fever_patients?: unknown }).fever_patients;
  const dataQuality = (payload as { data_quality_issues?: unknown }).data_quality_issues;

  if (!isStringArray(highRisk) || !isStringArray(fever) || !isStringArray(dataQuality)) {
    return null;
  }

  return {
    high_risk_patients: highRisk,
    fever_patients: fever,
    data_quality_issues: dataQuality,
  };
}

export async function POST(request: Request) {
  try {
    let incomingPayload: unknown = null;
    try {
      incomingPayload = await request.json();
    } catch {
      incomingPayload = null;
    }

    const suppliedAlerts = getOptionalAlerts(incomingPayload);
    const alerts =
      suppliedAlerts ??
      runAssessment(
        await fetchAllPatients(),
      ).alerts;

    const submissionResponse = await submitAssessment(alerts);
    return NextResponse.json({
      submittedPayload: alerts,
      apiResponse: submissionResponse,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
