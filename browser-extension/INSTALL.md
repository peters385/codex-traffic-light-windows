# Install the ChatGPT Web Monitor

The browser extension works with Chrome and Microsoft Edge. It watches only open `chatgpt.com` tabs and sends local traffic-light states to the Windows desktop app.

## Chrome

1. Start Codex Traffic Light for Windows.
2. Open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Select this `browser-extension` folder.
6. Open or reload `https://chatgpt.com`.

## Microsoft Edge

1. Start Codex Traffic Light for Windows.
2. Open `edge://extensions`.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Select this `browser-extension` folder.
6. Open or reload `https://chatgpt.com`.

The extension icon displays `ON` when it can reach the desktop app. A red `!` means the desktop app is closed or the local bridge is unavailable.

## Privacy

- Detection runs locally in the browser.
- Chat text is never sent to the desktop app.
- The extension sends only the Chat/Work mode, traffic-light state, local tab identifier, local conversation hash, timestamp, and detection reason.
- No data is uploaded by Codex Traffic Light.
