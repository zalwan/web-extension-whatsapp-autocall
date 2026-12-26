# WhatsApp Web Auto-Redial (Brave Extension)

Brave extension (Chromium, Manifest V3) for web.whatsapp.com that automatically redials (voice/video) calls when they are not answered.

## Popup UI
![Popup UI](docs/popup.png)

## Features
- Auto-redial 5 seconds after an unanswered call (default).
- Unlimited retries (configurable max retry via popup).
- Supports voice and video calls.
- Toggle on/off, delay and max retry settings.
- Stop and reset counter buttons.

## Structure
```
.
├── src/              # Svelte (popup UI)
├── content/          # content script
├── background/       # service worker
├── icons/
├── manifest.json
└── popup/            # build output (npm run build)
```

## Build
```bash
npm install
npm run build
```
Popup output is in the `popup/` folder.

## Download (Release)
- **Stable versions**: tagged releases (e.g. `v1.0.0`) on the [Releases](https://github.com/zalwan/web-extension-whatsapp-autocall/releases) page.
- **Latest build**: every push to `main` automatically updates a rolling release named `latest` with the newest zip.

Download the latest `whatsapp-autocall-extension.zip` from the [Releases](https://github.com/zalwan/web-extension-whatsapp-autocall/releases) page, then extract it.

## Installation (Brave)
1. Open `brave://extensions`
2. Enable "Developer mode".
3. Click "Load unpacked" -> select the extracted `whatsapp-autocall-extension` folder.
4. Open https://web.whatsapp.com and log in.

## User Guide

### 1. Download
1. Go to the [Releases](https://github.com/zalwan/web-extension-whatsapp-autocall/releases) page.
2. Download the latest `whatsapp-autocall-extension.zip`.
3. Extract the zip file to a folder (e.g. `whatsapp-autocall-extension`).

### 2. Install in Brave
1. Open `brave://extensions`.
2. Enable "Developer mode" (top right).
3. Click "Load unpacked".
4. Select the extracted `whatsapp-autocall-extension` folder.
5. The extension icon appears in the toolbar.

### 3. Use
1. Open https://web.whatsapp.com and log in.
2. Open any chat and start a voice or video call.
3. If the call is not answered, the extension automatically redials after the configured delay.
4. When the call is answered, redial stops.

### 4. Settings (Popup)
Click the extension icon to open the popup:
- **Toggle**: enable/disable auto-redial.
- **Redial delay (seconds)**: wait time before redial (default 5).
- **Max retry (0 = unlimited)**: limit redials (0 = no limit).
- **Redial now**: manually trigger a redial.
- **Stop**: stop auto-redial immediately.
- **Reset counter**: reset the retry counter.

### 5. Troubleshooting
- **UI not showing**: reload the extension in `brave://extensions`.
- **Redial not working**: ensure you are on web.whatsapp.com and logged in; check the browser console (F12) for `[WA-AutoRedial]` logs.
- **After browser restart**: extension stays installed; just reopen WhatsApp Web.

## Usage (Quick)
1. Open a chat, click the voice/video call button.
2. If not answered, the extension redials automatically.
3. If answered, redial stops.
4. Use the extension popup for on/off, delay, max retry, stop, reset.

## Notes
- WhatsApp Web selectors may change over time; if redial does not work, check the content script console.
- Manual verification required (needs a WhatsApp account).
- Extension does not send data externally; uses local storage only.
