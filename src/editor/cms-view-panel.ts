/**
 * cms-view-panel — the Studio's form for a view's icon (issue #46), shown in
 * Home Assistant's "Edit view" dialog. The rules look and work like Threshold
 * Colors, with blinking per rule; utils/view-icon.ts stores and applies them.
 */
import { LitElement, html, css, nothing, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import type { HomeAssistant } from '../types/index.js';
import { isTextRule } from '../types/index.js';
import {
  BLINKS, BLINK_KEYFRAMES, blinkAnimation, currentLook, readViewIcon, syncBlink, withViewIcon,
  type Blink, type IconLook, type ViewConfig, type ViewIconConfig, type ViewIconRule,
} from '../utils/view-icon.js';
import { commitTextRuleValue, normalizeRule, rawRuleValue, revertTextRuleValue, withOperator } from '../utils/threshold-rules.js';
import { commitNumberInput, markNumberInput, revertNumberInput } from '../utils/number-input.js';
import { colorDefaults } from '../utils/palette-storage.js';
import { ThresholdModule } from '../modules/module-threshold.js';
import { renderStaticHeader } from '../modules/module-base.js';
import '../components/cms-color-picker.js';
import '../components/cms-entity-picker.js';
import { LangController, t, type MessageKey } from '../i18n/index.js';

const EMPTY: ViewIconConfig = { entity: '', rules: [] };
const OPERATORS: ReadonlyArray<ViewIconRule['operator']> = ['is', 'is-not', '<', '<=', '>', '>=', '==', '!='];
const BLINK_LABEL: Record<Blink, MessageKey> = {
  none: 'viewIcon.blinkNone',
  slow: 'viewIcon.blinkSlow',
  normal: 'viewIcon.blinkNormal',
  fast: 'viewIcon.blinkFast',
};

export class CmsViewPanel extends LitElement {
  protected readonly i18n = new LangController(this);
  @property({ attribute: false }) config?: ViewConfig;
  @property({ attribute: false }) hass?: HomeAssistant;
  /** The dashboard's views, to copy rules from. */
  @property({ attribute: false }) views: ViewConfig[] = [];
  @property({ attribute: false }) viewIndex?: number;

  static override styles = [
    ...ThresholdModule.styles,
    unsafeCSS(BLINK_KEYFRAMES),
    css`
      .rule .blink {
        width: auto;
        max-width: 160px;
      }
      /* The icon on the header's own colours, as it will look. */
      .icon-preview {
        --mdc-icon-size: 22px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        height: 24px;
        padding: 4px 6px;
        border-radius: 6px;
        background: var(--app-header-background-color, var(--primary-color, #03a9f4));
        color: var(--app-header-text-color, var(--text-primary-color, #fff));
        font-size: 13px;
      }
      .now {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-top: 8px;
      }
      .now .when-hint {
        flex: 1;
        margin: 0;
      }
      .remove-all {
        margin-top: 16px;
        padding: 8px 12px;
        min-height: 36px;
        border: none;
        border-radius: 4px;
        background: none;
        color: var(--cms-ink-error);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .remove-all:hover {
        background: var(--cms-tint-error);
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    this.renderRoot.addEventListener('animationstart', syncBlink);
  }

  private get _state(): ViewIconConfig {
    return readViewIcon(this.config) ?? EMPTY;
  }

  private get _raw(): string | null {
    const s = this._state;
    return rawRuleValue(this.hass, s.entity, s.attribute || undefined);
  }

  private _emit(state: ViewIconConfig | null): void {
    this.config = withViewIcon(this.config ?? {}, state);
    this.dispatchEvent(new CustomEvent('view-config-changed', { detail: { config: this.config } }));
  }

  private _set(changes: Partial<ViewIconConfig>): void {
    this._emit({ ...this._state, ...changes });
  }

  private _setRule(index: number, rule: ViewIconRule): void {
    this._set({ rules: this._state.rules.map((r, i) => (i === index ? rule : r)) });
  }

  private _addRule(): void {
    const raw = this._raw;
    // Start from what the entity says now: its text, or a number to compare.
    const number = raw !== null && raw.trim() !== '' && Number.isFinite(Number(raw));
    const rule: ViewIconRule = {
      id: '',
      operator: number ? '<' : 'is',
      value: number ? 0 : (raw ?? ''),
      color: colorDefaults().onColor ?? '#2196F3',
    };
    this._set({ rules: [...this._state.rules, rule] });
  }

  private _setOperator(index: number, operator: ViewIconRule['operator']): void {
    const rule = this._state.rules[index];
    let next = withOperator(rule, operator) as ViewIconRule;
    const raw = this._raw;
    if (isTextRule(next) && !isTextRule(rule) && raw && isTextRule(normalizeRule({ ...next, value: raw }))) {
      next = { ...next, value: raw };
    }
    this._setRule(index, next);
  }

  /** The other views that have rules. */
  private _sources(): Array<{ index: number; name: string; state: ViewIconConfig }> {
    return this.views.flatMap((view, index) => {
      const state = index === this.viewIndex ? null : readViewIcon(view);
      return state?.rules.length
        ? [{ index, name: view.title || view.path || t('viewIcon.unnamed', { n: index + 1 }), state }]
        : [];
    });
  }

  /** Everything but the entity: that is what differs between views. */
  private _copyFrom(e: Event): void {
    const select = e.target as HTMLSelectElement;
    const source = this._sources().find((s) => String(s.index) === select.value);
    select.value = '';
    if (!source) return;
    const { entity, attribute } = this._state;
    this._emit({ ...source.state, entity, attribute: entity ? attribute : source.state.attribute });
  }

  private _renderPreview(look: IconLook | null) {
    const style = look ? `color:${look.color || 'inherit'};animation:${blinkAnimation(look.blink) || 'none'}` : '';
    const icon = this.config?.icon;
    return html`<span class="icon-preview" aria-hidden="true">
      ${icon ? html`<ha-icon .icon=${icon} style=${style}></ha-icon>` : html`<span style=${style}>Aa</span>`}
    </span>`;
  }

  private _renderBlink(value: Blink | undefined, label: string, onChange: (b: Blink) => void) {
    return html`<select
      class="blink"
      aria-label=${label}
      .value=${value ?? 'none'}
      @change=${(e: Event) => onChange((e.target as HTMLSelectElement).value as Blink)}
    >
      ${BLINKS.map((b) => html`<option value=${b} ?selected=${(value ?? 'none') === b}>${t(BLINK_LABEL[b])}</option>`)}
    </select>`;
  }

  private _renderRule(rule: ViewIconRule, index: number) {
    const n = index + 1;
    const isText = isTextRule(rule);
    return html`
      <div class="rule">
        <span class="rule-label">${t('threshold.ifValue')}</span>
        <select
          class=${isText ? 'text-op' : ''}
          aria-label=${t('threshold.ruleOperator', { n })}
          .value=${rule.operator}
          @change=${(e: Event) => this._setOperator(index, (e.target as HTMLSelectElement).value as ViewIconRule['operator'])}
        >
          ${OPERATORS.map((op) => html`<option value=${op} ?selected=${rule.operator === op}>
            ${op === 'is' ? t('threshold.opIs') : op === 'is-not' ? t('threshold.opIsNot') : op}
          </option>`)}
        </select>
        ${isText
          ? html`<input
              type="text"
              class="text-value"
              aria-label=${t('threshold.ruleText', { n })}
              aria-invalid="false"
              spellcheck="false"
              autocomplete="off"
              autocapitalize="off"
              placeholder=${this._raw ?? ''}
              .value=${String(rule.value)}
              @change=${(e: Event) => {
                const value = commitTextRuleValue(e);
                if (value !== undefined) this._setRule(index, normalizeRule({ ...rule, value }));
              }}
              @blur=${(e: Event) => revertTextRuleValue(e, String(rule.value))}
            />`
          : html`<input
              type="text"
              class="num"
              aria-label=${t('threshold.ruleValue', { n })}
              aria-invalid="false"
              spellcheck="false"
              autocomplete="off"
              .value=${String(rule.value)}
              @input=${markNumberInput}
              @change=${(e: Event) => {
                const value = commitNumberInput(e);
                if (value !== undefined) this._setRule(index, { ...rule, value });
              }}
              @blur=${(e: Event) => revertNumberInput(e, Number(rule.value))}
            />`}
        <span class="rule-label">→</span>
        <cms-color-picker
          label=${t('threshold.ruleColor', { n })}
          compact
          .value=${rule.color}
          @color-changed=${(e: CustomEvent<{ value: string }>) => this._setRule(index, { ...rule, color: e.detail.value })}
        ></cms-color-picker>
        ${this._renderBlink(rule.blink, t('viewIcon.blinkN', { n }), (blink) => this._setRule(index, { ...rule, blink }))}
        ${this._renderPreview({ color: rule.color, blink: rule.blink ?? 'none' })}
        <button
          aria-label=${t('threshold.removeRuleN', { n })}
          title=${t('threshold.removeRule')}
          @click=${() => this._set({ rules: this._state.rules.filter((_, i) => i !== index) })}
        >×</button>
      </div>
    `;
  }

  private _renderAttribute(s: ViewIconConfig) {
    const attrs = (this.hass?.states?.[s.entity]?.attributes ?? {});
    const names = Object.keys(attrs).filter((k) => ['string', 'number', 'boolean'].includes(typeof attrs[k]));
    if (s.attribute && !names.includes(s.attribute)) names.unshift(s.attribute);
    if (!names.length) return nothing;
    return html`
      <div class="control-row">
        <span class="control-label" id="lbl-read-from">${t('cond.valueReadFrom')}</span>
        <div class="control-right">
          <select
            aria-labelledby="lbl-read-from"
            .value=${s.attribute ?? ''}
            @change=${(e: Event) => this._set({ attribute: (e.target as HTMLSelectElement).value })}
          >
            <option value="" ?selected=${!s.attribute}>${t('cond.state')}</option>
            ${names.map((name) => html`<option value=${name} ?selected=${s.attribute === name}>${t('cond.attribute', { name })}</option>`)}
          </select>
        </div>
      </div>
    `;
  }

  private _renderCopy() {
    const sources = this._sources();
    if (!sources.length) return nothing;
    return html`
      <div class="control-row">
        <span class="control-label" id="lbl-copy-from">${t('viewIcon.copyFrom')}</span>
        <div class="control-right">
          <select class="copy-from" aria-labelledby="lbl-copy-from" @change=${(e: Event) => this._copyFrom(e)}>
            <option value="">${t('viewIcon.pickView')}</option>
            ${sources.map((s) => html`<option value=${String(s.index)}>${s.name}</option>`)}
          </select>
        </div>
      </div>
    `;
  }

  override render() {
    const s = this._state;
    const raw = this._raw;
    return html`
      <div class="module">
        ${renderStaticHeader('mdi:palette', t('viewIcon.title'))}
        <div class="module-body">
          <div class="when-hint">${t('viewIcon.intro')}</div>
          ${this.config?.icon ? nothing : html`<div class="when-hint">${t('viewIcon.titleInstead')}</div>`}
          <div class="control-row">
            <span class="control-label">${t('base.entity')}</span>
            <div class="control-right">
              <cms-entity-picker
                .hass=${this.hass}
                .value=${s.entity}
                label=""
                accessible-name=${t('cond.valueEntity')}
                @value-changed=${(e: CustomEvent<{ value: string }>) => {
                  const entity = e.detail.value.trim();
                  if (entity !== s.entity) this._set({ entity, attribute: '' });
                }}
              ></cms-entity-picker>
            </div>
          </div>
          ${s.entity ? this._renderAttribute(s) : nothing}
          ${this._renderCopy()}
          <div class="rules-container">
            <span class="rules-label">${t('threshold.rulesLabel')}</span>
            ${s.rules.map((rule, i) => this._renderRule(rule, i))}
            <button class="add-btn" @click=${() => this._addRule()}>${t('threshold.addRule')}</button>
          </div>
          ${s.rules.length
            ? html`
                <div class="rule default-rule" style="margin-top: 12px;">
                  <span class="rule-label">${t('threshold.otherwise')}</span>
                  <span class="rule-label">→</span>
                  <cms-color-picker
                    label=${t('threshold.defaultColor')}
                    compact
                    clearable
                    .value=${s.default_color ?? ''}
                    @color-changed=${(e: CustomEvent<{ value: string }>) => this._set({ default_color: e.detail.value })}
                  ></cms-color-picker>
                  ${this._renderBlink(s.default_blink, t('viewIcon.blinkDefault'), (b) => this._set({ default_blink: b }))}
                  ${this._renderPreview({ color: s.default_color ?? '', blink: s.default_blink ?? 'none' })}
                </div>
                <div class="now">
                  ${this._renderPreview(currentLook(s, this.hass))}
                  <div class="when-hint">${raw === null ? t('threshold.textHint') : t('threshold.nowValue', { value: raw })}</div>
                </div>
                <div class="when-hint">${t('viewIcon.unavailable')}</div>
              `
            : html`<div class="when-hint">${t('threshold.noRules')}</div>`}
          <div class="when-hint">${t('viewIcon.studioNeeded')}</div>
          ${s.entity || s.rules.length
            ? html`<button class="remove-all" @click=${() => this._emit(null)}>${t('viewIcon.remove')}</button>`
            : nothing}
        </div>
      </div>
    `;
  }
}

customElements.define('cms-view-panel', CmsViewPanel);
