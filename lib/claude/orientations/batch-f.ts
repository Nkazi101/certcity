// Orientations for the missions in batch-f (see scripts/check-orientation.cjs). Types: ./types.ts.
import type { Orientation } from "./types";

export const orientations: Readonly<Record<string, Orientation>> = {
  "stadium-fallbacks": {
    text: "The ballpark’s guest assistant uses Claude to answer fans on game day. You set what it does when a reply fails. Fans should get an answer or a clear next step without using up the call allowance shared with ticketing.",
    terms: [
      "fallback", "retry", "retries", "rate limit", "rate_limit_error", "retry-after", "server errors", "api_error", "HTTP",
      "overloaded_error", "invalid_request_error", "max_tokens", "stop_reason", "end_turn", "refusal", "stop_details",
      "context window", "model_context_window_exceeded", "compacted", "a continuation", "model calls", "output tokens", "API",
      "JSON", "claude-sonnet-5-5", "claude-haiku-5-5", "Sonnet", "Haiku", "backoff", "circuit breaker", "retry budget",
      "backpressure", "retry storm", "degraded reply", "server-side", "error page", "trace", "on-call", "doubleheader",
      "inning", "first pitch", "season-ticket holders", "season holder", "MetroLink", "Step-free route", "Sensory-friendly",
      "concourse", "upper deck", "rideshare", "G-101",
    ],
  },
  "venue-agent-runtime": {
    text: "The arena’s guest agent uses Claude and helper agents to answer guests and issue refunds on event days. You decide how it runs and ships changes. Guests need true answers, single refunds and changes that can be undone fast.",
    terms: [
      "agent", "agent runtime", "acceptance cases", "orchestrator", "orchestration", "traces", "subagents", "worker", "fans out",
      "fan-out", "timeout", "timed out", "structured error contract", "handoff contract", "error field", "deploy", "redeploy",
      "side effects", "idempotency key", "idempotent", "checkpoint", "session persistence", "issue_refund",
      "pipeline", "code workflow", "workflow-to-agent spectrum", "will-call", "context usage", "tool results",
      "context editing", "clear_tool_uses", "memory tool", "compaction", "max_tokens", "8k", "harness", "prompt release",
      "v12", "rollback", "release artifacts", "immutable version", "progressive rollout", "transfer-rate gate", "transfers to staff",
      "flag rollback", "cohort", "offline suite", "metric", "grounding", "indexed", "re-index", "retrieval", "retrieved chunks",
      "reranking", "effective-date signal", "season holders", "production", "tool calls",
    ],
  },
  "theatre-incident-room": {
    text: "The theatre’s box office answers ticket questions with a Claude agent. One sold-out night it sent guests to seats that weren’t accessible. You lead the follow-up, so the team can see what failed, notice sooner and prevent a repeat.",
    terms: [
      "incident", "agent", "front-of-house", "rolled back", "site reliability engineer", "paged", "on-call", "API", "trace",
      "traces", "spans", "tool spans", "distributed trace", "agent loop", "tool calls", "token", "cache", "prompt capture",
      "logging backend", "telemetry", "instrumentation", "SLI", "error budget", "fast burn", "live traffic", "regression",
      "cohort", "acceptance cases", "harness", "replay", "re-index", "replica", "release gate", "monitor", "postmortem", "evals",
      "mitigation", "uniform sampling", "latency", "v9", "v4", "production",
    ],
  },
  "village-quality-desk": {
    text: "The plaza’s assistant answers guests’ questions with Claude. You decide how its new versions are tested and how cost and waiting time come down. Test results should earn staff trust, and the bill and waits should shrink without worse answers.",
    terms: [
      "prompt releases", "judge agreement", "model judge", "LLM-as-judge", "calibration", "rubric", "length bias",
      "labeled set", "staff labels", "held-out set", "golden set", "saturated", "regression", "gating", "release gate",
      "sliced", "synthetic", "leaked cases", "coverage", "A/B test", "sample size", "pre-registered metric", "noise",
      "resolution", "traffic mix", "usage export", "latency", "token", "cache", "cache_read_input_tokens", "cache breakpoint",
      "stable prefix", "prompt caching", "timestamp", "Message Batches API", "asynchronous", "p95", "time to first token",
      "streamed", "streaming", "effort to low", "fast mode", "max_tokens", "acceptance cases", "production", "v4",
    ],
  },
  "pageant-agent-fleet": {
    text: "A venue’s engineering team runs a fleet of Claude coding agents that change its software. You choose their safeguards and company-wide settings. Agents must not touch live systems or leak secrets, and every developer machine should get the same rules.",
    terms: [
      "coding agents", "pull requests", "production", "production migration", "migration script", "npm run migrate",
      "--env=production", "MCP server", "hook", "PreToolUse", "Bash", "red-team", "CI", "secret", "secrets", "API key",
      "long-lived", "static key", "short-lived credentials", "repositories", "build log", "managed settings", "telemetry",
      "CLAUDE.md", "issue comment", "triage agent", "config/.env", "gist", "exfiltration", "system prompt",
      "prompt injection", "untrusted input", "defense in depth", "workload identity federation", "OIDC", "pipeline",
      "rotate the key", "env variable", "config file", "one checkout", "worktree", "merge order", "serial runs",
      "required check", "advisory mode", "shadow mode", "precision", "turn bound", "new branch", "escalation",
      "allowlist", "allowManagedMcpServersOnly", ".claude/settings.json", "OTEL", "Skills", "deterministic control",
      "checkpoints", "acceptance cases",
    ],
  },
};
