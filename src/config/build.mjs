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
import { dirname, join, relative, resolve } from "node:path";
import { minify as minifyJavaScript } from "terser";
import { marked } from "marked";
import { fileURLToPath } from "node:url";
import { privateViewsPath, publicViewsPath } from "../constants.mjs";

const viewsPath = fileURLToPath(new URL("../views/", import.meta.url));
const publicViewsSourcePath = join(viewsPath, "public");
const privateViewsSourcePath = join(viewsPath, "private");
const markdownTemplatePath = join(viewsPath, "template/markdown.ejs");

const HTML_MINIFY_OPTIONS = {
  collapseWhitespace: true,
  // Minify other file types
  minifyCSS: true,
  minifyJS: true,
  // Sort elements so they can be compressed better
  sortAttributes: true,
  sortClassName: true,
  /* These may be changed later
  collapseBooleanAttributes: true,
  removeRedundantAttributes: true,
  removeOptionalTags: true,
  quoteCharacter: ",",
  minifyURLs: www.website.com //TODO: get the correct option from the env file
  decodeEntities: true,
  removeComments: true,
  */
};

/**
 * Render an EJS template and minify the resulting HTML.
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

  await buildFolder(publicBuildPath, publicViewPath);
  await buildFolder(privateBuildPath, privateViewPath);

  if (logBuildTime) {
    const elapsedMilliseconds = Math.round(
      Number(process.hrtime.bigint() - startTime) / 1e6,
    );
    console.log(`Static files built in ${elapsedMilliseconds}ms`);
  }
}

/**
 * @param {string} file - File path to inspect.
 * @returns {boolean} Whether the file can be rendered.
 */
function canRender(file) {
  switch (file.slice(file.lastIndexOf("."))) {
    case ".js":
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
 * @returns {Promise<string>} The rendered and/or minified contents.
 */
async function render(data, fileName) {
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
      title: metadata.title,
      description: metadata.description,
      content: markdownContent,
    });
    return await minify(page, HTML_MINIFY_OPTIONS);
  }
  return await minify(
    ejs.render(data, {}, { filename: fileName }),
    HTML_MINIFY_OPTIONS,
  );
}

/**
 * Copies a file to its destination, rendering supported file types and linking otherwise
 * @param {string} src - Source file
 * @param {string} dest - Destination file
 * @returns {Promise<void>} Resolves when the file is written or linked.
 */
async function buildFile(src, dest) {
  // If a file doesn't need to be rendered,
  // make a link to it instead of copying the file (less expensive)
  if (!canRender(src)) {
    const target = relative(dirname(resolve(dest)), resolve(src));
    await symlink(target, dest);
    return;
  } else {
    try {
      const content = await readFile(src, "utf8");
      const renderedContent = await render(content, src);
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
 * @returns {Promise<void>} Resolves when the folder is built.
 */
async function buildFolder(src, dest) {
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = resolve(src, entry.name);
    const destName = entry.isDirectory()
      ? entry.name
      : entry.name.replace(/\.(ejs|md)$/, ".html");
    const destPath = resolve(dest, destName);

    if (entry.isDirectory()) {
      await buildFolder(srcPath, destPath);
    } else {
      await buildFile(srcPath, destPath);
    }
  }
}
