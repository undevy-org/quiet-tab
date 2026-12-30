# Release 0.3.0 (version, store texts, pictures)

## Status

`implemented`. No change to `src/` or `icons/`: the new tab page is the one of `main` at `4c86d05`. The product change is one line of `manifest.json`.

Data compatibility: not required (no-users policy, `agent-config/CLAUDE.md`).

## What changes

| Where | Before | After |
|-------|--------|-------|
| `manifest.json`, `package.json` `version` | `0.2.0` | `0.3.0` |
| `store/listing.md` | the text of the page before the new windows | adds Tidy up, Size for all, the live tile of the editing windows and the movable window |
| `store/privacy-disclosure.md` | full answers only | also a short text for every field of the Privacy practices tab, each at most 1000 characters |
| `store/screenshots/1-grid-light.png`, `2-grid-dark.png`, `docs/screenshot*.png` | the icons before run 92 | the present icons, the same scenes |
| `README.md`, "Performance" | numbers of 2026-12-27 | measured again on the code of this release |
| `CHANGELOG.md`, `SECURITY.md`, the sample page | | the version; the words link and **Use my location** |

## Decisions

1. The number is 0.3.0: many new features since 0.2.0, no promise of a stable 1.0 yet.
2. The short description of the manifest stays: it is still true.
3. `CHANGELOG.md` keeps the heading `[Unreleased]` (source tests pin entries under it) and states the version in its first line, as for 0.2.0.
4. `3-edit-link.png`, `4-first-run.png` and the small promo tile come out the same as before, so their files are not changed. The marquee tile stays as the owner approved it: on the present page only its small weather icons differ (349 of 784,000 pixels).

## Acceptance scenarios

### AS-R3-1 The extension reports 0.3.0
- Given: the checkout loaded unpacked in Chrome.
- When: the manifest is read, and Settings, About is opened.
- Then: `version` is `0.3.0`, About says `Version 0.3.0`, the id is unchanged (`dbcdpffdgfbjmdlomgheeijfkkjkhmma`), permissions and host permissions are those of 0.2.0.
- Verified by: design review; `test/buildZip.test.js` pins that the manifest and `package.json` agree.

### AS-R3-2 The new tab page is unchanged
- Given: any state the E2E scenarios seed.
- When: the page is used as in those scenarios.
- Then: `git diff 4c86d05 -- src icons rules` is empty and every check of the full E2E suite passes on this head against `origin/main`.
- Verified by: E2E, the whole suite.

### AS-R3-3 The store package holds what the manifest names and nothing else
- Given: `npm run zip`.
- When: the archive is listed.
- Then: it holds `manifest.json` (no `key`, version `0.3.0`), `LICENSE`, `THIRD_PARTY_LICENSES.md`, every file of `src/` and `rules/` and the PNG icons; it weighs at most 400,000 bytes.
- Verified by: `test/buildZip.test.js`.

### AS-R3-4 The store texts are true for this version
- Given: `store/listing.md` and `store/privacy-disclosure.md`.
- When: each sentence is compared with the page, `manifest.json` and `docs/privacy.md`.
- Then: nothing is promised that the page does not do, the project is not called open source, and no field text is longer than 1000 characters.
- Verified by: design review, lens "accessibility and copy".

## Review focus

- Scenarios: the version in About, that nothing in `src/` or `icons/` differs from `main`, that the manifest still loads.
- Visual: nothing to review, the page's files are identical to `main`.
- Accessibility and copy: the store texts against the page and `docs/privacy.md`.

## Accepted exceptions

1. The lenses "visual and layout" and "system" are not run: no file of the page changes.
2. The pictures show icons of third-party sites as a user's grid would; they are illustration, not part of the product.

## Non-goals

- Any change to the page, storage, permissions or icons.
- The upload itself: the Chrome Web Store pages can't be driven by a browser extension, so the owner uploads the package and sends it for review.
