/**
 * Live check: view icons in the dashboard header (issue #46), through the
 * real "Edit view" dialog.
 *   node view_icon_check.mjs                                      (card-mod rig)
 *   RIG=uix TOKENS_FILE=$PWD/tokens-uix.json node view_icon_check.mjs
 */
import * as D from './click-driver.mjs';

const RIG = process.env.RIG || 'cm';
const SHOTS = process.env.SHOTS; // a folder for screenshots, optional
const U = 'qa-view-icons';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok && !process.env.VERBOSE ? '' : `  ${detail}`}`); };

const h = await D.launch({ rig: RIG, ...(process.env.TOKENS_FILE ? { tokensFile: process.env.TOKENS_FILE } : {}) });
const { page, ha } = h;
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && m.text().includes('Card Style Studio')) errors.push(m.text()); });
const shot = (n) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${n}-${RIG}.png` }) : null);
const ws = (m) => page.evaluate((m) => document.querySelector('home-assistant').hass.connection.sendMessagePromise(m), m);
const service = (domain, name, data) => D.haFetch(h, 'POST', `/api/services/${domain}/${name}`, data);
const until = async (fn, ms = 5000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await fn()) return true; return false; };
const tabs = () => page.locator('hui-root ha-tab-group-tab[data-path]').evaluateAll((ts) => ts.map((t) => {
  const el = t.querySelector('ha-icon') ?? t;
  const a = el.getAnimations().find((x) => x.animationName?.startsWith('cstudio-view'));
  return { path: t.dataset.path, icon: el !== t, color: getComputedStyle(el).color, anim: a ? a.effect.getTiming().duration : 0, start: a?.startTime ?? null, inline: el.getAttribute('style') ?? '' };
}));
const tab = async (path) => (await tabs()).find((t) => t.path === path);
const stored = async () => (await ws({ type: 'lovelace/config', url_path: U, force: true })).views;
const RED = 'rgb(255, 0, 0)', GREEN = 'rgb(0, 128, 0)', BLUE = 'rgb(0, 0, 255)';
const L = 'light.bed_light', L2 = 'light.ceiling_lights';
const cards = [{ type: 'tile', entity: L }];
const rules = (entity, extra = {}) => ({ view_icon: { entity, rules: [
  { operator: 'is', value: 'on', color: 'red', blink: 'fast' }, { operator: 'is', value: 'off', color: 'green' }], ...extra } });
const load = async (path) => { await page.goto(`${ha}/${U}/${path}`, { waitUntil: 'domcontentloaded' }); await page.locator('hui-root ha-tab-group-tab[data-path]').first().waitFor({ timeout: 20000 }); await wait(1500); };
const openViewDialog = async (path) => {
  await page.locator(`hui-root ha-tab-group-tab[data-path="${path}"] ha-icon-button[title="Edit view"]`).click();
  await page.locator('hui-dialog-edit-view cms-tab-button').waitFor({ timeout: 8000 });
  await wait(600);
};
const dlg = page.locator('hui-dialog-edit-view');
const panel = dlg.locator('cms-view-panel');

try {
  await D.seedDashboard(page, U, cards);
  await service('light', 'turn_off', { entity_id: [L, L2] });
  await ws({ type: 'lovelace/config/save', url_path: U, config: { title: 'Views', views: [
    { title: 'Home', path: 'home', icon: 'mdi:home', cards },
    { title: 'Batteries', path: 'batteries', icon: 'mdi:battery', cards },
    { title: 'Same', path: 'one', icon: 'mdi:web', cards, card_style_studio: rules(L) },
    { title: 'Same', path: 'two', icon: 'mdi:car', cards, card_style_studio: rules(L2) },
    { title: 'Text only', path: 'text', cards, card_style_studio: rules(L) },
    { title: 'Both', path: 'both', icon: 'mdi:cat', show_icon_and_title: true, cards, card_style_studio: rules(L) },
  ] } });

  // --- the header ---------------------------------------------------------
  await load('one');
  const native = (await tab('home')).color;
  check('active and inactive icons take their colour', (await tab('one')).color === GREEN && (await tab('two')).color === GREEN, JSON.stringify(await tabs()));
  check('a title-only view colours its title', (await tab('text')).color === GREEN && !(await tab('text')).icon);
  check('icon and title: the icon is coloured', (await tab('both')).color === GREEN && (await tab('both')).icon);
  check('views without rules are untouched', (await tab('home')).inline === '' && (await tab('batteries')).inline === '');

  await service('light', 'turn_on', { entity_id: L });
  check('a state change recolours and blinks, live', await until(async () => { const t = await tab('one'); return t.color === RED && t.anim === 2000; }), JSON.stringify(await tab('one')));
  check('only the views of that entity change', (await tab('two')).color === GREEN && (await tab('two')).anim === 0);
  await wait(730); // the second one starts in the middle of the first one's blink
  await service('light', 'turn_on', { entity_id: L2 });
  await until(async () => (await tab('two')).start === 0);
  const phases = await page.locator('hui-root ha-tab-group-tab[data-path] ha-icon').evaluateAll((is) => is.map((i) => i.getAnimations().find((a) => a.animationName?.startsWith('cstudio-view'))).filter(Boolean).map((a) => a.currentTime % 2000));
  check('icons that started at different times blink in step', phases.length === 3 && Math.max(...phases) - Math.min(...phases) < 1, JSON.stringify(phases));
  await service('light', 'turn_on', { entity_id: L, brightness: 90 });
  await wait(800);
  check('other updates do not disturb the blinking', (await tab('one')).start === 0);

  // A theme's card-mod-root / uix-root rules, as in the issue.
  await page.evaluate(async ({ tag }) => {
    const find = (r) => { for (const e of r.querySelectorAll('*')) { if (e.localName === 'hui-root') return e; const x = e.shadowRoot && find(e.shadowRoot); if (x) return x; } return null; };
    await customElements.get(tag).applyToElement(find(document), 'qa-theme', { style: '[aria-label="Same"], [aria-label="Same"] ha-icon, [aria-label="Home"] ha-icon { color: blue !important; animation: none !important; }' });
  }, { tag: RIG === 'uix' ? 'uix-node' : 'card-mod' });
  await until(async () => (await tab('home')).color === BLUE);
  check('a theme keeps styling other views; the Studio wins on its own', (await tab('home')).color === BLUE && (await tab('one')).color === RED && (await tab('one')).anim === 2000);
  await shot('header');
  // The other way round: the theme blinks, the matching rule doesn't.
  await page.evaluate(async ({ tag }) => {
    const find = (r) => { for (const e of r.querySelectorAll('*')) { if (e.localName === 'hui-root') return e; const x = e.shadowRoot && find(e.shadowRoot); if (x) return x; } return null; };
    await customElements.get(tag).applyToElement(find(document), 'qa-theme', { style: '@keyframes qa { 50% { opacity: 0 } } ha-tab-group-tab ha-icon { animation: qa 1s infinite !important; }' });
  }, { tag: RIG === 'uix' ? 'uix-node' : 'card-mod' });
  await service('light', 'turn_off', { entity_id: L });
  const anim = (path) => page.locator(`hui-root ha-tab-group-tab[data-path="${path}"] ha-icon`).evaluate((e) => getComputedStyle(e).animationName);
  await until(async () => (await anim('home')) === 'qa' && (await tab('one')).color === GREEN);
  check('a rule without blinking stops a blinking theme', (await anim('home')) === 'qa' && (await anim('one')) === 'none', `${await anim('home')} ${await anim('one')}`);

  // Without card-mod and UIX.
  const engines = /card-mod\.js|uix\.js/i;
  await page.route(engines, (r) => r.fulfill({ status: 404, body: '' }));
  await load('one');
  await service('light', 'turn_on', { entity_id: L });
  await until(async () => (await tab('one')).anim === 2000);
  check('works without card-mod and UIX', (await page.evaluate(() => !customElements.get('card-mod') && !customElements.get('uix-node'))) && (await tab('one')).color === RED && (await tab('one')).anim === 2000);
  await page.unroute(engines);

  // --- the dialog -----------------------------------------------------------
  await service('light', 'turn_off', { entity_id: [L, L2] });
  await load('batteries');
  await D.enterEditMode(page); await wait(800);
  await openViewDialog('batteries');
  await dlg.locator('cms-tab-button').click();
  await panel.waitFor();
  check('Style replaces the form', !(await dlg.locator('hui-view-editor').isVisible()) && (await panel.isVisible()));
  // Copy the rules of another view, then pick this view's own entity.
  await panel.locator('select.copy-from').selectOption({ index: 1 });
  await D.pickEntity(panel.locator('cms-entity-picker'), L2); await wait(400);
  await panel.getByRole('button', { name: /add rule/i }).click();
  const last = panel.locator('.rule:not(.default-rule)').last();
  check('a new text rule starts from the state right now', (await last.locator('input.text-value').inputValue()) === 'off');
  await last.locator('input.text-value').fill('error'); await last.locator('input.text-value').blur();
  await last.locator('select.blink').selectOption('slow');
  await wait(300); await shot('dialog');
  await dlg.locator('cms-tab-button').click();
  check('closing Style brings the form back', (await dlg.locator('hui-view-editor').isVisible()) && (await panel.count()) === 0);
  await dlg.getByRole('textbox', { name: /title/i }).first().fill('Batteries 2'); await wait(300);
  await dlg.getByRole('button', { name: /^save$/i }).click();
  await until(async () => (await stored())[1].title === 'Batteries 2');
  const v = (await stored())[1];
  const vi = v.card_style_studio?.view_icon;
  check('saved with the view, next to a native change', v.title === 'Batteries 2' && vi?.entity === L2 && vi.rules.length === 3 && vi.rules[2].value === 'error' && vi.rules[2].blink === 'slow', JSON.stringify(v));
  check('the header follows without a reload, in edit mode', await until(async () => (await tab('batteries')).color === GREEN), JSON.stringify(await tab('batteries')));

  await wait(800); await openViewDialog('batteries');
  check('a reopened dialog starts with its form', await dlg.locator('hui-view-editor').isVisible());
  await dlg.locator('cms-tab-button').click(); await panel.waitFor();
  check('and the Studio shows the stored rules', (await panel.locator('.rule:not(.default-rule)').count()) === 3);
  await dlg.locator('ha-dialog-header ha-icon-button[slot="trigger"]').click();
  await dlg.locator('ha-dropdown-item[value="toggle-mode"]').click(); await wait(700);
  check('YAML mode closes the Studio', (await panel.count()) === 0 && (await dlg.locator('ha-yaml-editor').isVisible()));
  await dlg.locator('ha-dialog-header ha-icon-button[slot="trigger"]').click();
  await dlg.locator('ha-dropdown-item[value="toggle-mode"]').click(); await wait(500);
  await dlg.locator('cms-tab-button').click(); await panel.waitFor();
  await panel.locator('.remove-all').click(); await wait(300);
  await dlg.getByRole('button', { name: /^save$/i }).click();
  check('removing it leaves nothing behind', await until(async () => !('card_style_studio' in (await stored())[1])));
  check('and the icon gets its normal look back', await until(async () => { const t = await tab('batteries'); return t.inline === '' && t.color !== GREEN; }), JSON.stringify([native, await tab('batteries')]));

  // Reduced motion: the colour, not the blinking.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await service('light', 'turn_on', { entity_id: L });
  await until(async () => (await tab('one')).color === RED);
  check('reduced motion keeps the colour and drops the blinking', (await tab('one')).color === RED && (await tab('one')).anim === 0);
  check('no page errors', errors.length === 0, errors.join(' | '));
} catch (e) {
  failed++; console.log('FAIL  stopped:', String(e.stack || e).slice(0, 700)); await shot('error');
} finally {
  await h.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
