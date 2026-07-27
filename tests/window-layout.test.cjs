const test = require("node:test");
const assert = require("node:assert/strict");
const { getWindowSize } = require("../electron/window-layout.cjs");

test("uses compact vertical sizes for a single panel", () => {
  assert.deepEqual(getWindowSize("single", 1), { width: 216, height: 200 });
  assert.deepEqual(getWindowSize("triple", 1), { width: 224, height: 306 });
});

test("uses low horizontal sizes for multiple panels", () => {
  assert.deepEqual(getWindowSize("single", 2), { width: 324, height: 178 });
  assert.deepEqual(getWindowSize("single", 3), { width: 464, height: 178 });
  assert.deepEqual(getWindowSize("triple", 2), { width: 324, height: 254 });
  assert.deepEqual(getWindowSize("triple", 3), { width: 464, height: 254 });
});

test("normalizes invalid style and panel counts", () => {
  assert.deepEqual(getWindowSize("unknown", 0), { width: 224, height: 306 });
  assert.deepEqual(getWindowSize("single", 99), { width: 464, height: 178 });
});
