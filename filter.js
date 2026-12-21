/* Pure functions (no DOM). window.Board in the browser, require() in Node tests. */
(function (root) {
  'use strict';

  const normalise = (text) => String(text ?? '').trim().toLowerCase();

  function matchesQuery(item, query) {
    const q = normalise(query);
    if (!q) return true;
    const skills = Array.isArray(item.skills) ? item.skills : [];
    return [item.title, item.domain, ...skills].some((value) => normalise(value).includes(q));
  }

  const matchesChoice = (value, choice) => !choice || choice === 'all' || value === choice;

  function filterInternships(list, filters = {}) {
    return list.filter((item) =>
      matchesQuery(item, filters.query) &&
      matchesChoice(item.domain, filters.domain) &&
      matchesChoice(item.mode, filters.mode));
  }

  const uniqueValues = (list, key) =>
    [...new Set(list.map((item) => item[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const countLabel = (n) => `${n} ${n === 1 ? 'internship' : 'internships'}`;

  const api = { normalise, matchesQuery, filterInternships, uniqueValues, countLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Board = api;
})(this);
