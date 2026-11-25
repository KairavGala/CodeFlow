# CodeFlow — Gemini AI Integration Reliability Standards

> **Milestone**: M0 Foundation Directive (Enforced in M1 & M12)  
> **Status**: Mandatory Architectural Standard  
> **Purpose**: Establish unbreakable rules for Google Gemini API integration to prevent API failures, secret leaks, schema mismatches, and runaway retries.

---

## 1. Past AI Failure Post-Mortem & Preventative Mandate

In prior software projects, AI integrations suffered from repeated, catastrophic reliability breakdowns:
- Missing production API keys and undefined environment variables.
- Using model IDs that existed in documentation or list endpoints but failed during actual text generation.
- Unbounded retry loops that amplified provider 503/504 errors and consumed quotas.
- Fragile structured-output parsing that threw unhandled exceptions on null/invalid fields.
- Client bundles leaking raw API keys via build-time injection.
- Mismatched frontend-backend timeouts causing abandoned serverless executions.

**CodeFlow strictly prohibits these failure modes.** The following 19 rules are binding upon Milestone M1 (Serverless Gateway) and Milestone M12 (AI Learning Assistant).

---

## 2. The 19 Mandatory Reliability Rules

### Rule 1: Server-Side API Key Isolation
The `GEMINI_API_KEY` must exist exclusively on the server side (`process.env.GEMINI_API_KEY`) within Vercel Serverless Functions (`/api/*`). The browser client must never possess or transmit the API key.

### Rule 2: Absolute Ban on `VITE_` Secret Variables
Under no circumstances may an environment variable containing an API key, credential, or secret token be prefixed with `VITE_`. Any variable starting with `VITE_` is statically inlined into public JavaScript assets by Vite. CI linting must fail if `VITE_.*KEY` is detected.

### Rule 3: Root-Level `.env.local` for Local Secrets
Developers must place local API keys exclusively in `.env.local` at the project root. This file is parsed by the local development environment and serverless emulation tools.

### Rule 4: Secret Files Ignored by Version Control
`.env.local`, `.env.*.local`, and any file ending with `.env` (except `.env.example`) must be explicitly ignored in `.gitignore`. No commit containing secrets may ever reach GitHub.

### Rule 5: Non-Functional `.env.example` Template
A clean `.env.example` must be maintained in version control containing only placeholder keys and documentation. It must contain zero operational credentials.

### Rule 6: Independent Vercel Environment Configuration
Environment variables must be configured independently for **Development**, **Preview**, and **Production** environments in the Vercel project dashboard. A Preview deployment must never silently inherit an unverified production credential.

### Rule 7: Centralized & Configurable Server-Side Model Identifier
The Gemini model identifier must be configured exclusively via the server-side environment variable `GEMINI_MODEL` and resolved centrally through `server/config/ai.ts`. Model identifiers must never be hardcoded into route handlers, frontend components, or prompt strings.

**No Automatic Model Switching**: Automatic model switching or fallback is strictly forbidden. Different Gemini models exhibit distinct schema compliance, context limits, and reasoning behaviors; falling back silently introduces unpredictable prompt responses and masked failures. If the configured model fails, the gateway must return a classified error immediately.

### Rule 8: Never Trust Model Lists Without Live Verification
A Gemini model cannot be approved for use simply because it appears in marketing materials or an API `models.list()` response. Feature availability—such as structured JSON output (`responseSchema`) and system instructions—varies significantly across model tiers and versions.

### Rule 9: Mandatory Live Generation Verification in M1
No model (including candidate models like `gemini-3.8-flash`) is considered approved in M0. Milestone M1 must execute an automated, real-request verification script (`scripts/verify-ai.ts`) using the user's actual `GEMINI_API_KEY` before declaring model compatibility. This test must prove:
1. Live network round-trip to the Gemini API.
2. Successful token generation for standard explanations.
3. Strict adherence to the Zod-validated structured JSON output schema.
Model compatibility must be demonstrated through a real generation request, not inferred from model listings.

### Rule 10: Bounded Retries Governed by Remaining Deadline Budget
Retries are permitted **strictly** for transient infrastructure issues:
- HTTP 429 (Rate Limit / Quota Exceeded).
- HTTP 503 (Service Unavailable / Overloaded).
- TCP connection reset / network socket drop.

**Budget-Aware Retry Policy**:
- Maximum **2 retries** (up to 3 attempts total).
- Retries must never run unconstrained. Before scheduling a retry attempt, the system calculates the remaining server-side execution deadline:
  $$T_{\text{remaining}} = T_{\text{server\_deadline}} - T_{\text{elapsed}}$$
- If the remaining budget minus backoff delay is less than the minimum required attempt duration ($T_{\text{min\_attempt}} = 2,500\,\text{ms}$), **retries are aborted immediately**. Retries must never exceed the remaining execution budget.
- **Root Cause & Upstream Error Preservation**: When retries are halted or a retry attempt times out following an upstream failure (such as HTTP 503 `AI_UPSTREAM_UNAVAILABLE` or HTTP 429 `AI_QUOTA_EXCEEDED`), the system preserves the original upstream error classification and status code rather than misleadingly replacing it with a generic `AI_TIMEOUT`. Internal diagnostics record the deadline exhaustion while returning the actionable upstream error to the client.

### Rule 11: Immediate Fast-Fail on Non-Transient Errors
The serverless proxy must **never** retry:
- HTTP 400 (Bad Request / Malformed Prompt).
- HTTP 401 / 403 (Invalid API Key / Unauthorized / Permission Denied).
- HTTP 404 (Model Not Found / Invalid Model Identifier).
- Schema validation failures (AI output did not match expected structure).
These errors must fail immediately and bubble up classified error diagnostics.

### Rule 12: Unified Server-Side Deadline & Upstream Request Bounding
The serverless function enforces a single overall request deadline ($T_{\text{server\_deadline}}$, default **9,000ms / 9s**, configured via `AI_REQUEST_DEADLINE_MS`). All individual attempts and backoff delays are constrained within this overarching deadline.
- Each individual upstream attempt is assigned an `AbortController` timeout:
  $$T_{\text{attempt}} = \min(T_{\text{attempt\_max}}, T_{\text{remaining}} - T_{\text{reserve}})$$
  where $T_{\text{attempt\_max}} = 5,000\,\text{ms}$ and $T_{\text{reserve}} = 1,000\,\text{ms}$ (reserved for Zod parsing and response serialization).
- If an individual attempt hangs, the `AbortController` terminates that attempt cleanly.
- If the overall 9s deadline is reached, the serverless handler terminates execution and returns a classified `504 AI_TIMEOUT` before any platform-level termination can occur.
- **Deployment Decoupling**: Vercel function duration (`maxDuration`) is treated as configurable deployment infrastructure (e.g. 15s Hobby default, 30s+ Pro), not a universally guaranteed fixed limit. The application self-governs its lifecycle within $T_{\text{server\_deadline}} = 9\,\text{s}$ so it never depends on platform hard kills.

### Rule 13: In-Flight Request Deduplication
The client UI must prevent duplicate concurrent requests. When an AI explanation is in-flight:
1. Action buttons ("Explain Step") must enter a disabled loading state.
2. Active requests must be tracked by an idempotency key (`${stepIndex}-${concept}`).
3. Triggering a new explanation cancels or rejects pending duplicate clicks.

### Rule 14: Strict Zod Validation of Structured Outputs
Every response from the Gemini API must be validated against a strict Zod schema before being returned to the frontend.
```typescript
// Shared Contract: shared/schemas/ai.ts
import { z } from 'zod';

export const AIExplanationResponseSchema = z.object({
  summary: z.string().min(1),
  stepExplanation: z.string().min(1),
  keyConcepts: z.array(z.string()),
  relatedVariables: z.array(z.string()),
  suggestedFocus: z.string().optional(),
});

export type AIExplanationResponse = z.infer<typeof AIExplanationResponseSchema>;
```

### Rule 15: No Silent Discarding of Malformed AI Output
If Gemini returns an invalid JSON string or a payload failing Zod validation, the system must **not** silently swallow the error or return an empty card. It must:
1. Log the raw malformed response to server logs with a sanitized error ID.
2. Return a classified `AI_INVALID_SCHEMA` error to the client.
3. Display a helpful error notice in the UI offering a single-click retry.

### Rule 16: Strict Frontend-Backend Contract Alignment
The frontend client and backend serverless function must share TypeScript types and Zod schemas located in `shared/schemas/ai.ts`. Neither side may alter field names or types independently.

### Rule 17: Meaningful, Classified Error Taxonomy
Generic `500 Internal Server Error` responses are banned. The serverless gateway must map all failures into the following explicit error taxonomy:

| Error Code | HTTP Status | Description | User-Facing Guidance |
| :--- | :--- | :--- | :--- |
| `AI_AUTH_ERROR` | 401 / 403 | Missing or invalid API key on server. | "AI service is currently misconfigured. Please contact support." |
| `AI_QUOTA_EXCEEDED` | 429 | Rate limit reached after retries. | "Gemini is experiencing heavy traffic. Please wait a few seconds and try again." |
| `AI_TIMEOUT` | 504 | Overall request exceeded 9-second server deadline budget. | "AI explanation request timed out. Please try again." |
| `AI_INVALID_SCHEMA` | 502 | Provider generated unparseable response. | "Received an irregular response from AI tutor. Retry requested." |
| `AI_UPSTREAM_UNAVAILABLE`| 503 | Gemini servers reporting temporary downtime. | "Gemini service is temporarily unavailable. Check back shortly." |

### Rule 18: Privacy-Preserving Audit Logging
All serverless AI invocations must emit structured log records containing:
- `requestId`: Unique UUID for tracing.
- `timestamp`: ISO-8601 string.
- `model`: Configured model identifier.
- `durationMs`: Elapsed execution time.
- `status`: `SUCCESS` or error code.
- **Forbidden in logs**: Full API keys, raw user personal identity info, or sensitive secrets.

### Rule 19: Independently Verifiable Environments
The system must provide a dedicated, unauthenticated diagnostic endpoint `/api/ai/health`.
- Verifies that `process.env.GEMINI_API_KEY` is present.
- Reads `process.env.GEMINI_MODEL` (fallback to configurable default).
- Executes a 1-token live ping test (`"ping"` -> `"pong"`).
- Returns `{ status: "ok", model: process.env.GEMINI_MODEL, latencyMs: 240 }` without leaking keys.
- Allows immediate verification of Local, Preview, and Production deployments in under 5 seconds.

---

## 3. Coherent Deadline-Based Timeout Architecture

To prevent uncoordinated timeout cascades and zombie serverless executions, CodeFlow establishes an **end-to-end deadline budget**:

```
[--------------------- Client Frontend Timeout: 12,000ms ---------------------]
[--- Overall Server-Side Request Deadline: 9,000ms ---][-- Network Buffer: 3s --]
|-- Attempt 1 (max 5s) --|-- Backoff (1s) --|-- Attempt 2 (budget permitting) --|-- Reserve (1s) --|
```

### The Three Coordinated Layers:
1. **Configurable Serverless Infrastructure**:
   - Vercel's `maxDuration` in `vercel.json` is deployment infrastructure configuration (e.g. 15s Hobby default, 30s+ Pro).
   - Application logic never relies on platform timeouts. The serverless handler self-governs its execution within an internal deadline of **9,000ms** (`AI_REQUEST_DEADLINE_MS`).
2. **Server-Side Deadline Loop & Budget Enforcement**:
   - The handler tracks elapsed time from request arrival.
   - Per-attempt timeouts are calculated dynamically: $T_{\text{attempt}} = \min(5000\,\text{ms}, T_{\text{remaining}} - 1000\,\text{ms})$.
   - Retries are only attempted if $T_{\text{remaining}} - T_{\text{backoff}} \ge 2,500\,\text{ms}$. If time is insufficient, retrying stops immediately.
   - When the deadline expires, the handler halts execution and returns a classified `504 AI_TIMEOUT` or `429 AI_QUOTA_EXCEEDED` JSON payload.
3. **Frontend Client Timeout Coordination**:
   - The client `fetch` uses an `AbortController` set to **12,000ms (12s)**:
     $$T_{\text{frontend}} = T_{\text{server\_deadline}}\,(9\text{s}) + \Delta_{\text{network\_buffer}}\,(3\text{s})$$
   - This 3-second buffer guarantees that the server-side handler has ample time to hit its internal deadline, classify the failure, serialize the error JSON, and transmit it back to the client.
   - As a result, the user receives an informative, classified error banner ("AI request timed out" or "Rate limit exceeded") with a retry button, rather than an unclassified browser network error.

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant Client as Frontend (Zustand/AIAssistant)
    participant Serverless as Vercel /api/ai/explain (Node.js)
    participant Gemini as Google Gemini API

    Note over Client,Serverless: Frontend Client Timeout: 12,000ms
    User->>Client: Click "Explain This Step"
    Client->>Client: Lock UI button (Deduplication)
    Client->>Serverless: POST /api/ai/explain (Telemetry + Snapshot)
    
    Note over Serverless: Overall Server Deadline: 9,000ms
    Serverless->>Gemini: Attempt 1: generateContent(Prompt, Schema) [Abort: min(5s, remaining)]
    
    alt Attempt 1 succeeds
        Gemini-->>Serverless: JSON Response
        Serverless->>Serverless: Zod Validation (AIExplanationResponseSchema)
        Serverless-->>Client: 200 OK (Validated JSON)
        Client->>User: Render Educational Explanation Card
    else Attempt 1 returns 429 & remaining time >= 3.5s
        Serverless->>Serverless: Backoff Sleep (e.g. 1,000ms)
        Serverless->>Gemini: Attempt 2 [Abort: min(5s, remaining)]
        alt Attempt 2 succeeds
            Gemini-->>Serverless: JSON Response
            Serverless->>Serverless: Zod Validation
            Serverless-->>Client: 200 OK (Validated JSON)
            Client->>User: Render Educational Explanation Card
        else Attempt 2 fails or deadline reached
            Serverless-->>Client: 429 Too Many Requests (code: "AI_QUOTA_EXCEEDED")
            Client->>User: Show "Rate Limit Exceeded" notice
        end
    else Attempt 1 times out or remaining time < 3.5s
        Serverless->>Serverless: Stop retries (Insufficient deadline budget)
        Serverless-->>Client: 504 Gateway Timeout (code: "AI_TIMEOUT")
        Client->>User: Show "Request Timed Out" banner + Retry button
    end
    Client->>Client: Unlock UI button
```

---

## 4. Implementation Checklist for Milestone M1

Status: **Implemented & Verified (Automated Suite: 26/26 Passed; Live Verification: Ready for User Credentials)**
- [x] Create `server/config/ai.ts` reading `process.env.GEMINI_MODEL` (no hardcoded model identifiers; no automatic fallback switching).
- [x] Create `server/schemas/ai.ts` with Zod request, response, and Gemini structured output contracts.
- [x] Implement `server/services/gemini.ts` with:
  - 9-second overall request deadline budget loop (`AI_REQUEST_DEADLINE_MS`).
  - Per-attempt dynamic `AbortController` timeout ($\min(5\text{s}, T_{\text{remaining}} - 1\text{s})$).
  - Remaining budget check before backoff: stop retrying if remaining budget $< 2,500\,\text{ms}$.
  - Zero retries on 400/401/403/invalid model/schema errors.
- [x] Implement `api/ai/health.ts` for fast environment verification (returns 200 when configured, 503 when misconfigured; zero secrets exposed).
- [x] Implement `api/ai/verify.ts` protected verification endpoint testing text and structured JSON generation.
- [x] Implement `scripts/verify-ai.ts` CLI verification script testing configuration, real text generation, structured JSON, and Zod validation with model metrics.
- [x] Implement `scripts/dev-server.ts` for running local serverless API routes without global Vercel CLI.
- [x] Implement complete automated test suite across 5 test files (`tests/server/*.test.ts`) covering all 26 risk assertions.
