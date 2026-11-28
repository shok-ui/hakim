const STORAGE_KEY = 'hakim.theme';
const DARK_MEDIA = '(prefers-color-scheme: dark)';

function readInitialTheme() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Storage unavailable - fall through to the OS preference.
  }
  return window.matchMedia?.(DARK_MEDIA).matches ? 'dark' : 'light';
}

function apply(theme) {
  document.documentElement.dataset.theme = theme;
}

// Tiny theme controller shared by every page. The choice persists in
// localStorage; the very first visit follows the OS color scheme.
export function getInitialTheme() {
  const theme = readInitialTheme();
  apply(theme);
  return theme;
}

export function setTheme(theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Keep applying even when storage is unavailable.
  }
  apply(theme);
}
