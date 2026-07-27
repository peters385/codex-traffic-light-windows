const CHANNELS = ["chat", "work", "codex"];
const WEB_CHANNELS = new Set(["chat", "work"]);
const VALID_STATES = new Set(["working", "waiting", "done", "idle"]);
const STATE_PRIORITY = { idle: 0, done: 1, working: 2, waiting: 3 };

class WebChannelRegistry {
  constructor(options = {}) {
    this.heartbeatTimeoutMs = options.heartbeatTimeoutMs || 20_000;
    this.doneTimeoutMs = options.doneTimeoutMs || 10 * 60 * 1000;
    this.sources = new Map();
  }

  update(payload, receivedAtMs = Date.now()) {
    if (!payload || !WEB_CHANNELS.has(payload.mode) || !VALID_STATES.has(payload.state)) {
      return false;
    }

    const tabId = Number(payload.tabId);
    if (!Number.isInteger(tabId) || tabId < 0) return false;

    const conversationKey = sanitizeText(payload.conversationKey, 160) || "unknown";
    const key = `${payload.mode}:${tabId}:${conversationKey}`;
    const previous = this.sources.get(key);
    const observedAt = normalizeObservedAt(payload.observedAt, receivedAtMs);
    const stateChangedAt =
      previous && previous.state === payload.state
        ? previous.stateChangedAt
        : observedAt;

    this.sources.set(key, {
      key,
      mode: payload.mode,
      state: payload.state,
      tabId,
      conversationKey,
      reason:
        payload.reason === "heartbeat" && previous
          ? previous.reason
          : sanitizeText(payload.reason, 80) || "unknown",
      observedAt,
      stateChangedAt,
      seenAt: receivedAtMs,
    });
    return true;
  }

  removeTab(tabId) {
    let changed = false;
    for (const [key, source] of this.sources) {
      if (source.tabId === tabId) {
        this.sources.delete(key);
        changed = true;
      }
    }
    return changed;
  }

  prune(nowMs = Date.now()) {
    let changed = false;
    for (const [key, source] of this.sources) {
      const heartbeatExpired = nowMs - source.seenAt > this.heartbeatTimeoutMs;
      const doneExpired =
        source.state === "done" && nowMs - source.stateChangedAt >= this.doneTimeoutMs;
      if (heartbeatExpired || doneExpired || source.state === "idle") {
        this.sources.delete(key);
        changed = true;
      }
    }
    return changed;
  }

  aggregate(mode, nowMs = Date.now()) {
    this.prune(nowMs);
    let selected = null;
    for (const source of this.sources.values()) {
      if (source.mode !== mode) continue;
      if (
        !selected ||
        STATE_PRIORITY[source.state] > STATE_PRIORITY[selected.state] ||
        (STATE_PRIORITY[source.state] === STATE_PRIORITY[selected.state] &&
          source.stateChangedAt > selected.stateChangedAt)
      ) {
        selected = source;
      }
    }

    if (!selected) return null;
    return {
      channel: mode,
      state: selected.state,
      updatedAt: Math.floor(selected.stateChangedAt / 1000),
      reason: selected.reason,
    };
  }

  snapshot(codexPayload, nowMs = Date.now()) {
    const channels = [];
    for (const mode of ["chat", "work"]) {
      const aggregate = this.aggregate(mode, nowMs);
      if (aggregate) channels.push(aggregate);
    }

    if (codexPayload && ["working", "waiting", "done"].includes(codexPayload.state)) {
      channels.push({
        channel: "codex",
        state: codexPayload.state,
        updatedAt: Number(codexPayload.updated_at) || 0,
        reason: sanitizeText(codexPayload.event, 80) || "codex",
      });
    }

    return CHANNELS.map((channel) => channels.find((entry) => entry.channel === channel)).filter(Boolean);
  }

  connectionSnapshot(nowMs = Date.now()) {
    this.prune(nowMs);
    const sources = [...this.sources.values()];
    return {
      connected: sources.length > 0,
      tabs: new Set(sources.map((source) => source.tabId)).size,
      lastSeenAt: sources.reduce((latest, source) => Math.max(latest, source.seenAt), 0),
    };
  }
}

function sanitizeText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, maxLength);
}

function normalizeObservedAt(value, fallbackMs) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return fallbackMs;
  const milliseconds = numeric < 10_000_000_000 ? numeric * 1000 : numeric;
  const maximumFuture = fallbackMs + 60_000;
  return Math.min(milliseconds, maximumFuture);
}

module.exports = {
  CHANNELS,
  VALID_STATES,
  WebChannelRegistry,
  normalizeObservedAt,
};
