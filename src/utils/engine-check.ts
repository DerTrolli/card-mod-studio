/**
 * engine-check.ts — is card-mod or UIX there? (v1.1.0, issue #44)
 *
 * The Studio only writes styles; card-mod or UIX applies them. Without one of
 * them nothing shows on the cards, which is easy to miss (and easy to mix up
 * with browser_mod). So:
 *
 *  - the panel shows a banner with install links (cms-panel.ts), and takes
 *    it away as soon as an engine turns up — card-mod loaded as a plain
 *    dashboard resource can arrive after the Studio;
 *  - with the optional integration set up, an admin's browser tells it what
 *    it found once the page has settled, and the integration raises (or
 *    clears) a Repairs issue under Settings → System → Repairs.
 *
 * Only the browser can tell: card-mod has no server side, and it can be
 * loaded as a dashboard resource, from `frontend: extra_module_url` or from a
 * YAML dashboard's resources. A "missing" report is only sent after a long
 * wait with no engine defined, from a page that loaded a dashboard; a "found"
 * report is sent the moment one is. The integration lets a "found" win over a
 * later "missing" from another browser until Home Assistant restarts.
 */
import { isCardModInstalled, isUixInstalled } from './dom-helpers.js';

/** The engines' own Marketplace / HACS pages, via My Home Assistant. On
 *  2026.11 and newer the link opens the Marketplace (checked on 2026.11.0),
 *  on older Home Assistant HACS. */
export const INSTALL_LINKS = {
  cardMod:
    'https://my.home-assistant.io/redirect/hacs_repository/?owner=thomasloven&repository=lovelace-card-mod&category=plugin',
  uix: 'https://my.home-assistant.io/redirect/hacs_repository/?owner=Lint-Free-Technology&repository=uix&category=integration',
  /** Which one to pick. */
  compare: 'https://github.com/DerTrolli/card-mod-studio/wiki/card-mod-vs-UIX',
} as const;

/** How long a page gets to define an engine before it counts as missing. */
export const SETTLE_MS = 20_000;

const INTEGRATION = 'card_mod_studio';
const REPORT = `${INTEGRATION}/engine_status`;

interface HassLike {
  connection?: {
    sendMessagePromise(msg: Record<string, unknown>): Promise<unknown>;
    addEventListener?(event: 'ready', cb: () => void): void;
  };
  config?: { components?: string[] };
  user?: { is_admin?: boolean };
}

/** Resolves once card-mod or UIX has defined its element (never if neither does). */
export function whenEngineDefined(): Promise<void> {
  return Promise.race([customElements.whenDefined('card-mod'), customElements.whenDefined('uix-node')]).then(
    () => undefined,
  );
}

/** card-mod or UIX, as far as this page can tell right now. */
export function engineFound(hass?: HassLike): boolean {
  return isCardModInstalled() || isUixInstalled(hass);
}

/** The page's hass object (the Studio's entry point has none of its own). */
function pageHass(): HassLike | undefined {
  return document.querySelector<Element & { hass?: HassLike }>('home-assistant')?.hass;
}

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/**
 * Tells the integration what this page found. Only an admin's browser
 * reports (the command is admin-only), and only while the integration is
 * loaded. An older integration without the command answers with an error,
 * which is expected and kept quiet.
 */
export async function reportEngine(hass: HassLike | undefined, found: boolean): Promise<boolean> {
  if (!hass?.connection || !hass.user?.is_admin) return false;
  if (!hass.config?.components?.includes(INTEGRATION)) return false;
  try {
    await hass.connection.sendMessagePromise({ type: REPORT, found });
    return true;
  } catch {
    return false;
  }
}

let started = false;
/** What this page last reported (re-sent when the connection comes back). */
let lastReport: boolean | undefined;

/**
 * Starts the check. Called once from the entry point; idempotent.
 * `getHass` and `settleMs` are for tests.
 */
export function startEngineReport(getHass: () => HassLike | undefined = pageHass, settleMs = SETTLE_MS): Promise<void> {
  if (started) return Promise.resolve();
  started = true;
  return run(getHass, settleMs);
}

/** A dashboard has loaded on this page, and with it the dashboard resources
 *  (card-mod among them, when it is one). */
const dashboardLoaded = () => customElements.get('hui-root') !== undefined;

async function send(getHass: () => HassLike | undefined, found: boolean): Promise<void> {
  lastReport = found;
  await reportEngine(getHass(), found);
}

/** hass with the user and the component list (they arrive with the first
 *  connection; on a slow start give it a little longer). */
async function waitForHass(getHass: () => HassLike | undefined): Promise<void> {
  for (let i = 0; i < 30; i++) {
    const hass = getHass();
    if (hass?.user && hass.config?.components) return;
    await sleep(1000);
  }
}

/** After Home Assistant restarts the issue is gone (it isn't kept over a
 *  restart) and the page doesn't reload: say it again on reconnect. */
function resendOnReconnect(getHass: () => HassLike | undefined): void {
  getHass()?.connection?.addEventListener?.('ready', () => {
    if (lastReport !== undefined) void reportEngine(getHass(), lastReport);
  });
}

async function run(getHass: () => HassLike | undefined, settleMs: number): Promise<void> {
  const defined = whenEngineDefined().then(() => true);
  let found = await Promise.race([defined, sleep(settleMs).then(() => false)]);
  // "Missing" only counts on a page that loaded a dashboard: the Studio
  // loaded some other way on a settings page proves nothing about card-mod
  // as a dashboard resource. Wait for a dashboard, then for its resources.
  while (!found && !dashboardLoaded()) {
    found = await Promise.race([defined, customElements.whenDefined('hui-root').then(() => false)]);
    if (!found) found = await Promise.race([defined, sleep(settleMs).then(() => false)]);
  }
  await waitForHass(getHass);
  resendOnReconnect(getHass);
  if (found || engineFound(getHass())) {
    await send(getHass, true);
    return;
  }
  await send(getHass, false);
  // An engine that turns up later still clears the issue.
  await defined;
  await send(getHass, true);
}

/** Test helper. */
export function resetEngineReportForTests(): void {
  started = false;
  lastReport = undefined;
}
