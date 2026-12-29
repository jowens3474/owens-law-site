// Run with: node --test scripts/laws-desk.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { researchLoop, MAX_ITERATIONS, DRAFT_RESERVE, validate, reviseDraft, reviseWithFormatPass, revisionFeedback, wordCount, cutBudgets, entryWarnings, warningFeedback } from "./laws-desk.mjs";

const FIELDS = ["whatItDoes", "whyItHappened", "whatsBehindIt", "whatItCosts", "whatChangesForYou", "watchFor"];
const URLS = ["https://example.com/a", "https://example.com/b"];

// A sentence of exactly `n` words.
const sentence = (n, tag) => `${Array.from({ length: n }, (_, i) => `word${tag}${i}`).join(" ")}.`.replace(/^w/, "W");
const paragraph = (sentences, words, tag) => Array.from({ length: sentences }, (_, i) => sentence(words, `${tag}${i}`)).join(" ");

function lawWith(paragraphsPerField, sentencesPer, wordsPer) {
  const law = {
    slug: "state-sets-new-fee-rule",
    bill: "HB 100",
    title: "State sets a new fee rule",
    session: "2026 Regular Session",
    becameLaw: "signed",
    effective: "2026-07-01",
    topics: ["Schools"],
    oneSentence: "The state sets a new fee rule for every public school district in the state.",
    jackson: [],
    note: "The Wire read the bill text and one news report. It did not contact the sponsor.",
    sources: URLS.map((url, i) => ({ name: `Source ${i}`, url })),
  };
  for (const key of FIELDS) {
    law[key] = Array.from({ length: paragraphsPerField }, (_, p) => paragraph(sentencesPer, wordsPer, `${key}${p}`));
  }
  return law;
}

const fetched = new Set(URLS.map((u) => u));
const check = (law) => validate(law, "", fetched);

const good = () => lawWith(1, 4, 18); // 6 x 72 + 15 = 447 words, inside every limit
const tooLong = () => lawWith(2, 4, 18); // 6 x 144 + 15 = 879 words
const longParagraph = () => {
  const law = good();
  law.whatsBehindIt = [paragraph(6, 12, "x")]; // 6 sentences, limit 4
  return law;
};

// A stand-in for the model: each call to chat.completions.create returns the
// next scripted draft as a publish_law call.
function stubClient(drafts) {
  const calls = [];
  return {
    calls,
    chat: {
      completions: {
        create: async (req) => {
          calls.push(req);
          const draft = drafts[Math.min(calls.length - 1, drafts.length - 1)];
          return {
            choices: [{
              finish_reason: "tool_calls",
              message: {
                role: "assistant",
                content: null,
                tool_calls: [{ id: `call${calls.length}`, type: "function", function: { name: "publish_law", arguments: JSON.stringify(draft) } }],
              },
            }],
          };
        },
      },
    },
  };
}

const rejectedFrom = (law) => ({ candidate: law, errors: check(law) });

// 6 x 36 + 15 = 231 words: short, nothing else wrong.
const tooShort = () => lawWith(1, 2, 18);
// Over the word ceiling and nothing else: one more hard failure to send a draft back.
const badDate = (law) => ({ ...law, effective: "July 2026" });

// An entry of exactly `n` words, in paragraphs inside every sentence limit.
function lawOfWords(n) {
  const law = good();
  const extra = n - wordCount(law);
  const pad = [];
  for (let left = extra; left > 0; left -= 40) pad.push(sentence(Math.min(40, left), `pad${left}`));
  law.jackson = Array.from({ length: Math.ceil(pad.length / 4) }, (_, i) => pad.slice(i * 4, i * 4 + 4).join(" "));
  assert.equal(wordCount(law), n);
  return law;
}

test("fixtures: the good draft passes; only the word ceiling fails, the rest warn", () => {
  assert.deepEqual(check(good()), []);
  assert.deepEqual(entryWarnings(good()), []);
  assert.ok(check(tooLong()).some((e) => e.startsWith("entry is too long")));
  assert.deepEqual(check(longParagraph()), []);
  assert.ok(entryWarnings(longParagraph()).some((w) => /a paragraph has 6 sentences \(limit 4\)/.test(w)));
});

test("under 420 words warns; 851 still fails", () => {
  assert.deepEqual(check(tooShort()), []);
  assert.deepEqual(entryWarnings(tooShort()), ["entry is too short (231 words; aim for 450 to 800)"]);
  assert.deepEqual(check(lawOfWords(850)), []);
  assert.deepEqual(check(lawOfWords(851)), ["entry is too long (851 words; aim for 450 to 800)"]);
});

test("a long sentence warns", () => {
  const law = good();
  law.whatItDoes = [sentence(45, "z")];
  assert.deepEqual(check(law), []);
  assert.ok(entryWarnings(law).some((w) => /^whatItDoes: a sentence runs over 40 words/.test(w)));
});

test("a draft with only warnings publishes on the first attempt, with no revision", async () => {
  const draft = tooShort();
  draft.whatsBehindIt = longParagraph().whatsBehindIt;
  const client = researcher(draft, 1);
  const result = await researchLoop(client, [], "", new Set(URLS), deps());
  assert.equal(result.law.slug, "state-sets-new-fee-rule");
  assert.equal(result.rejected, null);
  assert.equal(client.calls.length, 1);
});

test("an unfetched source still fails, warnings or not", () => {
  const law = tooShort();
  law.sources = [{ name: "Never read", url: "https://example.com/never-fetched" }, law.sources[0]];
  assert.deepEqual(check(law), [
    "sources not fetched with fetch_url, so they cannot be listed: https://example.com/never-fetched",
    "at least two listed sources must be pages you fetched",
  ]);
});

test("warnings ride along on a revision request, marked optional", () => {
  const law = badDate(longParagraph());
  const [required, optional] = revisionFeedback(law, check(law)).split("Not required, but worth fixing while you are at it:");
  assert.match(required, /effective must be an ISO date/);
  assert.doesNotMatch(required, /limit 4/);
  assert.match(optional, /whatsBehindIt paragraph 1 has 6 sentences, limit 4/);
  assert.equal(revisionFeedback(longParagraph(), check(longParagraph())), "");
});

test("feedback: one line for a short entry, one for long paragraphs and sentences", () => {
  const longer = "Feedback for next time: Great job. Next one, make it longer.";
  const format = "Feedback for next time: Great job. Next one, keep paragraphs to 4 sentences and sentences under 40 words.";
  assert.deepEqual(warningFeedback([]), []);
  assert.deepEqual(warningFeedback(entryWarnings(tooShort())), [longer]);
  assert.deepEqual(warningFeedback(entryWarnings(longParagraph())), [format]);
  const both = tooShort();
  both.whatsBehindIt = longParagraph().whatsBehindIt;
  both.whatItDoes = [sentence(45, "z")];
  assert.deepEqual(warningFeedback(entryWarnings(both)), [longer, format]);
});

test("revision feedback gives per-section word budgets for an over-long draft", () => {
  const law = tooLong();
  const text = revisionFeedback(law, check(law));
  assert.match(text, /Total words 879, limit 850/);
  assert.match(text, /to its budget or under: .*whatItDoes \d+ words \(now 144\)/);
  assert.match(text, /about 700/);
});

test("the retry fixes it: a shorter draft is accepted", async () => {
  const bad = tooLong();
  const client = stubClient([good()]);
  const messages = [];
  const result = await reviseDraft(client, messages, rejectedFrom(bad), "", fetched);
  assert.equal(client.calls.length, 1);
  assert.deepEqual(result.errors, []);
  assert.equal(result.law.slug, "state-sets-new-fee-rule");
  assert.ok(wordCount(result.law) <= 850);
  // The model was shown the specific failure.
  assert.match(messages[0].content, /Total words 879/);
});

test("the retry gives up after one rewrite: a second bad draft is not retried again", async () => {
  const client = stubClient([tooLong(), good()]);
  const result = await reviseDraft(client, [], rejectedFrom(tooLong()), "", fetched);
  assert.equal(client.calls.length, 1, "only one rewrite is requested");
  assert.equal(result.law, null);
  assert.ok(result.errors.some((e) => e.startsWith("entry is too long")));
});

test("the checks still apply after the retry: a rewrite that is still too long is rejected", async () => {
  const client = stubClient([tooLong()]);
  const result = await reviseDraft(client, [], rejectedFrom(tooLong()), "", fetched);
  assert.equal(result.law, null);
  assert.ok(result.errors.some((e) => e.startsWith("entry is too long")));
});

test("after the retry, a rewrite with only a long sentence is accepted", async () => {
  const rewrite = good();
  rewrite.whatItDoes = [sentence(45, "z")];
  const client = stubClient([rewrite]);
  const result = await reviseDraft(client, [], rejectedFrom(tooLong()), "", fetched);
  assert.deepEqual(result.errors, []);
  assert.equal(result.law.slug, "state-sets-new-fee-rule");
});

test("format pass: only the word ceiling after the revision gets one more pass, which is accepted", async () => {
  const client = stubClient([tooLong(), good()]);
  const messages = [];
  const result = await reviseWithFormatPass(client, messages, rejectedFrom(tooLong()), "", fetched);
  assert.equal(client.calls.length, 2);
  assert.deepEqual(result.errors, []);
  assert.equal(result.law.slug, "state-sets-new-fee-rule");
  const requests = messages.filter((m) => m.role === "user");
  assert.match(requests[1].content, /Total words 879, limit 850/);
});

test("format pass: a rewrite with only warnings gets no extra pass", async () => {
  const client = stubClient([longParagraph(), good()]);
  const result = await reviseWithFormatPass(client, [], rejectedFrom(tooLong()), "", fetched);
  assert.equal(client.calls.length, 1);
  assert.deepEqual(result.errors, []);
});

test("format pass: a format error plus any other error gets no extra pass", async () => {
  const mixed = badDate(tooLong());
  const client = stubClient([mixed, good()]);
  const result = await reviseWithFormatPass(client, [], rejectedFrom(tooLong()), "", fetched);
  assert.equal(client.calls.length, 1);
  assert.equal(result.law, null);
  assert.deepEqual(result.errors, check(mixed));
});

test("format pass: an extra pass that still fails is rejected, with no third revision", async () => {
  const client = stubClient([tooLong(), tooLong(), good()]);
  const result = await reviseWithFormatPass(client, [], rejectedFrom(tooLong()), "", fetched);
  assert.equal(client.calls.length, 2);
  assert.equal(result.law, null);
  assert.deepEqual(result.errors, check(tooLong()));
});

test("cut budgets: every budget is at most the current count and a multiple of 5", () => {
  const law = tooLong();
  const budgets = cutBudgets(law);
  assert.ok(budgets.length > 0);
  for (const b of budgets) {
    assert.ok(b.budget <= b.now, `${b.key} budget ${b.budget} > now ${b.now}`);
    if (b.key !== "oneSentence") assert.equal(b.budget % 5, 0, b.key);
  }
});

test("cut budgets: oneSentence gets the 25-word budget only when it is over 25 words", () => {
  const short = tooLong();
  assert.ok(!cutBudgets(short).some((b) => b.key === "oneSentence"));
  const long = tooLong();
  long.oneSentence = sentence(28, "o");
  const one = cutBudgets(long).find((b) => b.key === "oneSentence");
  assert.deepEqual([one.budget, one.now], [25, 28]);
});

test("cut budgets: a tiny section is never budgeted below the floor", () => {
  const law = tooLong();
  law.watchFor = [sentence(41, "t")]; // 41 words now; proportional budget would be about 33
  law.whatItDoes = [paragraph(4, 40, "big"), paragraph(4, 40, "big2"), paragraph(4, 40, "big3")];
  const budgets = cutBudgets(law);
  for (const b of budgets) if (b.key !== "oneSentence") assert.ok(b.budget >= 30, `${b.key} ${b.budget}`);
});

test("the too-long request aims for 450 to 700; the too-short one keeps 450 to 800", () => {
  const long = tooLong();
  assert.match(revisionFeedback(long, check(long)), /aim for 450 to 700\)/);
  const short = good();
  short.whatItDoes = [sentence(45, "s").split(" ").slice(0, 12).join(" ") + "."];
  short.whyItHappened = short.whatsBehindIt = short.whatItCosts = short.whatChangesForYou = short.watchFor = short.whatItDoes;
  assert.ok(entryWarnings(short).some((w) => w.startsWith("entry is too short")));
  assert.match(revisionFeedback(badDate(short), check(badDate(short))), /usual minimum 420 \(aim for 450 to 800\)/);
});

test("the entry-point guard starts a run when launched through a symlink", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "laws-link-"));
  const link = join(dir, "laws-desk-link.mjs");
  try {
    symlinkSync(join(dirname(fileURLToPath(import.meta.url)), "laws-desk.mjs"), link);
  } catch (e) {
    if (e.code === "EPERM") return t.skip("sandbox refused to create a symlink (EPERM)");
    throw e;
  }
  try {
    const env = { ...process.env };
    delete env.DEEPSEEK_API_KEY;
    const out = spawnSync(process.execPath, [link], { env, encoding: "utf8" });
    assert.match(out.stdout + out.stderr, /Missing DEEPSEEK_API_KEY/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// A model that keeps researching. Each turn it calls web_search and fetch_url
// until turn `draftOn`, when it calls publish_law with `draft` (never, if null).
function researcher(draft, draftOn) {
  const calls = [];
  const tc = (id, name, args) => ({ id, type: "function", function: { name, arguments: JSON.stringify(args) } });
  return {
    calls,
    chat: {
      completions: {
        create: async (req) => {
          calls.push({ tool_choice: req.tool_choice, messages: req.messages.map((m) => ({ ...m })) });
          const n = calls.length;
          const tool_calls = draft && n >= draftOn
            ? [tc(`p${n}`, "publish_law", draft)]
            : [tc(`s${n}`, "web_search", { query: `q${n}` }), tc(`f${n}`, "fetch_url", { url: URLS[0] }), tc(`g${n}`, "fetch_url", { url: URLS[1] })];
          return { choices: [{ finish_reason: "tool_calls", message: { role: "assistant", content: null, tool_calls } }] };
        },
      },
    },
  };
}

function deps() {
  const seen = { search: 0, fetch: 0 };
  return {
    seen,
    webSearch: async () => { seen.search++; return "results"; },
    fetchUrl: async () => { seen.fetch++; return { contentType: "text/html", text: "page" }; },
  };
}

const FIRST_DRAFT_TURN = MAX_ITERATIONS - DRAFT_RESERVE + 1;
const isDraftNow = (m) => m.role === "user" && /^Research is over\./.test(m.content);

test("research loop: the draft instruction is sent when the reserve is reached; publish_law is not forced yet", async () => {
  const client = researcher(good(), FIRST_DRAFT_TURN);
  const d = deps();
  const result = await researchLoop(client, [], "", new Set(), d);
  assert.equal(result.law.slug, "state-sets-new-fee-rule");
  assert.equal(client.calls.length, FIRST_DRAFT_TURN);
  for (let i = 0; i < FIRST_DRAFT_TURN - 1; i++) {
    assert.equal(client.calls[i].tool_choice, "auto");
    assert.ok(!client.calls[i].messages.some(isDraftNow), `no instruction before turn ${FIRST_DRAFT_TURN}`);
  }
  const last = client.calls[FIRST_DRAFT_TURN - 1];
  assert.equal(last.tool_choice, "auto");
  assert.equal(last.messages.filter(isDraftNow).length, 1);
  assert.equal(d.seen.fetch, 2 * (FIRST_DRAFT_TURN - 1));
});

test("research loop: research tools are refused once drafting starts", async () => {
  const client = researcher(good(), FIRST_DRAFT_TURN + 1); // researches on the first drafting turn too
  const d = deps();
  const result = await researchLoop(client, [], "", new Set(), d);
  assert.ok(result.law);
  assert.equal(d.seen.search, FIRST_DRAFT_TURN - 1, "no search ran after the reserve point");
  assert.equal(d.seen.fetch, 2 * (FIRST_DRAFT_TURN - 1), "no fetch ran after the reserve point");
  const final = client.calls[client.calls.length - 1].messages;
  const declined = final.filter((m) => m.role === "tool" && /^Declined\./.test(m.content));
  assert.equal(declined.length, 3);
});

test("research loop: a draft written in the reserve goes through the normal validator", async () => {
  const bad = tooLong();
  const client = researcher(bad, FIRST_DRAFT_TURN);
  const result = await researchLoop(client, [], "", new Set(URLS), deps());
  assert.equal(result.law, null);
  assert.ok(result.rejected, "the over-long draft is held for the revision pass");
  assert.ok(result.lastErrors.some((e) => e.startsWith("entry is too long")));
});

test("research loop: sourcing is still enforced (a draft citing pages never fetched is rejected)", async () => {
  const unsourced = good();
  unsourced.sources = [{ name: "Never read", url: "https://example.com/never-fetched" }];
  const client = researcher(unsourced, FIRST_DRAFT_TURN);
  const result = await researchLoop(client, [], "", new Set(), deps());
  assert.equal(result.law, null);
  assert.ok(result.rejected);
});

test("research loop: a model that never drafts stops at the cap and yields nothing", async () => {
  const client = researcher(null, 0);
  const d = deps();
  const result = await researchLoop(client, [], "", new Set(), d);
  assert.equal(result.law, null);
  assert.equal(result.rejected, null);
  assert.equal(client.calls.length, MAX_ITERATIONS);
  assert.equal(d.seen.fetch, 2 * (FIRST_DRAFT_TURN - 1));
});

test("research loop: tool_choice is auto on turns 12-13 and forced to publish_law only on turn 14", async () => {
  const client = researcher(null, 0);
  await researchLoop(client, [], "", new Set(), deps());
  assert.equal(client.calls.length, 14);
  for (let turn = 1; turn <= 13; turn++) assert.equal(client.calls[turn - 1].tool_choice, "auto", `turn ${turn}`);
  assert.deepEqual(client.calls[13].tool_choice, { type: "function", function: { name: "publish_law" } });
});

for (const notLawTurn of [12, 13]) {
  test(`research loop: report_not_law at iteration ${notLawTurn} returns notLaw`, async () => {
    const calls = [];
    const client = {
      chat: {
        completions: {
          create: async (req) => {
            calls.push(req.tool_choice);
            const n = calls.length;
            const tool_calls = n === notLawTurn
              ? [{ id: `n${n}`, type: "function", function: { name: "report_not_law", arguments: JSON.stringify({ reason: "The bill died in committee." }) } }]
              : [{ id: `s${n}`, type: "function", function: { name: "web_search", arguments: JSON.stringify({ query: `q${n}` }) } }];
            return { choices: [{ finish_reason: "tool_calls", message: { role: "assistant", content: null, tool_calls } }] };
          },
        },
      },
    };
    const result = await researchLoop(client, [], "", new Set(), deps());
    assert.equal(result.law, null);
    assert.equal(result.notLaw, "The bill died in committee.");
    assert.equal(calls.length, notLawTurn);
    assert.equal(calls[notLawTurn - 1], "auto");
  });
}
