import assert from "node:assert/strict";
import express from "express";
import { afterEach, before, beforeEach, describe, it } from "node:test";
import request from "supertest";

import createApp from "../../config/app.mjs";
import { engine } from "../../config/build.mjs";
import { errorHandler, sendDynamicFile } from "../../config/middleware.mjs";

const server = createApp();

let errorApp;

before(() => {
  errorApp = express();
  errorApp.response.sendDynamicFile = sendDynamicFile;
  errorApp.set("view engine", "ejs");
  errorApp.engine("ejs", engine);
  errorApp.get("/error", function triggerError(req, res, next) {
    const error = new Error("Sensitive failure");
    error.status = 418;
    next(error);
  });
  errorApp.use(errorHandler);
});

describe("static pages", () => {
  it("returns the custom 404 page appropriately", async () => {
    for (const requestedPath of ["/not-found", "/404"]) {
      const response = await request(server).get(requestedPath);
      assert.equal(response.status, 404);
    }
  });

  it("redirects legacy paths to their formatted URLs", async () => {
    for (const [requestedPath, expectedLocation] of [
      ["/ABOUT.HTML", "/about"],
      ["/INDEX.HTML", "/"],
      ["/index", "/"],
    ]) {
      const response = await request(server).get(requestedPath).redirects(0);

      assert.equal(response.status, 301);
      assert.equal(
        new URL(response.headers.location).pathname,
        expectedLocation,
      );
    }
  });

  it("serves the index page at the root path", async () => {
    const response = await request(server).get("/");

    assert.equal(response.status, 200);
  });

  it("does not expose private build output through public static routes", async () => {
    const response = await request(server).get("/example");

    assert.equal(response.status, 404);
  });

  it("serves the favicon", async () => {
    const response = await request(server).get("/favicon.ico");

    assert.equal(response.status, 200);
    assert.ok(response.body.length > 0);
  });
});

describe("error handling", () => {
  let originalNodeEnv;

  beforeEach(() => {
    originalNodeEnv = process.env.NODE_ENV;
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  it("includes error details and status in development", async () => {
    process.env.NODE_ENV = "development";

    const response = await request(errorApp).get("/error");

    assert.equal(response.status, 418);
    assert.match(response.text, /Sensitive failure/);
  });

  it("hides error details outside development", async () => {
    process.env.NODE_ENV = "production";

    const response = await request(errorApp).get("/error");

    assert.equal(response.status, 500);
    assert.doesNotMatch(response.text, /Sensitive failure/);
  });
});
