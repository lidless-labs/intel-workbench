<p align="center">
  <img src="docs/assets/intel-workbench-social-preview.jpg" alt="intel-workbench social preview" width="900">
</p>

<p align="center">
  <a href="https://lidless.dev"><img src="docs/assets/marks/intel-workbench-circle.png" width="48" alt="Lidless Labs"></a>
</p>
<h1 align="center">Intel Workbench</h1>

<p align="center">
  <strong>Structured analytic techniques for cyber threat intelligence.</strong>
</p>

<p align="center">
  <a href="https://lidless.dev/intel-workbench"><strong>Website</strong></a>
  &nbsp;·&nbsp;
  <a href="https://intel-workbench.vercel.app">Live demo</a>
</p>

<p align="center">
  <img src="https://shieldcn.dev/github/ci/lidless-labs/intel-workbench.svg?branch=main&workflow=ci.yml" alt="CI status">
  <img src="https://shieldcn.dev/badge/react-18-61DAFB.svg?logo=react&logoColor=0b1020" alt="React 18">
  <img src="https://shieldcn.dev/badge/typescript-5-3178C6.svg?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://shieldcn.dev/badge/vite-7-646CFF.svg?logo=vite&logoColor=white" alt="Vite 7">
  <img src="https://shieldcn.dev/badge/license-MIT-green.svg" alt="MIT License">
</p>

Intel Workbench is an interactive Analysis of Competing Hypotheses (ACH) tool that brings intelligence methodology to the browser. Score evidence against hypotheses, map findings to MITRE ATT&CK, identify cognitive biases, and export structured assessments. Project data stays in browser storage, no backend is required, and the app uses one Analyst's Desk interface.

---

## What it does

Intel Workbench is an offline-first browser workbench for cyber threat intelligence analysis. It gives analysts a structured ACH matrix, MITRE ATT&CK evidence tagging, cognitive-bias review, ICD 203 estimative language, and JSON or Markdown export in one local React app. Project state persists in browser storage under `intel-workbench-projects`; no backend is required.

Keywords: cyber threat intelligence, structured analytic techniques, Analysis of Competing Hypotheses, MITRE ATT&CK, ICD 203, cognitive bias, offline browser app.

---

## Install

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9

### Install & Run

```bash
git clone https://github.com/lidless-labs/intel-workbench.git
cd intel-workbench
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

### Run Tests

```bash
npm test         # vitest, single run
npm run test:watch
npm run typecheck
```

CI runs typecheck + tests + production build on every push (`.github/workflows/ci.yml`).

---

## Features

- **ACH Matrix** : Interactive evidence-vs-hypothesis grid with consistency ratings (C/I/N/NA), weighted scoring, and automatic preferred-hypothesis identification
- **MITRE ATT&CK Tagging** : Tag evidence and hypotheses with techniques from the Enterprise ATT&CK matrix (706 techniques, 15 tactics, ATT&CK v20.1). Searchable by ID, name, or tactic. Vendored locally so the workbench stays offline-first
- **Cognitive Bias Checklist** : Heuer & Pherson taxonomy with 12 biases across Cognitive, Analytical, and Social categories; track mitigation notes per bias
- **Score Visualization** : Real-time normalized score bars showing hypothesis support levels with color-coded confidence indicators
- **ICD 203 Estimative Language** : Pick a likelihood band ("almost no chance" through "almost certainly") with the canonical 1-5%/5-20%/.../95-99% ranges per ODNI Analytic Standards; the preferred hypothesis displays a probability ribbon on the matrix and in Markdown exports
- **Evidence Weighting** : Credibility and relevance ratings (High/Medium/Low) that feed into weighted inconsistency scores
- **Export & Import** : Full JSON export/import for backup and sharing; Markdown export for report generation (includes ATT&CK technique IDs)
- **Analyst's Desk Interface** : A focused, light workspace shared across projects, matrices, bias review, and exports
- **In-App Guided Tour** : First-visit walkthrough powered by driver.js highlighting every major feature
- **Built-In Documentation** : Comprehensive help page covering ACH methodology, scoring, bias awareness, and keyboard shortcuts
- **Offline-First** : All data persisted in localStorage; works without any server
- **Keyboard Accessible** : Full keyboard navigation across the matrix grid

---

## Architecture

Intel Workbench is a **single-page React application** with no backend dependencies:

```
Browser
  └─ React 18 (SPA, React Router v6)
       ├─ Zustand Store  persist middleware  localStorage
       ├─ ThemeContext (Analyst's Desk color tokens)
       ├─ Pages: Home / ACH / Bias / Export / Docs
       └─ Analyst's Desk Layout (lazy-loaded)
```

- **State Management:** Zustand with `persist` middleware writes to `localStorage` under the key `intel-workbench-projects`
- **Routing:** React Router v6 routes the workbench pages through one Analyst's Desk layout
- **Theming:** `ThemeContext` provides the layout's color tokens; components read them via `useTheme()`
- **Code Splitting:** The Analyst's Desk layout is loaded with `React.lazy()`

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | React 18 | Component UI |
| **Language** | TypeScript 5 | Type safety |
| **Styling** | Tailwind CSS 3 | Utility-first CSS |
| **State** | Zustand 4 | Global state + persistence |
| **Routing** | React Router 6 | Client-side navigation |
| **Icons** | Lucide React | Consistent icon set |
| **Bundler** | Vite 7 | Dev server + build |
| **Tour** | driver.js 1.4 | Guided onboarding |

---

## Project Structure

```text
intel-workbench/
├── index.html                 # Entry point + Google Fonts link
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
├── public/
│   └── vite.svg
└── src/
    ├── main.tsx               # React root
    ├── App.tsx                # Lazy-loads the Analyst's Desk layout
    ├── index.css              # Tailwind layers + component classes
    ├── components/
    │   ├── ach/
    │   │   ├── ACHMatrix.tsx  # Interactive hypothesis matrix
    │   │   └── ACHScoreBar.tsx
    │   ├── bias/
    │   │   └── BiasChecklist.tsx
    │   ├── layout/
    │   │   ├── AnalystDeskLayout.tsx # Main application layout
    │   │   ├── AppShell.tsx   # Unused legacy sidebar layout
    │   │   └── themeStyle.ts  # Unused theme CSS variable helper
    │   └── GuidedTour.tsx     # driver.js onboarding tour
    ├── contexts/
    │   └── ThemeContext.tsx    # Theme color provider
    ├── data/
    │   ├── biasData.ts        # Cognitive bias catalog
    │   └── sampleProject.ts   # Sandworm sample data
    ├── pages/
    │   ├── HomePage.tsx       # Project list & creation
    │   ├── ACHPage.tsx        # Matrix workspace
    │   ├── BiasPage.tsx       # Bias review
    │   ├── ExportPage.tsx     # JSON/Markdown export
    │   └── DocsPage.tsx       # In-app help & documentation
    ├── store/
    │   └── useProjectStore.ts # Zustand store (persisted)
    ├── types/
    │   └── index.ts           # TypeScript interfaces
    ├── utils/
    │   ├── achScoring.ts      # Scoring algorithms
    │   ├── id.ts              # ID generator
    │   └── useBasePath.ts     # Navigation base-path helper
```

---


## MITRE ATT&CK Integration

Tag evidence and hypotheses with techniques from the **MITRE ATT&CK Enterprise** matrix. Search by technique ID (`T1059`), name (`Phishing`), or filter by tactic (Initial Access, Execution, Lateral Movement, …). Tags persist in JSON exports and are rendered as clickable references in Markdown reports.

![ATT&CK technique tagger](docs/screenshots/attack-tagger.png)

The ATT&CK Enterprise v20.1 dataset (706 active techniques, 15 tactics) is vendored at `src/data/attack-enterprise.json` and lazy-loaded so the initial bundle stays small. Its version comes from the source bundle's `x-mitre-collection` object, and tactic order follows the Enterprise matrix. Refresh it from the maintained [`mitre-attack/attack-stix-data`](https://github.com/mitre-attack/attack-stix-data) source with:

```bash
scripts/refresh-attack.sh
```

---

## ACH Methodology

**Analysis of Competing Hypotheses** (ACH) is a structured analytic technique developed by Richards J. Heuer Jr. at the CIA. Instead of seeking evidence to *confirm* a preferred hypothesis, ACH forces analysts to:

1. **Enumerate all reasonable hypotheses**
2. **List all significant evidence and arguments**
3. **Rate each evidence item against each hypothesis** as Consistent (C), Inconsistent (I), Neutral (N), or Not Applicable (NA)
4. **Score inconsistencies** : the hypothesis with the *fewest* weighted inconsistencies is the most supported
5. **Identify and mitigate cognitive biases** that might distort the analysis

The key insight: **disprove rather than prove.** A single strong inconsistency can eliminate a hypothesis, while consistent evidence alone cannot confirm one.

### Scoring Formula

```text
Score = Σ (weight × rating_value)

where:
  rating_value: I = +2, N = 0, C = −1
  weight:       credibility_multiplier × relevance_multiplier
  multipliers:  High = 1.5, Medium = 1.0, Low = 0.5
```

Lower (more negative) scores indicate stronger support. The hypothesis with the lowest score is flagged as **preferred**.

ACH also checks **diagnosticity** and **sensitivity**. Evidence with the same explicit rating
across all rated hypotheses is marked non-diagnostic because it does not distinguish among them.
Sensitivity removes each evidence item in turn and marks items whose removal changes the set of
leading hypotheses, including removals that create or break a tie. The matrix displays the score
margin between the two leading hypotheses and labels a zero margin as a tie. A small margin or a
critical item means the conclusion depends on a narrow scoring difference or a single evidence item.
Markdown exports include these checks.

---

## License

MIT : see [LICENSE](LICENSE) for details.

---

<p align="center"><a href="https://lidless.dev">Part of <strong>Lidless Labs</strong></a> &middot; the eye does not close</p>

<p align="center"><sub><strong>Threat Intelligence & OSINT:</strong> <a href="https://github.com/lidless-labs/cyberbrief">cyberbrief</a> &middot; <a href="https://github.com/lidless-labs/maltego-mcp">maltego-mcp</a> &middot; <a href="https://github.com/lidless-labs/vervet">vervet</a></sub></p>

<p align="center"><sub><a href="https://lidless.dev">All tools</a> &middot; <a href="https://github.com/lidless-labs">Lidless Labs on GitHub</a></sub></p>
