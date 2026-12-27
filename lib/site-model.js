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
  const publicationIds = new Set();
  for (const publication of Object.values(data.publications).flat()) {
    if (publication.id === undefined) continue;
    if (typeof publication.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(publication.id) || publicationIds.has(publication.id)) throw new TypeError("Publication IDs must be unique slugs");
    publicationIds.add(publication.id);
  }
  if (data.profile.featuredPublicationId && !publicationIds.has(data.profile.featuredPublicationId)) throw new TypeError("profile.featuredPublicationId must reference an existing publication");
  const patentNumbers = new Set();
  for (const [index, patent] of data.patents.entries()) {
    if (!/^特開\d{4}-\d+$/.test(patent.publicationNumber) || patentNumbers.has(patent.publicationNumber)) {
      throw new TypeError(`patents[${index}].publicationNumber must be a unique Japanese publication number`);
    }
    patentNumbers.add(patent.publicationNumber);
  }
  const productIds = new Set();
  for (const [index, product] of data.topProductCards.entries()) {
    const path = `topProductCards[${index}]`;
    if (typeof product.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.id) || productIds.has(product.id)) throw new TypeError(`${path}.id must be a unique slug`);
    productIds.add(product.id);
    for (const key of ["jaResearch", "enResearch", "jaDeployment", "enDeployment"]) requireText(product[key], `${path}.${key}`);
    for (const lang of ["ja", "en"]) {
      if (!Array.isArray(product.links?.[lang])) throw new TypeError(`${path}.links.${lang} must be an array`);
      for (const [i, link] of product.links[lang].entries()) {
        requireText(link.title, `${path}.links.${lang}[${i}].title`);
        validateExternalLink(link.url, `${path}.links.${lang}[${i}].url`);
        if (!["official", "media"].includes(link.kind)) throw new TypeError(`${path}.links.${lang}[${i}].kind must be official or media`);
      }
    }
    if (product.adoptedPatent) {
      const patent = data.patents.find(p => p.publicationNumber === product.adoptedPatent.publicationNumber);
      if (!patent?.isProductUsed) throw new TypeError(`${path}.adoptedPatent must reference a product-used patent`);
      for (const lang of ["ja", "en"]) requireText(product.adoptedPatent[lang], `${path}.adoptedPatent.${lang}`);
      validateExternalLink(patent.url, `${path}.adoptedPatent patent URL`);
    }
  }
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
      firstAuthorOutputs: outputs.filter((item) => item.labels?.includes("first")).length,
      registeredPatents: data.patents.filter((item) => item.isRegistered).length,
      adoptedPatents: data.patents.filter((item) => item.isProductUsed).length,
      domesticApplications: data.patents.length,
      domesticPrimaryPatents: data.patents.filter((item) => item.isPrimary).length,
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
