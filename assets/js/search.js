/* 365 Kids LLC: site search. Searches a small index of every public page (search-index.js),
   entirely in the browser, so nothing typed here is sent anywhere. */
(function () {
  "use strict";
  const form = document.querySelector("[data-site-search]");
  const list = document.querySelector("[data-search-results]");
  const status = document.querySelector("[data-search-status]");
  const suggest = document.querySelector("[data-search-suggest]");
  const INDEX = window.SEARCH_INDEX || [];
  if (!form || !list) return;

  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // Simple synonyms so common family wording finds the right pages.
  const SYN = { ei: "early intervention", speech: "speech language", ot: "occupational", pt: "physical", aba: "behavior", job: "careers", jobs: "careers", hiring: "careers", login: "portal", referral: "refer" };

  function search(q) {
    const terms = norm(q).split(/[^a-z0-9À-￿]+/).filter((t) => t.length > 1);
    if (!terms.length) return [];
    return INDEX.map((p) => {
      const title = norm(p.title), heads = norm(p.headings), text = norm(p.text), desc = norm(p.description);
      let score = 0;
      for (const t of terms) {
        const alt = SYN[t];
        const has = (s) => s.includes(t) || (alt && s.includes(alt));
        if (!has(title) && !has(heads) && !has(text) && !has(desc)) return null; // every word must appear
        score += (has(title) ? 10 : 0) + (has(heads) ? 4 : 0) + (has(desc) ? 3 : 0) + (text.split(t).length - 1);
      }
      return { p, score, terms };
    }).filter(Boolean).sort((a, b) => b.score - a.score);
  }

  function snippet(p, terms) {
    const text = p.text;
    const low = norm(text);
    let at = -1;
    for (const t of terms) { at = low.indexOf(t); if (at >= 0) break; }
    if (at < 0) return esc(p.description);
    const start = Math.max(0, at - 80);
    let s = (start > 0 ? "…" : "") + text.slice(start, start + 220) + (start + 220 < text.length ? "…" : "");
    s = esc(s);
    for (const t of terms) {
      s = s.replace(new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
    }
    return s;
  }

  function run(q, push) {
    const results = search(q);
    list.innerHTML = results.slice(0, 20).map(({ p, terms }) =>
      `<li class="search-result"><a href="${esc(p.url)}"><h3>${esc(p.title)}</h3></a><p class="search-result__url">${esc(p.section)}</p><p>${snippet(p, terms)}</p></li>`
    ).join("");
    if (!q.trim()) status.textContent = "";
    else status.textContent = results.length ? `${results.length} page${results.length === 1 ? "" : "s"} found for “${q}”` : `No pages found for “${q}”. Try a different word, or call us. We're happy to help.`;
    if (suggest) suggest.hidden = results.length > 0;
    if (push) history.replaceState(null, "", q.trim() ? `?q=${encodeURIComponent(q)}` : location.pathname);
  }

  const input = form.querySelector("input[name=q]");
  const initial = new URLSearchParams(location.search).get("q") || "";
  input.value = initial;
  if (initial) run(initial, false);
  form.addEventListener("submit", (e) => { e.preventDefault(); run(input.value, true); });
  let timer;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => run(input.value, true), 200); });
})();
