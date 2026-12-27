const test = require("node:test");
const assert = require("node:assert/strict");

const siteData = require("../data/site.data.js");

test("derives all highlight statistics from source data", () => {
  const { createSiteModel } = require("../lib/site-model.js");
  const model = createSiteModel(siteData);

  assert.deepEqual(model.stats, {
    productized: 2,
    awards: 3,
    researchOutputs: 9,
    reviewedPapers: 3,
    firstAuthorOutputs: 9,
    registeredPatents: 6,
    adoptedPatents: 2,
    domesticApplications: 10,
    domesticPrimaryPatents: 7,
    overseasApplications: 3,
    patentApplications: 13,
    domesticRegisteredPatents: 6,
    overseasRegisteredPatents: 1,
    totalRegisteredPatents: 7,
    homepageRegisteredPatents: 7,
  });
});

test("rejects a missing publication collection", () => {
  const { validateSiteData } = require("../lib/site-model.js");
  assert.throws(
    () => validateSiteData({ ...siteData, publications: null }),
    /publications must be an object/
  );
});

test("patent stats distinguish domestic and overseas applications and grants", () => {
  const { createSiteModel } = require("../lib/site-model.js");
  const model = createSiteModel(siteData);
  assert.equal(model.stats.domesticApplications, 10);
  assert.equal(model.stats.overseasApplications, 3);
  assert.equal(model.stats.patentApplications, 13);
  assert.equal(model.stats.domesticRegisteredPatents, 6);
  assert.equal(model.stats.overseasRegisteredPatents, 1);
  assert.equal(model.stats.totalRegisteredPatents, 7);
});

test("homepage registration highlight uses total domestic and overseas grants", () => {
  const { createSiteModel } = require("../lib/site-model.js");
  const model = createSiteModel(siteData);
  assert.equal(model.stats.homepageRegisteredPatents, 7);
});
