import { loadEnvConfig } from "@next/env";
import { fetchAllPatients, submitAssessment } from "@/lib/demomed";
import { runAssessment } from "@/lib/risk";

loadEnvConfig(process.cwd());

function hasArg(arg: string): boolean {
  return process.argv.includes(arg);
}

async function main(): Promise<void> {
  const shouldSubmit = hasArg("--submit");

  const patients = await fetchAllPatients();
  const assessment = runAssessment(patients);

  console.log(JSON.stringify(assessment.alerts, null, 2));
  console.log(
    JSON.stringify(
      {
        stats: assessment.stats,
      },
      null,
      2,
    ),
  );

  if (shouldSubmit) {
    const submissionResponse = await submitAssessment(assessment.alerts);
    console.log(JSON.stringify(submissionResponse, null, 2));
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
