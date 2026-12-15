/**
 * cms-injector — the core injection engine for Card Style Studio.
 *
 * Strategy (verified against card-mod source and HA frontend source)
 * ------------------------------------------------------------------
 * We patch `hui-dialog-edit-card` (NOT `hui-card-element-editor`).
 * This is the same element card-mod patches for its brush icon indicator.
 * The dialog's shadow root contains `ha-button[slot=secondaryAction]` —
 * confirmed by the card-mod source at:
 *   src/patch/hui-card-element-editor.ts → HuiDialogEditCardPatch
 *
 * The card config lives on the dialog as `_cardConfig` (seen in card-mod source).
 * The hass instance is also available on the dialog.
 *
 * The patch overrides `updated()` on the prototype. This fires after every
 * HA re-render of the dialog, giving us a stable insertion point.
 *
 * Key corrections vs initial implementation
 * ------------------------------------------
 * - Target: hui-dialog-edit-card (not hui-card-element-editor)
 * - Config property: _cardConfig (not _config, not value)
 * - Injection point: ha-button[slot=secondaryAction] — confirmed from card-mod
 * - Our button needs slot="secondaryAction" to appear in the same footer area
 */

import { HA_DIALOG_ELEMENT, HA_CARD_EDITOR_ELEMENT } from '../utils/dom-helpers.js';
import type { CardModCardConfig, HomeAssistant } from '../types/index.js';
import { languageOfHass, setHomeAssistantLanguage } from '../i18n/index.js';
import { initSettings } from '../utils/settings-storage.js';

const CMS_BUTTON_ATTR = 'data-cms-injected';
const CMS_PANEL_ID = 'cms-style-panel';
/** Set on hui-card-element-editor while the Studio panel is shown. */
const CMS_OPEN_ATTR = 'data-cms-studio-open';
const CMS_COVER_STYLE_ID = 'cms-cover-style';

/**
 * While the Studio is open, HA's own editor (form or YAML) and HA's own
 * preview sit underneath the panel. On a theme with a translucent card or
 * dialog background ("glass" themes) they showed through it and the panel
 * became unreadable (issue #36). Hiding them — `visibility`, so the dialog
 * keeps its size and HA's editor stays alive — leaves the panel over the
 * theme's own dialog surface; it also keeps Tab out of the hidden editor.
 * The panel re-shows itself (`visibility: visible` on its host).
 *
 * Same structure on HA 2025.9, 2026.2, 2026.9 and 2026.10 (checked live):
 * `.content > .element-editor > hui-card-element-editor` and
 * `.content > .element-preview`. The two rules are separate so a browser
 * without :has() still hides the editor.
 */
const COVER_CSS = `
  ${HA_CARD_EDITOR_ELEMENT}[${CMS_OPEN_ATTR}] { visibility: hidden; }
  :has(> ${HA_CARD_EDITOR_ELEMENT}[${CMS_OPEN_ATTR}]) ~ .element-preview { visibility: hidden; }
`;

function ensureCoverStyle(root: ShadowRoot): void {
  if (root.getElementById(CMS_COVER_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = CMS_COVER_STYLE_ID;
  style.textContent = COVER_CSS;
  root.appendChild(style);
}

// Confirmed by card-mod source: this is the selector that finds the
// Cancel/Save buttons inside hui-dialog-edit-card's shadow root.
const SECONDARY_ACTION_SELECTOR = 'ha-button[slot=secondaryAction]';

// ---------------------------------------------------------------------------
// Types for the internal HA element shape we interact with
// ---------------------------------------------------------------------------

interface HuiDialogEditCard extends HTMLElement {
  /** The card config object. Name confirmed from card-mod source. */
  _cardConfig?: CardModCardConfig;
  /** The HA instance — inherited from parent. */
  hass?: HomeAssistant;
  /** True while the dialog shows the visual editor, false for the YAML one. */
  _GUImode?: boolean;
  /** False while the visual editor cannot be used (the card editor reported
   *  an error or no GUI editor): the "Show visual editor" switch is disabled. */
  _guiModeAvailable?: boolean;
  /** Guard flag so multiple CMS loads don't double-patch. */
  _cmsPatched?: boolean;
}

// ---------------------------------------------------------------------------
// Panel toggle — shows/hides cms-panel inside hui-card-element-editor
// ---------------------------------------------------------------------------

/**
 * Returns the best shadow root to host the cms-panel.
 *
 * We target hui-card-element-editor's shadow root so the panel overlays
 * the card config area (left pane) rather than appearing outside the dialog.
 * Falls back to the dialog's own shadow root if the editor isn't found.
 */
function getPanelHost(dialog: HuiDialogEditCard): ShadowRoot | null {
  const root = dialog.shadowRoot;
  if (!root) return null;
  const cardEditor = root.querySelector(HA_CARD_EDITOR_ELEMENT);
  return cardEditor?.shadowRoot ?? root;
}

/**
 * Attempts to expand the HA dialog to use more vertical space. A short-content
 * card (e.g. tile with only a couple of native fields) otherwise produces a
 * dialog too small for our 2-column panel, forcing constant internal scrolling.
 *
 * HA has (as of the "Web Awesome" dialog redesign) two different dialog
 * implementations in the wild, so this targets both:
 *
 * - Legacy MDC-based `ha-dialog`: setting `--mdc-dialog-max-height` directly
 *   on `ha-dialog` works.
 * - Current `ha-dialog`, which wraps a `<wa-dialog>` custom element whose own
 *   shadow root contains the actual native `<dialog part="dialog">` that
 *   controls rendered size: `--mdc-dialog-max-height` on `ha-dialog` (or any
 *   custom property on `wa-dialog` itself) is a no-op here — confirmed
 *   empirically against a live HA instance (getComputedStyle inspection of
 *   the nested shadow roots) — only a style set directly on that innermost
 *   `<dialog>` element takes effect. We use `max-height` (not `height`) so a
 *   card with genuinely little content still sizes to fit it rather than
 *   always taking the full 92vh.
 *
 * Both branches are no-ops (silently, via optional chaining) if their target
 * structure isn't found, so a future HA redesign degrades gracefully instead
 * of throwing — same tradeoff as the rest of this file's selectors.
 */
function tryExpandDialog(dialog: HuiDialogEditCard): void {
  const root = dialog.shadowRoot;
  if (!root) return;

  const haDialog = root.querySelector('ha-dialog') as HTMLElement | null;
  if (haDialog) {
    haDialog.style.setProperty('--mdc-dialog-max-height', '92vh');

    const nativeDialogEl = haDialog.shadowRoot
      ?.querySelector('wa-dialog')
      ?.shadowRoot?.querySelector('dialog') as HTMLElement | null;
    nativeDialogEl?.style.setProperty('max-height', '92vh');
  }

  // Force hui-card-element-editor to be tall enough for our 2-column panel.
  // Without this, a simple card with few native options produces a tiny dialog.
  const cardEditor = root.querySelector('hui-card-element-editor') as HTMLElement | null;
  if (cardEditor) {
    // hui-card-element-editor has no explicit `display` set on current HA, so
    // it defaults to `inline` — and min-height (like height/max-height) is a
    // no-op on inline elements per the CSS spec. Confirmed empirically: with
    // display left as-is, min-height:72vh silently did nothing (stayed at its
    // ~364px content height); forcing block unblocks it (grows to the full
    // 720px), which is also what lets the wa-dialog max-height fix above
    // actually matter — the outer dialog only grows because this inner
    // content now genuinely needs the room.
    cardEditor.style.display = 'block';
    cardEditor.style.minHeight = '72vh';
  }
}

function togglePanel(dialog: HuiDialogEditCard, active: boolean): void {
  const host = getPanelHost(dialog);
  if (!host) return;

  let panel = host.getElementById(CMS_PANEL_ID) as
    | import('./cms-panel.js').CmsPanel
    | null;

  // The attribute lives on the panel's own host element, so it can't outlive
  // the panel when HA re-creates the editor.
  const dialogRoot = dialog.shadowRoot;
  const cardEditor = dialogRoot?.querySelector(HA_CARD_EDITOR_ELEMENT);
  if (dialogRoot && cardEditor) {
    ensureCoverStyle(dialogRoot);
    cardEditor.toggleAttribute(CMS_OPEN_ATTR, active);
  }

  if (active) {
    tryExpandDialog(dialog);
    if (!panel) {
      panel = document.createElement('cms-panel') as import('./cms-panel.js').CmsPanel;
      panel.id = CMS_PANEL_ID;
      panel.config = dialog._cardConfig;
      panel.hass = dialog.hass;
      host.appendChild(panel);
    } else {
      panel.config = dialog._cardConfig;
      panel.hass = dialog.hass;
      // '' (not 'block'): an inline display:block would beat the :host
      // display:flex rule and break the panel's column layout/scrolling on
      // every re-show after a hide (audit BUG-10).
      panel.style.display = '';
    }
  } else {
    if (panel) {
      panel.style.display = 'none';
    }
  }
}

/**
 * "Show code editor" / "Show visual editor" flips the dialog's `_GUImode`
 * state, but the Studio panel covers both editors — so the switch looked
 * like it did nothing. Close the Studio (and un-press Style) when the mode
 * really changes; pending Studio edits are already in `_cardConfig`.
 * `_GUImode` is read from Lit's changed-properties map, not the button's
 * (translated) label. The first render has no previous value — ignored.
 *
 * Not a user switch: Home Assistant itself falls back to the code editor when
 * the card's editor reports an error (an unknown `custom:` card whose element
 * is not defined, an invalid config). That flip arrives a moment after the
 * dialog opens, with the visual-editor switch disabled
 * (`_guiModeAvailable === false`) — closing the Studio then made the Style
 * button look dead on such a card. The panel works there (generic modules,
 * Advanced CSS), so it stays open.
 * Exported for tests.
 */
export function closeStudioOnModeSwitch(
  dialog: HuiDialogEditCard,
  changedProps: Map<PropertyKey, unknown>,
): void {
  if (!changedProps.has('_GUImode')) return;
  const was = changedProps.get('_GUImode');
  if (was === undefined || was === dialog._GUImode) return;
  if (dialog._GUImode === false && dialog._guiModeAvailable === false) return;
  const tab = dialog.shadowRoot?.querySelector(`[${CMS_BUTTON_ATTR}]`) as
    | { active?: boolean }
    | null
    | undefined;
  if (!tab?.active) return;
  tab.active = false;
  togglePanel(dialog, false);
}

// ---------------------------------------------------------------------------
// Button injection — inserts cms-tab-button next to the existing Cancel button
// ---------------------------------------------------------------------------

let warnedNoFooter = false;

/** Test helper. */
export function resetInjectorWarningForTests(): void {
  warnedNoFooter = false;
}

/** Exported for tests. */
export function injectButton(dialog: HuiDialogEditCard): void {
  const root = dialog.shadowRoot;
  if (!root) return;

  // Already injected into this dialog instance?
  if (root.querySelector(`[${CMS_BUTTON_ATTR}]`)) return;

  // card-mod confirms this selector finds the footer button(s) inside
  // hui-dialog-edit-card's shadow root. The button is a light-DOM child
  // of <ha-dialog> (rendered by hui-dialog-edit-card's template) slotted
  // into ha-dialog's "secondaryAction" slot.
  const existingButton = root.querySelector(SECONDARY_ACTION_SELECTOR);

  if (!existingButton) {
    // A closed dialog renders nothing: after Cancel / Save its shadow root is
    // empty and `updated` still runs. Not a missing footer (this was the false
    // warning, once per closed dialog, up to 1.1.0).
    if (root.children.length === 0) return;
    // Really missing while the dialog shows something (a Home Assistant
    // change): say so once per page, not on every re-render.
    if (warnedNoFooter) return;
    warnedNoFooter = true;
    // Log exactly what IS in the shadow root so the developer can debug.
    const children = Array.from(root.children).map(
      (el) =>
        el.tagName.toLowerCase() +
        (el.id ? `#${el.id}` : '') +
        (el.className ? `.${[...el.classList].join('.')}` : '') +
        (el.getAttribute('slot') ? `[slot=${el.getAttribute('slot')}]` : ''),
    );
    console.warn(
      '[Card Style Studio] Could not find ha-button[slot=secondaryAction] in ' +
        'hui-dialog-edit-card shadow root. Style button will not appear. ' +
        'This may be caused by a Home Assistant update. ' +
        'Shadow root direct children: ' +
        (children.length ? children.join(', ') : '(none)') +
        '\nPlease report at https://github.com/dertrolli/card-mod-studio/issues',
    );
    return;
  }

  // The Style button is shown before the panel exists: settle its language here.
  setHomeAssistantLanguage(languageOfHass(dialog.hass));
  void initSettings(dialog.hass);
  const tabButton = document.createElement('cms-tab-button');
  tabButton.setAttribute(CMS_BUTTON_ATTR, 'true');
  // Must carry slot="secondaryAction" so it appears in the same footer area
  // as the existing Cancel button — it's slotted into ha-dialog.
  tabButton.setAttribute('slot', 'secondaryAction');

  tabButton.addEventListener('cms-tab-toggle', (ev: Event) => {
    const detail = (ev as CustomEvent<{ active: boolean }>).detail;
    togglePanel(dialog, detail.active);
  });

  // Insert before the Cancel button so Style appears to its left.
  existingButton.parentNode?.insertBefore(tabButton, existingButton);
}

// ---------------------------------------------------------------------------
// Prototype patch — hooks into hui-dialog-edit-card's Lit lifecycle
// ---------------------------------------------------------------------------

function patchDialogElement(DialogClass: CustomElementConstructor): void {
  // PropertyKey covers string | number | symbol — matches Lit's PropertyValues map key type.
  const proto = DialogClass.prototype as HuiDialogEditCard & {
    updated?: (changedProps: Map<PropertyKey, unknown>) => void;
  };

  if (proto._cmsPatched) {
    console.info(
      '[Card Style Studio] Dialog already patched by another Studio instance, skipping.',
    );
    return;
  }
  proto._cmsPatched = true;

  const originalUpdated = proto.updated;

  proto.updated = function (
    this: HuiDialogEditCard,
    changedProps: Map<PropertyKey, unknown>,
  ): void {
    // Always call the original first — HA's own render must complete before we query.
    if (originalUpdated) {
      originalUpdated.call(this, changedProps);
    }

    try {
      closeStudioOnModeSwitch(this, changedProps);
    } catch (err) {
      console.error('[Card Style Studio] Error closing Studio on editor switch:', err);
    }

    // Defer by one animation frame so the shadow DOM is fully settled.
    requestAnimationFrame(() => {
      try {
        injectButton(this);

        // Keep panel config in sync whenever HA re-renders the dialog
        // (e.g. user changes a config value in the native editor).
        const host = getPanelHost(this);
        if (!host) return;
        const panel = host.getElementById(CMS_PANEL_ID) as
          | import('./cms-panel.js').CmsPanel
          | null;
        if (panel && panel.style.display !== 'none') {
          panel.config = this._cardConfig;
          panel.hass = this.hass;
        }
      } catch (err) {
        console.error('[Card Style Studio] Error during injection:', err);
      }
    });
  };

  console.info('[Card Style Studio] hui-dialog-edit-card patched successfully.');
}

// ---------------------------------------------------------------------------
// Sync injection — handles dialogs already open at plugin load time
// ---------------------------------------------------------------------------

function injectIntoExistingDialogs(): void {
  document.querySelectorAll<HuiDialogEditCard>(HA_DIALOG_ELEMENT).forEach((dialog) => {
    requestAnimationFrame(() => {
      try {
        injectButton(dialog);
      } catch (err) {
        console.error('[Card Style Studio] Error injecting into existing dialog:', err);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// hui-form-editor shim — keeps the visual editor usable with uix:/card_mod:
// ---------------------------------------------------------------------------

/**
 * HA validates card configs in the GUI editor against strict superstruct
 * schemas that reject unknown keys ("Key 'uix' is not expected or not
 * supported by the visual editor" → forced YAML mode). card-mod and UIX
 * both work around this by stripping their key before validation — but
 * their patch hooks `getConfigElement()`, and HA has been migrating cards
 * (entity, and more over time) to `getConfigForm()`, whose generic
 * `hui-form-editor` neither engine patches. Result: adding a uix:/card_mod:
 * block via the Studio breaks those cards' visual editors.
 *
 * This shim patches hui-form-editor.setConfig to run the strict
 * `assertConfig` against a COPY with uix/card_mod removed, while the editor
 * keeps the full original config — ha-form preserves keys outside its
 * schema on save (`{ ...data, ...newValue }`), so the style block survives
 * GUI edits untouched. Idempotent alongside a future engine-side fix: a
 * second strip of an already-stripped copy is a no-op. Remove once UIX
 * ships its own hui-form-editor handling (upstream issue filed).
 */
async function patchFormEditor(): Promise<void> {
  await customElements.whenDefined('hui-form-editor');

  const FormEditorClass = customElements.get('hui-form-editor');
  if (!FormEditorClass) return;

  const proto = FormEditorClass.prototype as HTMLElement & {
    _cmsFormPatched?: boolean;
    assertConfig?: (config: unknown) => void;
    setConfig?: (config: Record<string, unknown>) => void;
  };
  if (proto._cmsFormPatched || typeof proto.setConfig !== 'function') return;
  proto._cmsFormPatched = true;

  const originalSetConfig = proto.setConfig;
  proto.setConfig = function (
    this: typeof proto,
    config: Record<string, unknown>,
  ): void {
    const originalAssert = this.assertConfig;
    if (originalAssert && config && (config.uix || config.card_mod)) {
      this.assertConfig = (c: unknown) => {
        const copy = { ...(c as Record<string, unknown>) };
        delete copy.uix;
        delete copy.card_mod;
        originalAssert.call(this, copy);
      };
    }
    try {
      originalSetConfig.call(this, config);
    } finally {
      if (originalAssert) this.assertConfig = originalAssert;
    }
  };

  console.info('[Card Style Studio] hui-form-editor patched (uix:/card_mod: tolerated by visual editor).');
}

/**
 * Starts the injection process. Called once from card-mod-studio.ts.
 * Waits for HA to define hui-dialog-edit-card (lazy, happens when first
 * card editor is opened), then patches its prototype.
 */
export async function startInjector(): Promise<void> {
  console.info('[Card Style Studio] Waiting for hui-dialog-edit-card...');

  // Independent of the dialog patch: hui-form-editor is defined lazily when
  // the first form-based card editor loads.
  void patchFormEditor().catch((err) =>
    console.error('[Card Style Studio] hui-form-editor patch failed:', err),
  );

  await customElements.whenDefined(HA_DIALOG_ELEMENT);

  const DialogClass = customElements.get(HA_DIALOG_ELEMENT);
  if (!DialogClass) {
    console.error(
      '[Card Style Studio] hui-dialog-edit-card was defined but could not be retrieved. ' +
        'This is unexpected — please report this issue.',
    );
    return;
  }

  patchDialogElement(DialogClass);
  injectIntoExistingDialogs();
}
