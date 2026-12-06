# Intel Workbench

Intel Workbench is a browser app for cyber threat intelligence analysis. Use it to compare hypotheses against evidence, record a bias review, extract indicators of compromise (IOCs) from text, and map intrusion events with the Diamond Model.

## What it does

- Rate evidence in an Analysis of Competing Hypotheses (ACH) matrix. The matrix scores each hypothesis using evidence credibility and relevance, flags evidence that fails to distinguish between hypotheses, and shows whether removing one item changes the lead.
- Tag evidence and hypotheses with MITRE ATT&CK Enterprise techniques. Record ICD 203 likelihood bands and confidence judgments alongside the scores.
- Import a project backup or append evidence-record v1 JSON to an existing or new ACH matrix. Export a project as JSON for reimport or as Markdown for an assessment.

## Run locally

Use Node.js 20.19+ in the 20.x line, or Node.js 22.12 or later. The current source is on `main`.

```sh
git clone https://github.com/lidless-labs/intel-workbench.git
cd intel-workbench
npm ci
npm run dev
```

Open the address printed by Vite. The default dev port is 5173.

## Configure

The app reads no application environment variables. The dev port is set in [vite.config.ts](vite.config.ts). Override it for one session with `npm run dev -- --port 5174`.

Projects, extracted indicators, and Diamond Model events are saved in browser `localStorage` for the current origin. Use the Export page to back up a project before clearing site data or moving it to another browser.

## Deploy

```sh
npm run build
npm run preview
```

The build compiles TypeScript and writes the static app to `dist/`. Use the preview command to check that build locally. [vercel.json](vercel.json) selects the Vite framework, runs `npm run build`, and rewrites app routes to `index.html` so direct navigation works. On another static host, configure the same fallback for client-side routes.

## How it works

The app uses React 18, TypeScript, Tailwind CSS 3, and Vite 7. React Router handles navigation and Zustand persists workbench state. Analysis runs in the browser without a backend or runtime calls to threat intelligence APIs. The initial page can request Google Fonts. Technique links open the MITRE ATT&CK site.

The app loads its [bundled ATT&CK Enterprise dataset](src/data/attack-enterprise.json) when needed. To refresh the dataset, run [scripts/refresh-attack.sh](scripts/refresh-attack.sh), which downloads the upstream MITRE ATT&CK STIX bundle and reduces it to the fields the app uses.

Import evidence on the Export page by pasting JSON or choosing a file. Review and rate the imported rows in the ACH matrix before exporting an assessment.

```mermaid
flowchart LR
    A["Evidence-record v1 JSON"] --> B["Validate envelope and records"]
    B --> C["Append evidence to selected or new ACH matrix"]
    C -->|Existing matrix| D["Rate evidence against hypotheses"]
    C -->|New matrix| E["Add hypotheses, then rate evidence"]
    D --> F["Compute scores, ties, and sensitivity"]
    E --> F
    F --> G["Markdown assessment"]
```

The [evidence parser](src/utils/evidenceRecord.ts) validates the input before the [project store](src/store/useProjectStore.ts) adds rows. The [ACH matrix](src/components/ach/ACHMatrix.tsx) and [Export page](src/pages/ExportPage.tsx) use the same [scoring functions](src/utils/achScoring.ts).

## Why not spreadsheets or legacy PARC ACH 2.0?

| Tool | Browser-native & offline | Vendored MITRE ATT&CK & ICD 203 | Diagnosticity & bias checks |
| --- | --- | --- | --- |
| **Intel Workbench** | Yes (React SPA, `localStorage`, zero backend) | Yes (built-in Enterprise ATT&CK + ICD 203 confidence) | Flags non-diagnostic evidence, sensitivity, and cognitive bias checklists |
| Excel / Google Sheets | Manual template setup | Manual copy-paste | None built-in |
| Legacy PARC ACH 2.0 | Discontinued desktop Java/Windows app | No ATT&CK or Diamond Model | Basic matrix only |

Use a spreadsheet if you only need a quick pros-and-cons list. Use Intel Workbench when you run real Analysis of Competing Hypotheses (ACH), Diamond Model, or IOC attribution workflows and want sensitivity analysis, vendored ATT&CK tagging, and Markdown/JSON export with zero data leaving your browser.

## FAQ

**Does Intel Workbench send my hypotheses or evidence to a cloud server?**
No. It is an offline-first browser app using `localStorage` with zero external API calls.

**Which analytic frameworks are included?**
Analysis of Competing Hypotheses (ACH) with diagnosticity and sensitivity flags, Diamond Model views, ICD 203 confidence calibration, cognitive bias review checklists, and vendored MITRE ATT&CK tagging.

**Can I export matrices for reports or version control?**
Yes. Export structured JSON for backup/import or clean Markdown reports for briefings.

## Part of Lidless Labs

`intel-workbench` is maintained by [Lidless Labs](https://lidless.dev) ([GitHub](https://github.com/lidless-labs)). Related CTI and OSINT tools:

- [cyberbrief](https://github.com/lidless-labs/cyberbrief) - self-hosted AI threat-intel BLUF briefings with ATT&CK mapping
- [mitre-mcp](https://github.com/lidless-labs/mitre-mcp) - local MITRE ATT&CK MCP server and CLI
- [maltego-mcp](https://github.com/lidless-labs/maltego-mcp) - Maltego `.mtgx` graph authoring and OSINT lookups over MCP
- [vervet](https://github.com/lidless-labs/vervet) - Zeek and Suricata threat hunting with per-host risk scoring

## Development

```sh
npm run typecheck
npm test
npm run test:watch
```

The [CI workflow](.github/workflows/ci.yml) runs `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` on Node.js 20 for qualifying pushes and pull requests targeting `main`. README-only changes are excluded. The project has no separate lint script.

Licensed under the [MIT License](LICENSE).
