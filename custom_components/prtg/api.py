from aiohttp import ClientError, ClientTimeout

from .const import COLUMNS


class PrtgError(Exception):
    """PRTG is unreachable or returned an invalid response."""


class PrtgAuthError(PrtgError):
    """The API key was rejected."""


async def fetch_sensors(session, url: str, api_key: str) -> list[dict]:
    """Fetch all sensors. Error messages never contain the URL, because it holds the key."""
    params = {"content": "sensors", "columns": COLUMNS, "count": "5000", "apitoken": api_key}
    try:
        async with session.get(
            f"{url}/api/table.json", params=params, timeout=ClientTimeout(total=45)
        ) as resp:
            if resp.status in (401, 403):
                raise PrtgAuthError("API key rejected")
            if resp.status != 200:
                raise PrtgError(f"PRTG returned HTTP {resp.status}")
            data = await resp.json(content_type=None)
        return data["sensors"]
    except PrtgError:
        raise
    except (ClientError, TimeoutError, ValueError, KeyError, TypeError) as err:
        raise PrtgError(f"Request failed ({type(err).__name__})") from None
