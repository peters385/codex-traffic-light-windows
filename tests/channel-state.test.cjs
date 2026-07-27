const test = require("node:test");
const assert = require("node:assert/strict");
const { WebChannelRegistry } = require("../electron/channel-state.cjs");
const BASE = 1_800_000_000_000;

function payload(overrides = {}) {
  return {
    protocolVersion: 1,
    mode: "chat",
    state: "working",
    tabId: 1,
    conversationKey: "conversation-a",
    observedAt: BASE,
    reason: "streaming",
    ...overrides,
  };
}

test("aggregates tabs by waiting, working, done priority", () => {
  const registry = new WebChannelRegistry({ heartbeatTimeoutMs: 20_000 });
  registry.update(payload({ state: "done", tabId: 1 }), BASE);
  registry.update(payload({ state: "working", tabId: 2 }), BASE + 100);
  registry.update(payload({ state: "waiting", tabId: 3 }), BASE + 200);

  assert.equal(registry.aggregate("chat", BASE + 300).state, "waiting");
});

test("keeps Chat, Work, and Codex as independent ordered channels", () => {
  const registry = new WebChannelRegistry();
  registry.update(payload({ mode: "work", tabId: 4 }), BASE);
  registry.update(payload({ mode: "chat", state: "waiting", tabId: 2 }), BASE);

  const snapshot = registry.snapshot(
    { state: "done", event: "desktop-task-complete", updated_at: 1 },
    BASE + 100,
  );
  assert.deepEqual(
    snapshot.map((entry) => [entry.channel, entry.state]),
    [
      ["chat", "waiting"],
      ["work", "working"],
      ["codex", "done"],
    ],
  );
});

test("removes stale heartbeats and expired done states", () => {
  const registry = new WebChannelRegistry({ heartbeatTimeoutMs: 20_000, doneTimeoutMs: 600_000 });
  registry.update(payload({ state: "working", observedAt: BASE }), BASE);
  assert.equal(registry.aggregate("chat", BASE + 20_001), null);

  registry.update(payload({ state: "done", observedAt: BASE + 30_000 }), BASE + 30_000);
  registry.update(
    payload({ state: "done", observedAt: BASE + 30_000, reason: "heartbeat" }),
    BASE + 629_999,
  );
  assert.equal(registry.aggregate("chat", BASE + 629_999).state, "done");
  assert.equal(registry.aggregate("chat", BASE + 630_000), null);
});

test("an idle update removes the visible web panel", () => {
  const registry = new WebChannelRegistry();
  registry.update(payload(), BASE);
  registry.update(payload({ state: "idle", reason: "stopped" }), BASE + 500);
  assert.equal(registry.aggregate("chat", BASE + 500), null);
});
