# CodeFlow — System Architecture & Technical Decisions

> **Milestone**: M0 — Project Foundation & Architecture  
> **Status**: Approved Architectural Baseline  
> **Author**: Lead Software Architect & Technical Planning Engineer  

---

## 1. Architectural Philosophy

CodeFlow is an educational JavaScript execution visualizer designed to demystify language semantics through verifiable, step-by-step visual representations.

### Core Principle
> **CodeFlow must show what actually happens during JavaScript execution, not an invented or AI-generated approximation.**

To uphold this principle, the system enforces a strict unidirectional separation between code interpretation, visual rendering, and cognitive explanation.

```mermaid
flowchart LR
    subgraph Execution["1. Deterministic Execution Engine"]
        Worker["Web Worker Context"]
        AST["Babel AST Parser"]
        Interp["Custom AST Interpreter"]
        Mem["Heap & Environment Records"]
        Recorder["Execution Event Recorder"]
    end

    subgraph Visualization["2. Visualisation Engine"]
        Store["Zustand Playback Store"]
        Monaco["Monaco Editor Panel"]
        StackUI["Call Stack Panel"]
        ScopeUI["Scope Chain Panel"]
        HeapUI["Memory/Heap Panel"]
    end

    subgraph Assistant["3. AI Learning Assistant"]
        Serverless["Vercel /api/ai Serverless"]
        Gemini["Google Gemini API"]
        ZodValidator["Zod Contract Validation"]
        ExplainUI["Explanations & Tutoring"]
    end

    Worker --> AST --> Interp --> Mem --> Recorder
    Recorder -->|"Immutable Event Stream"| Store
    Store --> Monaco
    Store --> StackUI
    Store --> ScopeUI
    Store --> HeapUI
    Store -.->|"Current Snapshot & Telemetry"| Serverless
    Serverless --> Gemini --> ZodValidator --> ExplainUI
```

---

## 2. Separation of the Three Core Systems

The application is structured into three decoupled sub-systems with strict communication boundaries:

### System A: Deterministic Execution Engine (The "Truth Provider")
- **Responsibility**: Parses input source code into an Abstract Syntax Tree (AST), interprets the AST node-by-node according to ECMAScript specifications, manages lexical environment records, stack frames, and simulated heap allocations, and produces a serialized stream of immutable execution events.
- **Isolation**: Runs inside a dedicated Web Worker. It possesses no DOM access, no network access, and no awareness of UI components.
- **Determinism**: For a given JavaScript input string, the engine outputs the identical sequence of snapshots regardless of system clock, browser environment, or UI state.

### System B: Visualisation Engine (The "Renderer")
- **Responsibility**: Translates the recorded event stream into intuitive visual states. Provides playback controls (step forward, step backward, play, pause, jump to step, scrub timeline).
- **Invariant**: The Visualisation Engine **never** infers, calculates, or mutates runtime state. It renders strictly what exists in the active `ExecutionSnapshot` provided by the Deterministic Engine.

### System C: AI Learning Assistant (The "Pedagogical Explainer")
- **Responsibility**: Answers user questions, explains concepts (e.g., closures, hoisting, reference passing), and contextualizes errors or unexpected values.
- **Invariant**: The AI **never** generates, predicts, or fabricates execution traces. It receives the actual execution snapshot and source location from System A/B and acts solely as an analytical tutor explaining verified facts.

---

## 3. Technology Stack Evaluation & Decisions

| Technology | Proposed Role | Evaluation & Final Decision | Rationale & Deployment Considerations |
| :--- | :--- | :--- | :--- |
| **React 18/19** | UI Framework | **Accepted** | Declarative rendering model well-suited for componentized panels (Stack, Scope, Memory). Strict isolation of component trees prevents unwanted cascade renders during step playback. |
| **TypeScript (v5.x)** | Type System | **Accepted** (Strict Mode) | Zero implicit any (`noImplicitAny: true`, `strict: true`). Mission-critical for defining bulletproof contracts between AST visitor nodes, execution snapshots, and serialization boundaries. |
| **Vite (v6.x)** | Build Tool & Dev Server | **Accepted** | High-performance bundling (ESM), near-instant HMR, out-of-the-box support for Web Worker instantiation via `new Worker(new URL(...), { type: 'module' })`. |
| **Monaco Editor** | Code Editor Component | **Accepted** (with optimization) | VS Code core editor. Essential for multi-line step highlighting, line decorations, breakpoint glyphs, and syntax highlighting. Requires dynamic loading to prevent bloated initial chunk sizes. |
| **@babel/parser** | JavaScript AST Parser | **Accepted** | Industry-standard ESTree/Babel AST compliance, robust syntax error reporting with exact character offsets (`loc.start`, `loc.end`), and full coverage of modern ECMAScript grammar. |
| **Custom AST Interpreter** | Runtime Simulation | **Accepted** (Custom Tree-Walker) | Native `eval()` and `new Function()` are insecure and lack step-by-step introspection. Off-the-shelf JS-in-JS interpreters are monolithic and difficult to instrument. A custom tree-walker gives complete control over scope records, heap pointers, and event emission. |
| **Zustand** | State Management | **Accepted** | Justified over React Context and Redux. Playback stepping updates active state up to 60 times/sec; Zustand's selective subscriptions (`useStore(s => s.activeStep)`) prevent re-rendering unaffected panels. Minimal footprint (~1.2kB). |
| **Zod (v3.x)** | Runtime Schema Validation | **Accepted** | Required for validating Web Worker message payloads and parsing Gemini API structured JSON outputs. Guarantees that malformed AI responses fail fast at the boundary. |
| **Vitest** | Unit & Integration Test Runner | **Accepted** | Native Vite integration, fast in-memory execution, identical ESM resolution, and seamless mock capabilities for Web Workers and timer functions. |
| **Playwright** | Browser E2E Testing | **Accepted** | Validates end-to-end user journeys (code entry -> worker execution -> Monaco line stepping -> visual panel updates) across actual Chromium, Firefox, and WebKit rendering engines. |
| **Google GenAI SDK** | Gemini Integration | **Accepted** (Server-side only) | Official Google SDK (`@google/genai`). Restricted strictly to serverless functions in `/api/ai`. Under no circumstances is the SDK or API key exposed to the client bundle. |
| **Vercel Serverless Functions** | AI Backend Proxy | **Accepted** | Node.js runtime (`/api/*`) on Vercel Edge/Serverless infrastructure. Safely encapsulates secrets, handles rate-limit retries, enforces timeouts, and provides audit logging. |

---

## 4. Execution Engine Feasibility & Supported Subset

### Feasibility Assessment
Building a full ECMAScript 2026-compliant virtual machine is both infeasible and counter-productive for educational visualization. Modern JS contains complex web APIs, prototype mutations, microtask queues, and proxy traps that obscure core programming fundamentals for learners.

Therefore, CodeFlow implements an **explicit, educational subset** focused on core procedural and functional JavaScript fundamentals.

### Supported Language Subset (Phase 1 Baseline)
1. **Types & Literals**:
   - Primitives: `number`, `string`, `boolean`, `null`, `undefined`.
   - Complex: Object literals `{ ... }`, Array literals `[ ... ]`.
2. **Declarations & Scoping**:
   - `let`, `const` (block scoped, TDZ enforcement).
   - `var` (function/global scoped, hoisting simulation).
   - Lexical environment hierarchies (Global -> Function -> Block).
3. **Operators & Expressions**:
   - Arithmetic: `+`, `-`, `*`, `/`, `%`, `**`.
   - Assignment: `=`, `+=`, `-=`, etc.
   - Logical & Comparison: `&&`, `||`, `!`, `===`, `!==`, `==`, `!=`, `<`, `>`, `<=`, `>=`.
   - Conditional Ternary: `? :`.
4. **Control Flow**:
   - Conditionals: `if`, `else if`, `else`.
   - Loops: `while`, `for (let i = ...; ...; ...)`.
   - Jump statements: `break`, `continue`, `return`.
5. **Functions & Closures**:
   - Function declarations, function expressions.
   - Parameter binding, return values.
   - Lexical closures retaining outer environment references.
   - Call stack push/pop tracking with activation records.
6. **Built-ins**:
   - `console.log(...)` (intercepted and captured into execution event timeline).

### Unsupported & Deferred Features (Explicitly Out of Scope for Phase 1)
- `async / await`, `Promise`, and Event Loop microtask scheduling (deferred to future asynchronous milestone).
- Prototypes, ES6 Classes, and `this` binding (deferred to prevent early memory model complexity).
- Arrow functions (`=>`; use function declarations or function expressions).
- Destructuring assignments (`[a, b] = ...`, `{ a } = ...`).
- Generators (`function*`) and Iterators (`for...of`, `for...in`).
- Global host objects (`window`, `document`, `fetch`, `localStorage`).
- Module imports/exports (`import`, `export`).
- Complex built-ins: `RegExp`, `Date`, `Map`, `Set`, `WeakMap`, `Symbol`.

---

## 5. Security & Execution Safety Architecture

Because CodeFlow executes arbitrary user-supplied JavaScript, safety cannot rely on trust or simple sanitization.

```mermaid
flowchart TD
    UserCode["User Source Code"] --> Parser["@babel/parser (Static Validation)"]
    Parser -->|"Syntax Error"| UIError["Display Line & Column Syntax Error"]
    Parser -->|"Valid AST"| Worker["Isolated Web Worker"]
    
    subgraph WebWorkerSandbox["Web Worker Execution Sandbox"]
        GuardInit["Initialize Step Counter (0) & Wall Clock Timer (0ms)"]
        GuardInit --> LoopCheck{"Within Limits?<br/>(Steps < 10,000 & Time < 3000ms)"}
        LoopCheck -- No --> AbortLimit["Emit ExecutionLimitExceeded Event & Terminate"]
        LoopCheck -- Yes --> EvalNode["Interpret Next AST Node"]
        EvalNode --> RecordEvent["Append Snapshot to Event Stream"]
        RecordEvent --> NextStep["Increment Step Counter"]
        NextStep --> LoopCheck
    end

    Worker --> FinalOutput["Serialized Event Stream or Execution Error"]
    FinalOutput --> MainThread["Main UI Thread (Zustand Store)"]
```

### Safety Principles:
1. **Zero Native Evaluation**: `eval()`, `new Function()`, `setTimeout(string)`, and dynamic script injection are strictly banned. The engine traverses AST nodes as inert data structures.
2. **Worker Isolation**: Execution occurs inside an unprivileged Web Worker. The worker has no access to the DOM (`window`, `document`) and cannot manipulate page state or cookies.
3. **Execution Budgets**:
   - **Step Limit**: Maximum 10,000 AST operations. Prevents infinite loops (`while(true) {}`).
   - **Time Limit**: Maximum 3,000ms wall-clock execution inside worker.
   - **Call Stack Depth Limit**: Maximum 500 frames. Catches unbounded recursion before browser stack exhaustion.
   - **Heap Allocation Limit**: Maximum 2,000 simulated heap allocations. Prevents memory exhaustion attacks.
4. **Hard Cancellation**: The main thread maintains an active reference to the worker. When the user modifies code or clicks "Stop", the running worker is immediately killed via `worker.terminate()` and a fresh worker is instantiated.

---

## 6. Execution & Memory Event Model

The deterministic engine models JavaScript memory as a dual-space abstraction: **Environment Records** (Call Stack / Scopes) and **Simulated Heap** (Objects / Arrays).

```mermaid
classDiagram
    class ExecutionSnapshot {
        +number stepIndex
        +SourceLocation location
        +StackFrame[] callStack
        +EnvironmentRecord activeScope
        +Map~Address, HeapObject~ heap
        +ConsoleEntry[] consoleOutput
        +string eventType
    }

    class StackFrame {
        +string frameId
        +string functionName
        +SourceLocation callSite
        +string environmentId
    }

    class EnvironmentRecord {
        +string id
        +string type "global | function | block"
        +string parentId
        +Map~string, Value~ bindings
    }

    class HeapObject {
        +string address "e.g. 0x10A"
        +string kind "object | array"
        +Map~string, Value~ properties
        +Value[] elements
    }

    ExecutionSnapshot *-- StackFrame
    ExecutionSnapshot *-- EnvironmentRecord
    ExecutionSnapshot *-- HeapObject
```

### Reference vs Primitive Value Representation
- **Primitives** (`number`, `string`, `boolean`, `null`, `undefined`) are stored directly as immediate values within `EnvironmentRecord` bindings.
- **Reference Types** (`object`, `array`) are allocated on the `Heap` with a unique memory address (e.g., `@ref:0x101`). The `EnvironmentRecord` binding holds only the address pointer.
- This distinction allows the Visualisation Engine to draw animated pointer arrows linking variables to memory boxes, illustrating pointer aliasing and mutation:
  ```javascript
  let a = { x: 1 };
  let b = a; // b points to the same memory address as a
  b.x = 2;   // visualizer highlights that heap object @ref:0x101 changed
  ```

---

## 7. Vercel Deployment Architecture

CodeFlow is deployed to Vercel with a clean separation between static assets and serverless functions:

```mermaid
flowchart TD
    ClientBrowser["Client Browser"]
    
    subgraph VercelEdge["Vercel Global Edge CDN"]
        StaticAssets["Static Client Bundle (HTML, JS, CSS, Monaco Chunks)"]
    end

    subgraph VercelServerless["Vercel Serverless Functions (/api/*)"]
        APIHealth["/api/ai/health (Diagnostics)"]
        APIExplain["/api/ai/explain (Gemini Proxy)"]
    end

    subgraph ExternalServices["External Providers"]
        GoogleGemini["Google Gemini API (Generative Language)"]
    end

    ClientBrowser -->|"GET /"| StaticAssets
    ClientBrowser -->|"POST /api/ai/explain (Encrypted Payload)"| APIExplain
    ClientBrowser -->|"GET /api/ai/health"| APIHealth
    APIExplain -->|"GenAI SDK with process.env.GEMINI_API_KEY"| GoogleGemini
    APIHealth -->|"Test Ping with Timeout"| GoogleGemini
```

### Deployment Configuration Highlights:
- **Build Output**: Vite compiles the SPA to `/dist`, served globally via Vercel CDN.
- **Serverless Runtime**: Node.js runtime (`nodejs26.x`) for functions in `/api`.
- **Cold-Start Management**: Serverless AI handlers maintain lightweight dependencies (only `@google/genai` and `zod`). Heavy parsing or UI libraries are excluded from the `/api` bundle.
- **Deadline-Based Timeout Coordination**:
  - Vercel Serverless Function Max Duration (`maxDuration`): Configurable deployment infrastructure (e.g. 15s default on Hobby, 30s+ on Pro). Application logic does not rely on platform execution kills.
  - Overall Server Request Deadline: 9 seconds (`AI_REQUEST_DEADLINE_MS = 9000`). All attempts, backoff sleeps, and error response formatting must complete inside this budget. Retries stop immediately if the remaining budget is $< 2.5\,\text{s}$.
  - Frontend Client Timeout: 12 seconds (`12,000ms`). Exceeding the 9s server deadline by 3s guarantees the client allows the server to classify any upstream timeout or rate limit and return structured JSON before the browser aborts.

---

## 8. Technical Risks & Mitigation Matrix

| Risk ID | Technical Risk Description | Severity | Impact | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | Infinite loops or heavy user scripts freezing browser tab | High | Application becomes unresponsive; lost user session. | Run all AST interpretation inside Web Worker with 10k step limit, 3s timeout, and instant `worker.terminate()` on cancellation. |
| **R-02** | Gemini API key exposure in client bundles | Critical | Unauthorized usage, billing liability, security revocation. | Ban all `VITE_` secret variables. Enforce via CI lint check. Restrict all AI SDK operations to Vercel `/api` serverless backend. |
| **R-03** | Upstream Gemini API outages, rate limits (429), or 503 errors | High | AI Assistant fails or leaves UI stuck in infinite loading. | Enforce bounded exponential backoff (max 2 retries) only for 429/503. Strictly fail fast on 400/401/403. Return classified error codes with user-friendly retry buttons. |
| **R-04** | AI hallucinates incorrect execution values or steps | High | Educational misinformation undermines user trust in tool. | AI assistant prompt template receives verified JSON snapshot from the deterministic engine. Assistant is instructed never to calculate execution order, only explain provided telemetry. |
| **R-05** | Heavy Monaco bundle degrades initial page load | Medium | Poor initial page load performance (>5MB bundle). | Configure Vite manual chunks for Monaco editor; lazy-load Monaco workers on background idle callback. |
| **R-06** | Divergence between local development and Vercel production | Medium | Environment-specific bugs during deployment. | Use Vercel CLI (`vercel dev`) for local testing. Maintain strict parity between `.env.local` and Vercel Environment Variables. |
| **R-07** | Scope chain and closure edge cases (variable shadowing, TDZ) | High | Incorrect visualization of variable resolution. | Implement formal `EnvironmentRecord` class with explicit parent references following ECMAScript Section 9.1 lexical environment specifications. |

---

## 9. Next Milestone Hand-off

With M0 architecture and foundational standards established, development proceeds directly to:
- [AI_INTEGRATION.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/AI_INTEGRATION.md) for mandatory Gemini reliability rules.
- [MODULES.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/MODULES.md) for the roadmap from M1 to M13.
- [TESTING.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/TESTING.md) for the non-repetitive testing inventory.
