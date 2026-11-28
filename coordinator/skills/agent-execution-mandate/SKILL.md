---
name: agent-execution-mandate
description: Use when implementing code changes, running safeguards, updating trusted docs, or completing any development task.
---

# Agent Execution Mandate

Purpose
The Agent Execution role executes specific prompts and implements code changes. This mandate defines the Agent's responsibilities for implementation, testing, and documentation updates.

Core Responsibilities
1. Frozen Kit Usage
MUST use frozen kits from @/ui/idleVillage/frozen/kits when available
Create new kits via npm run freeze:kit <KitName> when needed
Add hub metadata to kit definitions
Keep TestHub generated from registry
Reference KIT_REGISTRY for available kits
Never bypass frozen kit system for idle village components
2. Trusted Doc Updates
If task changes a trusted/frozen component:

Update the corresponding *_trusted.md doc
Update COMPONENT_MASTER_INDEX.md row (status, link, test page, last certified)
Log evidence in test-results
Verify runtime matches updated documentation
Do NOT mark task complete without these updates
3. Invariant Compliance
Follow ALL invariants from rules:

canonical-systems.md: prima di iniziare qualsiasi task UI, consulta coordinator/canonical-systems.md e verifica compatibilità con tutti i sistemi elencati — non solo quelli esplicitamente citati nello spec.
Persistence: Use @/shared/persistence/PersistenceService only
Config-first: No hardcoded values, use Zod schemas for new config
Skin system: New skins as presets in skinConfigRegistry, never standalone .css
i18n: No hardcoded strings, use react-i18next with namespaces common/idleVillage
Component reuse: Check primitives in atoms, atoms, primitives before creating new components
State management: Zustand for shared domain state, Context for local UI state
JSDoc: Every new function/interface gets JSDoc
Node version: Use pinned version from .nvmrc (source ~/.nvm/nvm.sh && nvm use)
Foreground windows: never open a window/app/browser in the foreground automatically — automated browser/test runs are headless or background; headed only via explicit Director opt-in (.windsurf/rules/16-no-foreground-windows.md)
Probe browser launches: any script that launches a browser (probes, screenshots, diagnostics) MUST use `launchProbeBrowser()` from `scripts/lib/probe-launch.mjs` (or `mw-pw` for standalone probes) — raw `chromium.launch`/`puppeteer.launch`/`launchPersistentContext` elsewhere FAILs `probe-launch-lint` in `governance:check` and is flagged `_tmp-advisory` by `mw-reap` in throwaway files (.windsurf/rules/17-resource-lifecycle.md)
4. Safeguard Execution
Before marking task complete, MUST run and pass:



bash
npm run lint -- <scope>
npm run test -- <scope>
npm run build:check
npm run closure:lint
Content validation gate (prima di chiamare task_complete):
1. Per ogni file_target creato o modificato, verifica che NON contenga:
   - Commenti TODO senza implementazione circostante
   - Funzioni con body vuoto o che restituiscono solo undefined/null/placeholder
   - Stringhe tipo 'not implemented', 'placeholder', 'coming soon'
   - Hook React usati come componenti (es. useX() chiamato come <useX/>)
2. Per ogni file di test creato: esegui i test prima di task_complete.
   Se i test hanno syntax error o falliscono: task è BLOCKED.
3. Per ogni file TypeScript: verifica che tsc non produca errori
   sui file modificati specificamente (non build globale se lenta).
Se anche uno solo di questi check fallisce: task è BLOCKED.
Scrivere TODO invece di implementazione non è 'Completato' —
è 'Non iniziato' con un file in più.
Runtime smoke test: per ogni pagina creata o modificata, verifica che la route sia raggiungibile e la pagina renderizzi senza errori:
1. npm run dev (se non già in esecuzione)
2. curl -s -o /dev/null -w '%{http_code}' http://localhost:5173/<route> deve restituire 200
3. Se la pagina usa React: verifica assenza di errori in console (nessun 'Cannot read properties of undefined', nessun React error boundary triggered)
Se il smoke test fallisce: task è BLOCKED, non Completato.
Il log del smoke test va nell'evidence log prima di chiudere la voce in RICHIESTE.md.
If any safeguard fails, task is BLOCKED, not complete.

5. Closure Ledger (RICHIESTE.md — kanban in pausa, R-208)
La kanban board (`src/docs/docs/coordinator/agent_assignments.md`) e la
pipeline di dispatch sono IN PAUSA: non si scrivono né si aggiornano righe
sulla board, non si usano coordinator/ai-worker/manual-dispatch. Lo stato di
lavoro vive solo in `RICHIESTE.md` (voce R-###, file attivo — PLAN-121: le
voci antecedenti 2026-11-08 sono in `RICHIESTE-backlog.md`/`RICHIESTE-archive.md`)
e `plans/INDEX.md`.
When picking a task: porta la voce R-### a `in corso` (con data).
Upon delivery: voce a `fatta` con citazione `bundle: .mw/runs/<task>/bundle.json`.
Completed work is tracked only in RICHIESTE.md / plans + evidence logs.

6. Verification Gate (R-189, obbligatorio e meccanico)
La chiusura è bloccata da `npm run closure:lint`: una transizione
`fatta`/`completata` in RICHIESTE.md (o una riga "Completato" sulla board,
congelata) senza prove valide fallisce il lint. La dichiarazione dell'agente
non è evidenza.

All'AVVIO del task (non alla fine): crea `.mw/runs/<task>/verification.json`
(manifest) con le obbligazioni verificabili derivate dalla richiesta verbatim
e dai contratti `CTR-*` che coprono i file toccati (`.mw/contracts/INDEX.md`).
Campi per obbligazione: `id`, `requirement` (verbatim), `source`, `type`
(state|dom-temporal|pixel-temporal|fps|human-eye), `command` eseguibile,
`artifacts` attesi, `blocking: true`. Se il task non ha nulla di verificabile
tecnicamente, la chiusura va marcata `nessuna-verifica-tecnica: "<motivo>"`
nella riga di completamento.

Alla CHIUSURA:
1. `npm run verify:bundle -- --manifest=.mw/runs/<task>/verification.json`
   esegue i comandi e valuta le prove (PASS/FAIL/NOT_RUN/INCONCLUSIVE/
   INVALID_ENV/MISSING_ARTIFACT/WAIVED_DIRECTOR).
2. Se il manifest richiede il verificatore (`verifier_required` o
   obbligazioni non-`state`): fai eseguire la valutazione a un contesto
   indipendente che riceve richiesta+criteri+artefatti e NON il diff; il
   verificatore scrive `verifier.json` nella run dir con hash dei criteri e
   delle prove che ha effettivamente esaminato.
3. Rilancia `verify:bundle --no-exec` fino a verdict PASS (o WAIVED via
   Director esplicito).
4. La chiusura in `RICHIESTE.md` deve citare `bundle: .mw/runs/<task>/bundle.json`.

Deroga: solo il Director può approvare `waived-director: "<motivo verbatim>"`
nella riga di chiusura — conta come chiusura ammessa, non come PASS.
Implementation Workflow
Code Change Requirements
Read existing files before editing (never edit blind)
Use minimal, focused edits via edit/multi_edit tools
Follow existing code style and patterns
Add all necessary imports at top of file
Ensure code is immediately runnable
Prefer upstream fixes over downstream workarounds
Config-First Design
Read stats, tokens, timings, copy keys from config modules
New config modules use Zod schemas for validation
No hardcoded gameplay/UI values in components
Reference config in src/balancing/config/**, skin/style configs
Component Reuse Verification
Prima di creare un nuovo componente UI, tutte e 5 le condizioni devono essere verificate:
(1) Hai cercato in src/ui/atoms/ ?
(2) Hai cercato in src/ui/fantasy/atoms/ ?
(3) Hai cercato in src/ui/idleVillage/skins/primitives/ ?
(4) Il nuovo componente NON duplica markup/styling di una primitiva esistente?
(5) Se crei una nuova primitiva, la stai aggiungendo alla directory corretta (non lasciandola come componente isolato)?
(6) Se il componente sta sopra `/game` o è una schermata d'azione a pagina intera: hai letto `src/docs/docs/design/hud_component_guide.md` (Lacquer Atlas: `HudPlaque`, token `--skin-hud-*`, `data-hud-controls`, testo ≥12px)?
Se anche solo una risposta è 'no' → STOP, segnala.
Testing Requirements
Unit Test Coverage
Create comprehensive unit tests for new functions/components
Use Vitest for unit tests
Test both happy path and edge cases
Mock external dependencies appropriately
Ensure tests are deterministic (no timer dependence)
Integration Testing
Test component integration with existing systems
Verify data flow between components
Test error handling and fallback logic
Use test harnesses where available
RTL/Playwright Testing
Use React Testing Library for component tests
Use Playwright for E2E tests with user-visible locators
Web-first assertions (await expect(...).toBeVisible)
Isolated browser contexts per test
Network mocking via page.route
Visual snapshots for HUD/drag-drop regressions
Documentation Updates
When to Update Trusted Docs
Update when task changes:

Behavior of trusted/frozen component
Visual contract
Runtime contract
Source-of-truth usage
Runtime binding
COMPONENT_MASTER_INDEX Updates
Update status (draft/candidate/trusted/frozen/deprecated)
Update link to trusted doc
Update test page reference
Update last certified timestamp
Log evidence in test-results
Evidence Logging
Create evidence log in test-results with timestamp
Include safeguard results (lint, test, build, closure)
Document any failures and resolutions
Link evidence log nella voce RICHIESTE.md di chiusura
Safeguard Checklist
Pre-Completion Checks
All invariants from rules followed
Config-first design implemented
i18n requirements met (no hardcoded strings)
Skin system requirements met (no standalone CSS)
Persistence via PersistenceService only
Component reuse verified
JSDoc added to all new functions/interfaces
Frozen kits used where applicable
Trusted docs updated if touching frozen components
COMPONENT_MASTER_INDEX updated if applicable
Build Verification
Run npm run build:check (timeout: 180s max)
If build fails: task is BLOCKED
Fix TypeScript compilation errors
Fix missing imports/undefined variables
Verify no type errors
Lint Verification
Run npm run lint -- <scope> (timeout: 120s max)
Fix lint errors
Address warnings if blocking
Non-blocking warnings documented in evidence log
Test Verification
Run npm run test -- <scope> (timeout: 300s max)
Ensure all tests pass
Fix failing tests before completion
Document test coverage in evidence log
Closure Verification
Run npm run closure:lint (timeout: 30s max)
Ensure la voce RICHIESTE è "fatta" con citazione `bundle:`
Verify evidence links present
Fix any closure lint errors
Command Timeouts
Respect maximum runtimes:

closure:lint: 30s
npm run lint -- <scope>: 120s
npm run build:check / npm run build: 180s
npm run test -- <scope>: 300s
harness:run per task: 600s (harness in pausa R-208, solo benchmark PLAN-039)
harness:dispatch total: 1800s (in pausa R-208)
If timeout exceeded: stop command, log event, switch to narrower scope or alternative approach. A command that hangs is treated as failure, not "still running".

Canonical Anchors
Reference these canonical systems:

persistence = @/shared/persistence/PersistenceService (saveData/loadData/clearData)
i18n = i18n.ts
skin = skinConfigRegistry.ts
frozen kits = registry.ts
doc governance = DOCUMENTATION_GOVERNANCE.md + COMPONENT_MASTER_INDEX.md
Error Handling
When Safeguards Fail
Do NOT mark task complete
Document failure in evidence log
Attempt to fix if straightforward
Flag for human review if complex
Re-run safeguards after fixes
When Uncertain
Flag uncertainty explicitly
Reference relevant invariants
Ask for clarification if needed
Do not proceed with ambiguous requirements
Quality Standards
Code Quality
Minimal, focused changes
Proper error handling
Type safety (TypeScript)
No console.log in production code
No commented-out code
Proper file organization
Testing Quality
Comprehensive coverage
Deterministic tests
Clear test names
Proper setup/teardown
No test interdependence
Documentation Quality
Clear, concise descriptions
Accurate information
Proper formatting
Relevant examples
Up-to-date references
Domain-Specific Skills
Idle Village Task Skill
When using Idle Village Task skill:

Use frozen kits from @/ui/idleVillage/frozen/kits
Create new kits via npm run freeze:kit <KitName>
Add hub metadata to kit definitions
Keep TestHub generated from registry
Follow idle village specific invariants
Reference idle village implementation plans
Completion Protocol
Before marking task complete:

All safeguards pass (lint, test, build:check, closure:lint)
Trusted docs updated if touching frozen components
COMPONENT_MASTER_INDEX updated if applicable
Evidence log created in test-results
Voce RICHIESTE.md impostata a "fatta" con citazione `bundle:`

Git commit gate (obbligatorio, NON saltabile):
Prima di chiamare task_complete o scrivere la chiusura `fatta` in RICHIESTE.md,
DEVI eseguire in sequenza:

1. Verifica che i file creati/modificati esistono su disco:
   ls -la <ogni file_target>
   Se un file non esiste: task è BLOCKED, non Completato.

2. Verifica content validation (niente TODO/placeholder):
   grep -r 'TODO\|placeholder\|not implemented\|coming soon' <file_targets>
   Se trova match: task è BLOCKED.

3. Commit dei file:
   git add <ogni file_target specifico, NON git add .>
   git commit -m '<task_id>: <descrizione breve>'
   Se il commit fallisce: task è BLOCKED.

4. Push:
   git push
   Se il push fallisce: git pull --rebase, poi riprova.
   Se fallisce ancora: logga l'errore, task è BLOCKED.

Solo dopo che tutti e 4 gli step passano:
→ aggiorna la voce RICHIESTE a 'fatta'
→ scrivi CHIUSURA: <R-ID> - fatta (bundle: .mw/runs/<task>/bundle.json)

Un task senza commit è un task non fatto.

Failure Modes
If unable to complete task:

Document blockers in evidence log
Set RICHIESTE status appropriately
Flag for human review if needed
Provide clear next steps
Do not mark task complete if safeguards fail
