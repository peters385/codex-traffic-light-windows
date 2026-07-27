const test = require("node:test");
const assert = require("node:assert/strict");
const { getWindowSize } = require("../electron/window-layout.cjs");

test("uses compact vertical sizes for a single panel", () => {
  assert.deepEqual(getWindowSize("single", 1), { width: 216, height: 200 });
  assert.deepEqual(getWindowSize("triple", 1), { width: 224, height: 306 });
});

test("uses low horizontal sizes for multiple panels", () => {
  assert.deepEqual(getWindowSize("single", 2), { width: 376, height: 142 });
  assert.deepEqual(getWindowSize("single", 3), { width: 542, height: 142 });
  assert.deepEqual(getWindowSize("triple", 2), { width: 500, height: 142 });
  assert.deepEqual(getWindowSize("triple", 3), { width: 728, height: 142 });
});

test("normalizes invalid style and panel counts", () => {
  assert.deepEqual(getWindowSize("unknown", 0), { width: 224, height: 306 });
  assert.deepEqual(getWindowSize("single", 99), { width: 542, height: 142 });
});
