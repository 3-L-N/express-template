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

import { FRONTEND_CONSTANTS } from "../../constants.mjs";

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

  it("minifies CSSs", async () => {
    await writeFile(
      join(publicSource, "index.css"),
      ":root { --fg: #222; }\n@media (prefers-color-scheme: dark) {\n  :root { --fg: #ddd; }\n}",
    );

    await build(
      false,
      publicDestination,
      privateDestination,
      publicSource,
      privateSource,
    );

    const css = await readFile(join(publicDestination, "index.css"), "utf8");
    assert.equal(
      css,
      ":root{--fg:#222}@media (prefers-color-scheme:dark){:root{--fg:#ddd}}",
    );
  });

  it("renders normalized URL locals into public and private EJS pages", async () => {
    const originalDomain = process.env.DOMAIN;
    process.env.DOMAIN = "example.test";

    try {
      await mkdir(join(publicSource, "Guides"), { recursive: true });
      await Promise.all([
        writeFile(
          join(publicSource, "Guides", "Welcome.ejs"),
          "<footer><%= urlOrigin %><%= urlPath %></footer>",
        ),
        writeFile(
          join(privateSource, "example.ejs"),
          "<footer><%= urlOrigin %><%= urlPath %></footer>",
        ),
      ]);

      await build(
        false,
        publicDestination,
        privateDestination,
        publicSource,
        privateSource,
      );

      assert.equal(
        await readFile(
          join(publicDestination, "guides", "welcome.html"),
          "utf8",
        ),
        "<footer>https://example.test/guides/welcome</footer>",
      );
      assert.equal(
        await readFile(join(privateDestination, "example.html"), "utf8"),
        "<footer>https://example.test/private-page</footer>",
      );
    } finally {
      if (originalDomain === undefined) {
        delete process.env.DOMAIN;
      } else {
        process.env.DOMAIN = originalDomain;
      }
    }
  });

  it("renders Markdown into shared HTML pages", async () => {
    await writeFile(
      join(publicSource, "guide.md"),
      [
        "---",
        "title: Guide",
        "description: Markdown guide",
        "---",
        "## Getting started",
        "",
        "**Formatted text** and [another page](./other.md?mode=full#section).",
        "",
        "[Same-page anchor](#section)",
      ].join("\n"),
    );
    await writeFile(
      join(privateSource, "confidential.md"),
      "---\ntitle: Confidential\n---\nPrivate body.",
    );

    await build(
      false,
      publicDestination,
      privateDestination,
      publicSource,
      privateSource,
    );

    const html = await readFile(join(publicDestination, "guide.html"), "utf8");
    assert.ok(
      html.includes(`<title>Guide - ${FRONTEND_CONSTANTS.name}</title>`),
    );
    assert.match(html, /<meta content="Markdown guide" name="description"/);
    assert.match(html, /<h1>Guide<\/h1>/);
    assert.match(html, /<h2>Getting started<\/h2>/);
    assert.match(html, /<strong>Formatted text<\/strong>/);
    assert.match(html, /href="\.\/other\.md\?mode=full#section"/);
    assert.match(html, /href="#section"/);
    assert.match(
      await readFile(join(privateDestination, "confidential.html"), "utf8"),
      /<h1>Confidential<\/h1>/,
    );
    await assert.rejects(stat(join(publicDestination, "guide.md")), {
      code: "ENOENT",
    });
  });

  it("uses the shared template defaults when Markdown metadata is omitted", async () => {
    await writeFile(join(publicSource, "default.md"), "---\n---\nBody text.");

    await build(
      false,
      publicDestination,
      privateDestination,
      publicSource,
      privateSource,
    );

    const html = await readFile(
      join(publicDestination, "default.html"),
      "utf8",
    );
    assert.ok(html.includes(`<title>${FRONTEND_CONSTANTS.name}</title>`));
    assert.ok(
      html.includes(
        `<meta content="${FRONTEND_CONSTANTS.description}" name="description"`,
      ),
    );
    assert.ok(html.includes(`<h1>${FRONTEND_CONSTANTS.name}</h1>`));
  });

  it("preserves directory names ending in .md while rendering their files", async () => {
    const markdownDirectory = join(publicSource, "guides.md");
    await mkdir(markdownDirectory);
    await writeFile(
      join(markdownDirectory, "intro.md"),
      "---\ntitle: Introduction\n---\nGuide content.",
    );

    await build(
      false,
      publicDestination,
      privateDestination,
      publicSource,
      privateSource,
    );

    assert.equal(
      (await stat(join(publicDestination, "guides.md"))).isDirectory(),
      true,
    );
    assert.match(
      await readFile(
        join(publicDestination, "guides.md", "intro.html"),
        "utf8",
      ),
      /<h1>Introduction<\/h1>/,
    );
  });

  it("rejects Markdown without frontmatter and includes its source path", async () => {
    const markdownPath = join(publicSource, "missing-frontmatter.md");
    await writeFile(markdownPath, "# No metadata block");

    await assert.rejects(
      build(
        false,
        publicDestination,
        privateDestination,
        publicSource,
        privateSource,
      ),
      function validateError(error) {
        assert.match(
          error.message,
          /Could not build .*missing-frontmatter\.md/,
        );
        assert.match(error.cause.cause.message, /frontmatter/i);
        return true;
      },
    );
  });

  it("rejects malformed Markdown frontmatter and includes its source path", async () => {
    const markdownPath = join(publicSource, "malformed-frontmatter.md");
    await writeFile(markdownPath, "---\ntitle: [broken\n---\nBody text.");

    await assert.rejects(
      build(
        false,
        publicDestination,
        privateDestination,
        publicSource,
        privateSource,
      ),
      function validateError(error) {
        assert.match(
          error.message,
          /Could not build .*malformed-frontmatter\.md/,
        );
        assert.equal(error.cause instanceof Error, true);
        return true;
      },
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
