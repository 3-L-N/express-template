/**
 * @file Prepare static files before they are served
 */

import ejs from "ejs";
import matter from "gray-matter";
import { minify } from "html-minifier-terser";
import {
  mkdir,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { minify as minifyJavaScript } from "terser";
import { marked } from "marked";
import { fileURLToPath } from "node:url";
import { FRONTEND_CONSTANTS as constants } from "../constants.mjs";

const HTML_MINIFY_OPTIONS = {
  collapseWhitespace: true,
  // Minify other file types
  minifyCSS: true,
  minifyJS: true,
  // Sort elements so they can be compressed better
  sortAttributes: true,
  sortClassName: true,
};

const viewsPath = fileURLToPath(new URL("../views/", import.meta.url));
const publicViewsSourcePath = join(viewsPath, "public");
const privateViewsSourcePath = join(viewsPath, "private");
const markdownTemplatePath = join(viewsPath, "template/markdown.ejs");
const buildOutputPath = fileURLToPath(new URL("../../dist/", import.meta.url));

export const publicViewsPath = join(buildOutputPath, "public");
export const privateViewsPath = join(buildOutputPath, "private");

export const dynamicViewsPath = fileURLToPath(
  new URL("../views/dynamic", import.meta.url),
);

/**
 * Get the HTTPS origin configured by DOMAIN.
 * @returns {string} The URL origin.
 */
function getUrlOrigin() {
  return `https://${process.env.DOMAIN ?? "localhost"}`;
}

/**
 * Create the URL locals shared by page templates.
 * @param {string} urlPath - The normalized page path.
 * @param {string} [urlOrigin=getUrlOrigin()] - The public URL origin.
 * @returns {{urlOrigin: string, urlPath: string}} The page URL locals.
 */
function createPageUrlLocals(urlPath, urlOrigin = getUrlOrigin()) {
  return {
    urlOrigin,
    urlPath,
    constants,
  };
}

/**
 * Middleware - Send a file from the private views directory.
 * @this {import("express").Response}
 * @param {string} fileName - The name of the file to send.
 * @returns {import("express").Response} The Express response.
 */
export function sendPrivateFile(fileName) {
  return this.sendFile(fileName, { root: privateViewsPath });
}

/**
 * Middleware - Render a dynamic view with local template variables.
 * @this {import("express").Response}
 * @param {string} fileName - The name of the dynamic view.
 * @param {object} locals - Variables passed to the view engine.
 * @param {number} [status=200] - The HTTP response status.
 * @returns {import("express").Response} The Express response.
 */
export function sendDynamicFile(fileName, locals, status = 200) {
  this.status(status);
  return this.render(join(dynamicViewsPath, fileName), {
    ...locals,
    ...createPageUrlLocals(this.req.path.toLowerCase()),
  });
}

/**
 * Engine - Render an EJS template and minify the resulting HTML.
 * @param {string} filePath - Path to the template file.
 * @param {object} options - Template rendering options.
 * @param {Function} callback - Express rendering callback.
 * @returns {Promise<void>}
 */
export async function engine(filePath, options, callback) {
  let html;
  try {
    html = await ejs.renderFile(filePath, options);
    html = await minify(html, HTML_MINIFY_OPTIONS);
  } catch (error) {
    callback(error);
    return;
  }

  callback(null, html);
}

/**
 * Build all static files.
 * @param {boolean} [logBuildTime=true] - Whether to log the build duration.
 * @param {string} [publicViewPath] - Public output base path.
 * @param {string} [privateViewPath] - Private output base path.
 * @param {string} [publicBuildPath] - Public source base path.
 * @param {string} [privateBuildPath] - Private source base path.
 */
export async function build(
  logBuildTime = true,
  publicViewPath = publicViewsPath,
  privateViewPath = privateViewsPath,
  publicBuildPath = publicViewsSourcePath,
  privateBuildPath = privateViewsSourcePath,
) {
  const startTime = logBuildTime ? process.hrtime.bigint() : null;

  // Delete previous folders first as their contents may be too old
  await rm(publicViewPath, { force: true, recursive: true });
  await rm(privateViewPath, { force: true, recursive: true });

  const urlOrigin = getUrlOrigin();
  await buildFolder(publicBuildPath, publicViewPath, "", urlOrigin, false);
  await buildFolder(privateBuildPath, privateViewPath, "", urlOrigin, true);

  if (logBuildTime) {
    console.log(
      `Static files built in ${Math.round(
        Number(process.hrtime.bigint() - startTime) / 1e6,
      )}ms`,
    );
  }
}

/**
 * @param {string} file - File path to inspect.
 * @returns {boolean} Whether the file can be rendered.
 */
function canRender(file) {
  switch (file.slice(file.lastIndexOf("."))) {
    case ".js":
    case ".css":
    case ".ejs":
    case ".md":
      return true;
    default:
      return false;
  }
}

/**
 * Renders data based on the file extension
 * @param {string} data - File contents to process.
 * @param {string} fileName - Name of the file being processed.
 * @param {{urlOrigin: string, urlPath: string}} templateLocals - URL values for the page.
 * @returns {Promise<string>} The rendered and/or minified contents.
 */
async function render(data, fileName, templateLocals) {
  if (fileName.endsWith(".css")) {
    const style = await minify(`<style>${data}</style>`, HTML_MINIFY_OPTIONS);
    return style.slice("<style>".length, -"</style>".length);
  }

  if (fileName.endsWith(".js")) {
    return (await minifyJavaScript(data)).code;
  }

  if (fileName.endsWith(".md")) {
    let parsed;
    try {
      if (!matter.test(data)) {
        throw new Error("Markdown frontmatter is required");
      }
      parsed = matter(data);
    } catch (error) {
      throw new Error("Could not render Markdown", { cause: error });
    }

    const { content, data: metadata } = parsed;
    const markdownContent = await marked.parse(content);
    const page = await ejs.renderFile(markdownTemplatePath, {
      ...templateLocals,
      title: metadata.title,
      description: metadata.description,
      content: markdownContent,
    });
    return await minify(page, HTML_MINIFY_OPTIONS);
  }
  return await minify(
    ejs.render(data, templateLocals, { filename: fileName }),
    HTML_MINIFY_OPTIONS,
  );
}

/**
 * Copies a file to its destination, rendering supported file types and linking otherwise
 * @param {string} src - Source file
 * @param {string} dest - Destination file
 * @param {{urlOrigin: string, urlPath: string}} templateLocals - URL values for the page.
 * @returns {Promise<void>} Resolves when the file is written or linked.
 */
async function buildFile(src, dest, templateLocals) {
  // If a file doesn't need to be rendered,
  // make a link to it instead of copying the file (less expensive)
  if (!canRender(src)) {
    const target = relative(dirname(resolve(dest)), resolve(src));
    await symlink(target, dest);
    return;
  } else {
    try {
      const content = await readFile(src, "utf8");
      const renderedContent = await render(content, src, templateLocals);
      await writeFile(dest, renderedContent);
    } catch (error) {
      throw new Error(`Could not build ${src} into ${dest}`, { cause: error });
    }
  }
}

/**
 * Builds every file in a folder and recurses through subfolders.
 * @param {string} src - Source folder.
 * @param {string} dest - Destination folder.
 * @param {string} relativeUrlPath - URL path relative to the output root.
 * @param {string} urlOrigin - Public URL origin.
 * @param {boolean} isPrivate - Whether the page uses the private route.
 * @returns {Promise<void>} Resolves when the folder is built.
 */
async function buildFolder(src, dest, relativeUrlPath, urlOrigin, isPrivate) {
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = resolve(src, entry.name);
    let destName;
    if (entry.isDirectory()) {
      destName = entry.name.toLowerCase();
    } else {
      destName = entry.name.replace(/\.(ejs|md)$/, ".html").toLowerCase();
    }
    const destPath = resolve(dest, destName);
    const entryUrlPath = [relativeUrlPath, destName].filter(Boolean).join("/");

    if (entry.isDirectory()) {
      await buildFolder(srcPath, destPath, entryUrlPath, urlOrigin, isPrivate);
    } else {
      const urlPath = isPrivate
        ? "/private-page"
        : normalizeUrlPath(entryUrlPath);
      await buildFile(
        srcPath,
        destPath,
        createPageUrlLocals(urlPath, urlOrigin),
      );
    }
  }
}

/**
 * Convert a generated public file path into its normalized request path.
 * @param {string} filePath - Path relative to the public output folder.
 * @returns {string} The lowercase request path without an HTML suffix.
 */
function normalizeUrlPath(filePath) {
  let urlPath = `/${filePath.split(sep).join("/").toLowerCase()}`;
  if (urlPath.endsWith("/index.html")) {
    return urlPath.slice(0, -"index.html".length);
  }
  if (urlPath.endsWith(".html")) {
    urlPath = urlPath.slice(0, -".html".length);
  }
  return urlPath;
}
