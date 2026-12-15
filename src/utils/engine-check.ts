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
 * wait with no engine defined; a "found" report is sent the moment one is.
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
  connection?: { sendMessagePromise(msg: Record<string, unknown>): Promise<unknown> };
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
  return (document.querySelector('home-assistant') as (Element & { hass?: HassLike }) | null)?.hass;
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

/**
 * Starts the check. Called once from the entry point; idempotent.
 * `getHass` and `settleMs` are for tests.
 */
export function startEngineReport(getHass: () => HassLike | undefined = pageHass, settleMs = SETTLE_MS): Promise<void> {
  if (started) return Promise.resolve();
  started = true;
  return run(getHass, settleMs);
}

async function run(getHass: () => HassLike | undefined, settleMs: number): Promise<void> {
  const defined = whenEngineDefined().then(() => true);
  const first = await Promise.race([defined, sleep(settleMs).then(() => false)]);
  // hass usually exists long before; on a slow start, give it a little longer.
  let hass = getHass();
  for (let i = 0; !hass && i < 30; i++) {
    await sleep(1000);
    hass = getHass();
  }
  if (first || engineFound(hass)) {
    await reportEngine(hass, true);
    return;
  }
  await reportEngine(hass, false);
  // An engine that turns up later still clears the issue.
  await defined;
  await reportEngine(getHass() ?? hass, true);
}

/** Test helper. */
export function resetEngineReportForTests(): void {
  started = false;
}
