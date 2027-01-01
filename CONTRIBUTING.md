# Contributing

Quiet Tab does not accept code contributions, and its license ([LICENSE](LICENSE)) does not allow changed copies.
Bug reports and ideas are welcome in [Issues](https://github.com/undevy-org/quiet-tab/issues).

The rest of this file is the development notes of the project.

## Requirements

- Node.js 20 or newer (the test and check scripts use the built-in test runner
  and `node --check`).
- No third-party dependencies — keep it that way unless there is a strong reason.

## Local development

1. Clone the repository.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**,
   and select the repository directory.
   The manifest pins the extension id with a `key`, so it is the same on every
   machine (`docs/architecture.md`, "Extension id").
3. Open a new tab to exercise the desktop grid and weather tiles. Reload
   the extension after changes.

## Tests and checks

```bash
npm test       # node --test over test/*.test.js
npm run check  # node --check over every file in src/
```

Both must pass before a release.

## Conventions

- Render UI text only through DOM text nodes (`textContent`); never `innerHTML`.
- Visible and announced text says link / tile / grid (never favorite, widget, desktop, bookmark) and uses "—" as a dash, not " - "; `test/vocabulary.test.js` fails on a new string that breaks this (identifiers go on its allowlist).
- The persisted widgets schema is validated by `isWidgetsState`; the
  persisted weather schema is validated by `isWeatherLocation`/
  `isWeatherCache`. If you add a field, update the matching validator and
  its tests.
- Follow the existing module boundaries: widgets persistence
  (`widgetsStore.js`), widgets mutations (`widgetsService.js`), the grid engine
  (`desktopLayout.js`) and UI state (`desktopUiState.js`),
  weather API client (`weatherApi.js`), weather persistence
  (`weatherStore.js`), weather mutations (`weatherService.js`), UI
  (`newtab.js`).
- No new shared state in `src/newtab.js` and no new module-level `let` in `src/`: a new feature keeps its state in its own module (`docs/newtab-state-map.md`, "Rules of a screen module"); `test/newtabState.test.js` checks it.

## Feature specs and private paths

Each feature has one spec in `docs/`. The specs name files of the project's private working repository: review
reports, mockups, plans, probes and E2E scenarios (paths such as `quiet-tab-notes/...`, `pipeline/reports/...`,
`superpowers/...`, `design-review/runs/...`, `e2e/scenarios/...`). That repository is not public.

Since 2026-12-30 it is a read-only archive, and work goes on in a new private repository. Review reports, mockups,
plans and probes named in the specs stay in the archive; the E2E harness and its scenarios moved to the new repository
under the same `e2e/` paths. The specs are left as they were written.
