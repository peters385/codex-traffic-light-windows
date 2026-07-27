const BRIDGE_PORTS = [17368, 17369, 17370, 17371, 17372];
const PROTOCOL_HEADER = "web-extension-v1";
const tabStates = new Map();

async function postState(payload) {
  for (const port of BRIDGE_PORTS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 900);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/v1/web-state`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Codex-Traffic-Light": PROTOCOL_HEADER,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: controller.signal,
      });
      if (response.ok) {
        setConnectedBadge(true);
        return true;
      }
    } catch {
      // Try the next fixed local bridge port.
    } finally {
      clearTimeout(timeout);
    }
  }
  setConnectedBadge(false);
  return false;
}

function setConnectedBadge(connected) {
  chrome.action.setBadgeText({ text: connected ? "ON" : "!" });
  chrome.action.setBadgeBackgroundColor({ color: connected ? "#34C76F" : "#EF5B5B" });
  chrome.action.setTitle({
    title: connected
      ? "Codex Traffic Light Web Monitor: connected"
      : "Codex Traffic Light Web Monitor: desktop app not found",
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "page-state" || !sender.tab) return false;
  const tabId = sender.tab.id;
  const payload = { ...message.payload, tabId };
  tabStates.set(tabId, payload);
  postState(payload).then((ok) => sendResponse({ ok }));
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  const previous = tabStates.get(tabId);
  tabStates.delete(tabId);
  if (!previous) return;
  postState({
    ...previous,
    state: "idle",
    observedAt: Date.now(),
    reason: "tab-closed",
  });
});

chrome.runtime.onInstalled.addListener(() => setConnectedBadge(false));
