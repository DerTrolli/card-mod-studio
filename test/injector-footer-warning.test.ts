/**
 * The "Could not find ha-button[slot=secondaryAction]" warning: up to 1.1.0
 * it fired every time a card dialog closed (a closed dialog renders nothing,
 * and `updated` still runs), 4–6 times per editing session while the Style
 * button worked. Now: nothing for an empty (closed) dialog, and once per page
 * when the footer is really missing from a dialog that shows something.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { injectButton, resetInjectorWarningForTests } from '../src/editor/cms-injector.js';

const dialog = (children: Array<{ tagName: string }>) =>
  ({
    shadowRoot: {
      children,
      querySelector: () => null, // no Style button yet, no footer button
    },
  }) as unknown as Parameters<typeof injectButton>[0];

const el = (tag: string) => ({
  tagName: tag.toUpperCase(),
  id: '',
  className: '',
  classList: [] as string[],
  getAttribute: () => null,
});

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetInjectorWarningForTests();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('the missing-footer warning', () => {
  it('stays quiet for a closed dialog (empty shadow root)', () => {
    for (let i = 0; i < 6; i++) injectButton(dialog([]));
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once per page when an open dialog has no footer button', () => {
    injectButton(dialog([el('ha-dialog')]));
    injectButton(dialog([el('ha-dialog')]));
    injectButton(dialog([]));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('Shadow root direct children: ha-dialog');
  });
});
