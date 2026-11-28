/**
 * @file Entry point for the website.
 */

import createApp from "./app.mjs";
import { build } from "./build.mjs";
import { startServer } from "./server.mjs";

await build();
const app = createApp();
await startServer(app);
