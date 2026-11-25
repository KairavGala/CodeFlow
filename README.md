# CodeFlow ⚡
> **Interactive JavaScript Execution Visualiser & Visual Learning Environment**

CodeFlow lets you see JavaScript execute. Write code, step through every operation, and explore how control flow, variables, functions and memory change in real time. By stepping through code deterministically, CodeFlow makes abstract programming concepts tangible—visualizing variable lifecycles, lexical scopes, call stack frames, and simulated heap memory allocations in real time.

---

## Core Principle

> **CodeFlow must show what actually happens during JavaScript execution, not an invented or AI-generated approximation.**

CodeFlow strictly decouples deterministic code interpretation from cognitive explanation. The visual state is driven entirely by an isolated, spec-compliant AST interpreter running in a Web Worker. A secondary, optional AI learning assistant (powered by Google Gemini) provides tutoring and explanations grounded in recorded execution telemetry—never by guessing or inventing execution states.

---

## Architectural Systems

```
+---------------------------------------------------------------------------------+
|                                    CODEFLOW                                     |
+-----------------------------------+--------------------+------------------------+
| 1. DETERMINISTIC ENGINE           | 2. VISUALIZATION   | 3. AI TUTOR (GEMINI)   |
| - Dedicated Web Worker Sandbox    | - Monaco Editor    | - Vercel Serverless    |
| - Babel AST Parser                | - Call Stack Panel | - Grounded in Telemetry|
| - Lexical Environment & Heap      | - Scope Hierarchy  | - 9s Deadline & Retries|
| - Step & Memory Quota Guards      | - Heap Visualizer  | - Zod Validated Schemas|
+-----------------------------------+--------------------+------------------------+
```

For detailed architectural diagrams and trade-offs, see [ARCHITECTURE.md](file:///C:/Projects/CodeFlow/ARCHITECTURE.md).

---

## Key Features

1. **Deterministic AST Execution Engine**:
   - Parses code with Babel AST into a sandboxed tree-walking interpreter.
   - Zero use of `eval()` or `new Function()`.
   - Strict resource limit guards (10,000 steps, 50 stack frames, 1,000 heap objects, 3,000ms execution timeout).

2. **Step-by-Step Playback & Timeline**:
   - Full timeline scrubber with forward, backward, jump-to-step, and auto-play controls.
   - Point-in-time state restoration with immutable snapshots.
   - Synchronized console output matching the active step.

3. **Multi-Panel Inspection**:
   - **Monaco Code Editor**: Real-time code editing with execution and error line highlighting.
   - **Lexical Scopes**: Displays active block, function, and global bindings (`let`, `const`, `var`).
   - **Call Stack**: Visualizes active function activation records and return frames.
   - **Heap Memory**: Visualizes allocated objects, arrays, and pointer references.
   - **Console & Timeline**: Shows stdout output and execution step progress.

4. **AI Learning Assistant & Execution-Aware Tutoring**:
   - Grounded in real deterministic runtime telemetry.
   - Context-aware 1-click Quick Actions (*Explain Step*, *Why this branch?*, *Variable change*, *Explain call*, *Explain Error*, *Summarise*).
   - Structured responses featuring direct explanations, execution progression steps, telemetry links, core JavaScript concept tags, and pedagogical takeaways.
   - Robust error resilience with classified error states and retry recovery.

---

## Supported JavaScript Subset & Limitations

| Category | Supported Syntax / Semantics | Unsupported (Safely Rejected) |
| :--- | :--- | :--- |
| **Variables & Bindings** | `let`, `const`, `var`, scoping rules, Temporal Dead Zone (TDZ), reassignment, destructuring in assignments | `with`, global scope pollution, undeclared assignments |
| **Data Types** | Numbers, Strings, Booleans, `null`, `undefined`, Objects, Arrays | Symbols, BigInt, TypedArrays |
| **Operators & Expressions** | Arithmetic (`+`, `-`, `*`, `/`, `%`), Comparisons (`===`, `!==`, `<`, `>`, `<=`, `>=`), Logical (`&&`, `\|\|`, `!`), Ternary (`? :`), Bitwise, Compound (`+=`, `-=`, etc.) | Comma operator in unexpected contexts |
| **Control Flow** | `if` / `else if` / `else`, `while`, `for`, `for..of`, `break`, `continue` | `switch` / `case`, `do..while`, `labels`, `goto` |
| **Functions & Closures** | Function declarations, Function expressions, Arrow functions, Return statements, Closures, Recursion (depth limit: 50) | `generator` functions (`function*`), `async` / `await` |
| **Object & Array Memory** | Object literals, Array literals, Property access (`.` and `[]`), Member mutation, Array index mutation, Reference aliasing | Object prototypes, Prototypes inheritance (`__proto__`), Classes, `new` keyword |
| **APIs & Built-ins** | `console.log()`, `Array.prototype.push/pop/length` | Browser DOM, `window`, `document`, `fetch`, `XMLHttpRequest`, Node.js `fs`/`net`/`child_process` |

---

## Built-In Example Programs

CodeFlow provides eight curated educational programs accessible from the **Examples** dropdown:

1. **Pointer Aliasing & Mutation**: Demonstrates heap object references, shared pointers, and mutation side effects.
2. **Closure Scope & Counter**: Demonstrates lexical environment retention, outer scope bindings, and encapsulated state.
3. **Array Mutation & Length**: Visualizes heap array allocation, index assignment, and element tracking.
4. **Recursive Fibonacci**: Demonstrates call stack frame growth, base case returns, and stack unwinding.
5. **Conditional Branching**: Visualizes condition evaluation, truthy/falsy decisions, and branch skipping.
6. **While Loop Accumulator**: Shows iterative state evolution and termination guards.
7. **Temporal Dead Zone (TDZ) Error**: Demonstrates runtime `ReferenceError` when accessing `let`/`const` before initialization.
8. **Complex Scope Shadowing**: Visualizes nested block scopes, variable shadowing, and identifier resolution.

---

## Technology Stack

- **UI Framework**: React 19 with TypeScript (Strict Mode)
- **Bundler & Dev Server**: Vite (v6.x)
- **Code Editor**: Monaco Editor (`@monaco-editor/react`)
- **Parser**: Babel Parser (`@babel/parser`, `@babel/types`)
- **Runtime Simulation**: Custom AST tree-walking interpreter (Zero `eval()`)
- **State Management**: Zustand
- **Schema Validation**: Zod
- **Testing**: Vitest (189 unit and integration tests across 28 suites)
- **AI Tutoring Gateway**: Official Google GenAI SDK (`@google/genai`) via Vercel Serverless Functions (`gemini-3.8-flash`)

---

## Project Roadmap (M0 – M10 Complete)

| Milestone | Title | Focus Area | Status |
| :---: | :--- | :--- | :---: |
| **M0** | **Project Foundation & Architecture** | Architectural blueprint, safety specifications, and reliability rules | **Completed** |
| **M1** | **Gemini AI Integration & Reliability** | Serverless AI gateway, healthcheck, bounded retries, Zod validation | **Completed** |
| **M2** | **JavaScript Execution Engine** | Custom deterministic AST interpreter, lexical environments, heap memory, safe resource limits | **Completed** |
| **M3** | **Execution Recorder, Snapshots & Web Worker** | Step-by-step snapshot timelines, monotonic indexing, state delta capture, playback controller, Web Worker bridge | **Completed** |
| **M4** | **Visual Workspace & Interactive Debugger** | Multi-panel desktop layout, Monaco Editor, Scopes, Call Stack, Heap, Console, and Timeline scrubber | **Completed** |
| **M5** | **AI Learning Assistant & Tutoring** | Grounded explanation engine, context adapter, 1-click quick actions, collapsible assistant panel | **Completed** |
| **M6** | **Final Integration, Verification & Deployment** | End-to-end integration, browser verification, Vercel deployment readiness, and documentation | **Completed** |
| **M7** | **Visual Learning Engine & Execution Studio** | Animated control-flow maps, loops, call trees, memory references, and auto-lens views | **Completed** |
| **M8** | **Product Polish & UX Engineering** | Design tokens, onboarding walkthrough, keyboard shortcuts modal, and responsive layouts | **Completed** |
| **M9** | **Product Direction Correction & Studio Focus** | Dedicated focus on Execution Studio, streamlined navigation, and secondary AI Tutor integration | **Completed** |
| **M10** | **Final Product Audit & Release Readiness** | Production build verification, worker bundle audit, security inspection, and comprehensive release report | **Completed** |

---

## Development Setup & Workflow

### Prerequisites
- Node.js `v26.x` (or `v20.x`+)
- npm package manager (v10+)
- Git

### Local Installation

```bash
# 1. Clone repository
git clone https://github.com/KairavGala/CodeFlow.git
cd CodeFlow

# 2. Install dependencies
npm install

# 3. Configure local environment variables
# Copy .env.example to .env.local and populate GEMINI_API_KEY
cp .env.example .env.local
```

### Development Commands

```bash
# Start frontend Vite development server (http://localhost:5173)
npm run dev

# Start local serverless API server (http://localhost:3000)
npm run dev:api

# Run full automated test suite (146 tests across engine, server, and UI)
npm test

# Run TypeScript typecheck in strict mode
npm run typecheck

# Run production build
npm run build

# Run engine performance & scalability benchmark
npm run benchmark

# Run live Gemini provider verification
npm run verify:ai
```

---

## Production Deployment (Vercel)

CodeFlow is pre-configured for automated deployment on Vercel:

1. Import your GitHub repository in the [Vercel Dashboard](https://vercel.com/dashboard).
2. Set the build command to `npm run build` and output directory to `dist`.
3. Add `GEMINI_API_KEY` in **Settings $\to$ Environment Variables**.
4. Deploy!

For step-by-step instructions and troubleshooting, see [DEPLOYMENT.md](file:///C:/Projects/CodeFlow/DEPLOYMENT.md).

---

## Documentation Index

- 🏛️ [CODEFLOW_M0_FOUNDATION.md](file:///C:/Projects/CodeFlow/CODEFLOW_M0_FOUNDATION.md): Primary architectural entry point.
- 📘 [ARCHITECTURE.md](file:///C:/Projects/CodeFlow/ARCHITECTURE.md): System architecture and 3-tier separation.
- 🚀 [DEPLOYMENT.md](file:///C:/Projects/CodeFlow/DEPLOYMENT.md): Detailed Vercel production hosting guide.
- 🗺️ [MODULES.md](file:///C:/Projects/CodeFlow/MODULES.md): Roadmap and acceptance criteria.
- 🧪 [TESTING.md](file:///C:/Projects/CodeFlow/TESTING.md): Testing philosophy and inventory.
- 🤖 [AI_INTEGRATION.md](file:///C:/Projects/CodeFlow/AI_INTEGRATION.md): 19 mandatory rules for Gemini AI reliability.
