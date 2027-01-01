import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import (
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .api import PrtgAuthError, PrtgError, fetch_sensors
from .const import DOMAIN

API_KEY_SELECTOR = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))

SCHEMA = vol.Schema({
    vol.Required("url"): str,
    vol.Required("api_key"): API_KEY_SELECTOR,
    vol.Required("verify_ssl", default=True): bool,
    vol.Required("individual", default=False): bool,
    vol.Optional("tag", default=""): str,
    vol.Required("group_by", default="probe"): vol.In(["probe", "group"]),
})


class PrtgConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return PrtgOptionsFlow()

    async def async_step_user(self, user_input=None):
        errors = {}
        if user_input is not None:
            user_input["url"] = user_input["url"].strip().rstrip("/")
            await self.async_set_unique_id(user_input["url"].lower())
            self._abort_if_unique_id_configured()
            try:
                await self._test(user_input)
            except PrtgAuthError:
                errors["base"] = "invalid_auth"
            except PrtgError:
                errors["base"] = "cannot_connect"
            else:
                return self.async_create_entry(title="PRTG", data=user_input)
        return self.async_show_form(step_id="user", data_schema=SCHEMA, errors=errors)

    async def async_step_reauth(self, entry_data):
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, user_input=None):
        errors = {}
        entry = self._get_reauth_entry()
        if user_input is not None:
            data = {**entry.data, **user_input}
            try:
                await self._test(data)
            except PrtgAuthError:
                errors["base"] = "invalid_auth"
            except PrtgError:
                errors["base"] = "cannot_connect"
            else:
                return self.async_update_reload_and_abort(entry, data=data)
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=vol.Schema({vol.Required("api_key"): API_KEY_SELECTOR}), errors=errors)

    async def _test(self, data):
        session = async_get_clientsession(self.hass, data["verify_ssl"])
        await fetch_sensors(session, data["url"], data["api_key"])


class PrtgOptionsFlow(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(data={"tag": "", **user_input})
        conf = {**self.config_entry.data, **self.config_entry.options}
        return self.async_show_form(step_id="init", data_schema=vol.Schema({
            vol.Required("individual", default=conf.get("individual", False)): bool,
            vol.Optional("tag", description={"suggested_value": conf.get("tag", "")}): str,
            vol.Required("group_by", default=conf.get("group_by", "probe")): vol.In(["probe", "group"]),
        }))
