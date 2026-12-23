/** View icons in the dashboard header (issue #46): storage, rules, applying. */
import { describe, it, expect, vi } from 'vitest';
import { applyViewIcons, blinkAnimation, currentLook, readViewIcon, syncBlink, withViewIcon, type ViewIconConfig } from '../src/utils/view-icon.js';
import type { HomeAssistant } from '../src/types/index.js';

const hass = (states: Record<string, string | { state: string; attributes: object }>) => ({
  states: Object.fromEntries(Object.entries(states).map(([id, s]) =>
    [id, typeof s === 'string' ? { state: s, attributes: {} } : s])),
}) as unknown as HomeAssistant;

const view = (view_icon: unknown, extra = {}) => ({ title: 'Batteries', card_style_studio: { view_icon }, ...extra });
const STATUS = view({
  entity: 'input_select.battery',
  rules: [
    { operator: 'is', value: 'warning', color: 'orange' },
    { operator: 'is', value: 'error', color: 'red', blink: 'fast' },
  ],
  default_color: 'brown',
});
const look = (v: unknown, state: string, id = 'input_select.battery') => currentLook(readViewIcon(v), hass({ [id]: state }));

describe('view icon rules', () => {
  it('maps a status to a colour and a blink speed', () => {
    expect(look(STATUS, 'warning')).toEqual({ color: 'orange', blink: 'none' });
    expect(look(STATUS, 'error')).toEqual({ color: 'red', blink: 'fast' });
    expect(look(STATUS, 'something new')).toEqual({ color: 'brown', blink: 'none' });
  });

  it('keeps the normal look while the entity is unavailable, unknown or missing', () => {
    expect(look(STATUS, 'unavailable')).toBeNull();
    expect(look(STATUS, 'unknown')).toBeNull();
    expect(look(STATUS, 'error', 'sensor.other')).toBeNull();
    const own = view({ entity: 's.x', rules: [{ operator: 'is', value: 'unavailable', color: 'grey', blink: 'slow' }] });
    expect(look(own, 'unavailable', 's.x')).toEqual({ color: 'grey', blink: 'slow' });
  });

  it('compares numbers, most specific first, and never reads a dead sensor as 0', () => {
    const v = view({ entity: 's.x', rules: [
      { operator: '<', value: 50, color: 'orange' }, { operator: '<', value: 20, color: 'red' }] });
    expect(look(v, '10', 's.x')?.color).toBe('red');
    expect(look(v, '30.5', 's.x')?.color).toBe('orange');
    expect(look(v, '80', 's.x')).toBeNull();
    expect(look(v, 'unavailable', 's.x')).toBeNull();
    expect(look(v, '', 's.x')).toBeNull();
  });

  it('reads an attribute', () => {
    const c = readViewIcon(view({ entity: 's.x', attribute: 'level', rules: [{ operator: '>', value: 5, color: 'red' }] }));
    expect(currentLook(c, hass({ 's.x': { state: 'off', attributes: { level: 7 } } }))?.color).toBe('red');
    expect(currentLook(c, hass({ 's.x': { state: '9', attributes: {} } }))).toBeNull();
  });

  it('an unfinished text rule never matches', () => {
    const v = view({ entity: 's.x', rules: [{ operator: 'is-not', value: '', color: 'red' }] });
    expect(look(v, 'on', 's.x')).toBeNull();
  });
});

describe('view icon storage', () => {
  it('round-trips without losing other or newer keys', () => {
    const stored = { title: 'B', cards: [], card_style_studio: { future: 1, view_icon: {
      entity: 's.x', later: 'kept', rules: [{ operator: 'is', value: 'on', color: 'red', blink: 'slow', note: 'kept' }] } } };
    expect(withViewIcon(stored, readViewIcon(stored))).toEqual(stored);
  });

  it('removes its key completely, and only its own', () => {
    expect(withViewIcon(STATUS, null)).toEqual({ title: 'Batteries' });
    expect(withViewIcon({ card_style_studio: { future: 1, view_icon: {} } }, null)).toEqual({ card_style_studio: { future: 1 } });
  });

  it('does not change the view it is given', () => {
    const before = JSON.stringify(STATUS);
    withViewIcon(STATUS, null);
    expect(JSON.stringify(STATUS)).toBe(before);
  });

  it.each([undefined, null, 'x', [], {}, view(null), view([]), view('x')])('ignores %j', (v) => {
    expect(readViewIcon(v)).toBeNull();
  });

  it('drops unusable rules and accepts unquoted on/off from a YAML dashboard', () => {
    const c = readViewIcon(view({ entity: 's.x', default_blink: 'warp', rules: [
      null, 'x', { operator: '~', value: 1 }, { operator: '<', value: 'abc' }, { operator: 'is' },
      { value: true, color: 'red' }, { operator: '<', value: '5', color: 'blue', blink: 'warp' }] })) as ViewIconConfig;
    expect(c.rules.map((r) => [r.operator, r.value, r.blink])).toEqual([['is', 'on', 'none'], ['<', 5, 'none']]);
    expect(c.default_blink).toBe('none');
  });
});

/** Just enough DOM for the header. */
class El {
  props = new Map<string, string>();
  writes = 0;
  constructor(public panel: string | null = null, public icon: El | null = null) {}
  style = {
    setProperty: (p: string, v: string, prio: string) => { this.writes++; this.props.set(p, `${v} !${prio}`); },
    removeProperty: (p: string) => { this.writes++; this.props.delete(p); },
  };
  getAttribute() { return this.panel; }
  querySelector() { return this.icon; }
}

function header(views: unknown[], tabs: El[]) {
  const added: unknown[] = [];
  vi.stubGlobal('document', { createElement: () => ({}) });
  const root = { added, appendChild: (n: unknown) => added.push(n), addEventListener: vi.fn(), querySelector: () => added[0] ?? null, querySelectorAll: () => tabs };
  return { shadowRoot: root, lovelace: { config: { views } }, hass: hass({ 'input_select.battery': 'error' }) };
}
type Root = Parameters<typeof applyViewIcons>[0];

describe('applying to the header', () => {
  it('styles the right tab, follows the state, and restores the normal look', () => {
    const icon = new El();
    const plain = new El();
    const h = header([{ title: 'Home' }, STATUS], [new El('0', plain), new El('1', icon)]);
    applyViewIcons(h as unknown as Root);
    expect(icon.props.get('color')).toBe('red !important');
    expect(icon.props.get('animation')).toBe(`${blinkAnimation('fast')} !important`);
    expect(plain.writes).toBe(0);

    const writes = icon.writes; // the same state again must not restart the animation
    applyViewIcons(h as unknown as Root);
    expect(icon.writes).toBe(writes);

    h.hass = hass({ 'input_select.battery': 'unavailable' });
    applyViewIcons(h as unknown as Root);
    expect(icon.props.size).toBe(0);
    expect(h.shadowRoot.added).toHaveLength(1);
  });

  it('a rule without blinking also stops a blinking theme', () => {
    const icon = new El();
    const h = header([STATUS], [new El('0', icon)]);
    h.hass = hass({ 'input_select.battery': 'warning' });
    applyViewIcons(h as unknown as Root);
    expect(icon.props.get('animation')).toBe('none !important');
  });

  it('follows the views when they are reordered or lose their rules', () => {
    const a = new El(), b = new El();
    const h = header([STATUS, {}], [new El('0', a), new El('1', b)]);
    applyViewIcons(h as unknown as Root);
    h.lovelace.config.views = [{}, STATUS];
    applyViewIcons(h as unknown as Root);
    expect([a.props.size, b.props.get('color')]).toEqual([0, 'red !important']);
    h.lovelace.config.views = [{}, {}];
    applyViewIcons(h as unknown as Root);
    expect(b.props.size).toBe(0);
  });

  it('styles the title of a view without an icon', () => {
    const tab = new El('0');
    applyViewIcons(header([STATUS], [tab]) as unknown as Root);
    expect(tab.props.get('color')).toBe('red !important');
  });

  it('touches nothing on a dashboard without rules', () => {
    const h = header([{}, {}], [new El('0', new El())]);
    applyViewIcons(h as unknown as Root);
    expect(h.shadowRoot.added).toHaveLength(0);
    expect(h.shadowRoot.addEventListener).not.toHaveBeenCalled();
  });

  it('starts every blink from the same time zero', () => {
    const name = blinkAnimation('slow').split(' ')[0];
    const mine = { animationName: name, startTime: 1234 }, other = { animationName: 'other', startTime: 99 };
    const target = { getAnimations: () => [mine, other] };
    syncBlink({ animationName: 'other', target } as unknown as Event);
    expect(mine.startTime).toBe(1234);
    syncBlink({ animationName: name, target } as unknown as Event);
    expect([mine.startTime, other.startTime]).toEqual([0, 99]);
  });
});
