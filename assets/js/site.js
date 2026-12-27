(function () {
  function setupPatentFilters() {
    const search = document.getElementById("patent-search");
    const type = document.getElementById("type-filter");
    const cards = Array.from(document.querySelectorAll("[data-patent-card]"));
    const groups = Array.from(document.querySelectorAll(".patent-section"));
    const status = document.getElementById("patent-filter-status");

    if (!search || !type || !cards.length) return;

    const normalize = value => value.normalize("NFKC").toLowerCase().trim();
    const compact = value => normalize(value).replace(/[\s-]+/g, "");
    const applyFilters = () => {
      const query = normalize(search.value);
      let totalVisible = 0;

      for (const card of cards) {
        const matchesQuery = !query || normalize(card.dataset.query).includes(query) || (compact(query) !== "" && compact(card.dataset.query).includes(compact(query)));
        const matchesType = !type.value || card.dataset.status.split(" ").includes(type.value);
        card.hidden = !(matchesQuery && matchesType);
        if (!card.hidden) totalVisible += 1;
      }

      for (const group of groups) {
        const visible = Array.from(group.querySelectorAll("[data-patent-card]")).filter((card) => !card.hidden).length;
        const count = group.querySelector("[data-group-count]");
        const empty = group.querySelector(".patent-card-empty");
        if (count) count.textContent = document.documentElement.lang === "ja" ? `(${visible}件)` : `(${visible})`;
        if (empty) empty.hidden = visible !== 0;
      }

      if (status) {
        status.textContent = document.documentElement.lang === "ja"
          ? `国内特許 ${totalVisible}件を表示`
          : `Showing ${totalVisible} Japanese patent records`;
      }
    };

    search.addEventListener("input", applyFilters);
    type.addEventListener("change", applyFilters);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupPatentFilters);
  } else {
    setupPatentFilters();
  }
})();
