const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createSiteModel } = require("../lib/site-model.js");
const siteData = require("../data/site.data.js");
const { pages, renderPage } = require("../lib/render.js");

test("home uses ProfilePage metadata and dedicated social artwork", () => {
  const html = fs.readFileSync("ja/index.html", "utf8");
  assert.match(html, /"@type":"ProfilePage"/);
  assert.match(html, /og-profile\.png/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
  assert.match(html, /<meta property="og:image:alt"/);
});

test("subpages use WebPage metadata", () => {
  assert.match(fs.readFileSync("ja/publications/index.html", "utf8"), /"@type":"WebPage"/);
});

test("Open Graph PNG is exactly 1200 by 630 pixels", () => {
  const png = fs.readFileSync("assets/images/og-profile.png");
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test("configured base URL is used consistently in metadata", () => {
  const html = renderPage({ page: pages[0], lang: "en", model: createSiteModel(siteData), buildVersion: "test", config: { baseUrl: "https://example.test" } });
  assert.match(html, /https:\/\/example\.test\/assets\/images\/og-profile\.png/);
  assert.match(html, /https:\/\/example\.test\/#person/);
  assert.doesNotMatch(html, /disk-hayashi\.github\.io/);
});

function decodeHtml(value) {
  return value.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function schemas(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)].map(([, json]) => JSON.parse(json));
}

test("localized home search metadata reflects the public identity, affiliations and focus areas", () => {
  const profile = siteData.profile;
  for (const lang of ["en", "ja"]) {
    const html = fs.readFileSync(lang === "en" ? "index.html" : "ja/index.html", "utf8");
    const title = decodeHtml(html.match(/<title>([^<]*)<\/title>/)[1]);
    const description = decodeHtml(html.match(/<meta name="description" content="([^"]*)">/)[1]);
    assert.ok(title.startsWith(profile.name[lang]));
    assert.ok(title.includes("AI"));
    assert.ok(description.includes(profile.name[lang]));
    for (const affiliation of profile.affiliations) {
      assert.ok(title.includes(affiliation.shortName[lang]));
      assert.ok(description.includes(affiliation.shortName[lang]));
    }
    for (const focusArea of lang === "en" ? profile.focusAreas : profile.focusAreasJa) {
      assert.ok(description.includes(focusArea));
    }
    assert.equal(decodeHtml(html.match(/<meta property="og:title" content="([^"]*)">/)[1]), title);
    assert.equal(decodeHtml(html.match(/<meta property="og:description" content="([^"]*)">/)[1]), description);
    assert.equal(decodeHtml(html.match(/<meta name="twitter:title" content="([^"]*)">/)[1]), title);
    assert.equal(decodeHtml(html.match(/<meta name="twitter:description" content="([^"]*)">/)[1]), description);
    const [page] = schemas(html);
    assert.equal(page.name, title);
    assert.equal(page.description, description);
  }
});

test("all pages have distinct titles, reciprocal language URLs and stable researcher identifiers", () => {
  const { baseUrl } = require("../site.config.js");
  const profile = siteData.profile;
  const titles = new Set();
  for (const page of pages) {
    for (const lang of ["en", "ja"]) {
      const url = baseUrl + page.path[lang];
      const file = page.path[lang].slice(1) + "index.html";
      const html = fs.readFileSync(file, "utf8");
      titles.add(html.match(/<title>([^<]*)<\/title>/)[1]);
      assert.ok(html.includes('<link rel="canonical" href="' + url + '">'));
      for (const alternate of ["ja", "en"]) {
        assert.ok(html.includes('<link rel="alternate" hreflang="' + alternate + '" href="' + baseUrl + page.path[alternate] + '">'));
      }
      assert.match(html, /<meta name="robots" content="index, follow, max-image-preview:large">/);
      const [webpage, website] = schemas(html);
      const isHome = page.key === "home";
      const person = isHome ? webpage.mainEntity : webpage.about;
      assert.equal(webpage["@type"], isHome ? "ProfilePage" : "WebPage");
      assert.equal(webpage["@id"], url + "#webpage");
      assert.equal(webpage.url, url);
      assert.equal(webpage.inLanguage, lang);
      assert.equal(webpage.isPartOf["@id"], baseUrl + "/#website");
      assert.equal(person["@type"], "Person");
      assert.equal(person["@id"], baseUrl + "/#person");
      assert.equal(person.name, profile.name[lang]);
      assert.equal(person.alternateName, profile.name[lang === "en" ? "ja" : "en"]);
      assert.equal(person.url, baseUrl + "/");
      assert.equal(person.description, profile.researchSummary[lang]);
      assert.deepEqual(person.knowsAbout, lang === "en" ? profile.focusAreas : profile.focusAreasJa);
      assert.deepEqual(person.sameAs, profile.links.map(link => link.url));
      assert.deepEqual(person.affiliation, profile.affiliations.map(item => ({ "@type": item.schemaType, name: item.schemaName })));
      if (page.path[lang] === "/") {
        assert.equal(website["@type"], "WebSite");
        assert.equal(website["@id"], webpage.isPartOf["@id"]);
        assert.equal(website.url, baseUrl + "/");
        assert.equal(website.name, profile.name.en);
        assert.equal(website.alternateName, profile.name.ja);
        assert.deepEqual(website.inLanguage, ["en", "ja"]);
      } else {
        assert.equal(website, undefined);
      }
      assert.match(html, /<link rel="icon" type="image\/png" sizes="96x96" href="\/assets\/images\/favicon\.png">/);
    }
  }
  assert.equal(titles.size, pages.length * 2);
});

test("search favicon is a square 96 by 96 PNG", () => {
  const png = fs.readFileSync("assets/images/favicon.png");
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.equal(png.readUInt32BE(16), 96);
  assert.equal(png.readUInt32BE(20), 96);
});

test("localized search terms and affiliation short names must be maintained together", () => {
  const missingFocus = structuredClone(siteData);
  missingFocus.profile.focusAreasJa.pop();
  assert.throws(() => createSiteModel(missingFocus), /focusAreasJa/);
  const missingAffiliation = structuredClone(siteData);
  delete missingAffiliation.profile.affiliations[0].shortName.ja;
  assert.throws(() => createSiteModel(missingAffiliation), /shortName.ja/);
});
