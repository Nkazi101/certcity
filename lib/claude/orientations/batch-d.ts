// Orientations for the missions in batch-d (see scripts/check-orientation.cjs). Types: ./types.ts.
import type { Orientation } from "./types";

export const orientations: Readonly<Record<string, Orientation>> = {
  "permit-agent": {
    text: "The city permit counter uses Claude to check each application's address, eligibility and fee, then send the applicant a confirmation. You look after what the counter's software sends Claude. Each applicant must get true answers about their own application only.",
    terms: [
      "P-42", "S-118", "intake", "lookup", "assistant turn", "tool_use", "tool_result", "tool_use_id", "stop_reason", "is_error",
      "toolu_01A7pqX", "tool calls", "deterministic prerequisite", "agent loop", "console", "console session", "acceptance cases",
      "trace", "400 message", "timed out", "zoned", "parcel register", "preamble", "reconciliation", "Posting requires verification",
      "latency", "tail latency", "provider", "transcript", "tool_choice", "JSON", "POST /v1/messages", "input_schema", "max_tokens",
      "context hygiene", "terminal", "join key", "claude-opus-5-5", "API",
    ],
  },
  "printworks-stream": {
    text: "A print shop shows customers their print proofs live, as Claude writes them, in a browser preview. You look after how that text gets from Claude to the browser: every proof whole, and only to the customer it belongs to.",
    terms: [
      "proofs", "proof console", "proof preview", "SDK", "provider", "event stream", "server-sent event", "chunk", "WebSocket", "backend",
      "provider key", "decoder", "buffer", "transport", "frames", "fresh checkout", "path-scoped", "two packages", "bisects", "frontend",
      "authenticated", "unauthenticated", "credential", "content_block_delta", "text_delta", "message_stop", "overloaded_error",
      "upstream", "fixtures", "repo", "server-side",
    ],
  },
  "vendor-batch-api": {
    text: "Every night the market's archive rides a truck to Claude: one crate per stall's scan, one answer back, one row on the shelves. You run the loading dock, so each answer lands on its own row, once.",
    terms: [
      "Message Batches API", "custom_id", "POST /v1/messages/batches", ".jsonl", "importer", "overloaded_error", "invalid_request_error",
      "idempotent", "upsert", "prompt caching", "cache_control", "breakpoint", "cache_read_input_tokens", "cache_creation_input_tokens",
      "cache", "prefix", "few-shot", "system prompt", "system blocks", "{{order_id}}", "max_tokens", "stop_reason", "end_turn",
      "streaming", "ephemeral", "tokens", "asynchronously", "synchronously", "latency", "fixture", "replay", "stable IDs", "extraction",
      "JSON", ".ts", "joined on", "null", "integer",
    ],
  },
  "library-workers": {
    text: "At the library, Claude helpers search collections and a catalog service answers the reader app and Claude. You set what helpers report, what the catalog offers and the desks' shared review steps. Everyone should get accurate, current information.",
    terms: [
      "worker", "subagent", "the coordinator", "coordinator.ts", "accession", "folio", "register", "live holdings", "MCP", "MCP server",
      "MCP resource", "resources/read", "resources/list", "tools/list", "tools/call", "prompts/list", "inputSchema", "URI", "Skill",
      "SKILL.md", "connector", "primitives", "parameterized", "authenticated", "credentials", "service secret", "enum", "isolated context",
      "context engineering", "durable context", "mimeType", "propagate", "completion event", "REG-9", "MAP-4", "consumer", "committed",
      "transcript", "tokens", "JSON Schema", "client",
    ],
  },
  "repair-desk-safety": {
    text: "A repair shop uses Claude to read supplier forms, check stock, cancel jobs and clean up files. You set what may run and where the secret keys are kept. Only approved actions should happen, and staff should get honest answers.",
    terms: [
      "symlink", "ls -l", "resolves to", "resolved path", "ledger", "staging", "production backend", "environment", "deployment", "backend",
      "browser bundle", "NEXT_PUBLIC_", "ANTHROPIC_API_KEY", "API key", "vault", "literal", "repo", "git history", "headless", "claude -p",
      "stdin", "exit 2", "--root", "--resolve", "guardrails", "server", "server-side", "server’s handler", "endpoint", "upstream",
      "HTTP error", "supplier client", "revocable", "filesystem", "rotating the staging key", "env file", "build folder", "PreToolUse",
      "PostToolUse", "hook", "matcher", "CLAUDE_PROJECT_DIR", ".claude/settings.json", "CallToolResult", "isError", "mcp__shop__cancel_job",
      "prompt injection", "service boundary", "authentication_error", "intake", "MCP",
    ],
  },
  "developer-release": {
    text: "An app uses Claude to pick the right address from each customer message, including corrections. You set how a new prompt is tested before release and which model answers live messages. Every kind of message should stay accurate within budget.",
    terms: [
      "release gate", "rollback", "cohort", "rollout", "notebook", "registry", "address-v18", "address@latest", "r12", "revision", "eval",
      "slice", "trials", "run-to-run", "nondeterminism", "config", "traffic-weighted", "monitor window", "release candidate", "on-call",
      "every merge", "labeled cases", "flagged_correction", "regression", "chars", "model routing", "model ID", "claude-sonnet-5-5", "Opus",
      "temperature", "sampling parameters", "invalid_request_error", ".jsonl", "LLM", "commit", "Messages API",
    ],
  },
  "supplier-invoices": {
    text: "A restaurant uses Claude to read supplier invoices into its books. You set the shape of Claude's answer and the rule that admits invoices. Only invoices that add up should go in, and what suppliers printed must never be lost.",
    terms: [
      "ledger", "importer", "posting rule", "output_config", "structured outputs", "JSON schema", "null", "nullable", "stop_reason", "end_turn",
      "invariant", "tolerance",
    ],
  },
};
