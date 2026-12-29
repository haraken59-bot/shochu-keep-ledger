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
check("6 B1 edit and B2 reviewed snapshot only", () => {
  const pins = {
    "app.js": "7b305e3f1ad091e7d3accff5b74e33f5bb71e85cb937a64d8b2ea8d58e93a1e9",
    "hd-b1-core.js": "eeff1225d5d5a4fc2467ce0e5e478ef921807e7b9bac84c26720e60ef4fd79f0",
    "hd-b2-core.js": "45a8418d2fa9dc7a9c7f5c6c4793d304f308b76d41bdbaa8469a80aca290e264",
    "index.html": "d23ff27ead3a37c5e70e29fcd224cc391634dad951848045136bead6c2e0493f",
    "service-worker.js": "695c46097162a26b30a0657db5a16b39524643d673e4d28dff2ca369ff09b40b",
    "sync-zero-normal.js": "b21a15e55a2e9283206f923e7473532c3495a368a1a0317d20a36a5ecabc8b50",
    "scripts/test-hd-b2.cjs": "dff6a377765eed6eb88c3e5e2650cb7eacb9fc0be023dae5bbb095f181fd9915"
};
  for (const [file, expected] of Object.entries(pins)) {
    const text = fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
    assert.strictEqual(require("node:crypto").createHash("sha256").update(text).digest("hex"), expected, file);
  }
  assert.deepStrictEqual(core.duplicateCandidates(base, {...base[0]}), []);
  // existing sync/delete/migration/backup entry points still present as-is
  for (const s of ["async function runCloudSync()", "async function migrateLocalDataToSupabase()",
    "function createBackupData()", "function queueRemovedVisitDeletes("]) {
    assert.ok(app.includes(s), s);
  }
  const coreSrc = fs.readFileSync(path.join(root, "hd-b1-core.js"), "utf8");
  assert.ok(!/supabase|fetch\(|localStorage/.test(coreSrc));
});
console.log(`HD-B1 minimal: ${pass}/6 groups PASS`);
