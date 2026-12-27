function validateExternalLink(url, path) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new TypeError(`${path} must be an absolute HTTPS URL`);
  }
  if (parsed.protocol !== "https:") {
    throw new TypeError(`${path} must be an absolute HTTPS URL`);
  }
}

function requireText(value, path) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`${path} must be a non-empty string`);
  }
}

function validateProfile(profile) {
  if (!profile || !Array.isArray(profile.links) || !Array.isArray(profile.affiliations)) {
    throw new TypeError("profile must contain links and affiliations arrays");
  }
  for (const lang of ["ja", "en"]) requireText(profile.researchSummary?.[lang], `profile.researchSummary.${lang}`);
  const urls = new Set();
  for (const [index, link] of profile.links.entries()) {
    const path = `profile.links[${index}]`;
    for (const key of ["label", "ariaLabel", "className"]) requireText(link?.[key], `${path}.${key}`);
    validateExternalLink(link.url, `${path}.url`);
    if (urls.has(link.url)) throw new TypeError(`${path}.url must not duplicate a profile link`);
    urls.add(link.url);
  }
  for (const [index, affiliation] of profile.affiliations.entries()) {
    const path = `profile.affiliations[${index}]`;
    for (const key of ["label", "jaTitle", "enTitle", "schemaType", "schemaName"]) requireText(affiliation?.[key], `${path}.${key}`);
    if (!/^\d{4}\.(0[1-9]|1[0-2])$/.test(affiliation.since)) {
      throw new TypeError(`${path}.since must be YYYY.MM`);
    }
  }
}

function validateSiteData(data) {
  if (!data.publications || typeof data.publications !== "object") {
    throw new TypeError("publications must be an object");
  }

  for (const key of ["journals", "international", "domestic"]) {
    if (!Array.isArray(data.publications[key])) {
      throw new TypeError(`publications.${key} must be an array`);
    }
  }

  for (const key of ["patents", "awards", "topProductCards", "researchProjects", "societies"]) {
    if (!Array.isArray(data[key])) {
      throw new TypeError(`${key} must be an array`);
    }
  }

  validateProfile(data.profile);
  for (const [index, award] of data.awards.entries()) {
    const path = `awards[${index}]`;
    for (const key of ["jaTitle", "enTitle", "jaMeta", "enMeta"]) requireText(award?.[key], `${path}.${key}`);
    if (award.source) {
      validateExternalLink(award.source.url, `${path}.source.url`);
      requireText(award.source.jaLabel, `${path}.source.jaLabel`);
      requireText(award.source.enLabel, `${path}.source.enLabel`);
    }
  }
}

function createSiteModel(data) {
  validateSiteData(data);
  const outputs = Object.values(data.publications).flat();

  return {
    ...data,
    stats: {
      productized: data.topProductCards.length,
      awards: data.awards.length,
      researchOutputs: outputs.length,
      reviewedPapers: outputs.filter((item) => item.labels?.includes("reviewed")).length,
      registeredPatents: data.patents.filter((item) => item.isRegistered).length,
      adoptedPatents: data.patents.filter((item) => item.isProductUsed).length,
      domesticApplications: data.patents.length,
      overseasApplications: data.patents.reduce((count, item) => count + (item.patentFamily || []).length, 0),
      patentApplications: data.patents.length + data.patents.reduce((count, item) => count + (item.patentFamily || []).length, 0),
      domesticRegisteredPatents: data.patents.filter((item) => item.isRegistered).length,
      overseasRegisteredPatents: data.patents.reduce((count, item) => count + (item.patentFamily || []).filter((family) => family.isRegistered).length, 0),
      totalRegisteredPatents: data.patents.filter((item) => item.isRegistered).length + data.patents.reduce((count, item) => count + (item.patentFamily || []).filter((family) => family.isRegistered).length, 0),
      homepageRegisteredPatents: data.patents.filter((item) => item.isRegistered).length + data.patents.reduce((count, item) => count + (item.patentFamily || []).filter((family) => family.isRegistered).length, 0),
    },
  };
}

module.exports = { createSiteModel, validateSiteData };
