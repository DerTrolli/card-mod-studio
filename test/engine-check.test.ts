/**
 * The card-mod / UIX check (src/utils/engine-check.ts, issue #44): what an
 * admin's browser reports to the integration, and when. The live behaviour
 * (the Repairs issue appearing and clearing) is checked on the rigs.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  INSTALL_LINKS,
  reportEngine,
  resetEngineReportForTests,
  startEngineReport,
} from '../src/utils/engine-check.js';

/** A registry with whenDefined, so an engine can be defined "later". */
class Registry {
  private defs = new Map<string, unknown>();
  private waiting = new Map<string, Array<() => void>>();
  define(name: string, ctor: unknown) {
    this.defs.set(name, ctor);
    (this.waiting.get(name) ?? []).forEach((r) => r());
  }
  get(name: string) { return this.defs.get(name); }
  whenDefined(name: string) {
    if (this.defs.has(name)) return Promise.resolve();
    return new Promise<void>((r) => this.waiting.set(name, [...(this.waiting.get(name) ?? []), r]));
  }
}

const g = globalThis as Record<string, unknown>;
let saved: Record<string, unknown>;
let registry: Registry;

const hassWith = (o: { admin?: boolean; components?: string[]; fail?: boolean } = {}) => {
  const sent: unknown[] = [];
  const ready: Array<() => void> = [];
  const hass = {
    user: { is_admin: o.admin ?? true },
    config: { components: o.components ?? ['card_mod_studio'] },
    reconnect: () => ready.forEach((cb) => cb()),
    connection: {
      addEventListener: (ev: string, cb: () => void) => { if (ev === 'ready') ready.push(cb); },
      sendMessagePromise: vi.fn(async (m: unknown) => {
        sent.push(m);
        if (o.fail) throw { code: 'unknown_command' };
        return null;
      }),
    },
  };
  return { hass, sent };
};

beforeEach(() => {
  saved = { customElements: g.customElements, window: g.window, document: g.document };
  registry = new Registry();
  registry.define('hui-root', class {}); // a dashboard page, unless a test says otherwise
  g.customElements = registry;
  g.window = globalThis;
  g.document = { querySelector: () => null };
  resetEngineReportForTests();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  Object.assign(g, saved);
});

describe('reportEngine', () => {
  it('sends one boolean, only from an admin, only with the integration loaded', async () => {
    const a = hassWith();
    expect(await reportEngine(a.hass, false)).toBe(true);
    expect(a.sent).toEqual([{ type: 'card_mod_studio/engine_status', found: false }]);

    const notAdmin = hassWith({ admin: false });
    expect(await reportEngine(notAdmin.hass, false)).toBe(false);
    expect(notAdmin.sent).toEqual([]);

    const noIntegration = hassWith({ components: [] });
    expect(await reportEngine(noIntegration.hass, false)).toBe(false);
    expect(noIntegration.sent).toEqual([]);

    expect(await reportEngine(undefined, false)).toBe(false);
  });

  it('keeps quiet when an older integration doesn\'t know the command', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const old = hassWith({ fail: true });
    expect(await reportEngine(old.hass, true)).toBe(false);
    expect(err).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    err.mockRestore();
    warn.mockRestore();
  });
});

describe('startEngineReport', () => {
  it('reports "found" at once when card-mod is already defined', async () => {
    registry.define('card-mod', class {});
    const { hass, sent } = hassWith();
    await startEngineReport(() => hass, 20_000);
    expect(sent).toEqual([{ type: 'card_mod_studio/engine_status', found: true }]);
  });

  it('reports "missing" only after the wait, and "found" when card-mod turns up later', async () => {
    const { hass, sent } = hassWith();
    const done = startEngineReport(() => hass, 20_000);
    await vi.advanceTimersByTimeAsync(19_000);
    expect(sent).toEqual([]);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(sent).toEqual([{ type: 'card_mod_studio/engine_status', found: false }]);
    registry.define('card-mod', class {});
    await done;
    expect(sent).toEqual([
      { type: 'card_mod_studio/engine_status', found: false },
      { type: 'card_mod_studio/engine_status', found: true },
    ]);
  });

  it('a late card-mod (a plain dashboard resource) within the wait: only "found"', async () => {
    const { hass, sent } = hassWith();
    const done = startEngineReport(() => hass, 20_000);
    await vi.advanceTimersByTimeAsync(5_000);
    registry.define('card-mod', class {});
    await done;
    expect(sent).toEqual([{ type: 'card_mod_studio/engine_status', found: true }]);
  });

  it('UIX loaded on the server counts as found, even before its element is defined', async () => {
    const { hass, sent } = hassWith({ components: ['card_mod_studio', 'uix'] });
    const done = startEngineReport(() => hass, 20_000);
    await vi.advanceTimersByTimeAsync(20_000);
    await done;
    expect(sent).toEqual([{ type: 'card_mod_studio/engine_status', found: true }]);
  });

  it('a page without a dashboard never reports "missing"; once a dashboard loads, after the wait', async () => {
    registry = new Registry();
    g.customElements = registry;
    const { hass, sent } = hassWith();
    void startEngineReport(() => hass, 20_000);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sent).toEqual([]);
    registry.define('hui-root', class {});
    await vi.advanceTimersByTimeAsync(19_000);
    expect(sent).toEqual([]);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(sent).toEqual([{ type: 'card_mod_studio/engine_status', found: false }]);
  });

  it('says it again when the connection comes back (Home Assistant restarted)', async () => {
    const { hass, sent } = hassWith();
    void startEngineReport(() => hass, 20_000);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(sent).toHaveLength(1);
    hass.reconnect();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([
      { type: 'card_mod_studio/engine_status', found: false },
      { type: 'card_mod_studio/engine_status', found: false },
    ]);
  });

  it('runs once per page', async () => {
    registry.define('uix-node', class {});
    const { hass, sent } = hassWith();
    await startEngineReport(() => hass, 20_000);
    await startEngineReport(() => hass, 20_000);
    expect(sent).toHaveLength(1);
  });
});

describe('the install links', () => {
  it('are the same in the panel and in the integration\'s Repairs issue', () => {
    const py = readFileSync(resolve(__dirname, '../custom_components/card_mod_studio/const.py'), 'utf8');
    expect(py).toContain(`"card_mod_url": "${INSTALL_LINKS.cardMod}"`);
    expect(py).toContain(`"uix_url": "${INSTALL_LINKS.uix}"`);
    expect(py).toContain(`ENGINE_LEARN_MORE_URL = "${INSTALL_LINKS.compare}"`);
  });
});
