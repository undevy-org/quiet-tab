// The theme of the page (docs/app-theme.md): the choice, its copy in localStorage (themeBoot.js reads it before the first drawing) and its value in Chrome Sync.
// Both places hold one string, "<choice> <time in ms>", and the later one wins.
export const THEME_KEY = "quietTabTheme";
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
  let timer = null; // the half second after a choice
  let asked = 0;
  let answered = 0;
  let writing = false;
  let failed = false;
  const time = (value) => value?.at ?? 0;
  // With equal times and different choices the other value wins too, so that two places cannot differ for good.
  const wins = (value) => time(value) > time(held) || (value !== null && time(value) === time(held) && value.theme !== held.theme);

  function readCopy() {
    try {
      const stored = parseTheme(copy().getItem(THEME_KEY));
      if (wins(stored)) held = stored;
    } catch { /* `held` is all there is */ }
  }

  function show() {
    const theme = held?.theme ?? "system";
    applyTheme(root, theme);
    onChange({ theme, failed });
  }

  function take(value) {
    held = value;
    try {
      copy().setItem(THEME_KEY, `${value.theme} ${value.at}`);
    } catch { /* this page only */ }
    show();
  }

  // Compares the synced value with the copy as it is when the answer comes. No reading waits for another one or for a write: a storage that never answers holds nothing up.
  // `due`: the reading before the write of a fresh choice, so its rejection is a failed saving.
  async function settle(due) {
    const mine = ++asked;
    let raw;
    try {
      raw = (await sync.get(THEME_KEY))[THEME_KEY];
    } catch {
      if (!due || !pressed || timer !== null) return;
      pressed = false; // the next try is a repeated saving, not a fresh choice
      failed = true;
      show();
      return;
    }
    if (timer !== null || mine < answered) return; // a newer choice reads again in its half second; an answer older than one already used says nothing
    answered = mine;
    readCopy();
    const synced = parseTheme(raw);
    const fresh = pressed; // whichever reading answers
    pressed = false;
    // later than this clock: another device has a wrong one, and the press made here is the later choice
    if (fresh && wins(synced) && synced.at > now()) take({ theme: held.theme, at: synced.at + 1 });
    if (wins(synced)) take(synced);
    else if (time(held) > time(synced) && (synced || raw === undefined || fresh || failed)) { // an unknown value is written over by a choice made here only
      if (!writing) return write();
      pressed = fresh; // compared again after the write that is on its way
      return;
    }
    failed = false;
    show();
  }

  // One write at a time, and always of the copy, not of what this tab chose: a choice of another tab made meanwhile is never undone.
  async function write() {
    const sent = held;
    writing = true;
    const saved = await sync.set({ [THEME_KEY]: `${sent.theme} ${sent.at}` }).then(() => true, () => false);
    failed = !saved && (failed || held === sent);
    writing = false;
    show();
    if (held !== sent && (saved || pressed)) await settle(pressed); // chosen or taken meanwhile: one more, also when this late write has covered a later value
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
      const value = event.key === THEME_KEY ? parseTheme(event.newValue) : null;
      if (!value || value.at < time(held)) return;
      readCopy();
      cancel(timer); // the other tab saves its choice and tells of a failure itself
      timer = null;
      pressed = failed = false;
      show();
    },
    choose(theme) {
      if (theme === (held?.theme ?? "system")) return;
      readCopy();
      take({ theme, at: Math.max(now(), time(held) + 1) });
      pressed = true;
      cancel(timer);
      timer = wait(() => {
        timer = null;
        void settle(true);
      }, THEME_SAVE_DELAY_MS);
    }
  };
}
