/**
 * @file Entry point for the website.
 */

import createApp from "./app.mjs";
import { build } from "./build.mjs";
import { pathToFileURL } from "node:url";
import { startServer } from "./server.mjs";

await run({
  isMain: import.meta.url === pathToFileURL(process.argv[1]).href,
});

/**
 * Build the website and start its server when running as the main module.
 *
 * @param {object} [options] - Entry-point arguments and injectable dependencies.
 * @param {string[]} [options.argv=process.argv] - CLI arguments; index 2 selects build mode and index 3 selects silent builds.
 * @param {boolean} [options.isMain=true] - Whether to run the entry-point behavior.
 * @param {(logBuildTime: boolean) => Promise<void>} [options.buildWebsite=build] - Function used to build the website.
 * @param {() => import("express").Express} [options.createApplication=createApp] - Factory for the Express application.
 * @param {(app: import("express").Express) => Promise<unknown>} [options.start=startServer] - Function used to start the server.
 * @returns {Promise<void>} Resolves after building and, when applicable, starting the server.
 */
export async function run({
  argv = process.argv,
  isMain = true,
  buildWebsite = build,
  createApplication = createApp,
  start = startServer,
} = {}) {
  if (!isMain) {
    return;
  }

  await buildWebsite(argv[3] !== "silent");

  // Don't run the server if the cli argument 'build' is used
  if (argv[2] !== "build") {
    const app = createApplication();
    await start(app);
  }
}
