# PRTG Monitor for Home Assistant

Shows PRTG Network Monitor status in Home Assistant: totals, status per customer (probe or group) and a card listing every sensor that is down.

*Not affiliated with or endorsed by Paessler. PRTG is a trademark of its owner.*

## Screenshots (fictional data)
![Dashboard](docs/dashboard.png)

![Overview card](docs/card.png)

## Languages
English, Nederlands, Deutsch, Français and Español. Other languages fall back to English. Translations and corrections are welcome.

## Requirements
Home Assistant 2026.3 or newer, PRTG with API keys (uses the v1 HTTP API).

## Install
Marketplace → add custom repository `https://github.com/Brutuss/ha-prtg` (type: integration), download, then add **PRTG Monitor** under Devices & services.

Use a PRTG user with **read-only** rights and prefer https: over http the API key is sent unencrypted.

## Card
Add the card **PRTG overview**, or in YAML:

```yaml
type: custom:prtg-card
max_height: 510
```

Full dashboard (best in a panel view):

```yaml
type: custom:prtg-dashboard
```

## Privacy
Device names and error messages end up in Home Assistant. Do not share logs or screenshots with customer data in issues.
