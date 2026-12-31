from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.core import callback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN, STATES, STATUS

# key: (name, counted states, icon similar to PRTG)
COUNTS = {
    "down": ("Fout", {"down", "down_partial"}, "mdi:alert-octagon"),
    "down_ack": ("Fout (bevestigd)", {"down_ack"}, "mdi:alert"),
    "warning": ("Waarschuwing", {"warning"}, "mdi:alpha-w-box"),
    "up": ("OK", {"up"}, "mdi:checkbox-marked"),
    "paused": ("Gepauzeerd", {"paused"}, "mdi:pause-box"),
    "unusual": ("Ongebruikelijk", {"unusual"}, "mdi:alpha-u-box"),
    "unknown": ("Onbekend", {"unknown"}, "mdi:help-box"),
    "total": ("Totaal", set(STATES), "mdi:counter"),
}
ICONS = {
    "down": "mdi:alert-octagon", "down_partial": "mdi:alert-octagon",
    "down_ack": "mdi:alert", "warning": "mdi:alpha-w-box", "up": "mdi:checkbox-marked",
    "paused": "mdi:pause-box", "unusual": "mdi:alpha-u-box", "unknown": "mdi:help-box",
}
# ordered by severity
PROBLEMS = ["down", "down_partial", "warning", "unusual", "down_ack"]
TOTAL_NAME = "PRTG Totaal"
SLUGS = {"down": "down", "down_ack": "down_bevestigd", "warning": "warning", "up": "up",
         "paused": "gepauzeerd", "unusual": "unusual", "unknown": "onbekend", "total": "totaal"}


def state_of(row):
    return STATUS.get(row.get("status_raw"), "unknown")


def select(coordinator, probe, states):
    """Sensors of one probe (None = all), most severe first."""
    rows = [r for r in coordinator.data.values()
            if (probe is None or r["probe"] == probe) and state_of(r) in states]
    return sorted(rows, key=lambda r: (
        PROBLEMS.index(state_of(r)) if state_of(r) in PROBLEMS else 99,
        r["probe"], r["device"]))


def describe(rows):
    return [{"status": state_of(r), "klant": r["probe"], "device": r["device"],
             "sensor": r["sensor"], "melding": r.get("message_raw", "")} for r in rows[:100]]


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    conf = {**entry.data, **entry.options}
    tag = conf.get("tag", "").strip().lower()
    probes, sensors = set(), set()

    def group(probe):
        return [PrtgStatus(coordinator, probe)] + [
            PrtgCount(coordinator, probe, key) for key in COUNTS]

    async_add_entities(group(None))

    @callback
    def remove_gone():
        """Remove probes and sensor entities that no longer exist in PRTG."""
        # Never delete anything after a failed or empty fetch
        if not coordinator.last_update_success or not coordinator.data:
            return
        current = {r["probe"] for r in coordinator.data.values()}
        keep = {f"{entry.entry_id}_{p}" for p in current} | {f"{entry.entry_id}__all"}
        devices = dr.async_get(hass)
        for device in dr.async_entries_for_config_entry(devices, entry.entry_id):
            if not any(d == DOMAIN and i in keep for d, i in device.identifiers):
                devices.async_update_device(device.id, remove_config_entry_id=entry.entry_id)
        probes.intersection_update(current)
        entities = er.async_get(hass)
        for item in er.async_entries_for_config_entry(entities, entry.entry_id):
            objid = item.unique_id.removeprefix(f"{entry.entry_id}_")
            if objid.isdigit() and int(objid) not in coordinator.data:
                entities.async_remove(item.entity_id)
        sensors.intersection_update(coordinator.data)

    @callback
    def add_new():
        """Keep probes and sensors in sync with PRTG."""
        remove_gone()
        new = []
        for objid, row in coordinator.data.items():
            probe = row["probe"]
            if probe not in probes:
                probes.add(probe)
                new += group(probe)
            if (conf["individual"] and objid not in sensors
                    and (not tag or tag in str(row.get("tags", "")).lower().split())):
                sensors.add(objid)
                new.append(PrtgSensor(coordinator, objid))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))


class PrtgBase(CoordinatorEntity, SensorEntity):
    _attr_has_entity_name = True

    def __init__(self, coordinator, probe):
        super().__init__(coordinator)
        entry_id = coordinator.config_entry.entry_id
        self._probe = probe
        self._prefix = f"{entry_id}__all" if probe is None else f"{entry_id}_{probe}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, self._prefix)},
            **({"translation_key": "overview"} if probe is None else {"name": probe}),
            manufacturer="Paessler", model="PRTG overzicht" if probe is None else "PRTG probe")


class PrtgCount(PrtgBase):
    _attr_state_class = SensorStateClass.MEASUREMENT
    _unrecorded_attributes = frozenset({"problemen"})

    def __init__(self, coordinator, probe, key):
        super().__init__(coordinator, probe)
        self._key = key
        _, self._states, self._attr_icon = COUNTS[key]
        self._attr_translation_key = f"count_{key}"
        self._attr_unique_id = f"{self._prefix}_{key}"
        if probe is None:
            slug = SLUGS[key]
            self.entity_id = f"sensor.prtg_totaal_{slug}"

    @property
    def native_value(self):
        return len(select(self.coordinator, self._probe, self._states))

    @property
    def extra_state_attributes(self):
        attrs = {"prtg_type": self._key, "probe": self._probe or TOTAL_NAME}
        if self._key in ("down", "down_ack", "warning", "unusual"):
            attrs["problemen"] = describe(select(self.coordinator, self._probe, self._states))
        return attrs


class PrtgStatus(PrtgBase):
    """Worst state of one customer (or of everything)."""
    _attr_name = "Status"
    _attr_translation_key = "prtg_status"
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = STATES
    _unrecorded_attributes = frozenset({"problemen"})

    def __init__(self, coordinator, probe):
        super().__init__(coordinator, probe)
        self._attr_unique_id = f"{self._prefix}_status"
        if probe is None:
            self.entity_id = "sensor.prtg_totaal_status"

    @property
    def native_value(self):
        rows = select(self.coordinator, self._probe, set(PROBLEMS))
        if rows:
            return state_of(rows[0])
        # E.g. disconnected probe: do not report it as OK
        lost = len(select(self.coordinator, self._probe, {"unknown"}))
        return "unknown" if lost > len(select(self.coordinator, self._probe, {"up"})) else "up"

    @property
    def icon(self):
        return ICONS[self.native_value]

    @property
    def extra_state_attributes(self):
        return {"prtg_type": "status", "probe": self._probe or TOTAL_NAME,
                "overzicht": self._probe is None,
                "problemen": describe(select(self.coordinator, self._probe, set(PROBLEMS)))}


class PrtgSensor(PrtgBase):
    _attr_translation_key = "prtg_status"
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = STATES
    _unrecorded_attributes = frozenset({"waarde", "melding"})

    def __init__(self, coordinator, objid):
        row = coordinator.data[objid]
        super().__init__(coordinator, row["probe"])
        self._objid = objid
        self._attr_name = f"{row['device']} {row['sensor']}"
        self._attr_unique_id = f"{coordinator.config_entry.entry_id}_{objid}"

    @property
    def available(self):
        return super().available and self._objid in self.coordinator.data

    @property
    def native_value(self):
        row = self.coordinator.data.get(self._objid)
        return state_of(row) if row else None

    @property
    def icon(self):
        return ICONS.get(self.native_value, "mdi:help-box")

    @property
    def extra_state_attributes(self):
        row = self.coordinator.data.get(self._objid, {})
        return {"probe": row.get("probe"), "groep": row.get("group"),
                "device": row.get("device"), "waarde": row.get("lastvalue"),
                "melding": row.get("message_raw")}
