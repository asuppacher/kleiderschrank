/**
 * Keeps two CSS variables in step with the part of the screen that is really
 * visible: --vv-top and --vv-height. On the iPhone the keyboard covers the
 * lower part of the page without making the page smaller, so sheets and
 * dialogs use these values to stay above the keyboard.
 */
export function installViewportTracking(): void {
  const vv = window.visualViewport;
  if (!vv) return;
  const root = document.documentElement;
  let frame = 0;
  const update = () => {
    frame = 0;
    root.style.setProperty('--vv-top', `${Math.max(0, Math.round(vv.offsetTop))}px`);
    root.style.setProperty('--vv-height', `${Math.round(vv.height)}px`);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  vv.addEventListener('resize', schedule);
  vv.addEventListener('scroll', schedule);
  update();
}

/** Closes the on-screen keyboard by blurring a focused text field outside `keep`. */
export function dismissKeyboard(keep?: Element | null): void {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return;
  if (keep && keep.contains(active)) return;
  if (active.matches('input, textarea, select, [contenteditable="true"]')) active.blur();
}
