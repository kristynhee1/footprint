// Which look the globe has: soft felt (the default) or LEGO-style bricks.
// The choice is saved in this browser. Switching takes a picture of the globe, reloads the page so the
// whole world is built again in the other look, and then slowly dissolves the picture into the new globe,
// seen from the same side.
const KEY = 'theme';
const SWITCHED = 'theme-switched'; // the camera view, kept for one page load
const SHOT = 'theme-shot';         // the picture of the old globe (index.html shows it straight away)
let saved = null;
let view = null;
try {
  saved = localStorage.getItem(KEY);
  const note = sessionStorage.getItem(SWITCHED);
  sessionStorage.removeItem(SWITCHED);
  if (note) view = JSON.parse(note);
} catch { /* storage blocked or note unreadable */ }

export const THEME = saved === 'lego' ? 'lego' : 'felt';
export const isFelt = THEME === 'felt';
/** True right after the person switched the look, so the page does not greet them again. */
export const justSwitched = !!view;
/** Where the camera was when the person switched, so the new globe shows the same side. */
export const lastView = view && view.position ? view : null;

const root = document.documentElement;
root.dataset.theme = THEME;
if (justSwitched) root.classList.add('theme-in');

/** Call once the new globe and its landmarks are built: the old picture dissolves into it. */
export function revealGlobe() {
  if (!justSwitched || root.classList.contains('theme-shown')) return;
  // wait a few frames so the first, heavier frames are drawn before the fade starts
  let frames = 2;
  const tick = () => (--frames ? requestAnimationFrame(tick) : root.classList.add('theme-shown'));
  requestAnimationFrame(tick);
  setTimeout(() => document.getElementById('theme-shot')?.remove(), 3000);
}

let leaving = false;
/** view: { position, autoRotate } of the camera; picture: a data URL of the globe as it looks now. */
export function switchTheme(view, picture) {
  if (leaving) return;
  leaving = true;
  try {
    localStorage.setItem(KEY, isFelt ? 'lego' : 'felt');
    sessionStorage.setItem(SWITCHED, JSON.stringify(view || {}));
  } catch { /* storage blocked */ }
  try { if (picture) sessionStorage.setItem(SHOT, picture); } catch { /* too big: switch without the dissolve */ }
  location.reload();
}
