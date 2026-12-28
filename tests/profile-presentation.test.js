const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { localizedUrl } = require("../lib/localized-links.js");
const siteData = require("../data/site.data.js");
const { createSiteModel, validateSiteData } = require("../lib/site-model.js");
const { pages, renderPage } = require("../lib/render.js");

const expectedNav = {
  ja: ["概要", "研究発表", "製品化", "特許", "経歴"],
  en: ["Overview", "Publications", "Product Deployments", "Patents", "Career"]
};
const expectedRoutes = {
  ja: ["/ja/", "/ja/publications/", "/ja/projects/", "/ja/patents/", "/ja/career/"],
  en: ["/", "/publications/", "/projects/", "/patents/", "/career/"]
};

function generated(route) {
  return fs.readFileSync(route.slice(1) + "index.html", "utf8");
}
function render(key, lang, data = siteData) {
  return renderPage({ page: pages.find(page => page.key === key), lang, model: createSiteModel(data), buildVersion: "test" });
}

test("all ten pages prioritize research publications and preserve the existing route URLs", () => {
  for (const lang of ["ja", "en"]) {
    for (const route of expectedRoutes[lang]) {
      const html = generated(route);
      const nav = html.match(/<nav class="nav"[^>]*>([\s\S]*?)<span class="lang-tabs"/)[1];
      const links = [...nav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
      assert.deepEqual(links.map(link => link[1]), expectedRoutes[lang], route);
      assert.deepEqual(links.map(link => link[2]), expectedNav[lang], route);
      assert.doesNotMatch(html, /社会実装|Real-World Impact|id="societies"|id="society-list"|所属学会|\bSocieties\b/, route);
    }
  }
});

test("both overview pages use the academic-first highlight order and maintain the six totals", () => {
  const model = createSiteModel(siteData);
  const counts = [model.stats.researchOutputs, model.stats.reviewedPapers, model.stats.awards, model.stats.productized, model.stats.patentApplications, model.stats.homepageRegisteredPatents];
  const ids = ["research-output", "reviewed-paper", "awards", "productized", "patents", "registered"];
  for (const lang of ["ja", "en"]) {
    const html = generated(lang === "ja" ? "/ja/" : "/");
    const stats = [...html.matchAll(/<span class="stat-number" id="stat-([^"]+)-number">(\d+)<\/span>/g)];
    assert.deepEqual(stats.map(stat => stat[1]), ids);
    assert.deepEqual(stats.map(stat => Number(stat[2])), counts);
  }
});

test("current research statement is maintained in the profile data and safely rendered in both languages", () => {
  for (const lang of ["ja", "en"]) {
    const html = generated(lang === "ja" ? "/ja/" : "/");
    assert.ok(html.includes('<p id="research-summary" class="lead">' + siteData.profile.researchSummary[lang] + '</p>'));
    assert.doesNotMatch(render("career", lang), /id="research-summary"/);
  }
  const edited = structuredClone(siteData);
  edited.profile.researchSummary.en = "Research <focus> & test $1";
  assert.match(render("home", "en", edited), /Research &lt;focus&gt; &amp; test \$1/);
  edited.profile.researchSummary.ja = "";
  assert.throws(() => validateSiteData(edited), /profile\.researchSummary\.ja must be a non-empty string/);
});

test("product deployment headings and metadata follow the new terminology while retaining both records and links", () => {
  for (const lang of ["ja", "en"]) {
    const html = generated(lang === "ja" ? "/ja/projects/" : "/projects/");
    const name = lang === "ja" ? "製品化" : "Product Deployments";
    assert.ok(html.includes('<h2><span>' + name + '</span></h2>'));
    assert.ok(html.includes('<title>' + name + ' |'));
    assert.equal([...html.matchAll(/<article class="product-hero-card /g)].length, siteData.topProductCards.length);
    for (const item of siteData.topProductCards) {
      const patent = siteData.patents.find(p => p.publicationNumber === item.adoptedPatent.publicationNumber);
      for (const link of [...item.links, patent]) {
        const url = localizedUrl(link, lang);
        assert.ok(html.includes('href="' + url + '"'), url);
      }
    }
  }
});

test("societies are kept in source data but omitted from career pages and metadata; awards and certification stay visible", () => {
  assert.ok(siteData.societies.length > 0);
  for (const lang of ["ja", "en"]) {
    const html = generated(lang === "ja" ? "/ja/career/" : "/career/");
    assert.ok(html.includes('id="awards"'));
    assert.ok(html.includes('id="career"'));
    assert.ok(html.includes('id="certifications"'));
    for (const society of siteData.societies) {
      assert.ok(!html.includes(lang === "ja" ? society.jaTitle + '</div>' : society.enTitle + '</div>'));
    }
  }
});

test("patent scope explains domestic and overseas grants using the same derived statistics", () => {
  const model = createSiteModel(siteData);
  const domestic = model.stats.domesticRegisteredPatents;
  const overseas = model.stats.overseasRegisteredPatents;
  const ja = generated("/ja/patents/");
  const en = generated("/patents/");
  assert.ok(ja.includes(`登録特許の内訳：国内${domestic}件・海外${overseas}件。`));
  assert.ok(en.includes(`Grants: ${domestic} in Japan, ${overseas} overseas.`));
  for (const html of [ja, en]) assert.ok(html.includes('<strong>' + (domestic + overseas) + '</strong>'));
});
