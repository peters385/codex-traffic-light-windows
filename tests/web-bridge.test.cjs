const test = require("node:test");
const assert = require("node:assert/strict");
const { startWebBridge, validatePayload } = require("../electron/web-bridge.cjs");

const validPayload = {
  protocolVersion: 1,
  mode: "chat",
  state: "working",
  tabId: 12,
  conversationKey: "abc123",
  observedAt: Date.now(),
  reason: "streaming",
};

test("accepts the versioned minimal web state payload", () => {
  assert.equal(validatePayload(validPayload), "");
});

test("rejects unsupported modes, states, and oversized metadata", () => {
  assert.equal(validatePayload({ ...validPayload, mode: "codex" }), "invalid-mode");
  assert.equal(validatePayload({ ...validPayload, state: "quit" }), "invalid-state");
  assert.equal(
    validatePayload({ ...validPayload, conversationKey: "x".repeat(161) }),
    "invalid-conversation",
  );
});

test("accepts only the configured extension origin and protocol header", async (context) => {
  const accepted = [];
  const bridge = await startWebBridge({
    ports: [0],
    extensionId: "abcdefghijklmnopabcdefghijklmnop",
    appVersion: "test",
    onState: (payload) => {
      accepted.push(payload);
      return true;
    },
  });
  context.after(() => bridge.server.close());
  const port = bridge.server.address().port;

  const response = await fetch(`http://127.0.0.1:${port}/v1/web-state`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "chrome-extension://abcdefghijklmnopabcdefghijklmnop",
      "X-Codex-Traffic-Light": "web-extension-v1",
    },
    body: JSON.stringify(validPayload),
  });
  assert.equal(response.status, 200);
  assert.equal(accepted.length, 1);

  const rejected = await fetch(`http://127.0.0.1:${port}/v1/web-state`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://example.com",
      "X-Codex-Traffic-Light": "web-extension-v1",
    },
    body: JSON.stringify(validPayload),
  });
  assert.equal(rejected.status, 403);
});
