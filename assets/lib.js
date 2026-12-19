'use strict';
// Pure catalog logic: route parsing, pagination, search.
// Loaded as a classic script (window.CatalogLib) and required in Node tests.
(function (root) {
  const PER_PAGE = 30;

  function parseRoute(hash, knownPages) {
    const h = (hash || '').replace(/^#/, '');
    if (!h) return { name: 'home' };
    const segs = h.split('/');
    const head = segs[0];
    if (head === 'search') {
      let query = '';
      try {
        query = segs.length > 1 ? decodeURIComponent(segs[1]) : '';
      } catch {
        query = ''; // malformed %-sequence: treat as empty query
      }
      return { name: 'search', query, page: toPage(segs[2]) };
    }
    if (knownPages.includes(head)) {
      return { name: 'catalog', cat: head, page: toPage(segs[1]) };
    }
    return { name: 'home' };
  }

  function toPage(raw) {
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function pageCount(total) {
    return Math.max(1, Math.ceil(total / PER_PAGE));
  }

  function pageSlice(list, page) {
    const pages = pageCount(list.length);
    const p = Math.min(Math.max(1, page), pages);
    return list.slice((p - 1) * PER_PAGE, p * PER_PAGE);
  }

  function words(text) {
    return String(text || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  }

  // Exact Levenshtein distance for short words; returns 3 when the length gap
  // already exceeds any threshold we use (2).
  function editDistance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(
          prev[j] + 1,
          cur[j - 1] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // A query word matches a target word when identical, a typed prefix of it
  // (>= 3 chars), or — for longer words — a short variant covering Russian
  // word forms: "список" ~ "списка" (distance 2), "кнопке" ~ "кнопка" (1).
  function wordMatches(qw, targetWords) {
    return targetWords.some((tw) => {
      if (tw === qw) return true;
      if (qw.length >= 3 && tw.startsWith(qw)) return true;   // typed prefix
      if (tw.length >= 4 && qw.startsWith(tw)) return true;   // longer form (short targets: no)
      if (qw.length >= 5 && tw.length >= 5) {
        const maxDist = Math.min(2, qw.length - 4);           // 5 chars -> 1, 6+ -> 2
        if (editDistance(qw, tw) <= maxDist) return true;
      }
      return false;
    });
  }

  // Two tiers: (1) the whole query as a substring (phrases, IDs);
  // (2) every query word matches some word of the entry by stem/prefix/1-letter
  // variant (word-order independent). categoryLabels (optional) adds Russian
  // category names to the haystack so «фон» finds category «Фоны».
  function searchAll(entries, query, categoryLabels) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const qWords = words(q);
    if (!qWords.length) return [];
    return entries.filter((e) => {
      const label = (categoryLabels && categoryLabels[e.category]) || '';
      // All per-language copies (titles + descriptions + any future fields)
      // join the haystack, so «background» finds the Russian entry and vice versa.
      const tr = Object.values(e.i18n || {}).flatMap((v) => Object.values(v || {}));
      const hay = [e.id, e.title, e.description, label, ...(e.tags || []), ...tr].join(' ').toLowerCase();
      if (hay.includes(q)) return true;
      const targetWords = words(hay);
      return qWords.every((qw) => wordMatches(qw, targetWords));
    });
  }

  const lib = { PER_PAGE, parseRoute, pageCount, pageSlice, searchAll };
  if (typeof module !== 'undefined' && module.exports) module.exports = lib;
  else root.CatalogLib = lib;
})(typeof globalThis !== 'undefined' ? globalThis : this);