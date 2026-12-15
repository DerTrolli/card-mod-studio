// card-mod / UIX missing (v1.1.0, issue #44), live: the Repairs issue the
// optional integration raises from an admin's browser report, the panel's
// banner with install links, and the My Home Assistant install link.
//   node engine_check.mjs                 (card-mod rig, tokens.json)
//   RIG=uix TOKENS_FILE=… node engine_check.mjs   (UIX rig: only the "found" steps)
// Needs custom_components/card_mod_studio in the rig's config and its entry
// added (integration_check.mjs adds it). "No engine" is the rig with card-mod's
// file answered with a 404 (it is an extra_module_url on the card-mod rig);
// "late card-mod" loads it by hand 5 s after the page, the way a plain
// dashboard resource can arrive. SHOTS_DIR=… saves screenshots.
// Prints PASS/FAIL per step and "N/M checks passed".
import * as D from './click-driver.mjs';

const RIG = process.env.RIG || 'cm';
const SHOTS = process.env.SHOTS_DIR;
const SETTLE = 20000; // SETTLE_MS in src/utils/engine-check.ts
const URLPATH = 'qa-engine';
const results = [];
const need = (cond, msg) => { if (!cond) throw new Error(msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const step = async (name, fn) => {
  try {
    const detail = await fn();
    results.push(true);
    console.log('PASS', name, detail ?? '');
  } catch (e) {
    results.push(false);
    console.log('FAIL', name, '-', String(e.message || e).split('\n')[0]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/engine-fail-${results.length}.png` }).catch(() => {});
  }
};
const shot = (name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : Promise.resolve());
const ws = async (msg) => {
  await page.waitForFunction(() => document.querySelector('home-assistant')?.hass?.connection, null, { timeout: 30000 });
  return page.evaluate((m) => document.querySelector('home-assistant').hass.connection.sendMessagePromise(m), msg);
};
const issue = async () => (await ws({ type: 'repairs/list_issues' })).issues.find((i) => i.domain === 'card_mod_studio' && i.issue_id === 'no_style_engine');
const waitIssue = async (want, timeout) => {
  const end = Date.now() + timeout;
  for (;;) {
    const has = !!(await issue());
    if (has === want || Date.now() > end) return has;
    await wait(1000);
  }
};

const h = await D.launch({ rig: RIG, ...(process.env.TOKENS_FILE ? { tokensFile: process.env.TOKENS_FILE } : {}) });
const { page, ha } = h;
const blockCardMod = () => page.route(/\/local\/card-mod\.js(\?.*)?$/, (r) => r.fulfill({ status: 404, body: 'blocked' }));
const unblock = () => page.unroute(/\/local\/card-mod\.js(\?.*)?$/);
const banner = () => D.studioPanel(page).locator('.warning-banner.no-engine');

async function openEditorStudio() {
  // A navigation right after another can be aborted by the first one: once more.
  await D.gotoDashboard(page, URLPATH, { engine: false }).catch(() => D.gotoDashboard(page, URLPATH, { engine: false }));
  await D.enterEditMode(page);
  await D.openCardEditor(page, 0);
  return D.openStudio(page);
}

try {
  await D.seedDashboard(page, URLPATH, [{ type: 'tile', entity: 'light.kitchen_lights' }]);
  const entries = await ws({ type: 'config_entries/get', domain: 'card_mod_studio' });
  if (!entries.length) throw new Error('the integration has no entry on this rig: run integration_check.mjs (KEEP) or add it first');

  // A "found" report wins until Home Assistant restarts or the entry reloads
  // (a later "missing" from another browser is ignored): reload the entry to
  // start a step from nothing.
  const reloadEntry = async () => {
    const [e] = await ws({ type: 'config_entries/get', domain: 'card_mod_studio' });
    await D.haFetch(h, 'POST', `/api/config/config_entries/entry/${e.entry_id}/reload`);
    await wait(1500);
  };
  await reloadEntry();

  if (RIG === 'uix') await step('UIX loaded on the server: even a "missing" report raises nothing; the page reports "found"', async () => {
    await ws({ type: 'card_mod_studio/engine_status', found: false });
    need(!(await issue()), 'issue raised although UIX is loaded');
    const frames = [];
    page.on('websocket', (s) => s.on('framesent', (f) => { if (String(f.payload).includes('engine_status')) frames.push(String(f.payload)); }));
    await page.goto(`${ha}/${URLPATH}/0`, { waitUntil: 'domcontentloaded' });
    await wait(SETTLE + 5000);
    need(!(await issue()), 'issue raised');
    need(frames.length === 1 && frames[0].includes('"found":true'), JSON.stringify(frames));
    return frames[0];
  });

  if (RIG !== 'uix') await step('with the engine: a raised issue is cleared by the page\'s report', async () => {
    await ws({ type: 'card_mod_studio/engine_status', found: false });
    need(await issue(), 'fixture: issue not raised');
    await page.goto(`${ha}/${URLPATH}/0`, { waitUntil: 'domcontentloaded' });
    need(!(await waitIssue(false, SETTLE + 10000)), 'issue still there');
    return 'cleared';
  });

  if (RIG === 'cm') {
    await step('without card-mod: no report before the wait, the issue after it', async () => {
      await reloadEntry(); // forget the step before's "found"
      await blockCardMod();
      const t0 = Date.now();
      await page.goto(`${ha}/${URLPATH}/0`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.cardModStudio, null, { timeout: 30000 });
      need(await page.evaluate(() => !customElements.get('card-mod')), 'card-mod still defined');
      await wait(Math.max(0, SETTLE - 5000 - (Date.now() - t0)));
      need(!(await issue()), 'issue raised before the wait was over');
      need(await waitIssue(true, 20000), 'no issue after the wait');
      const i = await issue();
      need(i.severity === 'warning' && i.translation_placeholders.card_mod_url.includes('lovelace-card-mod'), JSON.stringify(i).slice(0, 200));
      return `raised after ~${Math.round((Date.now() - t0) / 1000)} s`;
    });

    await step('Settings → Repairs shows it with the install links', async () => {
      await page.goto(`${ha}/config/repairs`, { waitUntil: 'domcontentloaded' });
      const row = page.getByText('Card Style Studio needs card-mod or UIX').first();
      await row.waitFor({ state: 'visible', timeout: 20000 });
      await shot('engine-repairs-list');
      await row.click();
      const link = page.getByRole('link', { name: 'card-mod', exact: true }).first();
      await link.waitFor({ state: 'visible', timeout: 15000 });
      const hrefs = await page.getByRole('link').evaluateAll((as) => as.map((a) => a.href));
      need(hrefs.some((x) => x.includes('owner=thomasloven&repository=lovelace-card-mod')), 'no card-mod link');
      need(hrefs.some((x) => x.includes('owner=Lint-Free-Technology&repository=uix')), 'no UIX link');
      need(await page.getByText(/browser_mod is a different add-on/).first().isVisible(), 'no browser_mod note');
      await shot('engine-repairs-issue');
      await page.keyboard.press('Escape');
    });

    await step('the panel shows the banner with both install links and the browser_mod note', async () => {
      const panel = await openEditorStudio();
      const b = banner();
      await b.waitFor({ state: 'visible', timeout: 10000 });
      const hrefs = await b.locator('a').evaluateAll((as) => as.map((a) => [a.textContent.trim(), a.href, a.target]));
      need(hrefs.length === 3, JSON.stringify(hrefs));
      need(hrefs[0][0] === 'card-mod' && hrefs[0][1].includes('lovelace-card-mod') && hrefs[0][2] === '_blank', JSON.stringify(hrefs[0]));
      need(hrefs[1][0] === 'UIX' && hrefs[1][1].includes('repository=uix'), JSON.stringify(hrefs[1]));
      need(hrefs[2][1].includes('wiki/card-mod-vs-UIX'), JSON.stringify(hrefs[2]));
      need((await b.innerText()).includes('browser_mod'), 'no browser_mod note');
      await panel.evaluate((p) => p.scrollIntoView());
      await shot('engine-banner');
      await D.cancelCard(page);
    });

    await step('late card-mod: the banner goes away and the issue clears, no "missing" report', async () => {
      need(await issue(), 'fixture: issue should still be raised from the step before');
      await page.goto(`${ha}/${URLPATH}/0`, { waitUntil: 'domcontentloaded' });
      await openEditorStudio();
      await banner().waitFor({ state: 'visible', timeout: 10000 });
      const sent = [];
      page.on('websocket', (s) => s.on('framesent', (f) => { if (String(f.payload).includes('engine_status')) sent.push(String(f.payload)); }));
      await unblock();
      await page.evaluate(() => import('/local/card-mod.js?late=1'));
      await banner().waitFor({ state: 'detached', timeout: 10000 });
      need(!(await waitIssue(false, 15000)), 'issue not cleared');
      await D.cancelCard(page);
      return 'banner gone, issue cleared';
    });

    await step('late card-mod from a fresh load (5 s after the page): only a "found" report', async () => {
      await reloadEntry();
      await ws({ type: 'card_mod_studio/engine_status', found: false });
      need(await issue(), 'fixture: issue not raised');
      await blockCardMod();
      const frames = [];
      page.on('websocket', (s) => s.on('framesent', (f) => { if (String(f.payload).includes('engine_status')) frames.push(String(f.payload)); }));
      await page.goto(`${ha}/${URLPATH}/0`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.cardModStudio, null, { timeout: 30000 });
      await wait(5000);
      await unblock();
      await page.evaluate(() => import('/local/card-mod.js?late=2'));
      need(!(await waitIssue(false, 10000)), 'issue not cleared');
      await wait(SETTLE + 2000);
      need(!(await issue()), 'issue raised again');
      need(frames.length === 1 && frames[0].includes('"found":true'), JSON.stringify(frames));
      return frames[0];
    });

    const comps = await page.evaluate(() => document.querySelector('home-assistant').hass.config.components);
    if (!comps.includes('my')) console.log('SKIP the My Home Assistant link steps: this rig has no `my` integration (default_config loads it; add `my:` to configuration.yaml)');
    else {
      // The link goes through the store's own My-link handler; on 2026.11 the
      // Marketplace asks once for its risk confirmation, then opens the item.
      const myLink = async (q, name) => {
        await page.goto(`${ha}/_my_redirect/hacs_repository?${q}`, { waitUntil: 'domcontentloaded' });
        const agree = page.getByText('I understand the risks and agree');
        if (await agree.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)) {
          await agree.click();
          await page.getByRole('button', { name: 'Continue' }).click();
        }
        await page.waitForURL((u) => !u.pathname.includes('_my_redirect'), { timeout: 20000 }).catch(() => {});
        await wait(4000);
        await shot(`engine-my-link-${name}`);
        const url = page.url().replace(ha, '');
        need(!url.includes('_my_redirect'), `stayed on ${url}`);
        return url;
      };
      await step('the install link (My Home Assistant redirect) opens the store page for card-mod', () =>
        myLink('owner=thomasloven&repository=lovelace-card-mod&category=plugin', 'card-mod'));
      await step('… and for UIX', () =>
        myLink('owner=Lint-Free-Technology&repository=uix&category=integration', 'uix'));
    }
  }

  if (RIG === 'cm') await step('after a "found", a "missing" from another browser raises nothing', async () => {
    await ws({ type: 'card_mod_studio/engine_status', found: true });
    await ws({ type: 'card_mod_studio/engine_status', found: false });
    need(!(await issue()), 'issue raised');
  });

  await step('no console errors from the Studio', async () => {
    const mine = h.errors.filter((e) => /card.style.studio|card-mod-studio|engine_status/i.test(e));
    need(!mine.length, mine.join(' | ').slice(0, 300));
    return `${h.errors.length} other error(s)`;
  });
} finally {
  // Leave the rig as found: the page with the engine reports "found".
  await ws({ type: 'card_mod_studio/engine_status', found: true }).catch(() => {});
  console.log(`${results.filter(Boolean).length}/${results.length} checks passed`);
  await h.close();
}
