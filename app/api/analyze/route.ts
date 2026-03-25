import { NextResponse } from "next/server";
import { fetchAllPatients } from "@/lib/demomed";
import { runAssessment } from "@/lib/risk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const patients = await fetchAllPatients();
    const result = runAssessment(patients);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
