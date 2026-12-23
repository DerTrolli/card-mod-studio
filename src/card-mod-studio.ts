/**
 * card-mod-studio.ts — Plugin entry point.
 *
 * This file is the single module that Home Assistant loads as a Lovelace resource.
 * It does six things:
 *   1. Guards against being loaded twice (e.g. with different ?v= cache-busters)
 *   2. Registers our Lit web components with the browser
 *   3. Starts the injection engine that patches the HA card editor
 *   4. Starts the Bubble Card repair (utils/bubble-heal.ts)
 *   5. Tells the optional integration whether card-mod or UIX is there
 *      (utils/engine-check.ts), for its Repairs issue
 *   6. Styles the view icons in the dashboard header (utils/view-icon.ts)
 *
 * To load this plugin in Home Assistant go to:
 *   Settings → Dashboards → ⋮ → Resources → + Add Resource
 *   URL:  /local/card-mod-studio.js?v=0.1.0
 *   Type: JavaScript Module
 */

import './editor/cms-panel.js';
import './editor/cms-tab.js';
import './components/cms-color-picker.js';
import { startInjector } from './editor/cms-injector.js';
import { startSectionInjector } from './editor/cms-section-injector.js';
import { startViewInjector } from './editor/cms-view-injector.js';
import { startViewIcons } from './utils/view-icon.js';
import { isCardModInstalled, isUixInstalled } from './utils/dom-helpers.js';
import { startBubbleHeal } from './utils/bubble-heal.js';
import { startEngineReport } from './utils/engine-check.js';
import type { CardModStudioMeta } from './types/index.js';

declare const __APP_VERSION__: string;
const VERSION = __APP_VERSION__;

// ---------------------------------------------------------------------------
// Guard against double-loading
// ---------------------------------------------------------------------------

if (window.cardModStudio) {
  console.warn(
    `[Card Style Studio] Already loaded (v${window.cardModStudio.version}). ` +
      `Skipping load of v${VERSION}. ` +
      `If you see duplicate "Style" buttons, clear your browser cache.`,
  );
} else {
  const meta: CardModStudioMeta = { version: VERSION, injected: false };
  window.cardModStudio = meta;

  // Check for card-mod/UIX at load time and warn immediately so the user sees
  // it in the browser console even before they open any card editor.
  const cardModPresent = isCardModInstalled();
  const uixPresent = isUixInstalled();
  if (!cardModPresent && !uixPresent) {
    console.warn(
      '[Card Style Studio] Neither card-mod nor UIX is detected yet. ' +
        'Install one of them first (via the Marketplace on HA 2026.11+, or HACS on older versions). ' +
        'The style editor UI will still open, but generated YAML will not apply until one is present.',
    );
  } else if (uixPresent && !cardModPresent) {
    console.info('[Card Style Studio] UIX detected ✓');
  } else {
    console.info('[Card Style Studio] card-mod detected ✓');
  }

  // With the integration set up, an admin's browser reports what it found
  // (a Repairs issue when neither engine is there, issue #44).
  void startEngineReport();

  // Start the injection engine asynchronously.
  // It blocks internally until hui-dialog-edit-card is defined by HA.
  startInjector()
    .then(() => {
      meta.injected = true;
      console.info(
        `%c CARD STYLE STUDIO %c v${VERSION} `,
        'color: white; background: #03a9f4; font-weight: bold; padding: 2px 4px; border-radius: 3px 0 0 3px;',
        'color: #03a9f4; background: #fff; font-weight: bold; padding: 2px 4px; border-radius: 0 3px 3px 0; border: 1px solid #03a9f4;',
      );
    })
    .catch((err: unknown) => {
      console.error('[Card Style Studio] Injection failed:', err);
    });
  // Sections views' "Section configuration" dialog (defined lazily by HA).
  startSectionInjector().catch((err: unknown) => {
    console.error('[Card Style Studio] Section-dialog injection failed:', err);
  });
  // The "Edit view" dialog, and the view icons it styles in the header (#46).
  startViewInjector().catch((err: unknown) => {
    console.error('[Card Style Studio] View-dialog injection failed:', err);
  });
  startViewIcons().catch((err: unknown) => {
    console.error('[Card Style Studio] View icons could not be started:', err);
  });
  // Bubble cards whose style engine attached before the card was ready
  // (a card-mod / UIX race with Bubble Card) get their style back.
  startBubbleHeal();
}
