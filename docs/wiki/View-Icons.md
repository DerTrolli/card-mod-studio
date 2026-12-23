# View Icons

*New in 1.2.0.* The small icons in the dashboard's header, one per view, can
change color and blink depending on an entity: green while everything is fine,
orange for a warning, blinking red for an error. You see which view needs
attention without opening it.

## Set it up

1. Edit the dashboard, and click the pencil next to the view's icon in the
   header.
2. In Home Assistant's view dialog, click 🎨 **Style**.
3. Pick the **entity**. *Value read from* can use one of its attributes
   instead of the state.
4. Add rules: `is error` → red, *Blink fast*. Numbers work too: `< 20` → red.
   Every rule shows the icon as it will look.
5. *Otherwise* sets what happens when no rule matches. Leave the color empty
   to keep the header's own color.
6. **Save** the view.

**Several views with the same rules?** Set up one, save it, then use *Copy
rules from* in the next view. Everything but the entity is copied.

## Good to know

- **Text is compared exactly as Home Assistant stores it**, for example
  `charging`, not a translated name. The panel shows the value right now.
- **Text rules are checked first**, in the order listed, then number rules,
  sorted as in [Threshold Colors](Threshold-Colors).
- **While the entity is unavailable or unknown**, the icon keeps its normal
  look. Add a rule `is unavailable` to style that too. A number rule never
  matches then.
- **Blinking** takes 8 seconds (slowly), 4 (normal) or 2 (fast). Icons with the
  same speed blink together. Browsers set to *reduced motion* show the color
  without the blinking.
- **A view without an icon** gets its title styled. With *Show icon and title*,
  the icon is styled.
- Home Assistant shows view icons only when the dashboard has more than one
  view.

## It needs the Studio

Card styles keep working without the Studio, because card-mod or UIX reads
them from the card. Neither reads a style from a view: they can only style view
icons through a theme. So the Studio does this itself, on every device that
loads it. Without the Studio the icons simply look normal again. card-mod or
UIX isn't needed for it.

## Coming from a theme

If your theme colors the icons with `card-mod-root` (or `uix-root`), you can
move over one view at a time: where a view has rules in the Studio they win,
and the theme keeps styling the others. Remove the theme code once all views
have moved.

## In YAML

The rules are stored in the view, so they also work in YAML dashboards:

```yaml
views:
  - title: Batteries
    icon: mdi:battery
    card_style_studio:
      view_icon:
        entity: input_select.battery_status
        rules:
          - { operator: is, value: ok, color: green }
          - { operator: is, value: charging, color: green, blink: slow }
          - { operator: is, value: error, color: red, blink: fast }
        default_color: brown     # optional
        default_blink: slow      # optional: slow, normal or fast
```

`attribute:` reads an attribute instead of the state. Operators: `is`,
`is-not`, `<`, `<=`, `>`, `>=`, `==`, `!=` (put `<` and `>` in quotes).
