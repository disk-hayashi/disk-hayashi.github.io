const fs = require("node:fs");
const path = require("node:path");
const { routes } = require("./stage-site.js");
const { baseUrl } = require("../site.config.js");

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function collectExternalLinks(root) {
  const ownOrigin = new URL(baseUrl).origin;
  const links = new Map();
  for (const route of routes) {
    const html = fs.readFileSync(path.join(root, route.slice(1), "index.html"), "utf8");
    for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
      const href = match[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
      const url = new URL(href, baseUrl + route);
      if (url.protocol !== "https:" || url.origin === ownOrigin) continue;
      url.hash = "";
      const references = links.get(url.href) || new Set();
      references.add(route);
      links.set(url.href, references);
    }
  }
  return links;
}

async function probe(url, fetcher = fetch) {
  try {
    // GET rather than HEAD: several publishers reject HEAD. Do not download
    // full-text articles/PDFs; cancel the response body as soon as possible.
    const response = await fetcher(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
      headers: {"User-Agent": "ResearchProfileLinkCheck/1.0", "Range": "bytes=0-0"},
    });
    if (response.body) await response.body.cancel().catch(() => {});
    const status = response.status;
    return { status, state: status >= 200 && status < 300 ? "ok" : [404, 410].includes(status) ? "missing" : "uncertain" };
  } catch (error) {
    return { status: error.name || "network error", state: "uncertain" };
  }
}

async function checkLink(url, fetcher = fetch, pause = delay) {
  const first = await probe(url, fetcher);
  if (first.state !== "missing") return first;
  // Confirm 404/410 twice. A temporary block, timeout, server error, etc.
  // never becomes a confirmed broken link based on a single request.
  await pause(1000);
  const second = await probe(url, fetcher);
  if (second.state === "missing") return {state: "broken", status: `${first.status}, ${second.status}`};
  return second.state === "ok" ? second : {state: "uncertain", status: `${first.status}, ${second.status}`};
}

async function main() {
  const links = collectExternalLinks(path.resolve(__dirname, ".."));
  // Sequential per host, up to four hosts in parallel, to avoid hammering
  // publisher sites. Only the separate link-check workflow can fail.
  const groups = new Map();
  for (const url of links.keys()) {
    const host = new URL(url).host;
    const group = groups.get(host) || [];
    group.push(url);
    groups.set(host, group);
  }
  const queue = [...groups.values()];
  const results = [];
  await Promise.all(Array.from({length: Math.min(queue.length, 4)}, async () => {
    while (queue.length) {
      const group = queue.shift();
      for (const url of group) {
        const result = await checkLink(url);
        results.push({url, ...result});
        console.log(`${result.state.toUpperCase()} ${result.status} ${url}`);
        await delay(350);
      }
    }
  }));
  const broken = results.filter(result => result.state === "broken");
  const uncertain = results.filter(result => result.state === "uncertain");
  const lines = [
    "# External link check",
    `Checked ${results.length} unique URLs: ${results.length - broken.length - uncertain.length} OK, ${broken.length} confirmed broken, ${uncertain.length} inconclusive.`,
    "",
    "Only repeat 404/410 responses are treated as broken. Rate limits, authentication, timeouts and other errors need manual review.",
    "",
    ...[...broken, ...uncertain].map(result => `- ${result.state}: ${result.status} — ${result.url} (pages: ${[...links.get(result.url)].join(", ")})`)
  ];
  console.log(lines.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
  if (broken.length) {
    console.error("Confirmed broken links; review this workflow's summary. Deployment is independent.");
    process.exitCode = 1;
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = {collectExternalLinks, checkLink};
