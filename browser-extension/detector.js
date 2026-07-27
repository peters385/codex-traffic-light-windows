(function installDetector(global) {
  const STOP_SELECTORS = [
    '[data-testid="stop-button"]',
    'button[aria-label*="Stop"]',
    'button[aria-label*="stop"]',
    'button[aria-label*="停止"]',
  ];
  const ASSISTANT_SELECTORS = [
    '[data-message-author-role="assistant"]',
    '[data-testid^="conversation-turn-"] [data-message-author-role="assistant"]',
  ];
  const WAITING_PHRASES = [
    "please confirm",
    "please choose",
    "choose an option",
    "reply with",
    "do you want",
    "would you like",
    "need your confirmation",
    "waiting for your",
    "请确认",
    "需要你确认",
    "请选择",
    "请回复",
    "是否继续",
    "要不要",
    "等你确认",
    "实施此计划",
  ];
  const CONFIRM_CONTROL_PATTERNS = [
    /^(confirm|approve|allow|continue|choose|reply)(\b|$)/,
    /^(yes,?\s*)?(implement|run|proceed)/,
    /^(确认|批准|允许|继续|选择|回答)$/,
    /^(是[，, ]*)?实施此计划/,
    /^请(确认|选择|回答|回复)/,
  ];

  function normalizeText(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function elementText(element) {
    if (!element) return "";
    return normalizeText(
      element.getAttribute("aria-label") ||
        element.getAttribute("title") ||
        element.textContent ||
        "",
    );
  }

  function isVisible(element) {
    if (!element || element.hidden || element.getAttribute("aria-hidden") === "true") return false;
    const style = global.getComputedStyle ? global.getComputedStyle(element) : null;
    if (style && (style.display === "none" || style.visibility === "hidden")) return false;
    return true;
  }

  function detectMode(document, url) {
    let parsedUrl = null;
    try {
      parsedUrl = new URL(url);
    } catch {
      parsedUrl = null;
    }
    if (parsedUrl && (/\/(work)(\/|$)/i.test(parsedUrl.pathname) || parsedUrl.searchParams.get("mode") === "work")) {
      return "work";
    }

    const activeSelectors = [
      '[role="tab"][aria-selected="true"]',
      'button[aria-pressed="true"]',
      '[data-state="active"]',
      '[data-selected="true"]',
    ];
    for (const element of document.querySelectorAll(activeSelectors.join(","))) {
      if (!isVisible(element)) continue;
      const text = elementText(element);
      if (/^(work|工作)$/.test(text) || text.includes("work mode")) return "work";
      if (/^(chat|聊天|对话)$/.test(text)) return "chat";
    }
    return "chat";
  }

  function findStopButton(document) {
    for (const selector of STOP_SELECTORS) {
      const element = document.querySelector(selector);
      if (isVisible(element)) return element;
    }
    for (const button of document.querySelectorAll("button")) {
      const text = elementText(button);
      if (isVisible(button) && /^(stop|stop generating|停止|停止生成)$/.test(text)) return button;
    }
    return null;
  }

  function findConfirmationControl(document) {
    const candidates = document.querySelectorAll(
      'button, [role="button"], [role="option"], input[type="submit"]',
    );
    for (const element of candidates) {
      if (!isVisible(element)) continue;
      const text = elementText(element);
      if (!text || text.length > 80) continue;
      if (/continue with (google|microsoft|apple)|sign in|log in|登录|注册/.test(text)) continue;
      if (CONFIRM_CONTROL_PATTERNS.some((pattern) => pattern.test(text))) return element;
    }
    return null;
  }

  function getLatestAssistantText(document) {
    for (const selector of ASSISTANT_SELECTORS) {
      const messages = [...document.querySelectorAll(selector)].filter(isVisible);
      if (messages.length) return normalizeText(messages[messages.length - 1].textContent);
    }
    return "";
  }

  function isWaitingText(text) {
    const normalized = normalizeText(text);
    if (!normalized) return false;
    if (WAITING_PHRASES.some((phrase) => normalized.includes(phrase))) return true;
    const tail = normalized.slice(-240);
    return /[?？]\s*$/.test(tail);
  }

  function hashText(value) {
    let hash = 2166136261;
    const text = String(value || "");
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  global.CodexTrafficLightDetector = {
    detectMode,
    elementText,
    findConfirmationControl,
    findStopButton,
    getLatestAssistantText,
    hashText,
    isWaitingText,
    normalizeText,
  };
})(globalThis);
