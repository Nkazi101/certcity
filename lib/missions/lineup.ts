// Which pathway missions each building mission keeps and retires, and its new title. Kept apart from the packs' content
// so the pathway (lib/claude/pathway.ts) can merge missions without loading every building. scripts/check-missions.cjs
// checks this list against the packs.
export type LineupEntry = { packId: string; missionId: string; replaces: readonly string[]; title: string };

export const lineup: readonly LineupEntry[] = [
  { packId: "central-library", missionId: "library-search", replaces: ["library-search"], title: "Reopen the reference desk" },
  { packId: "printworks", missionId: "printworks-rules", replaces: ["printworks-rules", "printworks-ci"], title: "Standardize proof releases" },
  { packId: "market-close", missionId: "market-close", replaces: ["market-close", "market-rush", "kitchen-extract"], title: "Close the market's books" },
  { packId: "room-booking", missionId: "community-handoff", replaces: ["community-handoff"], title: "Fix handoffs on the booking floor" },
  { packId: "archive-search", missionId: "archive-coordination", replaces: ["archive-coordination"], title: "Recover a partial archive search" },
  { packId: "migration-review", missionId: "release-review", replaces: ["release-review"], title: "Review the order-system migration" },
  { packId: "repair-counter", missionId: "repair-shop-tools", replaces: ["repair-shop-tools"], title: "Give the repair shop the right tools" },
  { packId: "market-bulletin", missionId: "market-bulletin", replaces: ["market-bulletin"], title: "Publish the vendor bulletin" },
  { packId: "billing-audit", missionId: "kitchen-billing-audit", replaces: ["kitchen-billing-audit"], title: "Recover the weekly billing summary" },
  { packId: "applicant-protection", missionId: "community-policy", replaces: ["community-policy"], title: "Protect applicants while reducing queue time" },
  { packId: "activity-kit", missionId: "library-activity-kit", replaces: ["library-activity-kit"], title: "Build an activity kit for the library" },
  { packId: "notice-pilot", missionId: "school-notice-pilot", replaces: ["school-notice-pilot"], title: "Fix the school’s notice workflow" },
  { packId: "reference-project", missionId: "library-desk", replaces: ["library-desk"], title: "Set up a shared reference desk" },
  { packId: "proof-stream", missionId: "printworks-stream", replaces: ["printworks-stream"], title: "Repair the live proof console" },
  { packId: "catalog-forms", missionId: "library-workers", replaces: ["library-workers"], title: "Scope workers and their catalog connectors" },
  { packId: "release-yard", missionId: "developer-release", replaces: ["developer-release"], title: "Release a safer application configuration" },
  { packId: "stadium-breakers", missionId: "stadium-fallbacks", replaces: ["stadium-fallbacks"], title: "Repair the game-day fallback policy" },
  { packId: "permit-hearing", missionId: "public-permit-discovery", replaces: ["public-permit-discovery"], title: "Design a permit support pilot" },
  { packId: "archive-index", missionId: "library-retrieval-architecture", replaces: ["library-retrieval-architecture"], title: "Modernize the archive search" },
  { packId: "handover-binder", missionId: "regional-operations", replaces: ["regional-operations"], title: "Hand the service to operations" },
  { packId: "eval-glassware", missionId: "professional-eval-gate", replaces: ["professional-eval-gate"], title: "Build the pilot’s evaluation gate" },
  { packId: "control-audit", missionId: "community-controls", replaces: ["community-controls"], title: "Put approval and privacy controls into production" },
  { packId: "night-watch", missionId: "repair-desk-safety", replaces: ["repair-desk-safety"], title: "Keep repair tools inside their authority" },
  { packId: "permit-intake", missionId: "permit-agent", replaces: ["permit-agent"], title: "Wire the permit intake agent" },
  { packId: "tenant-keys", missionId: "tenant-tools", replaces: ["tenant-tools"], title: "Share a service without sharing customer records" },
  { packId: "night-freight", missionId: "vendor-batch-api", replaces: ["vendor-batch-api"], title: "Repair the overnight archive import" },
  { packId: "market-scales", missionId: "market-scale", replaces: ["market-scale"], title: "Control context and inference cost" },
  { packId: "arena-engine", missionId: "venue-agent-runtime", replaces: ["venue-agent-runtime"], title: "Stabilize the event-day agent runtime" },
  { packId: "fleet-console", missionId: "pageant-agent-fleet", replaces: ["pageant-agent-fleet"], title: "Govern the platform’s coding-agent fleet" },
  { packId: "plaza-race", missionId: "village-quality-desk", replaces: ["village-quality-desk"], title: "Measure and price the plaza assistant" },
  { packId: "theatre-seats", missionId: "theatre-incident-room", replaces: ["theatre-incident-room"], title: "Run the incident room for the box-office agent" },
  { packId: "supplier-ledger", missionId: "supplier-invoices", replaces: ["supplier-invoices"], title: "Validate supplier invoices" },
  { packId: "enrollment-table", missionId: "enrollment-replies", replaces: ["enrollment-replies"], title: "Prepare enrollment replies" },
];

/** Retired mission id → the building mission that now teaches it. */
export const retiredTo: ReadonlyMap<string, string> = new Map(lineup.flatMap(({ missionId, replaces }) =>
  replaces.filter((id) => id !== missionId).map((id) => [id, missionId] as const)));
