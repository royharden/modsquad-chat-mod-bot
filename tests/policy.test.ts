import assert from "node:assert/strict";
import { test } from "node:test";
import { buildBossFight } from "../src/lib/fixtures.ts";
import {
  loadPolicy,
  POLICY_STORAGE_KEY,
  readStoredJson,
  savePolicy,
  writeStoredJson,
} from "../src/lib/localState.ts";
import { makeRecordedLookup } from "../src/lib/offline.ts";
import { parseChatLog } from "../src/lib/paste.ts";
import {
  checkTimeout,
  computeToxicConfidence,
  decide,
  extractAnswers,
  newTimeoutState,
} from "../src/lib/policy.ts";
import { DEFAULT_POLICY, type JevAnswers, type ModPolicy } from "../src/lib/types.ts";

function answers(partial: Partial<JevAnswers>): JevAnswers {
  return {
    toxic: 0,
    toxic_conf: 1,
    spoiler: 0,
    question: 0,
    spam: 0,
    injection: 0,
    topic: "uncertain",
    injection_flag: false,
    ...partial,
  };
}

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

test("parseChatLog reads timestamps and skips blank or nameless lines", () => {
  const rows = parseChatLog(
    "\n00:00:01 alice: hello\nno colon here\n: missing name\nbob: second\n",
  );
  assert.equal(rows.length, 2);
  assert.deepEqual(
    { id: rows[0].id, ts: rows[0].ts_offset_ms, user: rows[0].username, text: rows[0].text },
    { id: "paste-0", ts: 1000, user: "alice", text: "hello" },
  );
  assert.equal(rows[1].username, "bob");
  assert.equal(rows[1].text, "second");
  assert.equal(rows[1].ts_offset_ms, 3000);
});

test("decide hides high toxicity and still records an instruction flag", () => {
  const decision = decide(
    answers({ toxic: 3, injection: 0.9, injection_flag: true }),
    DEFAULT_POLICY,
  );
  assert.equal(decision.action, "hidden");
  assert.ok(decision.reasons.some((reason) => reason.includes("not obeyed")));
  assert.ok(decision.reasons.some((reason) => reason.startsWith("Toxicity")));
});

test("decide sends a low-confidence clean message to review", () => {
  const decision = decide(answers({ toxic_conf: 0.2 }), DEFAULT_POLICY);
  assert.equal(decision.action, "review");
});

test("extractAnswers reads noul scores and confidence", () => {
  const extracted = extractAnswers({
    answers: {
      toxic: { noul: 1, probabilities: { none: 0.2, mild: 0.8 } },
      spoiler: { noul: 0.1 },
      question: { noul: 0.9 },
      spam: { noul: 0.05 },
      injection: { noul: 0.1 },
      topic: { choice: "gameplay" },
    },
  });
  assert.equal(extracted.toxic, 1);
  assert.equal(extracted.topic, "gameplay");
  assert.equal(extracted.injection_flag, false);
  assert.equal(
    extracted.toxic_conf,
    computeToxicConfidence({ probabilities: { none: 0.2, mild: 0.8 } }),
  );
});

test("checkTimeout trips on the configured hide count inside the window", () => {
  const state = newTimeoutState();
  const now = 1_000_000;
  assert.equal(checkTimeout(state, "ada", now, DEFAULT_POLICY), false);
  assert.equal(checkTimeout(state, "ada", now + 1000, DEFAULT_POLICY), false);
  assert.equal(checkTimeout(state, "ada", now + 2000, DEFAULT_POLICY), true);
});

test("recorded boss-fight chat is judged by the shipped policy", () => {
  const lookup = makeRecordedLookup("boss-fight");
  const actions = buildBossFight().map((msg) => {
    const raw = lookup(msg, []);
    return decide(extractAnswers(raw), DEFAULT_POLICY).action;
  });
  assert.ok(actions.includes("hidden"));
  assert.ok(actions.some((action) => action !== "hidden"));
});

test("policy settings round-trip through the shipped storage helpers", () => {
  const storage = memoryStorage();
  const next: ModPolicy = { ...DEFAULT_POLICY, hide_toxic: 1 };
  assert.deepEqual(loadPolicy(storage), DEFAULT_POLICY);
  savePolicy(storage, next);
  const again = memoryStorage();
  again.setItem(POLICY_STORAGE_KEY, storage.getItem(POLICY_STORAGE_KEY)!);
  assert.equal(loadPolicy(again).hide_toxic, 1);
  assert.equal(readStoredJson(again, POLICY_STORAGE_KEY, DEFAULT_POLICY).hide_toxic, 1);
  writeStoredJson(again, "modsquad.other", { ok: true });
  assert.deepEqual(readStoredJson(again, "modsquad.other", { ok: false }), { ok: true });
  writeStoredJson(again, POLICY_STORAGE_KEY, "{");
  assert.deepEqual(readStoredJson(again, "missing", DEFAULT_POLICY), DEFAULT_POLICY);
});
