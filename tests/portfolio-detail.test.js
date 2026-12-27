const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const siteData = require("../data/site.data.js");
const { createSiteModel, validateSiteData } = require("../lib/site-model.js");
const { pages, renderPage } = require("../lib/render.js");

function html(route, lang) {
  return fs.readFileSync((lang === "ja" ? "ja/" : "") + (route ? route + "/" : "") + "index.html", "utf8");
}

test("product records explain distinct contributions and reference existing patents in both directions", () => {
  for (const lang of ["ja", "en"]) {
    const products = html("projects", lang);
    const patents = html("patents", lang);
    const prefix = lang === "ja" ? "/ja" : "";
    for (const item of siteData.topProductCards) {
      const pubNo = item.adoptedPatent.publicationNumber;
      const anchor = "patent-jp-" + pubNo.replace(/^特開/, "");
      const source = siteData.patents.find(p => p.publicationNumber === pubNo);
      assert.ok(products.includes('id="product-' + item.id + '"'));
      assert.ok(products.includes(lang === "ja" ? item.jaResearch : item.enResearch));
      assert.ok(products.includes(lang === "ja" ? item.jaDeployment : item.enDeployment));
      assert.ok(products.includes('href="' + prefix + '/patents/#' + anchor + '"'));
      assert.ok(products.includes('href="' + source.url + '"'));
      assert.ok(patents.includes('id="' + anchor + '"'));
      assert.ok(patents.includes('href="' + prefix + '/projects/#product-' + item.id + '"'));
    }
    assert.ok(products.includes(lang === "ja" ? "公式情報" : "Official Sources"));
    assert.ok(products.includes(lang === "ja" ? "メディア掲載" : "Media Coverage"));
    assert.doesNotMatch(products, /研究成果を製品機能に採用|Research integrated into a commercial product/);
  }
});

test("portfolio references must target existing records and source classifications are validated", () => {
  const edited = structuredClone(siteData);
  edited.topProductCards[0].adoptedPatent.publicationNumber = "特開2020-000000";
  assert.throws(() => validateSiteData(edited), /must reference a product-used patent/);
  const invalidSource = structuredClone(siteData);
  invalidSource.topProductCards[0].links.en[0].kind = "unknown";
  assert.throws(() => validateSiteData(invalidSource), /kind must be official or media/);
  const invalidFeatured = structuredClone(siteData);
  invalidFeatured.profile.featuredPublicationId = "missing";
  assert.throws(() => validateSiteData(invalidFeatured), /must reference an existing publication/);
  delete invalidFeatured.profile.featuredPublicationId;
  const rendered = renderPage({page:pages[0],lang:"ja",model:createSiteModel(invalidFeatured),buildVersion:"test"});
  assert.doesNotMatch(rendered,/id="featured-publication"/);
});

test("patents retain counts, readable JP numbers, and overseas family filters", () => {
  const model = createSiteModel(siteData);
  for (const lang of ["ja", "en"]) {
    const patents = html("patents", lang);
    assert.ok(patents.includes(lang === "ja" ? `主発明${model.stats.domesticPrimaryPatents}件` : `Lead inventor on ${model.stats.domesticPrimaryPatents} listed Japanese filings`));
    const cards = [...patents.matchAll(/<article class="patent-card" data-patent-card[^>]*data-status="([^"]*)"/g)];
    assert.equal(cards.length, 10);
    assert.equal(cards.filter(x => x[1].split(" ").includes("overseas")).length, 3);
    assert.equal(cards.filter(x => x[1].split(" ").includes("overseas-registered")).length, 1);
    assert.ok(patents.includes('value="overseas"'));
    assert.ok(patents.includes('value="overseas-registered"'));
    assert.ok(patents.includes('CN117716436B'));
  }
  assert.ok(html("patents", "en").includes("JP 2026-184062"));
  assert.ok(html("patents", "en").includes("JP 7972097"));
  assert.doesNotMatch(html("patents", "en"), />P2026184062</);
});

test("current research is directly linked from overview; listed author and peer-reviewed totals are derived", () => {
  for (const lang of ["ja", "en"]) {
    const home = html("", lang);
    const publications = html("publications", lang);
    const prefix = lang === "ja" ? "/ja" : "";
    assert.ok(home.includes('href="' + prefix + '/publications/#publication-acfi-detr-2026"'));
    assert.ok(publications.includes('id="publication-acfi-detr-2026"'));
    assert.ok(publications.includes(lang === "ja" ? "筆頭著者 9件・査読論文 3件" : "9 first-author works · 3 peer-reviewed papers"));
    assert.match(home, /aria-label="Google Scholar">Google Scholar<\/a>/);
    assert.match(home, /aria-label="LinkedIn">LinkedIn<\/a>/);
  }
});

test("career retains affiliation without an added job-title label, verifiable credential and award links policy", () => {
  for (const lang of ["ja", "en"]) {
    const career = html("career", lang);
    assert.ok(!career.includes(lang === "ja" ? 'timeline-affiliation-sub">研究員<' : 'timeline-affiliation-sub">Researcher<'));
    const home = html("", lang);
    assert.ok(!home.includes(lang === "ja" ? 'hero-brand-detail">研究員<' : 'hero-brand-detail">Researcher<'));
    assert.ok(career.includes(lang === "ja" ? "デジタル認証情報を確認" : "View Digital Credential"));
    assert.ok(career.includes(siteData.certifications[lang][0].url));
    assert.doesNotMatch(career, /ieice\.org\/iss\/et\/awards/);
  }
});

test("all ten pages have one H1 and existing internal links resolve", () => {
  for (const lang of ["ja", "en"]) {
    for (const route of ["", "publications", "projects", "patents", "career"]) {
      assert.equal([...html(route, lang).matchAll(/<h1\b/g)].length, 1, `${lang}/${route || "home"}`);
    }
  }
});

test("patent client search accepts spaced or compact English numbers and overseas filters", () => {
  const cards = [
    {dataset:{query:"特開2026-184062 jp 2026-184062",status:"primary product"},hidden:false},
    {dataset:{query:"特開2023-057695 jp 2023-057695",status:"primary registered overseas overseas-registered"},hidden:false},
    {dataset:{query:"特開2024-170218 jp 2024-170218",status:"overseas"},hidden:false}
  ];
  const controls = { search:{value:"",addEventListener(_,fn){this.run=fn;}}, type:{value:"",addEventListener(_,fn){this.run=fn;}}, status:{} };
  const document = { readyState:"complete",documentElement:{lang:"en"},getElementById(id){return {"patent-search":controls.search,"type-filter":controls.type,"patent-filter-status":controls.status}[id]},querySelectorAll(selector){return selector==="[data-patent-card]"?cards:[];} };
  vm.runInNewContext(fs.readFileSync("assets/js/site.js","utf8"),{document});
  controls.search.value="JP2026184062";
  controls.search.run();
  assert.deepEqual(cards.map(c=>!c.hidden),[true,false,false]);
  controls.search.value="";
  controls.type.value="overseas";
  controls.type.run();
  assert.deepEqual(cards.map(c=>!c.hidden),[false,true,true]);
  controls.type.value="overseas-registered";
  controls.type.run();
  assert.deepEqual(cards.map(c=>!c.hidden),[false,true,false]);
});
