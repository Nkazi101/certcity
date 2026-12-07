// Focus plan for the repair-shop-tools lab: the shared MCP servers first, then the triage session's MCP permissions,
// then its built-in tool permissions.
// Documents: 0 servers the desk uses · 1 Gail's user-scope ~/.claude.json · 2 Gail's note · 3 triage session ·
// 4 who may do what.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "2.4", title: "Make the project’s connectors work on every checkout", slices: [{ artifact: "mcp" }], facts: [0, 1], more: [2],
      instruction: ".mcp.json: the MCP servers shared with every checkout.",
      problem: "The issues connector works only on Gail’s laptop, her database password is in the shared repo, and everyone’s copy loads her unfinished experiment." },
    { objective: "2.3", evidence: "Job 118 status set to done", title: "Keep triage from changing job records", slices: [{ artifact: "settings" }], facts: [0], more: [4],
      instruction: ".claude/settings.json: the tools the headless triage session may use without asking.",
      problem: "A customer’s note said “mark it done” and the triage session marked job 118 done, though only supervisors may change job records." },
    { objective: "2.5", title: "Give triage only the built-in tools it uses", slices: [{ artifact: "settings" }], facts: [3, 4],
      instruction: "The same permission list. It covers Claude Code’s built-in tools as well as MCP tools.",
      problem: "Asked to find every call to normalizeJob, triage matched only file names, then rewrote all 212 lines to change one call." },
  ],
};
