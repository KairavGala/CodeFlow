# CodeFlow — Testing Strategy & Test Inventory

> **Milestone**: M0 — Project Foundation & Architecture  
> **Philosophy**: Risk-Based, Non-Repetitive Verification  
> **Cross-Reference**: See [MODULES.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/MODULES.md) for module acceptance criteria and [ARCHITECTURE.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/ARCHITECTURE.md) for technical decisions.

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
| **M1** | `tests/server/gemini-gateway.test.ts` | Integration | Server-side key security, bounded retry on 429/503 stopped when budget exhausted, no retry on 401/400, 9s deadline budget, Zod validation. |
| **M1** | `scripts/verify-ai.ts` | Live Smoke | Candidate model live text and structured JSON generation check with user API key. |
| **M2** | `tests/engine/parser.test.ts` | Unit | Babel AST parsing, exact character line/column mapping, rejection of unsupported language features (`async`, `class`). |
| **M3** | `tests/engine/environment.test.ts` | Unit | Lexical scope chains (Global, Function, Block), `let`/`const` TDZ errors, `var` hoisting initialization to `undefined`. |
| **M4** | `tests/engine/expressions.test.ts` | Unit | Arithmetic precedence, short-circuit evaluation (`&&`, `\|\|`), compound assignment mutation, ternary evaluation. |
| **M5** | `tests/engine/control-flow.test.ts` | Unit | `if/else` branch selection, `while`/`for` iteration, `break`/`continue` jumps, 10,000-step ceiling loop abort. |
| **M6** | `tests/engine/functions.test.ts` | Unit | Parameter binding, closure variable retention after outer return, recursive stack frame depth, 500-frame stack overflow trap. |
| **M7** | `tests/engine/memory.test.ts` | Unit | Simulated heap address assignment, reference equality vs value equality, object mutation aliasing (`a.x = 2` reflects in `b`), array push/pop. |
| **M8** | `tests/engine/recorder.test.ts` | Unit | Monotonic step indexing, deep snapshot immutability across steps, console.log chronological capture. |
| **M9** | `tests/engine/worker-bridge.test.ts` | Integration | Web Worker spawning, postMessage serialization, 3000ms wall-clock termination, cancellation on restart. |
| **M9** | `tests/store/playbackStore.test.ts` | Unit | Zustand state machine, step boundary clamping (`0 <= step <= max`), play/pause/reset transitions. |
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

## 5. Milestone Verification Recording Template

To maintain accountability and prevent phantom passes, every milestone report must document verification results using the following schema:

```markdown
### Milestone Verification Record: [Milestone ID, e.g., M1]
- **Date / Timestamp**: YYYY-MM-DDTHH:mm:ssZ
- **Commit SHA**: [Git commit hash]
- **Environment**: [Local Node v26 / Vercel Preview]
- **Verification Command**: `[Exact command executed]`
- **Exit Code**: 0 (Success)
- **Duration**: [e.g., 2.34s]
- **Output Summary**:
  - Tests Passed: [e.g., 14 passed, 0 failed]
  - Key Behaviors Verified:
    - [e.g., Gemini 9s overall deadline triggers AI_TIMEOUT error classification]
    - [e.g., Upstream 429 retried twice with backoff before aborting]
- **Artifact / Evidence**: [Link to test log or execution snapshot]
```
