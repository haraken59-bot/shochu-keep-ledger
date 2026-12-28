// HD-B1 minimal 6-group test (isolated; no network, no production data).
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../hd-b1-core.js");
const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
let pass = 0;
function check(name, fn) { fn(); pass += 1; console.log(`PASS ${name}`); }
const base = [
  { id: "a", store: "やきとり日高", name: "黒霧島", remaining: 70, startedAt: "2026-12-01" },
  { id: "z", store: "やきとり日高", name: "黒霧島", remaining: 0, startedAt: "2026-11-01" },
  { id: "o", store: "別店", name: "黒霧島", remaining: 50, startedAt: "2026-12-02" },
];
check("1 normal: different brand/store has no candidate", () => {
  assert.deepStrictEqual(core.duplicateCandidates(base, { id: "n", store: "やきとり日高", name: "二階堂" }), []);
  assert.deepStrictEqual(core.duplicateCandidates(base, { id: "n", store: "別店", name: "二階堂" }), []);
});
check("2 duplicate: same store+brand shown, confirm allows multiple", () => {
  const draft = { id: "n", store: "やきとり ひだか", name: "黒霧島 ", remaining: 100 };
  const cands = core.duplicateCandidates(base, draft);
  assert.deepStrictEqual(cands.map((b) => b.id), ["a"]); // other store excluded
  const bottles = [...base, draft];
  assert.strictEqual(bottles.filter((b) => core.normalizeName(b.store) === "やきとり日高" && b.name.trim() === "黒霧島" && b.remaining > 0).length, 2);
});
check("3 remaining-0 excluded", () => {
  assert.deepStrictEqual(core.duplicateCandidates([base[1]], { id: "n", store: "やきとり日高", name: "黒霧島" }), []);
});
check("4 cancel: check precedes photo/commit, cancel returns unchanged", () => {
  const submit = app.slice(app.indexOf("function submitCurrentBottle()"));
  const dupAt = submit.indexOf("duplicateCandidates");
  assert.ok(dupAt >= 0 && dupAt < submit.indexOf("commitBottleDraft(draft"));
  assert.ok(dupAt < submit.indexOf("openLabelComparison"));
  assert.ok(submit.includes("if (!window.confirm(") && submit.includes(")) return;"));
});
check("5 pre-save change: signature mismatch blocks saving", () => {
  const draft = { id: "n", store: "やきとり日高", name: "黒霧島" };
  const sig = core.candidateSignature(core.duplicateCandidates(base, draft), draft);
  const changed = base.map((b) => b.id === "a" ? { ...b, remaining: 60 } : b);
  assert.notStrictEqual(core.candidateSignature(core.duplicateCandidates(changed, draft), draft), sig);
  const added = [...base, { id: "b", store: "やきとり日高", name: "黒霧島", remaining: 90 }];
  assert.notStrictEqual(core.candidateSignature(core.duplicateCandidates(added, draft), draft), sig);
  assert.ok(app.includes("candidateSignature(candidatesNow, draft) !== confirmedDuplicateSignature"));
  const once = app.slice(app.indexOf("async function commitBottleDraftOnce"));
  assert.ok(once.indexOf("candidatesNow") < once.indexOf("const photoFile"));
});
check("6 sync path untouched: no gate/delete/migration additions in app.js", () => {
  for (const s of ["hdBSendGate", "ownerGate", "sendGate", "navigator.locks.request(\"shochu-keep-ledger-cloud-sync\"",
    "absence-inferred deletes are disabled", "visit-delete propagation is fully stopped", "pendingUnsent"]) {
    assert.ok(!app.includes(s), s);
  }
  // existing sync/delete/migration/backup entry points still present as-is
  for (const s of ["async function runCloudSync()", "async function migrateLocalDataToSupabase()",
    "function createBackupData()", "function queueRemovedVisitDeletes("]) {
    assert.ok(app.includes(s), s);
  }
  const coreSrc = fs.readFileSync(path.join(root, "hd-b1-core.js"), "utf8");
  assert.ok(!/supabase|fetch\(|localStorage/.test(coreSrc));
});
console.log(`HD-B1 minimal: ${pass}/6 groups PASS`);
