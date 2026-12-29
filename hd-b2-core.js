(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.HdB2Core = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  function ownerGate({ authUserId, storedOwnerId, migrationCompleted } = {}) {
    if (!authUserId) return { ok: false, reason: "not_signed_in" };
    if (!storedOwnerId) return { ok: false, reason: "owner_unknown" };
    if (String(storedOwnerId) !== String(authUserId)) return { ok: false, reason: "owner_conflict" };
    if (!migrationCompleted) return { ok: false, reason: "migration_unconfirmed" };
    return { ok: true, reason: "owner_confirmed" };
  }
  function sendGate({ authUserId, storedOwnerId, migrationCompleted, locksAvailable } = {}) {
    const owner = ownerGate({ authUserId, storedOwnerId, migrationCompleted });
    if (!owner.ok) return owner;
    if (!locksAvailable) return { ok: false, reason: "exclusion_unavailable" };
    return { ok: true, reason: "send_allowed" };
  }
  return { ownerGate, sendGate };
});
