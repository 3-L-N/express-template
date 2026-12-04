/**
 * @file Has values used at least twice throughout different backend modules and/or the frontend
 * These should not be environment specific values, those go in .env
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

export const dynamicViewsPath = fileURLToPath(
  new URL("./views/dynamic", import.meta.url),
);

const buildOutputPath = fileURLToPath(new URL("../dist/", import.meta.url));
export const publicViewsPath = path.join(buildOutputPath, "public");
export const privateViewsPath = path.join(buildOutputPath, "private");
