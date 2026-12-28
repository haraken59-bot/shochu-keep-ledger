// HD-B1 duplicate-keep prevention core (pure functions; no I/O).
// Same store + same brand with remaining > 0 is shown as a duplicate
// candidate; multiple keeps are allowed after explicit confirmation.
// Remaining-0 bottles are never candidates. This file intentionally
// contains no cloud sync, migration, deletion, or backup logic.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.HdB1Core = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  function normalizeName(value) {
    let text = String(value ?? "").normalize("NFKC").trim().replace(/\s+/g, " ");
    if (text === "やきとり ひだか" || text === "やきとり日高") text = "やきとり日高";
    return text;
  }
  function duplicateCandidates(bottles, draft) {
    if (!Array.isArray(bottles) || !draft) return [];
    const store = normalizeName(draft.store);
    const name = normalizeName(draft.name);
    if (!store || !name) return [];
    return bottles.filter((bottle) => bottle
      && String(bottle.id) !== String(draft.id)
      && normalizeName(bottle.store) === store
      && normalizeName(bottle.name) === name
      && Number(bottle.remaining) > 0);
  }
  function candidateSignature(candidates, draft) {
    const rows = (candidates || []).map((b) => `${b.id}:${Number(b.remaining)}`).sort();
    return [normalizeName(draft?.store), normalizeName(draft?.name), ...rows].join("\u0000");
  }
  return { normalizeName, duplicateCandidates, candidateSignature };
});
