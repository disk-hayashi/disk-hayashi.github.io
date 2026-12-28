// Keep a common URL once; use explicit language-specific URLs only if different.
function localizedUrl(link, lang) {
  return link.url ?? link.urls?.[lang];
}

module.exports = { localizedUrl };
