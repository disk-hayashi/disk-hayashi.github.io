const fs = require("node:fs");
const path = require("node:path");
const { pages } = require("../lib/render.js");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
const routes = pages.flatMap(page => Object.values(page.path));
const files = [
  ...routes.map(route => path.join(route.slice(1), "index.html")),
  "robots.txt",
  "sitemap.xml",
  "google76d808467eea87ea.html",
];

function stageSite() {
  // Start with an empty output directory: source files and stale routes must
  // never be accidentally included in the deploy artifact.
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });
  for (const file of files) {
    const destination = path.join(output, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, file), destination);
  }
  // assets/ is the public asset directory, not a source-code directory.
  fs.cpSync(path.join(root, "assets"), path.join(output, "assets"), { recursive: true });
  console.log(`Staged ${routes.length} public routes, assets, sitemap, robots and verification file in dist/.`);
}

if (require.main === module) stageSite();
module.exports = { stageSite, routes, files };
