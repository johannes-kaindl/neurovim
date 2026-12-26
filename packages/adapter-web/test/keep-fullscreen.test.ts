import { keepEscapeInPage } from '../src/keep-fullscreen';

function press(target: EventTarget, key: string, init: { isComposing?: boolean } = {}): Event {
  const e = Object.assign(new Event('keydown', { cancelable: true }), { key, isComposing: false, ...init });
  target.dispatchEvent(e);
  return e;
}

describe('keepEscapeInPage', () => {
  it('claims Escape, so macOS does not pass it on to the window and leave full screen', () => {
    const page = new EventTarget();
    keepEscapeInPage(page);
    expect(press(page, 'Escape').defaultPrevented).toBe(true);
  });

  it('leaves every other key alone', () => {
    const page = new EventTarget();
    keepEscapeInPage(page);
    for (const key of ['j', 'Tab', 'Enter', 'F11']) expect(press(page, key).defaultPrevented).toBe(false);
  });

  it('leaves Escape to an input method that is composing', () => {
    const page = new EventTarget();
    keepEscapeInPage(page);
    expect(press(page, 'Escape', { isComposing: true }).defaultPrevented).toBe(false);
  });

  it('does not hide Escape from the handlers of the game', () => {
    const page = new EventTarget();
    keepEscapeInPage(page);
    let seen = 0;
    page.addEventListener('keydown', () => { seen += 1; });
    press(page, 'Escape');
    expect(seen).toBe(1);
  });
});
