# Card Style Studio — Roadmap

*Formerly Card-Mod Studio (renamed in v1.0.0-beta.2, issue #40).*

**Last updated:** 2026-12-23 · **Current version:** v1.2.0 (2026-12-23) — view icons in the dashboard header change color and blink by state (issue #46); see "Recently shipped (v1.2.0)" · **Previous:** v1.1.0 (2026-12-15) — card-mod or UIX missing: install links in the panel and a Repairs entry through the integration (issue #44); see "Recently shipped (v1.1.0)" · **Previous:** v1.0.0 (2026-11-22) — the first stable release: text states in every value condition and "A value matches" for Background and grayscale (issue #42), and the panel in Home Assistant's own look — tabs Style / Presets / Palette / Settings, Material icons, a one-line summary on every closed module (styled cards open with their modules closed), "Apply when" for every condition, Advanced CSS always last; see "Recently shipped (v1.0.0)" · **Pre-releases that led up to it:** v1.0.0-beta.2 (2026-11-19) — Square corners, five more controls, "Let this module take over", the Studio in the Section configuration dialog, a pinned preview on phones, Threshold text rules (#41), the new name Card Style Studio (#40); v1.0.0-beta.1 (2026-11-18) — 22 languages, the optional integration, `conditional` / `entity-filter` cards, nested containers, tile Features, My Presets with copy/paste · **Previous stable:** v0.11.0 (2026-11-12) — "Reach": Mushroom and Bubble Card support (beta), Font → Number size, and the read-back fixes. Open GitHub issues: #44, done in 1.1.0 (reply drafted); #40–#42 done in 1.0. Plan of this cycle: [`docs/V1.0_FINAL_PLAN.md`](V1.0_FINAL_PLAN.md) (and [`docs/V1.0_PLAN.md`](V1.0_PLAN.md) for the betas). Plans of finished cycles (historical): [`docs/V0.11_PLAN.md`](V0.11_PLAN.md), [`docs/V0.10_PLAN.md`](V0.10_PLAN.md)

Phases 1–7 are complete (scaffold → parser → visual modules → config
integration → card-type awareness → 2-column layout + presets → entities per-row
styling → HACS prep). This document is the forward-looking plan — the original
phase-by-phase planning docs it superseded (`CARD_TYPE_PLAN.md`,
`docs/BUG_FIX_PLAN.md`, `docs/PHASE-1.md`) have been retired now that their
content is either shipped or captured here.

Priorities reflect both user value and the findings in
[COMPATIBILITY_AUDIT.md](COMPATIBILITY_AUDIT.md).

## Path to v1.0

**Completed with v1.0.0** (2026-11-22): every row below is shipped.

The goal for v1.0 isn't "every card-mod/UIX feature" — it's that Card-Mod
Studio is a confident, professional default for styling HA's built-in cards
without touching CSS or Jinja2 by hand: state-driven styling off *any*
entity/attribute, a real color system, and correct editing inside nested
dashboard layouts. Rough shape (effort, not calendar time):

| Version | Theme | Contents |
|---|---|---|
| v0.7 ✅ | Entity binding foundation | **Shipped** — see below. Searchable entity picker everywhere; Icon Color/Background/Filter can target a different entity than the card's own; Threshold rules can drive multiple properties at once. |
| v0.8 ✅ | Structure + color system | **Shipped** — stack child styling (per-child styling sections for vertical-stack/horizontal-stack/grid, written into each child's own config) + a Font module (size/weight/family/color, closing [#25](https://github.com/dertrolli/card-mod-studio/issues/25)) in beta.1; beta.2 added the per-card font companions the beta test demanded (light/button/sensor/gauge/thermostat/entities title/heading weight+family/per-row fonts), the form-editor `uix:` rejection shim, the Color Palette Manager (custom colors in every picker + ON/OFF default overrides, cross-device storage), and attribute-based thresholds (item #16 below — done). |
| v0.9 ✅ | Discoverability + state-aware depth | **Shipped** — click-to-edit preview picker (hover names the owning control, click jumps to it; per-card coverage across all 17 supported types); 4 new animation presets; value-conditional animations; the shared "Reacts to" condition on border width / filter effects (+ new opacity) / icon size (+ new control, probed-safe cards only); duplicate-row + rgb()-threshold + filter-flattening fixes; UIX Forge key preservation. Dict-form/`$`-pierce (item #1) deliberately moved out to v0.10. |
| v0.10 ✅ | Piercing + polish | **Shipped (2026-10-04)** — see below. Dict-form/`$`-pierce styles are editable (the `.` entry runs through every module; every other entry is preserved byte-identically and shown read-only in Advanced CSS; cards, stack children and entities rows — items #1/#23); Heading Style rebuilt on HA's own `--ha-heading-card-*` variables so it works on HA 2026.10 (+ Subtitle headings); a 20-bug audit of how hand-written CSS survives an edit; light/dark/phone overhaul and keyboard access for the editor UI; re-verified on HA 2026.9.4 and 2026.10.0b0 with card-mod 4.2.1 and UIX 8.3.1. Plan (historical, incl. live feasibility probes): [`docs/V0.10_PLAN.md`](V0.10_PLAN.md). The planned Font size unlocks moved to v0.11. Glance icon color was probed and is NOT achievable (inline per-state style) — stays a documented limitation. |
| v0.11 ✅ | Reach — Font size unlocks + Mushroom/Bubble | **Shipped (2026-11-12)** — see below. Font → Number size on the gauge value and the thermostat big number; Mushroom (5.2.3, all 18 types) and Bubble Card (3.x: button, slider button, separator, cover) through per-card profiles, in beta, with click-to-edit for their parts; a notice on custom cards without a profile; controls you switch on but don't touch write nothing; a conditional Background/Border keeps the card's look while off; Animation on 19 more built-in cards, card-level Threshold Colors on the entities card, Icon Color on the statistic card; keyboard, screen-reader and touch work; HA 2026.10/2026.11 fixes; read-back fixes from a replay of every release's styles. Plan: [`docs/V0.11_PLAN.md`](V0.11_PLAN.md), evidence in [`docs/research/2026-10-v0.11.md`](research/2026-10-v0.11.md) and [`docs/research/2026-11-v0.11.0-release-qa.md`](research/2026-11-v0.11.0-release-qa.md). |
| v1.0 ✅ | Language + structural completeness | **Shipped (2026-11-22; two pre-releases, 2026-11-18 and 2026-11-19; planned as v0.12)** — see below. 1.0.0 adds text states in every value condition (#42) and the panel in Home Assistant's look (tabs, icons, summaries). Every interface text through one dictionary, in 22 languages (English and German by hand, 20 machine-translated with Home Assistant's own terms, unreviewed); a one-time language question and a Settings section, stored per HA user; an optional integration for site-wide defaults. The structure items planned for v1.0: `conditional` and `entity-filter` cards, containers nested in containers with entities rows inside (item #7), tile Features (item #9), My Presets with rename/reorder/duplicate and style copy/paste (items #12/#13). |
| Post-1.0 | Stretch | Further custom cards beyond Mushroom/Bubble (now v0.11), Bubble pop-ups, UIX Forge/sparks support (item #28 — new in the 2026-08 engine audit), a multi-entity AND/OR condition builder, a visual animation builder, bulk dashboard key migration (item #22). |

## Recently shipped (v0.11.0)

v0.11 "Reach", released 2026-11-12 (see [`CHANGELOG.md`](../CHANGELOG.md)).
Three pre-releases led up to it: beta.1 (2026-10-27), beta.2 (2026-11-10;
first published 2026-11-07 from `main` by mistake, so its asset was v0.10.2
code — that release and tag were deleted and re-created from the 0.11
branch, see [`DEVELOPMENT.md`](DEVELOPMENT.md) "Releasing") and beta.3
(2026-11-11). After beta.3 a code-level verification found seven read-back
defects; their fixes went straight into the final (a beta.4 was prepared for
them but never published).

### In the final only: read-back fixes

Working log: [`docs/research/2026-11-v0.11.0-release-qa.md`](research/2026-11-v0.11.0-release-qa.md),
last sections; the checks: [`tools/continuity/`](../tools/continuity/README.md).

- **Studio-written styles that came back wrong:** a Font with only a family,
  weight or colour next to Threshold Colors on the card's background, text or
  border (it came with beta.3); Threshold Colors with rules pointing both ways
  (since v0.10.0). Both came back switched off with their CSS under Advanced
  CSS; the card itself looked the same.
- **Hand-written CSS that a save changed** (all older than v0.11): a
  hand-written `!important` was dropped when a module took the rule over
  (cards and entities rows); rules on `.title p`, `.container` or
  `.content ha-icon` became Heading Style on any card; `! important` and
  `!IMPORTANT` were not seen as the flag; `border-radius: 0px` and
  `border: 0px solid …` vanished; `background-size: 200% auto` was removed
  next to any animation.
- **Verified without findings:** 217,059 styles written by v0.8.1 – beta.3
  load without an error and differ after saving only by the documented
  upgrades; 92,294 random setting combinations round-trip with nothing left
  over; 30,000 random hand-written styles never fail and settle within two
  saves; no Studio memory growth with UIX 9.0.0 (card-mod 4.2.1 on HA 2026.11
  keeps every opened card editor in memory, with or without the Studio).
- **Release QA on the 0.11.0 build** (four rigs: HA 2026.11.0 with card-mod
  4.2.1 and with UIX 9.0.0, HA 2026.2.3 with card-mod 4.2.1, HA 2025.9.4 with
  card-mod 3.4.5): the new real-editor read-back check
  (`tools/sandbox/harness/readback_check.mjs`) 6/6 on all four (1/6 on the
  beta.3 build). HA 2026.11: check suite 21/21 and 19/19, functional check
  489/489 and 491/491, module-effect audit 0 without effect on Mushroom and
  Bubble on both engines and 1 on the built-in cards on each (history-graph
  Threshold accent, the late line colour; run-dependent on card-mod), 1
  inconclusive as in beta.3. HA 2026.2.3: functional check 470/489, the same
  19 misses as with the beta.3 build (18 page errors from that HA version's
  page transitions, 1 Save button enabled on a mixed-form card). HA 2025.9.4:
  458/466 (5 = the known tile Font gap, 1 = the same Save button, 2 = the
  check's own). Visual check and screenshots not repeated (no UI change since
  beta.3). Detail: the release QA log, last section.

### beta.3 (2026-11-11): the release-review round

Third beta (see [`CHANGELOG.md`](../CHANGELOG.md)). It collects the fixes and small features from a hands-on
review of every card type with real pointer, keyboard and touch input
(working log: [`docs/research/2026-11-v0.11.0-release-qa.md`](research/2026-11-v0.11.0-release-qa.md);
design of the "untouched controls write nothing" work:
[`docs/research/2026-11-unset-controls-design.md`](research/2026-11-unset-controls-design.md)).
Published as a pre-release on 2026-11-11. Release QA: real-input verification on four rigs (HA 2026.11 with card-mod 4.2.1 and with UIX 9.0.0; 2026.2.3 with card-mod 4.2.1; 2025.9.4 with card-mod 3.4.5), the automated suites on the final build (card-mod rig 21/21, UIX rig 19/19; functional UI check 489/489 and 491/491; click-to-edit 24/24 on both), the module-effect audit (card-mod: built-in 0 without effect, 1 inconclusive; Mushroom 18 types and Bubble 4 kinds 0; UIX: Mushroom and Bubble 0, built-in 1 — history-graph Threshold accent timing) and a visual check of 120 runs (light/dark x six screen sizes x ten card scenarios) with no clipping, no touch target under 24 px on phones and no low-contrast text.

- **Styles that were written differently before:** Heading Style, Font and
  Icon Color write only what you set (Icon Color gains "Keep the card's
  colour"); a conditional Background / Border keeps the card's own look while
  its condition is off; cards without an entity get no entity-based
  condition, and ON/OFF isn't offered for entities that are never on/off;
  gauge Number size is 50–130 % with 100 % = Home Assistant's size and
  follows the Font switch; Font reaches more text (older Font styles gain
  extra declarations on the next save); tile icon circle, Mushroom line
  heights and Bubble Card Border/Background placement changed.
- **New:** notice on unprofiled custom cards; Animation on 19 more built-in
  cards (presets left out per card); card-level Threshold Colors on the
  entities card; Icon Color on the statistic card; a maximum icon size per
  card; Advanced CSS warnings; colour and number input checks; click-to-edit
  for more parts; keyboard, screen-reader and touch work; palette and presets
  keep changes made while Home Assistant is unreachable.
- **Fixed:** Enter saving and closing the dialog on HA 2025.9 – 2026.2;
  values with a quote breaking a conditional Background; entities rows
  rewritten by an unrelated save; presets adding settings a card can't use.
- **Tooling and CI:** the release workflow guard (tag must match
  `package.json`; `-beta` tags become pre-releases), the card-mod rig loads
  card-mod through `extra_module_url`, a real-input click driver, a noise
  floor and an opaque picture fixture in the module-effect audit.

### beta.2 (2026-11-10): Mushroom and Bubble Card

Second beta (see [`CHANGELOG.md`](../CHANGELOG.md)). Includes all of v0.10.2. Verified on HA 2026.11.0 with
card-mod 4.2.1 and UIX 9.0.0 (Mushroom 5.2.3, Bubble Card 3.4.3). Published
as a pre-release from the 0.11 branch on 2026-11-10 (first published
2026-11-07 from `main` by mistake and replaced — see above and
[`DEVELOPMENT.md`](DEVELOPMENT.md) "Releasing").

- **Mushroom (5.2.3) and Bubble Card (3.x, measured on 3.4.3) support:**
  the 14 Mushroom state cards, template, chips and title cards; Bubble
  button (incl. slider), separator and cover. Click-to-edit in the preview
  for their parts. Known limits: other Bubble card types and unknown custom
  cards still showed every module (the notice came with beta.3).
  Dedicated Mushroom and Bubble Card wiki pages and screenshots went live
  with the merge of the 0.11 branch into `main`.
- **Gauge Number size now really reaches 150 %** (beta.1 stopped at about
  118–125 %).
- **Entities-card row labels** follow HA 2026.11's naming; **Alert card**
  hides controls without effect.

### beta.1 (2026-10-27): Number size

First beta (see [`CHANGELOG.md`](../CHANGELOG.md)). Tested
live on HA 2026.10.4 with card-mod 4.2.1 and UIX 8.4.0.

- **Font → Number size** on the gauge value (50–150 %) and the thermostat
  big number (24–96px), written as a Studio-owned shadow-piercing
  (dictionary-form) entry and kept editable.
- **HA 2026.10 fixes:** Visual Filters' transition speed on sensor, entity
  and area cards, and Accent Color on calendar and history-graph cards.
- **Controls that do nothing are hidden:** Font's text-size slider on cards
  that size their own text.

## Recently shipped (v1.2.0) — 2026-12-23

Includes the fixes prepared as 1.1.1, which was never released.

- **View icons (#46).** `src/utils/view-icon.ts` reads
  `card_style_studio.view_icon` from each view and sets color and animation on
  the header's tab icons after every `hui-root` update; the form is
  `cms-view-panel`, added to `hui-dialog-edit-view` by
  `cms-view-injector.ts`. Live check:
  `tools/sandbox/harness/view_icon_check.mjs`.

- **The false footer warning.** `injectButton` (`src/editor/cms-injector.ts`)
  runs after every `updated` of the card dialog, also when it closes and
  renders nothing (an empty shadow root): that logged "Could not find
  ha-button[slot=secondaryAction]" once per closed dialog. An empty dialog is
  now skipped, and a real miss is logged once per page
  (`test/injector-footer-warning.test.ts`; live: 0 warnings in three
  open/style/close rounds on both rigs).
- **Bubble check, harness only.** `bubble_heal_check.mjs` counts the engine's
  theme wait apart also on a load where the repair ran, and repeats a save
  on such a page (at most twice) instead of failing.

## Recently shipped (v1.1.0) — 2026-12-15

- **Issue #44 — card-mod or UIX missing.** `src/utils/engine-check.ts`: the
  install links (My Home Assistant `hacs_repository`, which HA 2026.11 sends
  to the Marketplace), and the report an admin's browser sends the
  integration (`card_mod_studio/engine_status`, admin-only, one boolean):
  "found" as soon as `card-mod` / `uix-node` is defined, "missing" only
  after 20 s without either. The integration raises or clears the Repairs
  issue `no_style_engine` (never with `uix` loaded on the server; not kept
  over a restart, the next page load reports again). The panel banner links
  to both engines, notes that browser_mod is something else, and follows a
  late card-mod. Live check: `tools/sandbox/harness/engine_check.mjs`
  (card-mod rig 9/9 with the install-link steps, 8/8 after the review fixes without them; UIX rig 2/2).

## Recently shipped (v1.0.0) — 2026-11-22

The first stable release; plan and test record in
[`docs/V1.0_FINAL_PLAN.md`](V1.0_FINAL_PLAN.md). See the 1.0.0 section of
[`CHANGELOG.md`](../CHANGELOG.md).

- **Issue #42 — text in value conditions.** One comparison builder for
  Threshold rules, conditions and the Animation trigger (`valueComparison`
  / `valueConditionExpr` in `css-generator.ts`); the shared condition
  control (`renderValueFields` in `module-base.ts`) offers `is` / `is not`.
  Stored in new fields older versions ignore (`valueText`,
  `valueTextOperator`; `background.condition`, `filter.grayscaleCondition`),
  measured against 1.0.0-beta.2 and 0.11.0: they write the unconditional
  form there, never a broken template.
- **UI / UX review** (the owner's request before the release run): Home
  Assistant's outlined panels and Material icons; tabs Style / Presets /
  Palette / Settings (the Style tab stays mounted, so open modules stay
  open across tabs); a summary on every closed module (`module-summary.ts`;
  styled cards open with their modules closed); "Apply when" everywhere;
  Advanced CSS last. Measured live: the tab bar fits 360px phones in all 22
  languages.
- **Fixes from a final review** (one tester who only looked at the screen
  and clicked, after the first release run): Bubble Card styles that
  card-mod / UIX attached before the card was ready are moved where they
  belong (`utils/bubble-heal.ts`: a few seconds after load, after
  navigating, after the card editor closes; Bubble cards only); "A value
  matches" starts with the card's own entity (`seedEntity`) and says when
  none is picked; Icon Color shows while off what switching it on gives;
  Threshold with no rule says nothing is applied; wording.
- **Release runs on one frozen build each** (2026-11-22 … 24; record in
  [`docs/research/2026-11-v1.0.0-release-run.md`](research/2026-11-v1.0.0-release-run.md)):
  run 1 passed; the review's fixes changed `src/`, so run 2 repeated
  everything on a new build (sha256 `8d12f579…a75f20a4`, commit `0130119`):
  four rigs (HA 2026.11 with card-mod and with UIX, 2026.2.3, 2025.9.4);
  every control 497/497 and 499/499 on 2026.11, 496/497 on 2026.2, all but
  7 of 497 on 2025.9 (its tile Font and icon-circle gaps, and HA's Save
  button on an unchanged mixed-form card, as on 2026.2); continuity from
  v0.8.1; user simulations (updating from 0.11.0 / beta.1 / beta.2, the #42
  case on all four rigs, keyboard only, a 30-round session); the Bubble
  repair on all four rigs; 22 languages at 1440 / 390 / 360 px; light/dark
  at six sizes; nothing from the Studio in Home Assistant's logs. Found on
  the way, upstream: card-mod / UIX wait for `hass.themes.theme`, and on a
  rare page load (about 1 in 100; also without the Studio) it never
  arrives, so that page stays unstyled until a reload (Known limitations;
  the FAQ said styles still apply, corrected). And loading the Studio makes
  the card-mod / UIX race with Bubble Card more frequent (about 1 load in
  13 against 1 in 70 on UIX), which 1.0.0's repair covers. Harness-only
  changes after the freeze.

## Recently shipped (v1.0.0-beta.2) — 2026-11-19, pre-release

Folded into one pre-release with the rebrand (issue #40), at the owner's
request. See the 1.0.0-beta.2 section of [`CHANGELOG.md`](../CHANGELOG.md).

- Square corners (`squareCorners`, optional — `radiusPx: 0` keeps meaning
  "not set"); five measured controls offered (`card-caps.ts`); "Let this
  module take over" (`removeAdvancedCssConflicts` in `style-conflicts.ts`,
  `cms-take-over`); the Studio in `hui-dialog-edit-section`
  (`cms-section-injector.ts`, HA 2026.11's dialog only); the pinned phone
  preview; ⚙️ Settings shows the written key and the integration's status;
  `restoreJinja` linear.
- Dropped after measuring: a "write `uix:` whenever UIX is installed" switch
  — UIX's installer refuses to run next to card-mod, and on a UIX install the
  Studio already writes `uix:`, so it would never change anything.
- Checks: `beta2_check.mjs`, `sections_check.mjs`, `phone_preview_check.mjs`,
  `first_run_languages_check.mjs` (the first-run question in all 22
  languages); the continuity replay now includes v0.11.0 and v1.0.0-beta.1.

- The rename to **Card Style Studio** (issue #40): the display name (UI in
  22 languages, `hacs.json`, the integration's title — an entry still titled
  "Card-Mod Studio" is renamed at setup — README, wiki) and the
  Studio-written names, `cms-` → `cstudio-` (`src/utils/studio-names.ts`:
  both read, the new one written on save; hand-written CSS never rewritten;
  `studio-prefix.test.ts`, live: `rename_check.mjs`). Stays: storage keys, the integration domain, the
  file name, the repository, the copy/paste key.
- Threshold text rules `is` / `is-not` (issue #41): `ThresholdRule.value`
  is `number | string`; `thresholdCondition` writes them, `parseThresholdJinja`
  reads them back, `sortThresholdRules` puts them first; `normalizeRule`
  turns a number typed into a text rule into `==` / `!=` (an older version
  would read `float(0) is 12` from such a preset); tests
  `threshold-text-rules.test.ts`, live `threshold_text_check.mjs`.
- Known, console only, both also with v1.0.0-beta.1 and only with the
  Studio loaded (measured with its file blocked: never): on HA 2026.2, HA's
  own logger fails on the rejected promise of one of its view transitions
  ("Transition was skipped", captured; the Studio starts none) and logs
  "Cannot parse given Error object"; on HA 2025.9 the alarm panel card's own
  `setConfig` sometimes throws "Invalid configuration" on the first load and
  the card then renders normally (cause not found; the Studio creates no
  cards). `beta2_check` on 2025.9 can fail its console step on the latter.
- Left to the owner: the GitHub repository description and topics (HACS
  and the Marketplace show the repository's description), and posting the
  reply on issue #40.

## Recently shipped (v1.0.0-beta.1)

Pre-release 2026-11-17, see [`CHANGELOG.md`](../CHANGELOG.md); plan and
inspiration notes (UIX, browser_mod, Mushroom) in
[`docs/V1.0_PLAN.md`](V1.0_PLAN.md).

- **Languages.** `src/i18n/`: `en.ts` (about 390 messages, the typed
  source) and 21 translations typed against it, so a missing key fails the
  build; `t()` / `tParts()`, live switching through `LangController`;
  Home Assistant's language codes matched exactly, then through fallbacks
  (zh-TW → zh-Hant, pt-PT → pt, no/nn → nb, es-419 → es), then the base
  language. German by hand; nl fr es it pl pt pt-BR sv da nb cs sk hu fi
  ru uk zh-Hans zh-Hant ja ko machine-translated against a glossary of
  Home Assistant's own translations (`tools/i18n/ha_glossary.py`), in Home
  Assistant's register per language. A one-time language question
  (Auto-detect preselected) and a ⚙️ Settings section; stored per HA user
  (`frontend/set_user_data`, key `cms_settings`).
- **Integration** (`custom_components/card_mod_studio`, optional, one
  entry): options for language, the language question and default ON/OFF
  colours; websocket commands `card_mod_studio/config` and
  `card_mod_studio/subscribe` (pushes changes to open Studios, the pattern
  UIX uses); translated into the same 22 languages; brand icons; shipped as
  `card_mod_studio.zip` on the release (the workflow checks its version
  matches `package.json`). Precedence: the user's choice → the site
  default → Auto-detect / the Studio's colours.
- **Containers** (item #7): `conditional` and `entity-filter` (Home
  Assistant's implicit entities card is written as `card:` once styled),
  containers nested in containers at any depth, entities rows and tile
  Features inside them (`src/utils/child-slots.ts`).
- **Tile Features** (item #9): height, corner radius, colour on
  `hui-card-features` (`--feature-height`, `--feature-border-radius`,
  `--feature-color !important`), measured on both engines on HA 2026.11 and
  on HA 2025.9 before building. `--feature-button-spacing` showed no
  measurable effect and is not offered.
- **📚 My Presets** (items #12/#13): rename, reorder, duplicate, delete;
  copy/paste a card's style or all presets as JSON text
  (`src/utils/style-transfer.ts`, 512 KB cap, migrated on import).
- Checks: placeholder parity for every language, a pseudo-language scan that
  fails on English left outside the dictionary, the integration's files in
  step with the Studio (version, languages, translation keys), and on the
  rigs `language_check`, `languages_sweep_check` (all 22 languages at
  1440 px and 390 px), `integration_check`, `presets_check`,
  `containers_check`, `features_check`.

**Open in this cycle:**
- **Before 1.0.0 final (owner's decision):** native speakers' reads of the
  20 machine translations (the German was read by the owner) — or ship them
  marked as machine translations and take corrections as they come.
- Distribution of the integration through HACS would need its own
  repository (HACS installs one category per repository); the owner
  decides. Until then it's a manual install from the release zip.
- The bundle doubled with the languages (609 → 1,131 kB, 146 → 276 kB
  gzipped). Loading only the active language would need more than one file,
  which HACS's single-file plugin install doesn't do; left as is.

## Open after v0.11.0

What v0.11.0 leaves open (no dates; the owner decides what goes into which
release). The chunk-level record of the cycle, with commit hashes, is in
[`docs/V0.11_PLAN.md`](V0.11_PLAN.md).

**Follow-ups from the betas** (status at the release):

| Follow-up | Where | Status |
|---|---|---|
| `gradient_mode_check` scores 1/8 on HA 2025.9.4 + card-mod 3.4.5 | harness | **Settled:** a harness bug (it picked the wrong select when the demo sensor has a numeric attribute); fixed, scores 8/8 |
| Gauge Accent doesn't recolour the arc on HA 2025.9.4 | README 2025.9 row | **Settled:** it does recolour (`ha-gauge { --gauge-color: … !important }`); README and `COMPATIBILITY_AUDIT.md` corrected |
| A click on a Bubble slider's fill opens Background, not Accent | `preview-map` | **Fixed:** the visible fill names Accent |
| Mushroom Accent from HA palette swatches is written as fixed R,G,B, so it doesn't follow a theme that recolours those swatches | Mushroom profile | Open, documented in the Mushroom wiki page |
| Bubble's default icon box measured 42px on the UIX rig vs 38px on card-mod | Bubble profile / audit | **Settled:** `card_layout: large` (implicit in sections views), not the engine |
| Gauge Number size at 150 % may touch the arc with 3-digit values | Font → Number size | **Fixed:** range 50–130 %, 100 % = Home Assistant's size, measured clear of the arc |
| Built-in HIDDEN-BUT-WORKS audit entries (49 card-mod / 48 UIX) are untriaged | `module_effect_audit` output | **Triaged:** Animation un-hidden on 19 types (presets left out per card), entities card-level Threshold, statistic Icon Color; heading Animation, entities Accent, heading Font and the picture/iframe/map Background stay hidden; 13 entries were audit artefacts (fixed by the opaque fixture and noise floor) |
| Accent on shopping-list and energy-* cards not gated and unmeasured; Bubble climate card only DOM-dumped | card gating / Bubble | Open; the energy cards can't be exercised on the test rig (no `energy:` configuration) |
| Media control: Background and its Threshold target changed no pixels | media-control | **Fixed:** measured in every player state (the card's own colour block covers the face); Background, Threshold's Background target and Gradient Shift are no longer offered there |
| Intermittent, UIX: the first style saved on a freshly seeded card was not applied until a reload (3 of ~16 runs, only under heavy machine load) | engine timing | Open, not reproduced otherwise |
| The live preview is the last block on a phone, so the effect can't be seen while editing | panel layout | **Done (v1.0.0-beta.2):** pinned at the top on narrow panels, foldable |
| A hand-written `else 'none'` in a Background/Border is read as the Studio's own and saved as the card's own look | parser | Accepted, noted in the CHANGELOG |

**Candidates for a later release:**
- ~~Nine controls that are hidden today would work~~ — **v1.0.0-beta.2**:
  five offered after measuring (alarm-panel and picture-elements Font colour
  and Threshold text colour, heading Animation without Glow/Spin/Gradient
  Shift); entities Accent / Threshold accent (only recolours rows without a
  state colour — the per-row Icon color does it properly) and heading Font /
  Font family (Heading Style covers them) stay hidden on purpose.
- History-graph line colour arrives late (it is read only when the chart
  draws; see the Graph wiki page); statistics-graph was not measured for the
  same timing.
- The limits already listed in the wiki pages and the follow-ups above that
  are still open.
- ~~Square corners~~ — **v1.0.0-beta.2** (Border & Radius → Square corners).
- ~~Quadratic reading~~ — **v1.0.0-beta.2**: the cause was the Jinja
  placeholder restore (O(templates²)); plain styles were never slow.
- ~~A take-over button~~ — **v1.0.0-beta.2** ("Let this module take over" in
  the override warning). Declarations with `!important` that a module holds
  back from are not covered by it yet.

**Release workflow guard** (since beta.3): `.github/workflows/release.yml`
fails a release when the tag differs from `"v" + package.json version`, and
marks tags containing a `-` (such as `-beta.N`) as GitHub pre-releases. Added
after the 2026-11-07 mis-published beta.2.

## Recently shipped (v0.10.2)

A maintenance release for Home Assistant 2026.11.0, which folds HACS into
core as the **Marketplace**. Tested on HA 2026.11.0 with card-mod 4.2.1 and
UIX 9.0.0; `hacs.json` needs no change.

- **Four HA 2026.10+ styling fixes.** Filter transitions on tile, sensor,
  entity and area cards get `!important` (their own transition won);
  Accent Color now reaches the calendar card (`--primary-color`) and
  history-graph lines (`--graph-color-1`); picture-glance is no longer
  treated as a header-title card; Font hides its size row on alarm-panel,
  area, humidifier, picture-entity, picture-glance and weather-forecast,
  which size their own text.
- **Install docs** cover the Marketplace (HA 2026.11+) and HACS (older HA).
- **Engines:** UIX 9.0.0 requires HA 2026.11.0+, UIX 8.4.0 requires
  2026.10.0+; card-mod's latest is still 4.2.1.

## Recently shipped (v0.10.1)

- **Readable on translucent ("glass") themes** ([#36](https://github.com/DerTrolli/card-mod-studio/issues/36)).
  The Studio panel sits over HA's own editor and preview; with see-through
  card/dialog backgrounds they showed through it (worst with HA's YAML code
  editor, which cards without a visual editor always show). HA's editor and
  preview are now hidden (`visibility`) while the Studio is open and come
  back when it closes. Verified on HA 2025.9, 2026.2, 2026.9 and 2026.10
  with a new **Glass QA** theme in the sandbox configs, plus a regression
  check in `functional_ui_check`.

## Recently shipped (v0.10.0)

The v0.10 cycle consolidated — beta.1 (field-tested since 2026-08-17) plus a
release-readiness pass against the newest engines. Verified live on **four**
Home Assistant instances: HA 2026.9.4 (current stable) and 2026.10.0b0, each
with card-mod 4.2.1 and with UIX 8.3.1. See `CHANGELOG.md` for the itemized
list and [`docs/V0.10_PLAN.md`](V0.10_PLAN.md) for the original plan.

- **Dict-form (`$` shadow-piercing) styles are editable** (items #1 and #23
  — done). The `.` entry — the CSS for the card itself — runs through every
  visual module exactly like a plain style; every *other* entry (pierced
  `selector$` chains, nested dicts, UIX `$$`/`&` keys) is preserved
  **byte-identically, in original key order**, and listed read-only in
  Advanced CSS. Works for top-level cards, stack children and entities-card
  rows. Only *mixed-form* styling (a plain style on one key plus a
  *different* dictionary on the other, or a dictionary whose `.` isn't plain
  CSS) stays frozen — preserved verbatim behind a lock banner (a lock note on
  a row).
- **Heading Style works on HA 2026.10.** HA 2026.10 changes the heading
  title from `<p>` to `<h2 class="heading">` (`<h3>` for
  `heading_style: subtitle`), so the module's `.title p` rule silently
  stopped matching. It now writes HA's own `--ha-heading-card-*` variables
  (`{title,subtitle}-{font-size,color,font-weight}`) on `.container`, the
  font family on `.content p, .content .heading`, and the icon on
  `.content ha-icon` (`--mdc-icon-size` + color) — verified on 2026.9 and
  2026.10, both engines.
  It now also styles **Subtitle**-style headings, which it never reached
  before. Old `.title p` styles are adopted on open and **migrated on save**.
  The heading icon rule no longer emits the inert `--ha-icon-size` twin
  (see item #2).
- **A 20-bug audit of how hand-written CSS survives an edit** (every item
  reproduced first; 134 regression tests incl. seeded fuzz suites): Jinja
  statements kept verbatim, `@media`/`@supports` blocks keep their position,
  threshold colors adopted only when the Studio would write them back
  identically, a `uix:` style with macros/billets never deleted, entity-row
  CSS from both keys kept, only `solid` borders / plain filter transitions
  adopted, `!important` beating source order, and several dict-form
  edge cases (see the changelog).
- **Light mode, dark mode and phones.** Everything now meets WCAG AA (4.5:1)
  in light and dark mode, measured on the real dialog (banners, buttons and
  hints were down to 1.4:1 on light themes);
  new text colors default to the theme's own text color instead of
  near-white; the preview sits on the theme's dashboard background; rule
  rows, color grids and control rows wrap on phones; the preview stacks under
  the controls below 720px panel width; the Style button is icon-only below
  500px viewport width; touch targets grow on touch screens; every
  collapsible section is keyboard-reachable (Tab, Enter/Space) with visible
  focus rings. Module controls share one left edge, and the side-by-side
  preview is wide enough that entity names aren't cut off.
- **Fixes from the release QA** (real clicks on all four rigs plus four
  independent screenshot reviews): entity-row icon colors now also show
  while the entity is on (the Studio sets HA's own per-row
  `state_color: false`); an unfinished Threshold no longer silently disables
  Background/Accent; the gauge value no longer turns black in dark mode;
  HA's YAML editor stays in sync with Studio edits; "Show code editor" no
  longer greys out after a no-op edit; Escape closes just a colour pop-up
  (not the whole editor).
- **No controls that do nothing** — a module-effect audit
  (`tools/sandbox/harness/module_effect_audit.mjs`) switched every module on,
  one at a time, on 31 built-in card types with card-mod and with UIX and
  compared the rendered card pixel by pixel. Every control that changed
  nothing is now hidden on that card (Accent Color on 17 card types, Font's
  text colour on 6, Icon Color on area/picture-elements, Font on plain
  picture cards), Threshold's "Apply to" list follows the same rules, and
  Threshold → Text Color now reaches tile text and card titles. Result: 0
  dead controls on either engine (table in `docs/CARD_SUPPORT_MATRIX.md`).
- **Older Home Assistant versions** — quick checks on HA 2026.6.4 and
  2026.2.3 (card-mod 4.2.1: all 397 functional checks pass, visual pass
  clean) and 2025.9.4 (card-mod 3.4.5: works, except Font on a tile's text);
  HA 2025.3 doesn't show the Style button. `hacs.json` now says HA ≥ 2025.9.0
  (it claimed 2024.4.0). Found and fixed along the way: colour pop-ups
  couldn't be clicked on HA 2026.2 and older, and Font missed the gauge name
  there. README "Compatibility" lists fully vs. partially tested versions.
- **Engine re-verification** — see "Engine watch" below: card-mod 4.2.1 is
  effectively unmaintained and hangs on HA ≥ 2026.8 for themes that define
  `card-mod-*-yaml` variables; UIX 8.1–8.3 re-verified (the `uix:`/`card_mod:`
  styling contract is unchanged); UIX 8.4 (beta) will require HA ≥ 2026.10.
- **Tooling** (`tools/sandbox/`): `release_qa.mjs` (real-dialog visual QA:
  theme × viewport × scenario, with contrast / clipping / touch-target
  measurements and screenshots), `contact_sheet.mjs`, `heading_check.mjs`, a
  functional UI check (all controls via real clicks), and rigs that can run
  side by side (e.g. a second instance on the `:beta` HA image).
- **What moved to v0.11:** the Font-module size controls for the gauge value
  number and the thermostat big number. They need a new generated-dictionary
  path in the save logic, which deserves its own beta round; the gauge's SVG
  text also needs a scale-based control design. Glance icon color remains
  unachievable (documented limitation).

## Recently shipped (v0.8.0)

The v0.8 cycle consolidated (beta.1–beta.4). Stack child styling and the
Font module (below, from beta.1), plus beta.2's per-card font companions
(light/button/sensor/gauge/thermostat/list-card titles — with the gauge and
thermostat value-number *size* documented as unreachable), the
hui-form-editor `uix:` rejection shim, per-row fonts (incl. entities cards
nested in stacks and bare-string rows), the Color Palette Manager,
attribute-based thresholds, and beta.4's README overhaul with regenerated,
annotated screenshots (`tools/sandbox/harness/readme_shots.mjs`).

Beta.3's UX/consistency pass (no generator/parser changes): Heading Style
mirrors the Font module (order, labels, and the Custom… font-family
free-text option); per-row font uses the same slider controls; the row
threshold builder uses the card builder's wording (its "top to bottom"
label was simply wrong — rows auto-sort too); threshold border width is a
slider like the Border module; Palette-Manager ON-defaults now seed every
freshly-enabled control (row icon color, threshold rules, fade points) —
not just the card-level modules; the "styled" indicator dot is one size and
color everywhere; Advanced CSS opens via the standard chevron header. See
`CHANGELOG.md` for the itemized list.

### The beta.2 fix round in detail

Beta.1's live font-module test round (project owner, real dashboard) showed
the plain-inheritance approach fails on every card that overrides fonts
internally. Beta.2 fixes all of it plus the rest of the planned v0.8 cycle:

- **Per-card font companions** — light (`#info`/brightness), button
  (`!important` vs the adopted-stylesheet cascade), sensor/entity
  (`.name`/`.value` at 1.75×/`.measurement`), gauge + thermostat (`.title`,
  value-text color via variables), entities-and-friends card **titles**
  (`--ha-card-header-*`), heading weight/family. Two documented
  unreachables: gauge value-text *size* (SVG auto-scale) and the
  thermostat's big number *size* (hard-coded 57px, no hook). *(Both were
  later live-probed as reachable with `$`-pierce styles; their Font-module
  controls are planned for v0.11 — glance icon color is not.)*
- **Form-editor shim** — HA's newer schema-driven card editors
  (`getConfigForm()`) rejected any card carrying `uix:`/`card_mod:` into
  YAML-only mode ("Key 'uix' is not expected"); neither engine patches that
  path (upstream gap, reported to UIX). The injector now shims the form
  editor's validation to ignore both keys.
- **Per-row fonts + rows-in-stacks** — per-entity font size/weight
  overrides; the per-entity rows section now also appears for an entities
  card nested in a stack; bare-string rows (`entities: [sensor.a]`) are now
  styleable at all (they were silently skipped — promoted to object form
  only when styled).
- **Color Palette Manager** — named custom colors as swatches in every
  picker + ON/OFF default overrides, stored per HA user like presets.
- **Attribute-based thresholds** (item #16 — done) — "Value read from"
  selector per threshold; generates/round-trips `state_attr(...)` Jinja.

### The beta.1 feature round in detail

- **Stack child styling** — vertical-stack/horizontal-stack/grid cards show
  one styling section per child, each with the full module set for that
  child's card type, written into the child's own `card_mod:`/`uix:` block.
  Went from "planned for v1.0 via embedded-editor hooking" to shipped in a
  day once the simpler framing landed (proposed by the project owner):
  a container's `cards:[]` is the same shape as an entities card's
  `entities:[]` rows, and both engines natively apply a child's own style
  block — so no editor hooking is needed at all. The open/save pipeline was
  extracted to `src/editor/studio-state.ts` and is now literally shared
  between top-level cards and stack children (the merge-dedup test suite
  exercises the real exported functions instead of a mirror).
- **Font module** ([#25](https://github.com/dertrolli/card-mod-studio/issues/25))
  — text size, weight, family, and color for cards other than headings
  (entities-card rows, markdown, tile, sensor, glance, …). Most cards
  needed nothing special — `font-size`/`color`/`font-family` are genuinely
  inherited CSS properties that reach them from `ha-card` with no shadow
  piercing. Tile cards were the exception, and a genuinely new instance of
  the gauge/tile "component reads its own CSS variable" class of bug from
  v0.7.1: `<ha-tile-info>` reads `--ha-tile-info-{primary,secondary}-*`
  variables rather than the plain properties it'd normally inherit, so the
  naive form silently did nothing there — caught by live-testing the naive
  form as a negative control (see `docs/DEVELOPMENT.md`), not source
  reading alone.

## Recently shipped (v0.7.1)

A pure correctness release from a full-codebase audit (agent-assisted code
review of every parser/generator round-trip + primary-source re-verification
of the card-mod/UIX compatibility assumptions + live checks against both
engines). Highlights — see `CHANGELOG.md` for the complete list:

- **Gauge and tile colors finally work** — Accent Color (and Threshold's
  accent-color property, including Fade mode) now actually recolors a gauge
  card's arc, a needle gauge's needle + value text, a tile card's icon on
  active/state-colored entities, and tile feature rows (bar gauge/toggle).
  Root cause across all of them: HA writes these colors as *inline styles*
  per render (`--gauge-color` on `<ha-gauge>`, `--tile-color` on the tile's
  `ha-card`), which silently beat the Studio's inherited variables; the fix
  is `!important` on the right target (see `docs/DEVELOPMENT.md`'s
  inline-styleMap pattern note).
- **"The color won't change" stale-override class fixed** — Accent Color's
  per-card-type companion variables leaked into Advanced CSS on every
  reopen and, being emitted last, overrode every newly-picked color.
- **On/off "controlled by" entity pickers filter to genuinely toggleable
  domains**; the layout-card banner no longer promises a per-child Style
  button that doesn't exist (see item #7).
- **Several silent data-loss paths closed**: entities-row hand-authored CSS
  wiped by any unrelated edit (rows now have their own invisible
  Advanced-CSS passthrough); hand-authored `@keyframes`/`@media` deleted on
  first save; standalone `transition:` eaten; `!important` stripped from
  preserved CSS; differing `card_mod:`/`uix:` leftovers destroying one side
  on merge.
- **Pre-0.7.0 presets no longer crash the panel** — stored presets are
  schema-migrated on load.
- Round-trip fidelity: negative threshold values, grayscale+brightness
  combinations, custom-entity animation triggers, hand-authored borders
  (no more invented 12px radius), 8-digit hex in Fade points.

## Recently shipped (v0.7.0)

- **Searchable entity picker everywhere** — every entity field (Threshold's
  entity, Animation's custom trigger, and the new "controlled by" fields
  below) now uses HA's own `<ha-entity-picker>` via a shared
  `cms-entity-picker` component, instead of a bare text input.
- **Cross-entity control for Icon Color, Accent Color, Background, and
  Filter** — these modules can now be driven by a different entity than the
  card's own, matching what Threshold and Animation already supported.
  Directly answers the most-requested pattern: styling one card's appearance
  off a *different* entity's state (e.g. a button card's icon reflecting a
  separate status sensor).
- **Icon Color and Accent Color's conditional mode is no longer hidden on
  cards whose own entity has no on/off state** (e.g. a `button` card) — it
  now always offers "Different for ON/OFF," with a clear warning if neither
  the card's own entity nor a picked "controlled by" entity is toggleable.
  Dropped the `--accent-color` CSS-variable name/explanation from the
  Accent Color panel — no other module exposes its underlying variable.
- **Multi-property threshold rules** — one shared rule set can now drive
  several CSS properties at once (e.g. icon color *and* accent color
  together), instead of needing the same rules duplicated per property.
- **Threshold Colors "Fade" mode** — an alternative to discrete step rules:
  define value→color points and the color blends smoothly between them,
  clamped at the ends. Approximated internally as ~32 tightly-spaced step
  rules (reusing the existing engine) but round-trips back to your actual
  points, not the generated ones, on reopen. Points can be reordered with
  ▲/▼ swap buttons.
- **Fixed a latent silent-data-loss bug** in the Icon Color recognizer
  (claimed `ha-state-icon.color` even when it didn't understand the value,
  permanently blocking Threshold/Advanced CSS from ever reading it) — found
  while testing the multi-property threshold work.
- **Fixed: Gradient mode's colors could fail to apply against real
  card-mod.** The internal marker property originally encoded the gradient's
  anchor points as JSON; real card-mod's own parsing silently drops an
  entire style block the instant a `{`/`}` character appears anywhere in a
  custom property's value, even inside a quoted string. Switched to a
  brace-free encoding, verified end-to-end against both a live card-mod and
  a live UIX instance.
- **Fixed: typing a new value into a gradient point could scramble a
  different point's value mid-edit**, because the list re-sorted on every
  keystroke with unkeyed rows. Value now commits on blur/Enter; rows are
  keyed by point id.

## Recently shipped (v0.6.1)

- **Consistent color palette for Threshold Colors** — the compact swatch +
  popover picker already used elsewhere now covers every threshold rule
  color and default color, at both the card and entities-row level, instead
  of hand-typed/copy-pasted hex values. `parseThresholdJinja` recognises
  `var(--x-color)` palette tokens so a picked preset round-trips correctly.
- **Resizable style dialog** — opening Style on a short-content card (e.g.
  tile) no longer traps the module list in the card's original short dialog
  height. Root-caused to HA's MDC → "Web Awesome" dialog migration (stale
  `--mdc-dialog-max-height` targeting) plus `hui-card-element-editor`
  defaulting to `display: inline` (on which `min-height` is a no-op) — fixed
  both, verified live.
- **Fixed silent data loss in entities-row threshold parsing** — the
  default color of a per-row threshold rule was being discarded on every
  panel re-open (regex truncation at the Jinja `{{ ... }}` boundary),
  silently replaced with a hardcoded fallback. Found while building the
  palette feature above; fixed by routing through the existing Jinja-safe
  `parseCss` instead of an ad-hoc regex. Now unit tested
  (`parseEntityRowCss` in `state-mapper.ts`).
- **Fixed card_mod:/uix: duplication on edit** — editing an already-styled
  card left a stale copy of the *other* key sitting alongside the new one
  instead of consolidating to a single source of truth. The panel now merges
  settings from both keys on open (`mergeStudioStates`/`mergeEntityRowStyles`)
  so nothing is lost, and clears the inactive key on save instead of leaving
  it stale or syncing it forever (`applyCardModStyle`). The separate "Copy to
  card_mod" fix button keeps its own verbatim-copy behavior, since it exists
  specifically for when neither engine can be confirmed installed.
- **Fixed silent CSS data loss when a selector is declared twice** — a
  hand-edited pattern (static default in one `ha-card { }` block, later
  overridden by a conditional value in a second `ha-card { }` block) made
  the second, actually-live declaration vanish during parsing instead of
  either being recognised or falling through to Advanced CSS. `parseCss`
  now coalesces same-selector blocks using real CSS cascade semantics
  (later declaration wins) before any module recognizer runs. Found via a
  real user-reported card and required to correctly round-trip it alongside
  the merge fix above.

## Recently shipped (v0.6.2)

- **Fixed the threshold color-palette popover opening far off-screen (or
  invisible) inside HA's real card-edit dialog** — reported with a
  screenshot right after v0.6.1 shipped. HA's dialog nests a native
  `<dialog>` two shadow roots deep that carries a CSS transform (breaking
  `position: fixed`'s normal viewport-relative behavior for any descendant)
  and is shown via `showModal()` (browser "top layer" — no z-index outside
  it can paint above it). The popover now renders into a portal appended as
  a child of that dialog when one is present (staying in the top layer),
  positioned relative to the dialog's own rect instead of the viewport's;
  falls back to `document.body`/viewport-relative when there's no dialog.
  Verified live across six viewport sizes with a new permanent check that
  opens the real dialog and confirms the popover is genuinely clickable at
  its rendered position, not just present in the DOM
  (`tools/sandbox/harness/dialog_popover_check.mjs`) — the standalone-
  mounted `palette_check.mjs` has no `<dialog>` ancestor and could never
  have caught this.

## Recently shipped (v0.6.0)

- **UIX support** — detects [UIX](https://uix.lf.technology/) (a card-mod-derived
  HA integration) alongside card-mod, reads `uix:` style blocks with UIX's own
  `uix:` > `card_mod:` precedence, and switches generated output to `uix:` only
  when UIX is installed and card-mod is not (`card_mod:` stays the default —
  UIX fully supports it as a fallback). Verified against a real running UIX
  integration in Docker, not just source-reading — see `tools/sandbox/run-uix.sh`.
- **Reverse-compatibility warning** — a card (or an individual `entities`-card
  **row** — checked independently, not just the top-level card) styled only
  under `uix:` now gets a specific warning (with a one-click "copy to
  card_mod" fix for plain CSS) if UIX isn't installed, instead of silently
  rendering unstyled. `uix:` content using macros/billets gets an
  incompatibility warning instead (worded differently depending on whether
  card-mod or UIX is the active target — see `usesUixOnlyFeatures` call sites
  in `cms-panel.ts`), since card-mod can't run those under any key and the
  studio can't safely regenerate them either.

## Recently shipped (v0.5.0)

- **Unified "Apply when" controls** + plain-language hints across Background /
  Visual Filters / Animation; ON/OFF gated on entity state (no more no-op
  conditions); state-gating bug (Lit boolean-attr footgun) fixed.
- **Threshold "first match wins" legend** with auto-sort, so the rule stack is
  finally understandable.
- **Per-card module availability corrected** (heading bg/border hidden, glance
  icon-color hidden, alarm-panel/media-control icon-color exposed) — item #3 below
  is now **partly done**; the remaining piece is making unreachable selectors
  *work* via `$`-pierce.
- **Heading icon-size fallback** (`--mdc-icon-size` + `--ha-icon-size`) — item #2
  **done**. *(The `--ha-icon-size` twin was later found inert and dropped in
  v0.10.0 — see item #2.)*
- **Width-responsive panel** — item #14 **done**.

> **Tooling unlock:** a real-HA Docker + Playwright sandbox now lives in
> `tools/sandbox/` (renders cards *and* the editor, measures computed styles, and
> screenshots the panel per card type). The "needs live HA / manual testing"
> blocker called out on items #3, #8, #9, #10 below **no longer applies** — they
> are now empirically testable.

Effort key: **S** ≈ <½ day · **M** ≈ 1–2 days · **L** ≈ 3+ days / needs live HA.

---

## Now — correctness & compatibility (target: v0.4.x)

These keep the tool correct against current card-mod / HA. Several come straight
from the audit.

| # | Item | Why | Effort |
|---|---|---|---|
| 1 ✅ | **Protect dictionary-form `card_mod` from lossy save** | **Done in two stages:** v0.9.1 shipped the preserve-verbatim guard + banner (no more corruption/loss); v0.10.0 made dict styles *editable* (beta.1, field-tested, final 2026-10-04) — the `.` entry runs through the full module pipeline, every pierced entry is preserved byte-identically in original key order (and shown read-only in Advanced CSS), and only mixed-form (a plain style on one key plus a different dict on the other, or a dict whose `.` isn't plain CSS) stays frozen. | M |
| 2 ✅ | **Heading module: stop relying on `--mdc-icon-size`** | **Done (v0.5.0)** — emitted `--mdc-icon-size` + `--ha-icon-size`. Sandbox confirmed `--mdc-icon-size` sizes the heading icon. **Corrected (v0.10.0):** `--ha-icon-size` turned out to be inert — nothing in HA's frontend reads it (0 uses at 2026.8.0, 2026.9.4 and 2026.10.0b0), so it was never a working forward-compat fallback; v0.10.0 stopped emitting it from the heading icon rule (older output carrying it is still recognised). The Icon size control added in v0.9.0 still writes the twin next to `--mdc-icon-size` on `ha-card` — harmless, since HA ignores it. `--mdc-icon-size` stays: it is still the live variable and HA's own usage of it grew (179 → 192 → 208 uses), so the premise that MDC variables are on their way out isn't borne out. | S |
| 3 ◐ | **Per-card icon-color selectors** | **Partly done (v0.5.0):** dead/missing controls corrected (glance hidden, alarm-panel/media-control exposed). **Remaining part closed (v0.10 probes):** styling the glance icon via card-mod `$`-pierce was live-probed on both engines and is **not achievable** (HA colors it with an inline per-state style inside the `state-badge` shadow root; every pierced variant tried left it unchanged) — a documented limitation, not a pending feature. | L |
| 4 ✅ | **Reconcile docs with code** | **Done (v0.6.2 repo cleanup)** — the retired `docs/BUG_FIX_PLAN.md` described a sensor `--paper-item-icon-color` path that was never in the shipped generator (`iconColorBlock()` has no card-type branching and never has); confirmed against current source, and against `CARD_SUPPORT_MATRIX.md` showing plain `ha-state-icon` already works for sensor cards. Stale section retired along with the rest of that file. | S |
| 5 ✅ | **Pin card-mod version in README** | **Done (v0.9.0-beta.3)** — compatibility table states the live-verification baseline (then HA 2026.7.0, card-mod 4.2.1, UIX 7.6.1; refreshed each release — v0.10.0: HA 2026.9.4 + 2026.10.0b0, card-mod 4.2.1, UIX 8.3.1). | S |
| 6 ✅ | **Phase out `--paper-item-icon-active-color`** in the accent module | **Done (v0.9.0-beta.3)** — no longer emitted; still claimed on parse so legacy configs upgrade cleanly on save. | S |

---

## Next — high-value features (target: v0.5)

| # | Item | Description | Effort |
|---|---|---|---|
| 7 ✅ | **Container child-card editing** | **Done:** `conditional`, `entity-filter` and containers nested in containers (any depth, entities rows and tile Features inside) in v1.0.0-beta.1 (`src/utils/child-slots.ts`); before that, **mostly done (v0.8.0-beta.1)** for vertical-stack/horizontal-stack/grid: per-child styling sections write into `cards[i]`'s own `card_mod:`/`uix:` — no embedded-editor hooking needed (a container's `cards:[]` is the same shape as entities rows; approach proposed by the project owner). Remaining: `conditional` cards (single `card:` key), containers nested inside containers (no recursion yet), per-row styling of a nested entities card. The originally-sketched embedded-editor binding is now unnecessary and retired. | M |
| 8 | **Modern card coverage: `sections` / `heading` / `area`** | **Verified (v0.5.0):** the heading module's selectors matched HA then, and `sections` views work in production. **Superseded (v0.10.0):** HA 2026.10 changed the heading title to `<h2 class="heading">`, so `.title p` no longer matches there; the module now uses HA's `--ha-heading-card-*` variables (+ `.content p, .content .heading` for the font family, `.content ha-icon` for the icon), verified on 2026.9 and 2026.10. **Remaining:** the `area` card and styling hooks for section **heading badges**. | M |
| 9 ✅ | **Tile card feature styling** | **Done (v1.0.0-beta.1)** — a Features module on the tile: height, corner radius, colour via `hui-card-features { --feature-height; --feature-border-radius; --feature-color !important }`, measured on card-mod and UIX (HA 2026.11) and HA 2025.9 before building; `--feature-button-spacing` had no measurable effect and is not offered. | M |
| 10 | **Custom-card support: Mushroom & Bubble** | **Planned for v0.11** ([`docs/V0.11_PLAN.md`](V0.11_PLAN.md) WS2/WS3). Measured 2026-10-27: Mushroom classic cards take `ha-card { --card-primary-* }` (or `:host { --mush-* }`), the v5 template card takes the tile variables, Bubble takes direct class selectors — on both engines; today's Studio has 24 dead controls on them. The earlier "most-requested" label has no traceable source (no issue or forum request found), hence a checkpoint after the first v0.11 beta. | L |

---

## Later — polish & reach

| # | Item | Description | Effort |
|---|---|---|---|
| 11 ✅ | **Smooth/gradient thresholds** | **Done (v0.7.0)** — "Fade" value mode, approximated as ~32 dense step rules with the real anchor points recovered on reopen via a marker property. | M |
| 12 ✅ | **Import / export styles** | **Done (v1.0.0-beta.1)** — 📚 My Presets copies a card's style or all presets as JSON text and pastes it onto another card / into another HA (`style-transfer.ts`). | S |
| 13 ✅ | **Preset management UX** | **Done (v1.0.0-beta.1)** — rename, reorder (↑/↓), duplicate, delete, export/import (see #12). | S |
| 14 ✅ | **Mobile-friendly panel** | **Done (v0.5.0)** — a ResizeObserver stacks the preview below the controls below ~600px instead of starving them. v0.10.0 raised the breakpoint to 720px panel width and reworked the phone layout (wrapping rows, icon-only Style button below 500px viewport, larger touch targets). | M |
| 15 | **Animation builder** | Visual keyframe editor beyond the built-in presets. | L |
| 16 | **More threshold sources** | Allow thresholds on an entity **attribute** (e.g. `battery_level`) and on `state_attr(...)`, not just the state value. | M |
| 19 ✅ | **Per-row entities uix-only warning** | **Done (v0.6.0)** — `isUixOnlyRowStyle`/`hasUixOnlyRow` (`style-compat.ts`) extend the reverse-compat warning to entities-card rows, not just the top-level card. | S |
| 23 ✅ | **Dict-form entities-row styles aren't read back** | **Done (v0.10.0)** — dict-form rows use the same DictSource carrier as cards: the row's `.` entry parses into the per-row controls and is regenerated on save, pierced entries preserved verbatim; a mixed-form row stays untouched and shows a lock note instead of controls. (The wipe half was already fixed in v0.7.1.) | M |
| 24 ✅ | **Rows sharing an entity ID cross-contaminate styling** | **Done (v0.9.0-beta.3)** — per-row styles keyed by row position; picker opens the exact clicked row. Original issue: `_entityRowStyles` is keyed by `row.entity`, so two rows referencing the same entity (valid `entities`-card YAML) silently collapse to one style slot — editing either row's color in the studio overwrites both. Needs a positional (index-based) key instead of entity-based, which touches the existing (pre-UIX) row-styling data model, not just the UIX addition. | M |
| 25 | **Partially hand-authored styles gain module defaults on save** | Found in the v0.7.1 audit, the border case fixed there (`border:` no longer gains a 12px radius); the same class remains for Heading (a bare `.title p { font-size }` gains icon color/size + alignment defaults on save, because the module always emits its full control set) and Filter (a bare `filter: brightness()` gains a `transition:`). Fixing properly means modules tracking which fields were actually present vs. defaulted — a data-model change, not a one-liner. | M |
| 26 ✅ | **`rgb()`/`rgba()` colors in threshold rules aren't re-parsed** | **Done (v0.9.0-beta.3)** — plus a multi-rule default-color mis-parse found and fixed in the same regex. Original issue: A rule colored via a comma-containing color function generates fine but `parseThresholdJinja`'s rule regex can't read it back — the whole block falls to Advanced CSS on reopen (preserved verbatim, just no longer editable as rules). The color picker only emits hex/`var()` tokens today, so this needs hand-typed values to hit. | S |
| 20 | **UIX billets module** | A small key/value table editor for [UIX billets](https://uix.lf.technology/) (reusable named style constants) — bounded scope, unlike macros below. Nobody's asked for it yet; build when there's a real request. | S |
| 21 | **UIX macros — raw editor only** | UIX macros are user-defined parameterized Jinja2 snippets; a *visual* composer doesn't generalize the way color-picker/slider modules do. The tractable version is a raw-text editor for `uix.macros`, same philosophy as the existing Advanced CSS escape hatch — today the Studio doesn't read or write `uix.macros` at all (it's preserved untouched if present, but can't be created). Low priority; scope for real if requested. | M |
| 29 | **Conservatism follow-ups from the 2026-08 full-codebase audit** | Deferred cosmetic/nuance findings (everything data-loss or wrong-output was fixed in v0.9.1): (a) `!important` on claimed hand-written declarations is dropped on regenerate — C2; (b) off-first binary on/off conditionals normalize to on-first — binary-equivalent, but third states (`unavailable`/`unknown`) swap branches — C4; (c) an incompletely-filled condition UI (custom/value mode before an entity is picked) emits the unconditional form and flattens to "Always" on reopen instead of persisting the half-picked choice — W8-adjacent. All are safe-but-lossy normalizations; fixing them properly means field-presence tracking, same data-model work as item #25. | M |
| 22 | **Bulk dashboard `card_mod:`/`uix:` key migration** | Explicitly requested and explicitly **parked** — since the Studio always keeps `card_mod:` working as a fallback, nothing *needs* migrating for correctness, only for YAML tidiness. Mechanically this is a key rename, not a content transform (both engines share CSS/Jinja2 syntax), but the Studio currently only ever sees one card at a time via the injected per-card editor. A real bulk tool means reading/rewriting the *whole* dashboard over HA's websocket API — meaningfully higher blast radius than anything else in this tool (a bug could touch every card at once). Needs its own dry-run/preview design before any code, not just a "next roadmap item." | L |

---

## HACS / distribution

| # | Item | Description | Effort |
|---|---|---|---|
| 17 | ✅ **HACS default repository** | **Done** — accepted into the HACS default store (2026-06). README updated to the default-store install flow. | — |
| 18 | **Release hygiene** | `dist/` is built by CI on tag (`release.yml`) and is correctly gitignored (no longer committed). Keep `package.json` the single version source; the panel header now reads `__APP_VERSION__`. Ensure each release bumps `package.json` and tags `vX.Y.Z`. | S |

---

## Engine watch — audit of upstream changes

### Refresh 2026-10-03 (v0.10.0 release readiness)

Re-audited from upstream source and release notes, then re-verified live:
**HA 2026.9.4 (current stable) and HA 2026.10.0b0 (2026.10.0 releases
2026-10-07), each with card-mod 4.2.1 and with UIX 8.3.1 — the full
live-check suite is green on all four rigs.** (This replaces the 2026-08-06
baseline below.)

- **The editor injection surface is unchanged** from HA 2026.8.0 through
  2026.10.0b0: `hui-dialog-edit-card`, `hui-card-element-editor`,
  `hui-form-editor`, `ha-dialog`/`ha-dialog-footer` and the
  `ha-button[slot=secondaryAction]` footer differ only in trivial CSS/imports.
  The `hui-form-editor` shim is still needed — UIX still has no handling for
  `getConfigForm()`-based editors.
- **card-mod is effectively unmaintained.** 4.2.1 is still the newest card-mod
  release (no commits on `master` since 2026-02-09; the only newer tag is a
  side-branch pre-release for HA 2026.4's dialogs). On HA ≥ 2026.8 it
  **hangs if the active *theme* defines `card-mod-*-yaml` variables**: its
  `yaml2json` waits for a `developer-tools-router` element that HA no longer
  defines (HA 2026.9 adds a second crash in the mock card-mod builds) —
  upstream issues #606 / #617, open, no fix. Users on the default theme, or a
  theme without those variables, are unaffected. The README now carries a
  caveat recommending UIX (a drop-in replacement) for affected users.
- **UIX 8.0 → 8.3.1** (stable): 8.1.0 (2026-08-22) — icon / entity-picture
  styling and per-entity overrides (`--uix-icon-for-<entity_id>`), performance
  toggles, a `javascript` action, theme YAML parsed with `js-yaml` directly
  (immune to the card-mod hang above); 8.2.0 (2026-09-09) — the **UIX Broker**
  (global interactions stored in the integration's options, not on cards),
  document event renamed `uix_update` → `uix-update`; 8.3.0 (2026-09-20) —
  Broker directives and lifecycle events (`uix-applied`, `uix-styles-update`,
  `uix-theme-update`); 8.3.1 (2026-09-22) — Map spark restored after HA 2026.9's
  map changes. **The styling contract the Studio relies on is unchanged**:
  `uix:` over `card_mod:` precedence, the `card_mod:` fallback, the
  `card-mod.js`-resource abort in the config flow.
- **UIX 8.4 (beta; 8.4.0-beta.7 shipped 2026-10-03) will require HA ≥ 2026.10**
  (its `hacs.json` minimum was bumped on `dev`), so 8.4.0 final won't install
  through HACS on older HA. The sandbox still defaults to 8.3.1.
- **HA 2026.10 changes that touch us:**
  - **Heading card** — the title is now `<h2 class="heading">` (`<h3>` for
    subtitle style) instead of `<p>`, which silently broke the old
    `.title p` output. **Fixed in v0.10.0** (see "Recently shipped").
  - **Light card** — `round-slider` was replaced by `ha-control-circular-slider`
    (`--round-slider-*` → `--control-circular-slider-*`). The Font module's
    light selectors (`#info`, `.brightness`) are unchanged and the Studio
    emits no round-slider variable; covered by the live suite.
  - Visual-only shifts worth knowing: the `ha-card` header got more padding
    and a tighter line-height; entities rows render `secondary_info` through
    `state-display` (2026.9). The `--ha-card-header-*` variables and the
    per-row selectors we use are still read.
- **Variable usage in HA's frontend:** `--mdc-icon-size` is still the live
  icon-size variable and its usage grew (179 → 192 → 208 uses across
  2026.8 → 2026.9 → 2026.10); `--ha-icon-size` is read by nothing (see item
  #2).

### Earlier audit (2026-08-06) — HA 2026.8.0 / UIX 8.0.0

Both engines' releases and docs were re-audited and the sandboxes upgraded;
**the entire live-check suite was green on card-mod 4.2.1 AND UIX 8.0.0,
both on HA 2026.8.0** (then the verification baseline).

- **card-mod**: 4.2.1 is still the current stable — zero upstream changes
  since our last audit (one beta-only patch for HA 2026.4.0b dialogs,
  superseded).
- **UIX 7.6.1 → 8.0.0**: the 8.0.0 major's only breaking change is
  requiring HA ≥ 2026.8.0 — the `uix:`/`card_mod:` styling contract we
  generate against is byte-for-byte unchanged (re-verified live: fallback
  reads, `uix:` precedence, all module output). Internal `state_color` →
  `color` renames track HA 2026.8 and don't touch styling.
- **UIX Forge is the real news** (7.x→8.x feature line): templated
  elements ("molds"), server-stored reusable configs ("foundries",
  `foundry:` key), and add-on behaviors ("sparks": tooltips, buttons,
  overlays, backgrounds, maps, locks, …) configured under a card's
  `forge:` key. This is a second, larger config surface next to `uix:` —
  see items #27/#28 below. The Studio already preserves unknown card keys
  verbatim, so `forge:`/`foundry:` cards are safe to edit today.
- **HA 2026.8 platform changes that affected us** (sandbox/tooling only —
  no product code change was needed):
  - YAML-mode dashboards can no longer enter edit mode at all → the card
    editor (and our Style button) is reachable only on storage dashboards
    (README/Troubleshooting note added).
  - `hui-dialog-edit-card` / `hui-card-options` injection surface:
    unchanged, verified through the real dialog.
  - Harness gotchas fixed: `http.server_host` now triggers a blocking
    confirm dialog (removed from rig configs); the kebab → "Edit
    dashboard" dropdown ignores synthetic clicks (checks navigate with
    `?edit=1`); sensor-card graphs render nothing without recorder history
    AND a hass update after mount (rigs now run recorder+history; checks
    re-assign hass).

New items from this audit:

| # | Item | Description | Effort |
|---|---|---|---|
| 27 ✅ | **Forge/foundry preservation guard** | **Done (2026-08-06, with this audit)** — regression tests assert a card carrying `forge:`/`foundry:`/`uix.macros` keeps them identical through a Studio edit targeting either key, and through style clearing (test/generator.test.ts). | S |
| 28 | **UIX Forge / sparks support** | Visual editing for the Forge surface (spark toggles like tooltip/background/overlay-icon per card, mold/foundry awareness). This is a UIX-only, post-1.0-sized feature — scope a minimal first slice (read + preserve + a "this card uses Forge" indicator, maybe tooltip spark editing) only after the v1.0 structural items land. Overlaps: UIX billets (#20) / macros (#21) remain separate small items. | L |

## Engineering / maintenance

- **Selector resilience:** injection depends on internal HA element names
  (`hui-dialog-edit-card`, `hui-card-element-editor`, `ha-button[slot=secondaryAction]`).
  Keep these centralised (`dom-helpers.ts` / `cms-injector.ts`) and add a smoke
  test / manual checklist after each major HA release. *(Done for HA
  2026.8.0 on 2026-08-06, and again for HA 2026.9.4 + 2026.10.0b0 on
  2026-10-03 — full suite on both engines; see "Engine watch" above.)*
- **Parser test corpus:** grow `test/parser.test.ts` with real-world hand-written
  `card_mod` snippets (especially dict form) to lock in round-trip behaviour as
  #1 and #10 land.
- **Tree-shaking:** dead utility code was removed in v0.4.0; keep the helper
  surface minimal (add helpers only when used).

---

## Explicitly out of scope

Not worth supporting:

- `iframe` / `webpage`, `map` — cross-origin / map-library content; only border/radius apply.
- Deep `energy-*` SVG styling — Advanced CSS only.
- Arbitrary Jinja2 logic in the visual UI — the Advanced CSS editor is the
  intended escape hatch for anything beyond on/off and numeric thresholds.
- **A UIX Forge equivalent.** [Forge](https://uix.lf.technology/) is UIX's own
  first-party visual template builder. Rebuilding it inside Card Style Studio
  would be a worse clone of a tool that already exists for exactly that job,
  and pulls the project away from what makes it useful: working the same way
  whether someone has card-mod or UIX. A UIX-only user who wants Forge-level
  power should just use Forge.
