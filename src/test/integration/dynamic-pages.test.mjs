import assert from "node:assert/strict";
import { describe, it } from "node:test";
import request from "supertest";

import createApp from "../../config/app.mjs";

const server = createApp();

describe("dynamic pages", () => {
  it("renders the current-time page", async () => {
    const response = await request(server).get("/time");

    assert.equal(response.status, 200);
    assert.match(response.text, /Current Time/);
    assert.match(response.text, /The current server time is:/);
  });

  it("serves the private page when access is granted", async () => {
    const response = await request(server).get("/private-page?access=granted");

    assert.equal(response.status, 200);
    assert.match(response.text, /<title>Private page<\/title>/);
    assert.match(response.text, /you can see this, congratulations/);
  });

  it("returns not found when private-page access is not granted", async () => {
    const response = await request(server).get("/private-page");

    assert.equal(response.status, 404);
  });
});
