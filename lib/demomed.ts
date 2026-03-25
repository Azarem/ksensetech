import type { AlertsPayload, PatientRecord } from "@/lib/types";

const API_BASE_URL = process.env.DEMOMED_API_BASE_URL ?? "https://assessment.ksensetech.com/api";
const MAX_ATTEMPTS = 5;
const DEFAULT_LIMIT = 20;

type PaginationInfo = {
  hasNext: boolean;
  totalPages?: number;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeBackoffDelay(attempt: number, retryAfterSeconds?: number): number {
  if (retryAfterSeconds !== undefined && Number.isFinite(retryAfterSeconds)) {
    return Math.max(250, retryAfterSeconds * 1000);
  }

  const base = 400 * 2 ** attempt;
  const jitter = Math.floor(Math.random() * 150);
  return Math.min(5000, base + jitter);
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  context: string,
  attempt = 0,
): Promise<Response> {
  try {
    const response = await fetch(url, init);
    const retryableStatus = response.status === 429 || response.status === 500 || response.status === 503;

    if (retryableStatus && attempt < MAX_ATTEMPTS - 1) {
      const retryAfterRaw = response.headers.get("retry-after");
      const retryAfter = retryAfterRaw ? Number(retryAfterRaw) : undefined;
      const delay = computeBackoffDelay(attempt, retryAfter);
      await sleep(delay);
      return fetchWithRetry(url, init, context, attempt + 1);
    }

    if (!response.ok) {
      throw new Error(`${context} failed with HTTP ${response.status}`);
    }

    return response;
  } catch (error) {
    if (attempt < MAX_ATTEMPTS - 1) {
      const delay = computeBackoffDelay(attempt);
      await sleep(delay);
      return fetchWithRetry(url, init, context, attempt + 1);
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${context} failed after ${MAX_ATTEMPTS} attempts: ${message}`);
  }
}

function parsePatients(payload: unknown): PatientRecord[] {
  if (Array.isArray(payload)) {
    return payload as PatientRecord[];
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const fromData = (payload as { data?: unknown }).data;
  if (Array.isArray(fromData)) {
    return fromData as PatientRecord[];
  }

  if (fromData && typeof fromData === "object") {
    const nestedPatients = (fromData as { patients?: unknown }).patients;
    if (Array.isArray(nestedPatients)) {
      return nestedPatients as PatientRecord[];
    }
  }

  const fromPatients = (payload as { patients?: unknown }).patients;
  if (Array.isArray(fromPatients)) {
    return fromPatients as PatientRecord[];
  }

  return [];
}

function parsePagination(payload: unknown, page: number, limit: number, patientCount: number): PaginationInfo {
  if (payload && typeof payload === "object") {
    const pagination = (payload as { pagination?: unknown }).pagination;

    if (pagination && typeof pagination === "object") {
      const hasNext = (pagination as { hasNext?: unknown }).hasNext;
      if (typeof hasNext === "boolean") {
        const totalPages = Number((pagination as { totalPages?: unknown }).totalPages);
        return {
          hasNext,
          totalPages: Number.isFinite(totalPages) ? totalPages : undefined,
        };
      }
    }
  }

  const inferredHasNext = patientCount >= limit;
  return { hasNext: inferredHasNext, totalPages: inferredHasNext ? page + 1 : page };
}

export function getApiKey(explicitApiKey?: string): string {
  const apiKey = explicitApiKey ?? process.env.DEMOMED_API_KEY;
  if (!apiKey) {
    throw new Error("Missing API key. Set DEMOMED_API_KEY in your environment.");
  }
  return apiKey;
}

export async function fetchPatientsPage(
  page: number,
  limit = DEFAULT_LIMIT,
  explicitApiKey?: string,
): Promise<{ patients: PatientRecord[]; pagination: PaginationInfo }> {
  const apiKey = getApiKey(explicitApiKey);
  const url = new URL(`${API_BASE_URL}/patients`);
  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", String(limit));

  const response = await fetchWithRetry(
    url.toString(),
    {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
    },
    `Fetching patients page ${page}`,
  );

  const payload = (await response.json()) as unknown;
  const patients = parsePatients(payload);
  const pagination = parsePagination(payload, page, limit, patients.length);

  return { patients, pagination };
}

export async function fetchAllPatients(limit = DEFAULT_LIMIT, explicitApiKey?: string): Promise<PatientRecord[]> {
  const patients: PatientRecord[] = [];

  let page = 1;
  let hasNext = true;
  const maxPages = 100;

  while (hasNext && page <= maxPages) {
    const { patients: currentPagePatients, pagination } = await fetchPatientsPage(page, limit, explicitApiKey);
    patients.push(...currentPagePatients);

    hasNext = pagination.hasNext;
    if (pagination.totalPages && page >= pagination.totalPages) {
      hasNext = false;
    }

    page += 1;
  }

  return patients;
}

export async function submitAssessment(
  alerts: AlertsPayload,
  explicitApiKey?: string,
): Promise<Record<string, unknown>> {
  const apiKey = getApiKey(explicitApiKey);
  const url = `${API_BASE_URL}/submit-assessment`;

  const response = await fetchWithRetry(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        Accept: "application/json",
      },
      body: JSON.stringify(alerts),
      cache: "no-store",
    },
    "Submitting assessment",
  );

  return (await response.json()) as Record<string, unknown>;
}
