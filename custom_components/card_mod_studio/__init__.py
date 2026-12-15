"""Card Style Studio — settings for the Card Style Studio card editor.

The Studio itself is a frontend plugin (card-mod-studio.js). This optional
integration gives it an entry on Settings → Devices & services, whose options
are defaults for everyone on this Home Assistant: the Studio's language,
whether each user is asked which language they want, and the default ON/OFF
colours. A user's own choices in the Studio still win.

The Studio reads the options with the websocket command
``card_mod_studio/config`` and keeps them current with
``card_mod_studio/subscribe``, which pushes the new options to every open
browser when an admin changes them (any signed-in user may read them).

Since 1.1.0 (issue #44) an admin's browser also reports, with
``card_mod_studio/engine_status``, whether card-mod or UIX loaded. Without
either, styles are saved but nothing applies them, so the integration raises
a Repairs issue with install links, and clears it when a browser finds one.
Only the browser can tell: card-mod has no server side and can be loaded as
a dashboard resource or from ``frontend: extra_module_url``.
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.typing import ConfigType

from .const import (
    CONF_ASK_LANGUAGE,
    CONF_LANGUAGE,
    CONF_OFF_COLOR,
    CONF_ON_COLOR,
    COLOR_OPTIONS,
    DEFAULT_OPTIONS,
    DOMAIN,
    ENGINE_LEARN_MORE_URL,
    ENGINE_LINKS,
    ISSUE_NO_ENGINE,
    OLD_TITLE,
    TITLE,
)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

#: Fired when the options change; open subscriptions resend the config.
EVENT_UPDATED = f"{DOMAIN}_updated"


def _color(name: Any) -> str | None:
    """A named theme colour → the CSS the Studio writes; 'default' → None."""
    if isinstance(name, str) and name in COLOR_OPTIONS and name != "default":
        return f"var(--{name}-color)"
    return None


def studio_config(hass: HomeAssistant) -> dict[str, Any]:
    """What the Studio gets: the options with defaults filled in."""
    entries = [e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED]
    options: dict[str, Any] = {**DEFAULT_OPTIONS, **(entries[0].options if entries else {})}
    return {
        "configured": bool(entries),
        "language": options.get(CONF_LANGUAGE, "auto"),
        "ask_language": bool(options.get(CONF_ASK_LANGUAGE, True)),
        "on_color": _color(options.get(CONF_ON_COLOR)),
        "off_color": _color(options.get(CONF_OFF_COLOR)),
    }


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config"})
@callback
def ws_config(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the Studio its instance-wide defaults."""
    connection.send_result(msg["id"], studio_config(hass))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the config now and again after every change, until unsubscribed."""

    @callback
    def push(_event: Event | None = None) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], studio_config(hass)))

    connection.subscriptions[msg["id"]] = hass.bus.async_listen(EVENT_UPDATED, push)
    connection.send_result(msg["id"])
    push()


def _loaded(hass: HomeAssistant) -> bool:
    return any(e.state is ConfigEntryState.LOADED for e in hass.config_entries.async_entries(DOMAIN))


#: hass.data key: a browser found card-mod or UIX since Home Assistant started.
ENGINE_SEEN = f"{DOMAIN}_engine_seen"


def set_engine_found(hass: HomeAssistant, found: bool) -> None:
    """Raise the "no card-mod or UIX" Repairs issue, or clear it."""
    if found:
        hass.data[ENGINE_SEEN] = True
    # UIX has a server side: when it is loaded, an engine is there whatever
    # a browser says. And once any browser found one, a later "missing" from
    # another (a failed download, an old cached page on a wall tablet) does
    # not raise the issue again until Home Assistant restarts.
    if hass.data.get(ENGINE_SEEN) or "uix" in hass.config.components or not _loaded(hass):
        ir.async_delete_issue(hass, DOMAIN, ISSUE_NO_ENGINE)
        return
    ir.async_create_issue(
        hass,
        DOMAIN,
        ISSUE_NO_ENGINE,
        is_fixable=False,
        # Not kept over a restart: open pages report again when they
        # reconnect, new ones when they load.
        is_persistent=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key=ISSUE_NO_ENGINE,
        translation_placeholders=dict(ENGINE_LINKS),
        learn_more_url=ENGINE_LEARN_MORE_URL,
    )


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/engine_status", vol.Required("found"): cv.boolean}
)
@callback
def ws_engine_status(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A browser found card-mod or UIX (found=True), or neither after waiting."""
    set_engine_found(hass, msg["found"])
    connection.send_result(msg["id"])


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the websocket commands once."""
    websocket_api.async_register_command(hass, ws_config)
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_engine_status)
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    hass.bus.async_fire(EVENT_UPDATED)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Tell open Studios about option changes."""
    # Renamed in 1.0.0-beta.2: an entry added under the old name shows the new
    # one (a title the user set themselves is left alone).
    if entry.title == OLD_TITLE:
        hass.config_entries.async_update_entry(entry, title=TITLE)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    hass.bus.async_fire(EVENT_UPDATED)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Open Studios fall back to their own defaults; the Repairs issue goes."""
    ir.async_delete_issue(hass, DOMAIN, ISSUE_NO_ENGINE)
    hass.data.pop(ENGINE_SEEN, None)
    hass.bus.async_fire(EVENT_UPDATED)
    return True
