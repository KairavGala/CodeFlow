# CodeFlow ⚡

> **Interactive JavaScript Execution Visualiser & Pedagogical Learning Platform**

CodeFlow is an educational developer tool designed to demystify JavaScript runtime behavior. By stepping through code deterministically, CodeFlow makes abstract programming concepts tangible—visualizing variable lifecycles, lexical scopes, call stack frames, and simulated heap memory allocations in real time.

---

## Core Principle

> **CodeFlow must show what actually happens during JavaScript execution, not an invented or AI-generated approximation.**

CodeFlow strictly decouples deterministic code interpretation from cognitive explanation. The visual state is driven entirely by an isolated, spec-compliant AST interpreter running in a Web Worker. An AI learning assistant (powered by Google Gemini) provides tutoring and explanations based on the recorded execution telemetry—never by guessing or inventing execution states.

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

For detailed architectural diagrams and trade-offs, see [ARCHITECTURE.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/ARCHITECTURE.md).

---

## Documentation Index

The technical foundation for CodeFlow is organized across focused documents:

- 🏛️ [CODEFLOW_M0_FOUNDATION.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/CODEFLOW_M0_FOUNDATION.md): Executive summary and primary architectural entry-point document for Milestone M0.
- 📘 [ARCHITECTURE.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/ARCHITECTURE.md): System architecture, 3-tier separation, stack evaluation, execution safety principles, and Vercel deployment model.
- 🗺️ [MODULES.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/MODULES.md): Roadmap for Milestones M0 through M13, detailed responsibilities, deliverables, acceptance criteria, and dependency graph.
- 🧪 [TESTING.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/TESTING.md): Risk-based testing philosophy, central test inventory, targeted test guidelines, and anti-repetition rules.
- 🤖 [AI_INTEGRATION.md](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/AI_INTEGRATION.md): 19 mandatory rules for Google Gemini API reliability, serverless secret protection, bounded retries, and error classification.
- ⚙️ [.env.example](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/.env.example): Sanitized template for environment variables.
- 🛡️ [.gitignore](file:///C:/Users/kaira/.gemini/antigravity/scratch/codeflow/.gitignore): Secret, log, and build-artifact protection rules.

---

## Technology Stack

- **UI Framework**: React 18/19 with TypeScript (Strict Mode)
- **Bundler & Dev Server**: Vite (v6.x)
- **Editor**: Monaco Editor (`@monaco-editor/react`)
- **Parser**: Babel Parser (`@babel/parser`)
- **Runtime Simulation**: Custom AST tree-walking interpreter (Zero `eval()`)
- **State Management**: Zustand
- **Schema Validation**: Zod
- **Unit & Integration Testing**: Vitest
- **E2E Browser Testing**: Playwright
- **AI Tutoring Integration**: Official Google GenAI SDK (`@google/genai`) via Vercel Serverless Functions

---

## Project Roadmap (M0 – M13)

| Milestone | Title | Focus Area | Status |
| :---: | :--- | :--- | :---: |
| **M0** | **Project Foundation & Architecture** | Architectural blueprint, safety specifications, and reliability rules | **Completed** |
| **M1** | **Gemini AI Integration & Reliability** | Serverless AI gateway, healthcheck, bounded retries, Zod validation | Planned |
| **M2** | **JavaScript Parser & AST** | Babel parser integration, location mapping, syntax validation | Planned |
| **M3** | **Runtime & Environment System** | Lexical environments, scoping, hoisting, TDZ handling | Planned |
| **M4** | **Expressions & Assignments** | Operators, precedence, compound assignments, ternary evaluation | Planned |
| **M5** | **Control Flow Engine** | Branching (`if`/`else`), loops (`while`/`for`), loop abort guards | Planned |
| **M6** | **Functions & Call Stack** | Activation records, parameter binding, closures, recursion limits | Planned |
| **M7** | **Objects, Arrays & Memory** | Simulated heap, memory addresses, reference pointers, aliasing | Planned |
| **M8** | **Execution Event Recorder** | Immutable snapshot timelines, monotonic indexing, console capture | Planned |
| **M9** | **Playback & Worker Safety** | Web Worker isolation, 3000ms wall-clock timeout, Zustand playback store | Planned |
| **M10** | **Visual Workspace & Monaco** | Responsive layout, editor integration, line step decorations | Planned |
| **M11** | **Visualisation Panels** | Call stack cards, scope badges, heap pointer arrows, console output | Planned |
| **M12** | **AI Learning Assistant** | Grounded explanation cards, prompt templates, error diagnostics | Planned |
| **M13** | **Integration, QA & Deployment** | Full Playwright E2E suites, bundle optimization, Vercel production ship | Planned |

---

## Development Setup (Preparatory)

### Prerequisites
- Node.js `v20.x` or higher (verified on Node `v26.x`)
- npm or pnpm package manager
- Git

### Initializing Environment
```bash
# 1. Clone repository (or open scratch workspace)
cd codeflow

# 2. Configure local secrets (Do not commit .env.local)
cp .env.example .env.local

# 3. Add your Gemini API Key to .env.local
# GEMINI_API_KEY=your_actual_key_here
```

> **Note for M0**: Implementation of application code and dependency installation starts in **M1 / M2**. M0 establishes the verified architectural foundation.
