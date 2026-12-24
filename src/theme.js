// The theme (docs/app-theme.md): one string, "<choice> <time in ms>", in localStorage and in Chrome Sync; the later one wins.
export const THEME_KEY = "quietTabTheme";

export function parseTheme(value) {
  const match = typeof value === "string" ? /^(system|light|dark) (\d{13})$/.exec(value) : null;
  return match && { theme: match[1], at: Number(match[2]) };
}

export function applyTheme(root, theme) {
  if ((root.dataset.theme ?? "system") === theme) return;
  root.dataset.themeSwitch = ""; // no transitions (newtab.css)
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
  void root.offsetHeight; // computes the new styles now
  delete root.dataset.themeSwitch;
}

// `copy` is a function: the mere mention of localStorage can throw.
export function createTheme({ root, copy, sync, now = Date.now, wait = setTimeout, cancel = clearTimeout, onChange }) {
  let held = null; // the last known value; stands for the copy when localStorage is off
  let pressed = false; // chosen here and not yet compared with the synced value
  let mine = null; // chosen here and not yet known to be saved
  let theirs = null; // chosen in another tab, which saves it and tells of a failure
  let timer = null;
  let asked = 0;
  let answered = 0;
  let writing = false;
  let failed = false;
  const time = (value) => value?.at ?? 0;
  const wins = (value) => time(value) > time(held) || (value !== null && time(value) === time(held) && value.theme !== held?.theme);
  const state = () => ({ theme: held?.theme ?? "system", failed });

  function readCopy() {
    try {
      const stored = parseTheme(copy().getItem(THEME_KEY));
      if (wins(stored)) held = stored;
    } catch { /* `held` */ }
  }

  function show() {
    applyTheme(root, state().theme);
    onChange(state());
  }

  function take(value) {
    held = value;
    try {
      copy().setItem(THEME_KEY, `${value.theme} ${value.at}`);
    } catch { /* this page only */ }
    show();
    return value;
  }

  // `due`: the reading before the write of a fresh choice; its rejection is a failed saving. No reading waits for another one or for a write.
  async function settle(due) {
    const turn = ++asked;
    let raw;
    try {
      raw = (await sync.get(THEME_KEY))[THEME_KEY];
    } catch {
      if (!due || !pressed || timer !== null) return;
      pressed = false;
      failed = true;
      show();
      return;
    }
    if (timer !== null || turn < answered) return; // a newer choice or answer
    answered = turn;
    readCopy(); // the copy of now, not of when it was asked
    const synced = parseTheme(raw);
    const fresh = pressed;
    pressed = false;
    if (fresh && wins(synced) && synced.at > now()) mine = take({ theme: held.theme, at: synced.at + 1 }); // from a wrong clock: the press is later
    if (wins(synced)) take(synced);
    else if (time(held) > time(synced) && (synced || raw === undefined || held === mine)) { // only a choice made here replaces an unknown value
      if (!writing) return write();
      pressed = fresh; // write() compares again
      return;
    }
    if (synced) {
      failed = false;
      mine = null;
    }
    show();
  }

  async function write() {
    const sent = held;
    writing = true;
    const saved = await sync.set({ [THEME_KEY]: `${sent.theme} ${sent.at}` }).then(() => true, () => false);
    failed = saved ? failed && held !== sent : failed || (held === sent && sent !== theirs);
    if (saved && mine === sent) mine = null;
    writing = false;
    show();
    if (held !== sent) await settle(pressed);
  }

  return {
    get state() {
      return state();
    },
    refresh() {
      theirs = null;
      readCopy();
      show();
      return settle(false);
    },
    onStorage(event) {
      const value = event.key === THEME_KEY ? parseTheme(event.newValue) : null;
      if (!value || value.at < time(held)) return;
      readCopy();
      theirs = held;
      cancel(timer);
      timer = null;
      pressed = failed = false;
      show();
    },
    choose(theme) {
      if (theme === state().theme) return;
      readCopy();
      mine = take({ theme, at: Math.max(now(), time(held) + 1) });
      pressed = true;
      cancel(timer);
      timer = wait(() => {
        timer = null;
        void settle(true);
      }, 500);
    }
  };
}
