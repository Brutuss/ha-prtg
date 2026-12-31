from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import Platform
from homeassistant.helpers import config_validation as cv

from .const import DOMAIN
from .coordinator import PrtgCoordinator

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.SENSOR]
CARD = "/prtg_static/prtg-card.js"


async def async_setup(hass, config):
    path = Path(__file__).parent / "frontend" / "prtg-card.js"
    await hass.http.async_register_static_paths([StaticPathConfig(CARD, str(path), False)])
    add_extra_js_url(hass, f"{CARD}?v=1.0.0")
    return True


async def async_setup_entry(hass, entry):
    coordinator = PrtgCoordinator(hass, entry)
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_reload))
    return True


async def _reload(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
