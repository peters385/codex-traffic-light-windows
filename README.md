# Codex Traffic Light for Windows

<img src="docs/images/hero.png" alt="Codex Traffic Light hero image" width="720">

A small Windows floating status light for local Codex and ChatGPT Web. It connects to Codex through local hooks and session events, and to `chatgpt.com` through the included Chrome/Edge extension, so you can leave tasks running in the background and still know whether each one is working, waiting for you, ready for review, or idle.

> **ChatGPT Web connection:** Install the included browser extension to monitor Chat and Work on `chatgpt.com`. The extension connects to the desktop app only through `127.0.0.1` and does not send chat text to the app or any remote service.

<img src="docs/images/floating-window.png" alt="Codex Traffic Light floating widget" width="280">

## Highlights

- Yellow: ChatGPT or Codex is working.
- Red: a task is waiting for confirmation, permission, or an answer.
- Green: the task is complete and ready for review; it automatically returns to idle after 10 minutes.
- Off: idle, initial startup state, or a task was stopped.
- Dynamically shows separate Chat, Work, and Codex panels only when they are active.
- Connects to ChatGPT Web through the included Chrome/Edge extension and automatically detects Chat and Work status on `chatgpt.com`.
- Supports single-light and three-light layouts, light/dark themes, sound toggle, tray menu, and optional launch at startup.
- The widget is display-only during normal use. Status is driven automatically by Codex hooks, local Codex session events, and the optional browser extension.

<img src="docs/images/multi-panel.png" alt="ChatGPT Web and Codex status panels" width="320">

## Download and Install

1. Open **Releases** on this repository.
2. Download `Codex.Setup.0.2.0.exe`.
3. Run the installer and start the app.
4. In Codex, run `/hooks`.
5. Trust the Codex Traffic Light hooks when Codex asks.

Codex monitoring is now ready. To add ChatGPT web monitoring, install the browser extension as described below.

> The current installer is not code-signed. Windows may show a SmartScreen or "Unknown publisher" warning. This is expected for an unsigned open-source installer.

## Usage

After launch, the app stays in the Windows tray and shows a transparent floating status card. In normal use, you do not need to click the lights. They update automatically as ChatGPT or Codex state changes.

Only active channels are shown. Active panels are stacked from top to bottom in `Chat → Work → Codex` order. When everything is idle, the window returns to one compact **All status: Idle** panel.

<img src="docs/images/single-mode.png" alt="Single-light mode" width="320">

Dark mode keeps the same status hierarchy and light meanings.

<img src="docs/images/dark-mode.png" alt="Dark three-light mode" width="320">

The tray menu lets you show or hide the floating widget, install or inspect the ChatGPT web extension, rewrite Codex hooks, inspect configuration paths, toggle launch at startup, and test the lights for troubleshooting.

![Tray icon](docs/images/tray-icon.png)

## Status Mapping

| Activity | State | Light |
| --- | --- | --- |
| Sending a prompt, generating a reply, or normal Codex activity | `working` | Yellow |
| Permission request, confirmation control, plan approval, or a direct question | `waiting` | Red |
| Normal ChatGPT reply or Codex task completion | `done` | Green |
| Stop, closed/stale browser tab, app startup, or 10 minutes after green | `idle` | Off |

## ChatGPT Web Extension

The included Manifest V3 extension supports Google Chrome and Microsoft Edge. The app cannot install a browser extension silently, so this one-time step is required.

### Chrome

1. Right-click the traffic-light tray icon.
2. Open the browser extension install folder from the **ChatGPT Web Extension** submenu.
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode**.
5. Select **Load unpacked** and choose the opened `browser-extension` folder.
6. Open or reload `https://chatgpt.com`.

### Microsoft Edge

Follow the same steps using `edge://extensions` and **Load unpacked**.

The extension icon displays **`ON`** when ChatGPT Web is connected to the desktop app through the local bridge. A red **`!`** means the app is closed or the local bridge is unavailable.

The first release monitors open ChatGPT tabs only. If a tab is closed, discarded by the browser, or the computer sleeps, a cloud Work task can no longer be observed and its panel is removed after the heartbeat timeout.

## Local Files

The app writes these files on your machine:

```text
%USERPROFILE%\.codex\bin\codex-light.cmd
%USERPROFILE%\.codex\bin\codex-light.ps1
%USERPROFILE%\.codex\bin\codex-light-hook.ps1
%USERPROFILE%\.codex\hooks.json
%APPDATA%\CodexTrafficLight\state.json
%APPDATA%\CodexTrafficLight\preferences.json
```

State file format:

```json
{
  "state": "working",
  "event": "desktop-task-started",
  "updated_at": 1784280000
}
```

## Command Line Testing

If `%USERPROFILE%\.codex\bin` is in `PATH`, you can run:

```powershell
codex-light working
codex-light done
codex-light waiting
codex-light idle
codex-light status
```

You can also use the full path:

```powershell
& "$env:USERPROFILE\.codex\bin\codex-light.ps1" working
```

## Development

Requires Node.js and npm.

```powershell
npm install
npm run dev
```

Run the automated status and bridge tests:

```powershell
npm test
```

Build the renderer:

```powershell
npm run build
```

Build the Windows installer:

```powershell
npm run dist:win
```

The packaged output is written to `release/`.

## Privacy

This tool works locally:

- It does not upload Codex conversation content.
- It does not connect to a third-party status service.
- It reads local Codex hooks and session events only to infer light state.
- The browser extension analyzes ChatGPT page state locally and never sends chat text to the desktop app.
- Browser messages contain only the Chat/Work mode, traffic-light state, local tab ID, local conversation hash, timestamp, and detection reason.
- The browser bridge listens only on `127.0.0.1` and accepts requests from the bundled extension ID.
- State and preferences are stored under `%APPDATA%\CodexTrafficLight`.

## FAQ

**Why does Windows show an unknown publisher warning?**  
The current installer is not code-signed, so Windows may mark it as coming from an unknown publisher. If you downloaded it from this repository's Release page, you can choose to continue.

**Why do the lights not update automatically?**  
Run `/hooks` in Codex and make sure the Codex Traffic Light hooks are trusted. You can also right-click the tray icon and choose the menu item that rewrites Codex hooks.

For ChatGPT web, make sure the browser extension is loaded and its badge says `ON`. The desktop app must be running before the extension can connect.

**Why is an old ChatGPT conversation not shown as complete when I open it?**
The extension begins from the current page state and does not replay old conversations. It lights up when a new prompt starts, a confirmation is requested, or a new answer finishes.

**Why is there a light testing menu?**  
It is only for troubleshooting the UI and state file. During normal use, Codex drives the light state automatically.

**Why does the light turn off when I stop a task?**  
Clicking Stop in a Codex conversation produces a `turn_aborted` event. That means the current turn is no longer running, so the widget returns to `idle`.

**Why does the green light turn off after a while?**  
Green means the current turn is complete and ready for review. To avoid leaving a stale completion signal on the desktop, it automatically returns to idle after 10 minutes.

## License

MIT
