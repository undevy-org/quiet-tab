# Release 0.2.0 (version, store description, package)

## Status

`implemented`. No change to `src/`: the new tab page is the one of `main`. The product change is two lines of `manifest.json`.

Data compatibility: not required (no-users policy, `agent-config/CLAUDE.md`).

## What changes

| Where | Before | After |
|-------|--------|-------|
| `manifest.json` `version` | `0.1.0` | `0.2.0` |
| `manifest.json` `description` | the 0.1.0 text ("new-tab desktop", "favorite links", a long dash) | `A quiet new tab: a grid of your links and local weather tiles, nothing else.` |
| `package.json` `version`, `description` | as the manifest before | equal to the manifest |

Outside the product: `scripts/build-zip.mjs` (`npm run zip`) builds `quiet-tab-<version>.zip` for the Chrome Web Store from
`manifest.json` without its `key`, `src/`, `rules/` and the PNG icons; `store/` holds the listing text and the three 1280×800
screenshots; `README.md` shows the new screenshot; `CHANGELOG.md` says that `[Unreleased]` ships as 0.2.0.

## Decisions

1. The description says link, tile and grid, as the page itself does (`CONTRIBUTING.md`), and has no long dash. It is 76
   characters; the store limit is 132.
2. The store package has no `key`: the Web Store refuses a manifest with it, and the store item keeps its own id. The
   unpacked extension keeps `key`, so its id (`dbcdpffdgfbjmdlomgheeijfkkjkhmma`) and its Sync data do not change.
3. `CHANGELOG.md` keeps the heading `[Unreleased]` (source tests pin entries under it) and states the version in its first
   line.

## Acceptance scenarios

### AS-R-1 The extension reports 0.2.0 and the new description
- Given: the checkout loaded unpacked in Chrome.
- When: the extension's manifest is read (`chrome.runtime.getManifest()` on the new tab page, or `chrome://extensions`).
- Then: `version` is `0.2.0`, `name` is `Quiet Tab`, `description` is
  `A quiet new tab: a grid of your links and local weather tiles, nothing else.`; the extension id is unchanged.
- Verified by: design review only (two static manifest fields; `test/buildZip.test.js` pins that the manifest and
  `package.json` agree and that the description is at most 132 characters).

### AS-R-2 The new tab page is unchanged
- Given: any state the E2E scenarios seed (first run, empty grid, 200 links, error and stale weather, a 500 and a 320 px
  window, a 600 px low window, keyboard paths, fast repeated actions).
- When: the page is used as in those scenarios.
- Then: every check of the full E2E suite passes on this head against `origin/main`; `git diff origin/main -- src icons` is
  empty.
- Verified by: E2E, the whole suite (`node .private/e2e/run.mjs --repo . --base origin/main`).

### AS-R-3 The store package holds what the manifest names and nothing else
- Given: `npm run zip`.
- When: the archive is listed.
- Then: it holds `manifest.json` (no `key`, `version` `0.2.0`), every file of `src/` and `rules/`, and the PNG icons the
  manifest names; no dotfile, no `icon.svg`, no test, doc or store file.
- Verified by: `test/buildZip.test.js` (key dropped, packed-file rule, files named by the manifest are packed).

### Texts

One new string, the description above. It is shown by Chrome in `chrome://extensions` and by the Chrome Web Store as the
short description; the page itself never shows it.

## Review focus

- Scenarios: that nothing in `src/` or `icons/` differs from `main`, and that the manifest still loads (permissions, host
  permissions, `chrome_url_overrides`, icons, `key` untouched).
- Visual: nothing to review, the page's files are identical to `main`.
- Accessibility and copy: the description (vocabulary link / tile / grid, no long dash, length, that it promises nothing
  the page does not do), and that `store/listing.md` and `store/privacy-disclosure.md` do not contradict the manifest's
  permissions or `docs/privacy.md`.

## Accepted exceptions

1. The lens "visual and layout" is not run: no file of the page changes.
2. Screenshots in `store/screenshots/` and `docs/` show icons of third-party sites as a user's grid would; they are
   illustration, not part of the product.

## Non-goals

- Any change to the page, storage, permissions or icons (`icons/icon.svg` is brought in line with the PNG icons in a
  separate change).
- Publishing to the Chrome Web Store: the owner submits the draft by hand.
