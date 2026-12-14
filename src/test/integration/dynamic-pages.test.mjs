import assert from "node:assert/strict";
import { describe, it } from "node:test";
import request from "supertest";

import createApp from "../../config/app.mjs";
import { FRONTEND_CONSTANTS } from "../../constants.mjs";

const server = createApp();

describe("dynamic pages", () => {
  it("shows the normalized request path in the footer without query strings", async () => {
    const response = await request(server).get("/time?probe=hidden");

    assert.equal(response.status, 200);
    assert.match(response.text, /Current Time/);
    assert.match(response.text, /The current server time is:/);
    assert.ok(
      response.text.includes(
        `https://${process.env.DOMAIN ?? "localhost"}/time`,
      ),
    );
    assert.doesNotMatch(response.text, /probe=hidden/);
  });

  it("serves the private page when access is granted", async () => {
    const response = await request(server).get("/private-page?access=granted");

    assert.equal(response.status, 200);
    assert.ok(
      response.text.includes(
        `<title>Private page - ${FRONTEND_CONSTANTS.name}</title>`,
      ),
    );
    assert.match(response.text, /you can see this, congratulations/);
  });

  it("returns not found when private-page access is not granted", async () => {
    const response = await request(server).get("/private-page");

    assert.equal(response.status, 404);
  });

  it("shows the error page when private-page access raises an error", async () => {
    const response = await request(server).get("/private-page?access=error");

    assert.equal(response.status, 500);
  });
});
