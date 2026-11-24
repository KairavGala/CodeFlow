# CodeFlow — M0 Technical Foundation & Architectural Entry Point

> **Milestone**: M0 — Project Foundation & Architecture  
> **Status**: Approved Baseline Document  
> **Location**: [`codeflow/CODEFLOW_M0_FOUNDATION.md`](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/CODEFLOW_M0_FOUNDATION.md)  
> **Document Purpose**: Executive entry point summarizing the technical architecture, safety constraints, AI reliability framework, and development roadmap.

---

## 1. Product Overview & Core Principle

CodeFlow is an interactive JavaScript execution visualizer and educational platform designed to make abstract language semantics intuitive and inspectable. Through deterministic, step-by-step playback, CodeFlow visualizes variable lifecycles, lexical environments, call stack transitions, and heap memory pointers.

### The Ground-Truth Principle
> **CodeFlow must show what actually happens during JavaScript execution, not an invented or AI-generated approximation.**

To guarantee absolute visual fidelity, code simulation is performed exclusively by a deterministic AST interpreter. Cognitive explanations are handled separately by an AI tutor that reads verified runtime telemetry—it never simulates or invents code execution.

---

## 2. Three-System Architecture

CodeFlow strictly segregates execution, rendering, and pedagogy across three decoupled subsystems:

```mermaid
flowchart LR
    subgraph SystemA["1. Deterministic Execution Engine"]
        Worker["Web Worker Sandbox"]
        AST["Babel AST Parser"]
        Interp["Custom AST Interpreter"]
        Mem["Heap & Environment Records"]
        Recorder["Execution Event Recorder"]
    end

    subgraph SystemB["2. Visualisation Engine"]
        Store["Zustand Playback Store"]
        Editor["Monaco Editor (Step Highlights)"]
        Panels["Panels (Call Stack, Scope, Heap, Console)"]
    end

    subgraph SystemC["3. AI Learning Assistant"]
        Serverless["Vercel /api/ai Gateway"]
        Gemini["Google Gemini API"]
        ZodValidator["Zod Contract Validation"]
        ExplainUI["Contextual Explanations"]
    end

    Worker --> AST --> Interp --> Mem --> Recorder
    Recorder -->|"Immutable Event Stream"| Store
    Store --> Editor
    Store --> Panels
    Store -.->|"Verified Snapshot Telemetry"| Serverless
    Serverless --> Gemini --> ZodValidator --> ExplainUI
```

1. **Deterministic Execution Engine (The Truth Provider)**: Interprets JavaScript AST nodes inside an unprivileged Web Worker, tracking lexical environments (`EnvironmentRecord`) and simulated heap memory (`HeapObject`), emitting an immutable sequence of `ExecutionSnapshot` records.
2. **Visualisation Engine (The Pure Renderer)**: A reactive Zustand-driven interface rendering line highlights in Monaco Editor and updating visual cards for the Call Stack, Scope Hierarchy, Heap Pointers, and Console Output. It never computes or modifies runtime state.
3. **AI Learning Assistant (The Pedagogical Tutor)**: A serverless gateway (`/api/ai/explain`) powered by Google Gemini. It receives verified telemetry (active node, scope values, stack depth, and error details) to provide grounded pedagogical explanations.

---

## 3. Technology Stack

| Component | Selected Technology | Role & Key Justification |
| :--- | :--- | :--- |
| **UI Framework** | React 18/19 + TypeScript (Strict) | Componentized panel rendering; strict types eliminate contract drift across worker and AI boundaries. |
| **Bundler & Tooling** | Vite (v6.x) | High-performance ESM development server, sub-second HMR, native Web Worker bundling. |
| **Code Editor** | Monaco Editor | VS Code-grade line stepping, range highlighting decorations, and syntax error glyphs. |
| **Parser** | Babel Parser (`@babel/parser`) | Standard ESTree/Babel AST compliance, robust syntax diagnostics, exact line/column offsets. |
| **Runtime Simulator**| Custom AST Tree-Walker | Pure TypeScript AST interpreter. Zero `eval()` or `new Function()`; full control over environment records. |
| **State Management**| Zustand | Lightweight, unopinionated store with selective subscriptions, preventing render cascades during fast playback. |
| **Validation** | Zod (v3.x) | Strict schema validation for worker messaging payloads and structured Gemini JSON responses. |
| **Test Suites** | Vitest & Playwright | Vitest for in-memory unit/integration tests; Playwright for browser-level E2E user journeys. |
| **AI Integration** | Google GenAI SDK (`@google/genai`) | Server-side integration encapsulated inside Vercel Serverless Functions (`/api/*`). |
| **Hosting & API** | Vercel Edge & Serverless | Static SPA global distribution with secure Node.js serverless functions isolating backend secrets. |

---

## 4. Execution Safety & Language Limitations

Arbitrary user-provided JavaScript is safely constrained by multiple defense-in-depth layers:

1. **Zero Native Evaluation**: `eval()`, `new Function()`, `setTimeout(string)`, and dynamic script tags are strictly prohibited. The interpreter visits AST nodes as pure data.
2. **Web Worker Sandboxing**: Execution occurs within an isolated Web Worker possessing no DOM access (`window`, `document`), no network access (`fetch`, `XMLHttpRequest`), and no local storage access.
3. **Resource Ceilings**:
   - **Step Limit**: Maximum 10,000 AST operations (aborts infinite loops cleanly).
   - **Time Limit**: Maximum 3,000ms wall-clock execution inside the worker.
   - **Call Stack Depth**: Maximum 500 frames (catches unbounded recursion).
   - **Heap Object Quota**: Maximum 2,000 simulated allocations.
4. **Hard Cancellation**: Instant worker termination via `worker.terminate()` upon user edit or stop command.
5. **Phase 1 Scope**: Focused on procedural and functional core JavaScript (primitives, `let`/`const`/`var` hoisting & TDZ, conditionals, loops, functions/closures, object/array references, and `console.log`). Asynchronous mechanics (`async/await`, Promises), Classes/Prototypes, and DOM APIs are explicitly out of scope for Phase 1.

---

## 5. AI Reliability & Serverless Gateway Standards

To prevent past AI integration failures (secret leaks, zombie retries, model incompatibilities, schema crashes), CodeFlow enforces **19 mandatory reliability rules**:

1. **Server-Side Secret Isolation**: `GEMINI_API_KEY` exists exclusively in `process.env` on Vercel Serverless Functions. Zero secrets are exposed to the client bundle (`VITE_` secret variables are strictly banned).
2. **Configurable Candidate Model**: Model identifier is read server-side from `GEMINI_MODEL` (fallback in `server/config/ai.ts`). Automatic model switching is strictly forbidden.
3. **Mandatory Live Verification in M1**: No model is assumed compatible in M0. Milestone M1 must execute `scripts/verify-ai.ts` using the user's actual API key, demonstrating live token generation and Zod-compliant structured JSON output before model approval.
4. **Coherent Deadline-Based Timeout Architecture**:
   - **Server Request Deadline**: An overall **9,000ms (9s)** budget (`AI_REQUEST_DEADLINE_MS`) for all attempts, backoff sleeps, and serialization.
   - **Dynamic Per-Attempt Timeout**: $\min(5\text{s}, T_{\text{remaining}} - 1\text{s})$ governed by `AbortController`.
   - **Budget-Aware Retries**: Retries are permitted strictly for 429 (rate limit) and 503 (unavailable). Retries **halt immediately** if remaining time $< 2,500\,\text{ms}$. Retries must never exceed the remaining budget.
   - **Frontend Client Timeout**: Staggered at **12,000ms (12s)** ($9\text{s} + 3\text{s}$ network buffer). This ensures the client allows the server to classify the error and return a structured JSON response (`AI_TIMEOUT` or `AI_QUOTA_EXCEEDED`) rather than encountering a raw browser fetch abortion.
   - **Deployment Infrastructure Decoupling**: Vercel `maxDuration` is treated as configurable infrastructure (15s default on Hobby), not an application timer.
5. **Classified Error Taxonomy**: Fast-fails without retries on 400, 401, 403, invalid model, and schema validation errors.
6. **In-Flight Deduplication & Audit Logging**: Prevents double-submit requests; logs sanitized traces with `requestId` and `durationMs` without leaking user code or secrets.

---

## 6. Project Roadmap (Milestones M0 – M13)

| Milestone | Title | Focus Area | Status |
| :---: | :--- | :--- | :---: |
| **M0** | **Project Foundation & Architecture** | Architecture blueprint, execution safety, AI reliability rules | **Completed** |
| **M1** | **Gemini AI Integration & Reliability** | Serverless AI gateway, healthcheck, live model verification, Zod validation | Planned |
| **M2** | **JavaScript Parser & AST** | Babel parser integration, AST validation, source location mapping | Planned |
| **M3** | **Runtime & Environment System** | Lexical scopes, variable bindings, hoisting, and TDZ handling | Planned |
| **M4** | **Expressions & Assignments** | Operators, evaluation precedence, compound assignments, ternary | Planned |
| **M5** | **Control Flow Engine** | Conditionals (`if`/`else`), loops (`while`/`for`), loop step aborts | Planned |
| **M6** | **Functions & Call Stack** | Activation records, parameter binding, closures, recursion limit | Planned |
| **M7** | **Objects, Arrays & Memory** | Simulated heap, memory addresses, pointer references, aliasing | Planned |
| **M8** | **Execution Event Recorder** | Monotonic step indexing, immutable snapshot timeline, console capture | Planned |
| **M9** | **Playback & Worker Safety** | Web Worker isolation, 3000ms wall-clock timeout, Zustand playback store | Planned |
| **M10** | **Visual Workspace & Monaco** | Responsive layout, editor integration, line step decorations | Planned |
| **M11** | **Visualisation Panels** | Call stack cards, scope badges, heap pointer arrows, console output | Planned |
| **M12** | **AI Learning Assistant** | Grounded explanation cards, prompt templates, error diagnostics | Planned |
| **M13** | **Integration, QA & Deployment** | Full Playwright E2E suites, bundle optimization, Vercel production ship | Planned |

---

## 7. Implementation Boundary: What Is & Is Not Implemented

### Implemented in Milestone M0
- ✅ Complete architectural definitions and subsystem separation contracts.
- ✅ Technology stack evaluation and dependency rationale.
- ✅ Execution safety constraints, resource limits, and language subset boundaries.
- ✅ Coherent deadline-based AI timeout and retry architecture.
- ✅ Configurable Gemini model selection strategy and live-verification requirement.
- ✅ Risk-based, non-repetitive testing strategy with a central test inventory.
- ✅ Environment configuration templates (`.env.example`) and secret protection rules (`.gitignore`).
- ✅ Environment security audit verifying zero credentials tracked.

### Not Implemented in Milestone M0 (Strictly Deferred to M1+)
- ❌ No application code, React components, or CSS styles.
- ❌ No npm package installations (`node_modules` does not exist).
- ❌ No JavaScript interpreter or Babel parsing routines.
- ❌ No Gemini API calls or live network requests.
- ❌ No unit, integration, or Playwright tests executed (test implementations begin in M1/M2).

---

## 8. Documentation Suite Cross-Reference

This entry point connects to the following comprehensive specifications:

- 📘 [ARCHITECTURE.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/ARCHITECTURE.md): Deep-dive into technical trade-offs, memory model, Web Worker RPC, and Vercel hosting.
- 🗺️ [MODULES.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/MODULES.md): Detailed responsibilities, deliverables, interfaces, and acceptance criteria for M0 through M13.
- 🧪 [TESTING.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/TESTING.md): Non-repetitive testing philosophy, central test inventory, targeted test execution commands, and milestone recording template.
- 🤖 [AI_INTEGRATION.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/AI_INTEGRATION.md): Complete specification of the 19 mandatory AI reliability rules, deadline budget flow, and M1 checklist.
- 📖 [README.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/README.md): Project overview, repository structure, and developer setup instructions.
- ⚙️ [.env.example](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/.env.example): Sanitized environment variable template.
- 🛡️ [.gitignore](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/.gitignore): Secret, log, and build-artifact protection rules.
