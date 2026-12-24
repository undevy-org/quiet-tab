// The theme of the page (docs/app-theme.md): the choice, its copy in localStorage (themeBoot.js reads it before the first drawing) and its value in Chrome Sync.
// Both places hold one string, "<choice> <time in ms>", and the later one wins.
export const THEME_KEY = "quietTabTheme";
export const THEMES = ["system", "light", "dark"];
export const THEME_SAVE_DELAY_MS = 500;

export function parseTheme(value) {
  const match = typeof value === "string" ? /^(system|light|dark) (\d{13})$/.exec(value) : null;
  return match ? { theme: match[1], at: Number(match[2]) } : null;
}

export function applyTheme(root, theme) {
  if ((root.dataset.theme ?? "system") === theme) return;
  root.dataset.themeSwitch = ""; // no transition while the colours change (design-tokens.css)
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  void root.offsetHeight; // the new styles are computed here, with the transitions off
  delete root.dataset.themeSwitch;
}

// `copy` is a function: the mere mention of localStorage can throw.
export function createTheme({ root, copy, sync, now = Date.now, wait = setTimeout, cancel = clearTimeout, onChange = () => {} }) {
  let held = null; // the last value this page knows; it stands for the copy when localStorage is off
  let pressed = false; // chosen here and not yet compared with the synced value
  let timer = null;
  let saving = false;
  let failed = false;
  const time = (value) => value?.at ?? 0;

  function readCopy() {
    let stored = null;
    try {
      stored = parseTheme(copy().getItem(THEME_KEY));
    } catch { /* `held` is all there is */ }
    if (time(stored) > time(held)) held = stored;
    return held;
  }

  function show() {
    applyTheme(root, held?.theme ?? "system");
    onChange({ theme: held?.theme ?? "system", failed });
  }

  function take(value) {
    held = value;
    try {
      copy().setItem(THEME_KEY, `${value.theme} ${value.at}`);
    } catch { /* this page only */ }
    show();
  }

  // With equal times and different choices the synced one wins too, so that two devices cannot differ for good.
  const wins = (synced) => time(synced) > time(held) || (synced !== null && time(synced) === time(held) && synced.theme !== held.theme);

  // One reading and at most one write at a time. The comparison is with the copy as it is when the answer comes, and what is written is the copy, not what this tab chose:
  // a choice of another tab made meanwhile is never undone. `due`: this is the saving of a fresh choice, so a rejected reading is a failed saving.
  async function settle(due) {
    if (saving || (timer !== null && !due)) return;
    saving = true;
    try {
      const raw = (await sync.get(THEME_KEY))[THEME_KEY];
      const synced = parseTheme(raw);
      readCopy();
      const fresh = pressed; // also when the reading was asked before the press
      pressed = false;
      // later than this clock: another device has a wrong one, and the press made here is the later choice
      if (fresh && wins(synced) && synced.at > now()) take({ theme: held.theme, at: synced.at + 1 });
      if (wins(synced)) take(synced);
      else if (time(held) > time(synced) && (synced || raw === undefined || fresh || failed)) { // an unknown value is written over by a choice made here only
        due = true;
        await sync.set({ [THEME_KEY]: `${held.theme} ${held.at}` });
      }
      failed = false;
    } catch {
      failed ||= due;
      if (timer === null) pressed = false; // the next try is a repeated saving, not a fresh choice
    }
    saving = false;
    show();
  }

  function save() {
    timer = saving ? wait(save, THEME_SAVE_DELAY_MS) : null;
    if (timer === null) void settle(true);
  }

  return {
    get state() {
      return { theme: held?.theme ?? "system", failed };
    },
    refresh() {
      readCopy();
      show();
      return settle(false);
    },
    onStorage(event) {
      if (event.key !== THEME_KEY || !parseTheme(event.newValue)) return;
      const before = held;
      if (readCopy() !== before) failed = false; // the other tab saves its choice and tells of a failure itself
      show();
    },
    choose(theme) {
      if (theme === (held?.theme ?? "system")) return;
      take({ theme, at: Math.max(now(), time(readCopy()) + 1) });
      pressed = true;
      if (timer !== null) cancel(timer);
      timer = wait(save, THEME_SAVE_DELAY_MS);
    }
  };
}
