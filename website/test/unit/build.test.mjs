import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  readlink,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { build, engine } from "../../config/build.mjs";

describe("build", () => {
  let testDirectory;
  let publicSource;
  let privateSource;
  let publicDestination;
  let privateDestination;

  beforeEach(async () => {
    testDirectory = await mkdtemp(join(tmpdir(), "express-template-build-"));
    publicSource = join(testDirectory, "public-source");
    privateSource = join(testDirectory, "private-source");
    publicDestination = join(testDirectory, "public-output");
    privateDestination = join(testDirectory, "private-output");

    await Promise.all([
      mkdir(publicSource, { recursive: true }),
      mkdir(privateSource, { recursive: true }),
    ]);
  });

  afterEach(async () => {
    await rm(testDirectory, { force: true, recursive: true });
    mock.restoreAll();
  });

  it("renders EJS and JavaScript, copies unsupported files as links, and recurses", async () => {
    await mkdir(join(publicSource, "nested"), { recursive: true });
    await Promise.all([
      writeFile(join(publicSource, "index.ejs"), "<p>Hello <%= 'world' %></p>"),
      writeFile(
        join(publicSource, "nested", "app.js"),
        "const answer = 42; console.log(answer);",
      ),
      writeFile(join(publicSource, "image.txt"), "linked content"),
      writeFile(join(privateSource, "example.ejs"), "<p>Private</p>"),
    ]);

    const log = mock.method(console, "log", function logMessage() {});

    await build(
      undefined,
      publicDestination,
      privateDestination,
      publicSource,
      privateSource,
    );

    assert.equal(
      await readFile(join(publicDestination, "index.html"), "utf8"),
      "<p>Hello world</p>",
    );
    assert.match(
      await readFile(join(publicDestination, "nested", "app.js"), "utf8"),
      /const answer=42/,
    );
    assert.equal(
      await readFile(join(publicDestination, "image.txt"), "utf8"),
      "linked content",
    );
    assert.equal(
      (await readdir(publicDestination)).includes("image.txt"),
      true,
    );
    assert.equal(
      await readFile(join(privateDestination, "example.html"), "utf8"),
      "<p>Private</p>",
    );
    assert.equal(log.mock.calls.length, 1);

    const linkTarget = await readlink(join(publicDestination, "image.txt"));
    assert.equal(
      linkTarget,
      relative(publicDestination, join(publicSource, "image.txt")),
    );
  });

  it("removes stale output folders before rebuilding", async () => {
    await Promise.all([
      mkdir(join(publicDestination, "stale"), { recursive: true }),
      mkdir(join(privateDestination, "stale"), { recursive: true }),
    ]);
    await Promise.all([
      writeFile(join(publicDestination, "stale", "old.txt"), "old public"),
      writeFile(join(privateDestination, "stale", "old.txt"), "old private"),
    ]);

    const log = mock.method(console, "log", function logMessage() {});

    await build(
      false,
      publicDestination,
      privateDestination,
      publicSource,
      privateSource,
    );

    assert.equal(log.mock.calls.length, 0);

    await assert.rejects(stat(join(publicDestination, "stale")), {
      code: "ENOENT",
    });
    await assert.rejects(stat(join(privateDestination, "stale")), {
      code: "ENOENT",
    });
  });

  it("wraps JavaScript rendering failures with the source path", async () => {
    await writeFile(join(publicSource, "broken.js"), "const = ;");

    await assert.rejects(
      build(
        true,
        publicDestination,
        privateDestination,
        publicSource,
        privateSource,
      ),
      function validateError(error) {
        assert.match(error.message, /Could not build .*broken\.js into .*/);
        assert.equal(error.cause instanceof Error, true);
        return true;
      },
    );
  });

  it("wraps EJS rendering failures with the source path", async () => {
    await writeFile(join(publicSource, "broken.ejs"), "<% if ( %>");

    await assert.rejects(
      build(
        true,
        publicDestination,
        privateDestination,
        publicSource,
        privateSource,
      ),
      function validateError(error) {
        assert.match(error.message, /Could not build .*broken\.ejs into .*/);
        assert.equal(error.cause instanceof Error, true);
        return true;
      },
    );
  });

  it("reports a missing source folder", async () => {
    const missingSource = join(testDirectory, "missing");

    await assert.rejects(
      build(
        true,
        publicDestination,
        privateDestination,
        missingSource,
        privateSource,
      ),
      function validateError(error) {
        assert.equal(error.code, "ENOENT");
        return true;
      },
    );
  });
});

describe("engine", () => {
  let testDirectory;

  beforeEach(async () => {
    testDirectory = await mkdtemp(join(tmpdir(), "express-template-engine-"));
  });

  afterEach(async () => {
    await rm(testDirectory, { force: true, recursive: true });
  });

  it("renders and minifies an EJS template", async () => {
    const filePath = join(testDirectory, "view.ejs");
    await writeFile(filePath, "<main>  <p><%= message %></p>  </main>");

    await new Promise(function renderTemplate(resolve, reject) {
      engine(
        filePath,
        { message: "Rendered" },
        function handleResult(error, html) {
          if (error) {
            reject(error);
            return;
          }
          assert.equal(html, "<main><p>Rendered</p></main>");
          resolve();
        },
      );
    });
  });

  it("passes rendering errors to the callback", async () => {
    const filePath = join(testDirectory, "missing.ejs");

    await new Promise(function renderTemplate(resolve) {
      engine(filePath, {}, function handleResult(error, html) {
        assert.equal(error.code, "ENOENT");
        assert.equal(html, undefined);
        resolve();
      });
    });
  });

  it("passes EJS syntax errors to the callback", async () => {
    const filePath = join(testDirectory, "broken.ejs");
    await writeFile(filePath, "<% if ( %>");

    await new Promise(function renderTemplate(resolve) {
      engine(filePath, {}, function handleResult(error, html) {
        assert.equal(error instanceof Error, true);
        assert.equal(html, undefined);
        resolve();
      });
    });
  });
});
