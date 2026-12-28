const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const data = require("../data/site.data.js");
const { validateSiteData } = require("../lib/site-model.js");
const { localizedUrl } = require("../lib/localized-links.js");
const { createOgSvg } = require("../scripts/create-og-image.js");
const { stageSite, files, routes } = require("../scripts/stage-site.js");

test("profile focus areas drive the rendered pages and regenerated OGP artwork", async () => {
  const svg = fs.readFileSync("assets/images/og-profile.svg", "utf8");
  assert.equal(svg, createOgSvg(data.profile.focusAreas));
  for (const lang of ["ja", "en"]) {
    const html = fs.readFileSync(lang === "ja" ? "ja/index.html" : "index.html", "utf8");
    const chips = [...html.matchAll(/class="focus-chip">([^<]+)<\/span>/g)].map(match => match[1]);
    assert.deepEqual(chips, data.profile.focusAreas);
    assert.match(html, /og-profile\.png\?v=[a-f0-9]{12}/);
  }
  for (const area of data.profile.focusAreas) assert.ok(svg.includes(area));
  // Compare decoded PNG pixels with the same template rendered using the
  // installed fonts/library, independent of metadata/compression.
  const portrait = fs.readFileSync("assets/images/profile.jpg").toString("base64");
  const embedded = createOgSvg(data.profile.focusAreas, `data:image/jpeg;base64,${portrait}`);
  const expected = await sharp(Buffer.from(embedded)).raw().toBuffer();
  const actual = await sharp("assets/images/og-profile.png").raw().toBuffer();
  assert.ok(actual.equals(expected), "PNG must match the current data and photo");
});

test("localized source URLs have one canonical definition and validate both languages", () => {
  for (const item of data.topProductCards) {
    for (const link of item.links) {
      assert.ok(link.title.ja && link.title.en);
      assert.ok(localizedUrl(link, "ja") && localizedUrl(link, "en"));
      if (link.urls) assert.notEqual(link.urls.ja, link.urls.en);
    }
  }
  for (const item of Object.values(data.publications).flat()) {
    assert.equal(item.jaUrl, undefined);
    assert.equal(item.enUrl, undefined);
    for (const link of item.publicationLinks) {
      if (link.urls) assert.notEqual(link.urls.ja, link.urls.en);
    }
  }
  const bad = structuredClone(data);
  bad.publications.journals[0].publicationLinks[0].url = "javascript:alert(1)";
  assert.throws(() => validateSiteData(bad), /absolute HTTPS URL/);
  const duplicate = structuredClone(data);
  const source = duplicate.topProductCards[0].links[0];
  source.urls = {ja: source.url, en: source.url};
  delete source.url;
  assert.throws(() => validateSiteData(duplicate), /shared url/);
  assert.equal(data.publications.journals[0].publicationLinks[0].url, "https://doi.org/10.15077/jjet.S42051");
});

test("staged deployment contains all expected routes, no source files, and no stale files", () => {
  fs.mkdirSync("dist", { recursive: true });
  fs.writeFileSync("dist/stale.html", "old");
  stageSite();
  assert.equal(routes.length, 10);
  for (const file of files) assert.deepEqual(fs.readFileSync(path.join("dist", file)), fs.readFileSync(file));
  for (const file of ["assets/css/site.css", "assets/js/site.js", "assets/images/og-profile.png", "assets/images/profile.jpg", "assets/images/favicon.png"]) {
    assert.deepEqual(fs.readFileSync(path.join("dist", file)), fs.readFileSync(file));
  }
  for (const file of ["stale.html", "README.md", "build.js", "package.json", "scripts", "data", "tests", "lib", "partials", "docs", ".github", ".git", "template.html", "node_modules"]) {
    assert.ok(!fs.existsSync(path.join("dist", file)), file);
  }
});
