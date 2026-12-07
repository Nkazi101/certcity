// Orientations for the missions in batch-a (see scripts/check-orientation.cjs). Types: ./types.ts.
import type { Orientation } from "./types";

export const orientations: Readonly<Record<string, Orientation>> = {
  "dispatch-lookup": {
    text: "Claude answers City Dispatch customers asking where their orders are, using an order lookup tool. You route results by hand, then write the rules Claude follows on a peak day. “Not found” only when a search really finished.",
    terms: ["T-17", "timeouts", "callback", "MCP", "JSON", "JSON-RPC", "Structured error", "CCAR-F", "debrief", "isError", "errorCategory", "isRetryable", "tool_use_id", "tool_use", "chute", "retry budget"],
  },
  "kitchen-extract": {
    text: "Lina’s restaurant has Claude read supplier invoices and pull out the amounts for its ledger. You set up the checks around that reading. Totals that are wrong or unreadable should reach the bookkeeper, not slip into the books.",
    terms: ["ledger", "JSON", "line items", "item lines", "line sum", "integer cents", "nullable", "null", "schema", "malformed", "extraction", "extractor",
      "parser", "parses", "validator feedback", "precedence rule", "confidence field", "output contract", "fixture", "exception tray", "acceptance cases", "replay"],
  },
  "printworks-rules": {
    text: "Riley’s print shop uses Claude Code on the code that builds its proofs and bills. You set up the instructions each shift’s copy of that code loads. Both shifts should name, check and release proofs the same way.",
    terms: ["proofs", "proof file", "proof tests", "proof suite", "prepress", "release checklist", "/release-proofs", "clean checkout", "Claude Code", "CLAUDE.md",
      "~/.claude/CLAUDE.md", "CLAUDE.local.md", ".claude/rules", "SKILL.md", "Skill", "disable-model-invocation", "user-invocable", "argument-hint", "user scope",
      "repository", "repo", "committed", "version control", "gitignored", "dotfiles", "git config", "CONTRIBUTING", "linter", "glob", "globs", "paths:",
      "path-specific rules", "frontmatter", "YAML", "bleed", "A3", "A5", "stock named in the order", "print package", "runbook", "npm run build", "npm test",
      "invoke", "in the trace", "PDF", "replay"],
  },
  "library-search": {
    text: "The history archive’s reference desk answers visitors through Claude, which searches the catalog with a tool the desk runs. You decide what happens each time Claude stops, and what goes on the exhibit wall. Visitors need real, checkable answers.",
    terms: ["reference desk", "connector", "draft exhibit entry", "accession", "curator", "docent", "glass-plate print", "lantern slide",
      "silver print", "API", "agent loop", "stop_reason", "tool_use", "tool_result", "tool_use_id", "is_error", "tool definitions", "tool descriptions",
      "tools array", "input_schema", "max_tokens", "claude-opus-5-5", "POST /v1/messages", "invalid_request_error", "returned 400", "messages.2", "v2.3",
      "read-only", "side effects", "claim–source mapping", "conflict annotation", "provenance", "auditable", "corroboration", "acceptance cases", "in the trace"],
  },
  "community-handoff": {
    text: "Residents book rooms at the community center by chatting with Claude, which makes each booking itself. You decide what checks each booking before it runs, and what front-desk staff get when a resident needs a person.",
    terms: ["Claude Code", "hook", "hook scripts", "PreToolUse", "PostToolUse", "matcher", "exit code 2", "Exits 2", "stdin", "stderr", "updatedMCPToolOutput",
      "hookSpecificOutput", "CLAUDE_PROJECT_DIR", ".claude/settings.json", "MCP", "MCP server", "mcp__calendar__get_slot", "mcp__desk__handoff", "tool call",
      "epoch seconds", "epoch timestamp", "timestamp", "ISO 8601", "normalization", "regular expression", "regex", "template fields", "handoff", "escalation",
      "triage", "session log", "resumed session", "ledger", "SBAR", "endpoint", "acceptance cases", "in the trace", "replay"],
  },
  "archive-coordination": {
    text: "At Lucas Branch Library, Claude splits each records search between two searchers (subagents), one per collection. You decide what goes into the editor’s report, what each note says and which tools each searcher gets.",
    terms: ["ward", "wards", "accession", "property register", "closed rolls", "private rolls", "searcher", "searchers", "map searcher", "register searcher", "map sheets", "citation fields", "citable", "worker traces", "map worker",
      "register worker", "worker packet", "subagent", "subagent_type", "Agent tool", ".claude/agents", "hub-and-spoke", "frontmatter", "system prompt",
      "mcp__register__search_rolls", "MCP", "JSON", "partition", "Error propagation", "coverage gaps", "in parallel", "prose", "return format", "main thread",
      "synthesis", "timed out", "acceptance cases", "in the trace", "replay"],
  },
};
