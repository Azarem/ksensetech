# DemoMed Healthcare API Assessment Sample

Small Next.js + TypeScript codebase that demonstrates:

- resilient API integration (retry + backoff for 429/500/503)
- pagination handling for patient retrieval
- defensive parsing for inconsistent/missing fields
- risk scoring and required alert list generation
- submission workflow to the assessment endpoint

## Quick Start

1. Install dependencies:
   - `npm install`
2. Configure environment:
   - copy `.env.example` to `.env.local`
   - set `DEMOMED_API_KEY` to your provided key
3. Run locally:
   - `npm run dev`
4. Open:
   - `http://localhost:3000`

## CLI Usage

Run analysis only:

- `npm run analyze`

Run analysis and submit:

- `npm run analyze:submit`

## Local API Routes

- `GET /api/analyze`
  - fetches all patients
  - computes risk scores
  - returns required output arrays:
    - `high_risk_patients`
    - `fever_patients`
    - `data_quality_issues`

- `POST /api/submit-assessment`
  - submits generated alerts directly to DemoMed API
  - or accepts custom payload with the same three arrays

## Risk Rule Notes

- BP scoring uses the higher-risk stage when systolic/diastolic differ.
- Invalid/missing BP, age, or temp contributes `0` for that category and marks data quality issue.
- Temperature high fever threshold is treated as `>= 101.0` based on the requirement text.
