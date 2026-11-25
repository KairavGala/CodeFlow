# CodeFlow — Module Architecture & Delivery Plan (M0 – M13)

> **Document Purpose**: Exhaustive definition of system modules, responsibilities, inter-module interfaces, acceptance criteria, and dependency mapping.  
> **Cross-Reference**: See [ARCHITECTURE.md](file:///C:/Projects/CodeFlow/ARCHITECTURE.md) for system design and [TESTING.md](file:///C:/Projects/CodeFlow/TESTING.md) for the testing strategy.

---

## 1. M0–M13 Module Dependency Map

The module roadmap is sequenced to ensure foundational execution logic is completely verified before UI and AI layers are connected.

```mermaid
flowchart TD
    M0["M0: Foundation & Architecture"]
    
    subgraph ExecutionSubsystem["Deterministic Execution Engine"]
        M2["M2: Parser & AST Validation"]
        M3["M3: Runtime & Environment Records"]
        M4["M4: Expressions & Operators"]
        M5["M5: Control Flow Engine"]
        M6["M6: Functions & Call Stack"]
        M7["M7: Objects, Arrays & Heap Memory"]
        M8["M8: Execution Event Recorder"]
        M9["M9: Web Worker & Execution Sandbox"]
    end

    subgraph VisualSubsystem["Visualisation & Workspace"]
        M10["M10: Visual Workspace & Monaco Editor"]
        M11["M11: Visualisation Panels (Stack, Scope, Heap)"]
    end

    subgraph AISubsystem["AI Reliability & Assistant"]
        M1["M1: Gemini Reliability & Serverless Gateway"]
        M12["M12: AI Learning Assistant Integration"]
    end

    subgraph DeploymentSubsystem["Ship & Quality Assurance"]
        M13["M13: End-to-End QA & Production Deployment"]
    end

    M0 --> M1
    M0 --> M2
    M2 --> M3
    M3 --> M4
    M4 --> M5
    M5 --> M6
    M6 --> M7
    M7 --> M8
    M8 --> M9
    M9 --> M10
    M10 --> M11
    M1 --> M12
    M8 --> M12
    M11 --> M12
    M11 --> M13
    M12 --> M13
```

---

## 2. Module Specifications

---

### M0 — Project Foundation & Architecture
- **Purpose**: Establish technical vision, architectural separation, technology decisions, security principles, and documentation baselines before application implementation.
- **Responsibilities**:
  - Evaluate and lock down technology stack and dependencies.
  - Define three-tier architectural isolation (Deterministic Engine, Visualizer, AI Assistant).
  - Specify language subset boundaries and security bounds.
  - Establish AI reliability standards and testing philosophies.
  - Create project documentation skeleton.
- **Dependencies**: None (Initiating module).
- **Expected Deliverables**:
  - Architecture blueprint (`ARCHITECTURE.md`).
  - Module roadmap and interface contract (`MODULES.md`).
  - Non-repetitive test philosophy and inventory (`TESTING.md`).
  - Gemini reliability standards (`AI_INTEGRATION.md`).
  - Git and environment templates (`.gitignore`, `.env.example`).
  - Project summary and quickstart guide (`README.md`).
- **Interfaces with Other Modules**:
  - Sets governing constraints for all subsequent modules (M1–M13).
- **Acceptance Criteria**:
  - All architecture decisions explicitly justified with trade-offs.
  - No application code or unverified dependencies prematurely created.
  - All documents cross-linked with consistent terminology.
- **Essential Tests**:
  - Architecture consistency review against functional requirements.

---

### M1 — Gemini AI Integration & Reliability
- **Purpose**: Build the secure, robust, and verifiable serverless gateway for Google Gemini API interactions in strict accordance with M0 reliability rules.
- **Responsibilities**:
  - Implement Vercel serverless function `/api/ai/explain`.
  - Implement serverless diagnostic healthcheck `/api/ai/health`.
  - Enforce server-side secret isolation (no `VITE_` variables).
  - Implement deadline-based budget loop (overall 9s deadline via `AI_REQUEST_DEADLINE_MS`; max 2 retries on 429/503 stopped when remaining budget < 2.5s; zero retries on 400/401/403/invalid model).
  - Implement per-attempt upstream request timeout using dynamic `AbortController`.
  - Validate structured JSON outputs with Zod schemas.
  - Return classified error payloads to client callers.
- **Dependencies**: M0.
- **Expected Deliverables**:
  - `api/ai/health.ts` (Safe configuration diagnostic handler).
  - `api/ai/verify.ts` (Protected model verification handler).
  - `server/services/gemini.ts` (GenAI SDK wrapper with deadline loop and budget-governed retries).
  - `server/services/ai-errors.ts` (Classified error taxonomy and mapping).
  - `server/schemas/ai.ts` (Zod schemas for educational explanations and Gemini structured types).
  - `server/config/ai.ts` (Centralized model ID and environment configuration).
  - `scripts/verify-ai.ts` (CLI live provider verification script).
  - `scripts/dev-server.ts` (Local development serverless function runner).
  - `vercel.json` (Vercel Serverless Function configuration).
- **Interfaces with Other Modules**:
  - Consumed by M12 (AI Learning Assistant).
- **Acceptance Criteria**:
  - Candidate model verified via live text and structured JSON generation test using user's actual API key (no unverified model assumptions or automatic switching).
  - Client bundle contains zero occurrences of `GEMINI_API_KEY`.
  - Schema mismatch returns `AI_INVALID_SCHEMA` error with logged payload.
  - Upstream 429 retries with exponential backoff; 401 fails immediately without retrying.
- **Essential Tests**:
  - `tests/server/ai-config.test.ts`: Environment resolution, fallback defaults, secret isolation.
  - `tests/server/ai-errors.test.ts`: Error classification for 401, 403, 404, 429, 503, timeout, and response sanitization.
  - `tests/server/gemini-service.test.ts`: Mocked text/structured generation, fast-fail on 401/404, retry on 429, budget exhaustion.
  - `tests/server/api-health.test.ts`: Safe diagnostic response, method restriction.
  - `tests/server/api-verify.test.ts`: Diagnostic verification gating, payload validation.
  - `scripts/verify-ai.ts`: Live smoke test executing actual text and structured generation against Gemini API.

---

### M2 — JavaScript Execution Engine (Completed)
- **Purpose**: Parse, validate, and deterministically interpret a carefully defined educational JavaScript subset using an isolated AST tree-walker without `eval()` or `new Function()`.
- **Subsystems Implemented**:
  1. **Parser & AST Validator**:
     - `src/engine/parser/parse.ts`: `@babel/parser` integration with exact source location mappings (`start`, `end`, `line`, `column`).
     - `src/engine/parser/validator.ts`: Static AST validation rejecting unsupported constructs with educational hints.
  2. **Runtime Value System**:
     - `src/engine/types/values.ts`: Explicit typed representations of numbers, strings, booleans, null, undefined, heap references, functional closures, and control signals.
  3. **Lexical Environment System**:
     - `src/engine/environment/Environment.ts`: Block, function, and global lexical scope chains, Temporal Dead Zone (TDZ) enforcement, const immutability, and var hoisting.
  4. **Simulated Heap Memory System**:
     - `src/engine/memory/Heap.ts`: Dual-space memory store managing objects and arrays, reference equality, and mutation aliasing across pointers.
  5. **Call Stack & Recursion Guard**:
     - `src/engine/runtime/CallStack.ts`: Frame management and hard recursion depth trapping (`maxCallStackDepth`).
  6. **Console Capture Subsystem**:
     - `src/engine/runtime/ConsoleCapture.ts`: Intercepts `console.log()` calls, formats primitives/collections/circular pointers, and records structured entries.
  7. **AST Evaluator & Operations**:
     - `src/engine/runtime/Evaluator.ts`: AST tree-walking interpreter traversing expressions, declarations, loops, conditionals, and functional closures.
     - `src/engine/runtime/operations.ts`: Arithmetic, relational comparison, strict/abstract equality, unary, update, and short-circuit logical operators.
  8. **Public Execution API**:
     - `src/engine/interpreter/Interpreter.ts` & `src/engine/index.ts`: Stable public interface (`createInterpreter`, `parseProgram`, `executeProgram`).
- **Supported JavaScript Syntax**:
  - **Values & Variables**: Numbers, strings, booleans, null, undefined, `let`, `const`, `var`, block/function/global scope, TDZ, const reassignment protection, var hoisting.
  - **Expressions**: Arithmetic (`+`, `-`, `*`, `/`, `%`, `**`), compound assignment (`+=`, `-=`, etc.), comparison (`<`, `<=`, `>`, `>=`), equality (`===`, `!==`, `==`, `!=`), logical (`&&`, `||`, `!`) with short-circuiting, unary (`+`, `-`, `typeof`), update (`++`, `--` prefix and postfix), conditional ternary (`? :`), operator precedence.
  - **Control Flow**: `if`, `else if`, `else`, `while`, `for (init; test; update)`, `break`, `continue`, nested blocks.
  - **Functions**: Function declarations, function expressions, parameter binding, `return`, lexical closures, recursion, call stack management.
  - **Collections & Heap**: Array literals, object literals, property access (`obj.prop`, `obj[expr]`), property assignment, array indexing, shared references & aliasing.
  - **Console**: Structured `console.log(...)` capture.
- **Unsupported Syntax (Explicitly Rejected at Parse Time)**:
  - Classes (`class`, `extends`, `super`, `new`, `this`).
  - Asynchronous execution (`async`, `await`, promises).
  - Generators (`function*`, `yield`).
  - Error handling (`try`, `catch`, `finally`, `throw`).
  - Switch statements (`switch`, `case`; use `if/else`).
  - Loops: `do/while`, `for..in`, `for..of`.
  - Arrow functions (`=>`; use function declarations/expressions).
  - Destructuring (`[a, b] = ...`, `{ a } = ...`).
  - Modules (`import`, `export`).
- **Resource Limits**:
  - `maxSourceLength`: 50,000 characters.
  - `maxInstructions`: 10,000 AST evaluation steps.
  - `maxCallStackDepth`: 50 frames.
  - `maxHeapObjects`: 1,000 objects/arrays.
  - `maxArrayLength`: 1,000 items.
  - `maxObjectProperties`: 500 keys.
  - `maxConsoleLogs`: 500 entries (up to 50,000 total characters).
- **Public Execution API**:
  - `createInterpreter(options?: InterpreterOptions): Interpreter`
  - `parseProgram(source: string, limits?: Partial<ResourceLimits>): ParseResult`
  - `executeProgram(source: string, options?: InterpreterOptions): ExecutionResult`
- **Essential Tests**:
  - `tests/engine/parser.test.ts` (11 tests)
  - `tests/engine/variables-scope.test.ts` (10 tests)
  - `tests/engine/expressions.test.ts` (9 tests)
  - `tests/engine/control-flow.test.ts` (6 tests)
  - `tests/engine/functions.test.ts` (8 tests)
  - `tests/engine/memory-heap.test.ts` (7 tests)
  - `tests/engine/console-and-api.test.ts` (5 tests)

---

### M3 — Runtime & Environment System
- **Purpose**: Implement the core execution environment model, tracking lexical scopes, variable bindings, and variable lifecycle states (hoisting, TDZ).
- **Responsibilities**:
  - Model `EnvironmentRecord` hierarchy (Global, Function, Block).
  - Handle variable declarations: `let`, `const`, `var`.
  - Enforce Temporal Dead Zone (TDZ) for `let` and `const`.
  - Implement scope resolution and identifier lookups up the lexical chain.
- **Dependencies**: M2.
- **Expected Deliverables**:
  - `src/engine/runtime/EnvironmentRecord.ts`.
  - `src/engine/runtime/ScopeChain.ts`.
  - `src/engine/types/runtime.ts` (Binding state: uninitialized, initialized, reassigned).
- **Interfaces with Other Modules**:
  - Consumed by M4 (Expressions & Assignments) and M6 (Functions & Call Stack).
  - Serialized into `ExecutionSnapshot` for M8 (Recorder).
- **Acceptance Criteria**:
  - Accessing `let`/`const` before declaration throws `ReferenceError` (TDZ).
  - `var` declarations hoist to function/global scope initialized as `undefined`.
  - Block scopes discard bindings upon exit while preserving outer scope bindings.
- **Essential Tests**:
  - `tests/engine/environment.test.ts`: Scoping hierarchies, shadowing, TDZ enforcement, and lookup traversal.

---

### M4 — Expressions & Assignments
- **Purpose**: Deterministically evaluate mathematical, logical, comparison, and assignment expressions while tracking step-by-step intermediate evaluations.
- **Responsibilities**:
  - Implement AST visitor for `BinaryExpression`, `UnaryExpression`, `LogicalExpression`, and `AssignmentExpression`.
  - Handle short-circuit evaluation for `&&` and `||`.
  - Support compound assignments (`+=`, `-=`, `*=`, etc.).
  - Evaluate conditional ternary expressions (`? :`).
- **Dependencies**: M3.
- **Expected Deliverables**:
  - `src/engine/interpreter/evaluators/expressions.ts`.
  - `src/engine/interpreter/evaluators/assignments.ts`.
- **Interfaces with Other Modules**:
  - Reads and updates bindings in M3 (`EnvironmentRecord`).
  - Supplies evaluation steps to M8 (`ExecutionEventRecorder`).
- **Acceptance Criteria**:
  - Standard arithmetic conforms to ECMAScript standard evaluation order.
  - Short-circuit operations prevent evaluation of the right operand when left operand is decisive.
  - Assignment expressions update target binding and return the assigned value.
- **Essential Tests**:
  - `tests/engine/expressions.test.ts`: Operator precedence, truthy/falsy evaluation, short-circuiting, and assignment semantics.

---

### M5 — Control Flow Engine
- **Purpose**: Direct instruction flow across conditional branches and iterative loops while enforcing strict step budgets.
- **Responsibilities**:
  - Evaluate `IfStatement`, `WhileStatement`, and `ForStatement`.
  - Support loop jump statements: `break` and `continue`.
  - Manage block-scoped loop iterator bindings (e.g., `for (let i = 0; ...)` creates a new lexical environment per iteration).
  - Track step counters to prevent infinite loop execution.
- **Dependencies**: M4.
- **Expected Deliverables**:
  - `src/engine/interpreter/evaluators/controlFlow.ts`.
  - `src/engine/interpreter/evaluators/loops.ts`.
- **Interfaces with Other Modules**:
  - Manages environment creation/destruction via M3.
  - Emits branch decisions and loop iteration events to M8.
- **Acceptance Criteria**:
  - Branching faithfully executes only the matching path (`if` vs `else`).
  - `for` loop updates loop variables and re-evaluates conditions accurately.
  - Exceeding the step limit (10,000 steps) triggers an `ExecutionLimitExceeded` error and terminates cleanly.
- **Essential Tests**:
  - `tests/engine/control-flow.test.ts`: Branch selection, nested while/for loops, break/continue behavior, and step-limit abortion.

---

### M6 — Functions & Call Stack
- **Purpose**: Manage function activations, parameter binding, lexical closures, and the push/pop lifecycle of call stack frames.
- **Responsibilities**:
  - Evaluate `FunctionDeclaration`, `FunctionExpression`, and `ArrowFunctionExpression`.
  - Capture enclosing lexical environment when creating function closures.
  - Implement `CallExpression` handling: push `StackFrame`, bind arguments to parameters, execute body, pop `StackFrame`, and return value.
  - Track stack depth to prevent unbounded recursion.
- **Dependencies**: M5.
- **Expected Deliverables**:
  - `src/engine/runtime/StackFrame.ts`.
  - `src/engine/runtime/CallStack.ts`.
  - `src/engine/interpreter/evaluators/functions.ts`.
- **Interfaces with Other Modules**:
  - Coordinates with M3 to create new `FunctionEnvironmentRecord` on each invocation.
  - Supplies stack frame states to M8 for visualization.
- **Acceptance Criteria**:
  - Closures retain access to outer variables even after the outer function has returned.
  - Return statements immediately halt function body execution and unwind the top stack frame.
  - Exceeding max stack depth (500 frames) throws `RangeError: Maximum call stack size exceeded`.
- **Essential Tests**:
  - `tests/engine/functions.test.ts`: Recursion, closure retention, argument-parameter matching, and stack overflow traps.

---

### M7 — Objects, Arrays & Memory
- **Purpose**: Model heap memory allocation, object/array property mutations, and reference pointer semantics.
- **Responsibilities**:
  - Implement a simulated heap (`MemoryStore`) issuing unique addresses (e.g., `@ref:0x101`).
  - Allocate Object literals `{ ... }` and Array literals `[ ... ]` on the heap.
  - Distinguish between primitive values (stored in environment bindings) and reference values (stored as heap addresses).
  - Support `MemberExpression` evaluation and assignment (e.g., `user.name = "Alice"` or `arr[0] = 42`).
  - Support basic Array methods: `push()`, `pop()`.
- **Dependencies**: M6.
- **Expected Deliverables**:
  - `src/engine/runtime/MemoryStore.ts` (Simulated Heap).
  - `src/engine/runtime/HeapObject.ts` (Object/Array representations).
  - `src/engine/interpreter/evaluators/objects.ts`.
- **Interfaces with Other Modules**:
  - Provides heap snapshot data to M8 for rendering the Memory/Heap Panel in M11.
- **Acceptance Criteria**:
  - Mutating an object property through variable `b` modifies the same heap entity referenced by variable `a` (`a === b`).
  - Objects and arrays retain independent identity (`{} !== {}`).
  - Out-of-bounds array access returns `undefined` without memory corruption.
- **Essential Tests**:
  - `tests/engine/memory.test.ts`: Reference equality, heap mutation aliasing, nested object traversal, and array manipulation.

---

### M8 — Execution Event Recorder
- **Purpose**: Collect, serialize, and emit an immutable chronological stream of execution snapshots and console events during code interpretation.
- **Responsibilities**:
  - Intercept interpreter steps and serialize:
    - Active AST source location (`line`, `column`, `start`, `end`).
    - Current call stack frames.
    - Deep clone of active environment record bindings.
    - Deep clone of the simulated heap.
    - Intercepted `console.log` messages.
  - Generate an indexable, immutable timeline array `ExecutionSnapshot[]`.
  - Capture unhandled runtime errors as terminal execution events.
- **Dependencies**: M7.
- **Expected Deliverables**:
  - `src/engine/recorder/ExecutionEventRecorder.ts`.
  - `src/engine/types/events.ts` (Strongly typed snapshot and event definitions).
  - `src/engine/recorder/serializer.ts` (Fast snapshot cloning).
- **Interfaces with Other Modules**:
  - Packaged by M9 for transmission from Web Worker to the main UI thread.
  - Consumed by M11 (Visualisation Panels) and M12 (AI Learning Assistant).
- **Acceptance Criteria**:
  - Each snapshot is fully detached from subsequent interpreter mutations (immutable).
  - Captured event stream accurately reproduces exact execution sequence upon inspection.
  - Step indices are sequential and monotonically increasing (`0, 1, 2, ... N`).
- **Essential Tests**:
  - `tests/engine/recorder.test.ts`: Timeline generation, snapshot immutability verification, and console output capture.

---

### M9 — Execution Playback, Worker & Resource Safety
- **Purpose**: Isolate the execution engine inside a dedicated Web Worker and manage playback navigation on the main thread via Zustand.
- **Responsibilities**:
  - Instantiate and manage Web Worker lifecycle (`new Worker(...)`, `terminate()`).
  - Serialize code input to worker and deserialize `ExecutionSnapshot[]` across postMessage boundary.
  - Implement hard wall-clock timeout (3000ms) with immediate worker termination.
  - Implement Zustand playback store: `stepForward()`, `stepBackward()`, `play()`, `pause()`, `jumpToStep(n)`.
- **Dependencies**: M8.
- **Expected Deliverables**:
  - `src/engine/worker/execution.worker.ts` (Worker script).
  - `src/engine/worker/WorkerBridge.ts` (Main thread RPC bridge with cancellation).
  - `src/store/playbackStore.ts` (Zustand playback state machine).
- **Interfaces with Other Modules**:
  - Drives M10 (Editor line highlighting) and M11 (Visualisation panels) via Zustand subscriptions.
- **Acceptance Criteria**:
  - Infinite loop code terminates within 3 seconds, cleanly reporting `ExecutionTimeout` without locking the browser tab.
  - Rapidly clicking "Run" cancels previous running worker and starts fresh.
  - Step navigation moves forward and backward instantaneously (<16ms) across the pre-recorded snapshot timeline.
- **Essential Tests**:
  - `tests/engine/worker-bridge.test.ts`: Worker lifecycle, timeout handling, error deserialization.
  - `tests/store/playbackStore.test.ts`: State transitions, boundary clamping (cannot step < 0 or > maxStep).

---

### M10 — Visual Workspace & Code Editor
- **Purpose**: Host the application layout and provide an interactive Monaco code editor with live execution step highlighting.
- **Responsibilities**:
  - Build responsive workspace shell (Editor panel, Visualisation panel, AI drawer, Header controls).
  - Embed Monaco Editor with JavaScript syntax configuration.
  - Implement editor line and range decorations for active execution steps.
  - Display syntax error markers and runtime error glyphs on exact lines.
  - Expose Run, Pause, Step Forward, and Step Back action buttons.
- **Dependencies**: M9.
- **Expected Deliverables**:
  - `src/components/workspace/WorkspaceLayout.tsx`.
  - `src/components/editor/CodeEditor.tsx`.
  - `src/components/editor/decorations.ts` (Monaco decoration mapper).
  - `src/components/controls/PlaybackControls.tsx`.
- **Interfaces with Other Modules**:
  - Reads source code and updates playback state in M9 (`playbackStore`).
  - Communicates active source range to M11 and M12.
- **Acceptance Criteria**:
  - Monaco editor decorates the active line matching the current `ExecutionSnapshot.location`.
  - Keystrokes update editor value without lag or unwanted re-execution.
  - Layout is clean, responsive, and maintains panel dimensions across desktop viewports.
- **Essential Tests**:
  - `tests/components/editor.test.tsx`: Monaco mounting, decoration application, user code change propagation.

---

### M11 — Visualisation Panels
- **Purpose**: Render the active execution state—Call Stack, Scope Chain, Heap Memory, and Console—using intuitive visual components.
- **Responsibilities**:
  - **Call Stack Panel**: Render active stack frames, highlighting the current frame and return address.
  - **Scope Chain Panel**: Render nested lexical environments (Block, Function, Global) with active variable badges and values.
  - **Memory / Heap Panel**: Display allocated objects and arrays with memory address badges (`@0x101`) and visual pointer links from variables.
  - **Console Panel**: Display intercepted `console.log` lines, synchronized with step progression.
- **Dependencies**: M10.
- **Expected Deliverables**:
  - `src/components/visualizer/CallStackPanel.tsx`.
  - `src/components/visualizer/ScopeChainPanel.tsx`.
  - `src/components/visualizer/MemoryHeapPanel.tsx`.
  - `src/components/visualizer/ConsolePanel.tsx`.
- **Interfaces with Other Modules**:
  - Subscribes to M9 (`playbackStore`) to receive current `ExecutionSnapshot`.
- **Acceptance Criteria**:
  - Variable reassignment animates/highlights the updated binding.
  - Creating a new function call visibly pushes a new card onto the Call Stack panel.
  - Heap objects render properties clearly and indicate which variables reference them.
  - Navigating backward accurately reverts all visual panels to the prior step state.
- **Essential Tests**:
  - `tests/components/panels.test.tsx`: Panel updates for primitive changes, object reference rendering, and call stack push/pop display.

---

### M12 — AI Learning Assistant
- **Purpose**: Provide contextual explanations, conceptual guidance, and error diagnostics powered by Google Gemini, grounded strictly in deterministic execution telemetry.
- **Responsibilities**:
  - Implement AI Assistant side-drawer with chat and prompt suggestion cards ("Explain this step", "Why did this variable change?", "Explain this error").
  - Construct structured telemetry payload: source code, current AST node, active snapshot (call stack, scope bindings, heap objects), and user prompt.
  - Dispatch request to Vercel serverless gateway (`/api/ai/explain`).
  - Render streamed or formatted Markdown explanations with code highlights.
  - Surface classified error notices with retry actions if AI request fails.
- **Dependencies**: M1, M8, M11.
- **Expected Deliverables**:
  - `src/components/assistant/AIAssistantDrawer.tsx`.
  - `src/components/assistant/ExplanationCard.tsx`.
  - `src/services/aiClient.ts` (Client-side proxy to `/api/ai/explain`).
- **Interfaces with Other Modules**:
  - Reads active snapshot from M9 (`playbackStore`).
  - Calls serverless gateway from M1.
- **Acceptance Criteria**:
  - AI requests always bundle the deterministic execution snapshot as context.
  - AI answers explain the actual recorded state without fabricating alternate outputs.
  - Upstream errors (e.g. rate limit, network drop) display actionable error alerts, never blank screens.
  - Double-clicking "Explain" does not trigger duplicate concurrent network requests.
- **Essential Tests**:
  - `tests/components/assistant.test.tsx`: Payload construction, response rendering, duplicate request suppression, and error banner display.

---

### M13 — Integration, Quality Assurance & Production Deployment
- **Purpose**: Validate end-to-end user journeys, conduct comprehensive browser-level tests, optimize production bundle performance, and execute Vercel deployment.
- **Responsibilities**:
  - Configure production Vite bundling and manual chunk splitting (Monaco, Vendor, Engine).
  - Implement Playwright E2E test suites for primary educational journeys:
    - Variable hoisting and TDZ visualization.
    - Recursive Fibonacci call stack push/pop.
    - Object reference mutation and pointer aliasing.
    - Infinite loop step-limit abortion.
    - AI step explanation flow.
  - Deploy to Vercel Preview and Production environments with verification checks.
- **Dependencies**: M10, M11, M12.
- **Expected Deliverables**:
  - `playwright.config.ts` and E2E test suites (`e2e/*.spec.ts`).
  - Production build configuration (`vite.config.ts`).
  - Vercel configuration (`vercel.json`).
  - Production deployment verification report.
- **Interfaces with Other Modules**:
  - Exercises all modules under realistic production conditions.
- **Acceptance Criteria**:
  - All unit, integration, and Playwright E2E tests pass 100%.
  - Production bundle loads within 2.5s on simulated 4G network.
  - Vercel production deployment is live with verified HTTPS, healthy `/api/ai/health`, and zero exposed client secrets.
- **Essential Tests**:
  - `e2e/playback-journey.spec.ts`: End-to-end code entry, worker execution, playback stepping, and panel state verification.
  - `e2e/ai-tutoring.spec.ts`: End-to-end explanation request and rendered guidance verification.
