/**
 * @file Helper functions used in tests.
 */

import createApp from "../config/app.mjs";

/**
 * Builds static files and return a server if required
 * @returns {Promise<import("express").Express>} The configured application.
 */
export async function getServer() {
  return createApp();
}
