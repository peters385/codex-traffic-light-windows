const test = require("node:test");
const assert = require("node:assert/strict");
const { getWindowSize } = require("../electron/window-layout.cjs");

test("uses compact vertical sizes for a single panel", () => {
  assert.deepEqual(getWindowSize("single", 1), { width: 216, height: 162 });
  assert.deepEqual(getWindowSize("triple", 1), { width: 224, height: 162 });
});

test("stacks multiple source panels vertically", () => {
  assert.deepEqual(getWindowSize("single", 2), { width: 216, height: 230 });
  assert.deepEqual(getWindowSize("single", 3), { width: 216, height: 308 });
  assert.deepEqual(getWindowSize("triple", 2), { width: 224, height: 230 });
  assert.deepEqual(getWindowSize("triple", 3), { width: 224, height: 308 });
});

test("normalizes invalid style and panel counts", () => {
  assert.deepEqual(getWindowSize("unknown", 0), { width: 224, height: 162 });
  assert.deepEqual(getWindowSize("single", 99), { width: 216, height: 308 });
});
