export type ThemeChoice = 'system' | 'light' | 'dark'

const KEY = 'rello-theme'
const CHANGED = 'rello-theme-change'

const dark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

export function readTheme(): ThemeChoice {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}

/** Puts the theme on the page. "System" follows the phone's own setting. */
export function applyTheme(choice: ThemeChoice) {
  const resolved = choice === 'system' ? (dark() ? 'dark' : 'light') : choice
  document.documentElement.dataset.theme = resolved
}

export function saveTheme(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch {
    // Private windows can refuse storage. The theme still changes until the page closes.
  }
  applyTheme(choice)
  window.dispatchEvent(new Event(CHANGED))
}

export const subscribeTheme = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange)
  return () => window.removeEventListener(CHANGED, onChange)
}

/**
 * Runs in the page head, before anything is drawn, so a dark phone never flashes white.
 * It does the same as applyTheme and nothing else.
 */
export const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem('${KEY}');var d=s==='dark'||(s!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}})()`
