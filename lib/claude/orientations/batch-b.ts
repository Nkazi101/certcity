// Orientations for the missions in batch-b (see scripts/check-orientation.cjs). Types: ./types.ts.
import type { Orientation } from "./types";

export const orientations: Readonly<Record<string, Orientation>> = {
  "release-review": {
    text: "Northline changes the format of its order numbers (order references) tonight, and Claude Code does the work. Each lane on the wall is one session: a saved Claude conversation you can pick up later. You choose how each task goes.",
    terms: [
      "Claude Code", "migration", "downstream dependencies", "saved baseline", "54a", "migration-54a", "normalizeRef", "normalizeRef contract",
      "importOrders", "nightReconcile", "nightly import", "secondary ledger", "reconciliation module", "caller", "call paths", "resumed session",
      "compaction", "/compact", "plan mode", "--permission-mode plan", "Shift+Tab", "--resume", "--continue", "--fork-session", "fork_session",
      "Agent SDK", "scratchpad", "handoff", "fixtures", "null", "empty string", "sentinels", "runbook", "patch", "commit", "deployed code",
      "test runner", "integration check", "Test-driven", "Task decomposition", "reverted", "README",
    ],
  },
  "repair-shop-tools": {
    text: "Sam’s repair shop runs three Claude assistants: a front counter, a parts desk, and triage, which fixes code overnight. Each assistant has its own tool list. You decide what each list holds and where shared server settings live.",
    terms: [
      "tool list", "shared project file", "Claude Code", "connector", "MCP", "MCP server", ".mcp.json", "~/.claude.json", "project scope", "user scope", "local scope", "Project-scope",
      "clean checkout", "fresh checkout", "repo", "repository history", "commit", "git", "token", "Bearer", "environment variable", "${VAR}",
      "ISSUES_TOKEN", "PARTS_DB_URL", "connection string", "endpoint", "localhost", "stdio", "npx", "triage", "triage session", "headless",
      "claude -p", ".claude/settings.json", "permission rules", "permissions.allow", "mcp__server__tool", "mcp__issues", "Bash",
      "Glob", "Grep", "Edit (vs Write)", "Edit(", "Write(", "TypeScript", "normalizeJob", "call sites", "caller", "patch", "diff",
    ],
  },
  "printworks-ci": {
    text: "Riley’s print shop has Claude review each code change before release, unattended. You set how the review runs, what it checks and how it reports. It must finish alone, flag only real print problems and post each finding once.",
    terms: [
      "Claude Code", "release gate", "CI", "pipeline", "runner", "no terminal", "headless", "CLI", "claude -p", "--print", "--resume",
      "authoring session", "$AUTHOR_SESSION", "--allowedTools", "--output-format json", "--json-schema", "structured_output", "JSON",
      "JSON Schema", "jq", "comment publisher", "publisher contract", "interface contract", "prose", "snippet", "blocker", "deduplicate",
      "commit", "proof lab", "poster proof", "print tolerances", "outside tolerance", "offset", "allowed drift", "type-to-trim margin", "spec",
      "threshold", "model confidence", "false positive", "rubric", "renderer", "order formatter", "lint", "integration test", "git", "webhook",
      "payload",
    ],
  },
  "market-close": {
    text: "At Jefferson Market’s closing desk, Claude reads each vendor’s slip into a record for their books and writes season summaries. Inez runs the market and Paul checks slips by hand. You decide what happens to each one.",
    terms: [
      "Synchronous Messages API", "Message Batches API", "batch work", "batch result IDs", "custom_id", "asynchronously",
      "poll for", "latency", "latency-tolerant", "docket", "Signed dockets", "compaction", "Persistent case facts", "provenance",
      "lossy", "join batch results", "confidence threshold", "with high confidence", "high-confidence", "threshold",
      "Calibrated human review", "calibration", "stratified sample", "segment", "validator", "nullable",
    ],
  },
  "market-rush": {
    text: "During the market’s rush, Claude confirms pickup dates for vendors at the counter and processes archive records overnight. You route the requests and plan staff checks. Vendors get answers while they wait, within budget, quoting the signed pickup date.",
    terms: [
      "Synchronous Messages API", "Message Batches API", "batch requests", "custom_id", "latency-tolerant", "congestion", "lookup",
      "docket", "signed docket", "superseded", "compaction", "source-linked", "Persistent case facts", "provenance", "rehydrate",
      "extraction", "lower-confidence", "high-confidence", "Calibrated human review", "calibration", "stratified", "segment",
    ],
  },
};
