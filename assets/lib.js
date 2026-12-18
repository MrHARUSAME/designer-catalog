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

  function searchAll(entries, query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    return entries.filter((e) =>
      [e.id, e.title, e.description, ...(e.tags || [])].join(' ').toLowerCase().includes(q)
    );
  }

  const lib = { PER_PAGE, parseRoute, pageCount, pageSlice, searchAll };
  if (typeof module !== 'undefined' && module.exports) module.exports = lib;
  else root.CatalogLib = lib;
})(typeof globalThis !== 'undefined' ? globalThis : this);