const fs = require("node:fs");
const path = require("node:path");
const { localizedUrl } = require("./localized-links.js");

const ROOT = path.resolve(__dirname, "..");
const pages = [
  { key: "home", path: { en: "/", ja: "/ja/" }, title: { en: "Daisuke Hayashi", ja: "林 大介" }, desc: { en: "Official profile of Daisuke Hayashi. Research and development at Kyoto University and Hitachi, with publications, patents, and product deployments.", ja: "林大介のプロフィールサイト。京都大学・日立製作所での研究開発、研究発表、特許、製品化を掲載。" } },
  { key: "publications", path: { en: "/publications/", ja: "/ja/publications/" }, title: { en: "Publications | Papers and Conference Presentations | Daisuke Hayashi", ja: "研究発表 | 査読論文・学会発表 | 林 大介" }, desc: { en: "Academic publications and conference presentations by Daisuke Hayashi, including journal papers, international conferences, and domestic conferences.", ja: "林大介の論文・学会発表一覧。ジャーナル論文、国際会議論文、国内会議発表を掲載。" } },
  { key: "projects", path: { en: "/projects/", ja: "/ja/projects/" }, title: { en: "Product Deployments | Daisuke Hayashi", ja: "製品化 | 林 大介" }, desc: { en: "Product deployments of AI research and patented technologies by Daisuke Hayashi.", ja: "林大介の製品化実績。実製品に搭載されたAI技術や採用特許を掲載。" } },
  { key: "patents", path: { en: "/patents/", ja: "/ja/patents/" }, title: { en: "Patents | AI and Image Processing Intellectual Property | Daisuke Hayashi", ja: "特許 | AI・画像処理関連の知的財産 | 林 大介" }, desc: { en: "Patent portfolio by Daisuke Hayashi, including AI, image processing, storage, authentication, and product-applied inventions.", ja: "林大介の特許一覧。AI、画像処理、収納、認証、採用特許などの知的財産を掲載。" } },
  { key: "career", path: { en: "/career/", ja: "/ja/career/" }, title: { en: "Career | Education, Awards and Certifications | Daisuke Hayashi", ja: "経歴 | 職歴・学歴・受賞・資格 | 林 大介" }, desc: { en: "Career, education, awards, and certifications of Daisuke Hayashi.", ja: "林大介の職歴・学歴、受賞・表彰、資格を掲載。" } },
];

const pageSections = {
  home: ["hero", "highlights"],
  projects: ["top-products"],
  publications: ["publications"],
  patents: ["patents"],
  career: ["awards", "career", "certifications"],
};

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), "utf8");
}

function esc(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

function tag(type, text) {
  return `<span class="tag ${esc(type)}">${esc(text)}</span>`;
}

function highlightName(authors) {
  let html = esc(authors || "");
  for (const pattern of [/Daisuke Hayashi/g, /D\. Hayashi/g, /林 大介/g, /林　大介/g, /林大介/g]) {
    html = html.replace(pattern, (match) => `<span class="name-strong">${match}</span>`);
  }
  return html;
}

function patentNumberToEnglish(value) {
  if (!value) return "-";
  return /^(特願|特開|特許)/.test(String(value)) ? String(value).replace(/^(特願|特開|特許)/, "JP ") : value;
}

function localizeMarkup(html, lang) {
  const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  const stack = [];
  let output = "";
  let cursor = 0;
  const tokenPattern = /<\/?([a-zA-Z][\w-]*)(?:\s[^>]*?)?>/g;
  let match;

  while ((match = tokenPattern.exec(html))) {
    const inheritedSkip = stack.some((entry) => entry.skip);
    if (!inheritedSkip) output += html.slice(cursor, match.index);
    const token = match[0];
    const name = match[1].toLowerCase();
    const closing = token.startsWith("</");

    if (closing) {
      const entry = stack.pop();
      if (entry && !entry.skip && !stack.some((item) => item.skip)) output += token;
    } else {
      const language = token.match(/data-lang(?:-block)?="(ja|en)"/)?.[1];
      const skip = inheritedSkip || Boolean(language && language !== lang);
      const cleaned = language ? token.replace(/\s*data-lang(?:-block)?="(?:ja|en)"/, "") : token;
      if (!skip) output += cleaned;
      if (!voidTags.has(name) && !token.endsWith("/>")) stack.push({ name, skip });
    }
    cursor = tokenPattern.lastIndex;
  }
  if (!stack.some((entry) => entry.skip)) output += html.slice(cursor);
  return output;
}

function renderNav(page, lang) {
  const labels = lang === "ja"
    ? { home: "概要", projects: "製品化", publications: "研究発表", patents: "特許", career: "経歴" }
    : { home: "Overview", projects: "Product Deployments", publications: "Publications", patents: "Patents", career: "Career" };
  const links = pages.map((item) => `<a href="${item.path[lang]}"${item.key === page.key ? ' class="active" aria-current="page"' : ""}>${labels[item.key]}</a>`).join("\n");
  const counterpart = pages.find((item) => item.key === page.key);
  return `<nav class="nav" aria-label="${lang === "ja" ? "主要ナビゲーション" : "Primary navigation"}">
${links}
<span class="lang-tabs" aria-label="Language"><a href="${counterpart.path.ja}" class="lang-tab${lang === "ja" ? " active" : ""}" lang="ja">JA</a><a href="${counterpart.path.en}" class="lang-tab${lang === "en" ? " active" : ""}" lang="en">EN</a></span>
</nav>`;
}

function renderPublicationSummary(model, lang) {
  const journals = model.publications.journals.length;
  const international = model.publications.international.length;
  const total = Object.values(model.publications).flat().length;
  const items = lang === "ja"
    ? [[total, "研究発表"], [journals, "ジャーナル論文"], [international, "国際会議論文"]]
    : [[total, "Research Outputs"], [journals, "Journal Paper" + (journals === 1 ? "" : "s")], [international, "International Conference Papers"]];
  return items.map(([count, label]) => `<div class="publication-summary-item"><span class="summary-label">${label}</span><div class="summary-count"><strong>${count}</strong>${lang === "ja" ? `<span class="summary-unit">件</span>` : ""}</div></div>`).join("");
}

function renderPublicationItems(items, lang, includeReviewed = true) {
  return items.map((item) => {
    const title = lang === "ja" ? item.jaTitle : item.enTitle;
    const meta = lang === "ja" ? item.jaMeta : item.enMeta;
    const authors = lang === "ja" ? (item.authorsJa || item.authors) : (item.authorsEn || item.authors);
    const titleHtml = esc(title);
    const publicationLinks = (item.publicationLinks || []).map((link) => {
      const url = localizedUrl(link, lang);
      return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(link.label)}</a>` : "";
    }).filter(Boolean).join("");
    const labels = (item.labels || []).map((label) => {
      if (label === "award") return tag("award", lang === "ja" ? "受賞" : "Award");
      if (label === "first") return tag("author", lang === "ja" ? "筆頭著者" : "First Author");
      if (label === "reviewed" && includeReviewed) return tag("reviewed", lang === "ja" ? "査読有" : "Peer-Reviewed");
      return "";
    }).join("");
    return `<article class="pub-item"${item.id ? ` id="publication-${esc(item.id)}"` : ""}><div class="pub-main"><div class="pub-title">${titleHtml}</div><div class="pub-authors">${highlightName(authors)}</div>${labels ? `<div class="pub-tags">${labels}</div>` : ""}</div><div class="pub-meta">${esc(meta)}</div>${publicationLinks ? `<div class="pub-links" aria-label="${lang === "ja" ? "掲載・公開先" : "Publication links"}">${publicationLinks}</div>` : ""}</article>`;
  }).join("\n");
}

function patentAnchor(publicationNumber) {
  return `patent-jp-${publicationNumber.replace(/^特開/, "")}`;
}

function portfolioPath(lang, route, id) {
  return `${lang === "ja" ? "/ja" : ""}/${route}/#${id}`;
}

function renderProductItems(items, patents, lang) {
  const ja = lang === "ja";
  const externalLink = (link) => `<a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.title)}</a>`;
  return items.map((item, index) => {
    const patent = patents.find(p => p.publicationNumber === item.adoptedPatent?.publicationNumber);
    const patentRef = patent ? `<div class="product-patent-reference"><strong>${ja ? "採用特許" : "Patent Used in Product"}</strong><div class="product-impact-links"><a href="${portfolioPath(lang, "patents", patentAnchor(patent.publicationNumber))}">${esc(item.adoptedPatent[lang])} · ${ja ? "特許詳細" : "Patent details"}</a>${externalLink({ url: patent.url, title: "J-PlatPat" })}</div></div>` : "";
    const sourceGroups = [["official", ja ? "公式情報" : "Official Sources"], ["media", ja ? "メディア掲載" : "Media Coverage"]].map(([kind, label]) => {
      const sources = item.links.filter(link => link.kind === kind).map(link => ({ title: link.title[lang], url: localizedUrl(link, lang) }));
      return sources.length ? `<div class="product-reference-group"><strong>${label}</strong><div class="product-impact-links">${sources.map(externalLink).join("")}</div></div>` : "";
    }).join("");
    return `<article class="product-hero-card product-impact-card ${index === 0 ? "featured" : ""}" id="product-${esc(item.id)}"><div class="product-impact-head"><h3 class="product-hero-title">${esc(ja ? item.jaTitle : item.enTitle)}</h3><div class="product-impact-date">${esc(ja ? item.jaDate : item.enDate)}</div></div>${item.leader ? `<div class="patent-tags product-impact-tags">${tag("primary", ja ? "テーマリーダー" : "Theme Leader")}</div>` : ""}<dl class="product-contributions"><div><dt>${ja ? "研究開発内容" : "Research &amp; Development"}</dt><dd>${esc(ja ? item.jaResearch : item.enResearch)}</dd></div><div><dt>${ja ? "製品への適用" : "Product Deployment"}</dt><dd>${esc(ja ? item.jaDeployment : item.enDeployment)}</dd></div></dl>${patentRef}<div class="product-references">${sourceGroups}</div></article>`;
  }).join("\n");
}

function renderResearchItems(items, lang) {
  return items.map((item) => {
    const labels = (item.labels || []).map((label) => tag(label.type, lang === "ja" ? label.ja : label.en)).join("");
    const highlights = lang === "ja" ? item.jaHighlights : item.enHighlights;
    const figure = item.figure ? `<figure class="research-figure"><img src="${esc(item.figure.src)}" alt="${esc(lang === "ja" ? item.figure.altJa : item.figure.altEn)}" loading="lazy" decoding="async"><figcaption>${esc(lang === "ja" ? item.figure.captionJa : item.figure.captionEn)}</figcaption></figure>` : "";
    return `<article class="research-impact-card"><div class="research-impact-head"><h3>${esc(lang === "ja" ? item.jaTitle : item.enTitle)}</h3><span>${esc(lang === "ja" ? item.periodJa : item.periodEn)}</span></div>${labels ? `<div class="tags">${labels}</div>` : ""}<p class="research-impact-desc">${esc(lang === "ja" ? item.jaDescription : item.enDescription).replace(/\n/g, "<br>")}</p>${highlights?.length ? `<ul class="research-bullets">${highlights.map((point) => `<li>${esc(point)}</li>`).join("")}</ul>` : ""}${figure}</article>`;
  }).join("\n");
}

function renderPatentCard(item, products, lang) {
  const ja = lang === "ja";
  const title = ja ? item.jaTitle : item.enTitle;
  const authors = ja ? item.authorsJa : item.authorsEn;
  const isChinaGranted = (item.patentFamily || []).some((family) => family.isRegistered && (family.country === "中国" || family.countryEn === "China"));
  const labels = [item.isProductUsed ? tag("product", ja ? "採用特許" : "Used in Product") : "", item.isRegistered ? tag("registered", ja ? "登録特許" : "Registered Patent") : "", item.isPrimary ? tag("primary", ja ? "主発明" : "Lead Inventor") : "", isChinaGranted ? tag("china-granted", ja ? "中国登録" : "Granted in China") : ""].join("");
  const value = (jp, en) => esc(ja ? (jp || "-") : (en || "-"));
  const number = (raw) => esc(ja ? (raw || "-") : patentNumberToEnglish(raw));
  const textBlob = [item.jaTitle, item.enTitle, item.authorsJa, item.authorsEn, item.filingNumber, item.publicationNumber, item.registrationNumber, ...[item.filingNumber, item.publicationNumber, item.registrationNumber].map(patentNumberToEnglish), item.country, item.countryEn, ...(item.patentFamily || []).flatMap((family) => Object.values(family))].join(" ").toLowerCase();
  const statuses = [item.isPrimary && "primary", item.isRegistered && "registered", item.isProductUsed && "product", item.patentFamily?.length && "overseas", item.patentFamily?.some(family => family.isRegistered) && "overseas-registered"].filter(Boolean).join(" ");
  const titleHtml = item.url ? `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>` : esc(title);
  const families = (item.patentFamily || []).map((family) => {
    const country = ja ? family.country : family.countryEn;
    const familyTitle = ja ? family.jaTitle : family.enTitle;
    const filing = ja ? family.filingNumber : patentNumberToEnglish(family.filingNumber);
    const grant = family.isRegistered
      ? ` · ${ja ? "登録番号" : "Patent No."}: ${family.registrationNumber} · ${ja ? "登録日" : "Granted"}: ${ja ? family.registrationDate : family.registrationDateEn}`
      : "";
    const status = family.isRegistered ? (ja ? "中国登録特許" : "Granted in China") : country;
    const publication = family.publicationNumber ? ` · ${ja ? "公報番号" : "Publication No."}: ${family.publicationNumber}` : "";
    const familyText = `${status}: ${familyTitle} · ${ja ? "出願番号" : "Application No."}: ${filing}${publication}${grant}`;
    return family.url ? `<div><a href="${esc(family.url)}" target="_blank" rel="noopener noreferrer">${esc(familyText)}</a></div>` : `<div>${esc(familyText)}</div>`;
  }).join("");

  const fields = item.isRegistered
    ? (ja
      ? [["出願番号", number(item.filingNumber)], ["公開番号", number(item.publicationNumber)], ["登録番号", number(item.registrationNumber)], ["登録日", value(item.registrationDate, item.registrationDateEn)]]
      : [["Application No.", number(item.filingNumber)], ["Publication No.", number(item.publicationNumber)], ["Patent No.", number(item.registrationNumber)], ["Registration Date", value(item.registrationDate, item.registrationDateEn)]])
    : (ja
      ? [["出願番号", number(item.filingNumber)], ["公開番号", number(item.publicationNumber)], ["出願日", value(item.filingDate, item.filingDateEn)], ["公開日", value(item.publicationDate, item.publicationDateEn)]]
      : [["Application No.", number(item.filingNumber)], ["Publication No.", number(item.publicationNumber)], ["Filing Date", value(item.filingDate, item.filingDateEn)], ["Publication Date", value(item.publicationDate, item.publicationDateEn)]]);

  const secondary = item.isRegistered
    ? `${ja ? "出願日" : "Filing Date"}: ${value(item.filingDate, item.filingDateEn)} · ${ja ? "公開日" : "Publication Date"}: ${value(item.publicationDate, item.publicationDateEn)} · ${ja ? "出願国" : "Country"}: ${esc(ja ? item.country : item.countryEn)}`
    : `${ja ? "出願国" : "Country"}: ${esc(ja ? item.country : item.countryEn)}`;
  const related = products.filter(product => product.adoptedPatent?.publicationNumber === item.publicationNumber);
  const productLinks = related.length ? `<div class="patent-product-reference"><strong>${ja ? "製品化実績" : "Product Deployment"}:</strong> ${related.map(product => `<a href="${portfolioPath(lang, "projects", "product-" + product.id)}">${esc(ja ? product.jaTitle : product.enTitle)}</a>`).join(" · ")}</div>` : "";
  return `<article class="patent-card" data-patent-card id="${patentAnchor(item.publicationNumber)}" data-query="${esc(textBlob)}" data-country="${esc(item.country)}" data-status="${esc(statuses)}"><div class="patent-title">${titleHtml}</div><div class="patent-authors">${highlightName(authors)}</div>${labels ? `<div class="patent-tags">${labels}</div>` : ""}<div class="patent-meta-grid">${fields.map(([label, content]) => `<div class="patent-meta-item"><strong>${label}:</strong>${content}</div>`).join("")}</div><div class="patent-meta-secondary">${secondary}</div>${families ? `<div class="patent-family"><strong>${ja ? "パテントファミリー" : "Patent Family"}:</strong>${families}</div>` : ""}${productLinks}</article>`;
}

function renderPatentGroups(items, products, lang) {
  const groups = [[lang === "ja" ? "国内登録特許" : "Japanese Registered Patents", items.filter((item) => item.isRegistered)], [lang === "ja" ? "国内公開特許" : "Japanese Published Applications", items.filter((item) => !item.isRegistered)]];
  return groups.map(([title, patents]) => {
    const sorted = [...patents].sort((a, b) => Number(b.isProductUsed) - Number(a.isProductUsed) || String(b.filingDateISO).localeCompare(String(a.filingDateISO)));
    return `<div class="patent-section"><h3 class="group-title">${title} <span class="count-note" data-group-count>${lang === "ja" ? `(${patents.length}件)` : `(${patents.length})`}</span></h3><div class="patent-grid">${sorted.map((item) => renderPatentCard(item, products, lang)).join("\n")}</div><article class="patent-card patent-card-empty" hidden><div class="muted">${lang === "ja" ? "該当する特許がありません。" : "No patents found."}</div></article></div>`;
  }).join("\n");
}

function renderPatentSummary(model, lang) {
  const ja = lang === "ja";
  const items = [
    [model.stats.patentApplications, ja ? "特許出願" : "Patent Applications"],
    [model.stats.domesticApplications, ja ? "国内出願" : "Domestic Applications"],
    [model.stats.overseasApplications, ja ? "海外出願" : "Overseas Applications"],
    [model.stats.totalRegisteredPatents, ja ? "登録特許" : "Registered Patents"],
    [model.stats.adoptedPatents, ja ? "採用特許" : "Patents Used in Products"],
  ];
  return items.map(([count, label]) => `<div class="patent-summary-item"><span class="summary-label">${label}</span><div class="summary-count"><strong>${count}</strong>${ja ? `<span class="summary-unit">件</span>` : ""}</div></div>`).join("");
}

function renderProfileLinks(links) {
  return links.map((link) => `<a class="btn ${esc(link.className)}" href="${esc(link.url)}" target="_blank" rel="me noopener noreferrer" aria-label="${esc(link.ariaLabel)}">${esc(link.label)}</a>`).join("\n");
}

function affiliationPeriod(item, lang) {
  return `${esc(item.since)}–${lang === "ja" ? "現在" : "Present"}`;
}

function renderAffiliations(items, lang, career = false) {
  const ja = lang === "ja";
  return items.map((item) => {
    const title = esc(ja ? item.jaTitle : item.enTitle);
    const detail = esc((ja ? item.jaDetail : item.enDetail) || "");
    const period = affiliationPeriod(item, lang);
    if (career) {
      return `<div class="timeline-item"><div class="timeline-year">${period}</div><div class="timeline-title timeline-affiliation"><span class="timeline-affiliation-main">${title}</span>${detail ? `<span class="timeline-affiliation-sub">${detail}</span>` : ""}</div></div>`;
    }
    return `<div class="hero-brand-card"><div class="hero-brand-label">${esc(item.label)}</div><div class="hero-brand-title">${title}</div>${detail ? `<div class="hero-brand-detail">${detail}</div>` : ""}<div class="hero-brand-meta">${period}</div></div>`;
  }).join("\n");
}

function renderAwardItems(items, lang) {
  const ja = lang === "ja";
  return items.map((item) => {
    const note = ja ? item.jaNote : item.enNote;
    const source = item.source;
    const sourceLink = source ? `<div class="award-links"><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(ja ? source.jaLabel : source.enLabel)}</a></div>` : "";
    return `<article class="award-item compact"><div class="award-title">${esc(ja ? item.jaTitle : item.enTitle)}</div>${note ? `<div class="award-note">${esc(note)}</div>` : ""}<div class="award-meta">${esc(ja ? item.jaMeta : item.enMeta)}</div>${sourceLink}</article>`;
  }).join("\n");
}

function replaceEmptyContainer(html, id, content) {
  return html.replace(new RegExp(`<div id="${id}"([^>]*)><\\/div>`), (_, attributes) => `<div id="${id}"${attributes}>${content}</div>`);
}

function fillDynamicContent(html, model, lang) {
  const suffix = lang === "ja" ? "件" : "";
  const stats = {
    "stat-productized": model.stats.productized,
    "stat-awards": model.stats.awards,
    "stat-research-output": model.stats.researchOutputs,
    "stat-reviewed-paper": model.stats.reviewedPapers,
    "stat-patents": model.stats.patentApplications,
    "stat-registered": model.stats.homepageRegisteredPatents,
  };
  for (const [prefix, count] of Object.entries(stats)) {
    html = html.replace(new RegExp(`(<span class="stat-number" id="${prefix}-number">)0(<\\/span>)`), `$1${count}$2`);
    html = html.replace(new RegExp(`<span class="stat-suffix" id="${prefix}-suffix"><\\/span>`), `<span class="stat-suffix" id="${prefix}-suffix">${suffix}</span>`);
  }
  html = html.replace('<p id="research-summary" class="lead"></p>', () => `<p id="research-summary" class="lead">${esc(model.profile.researchSummary[lang])}</p>`);
  const featured = model.profile.featuredPublicationId ? Object.values(model.publications).flat().find(item => item.id === model.profile.featuredPublicationId) : null;
  html = html.replace('<p id="featured-publication" class="featured-publication"></p>', () => featured ? `<p id="featured-publication" class="featured-publication"><a href="${portfolioPath(lang, "publications", "publication-" + featured.id)}">${lang === "ja" ? "現在の研究に関する発表" : "Publication on Current Research"}: ${esc((lang === "ja" ? featured.jaTitle : featured.enTitle).split(/[：:]/)[0])} →</a></p>` : "");
  html = replaceEmptyContainer(html, "focus-areas", model.profile.focusAreas.map(area => `<span class="focus-chip">${esc(area)}</span>`).join(""));
  html = replaceEmptyContainer(html, "profile-links", renderProfileLinks(model.profile.links));
  html = replaceEmptyContainer(html, "hero-affiliations", renderAffiliations(model.profile.affiliations, lang));
  const careerAffiliations = [...model.profile.affiliations].sort((a, b) => b.since.localeCompare(a.since));
  html = replaceEmptyContainer(html, "career-affiliations", renderAffiliations(careerAffiliations, lang, true));
  html = replaceEmptyContainer(html, "top-product-cards", renderProductItems(model.topProductCards, model.patents, lang));
  html = replaceEmptyContainer(html, "research-impact-list", renderResearchItems(model.researchProjects, lang));
  html = replaceEmptyContainer(html, "award-list", renderAwardItems(model.awards, lang));
  html = replaceEmptyContainer(html, "publication-summary", renderPublicationSummary(model, lang));
  html = html.replace('<p id="publication-scope" class="portfolio-scope"></p>', () => `<p id="publication-scope" class="portfolio-scope">${lang === "ja" ? `筆頭著者 ${model.stats.firstAuthorOutputs}件・査読論文 ${model.stats.reviewedPapers}件（掲載業績 ${model.stats.researchOutputs}件）` : `${model.stats.firstAuthorOutputs} first-author works · ${model.stats.reviewedPapers} peer-reviewed papers (of ${model.stats.researchOutputs} listed works)`}</p>`);
  html = replaceEmptyContainer(html, "journal-list", renderPublicationItems(model.publications.journals, lang));
  html = replaceEmptyContainer(html, "international-list", renderPublicationItems(model.publications.international, lang));
  html = replaceEmptyContainer(html, "domestic-list", renderPublicationItems(model.publications.domestic, lang, false));
  html = html.replace('<span class="count-note" id="journal-count-note"></span>', `<span class="count-note" id="journal-count-note">${lang === "ja" ? `(${model.publications.journals.length}件)` : `(${model.publications.journals.length})`}</span>`);
  html = html.replace('<span class="count-note" id="international-count-note"></span>', `<span class="count-note" id="international-count-note">${lang === "ja" ? `(${model.publications.international.length}件)` : `(${model.publications.international.length})`}</span>`);
  html = html.replace('<span class="count-note" id="domestic-count-note"></span>', `<span class="count-note" id="domestic-count-note">${lang === "ja" ? `(${model.publications.domestic.length}件)` : `(${model.publications.domestic.length})`}</span>`);
  html = replaceEmptyContainer(html, "patent-summary", renderPatentSummary(model, lang));
  const grantScope = lang === "ja"
    ? `登録特許の内訳：国内${model.stats.domesticRegisteredPatents}件・海外${model.stats.overseasRegisteredPatents}件。掲載国内出願のうち主発明${model.stats.domesticPrimaryPatents}件。海外特許は対応する国内特許のパテントファミリー欄に掲載。`
    : `Grants: ${model.stats.domesticRegisteredPatents} in Japan, ${model.stats.overseasRegisteredPatents} overseas. Lead inventor on ${model.stats.domesticPrimaryPatents} listed Japanese filings. Overseas filings and grants are listed under the corresponding patent families.`;
  html = html.replace('<p id="patent-scope" class="patent-scope"></p>', () => `<p id="patent-scope" class="patent-scope">${esc(grantScope)}</p>`);
  html = html.replace('placeholder="Search patents / 特許検索"', `placeholder="${lang === "ja" ? "特許名・発明者・番号で検索" : "Search by title, inventor, or number"}"`);
  html = html.replace('<p id="patent-filter-status" class="patent-filter-status" aria-live="polite"></p>', () => `<p id="patent-filter-status" class="patent-filter-status" aria-live="polite">${lang === "ja" ? `国内特許 ${model.patents.length}件を表示` : `Showing ${model.patents.length} Japanese patent records`}</p>`);
  html = replaceEmptyContainer(html, "all-patent-list", renderPatentGroups(model.patents, model.topProductCards, lang));
  const certs = model.certifications[lang] || [];
  html = replaceEmptyContainer(html, "cert-list", certs.map((item) => `<article class="cert-card"><div class="cert-title">${esc(item.title)}</div><div class="cert-meta">${esc(item.meta)}</div>${item.url ? `<div class="award-links"><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${lang === "ja" ? "デジタル認証情報を確認" : "View Digital Credential"}</a></div>` : ""}</article>`).join(""));
  return html;
}

function selectSections(html, pageKey) {
  const allowed = new Set(pageSections[pageKey]);
  return html.replace(/<section\b[\s\S]*?<\/section>/g, (section) => {
    const openingTag = section.match(/^<section\b[^>]*>/)?.[0] || "";
    const id = openingTag.match(/\bid="([^"]+)"/)?.[1] || (openingTag.match(/class="[^"]*\bhero\b/) ? "hero" : "");
    return allowed.has(id) ? section : "";
  });
}

function linkHighlightCards(html, lang) {
  const routes = {
    "top-products": lang === "ja" ? "/ja/projects/#top-products" : "/projects/#top-products",
    career: lang === "ja" ? "/ja/career/#awards" : "/career/#awards",
    publications: lang === "ja" ? "/ja/publications/#publications" : "/publications/#publications",
    patents: lang === "ja" ? "/ja/patents/#patents" : "/patents/#patents",
  };
  return html.replace(/<button class="stat-tile stat-link" type="button" data-scroll-target="([^"]+)">([\s\S]*?)<\/button>/g, (_, target, content) => `<a href="${routes[target]}" class="stat-tile stat-link">${content}</a>`);
}

// The overview's search title and snippet follow the canonical profile data.
// Other pages retain their concise, topic-specific titles/descriptions.
function getPageMetadata(page, lang, profile) {
  if (page.key !== "home") return { title: page.title[lang], description: page.desc[lang] };
  const institutions = profile.affiliations.map(affiliation => affiliation.shortName[lang]);
  if (lang === "ja") {
    return {
      title: `${profile.name.ja} | AI研究・${institutions.join("・")}`,
      description: `${profile.name.ja}（${profile.name.en}）の研究者プロフィール。${institutions.join("・")}。専門分野：${profile.focusAreasJa.join("、")}。論文・研究発表・特許・製品化実績を掲載。`
    };
  }
  const focus = new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(profile.focusAreas);
  return {
    title: `${profile.name.en} | AI Research, ${institutions.join(" & ")}`,
    description: `${profile.name.en}'s research profile at ${institutions.join(" and ")}. Research: ${focus}. Publications, patents and product deployments.`
  };
}

function renderWebSiteJsonLd(baseUrl, profile) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${baseUrl}/#website`,
    url: `${baseUrl}/`,
    name: profile.name.en,
    alternateName: profile.name.ja,
    inLanguage: ["en", "ja"]
  };
}

function renderJsonLd(page, lang, baseUrl, profile, metadata) {
  const canonical = `${baseUrl}${page.path[lang]}`;
  const person = {
    "@type": "Person",
    "@id": `${baseUrl}/#person`,
    name: profile.name[lang],
    alternateName: profile.name[lang === "ja" ? "en" : "ja"],
    url: `${baseUrl}/`,
    description: profile.researchSummary[lang],
    image: `${baseUrl}/assets/images/profile.jpg`,
    jobTitle: "AI Researcher",
    knowsAbout: lang === "ja" ? profile.focusAreasJa : profile.focusAreas,
    sameAs: profile.links.map(link => link.url),
    affiliation: profile.affiliations.map(item => ({ "@type": item.schemaType, name: item.schemaName }))
  };
  return {
    "@context": "https://schema.org",
    "@type": page.key === "home" ? "ProfilePage" : "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: metadata.title,
    description: metadata.description,
    inLanguage: lang,
    isPartOf: { "@id": `${baseUrl}/#website` },
    ...(page.key === "home" ? { mainEntity: person } : { about: person })
  };
}

function renderPage({ page, lang, model, buildVersion, ogImageVersion = "", config = {} }) {
  const baseUrl = config.baseUrl || "https://disk-hayashi.github.io";
  let body = read("partials/body.shell.html");
  body = fillDynamicContent(body, model, lang);
  body = selectSections(body, page.key);
  if (page.key !== "home") {
    const heading = page.title[lang].split(" | ")[0];
    body = body.replace("<main>", () => `<main>\n  <h1 class="sr-only">${esc(heading)}</h1>`);
  }
  body = body.replace(/<nav class="nav">[\s\S]*?<\/nav>/, renderNav(page, lang));
  body = linkHighlightCards(body, lang);
  body = body.replace('<span id="year"></span>', String(new Date().getUTCFullYear()));
  body = localizeMarkup(body, lang);

  const canonical = `${baseUrl}${page.path[lang]}`;
  const metadata = getPageMetadata(page, lang, model.profile);
  // Google uses WebSite site-name markup at the hostname's root homepage.
  const websiteSchema = canonical === `${baseUrl}/`
    ? `  <script type="application/ld+json">\n${safeJson(renderWebSiteJsonLd(baseUrl, model.profile))}\n  </script>`
    : "";
  const head = read("partials/head.meta.html")
    .replaceAll("{{TITLE}}", () => esc(metadata.title))
    .replaceAll("{{DESCRIPTION}}", () => esc(metadata.description))
    .replaceAll("{{CANONICAL}}", canonical)
    .replaceAll("{{CANONICAL_URL}}", canonical)
    .replaceAll("{{JA_URL}}", `${baseUrl}${page.path.ja}`)
    .replaceAll("{{EN_URL}}", `${baseUrl}${page.path.en}`)
    .replaceAll("{{BASE_URL}}", baseUrl)
    .replaceAll("{{OG_TITLE}}", () => esc(metadata.title))
    .replaceAll("{{OG_DESCRIPTION}}", () => esc(metadata.description))
    .replaceAll("{{OG_IMAGE_VERSION}}", ogImageVersion ? `?v=${ogImageVersion}` : "")
    .replaceAll("{{OG_IMAGE_ALT}}", lang === "ja" ? "林 大介 — AI研究者プロフィール" : "Daisuke Hayashi — AI Researcher Profile")
    .replaceAll("{{OG_LOCALE}}", lang === "ja" ? "ja_JP" : "en_US")
    .replaceAll("{{OG_LOCALE_ALTERNATE}}", lang === "ja" ? "en_US" : "ja_JP")
    .replaceAll("{{SITE_NAME}}", () => esc(model.profile.name.en))
    .replaceAll("{{JSON_LD}}", () => safeJson(renderJsonLd(page, lang, baseUrl, model.profile, metadata)))
    .replaceAll("{{WEBSITE_JSON_LD}}", () => websiteSchema)
    .replaceAll("{{BUILD_VERSION}}", buildVersion);
  const patentScript = page.key === "patents" ? `\n<script src="/assets/js/site.js?v=${buildVersion}" defer></script>` : "";
  return `<!doctype html>\n<html lang="${lang}">\n<head>\n${head}\n</head>\n<body data-page-type="${page.key}">\n${body}${patentScript}\n</body>\n</html>\n`;
}

module.exports = { pages, renderPage, esc, localizeMarkup };
