import logging
from datetime import timedelta

from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed

from .api import PrtgAuthError, PrtgError, fetch_sensors
from .const import SCAN_SECONDS

_LOGGER = logging.getLogger(__name__)


class PrtgCoordinator(DataUpdateCoordinator):
    def __init__(self, hass, entry):
        super().__init__(hass, _LOGGER, config_entry=entry, name="PRTG",
                         update_interval=timedelta(seconds=SCAN_SECONDS))
        self.session = async_get_clientsession(hass, entry.data["verify_ssl"])

    async def _async_update_data(self):
        try:
            rows = await fetch_sensors(
                self.session, self.config_entry.data["url"], self.config_entry.data["api_key"])
        except PrtgAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from None
        except PrtgError as err:
            raise UpdateFailed(str(err)) from None
        conf = {**self.config_entry.data, **self.config_entry.options}
        if conf.get("group_by") == "group":
            # everything else uses "probe" as the customer name
            for row in rows:
                row["probe"] = row["group"]
        return {row["objid"]: row for row in rows}
