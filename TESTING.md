# CodeFlow — Testing Strategy & Test Inventory

> **Milestone**: M0 — Project Foundation & Architecture  
> **Philosophy**: Risk-Based, Non-Repetitive Verification  
> **Cross-Reference**: See [MODULES.md](file:///C:/Projects/CodeFlow/MODULES.md) for module acceptance criteria and [ARCHITECTURE.md](file:///C:/Projects/CodeFlow/ARCHITECTURE.md) for technical decisions.

---

## 1. Core Testing Philosophy

Testing in CodeFlow exists to guarantee correctness, catch regressions, and verify architectural boundaries—**without wasting development cycles or generating redundant test suites**.

### The Anti-Repetition Rules
1. **Specific Risk Mapping**: Every single test must verify a discrete, named behavior or technical risk. If a test cannot cite the specific bug or regression it guards against, it must not be written.
2. **Central Test Inventory**: All tests belong to a central inventory (documented below). Before adding a test, engineers must check the inventory. Duplicate assertions for previously covered paths are strictly forbidden.
3. **No Redundant Mirror Tests**: Do not create tests that test the same behavior under different arbitrary variable names or trivial cosmetic variations.
4. **Targeted Development Execution**: Never run the entire test suite after a minor code edit. During active development, run only the targeted test file corresponding to the modified module (e.g., `vitest run tests/engine/expressions.test.ts`).
5. **Layered Progression**:
   - **Unit Tests (Vitest)**: Exercise pure algorithmic logic (AST traversal, operator precedence, scope lookups, heap pointers).
   - **Integration Tests (Vitest)**: Exercise cross-boundary contracts (Worker message passing, snapshot serialization, serverless AI gateway error mapping).
   - **E2E Tests (Playwright)**: Exercise only critical user journeys (Monaco step highlighting, panel visual state synchronization, AI explanation card display). Do not use Playwright to test JS operator precedence.
6. **No Phantom Passes**: A test must never be marked as passed without actually being executed. The exact command, exit code, execution time, and stdout must be recorded in milestone verification reports.

---

## 2. Test Execution Workflow

```mermaid
flowchart TD
    Edit["Developer Modifies Code in Module M_x"] --> TargetTest["1. Run Targeted Test: npm test tests/.../M_x.test.ts"]
    TargetTest --> PassCheck{"Targeted Test Passes?"}
    PassCheck -- No --> Fix["Fix Implementation"] --> TargetTest
    PassCheck -- Yes --> ChangeScope{"Did this change alter an interface contract?"}
    ChangeScope -- No --> Commit["Stage Changes for Milestone"]
    ChangeScope -- Yes --> ModuleRegression["2. Run Subsystem Regression (e.g. Engine Suite)"]
    ModuleRegression --> ReadyForMilestone["Proceed to Milestone Verification"]
    
    subgraph MilestoneVerification["Milestone / Pre-Deploy Gate"]
        FullSuite["3. Run Full Verification Suite: npm test && npm run test:e2e"]
        RecordEvidence["4. Record Evidence (Command, Output, Timestamp)"]
    end

    ReadyForMilestone --> FullSuite --> RecordEvidence --> Ship["Deploy to Preview/Production"]
```

---

## 3. Central Test Inventory

This central inventory maps every module to its verified risks and test files to prevent test duplication.

| Module | Test File Path | Test Type | Specific Risk / Behavior Verified |
| :--- | :--- | :--- | :--- |
| **M0** | `docs-review` | Spec Audit | Architectural consistency, security bounds, documentation cross-linking. |
| **M1** | `tests/server/ai-config.test.ts` | Unit | Server-side environment resolution, fallback defaults, secret protection in summaries. |
| **M1** | `tests/server/ai-errors.test.ts` | Unit | Error taxonomy mapping (401, 403, 404, 429, 503, timeout) and user-safe sanitization. |
| **M1** | `tests/server/gemini-service.test.ts` | Integration | Mocked text & Zod structured generation, fast-fail on 401/404, retry on 429, budget exhaustion. |
| **M1** | `tests/server/api-health.test.ts` | Integration | Safe health check contract, method restrictions (GET/HEAD only), zero credential exposure. |
| **M1** | `tests/server/api-verify.test.ts` | Integration | Protected model verification endpoint, production gating, payload schema validation. |
| **M1** | `scripts/verify-ai.ts` | Live Smoke | Live Gemini provider verification for text and structured generation (pending user credentials). |
| **M2** | `tests/engine/parser.test.ts` | Unit | Babel AST parsing, exact character line/column mapping, rejection of unsupported language syntax (`class`, `async`, `generator`, `switch`, `destructuring`). |
| **M2** | `tests/engine/variables-scope.test.ts` | Unit | Lexical scope chains (Global, Block), `let`/`const` TDZ errors, const immutability, `var` hoisting to `undefined`. |
| **M2** | `tests/engine/expressions.test.ts` | Unit | Arithmetic precedence, relational comparison, strict/abstract equality, short-circuit logicals (`&&`, `\|\|`), unary/update operators. |
| **M2** | `tests/engine/control-flow.test.ts` | Unit | `if/else` branch selection, `while`/`for` iteration, `break`/`continue` jumps, instruction budget ceiling loop abort. |
| **M2** | `tests/engine/functions.test.ts` | Unit | Parameter binding, hoisting, closure retention across calls, recursion, and call stack overflow traps. |
| **M2** | `tests/engine/memory-heap.test.ts` | Unit | Simulated heap address assignment, reference equality, object mutation aliasing, array indexing, and null/undefined access traps. |
| **M2** | `tests/engine/console-and-api.test.ts` | Unit | `console.log()` capture, circular reference formatting, public execution API (`createInterpreter`, `executeProgram`). |
| **M3** | `tests/engine/recorder.test.ts` | Unit | Timeline event taxonomy, sequence ordering, lexical environment tracking, heap mutation records, snapshot immutability, circular reference serialization, and runtime error capture. |
| **M3** | `tests/engine/playback.test.ts` | Unit | Bidirectional navigation (`firstStep`, `lastStep`, `nextStep`, `previousStep`), arbitrary jump-to-step seeking, boundary clamping, exact historical state restoration without re-execution, subscriber notifications, and timed auto-play/pause. |
| **M3** | `tests/engine/worker.test.ts` | Integration | Asynchronous worker dispatch, syntax/runtime error serialization, cancellation via `cancel()`, timeout protection terminating worker on deadline, and interactive `createExecutionSessionAsync`. |
| **M3** | `tests/engine/comprehensive-program.test.ts` | Integration | Full execution lifecycle on realistic program combining variables, scopes, closures, loops, heap objects, arrays, and console output; verification of identical states during forward and backward stepping, pointer aliasing, and random-access seeking. |
| **M4** | `tests/ui/workspace-store.test.ts` | Integration | Zustand workspace state machine, Worker-based execution dispatch, bidirectional stepping, exact snapshot updates, active line mapping, heap aliasing, console history sync, and runtime error diagnostics. |
| **M4** | `tests/ui/ui-integration.test.ts` | Integration | Verification of all 8 built-in pedagogical example programs executing with 100% success, playback speed adjustments, and play/pause state transitions. |
| **M10** | `tests/components/editor.test.tsx` | Component | Monaco editor mounting, active line highlight decoration mapping, syntax error marker placement. |
| **M11** | `tests/components/panels.test.tsx` | Component | Call Stack frame rendering, Scope Chain badge updates, Heap pointer visualization, Console log sync. |
| **M12** | `tests/components/assistant.test.tsx` | Component | Prompt payload assembly from snapshot, explanation Markdown rendering, in-flight deduplication, error banner display. |
| **M13** | `e2e/playback-journey.spec.ts` | E2E (Playwright) | User enters code -> clicks Run -> steps through loop -> verifies visual panels synchronize with editor line highlighting. |
| **M13** | `e2e/ai-tutoring.spec.ts` | E2E (Playwright) | User clicks "Explain this step" -> verifies structured guidance card renders with relevant AST context without errors. |

---

## 4. Test Execution Commands & Guidelines

### A. Targeted Development Testing (Fast Feedback Loop)
Run only the test file you are actively working on:
```bash
# Example: Testing expression evaluation in M4
npx vitest run tests/engine/expressions.test.ts

# Example: Testing the Gemini serverless gateway in M1
npx vitest run tests/server/gemini-gateway.test.ts
```

### B. Subsystem Regression Testing (Cross-Module Verification)
Run only when modifying foundational interfaces:
```bash
# Run all execution engine tests (M2–M8)
npx vitest run tests/engine/

# Run all UI component tests (M10–M12)
npx vitest run tests/components/
```

### C. Full Integration & Milestone Verification Gate
Execute before marking any major milestone done and before production deployment:
```bash
# 1. Typecheck entire codebase (Zero TypeScript errors)
npm run typecheck

# 2. Run all unit & integration tests
npm run test

# 3. Run browser E2E test suite
npm run test:e2e
```

---

## 5. Milestone Verification Records

### Milestone Verification Record: M1 — Gemini AI Integration & Reliability
- **Date / Timestamp**: 2026-11-24T16:07:47+05:30
- **Environment**: Node.js `v26.13.1`, npm `11.20.0` (Local Windows Development)
- **Verification Commands**:
  - `npm run typecheck` (`tsc --noEmit`)
  - `npx vitest run`
  - `npm run verify:ai`
- **Exit Code**: 0 (Success)
- **Duration**: 1.57s
- **Output Summary**:
  - Tests Passed: **30 passed, 0 failed** across 5 test files.
  - Key Behaviors Verified:
    - Fallback configuration & unconfigured detection (`ai-config.test.ts` - 3 tests passed)
    - Error taxonomy mapping for 401, 403, 404, 429, 503, high-demand surges, AbortError and sanitization (`ai-errors.test.ts` - 9 tests passed)
    - Fast-fail non-retryable 401/404 without retries (`gemini-service.test.ts`)
    - Bounded exponential retry on 429 succeeding on attempt 2 (`gemini-service.test.ts`)
    - Halting retries when deadline budget is exhausted (`gemini-service.test.ts`)
    - Upstream 503 error preservation when retries halt due to deadline exhaustion (`gemini-service.test.ts`)
    - Upstream 503 error preservation when retry attempt times out instead of masking as generic timeout (`gemini-service.test.ts`)
    - Structured JSON output validation against Zod schema (`gemini-service.test.ts`)
    - Rejection of malformed / schema-mismatched JSON with `AI_INVALID_SCHEMA` (`gemini-service.test.ts`)
    - Method restriction and safe payload on `GET /api/ai/health` (`api-health.test.ts` - 3 tests passed)
    - Access restriction and payload validation on `POST /api/ai/verify` (`api-verify.test.ts` - 4 tests passed)
  - Live Provider Verification: Script `scripts/verify-ai.ts` successfully executed. Reported configuration status and safely halted awaiting user `GEMINI_API_KEY` in `.env.local`.
- **Artifacts / Evidence**: `tests/server/*.test.ts`, `api/ai/*.ts`, `server/services/*.ts`.

---

### Milestone Verification Record: M2 — Complete JavaScript Execution Engine
- **Date / Timestamp**: 2026-11-24T20:05:00+05:30
- **Environment**: Node.js `v26.13.1`, npm `11.20.0` (Local Windows Development)
- **Verification Commands**:
  - `npm run typecheck` (`tsc --noEmit`)
  - `npm run build` (`tsc --noEmit`)
  - `npx vitest run tests/engine/`
  - `npx vitest run` (Consolidated Suite)
- **Exit Code**: 0 (Success)
- **Duration**: 0.79s (Engine suite), 3.62s (Full consolidated suite)
- **Output Summary**:
  - Tests Passed: **56 passed, 0 failed** across 7 engine test files (**86 passed, 0 failed** across all 12 test files).
  - Key Behaviors Verified:
    - AST parsing with accurate line/column/range source locations (`parser.test.ts` - 11 tests)
    - Rejection of unsupported syntax (classes, async/await, generators, try/catch, switch, arrow functions, destructuring) with clear educational messages (`parser.test.ts`)
    - Source code length guard (`parser.test.ts`)
    - Lexical block scoping, TDZ enforcement, const immutability, and var hoisting (`variables-scope.test.ts` - 10 tests)
    - Arithmetic, relational comparison, strict and abstract equality, short-circuit logicals, and unary/update operations (`expressions.test.ts` - 9 tests)
    - If/else branching, while loops, for loops with lexical scope, and instruction budget abortion on infinite loops (`control-flow.test.ts` - 6 tests)
    - Function declaration hoisting, function expressions, parameter binding, return values, lexical closures, recursion, and call stack overflow protection (`functions.test.ts` - 8 tests)
    - Dual-space simulated heap, object/array literals, reference identity, mutation aliasing, and null/undefined property traps (`memory-heap.test.ts` - 7 tests)
    - Console output capture, safe circular pointer formatting, public execution API (`createInterpreter`, `executeProgram`), and structured error recovery (`console-and-api.test.ts` - 5 tests)
- **Artifacts / Evidence**: `src/engine/**/*.ts`, `tests/engine/*.test.ts`.
