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
Download the latest `whatsapp-autocall-extension.zip` from the [Releases](https://github.com/zalwan/web-extension-whatsapp-autocall/releases) page, then extract it.

## Installation (Brave)
1. Open `brave://extensions`
2. Enable "Developer mode".
3. Click "Load unpacked" -> select the extracted `whatsapp-autocall-extension` folder.
4. Open https://web.whatsapp.com and log in.

## Usage
1. Open a chat, click the voice/video call button.
2. If not answered, the extension redials automatically.
3. If answered, redial stops.
4. Use the extension popup for on/off, delay, max retry, stop, reset.

## Notes
- WhatsApp Web selectors may change over time; if redial does not work, check the content script console.
- Manual verification required (needs a WhatsApp account).
- Extension does not send data externally; uses local storage only.
