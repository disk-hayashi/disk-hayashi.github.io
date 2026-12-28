const assert = require("node:assert/strict");
const test = require("node:test");
const {collectExternalLinks, checkLink} = require("../scripts/check-external-links.js");
const noPause = async () => {};

test("link monitor deduplicates public external references across languages", () => {
  const links = collectExternalLinks(process.cwd());
  assert.ok(links.size > 20);
  assert.deepEqual([...links.get("https://orcid.org/0009-0002-1538-2171")].sort(), ["/", "/ja/"]);
  assert.ok(links.has("https://doi.org/10.15077/jjet.S42051"));
  assert.ok([...links.keys()].every(url => !url.startsWith("https://disk-hayashi.github.io/")));
});

test("link monitor distinguishes repeated 404/410 from temporary and blocked responses", async () => {
  const url = "https://example.test/paper";
  async function result(...statuses) {
    const fetcher = async () => {
      const status = statuses.shift();
      if (status instanceof Error) throw status;
      return {status, body: null};
    };
    return (await checkLink(url, fetcher, noPause)).state;
  }
  assert.equal(await result(200), "ok");
  assert.equal(await result(206), "ok");
  assert.equal(await result(404, 404), "broken");
  assert.equal(await result(410, 410), "broken");
  assert.equal(await result(404, 200), "ok");
  assert.equal(await result(404, 429), "uncertain");
  for (const status of [401, 403, 429, 500, 503, new Error("timeout")]) {
    assert.equal(await result(status), "uncertain");
  }
});
