/**
 * Keeps Escape inside the page.
 *
 * In the macOS app, WebKit hands every key the page does not claim to the window, and the window
 * answers Escape by leaving full screen. In normal mode codemirror-vim deliberately lets Escape
 * through, so the second Escape threw the player out of full screen. Claiming the key is enough:
 * `preventDefault` does not stop it from reaching the editor, the dialogs or the keystroke counter.
 * Listens in the bubble phase, after the editor has decided. An input method that is composing
 * keeps its Escape.
 */
export function keepEscapeInPage(target: EventTarget): void {
  target.addEventListener('keydown', (event) => {
    const e = event as KeyboardEvent;
    if (e.key === 'Escape' && !e.isComposing) e.preventDefault();
  });
}
