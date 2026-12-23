/**
 * cms-view-injector — the Studio in Home Assistant's "Edit view" dialog
 * (`hui-dialog-edit-view`), for the view's icon in the header (issue #46).
 *
 * Checked live on HA 2026.11: the dialog's body is one bare element directly
 * under `ha-dialog`, replaced when its tab or YAML mode changes, and Delete
 * (the only secondary button) is missing for a new view. So the Studio's panel
 * is added to `ha-dialog` itself, a style rule keyed on an attribute hides the
 * native body meanwhile, and the button goes into the footer. All of it leaves
 * with `ha-dialog` when the dialog closes. Edits go through the dialog's own
 * `_viewConfigChanged`, which also enables Save. Anything not found degrades
 * to "no Style button".
 */
import type { HomeAssistant } from '../types/index.js';
import type { ViewConfig } from '../utils/view-icon.js';
import type { CmsViewPanel } from './cms-view-panel.js';
import { languageOfHass, setHomeAssistantLanguage } from '../i18n/index.js';
import { initSettings } from '../utils/settings-storage.js';
import './cms-view-panel.js';

export const HA_VIEW_DIALOG_ELEMENT = 'hui-dialog-edit-view' as const;

const BUTTON_ATTR = 'data-cms-injected';
const PANEL_ID = 'cms-view-panel';
const OPEN_ATTR = 'data-cms-studio-open';
const STYLE_ID = 'cms-view-dialog-style';
const HIDE_NATIVE = `
  ha-dialog[${OPEN_ATTR}] > :not([slot]):not(#${PANEL_ID}),
  ha-dialog[${OPEN_ATTR}] ha-dialog-header ha-tab-group { display: none !important; }`;

interface HuiDialogEditView extends HTMLElement {
  _config?: ViewConfig;
  _params?: { viewIndex?: number; lovelace?: { config?: { views?: ViewConfig[] } } };
  hass?: HomeAssistant;
  _yamlMode?: boolean;
  _viewConfigChanged?: (e: { detail: { config: ViewConfig } }) => void;
  updated?: (changed: Map<PropertyKey, unknown>) => void;
  _cmsViewPatched?: boolean;
}

const dialogOf = (host: HuiDialogEditView) => host.shadowRoot?.querySelector<HTMLElement>('ha-dialog') ?? null;
const panelOf = (host: HuiDialogEditView) => host.shadowRoot?.querySelector<CmsViewPanel>(`#${PANEL_ID}`) ?? null;

function feed(host: HuiDialogEditView, panel: CmsViewPanel): void {
  panel.config = host._config;
  panel.hass = host.hass;
  panel.views = host._params?.lovelace?.config?.views ?? [];
  panel.viewIndex = host._params?.viewIndex;
}

export function toggleViewPanel(host: HuiDialogEditView, active: boolean): void {
  const dialog = dialogOf(host);
  if (!dialog) return;
  dialog.toggleAttribute(OPEN_ATTR, active);
  const existing = panelOf(host);
  if (!active) {
    existing?.remove();
    return;
  }
  if (existing) return;
  const panel = document.createElement('cms-view-panel') as CmsViewPanel;
  panel.id = PANEL_ID;
  panel.addEventListener('view-config-changed', (ev: Event) => {
    ev.stopPropagation();
    host._viewConfigChanged?.({ detail: { config: (ev as CustomEvent<{ config: ViewConfig }>).detail.config } });
  });
  feed(host, panel);
  dialog.appendChild(panel);
}

export function injectViewButton(host: HuiDialogEditView): void {
  const root = host.shadowRoot;
  const footer = root?.querySelector('ha-dialog-footer');
  if (!root || !footer || root.querySelector(`[${BUTTON_ATTR}]`)) return;
  if (typeof host._viewConfigChanged !== 'function') return; // another dialog: no Style button
  setHomeAssistantLanguage(languageOfHass(host.hass));
  void initSettings(host.hass);
  if (!root.querySelector(`#${STYLE_ID}`)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = HIDE_NATIVE;
    root.appendChild(style);
  }
  const tab = document.createElement('cms-tab-button');
  tab.setAttribute(BUTTON_ATTR, 'true');
  tab.setAttribute('slot', 'secondaryAction');
  tab.addEventListener('cms-tab-toggle', (ev: Event) => {
    toggleViewPanel(host, (ev as CustomEvent<{ active: boolean }>).detail.active);
  });
  footer.prepend(tab);
}

/** The YAML editor replaces the form: close the Studio, like the other dialogs. */
function closeOnYaml(host: HuiDialogEditView): void {
  if (!host._yamlMode || !panelOf(host)) return;
  const tab = host.shadowRoot?.querySelector(`[${BUTTON_ATTR}]`) as { active?: boolean } | null;
  if (tab) tab.active = false;
  toggleViewPanel(host, false);
}

/** Waits for Home Assistant's view dialog and patches it. */
export async function startViewInjector(): Promise<void> {
  await customElements.whenDefined(HA_VIEW_DIALOG_ELEMENT);
  const proto = customElements.get(HA_VIEW_DIALOG_ELEMENT)?.prototype as HuiDialogEditView | undefined;
  if (!proto || proto._cmsViewPatched) return;
  proto._cmsViewPatched = true;
  const original = proto.updated;
  const after = (host: HuiDialogEditView) => requestAnimationFrame(() => {
    try {
      injectViewButton(host);
      closeOnYaml(host);
      const panel = panelOf(host);
      if (panel) feed(host, panel);
    } catch (err) {
      console.error('[Card Style Studio] Error during view-dialog injection:', err);
    }
  });
  proto.updated = function (this: HuiDialogEditView, changed: Map<PropertyKey, unknown>): void {
    original?.call(this, changed);
    after(this);
  };
  // The dialog that made Home Assistant load it may be open already.
  const open = document.querySelector('home-assistant')?.shadowRoot?.querySelector<HuiDialogEditView>(HA_VIEW_DIALOG_ELEMENT);
  if (open) after(open);
}
