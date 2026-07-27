(function monitorChatGptPage() {
  const detector = globalThis.CodexTrafficLightDetector;
  if (!detector || !globalThis.chrome || !chrome.runtime) return;

  const SEND_SELECTORS = [
    '[data-testid="send-button"]',
    'button[aria-label*="Send"]',
    'button[aria-label*="send"]',
    'button[aria-label*="发送"]',
  ];
  const HEARTBEAT_MS = 5_000;
  const INSPECT_DELAY_MS = 140;
  const STOP_SUPPRESSION_MS = 1_500;

  let currentMode = detector.detectMode(document, location.href);
  let currentState = "idle";
  let currentReason = "page-ready";
  let stateChangedAt = Date.now();
  let conversationKey = makeConversationKey(currentMode);
  let latestAssistantHash = detector.hashText(detector.getLatestAssistantText(document));
  let lastAssistantChangedAt = 0;
  let sawStopForTurn = Boolean(detector.findStopButton(document));
  let stoppedAt = 0;
  let inspectTimer = null;
  let lastUrl = location.href;

  function makeConversationKey(mode) {
    return detector.hashText(`${mode}:${location.origin}${location.pathname}${location.search}`);
  }

  function sendState(state, reason, options = {}) {
    const heartbeat = reason === "heartbeat";
    const changed =
      state !== currentState || (!heartbeat && reason !== currentReason) || options.forceChangedAt;
    currentState = state;
    if (!heartbeat) currentReason = reason;
    if (changed && !heartbeat) stateChangedAt = Date.now();

    chrome.runtime.sendMessage({
      type: "page-state",
      payload: {
        protocolVersion: 1,
        mode: currentMode,
        state,
        tabId: 0,
        conversationKey,
        observedAt: stateChangedAt,
        reason,
      },
    }).catch(() => {});
  }

  function scheduleInspect() {
    clearTimeout(inspectTimer);
    inspectTimer = setTimeout(inspectPage, INSPECT_DELAY_MS);
  }

  function inspectPage() {
    const nextMode = detector.detectMode(document, location.href);
    const nextConversationKey = makeConversationKey(nextMode);
    if (nextMode !== currentMode || nextConversationKey !== conversationKey) {
      sendState("idle", "navigation");
      currentMode = nextMode;
      conversationKey = nextConversationKey;
      currentState = "idle";
      currentReason = "page-ready";
      stateChangedAt = Date.now();
      latestAssistantHash = detector.hashText(detector.getLatestAssistantText(document));
      lastAssistantChangedAt = 0;
      sawStopForTurn = false;
    }

    const confirmationControl = detector.findConfirmationControl(document);
    if (confirmationControl) {
      sendState("waiting", "confirmation");
      return;
    }

    const stopButton = detector.findStopButton(document);
    if (stopButton) {
      sawStopForTurn = true;
      if (Date.now() - stoppedAt > STOP_SUPPRESSION_MS) sendState("working", "streaming");
      return;
    }

    if (Date.now() - stoppedAt <= STOP_SUPPRESSION_MS) {
      sendState("idle", "stopped");
      return;
    }

    const assistantText = detector.getLatestAssistantText(document);
    const assistantHash = detector.hashText(assistantText);
    const assistantChanged = assistantHash !== latestAssistantHash;
    if (assistantChanged) {
      latestAssistantHash = assistantHash;
      lastAssistantChangedAt = Date.now();
    }

    const assistantSettled =
      lastAssistantChangedAt > 0 && Date.now() - lastAssistantChangedAt >= 700;
    if (currentState === "working" && (sawStopForTurn || assistantSettled)) {
      sendState(
        detector.isWaitingText(assistantText) ? "waiting" : "done",
        detector.isWaitingText(assistantText) ? "question" : "complete",
      );
      sawStopForTurn = false;
      return;
    }

    if (currentState === "working" && lastAssistantChangedAt > 0) {
      setTimeout(scheduleInspect, 720);
    }
  }

  function matchesAny(element, selectors) {
    return Boolean(element && element.closest && selectors.some((selector) => element.closest(selector)));
  }

  document.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      const stopControl = detector.findStopButton(document);
      if (stopControl && stopControl.contains(target)) {
        stoppedAt = Date.now();
        sawStopForTurn = false;
        sendState("idle", "stopped", { forceChangedAt: true });
        return;
      }

      if (matchesAny(target, SEND_SELECTORS)) {
        stoppedAt = 0;
        sawStopForTurn = false;
        lastAssistantChangedAt = 0;
        latestAssistantHash = detector.hashText(detector.getLatestAssistantText(document));
        sendState("working", "submitted", { forceChangedAt: true });
        return;
      }

      const confirmation = detector.findConfirmationControl(document);
      if (confirmation && confirmation.contains(target)) {
        stoppedAt = 0;
        sawStopForTurn = false;
        sendState("working", "confirmation-submitted", { forceChangedAt: true });
      }
    },
    true,
  );

  document.addEventListener(
    "submit",
    () => {
      stoppedAt = 0;
      sawStopForTurn = false;
      lastAssistantChangedAt = 0;
      latestAssistantHash = detector.hashText(detector.getLatestAssistantText(document));
      sendState("working", "submitted", { forceChangedAt: true });
    },
    true,
  );

  const observer = new MutationObserver(scheduleInspect);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "aria-selected", "aria-pressed", "data-state", "disabled"],
  });

  setInterval(() => {
    if (lastUrl !== location.href) {
      lastUrl = location.href;
      scheduleInspect();
    }
    sendState(currentState, "heartbeat");
  }, HEARTBEAT_MS);

  addEventListener("pagehide", () => sendState("idle", "page-hidden", { forceChangedAt: true }));

  if (detector.findConfirmationControl(document)) {
    sendState("waiting", "confirmation", { forceChangedAt: true });
  } else if (detector.findStopButton(document)) {
    sendState("working", "streaming", { forceChangedAt: true });
  } else {
    sendState("idle", "page-ready", { forceChangedAt: true });
  }
})();
