// Orientations for the missions in batch-e (see scripts/check-orientation.cjs). Types: ./types.ts.
import type { Orientation } from "./types";

export const orientations: Readonly<Record<string, Orientation>> = {
  "public-permit-discovery": {
    text: "The permit office, which issues permits such as for sidewalk cafés, is trialling Claude at two offices while the city council hears it. You answer for the trial, then write its record. Applicants should wait less; licensed staff still decide.",
    terms: ["chatbot", "FAQ bot", "hold tray", "sponsor", "turnaround", "holdout", "slice", "SLA", "ADR", "architecture decision record",
      "cost per resolution", "cost per resolved case", "retry", "stop rule", "staged rollout", "rollout", "binding constraint",
      "stakeholder requirements", "precheck", "pre-submission", "read-only", "issuance", "agent", "disclosure", "replay",
      "acceptance cases", "trace", "workflow", "fixed gates", "pilot"],
  },
  "library-retrieval-architecture": {
    text: "The archive's search finds procedures for researchers, and Claude answers from the passages it returns. You set up how the search works. Researchers should quickly get the current version of the right procedure, labelled with where it came from.",
    terms: ["retrieval", "accession", "accession numbers", "Accession ID", "revision headers", "exact-ID", "traces", "reranking",
      "p95", "recall", "slice", "fixed-length chunks", "metadata", "dense retrieval", "dense search", "lexical", "semantic",
      "paraphrases", "indexed", "ingestion", "payloads", "trace IDs", "request ID", "provider request ID", "gateway", "latency",
      "fixture", "propagate", "tokens"],
  },
  "professional-eval-gate": {
    text: "A support team answers customers of four offices about refunds, bills, memberships, small grants and supplier forms, and is testing a new version of its Claude assistant. You write the tests and trial rules it must pass first.",
    terms: ["evaluation gate", "release gate", "eval", "canary", "canary feed", "labelled corpus", "corpus", "promotion rules",
      "promotion", "blended score", "handle time", "pilot-v2", "slice", "per-slice", "trials", "nondeterminism", "grader",
      "model judge", "LLM-as-judge", "calibration", "randomized canary", "guardrail metric", "stop rule", "regression",
      "escalation", "grounding", "handoff", "candidate arm", "canary arms", "rollback", "confound", "false exclusion", "p95",
      "API errors", "Schema-valid", "cost per resolution", "tokens", "rubric", "metric", "replay", "trace"],
  },
  "market-scale": {
    text: "Claude reviews the market's vendor files, deciding whether each is complete, missing a document, or excused by a signed waiver. You build its requests, tests and cost check. Answers must be accurate, fast and affordable.",
    terms: ["prompt caching", "cache_control", "breakpoint", "cache", "prefix", "shared prefix", "cache_read_input_tokens",
      "cache_creation_input_tokens", "placeholders", "metadata", "waiver", "disposition", "holdout", "holdout set", "edge cases",
      "recorded builds", "faulty builds", "CI", "deployment", "latency", "latency_ms", "p95", "MTok", "TTL", "tokens",
      "usage fields", "usage object", "context assembly", "compacted summary", "transcript", "superseded", "cross-references",
      "request-builder.ts", "Messages API", "max_tokens", "ephemeral", "assertions", "rubric", "claude-opus-5-5", "Sonnet",
      "regression", "replay", "trace"],
  },
  "tenant-tools": {
    text: "Three repair shops share one lookup service that their Claude assistants use for repairs, billing and bookings. You write its access rules. Each shop must see only its own records, and each assistant only the tools it needs.",
    terms: ["tenant", "tenant scope", "tenant isolation", "tenant_id", "verified token", "token.tenant_id", "body.tenant",
      "x-tenant header", "gateway", "endpoint", "bulk endpoint", "versioned", "CSV", "tools/list", "tools/call", "authz.json",
      "authorization", "server-side", "authenticated identity", "Least-privilege", "capability matrix", "service identity",
      "tool catalog", "allowlist", "wildcards", "prompt injection", "triage", "assistant contracts", "client apps",
      "data layer", "MCP", "deterministic", "progressive capability discovery", "system-prompt", "UI",
      "tool schemas", "day-first", "month-first", "model turn", "injected", "planted instruction", "replay", "agent", "lookup",
      "API", "trace"],
  },
  "community-controls": {
    text: "A community programs office's Claude assistant starts paying grants and searching for residents next week. You decide, then set, its controls: payments match real sign-offs, residents' words stay private, deletions reach every copy, and residents hear the truth.",
    terms: ["approval ledger", "write access", "pending writes", "write guard", "write_guard", "diagnostics", "diagnostic export",
      "retention", "retention map", "data map", "isError", "timeout", "timed out", "upstream", "rate_limited", "trace_id",
      "request_body", "latency_ms", "metadata", "Files API", "model provider", "source-db", "source system", "delete API",
      "bound_to", "v3", "v4", "v7", "human-in-the-loop", "separation of duties", "untrusted", "redact", "encrypt",
      "encryption", "payee", "arrears", "semantic index", "lookup", "replay", "outage", "trace", "API"],
  },
  "regional-operations": {
    text: "Priya's team leaves a residents' service tonight, and Devon's team takes it over. You handle the outage that's live now and write the handover binder, so Devon's shift can run it alone.",
    terms: ["r17", "W-19", "W-31", "deploy", "deployment", "deploy diff", "service account", "write scope", "scopes", "on-call",
      "pager", "runbook", "handoff", "fixture", "fixtures", "importer", "--discard-partial", "half-written", "checkpoint",
      "graceful degradation", "fallback", "log levels", "repository", "repo", "wiki", "SKILL.md", "Agent Skill",
      "confidence scores", "contract owner", "POST", "GET", "deduplication", "preflight", "commits", "untracked", "synthesis",
      "guardrail", "#incident", "trace", "escalation", "latency", "outage", "retrieval"],
  },
  "support-pilot": {
    text: "A support team will trial a Claude model on customer tickets, forty of them disputes. You choose the model and the rules around it. Replies must stay within speed and cost limits, and every dispute needs a staff decision.",
    terms: ["pilot", "p95", "p95 latency", "latency", "cost per resolution", "cost per resolved case", "disputed tickets",
      "stop rule", "rollback", "rollout", "promotion", "approval gate", "human-in-the-loop", "Post-hoc", "self-critique",
      "escalation", "controlled trial", "sponsor", "critical path", "replay", "safety gate", "operational gate"],
  },
};
