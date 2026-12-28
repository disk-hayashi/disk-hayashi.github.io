const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");
const { routes } = require("./stage-site.js");
const site = require("../data/site.data.js");
const { createSiteModel } = require("../lib/site-model.js");

const root = path.resolve(__dirname, "../dist");
const mime = {".html":"text/html; charset=utf-8", ".css":"text/css", ".js":"text/javascript", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml", ".txt":"text/plain", ".xml":"application/xml"};

async function startServer() {
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const relative = pathname.endsWith("/") ? pathname + "index.html" : pathname;
    const file = path.resolve(root, "." + relative);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404); response.end("Not found"); return;
    }
    response.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  return server;
}

async function main() {
  const externalBase = process.env.SITE_URL?.replace(/\/$/, "");
  const server = externalBase ? null : await startServer();
  const base = externalBase || `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({
      ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}),
      ...(process.env.HTTPS_PROXY && externalBase ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
    });
    const stats = createSiteModel(site).stats;
    let tested = 0;
    for (const width of [360, 390, 768, 1280]) {
      const context = await browser.newContext({viewport: {width, height: 900}, deviceScaleFactor: 1, reducedMotion: "reduce"});
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => {
        if (response.status() >= 400 && response.url().startsWith(base + "/")) errors.push(`${response.status()} ${response.url()}`);
      });
      page.on("requestfailed", request => {
        if (request.url().startsWith(base + "/")) errors.push(`${request.failure()?.errorText} ${request.url()}`);
      });
      for (const route of routes) {
        const label = `${width}px ${route}`;
        errors.length = 0;
        const response = await page.goto(base + route, {waitUntil: "networkidle"});
        assert.equal(response.status(), 200, label);
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => {
          const width = document.documentElement.clientWidth;
          return {
            viewport: width, document: document.documentElement.scrollWidth,
            elements: [...document.querySelectorAll("header, nav, main, section, article, .pub-title, .product-hero-title, .patent-title, .hero-side-chip-list, .search-input, .select-input")]
              .filter(el => el.getClientRects().length)
              .map(el => ({el, bounds: el.getBoundingClientRect()}))
              .filter(({bounds}) => bounds.left < -1 || bounds.right > width + 1)
              .map(({el}) => el.className || el.tagName)
          };
        });
        assert.ok(overflow.document <= overflow.viewport + 1, `${label}: horizontal overflow ${JSON.stringify(overflow)}`);
        assert.deepEqual(overflow.elements, [], `${label}: visible elements outside viewport`);
        assert.equal(await page.locator("nav a[aria-current=page]").count(), 1, label);
        assert.equal(await page.locator("h1").count(), 1, label);
        assert.equal(await page.locator("html").getAttribute("lang"), route.startsWith("/ja/") ? "ja" : "en", label);
        const badImages = await page.locator("img").evaluateAll(images => images.filter(img => img.complete && !img.naturalWidth).map(img => img.src));
        assert.deepEqual(badImages, [], label);
        if (route === "/" || route === "/ja/") {
          assert.deepEqual(await page.locator(".focus-chip").allTextContents(), site.profile.focusAreas, label);
          assert.deepEqual(await page.locator(".stat-number").allTextContents(), [stats.researchOutputs,stats.reviewedPapers,stats.awards,stats.productized,stats.patentApplications,stats.homepageRegisteredPatents].map(String), label);
          assert.equal(await page.locator('a[href="https://orcid.org/0009-0002-1538-2171"]').count(), 1, label);
        }
        if (route.endsWith("/patents/")) {
          const search = page.locator("#patent-search");
          const filter = page.locator("#type-filter");
          const visible = page.locator("[data-patent-card]:visible");
          assert.equal(await visible.count(), stats.domesticApplications, label);
          await search.fill("JP2026184062");
          assert.equal(await visible.count(), 1, label);
          await search.fill("");
          await filter.selectOption("overseas");
          assert.equal(await visible.count(), stats.overseasApplications, label);
          await filter.selectOption("overseas-registered");
          assert.equal(await visible.count(), stats.overseasRegisteredPatents, label);
          await filter.selectOption("");
          assert.equal(await visible.count(), stats.domesticApplications, label);
        }
        if (route.endsWith("/publications/")) assert.equal(await page.locator(".pub-item").count(), stats.researchOutputs, label);
        if (route.endsWith("/projects/")) assert.equal(await page.locator(".product-impact-card").count(), stats.productized, label);
        assert.deepEqual(errors, [], label);
        if (process.env.SCREENSHOT_DIR && width === 390) {
          fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
          await page.screenshot({path: path.join(process.env.SCREENSHOT_DIR, (route === "/" ? "en-home" : route.replace(/^\/|\/$/g, "").replaceAll("/", "-")) + ".png"), fullPage: true});
        }
        tested++;
        console.log(`PASS ${label}`);
      }
      // Switch languages through real links at every tested viewport.
      await page.goto(base + "/ja/");
      await page.locator("nav .lang-tab[lang=en]").click();
      await page.waitForURL(base + "/");
      await page.locator("nav .lang-tab[lang=ja]").click();
      await page.waitForURL(base + "/ja/");
      await context.close();
    }
    console.log(`Passed ${tested} route/viewport combinations and language navigation.`);
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
