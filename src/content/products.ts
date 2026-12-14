// Product case files. Every claim carries receipts: files in the product's repo
// (linked at HEAD, the default branch) or public pages. Wording follows each
// product's own README; nothing here should claim more than the README does.

export interface Receipt {
  label: string;
  /** Path inside the product repo, linked at HEAD. */
  path?: string;
  /** Any other public URL. */
  href?: string;
}

export interface Claim {
  text: string;
  receipts: Receipt[];
}

export interface Product {
  slug: string;
  name: string;
  kind: string;
  tagline: string;
  repo: string;
  /** False while the repo is private: paths render as text, not links. */
  repoPublic: boolean;
  version?: string;
  license: string;
  links: { label: string; href: string }[];
  problem: string;
  claims: Claim[];
  checks: string[];
  notYet: string[];
  stack: string[];
  visual: "honestfit" | "gworker" | "dissent" | "cli";
}

export const products: Product[] = [
  {
    slug: "honestfit",
    name: "Honestfit",
    kind: "Web app · open source",
    tagline: "Tailor your resume to each job, without making things up.",
    repo: "jadibdev/honestfit",
    repoPublic: true,
    license: "MIT",
    links: [
      { label: "Live demo", href: "https://honestfit.vercel.app" },
      { label: "Example result, no login", href: "https://honestfit.vercel.app/example" },
    ],
    problem:
      "Most AI resume tools optimize for keyword match. That tends to produce a resume with skills you don't have, which falls apart in the first interview. Honestfit takes the opposite trade: a lower match score you can defend beats a high one you can't.",
    claims: [
      {
        text: "It lists the claims it added that your resume doesn't back up, so you can fix them before you send it.",
        receipts: [
          { label: "honesty_warnings in the generator", path: "src/lib/generator.ts" },
          { label: "See it on the example result", href: "https://honestfit.vercel.app/example" },
        ],
      },
      {
        text: "Bring your own key: it's stored in your browser and sent per request. The server doesn't store or log it.",
        receipts: [
          { label: "Per-request key handling", path: "src/lib/ai/byok.ts" },
          { label: "Log and Sentry redaction", path: "src/lib/ai/redact.ts" },
          { label: "Redaction tests", path: "src/lib/ai/redact.test.ts" },
        ],
      },
      {
        text: "On a hosted deployment, rate limiting fails closed: without Redis, limited routes return 503 instead of running unlimited.",
        receipts: [
          { label: "Fail-closed limiter", path: "src/lib/ratelimit.ts" },
          { label: "Limiter tests", path: "src/lib/ratelimit.test.ts" },
        ],
      },
      {
        text: "Row-level security on every table, with the schema and its access rules tested in PGlite as part of the unit tests.",
        receipts: [
          { label: "Schema tests", path: "supabase/test/schema.test.ts" },
          { label: "Baseline migration", path: "supabase/migrations/20261127000100_baseline.sql" },
        ],
      },
      {
        text: "A circuit breaker per hashed API key, so one failing key or provider doesn't block everyone else.",
        receipts: [{ label: "Circuit breaker", path: "src/lib/ai/byok.ts" }],
      },
    ],
    checks: [
      "The model audits its own output against your original resume and lists what it added.",
      "Rewritten phrases are shown next to your originals.",
      "CI runs type-check, lint, unit tests and the build with no secrets. Opt-in LLM evals run separately.",
    ],
    notYet: [
      "The honesty check is the same model checking itself, not a separate verifier, so it can miss things. Read the result before you send it.",
      "The prompt's rules against inventing employers, titles or skills are instructions to the model, not guarantees.",
      "PDF resumes only.",
    ],
    stack: ["Next.js", "Supabase", "OpenAI-compatible APIs", "Upstash Redis", "Playwright", "Vitest"],
    visual: "honestfit",
  },
  {
    slug: "g-worker",
    name: "G-worker",
    kind: "Self-hosted agent · open source",
    tagline: "An AI assistant for Gmail that writes reply drafts, and never sends one without your click.",
    repo: "jadibdev/g-worker",
    repoPublic: true,
    license: "Apache-2.0",
    links: [{ label: "Live demo, no login", href: "https://gworker-demo.vercel.app" }],
    problem:
      "An email agent that sends on its own turns every model mistake, and every prompt injection hidden in an email, into something said to a customer under your name. G-worker reads the inbox, sorts it and drafts replies, but the only thing it can do in Gmail is leave a draft. When it doesn't know enough to answer, it asks you instead of guessing.",
    claims: [
      {
        text: "Drafts only: the background worker creates Gmail drafts and never calls a send endpoint. Mail leaves only when a person sends it.",
        receipts: [
          { label: "ADR 0001: drafts only", path: "docs/adr/0001-drafts-only.md" },
          { label: "drafts.create in the worker", path: "agents/gmail-worker/index.js" },
        ],
      },
      {
        text: "A second model pass judges each confident draft for faithfulness, relevance, tone and real attachments. A rejected draft becomes a card that asks you for context.",
        receipts: [
          { label: "evaluateDraft()", path: "packages/adk/src/ai/aiClient.ts" },
          { label: "Judge and retry in the pipeline", path: "agents/gmail-worker/index.js" },
          { label: "See a rejection in the demo", href: "https://gworker-demo.vercel.app" },
        ],
      },
      {
        text: "Crash-safe: if the worker dies between creating a draft and recording it, the retry adopts that draft instead of writing a second one.",
        receipts: [
          { label: "ADR 0002: leases and reconciliation", path: "docs/adr/0002-lease-idempotency-and-crash-safe-drafts.md" },
          { label: "Crash-point tests", path: "agents/gmail-worker/__tests__/crashRecovery.test.js" },
        ],
      },
      {
        text: "Every draft and card carries a trace: the models used, each step's output and timing, and the reason for the decision. Raw prompts and email bodies are left out.",
        receipts: [{ label: "Pipeline trace", path: "agents/gmail-worker/lib/pipelineTrace.js" }],
      },
      {
        text: "Bring your own model: Gemini, OpenAI, Anthropic or any OpenAI-compatible endpoint, including a local Ollama. Gmail tokens are encrypted with AES-256-GCM at rest.",
        receipts: [
          { label: "Provider registry", path: "packages/adk/src/ai/providers.ts" },
          { label: "Token encryption", path: "packages/adk/src/utils/tokenCrypto.ts" },
        ],
      },
      {
        text: "The public demo is the real dashboard built in demo mode, which can't reach Gmail, a database or a model, whatever a visitor sends.",
        receipts: [
          { label: "Demo notes: the safety rule", path: "docs/DEMO.md" },
          { label: "Demo safety tests", path: "packages/dashboard/__tests__/demoSafety.test.ts" },
        ],
      },
    ],
    checks: [
      "18 eval cases, including red-team prompt-injection and data-exfiltration attempts, replayed in CI from recorded responses with no key.",
      "CI runs type-checks, the tests of all three packages with the store contract suite on Postgres 17, a demo-mode build and smoke test, and a docker compose boot that checks both health endpoints.",
      "The demo plays back a recorded run of the real pipeline with a real model, and its banner names the model and date.",
    ],
    notYet: [
      "The README calls it a work in progress. It started as a hosted product, which has shut down; this is the self-hosted, open-source version.",
      "Self-hosting needs your own Google OAuth client, Postgres and model key.",
      "The judge is another model and can be wrong either way. What keeps a bad draft from reaching a customer is drafts-only, not the judge.",
    ],
    stack: ["Next.js", "Node", "Postgres", "Drizzle", "Vercel AI SDK", "Gmail API", "Docker Compose", "Vitest"],
    visual: "gworker",
  },
  {
    slug: "dissent",
    name: "Dissent",
    kind: "TypeScript library · npm",
    tagline: "Ask several AI models the same question, and see where they disagree before you ship.",
    repo: "jadibdev/dissent",
    repoPublic: true,
    version: "0.1.0",
    license: "Apache-2.0",
    links: [{ label: "npm", href: "https://www.npmjs.com/package/dissent" }],
    problem:
      "One model gives you one confident answer. Asking a second model to judge the first just adds another confident answer. Dissent treats models as witnesses: it collects their answers and lets code, not another model, show where they split.",
    claims: [
      {
        text: "The comparison is code, not another model. Identical inputs and outputs produce the same fingerprint and ledger.",
        receipts: [
          { label: "Field-by-field comparison", path: "src/compare/compare-fields.ts" },
          { label: "Comparison tests", path: "src/compare/compare-fields.test.ts" },
          { label: "Canonical hashing", path: "src/canonical/hash-input.ts" },
        ],
      },
      {
        text: "A confirmed or rejected verdict appears only with deterministic evidence such as tests or a typecheck. Otherwise it says uncertain, and a human decides.",
        receipts: [
          { label: "adjudicate()", path: "src/adjudicate.ts" },
          { label: "Adjudication tests", path: "src/adjudicate.test.ts" },
        ],
      },
      {
        text: "Failures are recorded, never hidden: timeouts, refusals, truncated or non-JSON output each get a named kind.",
        receipts: [{ label: "Failure taxonomy", path: "src/witness/classify-error.ts" }],
      },
      {
        text: "It flags when witnesses aren't independent: one shared provider, a duplicate model, or a model grading its own work.",
        receipts: [{ label: "Independence checks", path: "src/witness/independence.ts" }],
      },
      {
        text: "Model output is treated as untrusted and escaped before it reaches a report.",
        receipts: [
          { label: "Escaping", path: "src/render/escape.ts" },
          { label: "Sanitizing", path: "src/sanitize.ts" },
        ],
      },
    ],
    checks: [
      "Tested live against openai/gpt-4o-mini, google/gemini-2.5-flash and zai/glm-4.7-flash through the Vercel AI Gateway.",
      "A runnable example reviews a TypeScript diff with tsc as artifact evidence.",
    ],
    notYet: [
      "It compares and records. It doesn't verify truth, summarize opinions or vote a winner.",
      "Free-text fields aren't compared by default, because different models phrase the same idea differently.",
      "The offline receipt APIs are experimental and may change in a minor release.",
    ],
    stack: ["TypeScript", "Vercel AI SDK", "Zod", "Vitest", "tsdown"],
    visual: "dissent",
  },
  {
    slug: "dissent-cli",
    name: "Dissent CLI",
    kind: "CLI and MCP server · npm",
    tagline: "Multi-model code review from the terminal, in CI, or inside your coding agent.",
    repo: "jadibdev/dissent-cli",
    repoPublic: true,
    version: "0.1.0",
    license: "Apache-2.0",
    links: [{ label: "npm", href: "https://www.npmjs.com/package/dissent-cli" }],
    problem:
      "Dissent is a library. Most people want the answer in the place they already work: a terminal, a CI job, or an agent like Claude Code or Codex. Dissent CLI runs the review there and turns the result into an exit code a pipeline can act on.",
    claims: [
      {
        text: "Exit codes a pipeline can trust: a blocked verdict or a rejected check can never be suppressed.",
        receipts: [
          { label: "Exit-code precedence", path: "src/core/exit-codes.ts" },
          { label: "Exit-code tests", path: "src/core/exit-codes.test.ts" },
        ],
      },
      {
        text: "A review that only saw part of a large diff can never be upgraded to confirmed.",
        receipts: [
          {
            label: "README: partial-review honesty matrix",
            href: "https://github.com/jadibdev/dissent-cli#partial-review-verdict-honesty-matrix",
          },
        ],
      },
      {
        text: "Secret files and secrets in content are blocked before anything is sent to a model.",
        receipts: [
          { label: "Secrets filter", path: "src/core/secrets-filter.ts" },
          { label: "Config secret tests", path: "src/core/config-secrets.test.ts" },
        ],
      },
      {
        text: "Budget limits stop a run before it spends past --max-cost or --max-input-tokens.",
        receipts: [{ label: "Budget preflight", path: "src/core/pipeline/budget.ts" }],
      },
      {
        text: "A hardened stdio MCP server with four tools, plus a bundled skill you can install into Claude, Codex or Antigravity.",
        receipts: [
          { label: "MCP server", path: "src/mcp.ts" },
          { label: "Skill installer", path: "src/core/skill.ts" },
        ],
      },
    ],
    checks: [
      "Run your own checks with --check, such as tsc or your test suite, and their results settle the verdict instead of the models.",
      "Every review writes a versioned JSON envelope you can re-adjudicate later.",
    ],
    notYet: [
      "The default model pool is the low-cost one, a starting point rather than what it's tuned for.",
    ],
    stack: ["TypeScript", "Dissent", "MCP", "Vercel AI Gateway", "Vitest"],
    visual: "cli",
  },
];

export const receiptHref = (p: Product, r: Receipt): string | null => {
  if (r.href) return r.href;
  if (r.path && p.repoPublic) return `https://github.com/${p.repo}/blob/HEAD/${r.path}`;
  return null;
};
