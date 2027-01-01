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

## 1. Create a PRTG API key

1. In PRTG go to *Setup > API Keys* (in some versions under *Account Settings*) and add a key.
2. Enter a name, for example `Home Assistant`, and set the access level to **Read access**.
3. Copy the key shown at the bottom of the form and save it before you close the window.

No username or password is needed in Home Assistant. Use a separate key for this integration, and delete it if it is ever exposed.

**Optional: limit what Home Assistant can see.** The key can see what its user account can see. To show only some probes or groups, create a separate read-only user with read access to just those, and add the key on that account.

## 2. Install the integration

Choose one of the two options. The Marketplace is recommended, because it tells you when an update is available.

### Option A: Marketplace (recommended)

For Home Assistant 2026.11 or newer.

1. In Home Assistant go to *Settings > Marketplace* and accept the warning if asked. If asked, connect your GitHub account.
2. Search for **PRTG Monitor** and open it.
3. Select **Install**.
4. Restart Home Assistant.

On Home Assistant versions before 2026.11, search for **PRTG Monitor** in HACS instead.

### Option B: Manual

1. Download the source code (zip) of the [latest release](https://github.com/Brutuss/ha-prtg/releases/latest) and unpack it.
2. Copy the folder `custom_components/prtg` to `config/custom_components/prtg`. Create `custom_components` if it does not exist.
3. Restart Home Assistant.

To update, replace the folder with the one from the new release and restart.

## 3. Connect to PRTG

Go to *Settings > Devices & services > Add integration* and choose **PRTG Monitor**.

| Field | Value |
|---|---|
| PRTG URL | The address of your PRTG web interface, `http://` or `https://` |
| API key | The key with read access from step 1 |
| Verify SSL certificate | Turn off only for a self-signed certificate |
| Create entities per sensor | Optional. Leave off for large installations |
| Only sensors with this tag | Optional filter for the entities per sensor |
| A customer is a | `probe` or `group`, depending on how your PRTG tree is organised |

Over `http` the API key is sent unencrypted. Prefer `https`.

## 4. Add a card
Add the card **PRTG overview**, or in YAML:

```yaml
type: custom:prtg-card
max_height: 510
```

Full dashboard (best in a panel view):

```yaml
type: custom:prtg-dashboard
```

## Troubleshooting

- **Cannot reach PRTG:** check that Home Assistant can reach the URL and port.
- **API key rejected:** check that the key was copied completely and still exists in PRTG.
- **No or too few sensors:** check what the user account of the key is allowed to see.
- **Card not found or outdated:** reload the browser with Ctrl+F5.

## Privacy
Device names and error messages end up in Home Assistant. Do not share logs or screenshots with customer data in issues.
