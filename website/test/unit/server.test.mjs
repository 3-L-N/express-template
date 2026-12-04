import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { startServer } from "../../config/server.mjs";

function createFakeServer({ listening = true, closeError } = {}) {
  const server = new EventEmitter();
  server.listening = listening;
  server.address = function getAddress() {
    return { port: 4321 };
  };
  server.close = mock.fn(function closeServer(callback) {
    callback(closeError);
  });

  return server;
}

function createFakeApp(server) {
  return {
    listen: mock.fn(function listen(port, host) {
      assert.equal(port, 3000);
      assert.equal(host, "127.0.0.1");
      queueMicrotask(function emitListening() {
        server.emit("listening");
      });
      return server;
    }),
  };
}

describe("startServer", () => {
  let originalHost;
  let originalPort;
  let originalPublicUrl;
  let originalExitCode;

  beforeEach(() => {
    originalHost = process.env.HOST;
    originalPort = process.env.PORT;
    originalPublicUrl = process.env.PUBLIC_URL;
    originalExitCode = process.exitCode;
    delete process.env.HOST;
    delete process.env.PORT;
    delete process.env.PUBLIC_URL;
    process.exitCode = undefined;
  });

  afterEach(() => {
    if (originalHost === undefined) {
      delete process.env.HOST;
    } else {
      process.env.HOST = originalHost;
    }

    if (originalPort === undefined) {
      delete process.env.PORT;
    } else {
      process.env.PORT = originalPort;
    }

    if (originalPublicUrl === undefined) {
      delete process.env.PUBLIC_URL;
    } else {
      process.env.PUBLIC_URL = originalPublicUrl;
    }

    process.exitCode = originalExitCode;
    mock.restoreAll();
  });

  it("starts on default host and port and registers termination handlers", async () => {
    const server = createFakeServer();
    const app = createFakeApp(server);
    const handlers = new Map();

    mock.method(process, "once", function registerHandler(signal, handler) {
      handlers.set(signal, handler);
      return process;
    });
    const log = mock.method(console, "log", function logMessage() {});

    const result = await startServer(app);

    assert.equal(result, server);
    assert.equal(app.listen.mock.calls.length, 1);
    assert.equal(log.mock.calls.length, 1);
    assert.equal(
      log.mock.calls[0].arguments[0],
      "Server listening at http://127.0.0.1:4321",
    );
    assert.equal(handlers.size, 2);
    assert.equal(handlers.has("SIGINT"), true);
    assert.equal(handlers.has("SIGTERM"), true);
  });

  it("uses HOST and PORT environment variables", async () => {
    process.env.HOST = "0.0.0.0";
    process.env.PORT = "8080";
    process.env.PUBLIC_URL = "https://localhost:443";

    const server = createFakeServer();
    const app = {
      listen: mock.fn(function listen(port, host) {
        assert.equal(port, 8080);
        assert.equal(host, "0.0.0.0");
        queueMicrotask(function emitListening() {
          server.emit("listening");
        });
        return server;
      }),
    };

    mock.method(process, "once", function registerHandler() {
      return process;
    });
    const log = mock.method(console, "log", function logMessage() {});

    const result = await startServer(app);

    assert.equal(result, server);
    assert.equal(
      log.mock.calls[0].arguments[0],
      "Server listening at https://localhost:443",
    );
  });

  it("closes a listening server during termination", async () => {
    const server = createFakeServer();
    const app = createFakeApp(server);
    let handler;

    mock.method(
      process,
      "once",
      function registerHandler(signal, registeredHandler) {
        if (signal === "SIGTERM") {
          handler = registeredHandler;
        }
        return process;
      },
    );
    mock.method(console, "log", function logMessage() {});

    await startServer(app);
    await handler();

    assert.equal(server.close.mock.calls.length, 1);
  });

  it("reports and records a shutdown failure", async () => {
    const shutdownError = new Error("close failed");
    const server = createFakeServer({ closeError: shutdownError });
    const app = createFakeApp(server);
    let handler;

    mock.method(
      process,
      "once",
      function registerHandler(signal, registeredHandler) {
        if (signal === "SIGINT") {
          handler = registeredHandler;
        }
        return process;
      },
    );
    mock.method(console, "log", function logMessage() {});
    const error = mock.method(console, "error", function logError() {});

    await startServer(app);
    await handler();

    assert.equal(server.close.mock.calls.length, 1);
    assert.equal(error.mock.calls.length, 1);
    assert.equal(
      error.mock.calls[0].arguments[0],
      "Unable to stop server safely:",
    );
    assert.equal(error.mock.calls[0].arguments[1], shutdownError);
    assert.equal(process.exitCode, 1);
  });

  it("does not close a server that is not listening", async () => {
    const server = createFakeServer({ listening: false });
    const app = createFakeApp(server);
    let handler;

    mock.method(
      process,
      "once",
      function registerHandler(signal, registeredHandler) {
        if (signal === "SIGTERM") {
          handler = registeredHandler;
        }
        return process;
      },
    );
    mock.method(console, "log", function logMessage() {});

    await startServer(app);
    await handler();

    assert.equal(server.close.mock.calls.length, 0);
  });

  it("reports server startup errors", async () => {
    const server = createFakeServer();
    const app = createFakeApp(server);
    let serverErrorHandler;

    mock.method(process, "once", function registerHandler() {
      return process;
    });
    mock.method(console, "log", function logMessage() {});
    const error = mock.method(console, "error", function logError() {});

    await startServer(app);
    assert.equal(server.listenerCount("error"), 1);

    serverErrorHandler = server.listeners("error")[0];
    const startupError = new Error("listen failed");
    serverErrorHandler(startupError);

    assert.equal(error.mock.calls.length, 1);
    assert.equal(error.mock.calls[0].arguments[0], "Unable to start server:");
    assert.equal(error.mock.calls[0].arguments[1], startupError);
    assert.equal(process.exitCode, 1);
  });
});
