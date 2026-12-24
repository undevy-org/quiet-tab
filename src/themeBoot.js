// The chosen theme before the first drawing (docs/app-theme.md decision 6); the key and the format are those of theme.js.
try {
  const theme = /^(light|dark) \d{13}$/.exec(localStorage.getItem("quietTabTheme"))?.[1];
  if (theme) document.documentElement.dataset.theme = theme;
} catch { /* the system theme */ }
