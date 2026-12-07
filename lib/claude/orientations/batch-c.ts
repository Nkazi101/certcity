// Orientations for the missions in batch-c (see scripts/check-orientation.cjs). Types: ./types.ts.
import type { Orientation } from "./types";

export const orientations: Readonly<Record<string, Orientation>> = {
  "market-bulletin": {
    text: "Inez manages the market hall; each Friday Claude drafts the bulletin telling vendors when to arrive and what changed. First you sort today’s strips by hand, then rewrite the request Claude drafts from. Nothing goes out before Inez signs.",
    terms: ["acceptance cases", "liaison", "outbox", "form IDs", "delivery cutoff", "generation speed",
      "prompt chaining", "Task-specific prompt", "Human approval step", "trace", "bulletin-request.md", "prompt", "workflow", "HR", "salary band"],
  },
  "library-desk": {
    text: "Four reference librarians type patrons' questions into new chats in one shared Claude Project. You decide its rules, files, drive access and memory, so every new chat gives the same current answer and keeps patrons' details private.",
    terms: ["Project", "Project instructions", "Project knowledge", "knowledge files", "connector", "circulation records", "Restricted circulation",
      "FAQ", "rev 6", "ALK", "assistive listening kit", "PDF", "referral", "citations", "Project memory", "desk login"],
  },
  "school-notice-pilot": {
    text: "Jordan's school office has Claude draft replies to families; staff check every draft. You find what the reply prompt gets wrong, write version two, and keep the pilot board honest about the time saved.",
    terms: ["pilot", "workflow", "pilot board", "pilot report", "reply prompt", "sponsor", "intake", "Survey export", "rerun", "Rerun set", "R04", "F31",
      "v1", "Iterate", "iteration", "baseline", "unsupported claims", "unsupported generalization",
      "sampling bias", "net minutes", "Net effort", "source of truth", "reply-prompt.md", "pilot-report.md", "trace"],
  },
  "library-activity-kit": {
    text: "The library uses Claude for its summer children's program kit and catalog list. You decide each output's form, which model and effort setting reads each batch, and what goes in the team's Project. Only board-approved programs go out.",
    terms: ["acceptance cases", "Artifact", "Claude.ai", "Structured JSON output", "structured output", "Unstructured output", "JSON array",
      "array of strings", "program ID strings", "payload", "importer", "catalog loader", "parse", "parser", "consumer", "output contracts",
      "Catalog contract", "Model tier", "capability tier", "Model families", "Benchmark", "Reconciliation", "tagging", "difficult slice",
      "signed minutes", "conflicting minutes", "ideation", "extraction", "prompts", "handoff", "Context window", "Project knowledge", "validate",
      "effort setting", "Project"],
  },
  "kitchen-billing-audit": {
    text: "Lina's restaurant has Claude turn the till's weekly export into a billing summary. Every clerk's new chat starts from one shared card of instructions, which you fix. Refunds should lower the week's total, and the model bill should stay low.",
    terms: ["acceptance cases", "export", "Export B changelog", "ledger", "post as sales", "posts as a sale", "sign rule", "standing instructions",
      "high-cost route", "Lower-cost route", "Routing", "matched inputs", "prompt pinned", "prompt", "ambiguity signal", "Project instructions",
      "rubric", "grader", "firmware", "dpi", "hydration", "macro", "weekly-summary-template.md", "trace"],
  },
  "community-policy": {
    text: "Malik's office takes applications for limited training slots, and Claude sorts them and drafts replies. You decide what each paper may carry out of the office and who must say yes first, then write the office's release rules.",
    terms: ["redaction", "Redact", "PII", "Data minimization", "Claude Project", "Gmail connector", "connector", "High-risk recommendation", "IT", "intake",
      "Routing audit", "routing error", "referral", "bottleneck", "aggregate", "Subgroup", "disaggregated"],
  },
  "enrollment-replies": {
    text: "Jordan's school office has Claude draft replies to families from the papers in its Project. You check each draft, then write the checklist the office aides follow before replies go out. Families hear only what the school confirmed or decided.",
    terms: ["authoritative source", "Unsupported claim", "Human-in-the-loop", "Over-flagging"],
  },
};
