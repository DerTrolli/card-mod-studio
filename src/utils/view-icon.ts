/**
 * view-icon.ts — colour and blinking for a view's icon in the dashboard
 * header, depending on an entity (issue #46).
 *
 * card-mod and UIX style the header (`hui-root`) from themes only; neither
 * reads a style from a view. So the Studio stores rules in the view's config
 * and applies them itself: after each `hui-root` update (Home Assistant hands
 * it every state change) the rules are compared with the current state and the
 * result is set on the tab's icon. No template, no engine needed, and the
 * inline `!important` wins over a theme's `card-mod-root`.
 *
 * Stored on the view (part of the 1.x formats — only extend it):
 *
 *   card_style_studio:
 *     view_icon:
 *       entity: input_select.battery_status
 *       attribute: level            # optional
 *       rules:                      # number rules sort like Threshold Colors
 *         - { operator: is, value: error, color: red, blink: fast }
 *       default_color: green        # optional: when no rule matches
 *       default_blink: slow         # optional
 */
import type { HomeAssistant, ThresholdRule } from '../types/index.js';
import { sortThresholdRules } from '../generator/css-generator.js';
import { rawRuleValue } from './threshold-rules.js';
import { animationName } from './studio-names.js';

export const VIEW_KEY = 'card_style_studio';
export const HUI_ROOT_ELEMENT = 'hui-root';

export type Blink = 'none' | 'slow' | 'normal' | 'fast';
/** Seconds per blink. Each divides the next, so different speeds line up. */
export const BLINK_SECONDS: Record<Exclude<Blink, 'none'>, number> = { slow: 8, normal: 4, fast: 2 };
export const BLINKS: readonly Blink[] = ['none', 'slow', 'normal', 'fast'];

export interface ViewIconRule extends ThresholdRule {
  blink?: Blink;
}
export interface ViewIconConfig {
  entity: string;
  attribute?: string;
  rules: ViewIconRule[];
  default_color?: string;
  default_blink?: Blink;
}
export interface ViewConfig {
  title?: string;
  icon?: string;
  path?: string;
  [key: string]: unknown;
}
export interface IconLook {
  color: string;
  blink: Blink;
}

const OPERATORS = new Set(['<', '<=', '>', '>=', '==', '!=', 'is', 'is-not']);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const blinkOf = (v: unknown): Blink => (BLINKS.includes(v as Blink) ? (v as Blink) : 'none');
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** A rule as stored (possibly by hand), or null when it can't be used. Fields
 *  this version doesn't know are kept. */
function readRule(raw: unknown, i: number): ViewIconRule | null {
  if (!isObject(raw)) return null;
  const operator = raw.operator === undefined ? 'is' : raw.operator;
  if (typeof operator !== 'string' || !OPERATORS.has(operator)) return null;
  let value = raw.value;
  // Unquoted `on` / `off` in a YAML-mode dashboard arrive as booleans.
  if (typeof value === 'boolean') value = value ? 'on' : 'off';
  const isText = operator === 'is' || operator === 'is-not';
  if (isText) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    value = String(value);
  } else {
    if (value === '' || value === null || value === undefined || !Number.isFinite(Number(value))) return null;
    value = Number(value);
  }
  return {
    ...raw,
    id: `view-rule-${i}`,
    operator: operator as ViewIconRule['operator'],
    value: value as string | number,
    color: text(raw.color),
    blink: blinkOf(raw.blink),
  };
}

/** The view's icon rules, or null when it has none. */
export function readViewIcon(view: unknown): ViewIconConfig | null {
  const own = isObject(view) ? view[VIEW_KEY] : undefined;
  const raw = isObject(own) ? own.view_icon : undefined;
  if (!isObject(raw)) return null;
  return {
    ...raw,
    entity: text(raw.entity),
    attribute: text(raw.attribute),
    rules: (Array.isArray(raw.rules) ? raw.rules : []).map(readRule).filter((r): r is ViewIconRule => r !== null),
    default_color: text(raw.default_color),
    default_blink: blinkOf(raw.default_blink),
  };
}

/** The view with these icon rules; null (or nothing set) removes them. */
export function withViewIcon(view: ViewConfig, config: ViewIconConfig | null): ViewConfig {
  const own: Record<string, unknown> = isObject(view[VIEW_KEY]) ? { ...(view[VIEW_KEY] as object) } : {};
  delete own.view_icon;
  if (config && (config.entity || config.rules.length)) {
    const { entity, attribute, rules, default_color, default_blink, ...unknown } = config;
    own.view_icon = {
      ...unknown,
      entity,
      ...(attribute ? { attribute } : {}),
      rules: rules.map((rule) => {
        const { blink, color, ...rest } = rule;
        delete (rest as Partial<ViewIconRule>).id;
        return { ...rest, ...(color ? { color } : {}), ...(blink && blink !== 'none' ? { blink } : {}) };
      }),
      ...(default_color ? { default_color } : {}),
      ...(default_blink && default_blink !== 'none' ? { default_blink } : {}),
    };
  }
  const next = { ...view };
  delete next[VIEW_KEY];
  if (Object.keys(own).length) next[VIEW_KEY] = own;
  return next;
}

function matches(rule: ViewIconRule, raw: string): boolean {
  if (rule.value === '') return false; // not filled in yet
  if (rule.operator === 'is') return raw === rule.value;
  if (rule.operator === 'is-not') return raw !== rule.value;
  const n = raw.trim() === '' ? NaN : Number(raw);
  if (!Number.isFinite(n)) return false; // an unavailable sensor is not 0
  const v = Number(rule.value);
  switch (rule.operator) {
    case '<': return n < v;
    case '<=': return n <= v;
    case '>': return n > v;
    case '>=': return n >= v;
    case '==': return n === v;
    default: return n !== v;
  }
}

/** What the icon looks like right now, or null for its normal look. */
export function currentLook(config: ViewIconConfig | null, hass: HomeAssistant | undefined): IconLook | null {
  if (!config?.entity || !config.rules.length) return null;
  const raw = rawRuleValue(hass, config.entity, config.attribute || undefined);
  if (raw === null) return null;
  const rule = (sortThresholdRules(config.rules) as ViewIconRule[]).find((r) => matches(r, raw));
  let look: IconLook;
  if (rule) look = { color: rule.color, blink: rule.blink ?? 'none' };
  else if (raw === 'unavailable' || raw === 'unknown') return null;
  else look = { color: config.default_color ?? '', blink: config.default_blink ?? 'none' };
  return look.color || look.blink !== 'none' ? look : null;
}

// ---------------------------------------------------------------------------
// Applying it to the header
// ---------------------------------------------------------------------------

const BLINK_NAME = animationName('view-blink');

/** Browsers asking for reduced motion get the colour without the blinking. */
export const BLINK_KEYFRAMES = `@media not (prefers-reduced-motion: reduce) {
  @keyframes ${BLINK_NAME} { 0%, 100% { opacity: 1; } 50% { opacity: 0.2; } }
}`;

export const blinkAnimation = (blink: Blink | undefined): string =>
  blink && blink !== 'none' ? `${BLINK_NAME} ${BLINK_SECONDS[blink]}s linear infinite` : '';

/** Icons with the same speed blink together, whenever each one started: every
 *  blink is counted from the page's own time zero. */
export function syncBlink(e: Event): void {
  if ((e as AnimationEvent).animationName !== BLINK_NAME) return;
  for (const a of (e.target as Element).getAnimations?.() ?? []) {
    if ((a as CSSAnimation).animationName === BLINK_NAME) a.startTime = 0;
  }
}

interface HuiRoot extends HTMLElement {
  hass?: HomeAssistant;
  lovelace?: { config?: { views?: unknown[] } };
  updated?: (changed: Map<PropertyKey, unknown>) => void;
  _cmsViewIconPatched?: boolean;
}

/** Home Assistant's view tab; the others are what earlier versions used. */
const TAB_SELECTOR = 'ha-tab-group-tab, sl-tab, paper-tab';
const STYLE_ID = 'cstudio-view-icon';
const applied = new WeakMap<Element, string>();
const prepared = new WeakSet<ShadowRoot>();

function setLook(el: HTMLElement, look: IconLook | null): void {
  const key = look ? `${look.color}|${look.blink}` : '';
  if ((applied.get(el) ?? '') === key) return;
  applied.set(el, key);
  const set = (prop: string, value: string) =>
    value ? el.style.setProperty(prop, value, 'important') : el.style.removeProperty(prop);
  set('color', look?.color ?? '');
  // A rule without blinking also stops a theme's.
  set('animation', look ? blinkAnimation(look.blink) || 'none' : '');
}

function prepare(root: ShadowRoot): void {
  if (!prepared.has(root)) root.addEventListener('animationstart', syncBlink);
  prepared.add(root);
  if (root.querySelector(`#${STYLE_ID}`)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = BLINK_KEYFRAMES;
  root.appendChild(style);
}

/** The views' rules, read once per saved dashboard config. */
const configsOf = new WeakMap<object, Array<ViewIconConfig | null>>();
function readViews(views: unknown[] | undefined): Array<ViewIconConfig | null> {
  if (!views) return [];
  let configs = configsOf.get(views);
  if (!configs) configsOf.set(views, (configs = views.map(readViewIcon)));
  return configs;
}

/** Brings every view tab of the header in line with its rules. */
export function applyViewIcons(huiRoot: HuiRoot): void {
  const root = huiRoot.shadowRoot;
  if (!root) return;
  const configs = readViews(huiRoot.lovelace?.config?.views);
  if (configs.some(Boolean)) prepare(root);
  else if (!prepared.has(root)) return; // never used on this dashboard
  root.querySelectorAll<HTMLElement>(TAB_SELECTOR).forEach((tab, i) => {
    const panel = tab.getAttribute('panel');
    const look = currentLook(configs[panel && /^\d+$/.test(panel) ? Number(panel) : i] ?? null, huiRoot.hass);
    const icon = tab.querySelector<HTMLElement>('ha-icon');
    if (icon) setLook(icon, look);
    // A view without an icon shows its title: that is styled instead.
    setLook(tab, icon ? null : look);
  });
}

function safely(huiRoot: HuiRoot): void {
  try {
    applyViewIcons(huiRoot);
  } catch (err) {
    console.error('[Card Style Studio] Could not style the view icons:', err);
  }
}

/** The dashboard that is open right now, if any. */
function openHuiRoot(): HuiRoot | null {
  let node: Element | null = document.querySelector('home-assistant');
  for (const tag of ['home-assistant-main', 'ha-panel-lovelace', HUI_ROOT_ELEMENT]) {
    node = node?.shadowRoot?.querySelector(tag) ?? null;
  }
  return node as HuiRoot | null;
}

/** Waits for Home Assistant's dashboard and keeps its view icons styled. */
export async function startViewIcons(): Promise<void> {
  await customElements.whenDefined(HUI_ROOT_ELEMENT);
  const proto = customElements.get(HUI_ROOT_ELEMENT)?.prototype as HuiRoot | undefined;
  if (!proto || proto._cmsViewIconPatched) return;
  proto._cmsViewIconPatched = true;
  const original = proto.updated;
  proto.updated = function (this: HuiRoot, changed: Map<PropertyKey, unknown>): void {
    original?.call(this, changed);
    safely(this);
  };
  // The dashboard may have rendered before the Studio loaded.
  const open = openHuiRoot();
  if (open) safely(open);
}
