const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const siteData = require("../data/site.data.js");
const { createSiteModel, validateSiteData } = require("../lib/site-model.js");
const { pages, renderPage } = require("../lib/render.js");

const ORCID = "https://orcid.org/0009-0002-1538-2171";
const MI_URL = "https://www.hitachi.co.jp/rd/careers/lab/ai/02.html";

function render(key, lang, data = siteData) {
  return renderPage({
    page: pages.find((page) => page.key === key),
    lang,
    model: createSiteModel(data),
    buildVersion: "test"
  });
}

test("both generated home pages include one accessible ORCID link and retain the previous links", () => {
  for (const file of ["index.html", "ja/index.html"]) {
    const html = fs.readFileSync(file, "utf8");
    const links = html.match(/<div id="profile-links" class="hero-links">([\s\S]*?)<\/div>/)[1];
    assert.equal([...links.matchAll(/<a\b/g)].length, 3, file);
    assert.ok(links.includes('href="' + ORCID + '"'));
    assert.match(links, /aria-label="ORCID iD">ORCID iD<\/a>/);
    assert.match(links, /aria-label="LinkedIn"/);
    assert.match(links, /aria-label="Google Scholar"/);
    assert.match(links, /rel="me noopener noreferrer"/);
  }
});

test("all ten pages derive Person.sameAs from the same canonical profile links", () => {
  for (const page of pages) {
    for (const lang of ["ja", "en"]) {
      const file = page.path[lang] === "/" ? "index.html" : page.path[lang].slice(1) + "index.html";
      const html = fs.readFileSync(file, "utf8");
      const structured = JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)<\/script>/)[1]);
      const person = structured.mainEntity || structured.about;
      assert.deepEqual(person.sameAs, siteData.profile.links.map((link) => link.url));
      assert.equal(person.sameAs.filter((url) => url === ORCID).length, 1);
      assert.equal(person.affiliation.length, 2);
    }
  }
});

test("both award pages match ORCID award names and actual award months and retain only the MI evidence link", () => {
  const expected = {
    ja: [
      ["令和5年度MI研究奨励賞", "2024年6月", MI_URL, "医用画像研究会（MI）"],
      ["平成30年度ET研究奨励賞", "2019年11月", null, "教育工学研究会（ET）"]
    ],
    en: [
      ["FY2023 Medical Imaging Research Encouragement Award", "June 2024", MI_URL, "Technical Committee on Medical Imaging"],
      ["FY2018 Educational Technology Research Encouragement Award", "Nov. 2019", null, "Technical Committee on Educational Technology"]
    ]
  };
  for (const lang of ["ja", "en"]) {
    const html = fs.readFileSync(lang === "ja" ? "ja/career/index.html" : "career/index.html", "utf8");
    const cards = [...html.matchAll(/<article class="award-item compact">[\s\S]*?<\/article>/g)].map(([card]) => card);
    assert.equal(cards.length, 3);
    assert.ok(cards[0].includes(lang === "ja" ? "若手発明者トップ50" : "Top 50 Young Inventors"));
    assert.doesNotMatch(cards[0], /class="award-links"/);
    for (const [title, month, url, committee] of expected[lang]) {
      const card = cards.find((item) => item.includes(title));
      assert.ok(card, title);
      assert.ok(card.includes(month), month);
      assert.ok(card.includes(committee), committee);
      if (url) {
        assert.ok(card.includes('href="' + url + '"'), url);
        assert.match(card, /target="_blank" rel="noopener noreferrer"/);
      } else {
        assert.doesNotMatch(card, /<a\b|class="award-links"/);
      }
    }
    assert.match(cards[1], /class="award-note"/);
  }
});

test("affiliation details are consistent across the home and career pages", () => {
  for (const lang of ["ja", "en"]) {
    const expected = lang === "ja" ? "大学院人間・環境学研究科" : "Graduate School of Human and Environmental Studies";
    for (const key of ["home", "career"]) {
      const html = render(key, lang);
      assert.ok(html.includes(expected));
      assert.ok(html.includes(lang === "ja" ? "2026.04–現在" : "2026.04–Present"));
    }
    const career = render("career", lang);
    assert.ok(career.indexOf('class="timeline-year">2026.04') < career.indexOf('class="timeline-year">2020.04'));
  }
});

test("profile URLs and award source URLs must be valid HTTPS URLs", () => {
  const invalidProfile = structuredClone(siteData);
  invalidProfile.profile.links[0].url = "javascript:alert(1)";
  assert.throws(() => validateSiteData(invalidProfile), /profile\.links\[0\]\.url must be an absolute HTTPS URL/);
  const duplicateProfile = structuredClone(siteData);
  duplicateProfile.profile.links.push(duplicateProfile.profile.links[0]);
  assert.throws(() => validateSiteData(duplicateProfile), /must not duplicate/);
  const invalidAward = structuredClone(siteData);
  invalidAward.awards[1].source.url = "not-a-url";
  assert.throws(() => validateSiteData(invalidAward), /awards\[1\]\.source\.url must be an absolute HTTPS URL/);
});

test("rendered content escapes source attributes and preserves literal dollar expressions", () => {
  const edited = structuredClone(siteData);
  edited.awards[1].jaNote = '<test> $1 $&';
  edited.awards[1].source.jaLabel = 'Source & "quoted"';
  edited.awards[1].source.url = "https://example.test/?a=1&b=2";
  const html = render("career", "ja", edited);
  assert.ok(html.includes("&lt;test&gt; $1 $&amp;"));
  assert.ok(html.includes("Source &amp; &quot;quoted&quot;"));
  assert.ok(html.includes('href="https://example.test/?a=1&amp;b=2"'));
});

test("legacy research-impact import reuses the canonical research-projects data", () => {
  assert.equal(require("../data/research-impact.data.js"), siteData.researchProjects);
  assert.ok(siteData.researchProjects[0].enHighlights.some((text) => text.includes(siteData.awards[1].enTitle)));
});
