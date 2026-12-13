# Independent editorial verification

Connected to the news desk (scripts/autopilot.mjs) and the Morning Brief through
`desk.mjs`, controlled by VERIFY_MODE in each desk workflow (off, shadow, enforce).
The verifier model is `chat-model.mjs` (Groq, OpenAI-compatible; the writer is
DeepSeek). Records are sealed with `seal.mjs` to data/verify/records/ and opened
only on the publisher's Mac. Enforcement state lives in data/verify/state.json
(`file-store.mjs`).

Plain Node modules with injected dependencies. Apart from `chat-model.mjs` and
`desk.mjs`, which build the production model and store, no module calls a model
or opens a socket by itself; `model`, `fetchImpl`, `resolveImpl` and `store` are
passed in.
Run the tests with `node --test "scripts/lib/verify/*.test.mjs"`.

## What each module guarantees

- `fetch-guard.mjs`: only http(s) to allowlisted hosts; every resolved address
  (and literal IPs in decimal, hex, octal, IPv6 and mapped forms, plus
  `localhost`) must be public; redirects are followed manually (max 3) and each
  hop is re-validated; size cap, timeout, text/JSON/PDF only (PDF flagged
  `binary`, never parsed). Errors carry a `reason` code.
- `claims.mjs`: model-proposed claims are kept only if their sentence appears
  verbatim in the story. EVERY story sentence (headline included) must be
  covered by a claim, else it is listed in `uncovered`; only boilerplate lines
  ("This story will be updated.") are exempt; length never exempts a sentence.
  Verified fields: headline, title, seoTitle, summary, dek, description and
  body (string or array of strings); another non-empty text field, or a
  malformed body, holds (`unverified_field` / `malformed_story`). All text,
  story and evidence, goes through `normalizeText` (NFKC, zero-width/bidi
  stripped, quote marks folded to `"`, Unicode digits to ASCII). A claim whose `speaker` differs from the speaker derived
  from its own sentence is discarded (`speaker_mismatch`).
- `judge.mjs`: windows are located in code; no window means `unsupported`
  without calling the model. Which checks run is decided from the SENTENCE, not
  from `claim.type`/`claim.speaker` (the model may only add checks): a quotation
  mark runs the quote path (every quoted span verbatim in evidence, speaker
  derived from the sentence and attributed to the quote in evidence, else
  `cannot_check`); a digit or number word runs the number path (digits and
  words normalize to one magnitude and unit); a month name, 4-digit year or
  weekday+date runs the date path (month, day, year and weekday must match).
  All applicable paths must pass. Unparseable number words are `cannot_check`.
  Checks can only downgrade the model's verdict.
- `risk.mjs`: rule families (including an accusation-verb family with a named
  person or office just before it) plus watchlist plus model; the more severe
  wins; model failure is `unclassifiable` (treated as high).
- `signals.mjs`: sentence-level facts shared by claims and judge (quote spans,
  speaker derivation, date signals, coverage exemptions).
- `gate.mjs`: the verdict is computed in code. Approve needs low risk, every
  claim supported (and at least one), at least one source fetched by the gate
  (else hold `no_verifiable_claims`), nothing uncovered, every cited source fetched by the gate
  (desk-supplied text is ignored). Enforce/degraded hold on any dependency
  failure; once enforcement is recorded, `shadow` throws `ModeError`. `release`
  in enforce/degraded is re-derived from the record itself.
- `effects.mjs`: durable intent before execute; lookup decides retries
  (`done` / `absent` / `unknown` -> `held_unknown`); stale fencing tokens are
  rejected; same-process concurrent callers coalesce, cross-process callers
  race on compare-and-set (the default 5-minute `leaseMs` answers `in_progress`).

## Not yet built

- Pinning the connection to the validated IP (DNS rebinding between validation
  and connect); needs a custom dispatcher in the service.
- PDF text extraction; binary sources always yield `cannot_check`.
- The file store (`file-store.mjs`) relies on each desk workflow's concurrency
  group for exclusive access; it is not atomic across processes. `enforcementActivatedAt` is not protected against a
  concurrent shadow/enforce race.
- Prompt tuning. Claim-to-source matching: the extractor is shown the URLs the
  desk read and picks one per claim; a wrong pick makes that claim fail.
- Known heuristics (all lean toward holding): sentence splitting keeps quoted
  spans whole and merges only listed abbreviations and known initials patterns
  ("John F. Kennedy" yes, "Plan B." no; an abbreviation at a true sentence end
  such as "Ave." merges); speaker derivation needs "Name said"/"said Name"
  within 80 characters of the quote, so "Jones, the mayor, said" and scare
  quotes without a speaker are `cannot_check`; number and date checks look only
  inside ~600-character windows around the quote/claim tokens, so a figure far
  from them in the source is `unsupported`; vague counts ("dozens", "hundreds",
  fractions) are `cannot_check`; capitalized "Jan"/"May"/"March" read as
  months; the accusation rule treats role nouns, pronouns and capitalized words
  before the verb as "a named subject"; rule families are keyword-based and
  will over-hold; the gate still trusts the model's `source_says` only after
  code verifies it appears in the evidence.
- `performEffect` leases default to 5 minutes (`DEFAULT_LEASE_MS`): a second
  caller during a live lease gets `in_progress` and does not execute; a crashed
  worker's intent blocks retries until the lease expires. `leaseMs: 0` disables
  it (lookup alone decides) and is unsafe across processes.

## Left to the verifier model; to be measured in shadow trial

- Negation and antonyms ("approved" vs "rejected") are not detected in code.
- Figures are not bound to their subject ("the plant cost 4 million" vs the library).
- Claims are not matched to the specific cited source; evidence is pooled.
