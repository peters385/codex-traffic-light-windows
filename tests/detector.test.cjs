const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadDetector() {
  const context = {
    URL,
    getComputedStyle: () => ({ display: "block", visibility: "visible" }),
  };
  context.globalThis = context;
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../browser-extension/detector.js"), "utf8"),
    context,
  );
  return context.CodexTrafficLightDetector;
}

test("recognizes explicit confirmation phrases and final questions", () => {
  const detector = loadDetector();
  assert.equal(detector.isWaitingText("Please confirm whether I should continue."), true);
  assert.equal(detector.isWaitingText("你希望我继续执行吗？"), true);
  assert.equal(detector.isWaitingText("The export completed successfully."), false);
});

test("detects Work from route and defaults unknown pages to Chat", () => {
  const detector = loadDetector();
  const document = { querySelectorAll: () => [] };
  assert.equal(detector.detectMode(document, "https://chatgpt.com/work/abc"), "work");
  assert.equal(detector.detectMode(document, "https://chatgpt.com/c/abc"), "chat");
});

test("creates stable local hashes without exposing source text", () => {
  const detector = loadDetector();
  const first = detector.hashText("https://chatgpt.com/c/private-conversation");
  assert.equal(first, detector.hashText("https://chatgpt.com/c/private-conversation"));
  assert.notEqual(first, detector.hashText("https://chatgpt.com/c/another-conversation"));
  assert.equal(first.includes("private"), false);
});

test("does not treat a model selector as a confirmation control", () => {
  const detector = loadDetector();
  const element = {
    hidden: false,
    getAttribute: (name) => (name === "aria-label" ? "模型选择器" : null),
    textContent: "",
  };
  const document = {
    querySelectorAll: () => [element],
  };
  assert.equal(detector.findConfirmationControl(document), null);
});
