import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { run } from "../../config/index.mjs";

describe("website entry point", () => {
  it("builds and starts the server when invoked normally", async () => {
    const calls = [];
    const app = {};

    await run({
      argv: ["node", "config/index.mjs"],
      buildWebsite: async (shouldLog) => calls.push(["build", shouldLog]),
      createApplication: () => {
        calls.push(["createApplication"]);
        return app;
      },
      start: async (application) => calls.push(["start", application]),
    });

    assert.deepEqual(calls, [
      ["build", true],
      ["createApplication"],
      ["start", app],
    ]);
  });

  it("builds silently without starting the server in build mode", async () => {
    const calls = [];

    await run({
      argv: ["node", "config/index.mjs", "build", "silent"],
      buildWebsite: async (shouldLog) => calls.push(["build", shouldLog]),
      createApplication: () => calls.push(["createApplication"]),
      start: async () => calls.push(["start"]),
    });

    assert.deepEqual(calls, [["build", false]]);
  });

  it("does nothing when imported as a module", async () => {
    const calls = [];

    await run({
      isMain: false,
      buildWebsite: async () => calls.push(["build"]),
      createApplication: () => calls.push(["createApplication"]),
      start: async () => calls.push(["start"]),
    });

    assert.deepEqual(calls, []);
  });
});
