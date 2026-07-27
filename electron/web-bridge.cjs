const http = require("http");

const MAX_BODY_BYTES = 8 * 1024;
const PROTOCOL_HEADER = "web-extension-v1";

function startWebBridge(options) {
  const ports = options.ports || [17368, 17369, 17370, 17371, 17372];
  const allowedOrigin = `chrome-extension://${options.extensionId}`;

  return new Promise((resolve, reject) => {
    let index = 0;

    const tryNext = () => {
      if (index >= ports.length) {
        reject(new Error("No available ChatGPT web bridge port."));
        return;
      }

      const port = ports[index++];
      const server = http.createServer((request, response) => {
        handleRequest(request, response, {
          allowedOrigin,
          onState: options.onState,
          appVersion: options.appVersion,
          port,
        });
      });

      server.once("error", (error) => {
        if (error && error.code === "EADDRINUSE") {
          server.close();
          tryNext();
          return;
        }
        reject(error);
      });

      server.listen(port, "127.0.0.1", () => {
        resolve({ server, port, allowedOrigin });
      });
    };

    tryNext();
  });
}

function handleRequest(request, response, context) {
  const origin = request.headers.origin || "";
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Access-Control-Allow-Origin", context.allowedOrigin);
  response.setHeader("Vary", "Origin");

  if (request.method === "OPTIONS") {
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Codex-Traffic-Light");
    response.writeHead(origin === context.allowedOrigin ? 204 : 403);
    response.end();
    return;
  }

  if (origin !== context.allowedOrigin) {
    sendJson(response, 403, { ok: false, error: "origin-not-allowed" });
    return;
  }

  if (request.url === "/v1/health" && request.method === "GET") {
    sendJson(response, 200, {
      ok: true,
      protocolVersion: 1,
      appVersion: context.appVersion,
      port: context.port,
    });
    return;
  }

  if (request.url !== "/v1/web-state" || request.method !== "POST") {
    sendJson(response, 404, { ok: false, error: "not-found" });
    return;
  }

  if (request.headers["x-codex-traffic-light"] !== PROTOCOL_HEADER) {
    sendJson(response, 403, { ok: false, error: "protocol-header-required" });
    return;
  }

  readJsonBody(request)
    .then((payload) => {
      const validationError = validatePayload(payload);
      if (validationError) {
        sendJson(response, 400, { ok: false, error: validationError });
        return;
      }
      const accepted = context.onState(payload);
      sendJson(response, accepted ? 200 : 400, {
        ok: Boolean(accepted),
        error: accepted ? undefined : "state-rejected",
      });
    })
    .catch((error) => {
      sendJson(response, error && error.code === "BODY_TOO_LARGE" ? 413 : 400, {
        ok: false,
        error: error && error.code === "BODY_TOO_LARGE" ? "body-too-large" : "invalid-json",
      });
    });
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        const error = new Error("Request body is too large.");
        error.code = "BODY_TOO_LARGE";
        reject(error);
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (error) {
        reject(error);
      }
    });
    request.on("error", reject);
  });
}

function validatePayload(payload) {
  if (!payload || payload.protocolVersion !== 1) return "unsupported-protocol";
  if (!['chat', 'work'].includes(payload.mode)) return "invalid-mode";
  if (!['working', 'waiting', 'done', 'idle'].includes(payload.state)) return "invalid-state";
  if (!Number.isInteger(Number(payload.tabId)) || Number(payload.tabId) < 0) return "invalid-tab";
  if (typeof payload.conversationKey !== "string" || payload.conversationKey.length > 160) {
    return "invalid-conversation";
  }
  if (typeof payload.reason !== "string" || payload.reason.length > 80) return "invalid-reason";
  if (!Number.isFinite(Number(payload.observedAt))) return "invalid-time";
  return "";
}

function sendJson(response, statusCode, payload) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(payload));
}

module.exports = {
  MAX_BODY_BYTES,
  PROTOCOL_HEADER,
  handleRequest,
  startWebBridge,
  validatePayload,
};
