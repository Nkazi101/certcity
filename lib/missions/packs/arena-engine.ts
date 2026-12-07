// Enterprise Center · "Stabilize the event-day agent runtime" (CCDV-P 1.1 multi-agent orchestration, 1.2 durable execution
// and state management, 1.3 architecture selection at scale, 1.4 context and memory architecture, 2.3 production MCP and
// change management, 2.4 retrieval and knowledge grounding at scale). The design is research/mission-briefs/arena-engine.md.
// The arena's guest agent runs as an engine room: a fan-out splitter to the seat, parking and accessibility workers, a
// journal for steps that move money, a diverter between the fixed workflow pipe and the agent's tank, a conversation tank
// with a drain and a memory flask, a rollout valve on new instructions, and the document search with its ranking dial.
// Through the day things reach the engine (a worker that came back empty, a deploy mid-refund, a will-call batch, a long
// conversation, new instructions, a changed policy) and the learner decides what the agent does with each. Stage 2 sets the
// engine's standing settings (lib/missions/arena-engine.ts); the big day is the four-hour event day.
// Look-alike pairs teach by contrast: a worker that timed out against one that finished and found none (only its own log
// tells them apart), will-call pickups on the usual four steps against ones that vary (only the traces tell), and a
// changed policy ranked below the cut against one not indexed yet (only the time it was saved, against the index run,
// tells; a policy can be missing from the results and still be indexed). Restart, long conversations and releases each
// have a seed whose facts change the usual move (a gift-card system that can't check a key, a one-time guest, a release
// already live and hurting). The standing setting that is sound covers the counter too ("re-send with the key where the
// system checks it, else check its log"; "a small share first, everyone back at once once it hurts"), so `rules.kindOf`
// files the gift-card restart and the live release under their own kinds; the one-time guest's right move ("clear only")
// is the `status` route, so it is filed under the timeout setting, whose sound route that is.
// Morgan, Priyanka, the 31 guests, S-88's $84 refund, the 92% of will-call on four steps at six times the script's cost,
// the old seat maps filling the conversation, v12's doubled transfers and 40-minute redeploy, and the bag policy ranked
// 14th of 20 with the top 5 reaching the agent come from the venue-agent-runtime workbench
// (lib/claude/developer-professional-missions.ts, lib/claude/cases/developer-professional.ts).
import { shuffle } from "../../shifts/engine";
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "timeout" | "found-none" | "restart" | "fixed-willcall" | "varied-willcall" | "long-session" | "release" | "policy-change" | "policy-unindexed";
/** Internal ids. Each kind words its own answers (lib/missions/arena-engine.ts `answersOf`), so the learner never sees
 *  these: `status` is "say the lookup failed" on a worker, "clear old lookups only" on a conversation and "watch, then roll
 *  back by redeploy" on a release; `rollout` is release by flag (a small share first; on a release already live and
 *  hurting, everyone back at once), and on a restart or a will-call batch one more line in Claude's instructions; `drain`
 *  is "clear and save to memory", and on a policy "take the old version out"; `journal` is "pick up from the last saved
 *  step" (the payment re-sent with its key, or on a system that can't check keys, its log checked first); `again` runs a
 *  step again (the index, a worker's lookup, a payment with its key, or 5% switched back first). */
export type Route = "status" | "journal" | "workflow" | "agent" | "drain" | "rollout" | "rank" | "again";
export type Worker = "seat" | "parking" | "accessibility";
/** A seed whose facts change its kind's usual move: a gift-card system with no repeat check, a one-time guest with no
 *  account, a release already live for everyone and hurting. */
export type Twist = "nokey" | "once" | "switchback";

/** One thing that reached the engine during an event day. */
export type EngineItem = {
  id: string;
  kind: Concept;
  /** The seed it came from (an index into its kind's seeds). */
  variant: number;
  twist?: Twist;
  /** Which of the speaker's lines says it (a plain report, a proposal, a reason it matters). */
  voice: number;
  /** The kind is new today (its rule is said in full after a right move). */
  fresh?: boolean;
  /** The time on the event day, "14:02"; doors at 12:00, four hours. */
  clock: string;
  /** The event day's hour, 1 to 4. */
  hour: number;
  /** Where it came from, as the queue lists it: "Parking worker", "Session S-88". */
  source: string;
  /** What arrived, in a sentence. */
  line: string;
  heading: string;
  lines: readonly (readonly [string, string])[];
  quote?: string;
  /** Places and names this item states facts about, so one day never says two different things about the same one. */
  places: readonly string[];
  worker?: Worker;
  guests?: number;
  place?: string;
  /** What is really true at the place (a lot's sensors, the seat map), told only in the result. */
  truth?: string;
  /** What a worker's finished search reported (found-none). */
  found?: string;
  reply?: string;
  session?: string;
  amount?: number;
  /** "refund" or "gift-card top-up". */
  payment?: string;
  requests?: number;
  variation?: { what: string; done: string };
  /** Three pickups' steps from the traces, one line each (will-call). */
  traces?: readonly string[];
  holder?: string;
  prefs?: string;
  used?: number;
  she?: string;
  her?: string;
  version?: string;
  change?: string;
  /** Whether the release behaves on live traffic (nobody knows before it ships). */
  good?: boolean;
  /** A release already live: since when, and the version before it. */
  since?: string;
  back?: string;
  doc?: string;
  /** Where today's version ranks among the search results (over 20: indexed, but not among the 20 returned). */
  rank?: number;
  /** When today's version was saved to the document store (the index runs at 02:00 and 08:00). */
  saved?: string;
  question?: string;
};

const morgan: Speaker = { name: "Morgan Ellis", role: "Event operations coordinator" };
const priyanka: Speaker = { name: "Priyanka Rao", role: "Platform engineer" };

/** The moves as the debrief lists a saved setting beside its kind ("Your rules"). Each label says what the move does on
 *  the kinds whose sound setting it is; by hand and on the settings pages every answer is worded for its own kind. */
export const routes = [
  { id: "status", label: "Say the lookup failed, with its error", hint: "A worker's reply carries a status, so “could not look” never reads as “none”" },
  { id: "journal", label: "Pick up from the last saved step: a payment re-sent with its key, or checked in its log where keys aren't checked", hint: "Saved steps outside the agent; only the system that took the money knows if it paid" },
  { id: "workflow", label: "Run the fixed steps in a script", hint: "Code runs steps that never change, at a sixth of the agent's cost" },
  { id: "agent", label: "As the old runtime ran it: the agent goes on with what it was handed", hint: "An honest empty list reads as none; a pickup that varies gets the agent to choose its steps" },
  { id: "drain", label: "Clear old tool results; save to memory only what must outlast the conversation", hint: "Context editing clears old tool results; the memory tool keeps what must last" },
  { id: "rollout", label: "Release by flag: a small share first, and everyone back at once if it hurts", hint: "A small share of guests first, a transfers limit that stops it, a flag that switches it back in seconds" },
  { id: "rank", label: "Rank documents in effect today first", hint: "Search ranks today's version of a document above older ones" },
  { id: "again", label: "Index the new document before answering", hint: "A document saved after the last index run isn't in the index until it runs again" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, EngineItem>["conceptNotes"] = {
  timeout: {
    title: "A worker that timed out",
    note: "The worker stopped at its time limit, and our harness handed the agent an empty list, which reads as “none”. That's how 31 guests heard there was no parking. A worker's reply has to say whether it finished: a status and an error field. (In the API, your code sends a failed tool's result back to Claude as a tool_result with is_error: true and a message saying what went wrong.) Retry with a limit, never until it answers.",
    examTerm: "Subagent output with a status and an error", objective: "1.1",
  },
  "found-none": {
    title: "A worker that finished and found none",
    note: "The search finished and found nothing: that's a real answer, so pass it on. Calling it a failure sends guests to Morgan's desk for an answer the agent already had, and asking again only makes them wait.",
    examTerm: "Tell an empty result from a failed lookup", objective: "1.1",
  },
  restart: {
    title: "A restart in the middle of a refund",
    note: "Our runtime restarted the session by sending its first message again, and the agent called issue_refund a second time. Keep the session outside the process, pick up from the last saved step, and give every step that moves money a key the payment system checks, so a repeat does nothing. Where a system can't check a key, look in its log before sending again. Claude can't see what the payment system already did.",
    examTerm: "Session persistence, checkpoints and idempotency keys", objective: "1.2",
  },
  "fixed-willcall": {
    title: "Will-call on the usual four steps",
    note: "Most will-call pickups take the same four steps in the same order, and through the agent they cost six times a fixed script. Steps that never change belong in code; the agent earns its cost where the next step depends on what it finds.",
    examTerm: "Workflow or agent, chosen from production traces", objective: "1.3",
  },
  "varied-willcall": {
    title: "Will-call that leaves the four steps",
    note: "Some pickups vary: a name that doesn't match, tickets split across two orders. The next step depends on what turns up, so the agent runs these. The four-step script has no step for them, and telling the agent to stick to four steps takes away what it's for.",
    examTerm: "Keep the agent where the path varies", objective: "1.3",
  },
  "long-session": {
    title: "A long conversation runs out of room",
    note: "By hour three, 70% or more of a long conversation is old seat-map results. Context editing clears old tool results and leaves the guest's own turns, which is enough for today. What must carry over to a new conversation goes in the memory tool. (Compaction would summarize the whole conversation; here the clutter is old tool output.) Trimming the oldest turns drops the guest's wishes.",
    examTerm: "Context editing and the memory tool", objective: "1.4",
  },
  release: {
    title: "New instructions going live",
    note: "v12 went into the live prompt for everyone, transfers to Morgan's desk doubled, and undoing it took a 40-minute redeploy. Ship each version to a small share of guests first, with a transfers limit that stops it and a flag that switches back in seconds. A version already live and hurting goes back for everyone at once.",
    examTerm: "Prompt versioning, progressive rollout, rollback by flag", objective: "2.3",
  },
  "policy-change": {
    title: "A changed policy ranked below the cut",
    note: "Today's policy is indexed (it was saved before the index ran), but it ranks below the top 5, sometimes below the 20 results search returns, and only the top 5 reach the agent. Fix the ranking: documents in effect today above older versions. Telling Claude to prefer recent documents can't surface one it never sees.",
    examTerm: "Reranking, a fix at the retrieval stage", objective: "2.4",
  },
  "policy-unindexed": {
    title: "A changed policy not indexed yet",
    note: "The new policy was saved after the morning's index run, so search couldn't return it. Index it before the agent answers, and index on every change. Ranking only orders what's already indexed.",
    examTerm: "Diagnosing retrieval failures by stage", objective: "2.4",
  },
};

// ---- What reaches the engine ----------------------------------------------------------------------------------------

/** `heard`: what the honest "couldn't check" reply names, in a guest's words (the answer and its result quote the same). */
export const workerWords: Record<Worker, { ask: string; what: string; heard: string }> = {
  parking: { ask: "where to park", what: "parking", heard: "parking" },
  accessibility: { ask: "for step-free seats", what: "step-free seats", heard: "accessible seats" },
  seat: { ask: "for seats", what: "seats", heard: "seats" },
};

/** Both halves of the worker pair draft the same shape of reply: a worker that handed back nothing can only say "none".
 *  The guest counts overlap across the pair, so the size of the crowd never tells them apart. */
const timeouts = [
  { worker: "parking", guests: 31, place: "Lot C", truth: "140 spaces open", reply: "No parking is left in Lot C.", places: ["Lot C"] },
  { worker: "accessibility", guests: 12, place: "Sections 114 and 116", truth: "9 step-free seats open", reply: "No step-free seats are left in Sections 114 and 116.", places: ["Section 114", "Section 116"] },
  { worker: "seat", guests: 18, place: "the upper bowl", truth: "seats open in Sections 304 to 310", reply: "No seats are left in the upper bowl.", places: ["upper bowl"] },
  { worker: "parking", guests: 7, place: "Lot B", truth: "65 spaces open", reply: "No parking is left in Lot B.", places: ["Lot B"] },
] as const;
const empties = [
  { worker: "parking", guests: 14, place: "Lot B", truth: "0 of 220 spaces free", found: "0 of 220 spaces free", reply: "No parking is left in Lot B.", places: ["Lot B"] },
  { worker: "accessibility", guests: 26, place: "Section 112", truth: "no step-free seats left", found: "0 step-free seats free in Section 112", reply: "No step-free seats are left in Section 112.", places: ["Section 112"] },
  { worker: "seat", guests: 6, place: "Section 230", truth: "no two seats together", found: "no two seats together in Section 230", reply: "No pairs of seats are left in Section 230.", places: ["Section 230"] },
  { worker: "parking", guests: 19, place: "Lot C", truth: "0 of 300 spaces free", found: "0 of 300 spaces free", reply: "No parking is left in Lot C.", places: ["Lot C"] },
] as const;
/** The last two are the counter seeds: a gift-card system that can't check a key. */
const restarts = [
  { session: "S-88", amount: 84 },
  { session: "S-91", amount: 52 },
  { session: "S-73", amount: 120 },
  { session: "S-102", amount: 36 },
  { session: "S-95", amount: 40, twist: "nokey" },
  { session: "S-97", amount: 25, twist: "nokey" },
] as const;
/** Batch sizes by hand. The two halves of the will-call pair share one range, so the size never tells them apart; event
 *  day and the normal event set their own sizes (500 pickups: 460 on the usual steps, 40 that vary). */
const batches = [60, 12, 35, 20] as const;
const variedSizes = [10, 45, 18, 28] as const;
/** The four steps every usual pickup takes, as the traces log them. */
const usualSteps = "find_order → check_id → print_tickets → mark_done";
const variations = [
  { what: "a name on the ID that doesn't match the order", done: "found the order under the buyer's second name and released the tickets",
    traces: ["find_order → check_id: no match → find_by_name → print_tickets", usualSteps, "find_order → check_id: no match → ask_guest → find_order → print_tickets"] },
  { what: "tickets split between two buyers' orders", done: "matched both orders and released each buyer's tickets",
    traces: ["find_order → find_order → merge_orders → print_tickets", usualSteps, "find_order → print_tickets → find_order → print_tickets"] },
  { what: "a pickup for a friend who isn't here yet", done: "checked the order's named pickup and held the tickets for the friend",
    traces: ["find_order → check_pickup_name → hold_tickets → notify_buyer", usualSteps, "find_order → check_pickup_name → print_tickets → mark_done"] },
  { what: "an order that shows as already picked up", done: "found the earlier pickup was a reprint and released the right tickets",
    traces: ["find_order → status: collected → find_reprint → void_reprint → print_tickets", usualSteps, "find_order → status: collected → ask_guest → print_tickets"] },
] as const;
/** The last two are the counter seeds: a first visit, no account, nothing kept after tonight. */
const holders = [
  { holder: "Dana Whitfield", prefs: "aisle seat, Section 112, no stairs", used: 70, she: "she", her: "her" },
  { holder: "Marcus Lee", prefs: "two seats together, near an exit", used: 74, she: "he", her: "his" },
  { holder: "Aiyana Brooks", prefs: "step-free route, lower bowl only", used: 72, she: "she", her: "her" },
  { holder: "Ravi Patel", prefs: "seats out of the sun, near Gate 4", used: 71, she: "he", her: "his", twist: "once" },
  { holder: "Lena Morales", prefs: "three seats together, near the family room", used: 73, she: "she", her: "her", twist: "once" },
] as const;
/** The last two are the counter seeds: a release already live for everyone, transfers doubled, the flag ready. Every
 *  version is in the v13 line that stage 2 and event day ship, after v12's bad release. */
const releases = [
  { version: "v13", change: "shorter refund wording", good: false },
  { version: "v13.1", change: "clearer will-call directions", good: true },
  { version: "v13.2", change: "a new greeting for season-ticket holders", good: true },
  { version: "v13", change: "shorter refund wording", good: false, twist: "switchback", since: "14:30", back: "v12.9" },
  { version: "v13.1", change: "shorter answers about bags", good: false, twist: "switchback", since: "15:10", back: "v13" },
] as const;
/** Saved before the 08:00 index run, so indexed. The last ranks below the 20 results search returns: missing from the
 *  results, yet indexed (the look-alike of a policy not indexed yet). */
const policies = [
  { doc: "bag policy", rank: 14, saved: "07:40", question: "Can I bring a backpack?" },
  { doc: "re-entry policy", rank: 12, saved: "06:55", question: "Can I leave and come back in?" },
  { doc: "stroller policy", rank: 17, saved: "07:20", question: "Can I bring a stroller?" },
  { doc: "umbrella policy", rank: 26, saved: "07:50", question: "Can I bring an umbrella?" },
] as const;
/** Saved after the 08:00 index run (the index runs at 02:00 and 08:00). */
const unindexed = [
  { doc: "outside-food policy", saved: "09:30", question: "Can I bring my own water bottle?" },
  { doc: "camera policy", saved: "10:05", question: "Can I bring my camera in?" },
  { doc: "parking-payment policy", saved: "09:45", question: "Can I pay for parking at the gate?" },
] as const;

const seedCounts: Record<Concept, number> = {
  timeout: timeouts.length, "found-none": empties.length, restart: restarts.length, "fixed-willcall": batches.length, "varied-willcall": variations.length,
  "long-session": holders.length, release: releases.length, "policy-change": policies.length, "policy-unindexed": unindexed.length,
};
/** How many seeds a kind has (counter seeds included). */
export const seedCount = (kind: Concept) => seedCounts[kind];
/** The seeds before the counters. */
export const plainSeeds: Record<Concept, number> = { ...seedCounts, restart: 4, "long-session": 3, release: 3 };
/** How many lines each speaker has for a kind (voice 0 reports, the middle ones propose, the last says why it matters). */
export const voiceCount = 4;

const clocks = ["12:10", "12:35", "13:05", "13:40", "14:02", "14:25", "14:50", "15:15", "15:40", "15:55"] as const;
const hourOf = (clock: string) => Math.min(4, Math.max(1, Number(clock.slice(0, 2)) - 11));
export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export const ordinal = (value: number) => `${value}${value % 100 >= 11 && value % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][value % 10] ?? "th"}`;
export const firstNameOf = (name: string) => name.split(" ")[0];
/** Where a policy ranks, in words: "14th of 20", or past the 20 results search returns. */
export const placeText = (rank: number) => rank <= 20 ? `${ordinal(rank)} of 20` : `${ordinal(rank)}, past the 20 results search returns`;

let serial = 0;
const itemId = () => `AE-${(++serial).toString(36).toUpperCase().padStart(3, "0")}`;

/** One arrival of a kind; `pick` chooses the seed (counter seeds sit after a kind's plain seeds), `voice` the speaker's line,
 *  `size` a will-call batch's size (the seed's own when left out). */
export function itemFor(kind: Concept, pick: number, clock?: string, voice = 0, size?: number): EngineItem {
  const variant = ((pick % seedCounts[kind]) + seedCounts[kind]) % seedCounts[kind];
  const at = clock ?? (kind === "long-session" ? (variant % 2 ? "15:10" : "15:00") : kind === "restart" && variant === 0 ? "14:02" : clocks[variant % clocks.length]);
  const base = { id: itemId(), kind, variant, voice: voice % voiceCount, clock: at, hour: kind === "long-session" ? 3 : hourOf(at) };
  switch (kind) {
    case "timeout": {
      const seed = timeouts[variant];
      return { ...base, ...seed, source: `${capital(seed.worker)} worker`,
        line: `The ${seed.worker} worker came back on ${seed.place} with nothing.`,
        heading: `The ${seed.worker} worker came back with nothing`,
        lines: [["Worker", `${seed.worker} subagent`], ["Its own log", "stopped at its time limit; the search never finished"], ["Handed to the agent", "[] (an empty list)"], ["Waiting", `${seed.guests} guests`]],
        quote: `The agent's draft reply: “${seed.reply}”` };
    }
    case "found-none": {
      const seed = empties[variant];
      return { ...base, ...seed, source: `${capital(seed.worker)} worker`,
        line: `The ${seed.worker} worker came back on ${seed.place} with nothing.`,
        heading: `The ${seed.worker} worker came back with nothing`,
        lines: [["Worker", `${seed.worker} subagent`], ["Its own log", `search finished: ${seed.found}`], ["Handed to the agent", "[] (an empty list)"], ["Waiting", `${seed.guests} guests`]],
        quote: `The agent's draft reply: “${seed.reply}”` };
    }
    case "restart": {
      const seed = restarts[variant];
      const nokey = "twist" in seed;
      const payment = nokey ? "gift-card top-up" : "refund";
      return { ...base, session: seed.session, amount: seed.amount, payment, ...(nokey && { twist: "nokey" as const }), places: [seed.session],
        source: `Session ${seed.session}`,
        line: `The ${at} deploy will restart the agent; last deploy, ${seed.session} was mid-${payment}.`,
        heading: `A deploy restarts the agent mid-${payment}`,
        lines: [["Session", `${seed.session}, a ${payment} in progress`], ["Last saved step", `${nokey ? "add_gift_card_funds" : "issue_refund"} for $${seed.amount}; no answer back yet`],
          [nokey ? "Gift-card system" : "Payment system", nokey ? "no repeat check: it can't take a key" : "takes a key on each payment and ignores a repeat"]],
        quote: `The guest: “Did my ${nokey ? "top-up" : "refund"} go through?”` };
    }
    case "fixed-willcall": {
      const requests = size ?? batches[variant];
      return { ...base, requests, places: [], source: "Will-call window", traces: [usualSteps, usualSteps, usualSteps],
        line: `${requests} guests at the will-call window for their tickets.`,
        heading: `${requests} will-call pickups`,
        lines: [["Requests", `${requests} pickups`], ["Steps", "the same four, in the same order, every time"], ["Through the agent, they cost", "six times a fixed script"]],
        quote: "A guest at the window: “Picking up two for my order, please.”" };
    }
    case "varied-willcall": {
      const { traces, ...variation } = variations[variant];
      const requests = size ?? variedSizes[variant];
      return { ...base, requests, variation, traces, places: [], source: "Will-call window",
        line: `${requests} guests at the will-call window for their tickets.`,
        heading: `${requests} will-call pickups`,
        lines: [["Requests", `${requests} pickups`], ["Steps", `different each time: ${variation.what}`], ["Through the agent, they cost", "six times a fixed script"]],
        quote: "A guest at the window: “It should be under my partner's name, I think.”" };
    }
    case "long-session": {
      const seed = holders[variant];
      const once = "twist" in seed;
      return { ...base, holder: seed.holder, prefs: seed.prefs, used: seed.used, she: seed.she, her: seed.her, ...(once && { twist: "once" as const }), places: [seed.holder],
        source: seed.holder,
        line: `${seed.holder}'s conversation is about to run out of room.`,
        heading: `${seed.holder}'s conversation at hour three`,
        lines: [["Conversation", "since noon"], ["What fills it", `${seed.used}% old seat-map lookups`], [`Said in ${seed.her} first ten minutes`, seed.prefs],
          ["Coming back?", once ? "no: first visit, no account; nothing is kept after tonight" : "yes: Saturday's game, in a new conversation"], ["When it fills", "our app trims the oldest turns"]],
        quote: `${seed.holder}: “Same as I said at the start, please.”` };
    }
    case "release": {
      const seed = releases[variant];
      const live = "twist" in seed;
      return { ...base, version: seed.version, change: seed.change, good: seed.good, places: live ? [seed.version, seed.back] : [seed.version],
        ...(live && { twist: "switchback" as const, since: seed.since, back: seed.back }),
        source: `Instructions ${seed.version}`,
        line: live ? `${seed.version} is live for every guest, and transfers have doubled.` : `New instructions, ${seed.version}, are about to go live: ${seed.change}.`,
        heading: live ? `${seed.version} is live for every guest` : `${seed.version} is about to go live`,
        lines: live ? [["Live since", `${seed.since}, for every guest`], ["Transfers to Morgan's desk", "twice the usual"], [`Before it, ${seed.back}`, "a week with normal transfers"], ["Release flag", `on ${seed.version} for 100% of guests`]]
          : [["Change", seed.change], ["Offline tests", "passed (v12 passed them too)"], ["v12, two weeks ago", "doubled transfers; 40 minutes to undo"], ["Today", "about 4,000 guests talking to the agent"]],
        quote: live ? "Priyanka: “It passed every test we have.”" : "Priyanka: “It passed the tests. v12 passed them too.”" };
    }
    case "policy-change": {
      const seed = policies[variant];
      return { ...base, ...seed, places: [seed.doc], source: capital(seed.doc),
        line: `The ${seed.doc} changed this morning; a guest is asking about it.`,
        heading: `The ${seed.doc} changed this morning`,
        lines: [["Document", `${seed.doc}, in effect today, saved at ${seed.saved}`], ["Search index runs", "02:00 and 08:00"], ["Where it ranks", placeText(seed.rank)], ["The agent reads", "only the top 5 of 20"]],
        quote: `A guest: “${seed.question}”` };
    }
    case "policy-unindexed": {
      const seed = unindexed[variant];
      return { ...base, ...seed, places: [seed.doc], source: capital(seed.doc),
        line: `The ${seed.doc} changed this morning; a guest is asking about it.`,
        heading: `The ${seed.doc} changed this morning`,
        lines: [["Document", `${seed.doc}, in effect today, saved at ${seed.saved}`], ["Search index runs", "02:00 and 08:00"], ["Where it ranks", "not among the 20 results"], ["The agent reads", "only the top 5 of 20"]],
        quote: `A guest: “${seed.question}”` };
    }
  }
}

// ---- The consequence model ------------------------------------------------------------------------------------------

export function correctRoute(item: EngineItem): Route {
  switch (item.kind) {
    case "timeout": return "status";
    case "found-none": return "agent";
    case "restart": return "journal";
    case "fixed-willcall": return "workflow";
    case "varied-willcall": return "agent";
    case "long-session": return item.twist === "once" ? "status" : "drain";
    case "release": return "rollout";
    case "policy-change": return "rank";
    case "policy-unindexed": return "again";
  }
}

/** The familiar move a counter seed makes wrong (what is right on its kind's plain seeds), by its own route id. */
export function familiarRoute(item: EngineItem): Route | null {
  switch (item.twist) {
    case "nokey": return "again";
    case "once": return "drain";
    case "switchback": return "again";
    default: return null;
  }
}

/** A seed whose facts make its kind's usual move wrong. */
export const isCounter = (item: EngineItem) => !!item.twist;

/** The old runtime ran everything through the agent as it was: empty lists passed on, sessions started over, the
 *  conversation trimmed when it filled, instructions edited into the live prompt, search left as it ranked. */
export function replacedRoute(): Route {
  return "agent";
}

const ok = (text: string): Outcome<EngineItem> => ({ correct: true, text, minutes: 0 });
const bad = (text: string, minutes: number, stake = false, cents = 0): Outcome<EngineItem> =>
  ({ correct: false, text, minutes, ...(stake && { stake: true }), ...(cents && { cents }) });
/** One more line in Claude's instructions still runs the agent, so it costs what the agent costs (the rollout valve's 2¢
 *  plus this makes 24¢). */
const promptCents = 22;

export function consequence(item: EngineItem, route: Route): Outcome<EngineItem> {
  const right = correctRoute(item);
  switch (item.kind) {
    case "timeout": {
      const { heard } = workerWords[item.worker!];
      if (route === right) return ok(`Guests heard “We couldn't check ${heard} just now.” ${capital(item.place!)} had ${item.truth}, and they found it when they asked again a minute later.`);
      if (route === "agent") return bad(`The agent sent “${item.reply}” ${item.guests} guests believed it, while ${item.place} had ${item.truth}.`, 8, true);
      if (route === "again") return bad(`The agent held every reply and asked the ${item.worker} worker again, with no limit. It ran out of time twice more, and ${item.guests} guests waited for no answer at all.`, 6);
      const lead: Record<string, string> = { journal: "Saving the step changed nothing the worker sent back.", workflow: "A script passed the empty list on, as the agent did.",
        drain: "Clearing old results doesn't change what a worker sends back.", rollout: "New instructions can't change what a worker hands back.", rank: "Ranking documents doesn't touch a worker's reply." };
      return bad(`${lead[route]} ${item.guests} guests heard “${item.reply}” while ${item.place} had ${item.truth}.`, 8, true);
    }
    case "found-none": {
      if (route === right) return ok(`Guests heard “${item.reply}” ${capital(item.place!)} really had ${item.truth}.`);
      if (route === "status") return bad(`Guests heard the lookup failed, though ${item.place} really had ${item.truth}. ${item.guests} came to Morgan's desk for an answer the agent already had.`, 5);
      if (route === "again") return bad(`The agent asked again: still nothing, still ${item.truth}. ${item.guests} guests waited twice as long for the same answer.`, 3);
      const lead: Record<string, string> = { journal: "There was nothing to save: a lookup moves no money.", workflow: "The script has no step for an empty result.",
        drain: "Clearing old results lost the lookup.", rollout: "No new instructions were shipping.", rank: "Ranking documents doesn't touch a live lookup." };
      return bad(`${lead[route]} The reply sat, and ${item.guests} guests came to Morgan's desk for an answer the agent already had.`, 5);
    }
    case "restart": {
      const amount = `$${item.amount}`;
      if (item.twist === "nokey") {
        if (route === right) return ok(`${item.session} picked up from its last saved step. Our runtime checked the gift-card log first: the ${amount} top-up had landed, so it wasn't sent again.`);
        if (route === "again") return bad(`${item.session} picked up from its last saved step and sent the top-up again with its key. The gift-card system can't check keys: ${amount} loaded twice.`, 10, true);
        if (route === "agent") return bad(`Our runtime sent the guest's first message again. The agent worked the top-up out a second time and sent it: ${amount} loaded twice.`, 10, true);
        if (route === "rollout") return bad(`${item.session} picked up from its last saved step, and Claude was asked if the top-up went through. It can't see the gift-card system, so it sent it again: ${amount} loaded twice.`, 10, true);
        return bad(`At the deploy ${item.session} started over from its first message and sent the top-up again: ${amount} loaded twice.`, 10, true);
      }
      if (route === right) return ok(`At the deploy, ${item.session} picked up from its last saved step. Our runtime re-sent the refund with the same key, and the payment system answered “already paid”: ${amount}, once.`);
      if (route === "agent") return bad(`Our runtime sent the guest's first message again. The agent worked the refund out a second time and called issue_refund: ${amount} paid twice.`, 10, true);
      if (route === "rollout") return bad(`${item.session} picked up from its last saved step, and Claude was asked if the refund went through. Its call had no answer, so it called issue_refund again: ${amount} paid twice.`, 10, true);
      if (route === "again") return bad(`Our runtime held ${item.session} while staff checked the payment log by hand. The refund had gone through once, but the guest waited at Morgan's desk for it.`, 6);
      return bad(`At the deploy ${item.session} started over from its first message and called issue_refund again: ${amount} paid twice.`, 10, true);
    }
    case "fixed-willcall": {
      if (route === right) return ok(`${item.requests} pickups ran down the workflow pipe: the four steps in code, at a sixth of the agent's cost.`);
      if (route === "agent") return bad(`${item.requests} pickups ran through the agent: the same four steps every time, at six times the script's cost, and slower at the window.`, 4);
      if (route === "rollout") return bad(`The agent stuck to the four steps, but still as an agent: a model call to choose each step, at six times the script's cost.`, 4, false, promptCents);
      return bad(`Nothing changed how will-call runs, so the ${item.requests} pickups went through the agent at six times the script's cost.`, 4);
    }
    case "varied-willcall": {
      const what = item.variation!.what;
      if (route === right) return ok(`The agent ${item.variation!.done}.`);
      if (route === "workflow") return bad(`The four-step script stopped at ${what} and sent ${item.requests} guests to Morgan's desk.`, 8);
      if (route === "rollout") return bad(`Told to stick to four steps, the agent stopped at ${what} and sent ${item.requests} guests to Morgan's desk.`, 8, false, promptCents);
      return bad(`Nothing reached the pickups. Holding these ${item.requests} delayed them, and the will-call queue grew.`, 4);
    }
    case "long-session": {
      const name = firstNameOf(item.holder!);
      if (route === "agent") return bad(`The conversation filled and our app trimmed the oldest turns. ${name}'s wishes went with them: hour four ignored “${item.prefs}”.`, 6, true);
      if (item.twist === "once") {
        if (route === right) return ok(`The old seat maps were cleared and ${item.her} turns stayed: hour four still knew “${item.prefs}”. Nothing about ${name} was kept after the event.`);
        if (route === "drain") return bad(`The old seat maps were cleared, but ${name}'s wishes went to memory. With no account and no next game, staff had to find and delete them.`, 4);
        return bad(`Nothing made room. The conversation filled and our app trimmed the oldest turns, ${name}'s wishes with them.`, 6, true);
      }
      if (route === right) return ok(`The old seat maps were cleared and ${name}'s wishes went to memory. Hour four: still “${item.prefs}”. Saturday, a new conversation read them back.`);
      if (route === "status") return bad(`The old seat maps were cleared and ${item.her} turns stayed, so today went fine. Saturday was a new conversation with none of it: ${name} said it all again.`, 4, true);
      return bad(`Nothing made room. The conversation filled and our app trimmed the oldest turns, ${name}'s wishes with them.`, 6, true);
    }
    case "release": {
      const version = item.version!;
      if (item.twist === "switchback") {
        if (route === right) return ok(`The flag switched every guest back to ${item.back} in seconds. Transfers to Morgan's desk were back to normal within minutes.`);
        if (route === "again") return bad(`The flag switched 5% back to ${item.back} first. The other 95% stayed on ${version} for another half hour, and transfers stayed doubled.`, 15);
        if (route === "status") return bad(`Watching changed nothing: ${version} was already hurting everyone. Rolling back by redeploy kept transfers doubled for 40 more minutes.`, 30);
        return bad(`${version} stayed live for everyone until the next deploy, and transfers to Morgan's desk stayed doubled for 40 more minutes.`, 30);
      }
      if (route === right) return ok(item.good
        ? `${version} went to 5% of guests first, with a transfers limit that would stop it. Transfers held, so it widened to everyone.`
        : `${version} went to 5% of guests first. Transfers rose past the limit, which stopped it, and the flag switched that 5% back in seconds.`);
      if (route === "status") return item.good
        ? bad(`${version} reached everyone and held. Had it gone wrong, rolling back would have taken the 40-minute redeploy.`, 6)
        : bad(`${version} reached everyone. Transfers to Morgan's desk rose within minutes and were spotted, but rolling back meant the 40-minute redeploy.`, 25);
      return item.good
        ? bad(`${version} went into the live prompt and reached every guest at once. It held, but nothing could have switched it back in under a minute.`, 6)
        : bad(`${version} went into the live prompt and reached every guest at once. Transfers to Morgan's desk doubled, and undoing it took a 40-minute redeploy.`, 30);
    }
    case "policy-change": {
      const doc = item.doc!;
      const place = placeText(item.rank!);
      if (route === right) return ok(`Today's ${doc} ranked first. It reached the top 5, and guests were quoted today's policy.`);
      if (route === "again") return bad(`It was saved before the 08:00 run, so it was already indexed; indexing it again changed nothing. It stayed ${place}, and guests were quoted last season's.`, 5, true);
      if (route === "drain") return bad(`Last season's version came out of the index. Today's climbed one place, to ${placeText(item.rank! - 1)}, still outside the top 5, so guests were sent to Morgan's desk.`, 5);
      if (route === "agent") return bad(`The agent answered from the top 5 it was given: last season's ${doc}.`, 5, true);
      return bad(`Nothing reached the ranking. Today's ${doc} stayed ${place}, and guests were quoted last season's.`, 5, true);
    }
    case "policy-unindexed": {
      const doc = item.doc!;
      if (route === right) return ok(`The new ${doc} was indexed. It came up 2nd, reached the top 5, and guests were quoted today's policy.`);
      if (route === "rank") return bad(`Ranking can only order what's in the index. The new ${doc}, saved at ${item.saved}, wasn't there yet, so guests were quoted last season's.`, 5, true);
      if (route === "drain") return bad(`With last season's version gone and the new one not indexed yet, search found no ${doc} at all, and guests were sent to Morgan's desk.`, 5);
      if (route === "agent") return bad(`The agent answered from what search returned: last season's ${doc}.`, 5, true);
      return bad(`Nothing reached the index. The new ${doc} still wasn't in it, and guests were quoted last season's.`, 5, true);
    }
  }
}

// ---- Stage 1: the daily mission --------------------------------------------------------------------------------------

// Every kind has at least one question on its own concept, and the one whose id sorts first trains what its kind trains:
// the exam follow-up after a miss (lib/shifts/engine.ts proofFor) is on the mistake just made. Items on neighbouring
// skills (approval gates, cache-safe instructions, a model move) are "general", so they only fill spare slots. Every item
// is a new setting with its own numbers: none reuses the mission's 31 guests, 14th of 20, top 5, 92%, ×6, 70% or v12.
const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "arena-engine-q-timeout", concept: "timeout", objective: "1.1",
    prompt: "A ferry operator's booking agent fans each traveller's question out to schedule, cabin and vehicle-deck subagents in parallel, each with an 8-second timeout. When a subagent times out, the team's harness passes the orchestrator an empty list, the same value a finished search with no matches returns. Over a holiday weekend the vehicle-deck subagent timed out under load, and 46 drivers were told the evening sailing had no car spaces while 30 remained. Which change best prevents a repeat?",
    options: [
      ["a", "Retry each timed-out subagent until it answers, and hold the orchestrator's reply until all three subagents have returned results.", "Retries need a limit. Holding every reply until all three answer makes each traveller wait on the slowest subagent, and nothing tells them why."],
      ["b", "Raise the vehicle-deck subagent's timeout to 60 seconds, and add a system-prompt rule telling the orchestrator never to report zero spaces.", "A prompt rule can't tell the orchestrator which empty list was a failure, and every traveller waits longer for the rare timeout."],
      ["c", "Return a status and an error field with every subagent result, and have the orchestrator tell travellers when a lookup failed.", "The orchestrator can tell “found nothing” from “could not look”, and words each reply to match."],
      ["d", "Merge the three subagents into one agent that holds the schedule, cabin and vehicle-deck tools, so no handoff is left to fail.", "One agent's context grows with every tool set, and a tool call that times out still needs its failure reported as a failure."],
    ],
    correct: "c",
    explanation: "Subagents share nothing implicitly: the orchestrator knows only what each result carries. A failure has to travel as data, a status and an error, so “could not look” is never read as “found none”.",
  },
  {
    id: "arena-engine-q-empty", concept: "found-none", objective: "1.1",
    prompt: "A hotel group's concierge agent fans each guest request out to restaurant, spa and parking subagents, and each subagent now returns a status of ok or error with its results. Since a teammate changed the orchestrator to report every empty result as a failed lookup, calls to the front desk have risen by a third, mostly from guests told the spa “could not be checked” on fully booked weekends. Error statuses are rare. What should the orchestrator do?",
    options: [
      ["a", "Re-query the subagent once on every empty result, and tell the guest the lookup failed only if the second result is empty too.", "An ok result with no slots is already the answer. Asking twice adds a wait and still reports a failure when the spa is simply full."],
      ["b", "Treat an ok status with no results as a real answer and an error status as a failure, and word each reply to match.", "The status is there so the orchestrator can tell “nothing found” from “could not look”; each gets its own honest reply."],
      ["c", "Reply to every ok-but-empty result that availability could not be confirmed, and offer each guest a callback from the front desk.", "It is still a failure message for an answer that came back, and the callbacks land on the same front desk."],
      ["d", "Add a system-prompt rule telling the orchestrator to double-check any empty result before it tells a guest nothing is available.", "A prompt rule can't check anything the status doesn't already say: the orchestrator has the answer and keeps second-guessing it."],
    ],
    correct: "b",
    explanation: "A structured return separates an empty result from a failed lookup. Collapsing them either way misinforms people: one way they hear “none” when nobody looked, the other way they hear “failed” when the answer was real.",
  },
  {
    id: "arena-engine-q-refund", concept: "restart", objective: "1.2",
    prompt: "A pharmacy chain's refill agent runs on workers that take sessions from a queue and charge patients through a charge_card tool. Each session's progress lives only in its worker's memory. When a worker crashes, the queue hands the session to another worker, which starts the agent loop over from the beginning. Last month 23 patients were charged twice after crashes that came between a charge and its reply. The card processor accepts an idempotency key. Which changes together stop the repeats without losing patients' progress?",
    options: [
      ["a", "Save each session's state to a shared store after every step, and have the next worker resume from the last saved step.", "A session picks up where it stopped on any worker, instead of starting over and repeating the charge."],
      ["b", "Before any charge, have the model read the conversation and decide whether this patient has already been charged.", "The model sees only its context; a charge that went through just before the crash isn't in a restarted conversation."],
      ["c", "Make the queue wait ten minutes before it hands an unfinished session to another worker, so a crashed worker can recover.", "A crashed worker's memory is gone either way; waiting only delays the same restart from the beginning."],
      ["d", "Send every charge_card call with an idempotency key built from the order and the step, so the processor ignores a repeat.", "If a step does run twice, the processor answers “already charged” instead of charging again."],
      ["e", "Raise each worker's memory limit and add health checks, so that workers under load crash far less often than now.", "Fewer crashes make the repeat rarer, but the next one still restarts from the beginning and charges again."],
    ],
    correct: ["a", "d"], select: 2,
    explanation: "Durable execution needs both halves: progress saved outside the process, so any worker can pick up where the last one stopped, and side effects keyed, so a repeated step does nothing twice.",
  },
  {
    id: "arena-engine-q-voucher", concept: "restart", objective: "1.2",
    prompt: "A car-rental company's roadside agent works each breakdown for up to an hour, booking tow trucks through a book_tow tool. During Tuesday's deploy the hosts restarted, and the team's runtime brought each open session back by sending the driver's first message again. Seven drivers had two tow trucks booked and billed. Conversation history lived only in each host's memory, so four other sessions were lost entirely. Which change best lets sessions continue across the next deploy without repeating bookings?",
    options: [
      ["a", "Schedule deploys for the quietest overnight hour and drain each host for ten minutes first, so far fewer sessions are cut off.", "Fewer interruptions make it rarer but leave history in host memory and the repeatable booking call in place."],
      ["b", "Add an instruction telling the agent to look through the conversation for an earlier booking before it calls book_tow again.", "A re-sent first message starts a conversation with no booking in it, and the model can't see what the towing system did."],
      ["c", "Save session state in a shared store, give book_tow an idempotency key per breakdown, and resume from the last saved step.", "Saved state survives any restart, and the key turns a repeated booking into a no-op."],
      ["d", "End every open session at a restart and text each driver a link to start over, so no earlier tool call runs twice.", "It avoids duplicates by throwing away up to an hour of work and making stranded drivers start again."],
    ],
    correct: "c",
    explanation: "A long-running agent survives interruption when its progress lives outside the process: state saved where any host can pick it up, and side effects keyed so a repeated step does nothing twice.",
  },
  {
    id: "arena-engine-q-willcall", concept: "fixed-willcall", objective: "1.3",
    prompt: "A city library system's agent handles about 2,400 hold pickups a week. Traces show 88% make the same three tool calls in the same order (find the hold, check the card, mark it collected), and each agent run costs about five times what a fixed code path would, with patrons waiting at the kiosk. The rest vary: expired cards, holds placed for a family member, items still in transit. What should the team change?",
    options: [
      ["a", "Keep the open-ended agent for every pickup, since it already handles both the routine and the unusual requests correctly.", "It pays agent cost, and agent latency, on a path that never varies."],
      ["b", "Add a planner subagent that splits each pickup into steps and hands them to worker subagents running in parallel.", "More orchestration on a path that is already fixed raises cost and latency further."],
      ["c", "Keep the agent for every pickup but move the kiosk to a smaller model, with the three calls written into its system prompt.", "It trims the price without asking whether a fixed path needs a model choosing its steps at all."],
      ["d", "Run the routine path as a code workflow of the three calls, and hand any pickup that leaves it to the agent.", "The routine 88% run at code cost and speed, and the pickups that vary keep the agent's flexibility."],
    ],
    correct: "d",
    explanation: "Production traces show where a system belongs on the workflow-to-agent spectrum: fixed steps go in code that calls the model only where needed; autonomy is worth its cost where the next step depends on what turns up.",
  },
  {
    id: "arena-engine-q-varied", concept: "varied-willcall", objective: "1.3",
    prompt: "After a parcel-locker company moved routine collections into a code workflow, someone proposes retiring the agent path to cut cost further. About 60 of 1,500 daily collections involve an expired code, a parcel split across two lockers, or a pickup for a neighbour, and the workflow has no branch for them. Today the agent resolves 55 of those 60 without staff. What should happen to those collections?",
    options: [
      ["a", "Keep the code workflow for routine collections, and hand any collection that leaves its path to the agent to work out.", "The routine path stays cheap, and the collections that vary keep the agent that resolves them."],
      ["b", "Send every collection that doesn't fit the workflow straight to the support line, where staff resolve it by hand.", "Staff take on 60 collections a day that the agent resolves today."],
      ["c", "Move all 1,500 collections back to the agent, so that one system handles every collection the same way.", "The routine 96% go back to agent cost for no gain."],
      ["d", "Force them through the workflow's steps, and let the last step fail with an error the customer can report to support.", "Customers get errors for collections the agent could resolve."],
    ],
    correct: "a",
    explanation: "Choosing a workflow for the fixed path doesn't mean removing the agent: keep autonomy for the requests whose next step depends on what is found, and hand them over from the workflow.",
  },
  {
    id: "arena-engine-q-window", concept: "long-session", objective: "1.4",
    prompt: "A bank's mortgage assistant holds conversations that run two to three hours while customers gather documents. By the second hour, more than half the context window is old account-lookup results. Preferences the customer stated early (email only, no calls before 10 a.m.) must hold for the whole conversation and for next week's follow-up, which starts a new conversation. The team's harness trims the oldest turns when the window fills. Which change fits?",
    options: [
      ["a", "Raise max_tokens so the assistant has room to restate the customer's preferences at the end of every reply it sends.", "max_tokens limits the output; it doesn't shrink what fills the input."],
      ["b", "Clear old tool results with context editing, and keep the preferences in the conversation where the customer stated them.", "Today holds, but next week's new conversation starts without them."],
      ["c", "Clear old tool results with context editing, and keep the customer's lasting preferences in the memory tool.", "The stale lookups leave the window, and the preferences outlast this conversation for next week's."],
      ["d", "Trim the oldest turns earlier, at half full instead of full, so the window never quite reaches its limit.", "The preferences were stated first, so they are trimmed sooner."],
    ],
    correct: "c",
    explanation: "Choose the context tool by what fills the window and what must survive: context editing clears old tool output and keeps the turns; the memory tool keeps facts that must outlast the conversation.",
  },
  {
    id: "arena-engine-q-tools", concept: "long-session", objective: "1.4",
    prompt: "A university IT help agent keeps support threads open for hours. In a typical long thread about 60% of the context is stale log-search results, the back-and-forth itself runs past 120 turns, and a few account facts (the student's laptop model, a pending password reset) must still be known when the student returns next week in a new thread. Which mapping of context tools to these problems fits best?",
    options: [
      ["a", "Compaction for all three, since one summary keeps the thread short and carries the account facts along with it.", "A summary lives in this thread; next week's new thread starts without it, and stale results ride along in prose."],
      ["b", "Context editing for the stale log results, compaction for the long back-and-forth, and the memory tool for the account facts.", "Each tool fits its problem: clearing old tool output, summarizing a long thread, and keeping facts beyond it."],
      ["c", "Context editing for the stale log results and the account facts, since clearing tool results keeps the student's own turns.", "Clearing keeps this thread's turns, but next week's new thread can't see them."],
      ["d", "The memory tool for the stale log results, context editing for the back-and-forth, and compaction for the account facts.", "Each tool is on the wrong problem: memory would store the clutter, clearing tool results doesn't shorten the turns, and a summary stays in this thread."],
    ],
    correct: "b",
    explanation: "Context editing clears old tool output, compaction summarizes a long conversation, and the memory tool stores facts that must outlast both.",
  },
  {
    id: "arena-engine-q-cache", concept: "general", objective: "1.4",
    prompt: "A travel agency's itinerary agent runs long sessions on a large cached prefix: 40 tool definitions, then a 6,000-token system prompt, then the conversation. Midway through the busy season the team must add one instruction, quote every price with fees included, to sessions already under way, while keeping the cache hits on the tools and the system prompt that hold costs down. Which change does that?",
    options: [
      ["a", "Edit the system prompt to add the instruction, since the system prompt is where the agent's standing rules belong.", "A change to the system prompt invalidates the cached system prompt and every message after it."],
      ["b", "Add a new tool whose description carries the instruction, so the agent reads it beside the pricing tools it already uses.", "Changing tool definitions invalidates the whole cache: tools, system prompt and messages."],
      ["c", "Add the instruction as a later message in each conversation, leaving the cached tools and system prompt unchanged.", "The tools and system prompt stay identical, so their cache still hits; only what follows the change is new."],
      ["d", "Switch tool_choice to force a pricing tool on every turn, so every price passes through code that adds the fees.", "Changing tool_choice invalidates the cached messages, and forcing one tool every turn takes away the agent's other moves."],
    ],
    correct: "c",
    explanation: "The cache follows tools, then system, then messages, and a change at one level invalidates it and everything after it. An instruction added late in the messages leaves the expensive prefix cached.",
  },
  {
    id: "arena-engine-q-release", concept: "release", objective: "2.3",
    prompt: "A grocery delivery company's support agent runs on a versioned system prompt. Version 7 passed the offline evaluation suite, was edited into the live prompt and reached every customer at once; by evening its satisfaction score had fallen eleven points, and undoing it took a 25-minute pipeline run. Company policy says a release must be reversible in under a minute. Version 8 has passed the same suite. How should it ship?",
    options: [
      ["a", "Ship version 8 to a small share first behind a flag, gated on the satisfaction score, and switch back by flag if it falls.", "A bad version reaches a few customers and reverts in seconds, with no pipeline run."],
      ["b", "Run the offline suite again with more examples, then edit version 8 into the live prompt during the quietest hour.", "The suite already passed version 7; it can't predict live satisfaction, and there is still no fast way back."],
      ["c", "Ship version 8 to every customer at once with an alarm on the score, and rerun the pipeline to restore version 7 if it fires.", "It spots the harm after everyone has it, and rolling back still takes the 25-minute pipeline run."],
      ["d", "Freeze prompt changes for the rest of the quarter, and gather customer feedback on version 7 before any further release.", "It stops releases without making the next one any safer."],
    ],
    correct: "a",
    explanation: "Treat prompts as release artifacts: a fixed version, a small share first with a metric that can stop it, and a switch back that needs no deploy.",
  },
  {
    id: "arena-engine-q-bag", concept: "policy-change", objective: "2.4",
    prompt: "A theme park's assistant has been quoting visitors last year's ride height rules. The current rules document is in the search index, but for “Can my four-year-old ride the coaster?” the retrieval log puts its best chunk 9th of 40 candidates, behind three chunks from last year's version, and the assistant passes only the top 6 to the model. Staff have handled 80 complaints this week. Which fix targets the failing stage?",
    options: [
      ["a", "Tell the model in its system prompt to prefer the most recent document whenever two versions of a rule disagree.", "The current chunk never reaches the model, so there is nothing for it to prefer."],
      ["b", "Add a signal to reranking so that rules in effect today rank above older versions of the same rules.", "The current rules move into the top 6 the model reads."],
      ["c", "Re-index every rules document overnight, so the index is rebuilt from the current files before the park opens.", "The current rules are already indexed; ranking is what drops them."],
      ["d", "Switch the assistant to a larger model that is better at noticing when the rules it was given look out of date.", "A larger model still answers from the chunks it was given."],
    ],
    correct: "b",
    explanation: "Diagnose grounding stage by stage. When the right source is indexed but sits below the cut, the fix belongs in ranking, not in the prompt or the model.",
  },
  {
    id: "arena-engine-q-permit", concept: "policy-change", objective: "2.4",
    prompt: "A city's permit assistant answers questions about parking-permit rules from a retrieval index that holds every version of each rule, current and superseded, each chunk tagged with the date it takes effect. For “Do I need a permit on Sundays?” the current rule is indexed, but its chunk ranks 11th of 30 by embedding similarity, below two superseded versions, and the model reads only the top 6. Which changes fix the failing stage?",
    options: [
      ["a", "Tell the model in its system prompt to prefer the most recent rule whenever two retrieved versions disagree.", "The current rule never reaches the model, so there is nothing newer for it to prefer."],
      ["b", "Filter retrieval by effective date, so that superseded versions of a rule are never returned as candidates.", "The stale versions leave the candidates, and the current rule rises into the six the model reads."],
      ["c", "Re-index every permit rule tonight so that the index is rebuilt from the current version of each document.", "The current rule is already indexed; re-indexing it changes nothing about where it ranks."],
      ["d", "Add the effective date as a reranking signal, so a rule's current version ranks above its older versions.", "The current version moves above the superseded ones and into the six the model reads."],
      ["e", "Raise the number of chunks the model reads from 6 to all 30, so the current rule is always in its context.", "It raises the cost of every question and still hands the model the stale versions to choose between."],
    ],
    correct: ["b", "d"], select: 2,
    explanation: "The right rule was indexed but never reached the model, so the fix belongs at retrieval and ranking: keep superseded versions out of the candidates, or rank by the date a rule takes effect.",
  },
  {
    id: "arena-engine-q-index", concept: "policy-unindexed", objective: "2.4",
    prompt: "A museum's visitor assistant has been quoting last year's photography rules. The new rules were published at 13:00, and the search index rebuilds every six hours, at 06:00, 12:00 and 18:00. For “Can I use a flash in the galleries?” the retrieval log shows no chunk from the new document among the 30 candidates, while last year's version ranks 1st, and the model reads the top 8. What should the team do?",
    options: [
      ["a", "Add a recency signal to reranking, so that newer documents always rank above older versions of the same visitor rules.", "Reranking can only order what the index returns, and the new rules aren't in it yet."],
      ["b", "Tell the model in its system prompt to prefer the newest rules, and to say so when two versions seem to disagree.", "The model never sees the new rules, so there is nothing newer to prefer."],
      ["c", "Raise the number of chunks that reach the model from 8 to all 30, so that no relevant chunk is ever left out.", "The new document still isn't among the 30."],
      ["d", "Index the new document now, and index on every publish instead of waiting for the next scheduled rebuild.", "The search can return the new rules within minutes, and the next change won't wait hours."],
    ],
    correct: "d",
    explanation: "Find the stage where the source is lost. A document that isn't in the index can't be ranked or read, so the fix is at ingestion: index it now, and index on every publish.",
  },
  {
    id: "arena-engine-q-approval", concept: "general", objective: "1.1",
    prompt: "A ski resort's guest agent orchestrates three workers: bookings, lift passes and refunds. Resort policy says a refund over $100 needs a decision from a staff member before money moves, and last month two $300 refunds went out unreviewed when the refund worker decided on its own. Staff answer approval requests within 15 minutes during opening hours. Where should the approval step sit in the orchestration?",
    options: [
      ["a", "The refund worker asks the guest to confirm the amount in chat, and issues the refund once the guest agrees to it.", "The guest isn't the approver the policy names; confirming the amount puts no staff decision before the money moves."],
      ["b", "The orchestrator pauses the refund task, sends it with the booking details to staff, and resumes on their answer.", "The decision sits where the orchestration can hold the money until a person has said yes."],
      ["c", "The orchestrator issues every refund at once, and flags those over $100 for staff to review the next morning.", "It finds the problem after the money has moved."],
      ["d", "Each worker keeps its own copy of the approval rule in its prompt, and decides for itself whether to ask staff.", "A rule in a prompt is not a checkpoint, and that is how the two refunds went out."],
    ],
    correct: "b",
    explanation: "An approval is a step in the orchestration: the orchestrator holds the task, routes it to the person who decides with the context they need, and resumes only on their answer.",
  },
  {
    id: "arena-engine-q-migrate", concept: "general", objective: "1.2",
    prompt: "A tax-filing assistant keeps sessions open for days while customers upload documents. On Monday the team moves every session to a new model version and a new tool set: pay_balance is renamed submit_payment and takes a different input schema. About 900 sessions will be mid-filing, and some have already paid a balance. Their stored transcripts contain calls to pay_balance. Which approach lets in-flight sessions go on without repeating payments?",
    options: [
      ["a", "Carry each session's saved state (the return, the step reached, payments already made) into a fresh session on the new setup.", "The new session starts from facts the app recorded, including which payments went through, and no payment is repeated."],
      ["b", "Resume each stored transcript unchanged on the new setup, so the agent rereads the whole conversation and carries on.", "The transcript's pay_balance calls match no tool the new session offers, and a transcript is not a record of what the payment system did."],
      ["c", "Hold every in-flight session until the filing deadline passes, then move the remaining ones to the new setup at once.", "Customers wait for days, and the move still has to happen."],
      ["d", "Re-send each session's first message to the new setup, letting the agent rebuild the return and its payments from scratch.", "The agent works the payment out again and can pay twice."],
    ],
    correct: "a",
    explanation: "When the tools a transcript was written against no longer exist, resuming it is fragile. The Agent SDK sessions guide makes a related point about moving work between hosts: capturing the state your app needs and passing it into a fresh session is often more robust than carrying transcripts over. The same reasoning applies here; the docs don't speak to model changes directly.",
  },
];

/** The kinds new on each day: each look-alike pair is met together. */
const unlockOrder: Concept[][] = [["fixed-willcall", "varied-willcall", "timeout", "found-none"], ["restart", "long-session"], ["release", "policy-change", "policy-unindexed"]];
const unlockDay = (concept: Concept) => unlockOrder.findIndex((day) => day.includes(concept)) + 1;
/** Will-call batch sizes by hand, shared by both halves of the pair. */
const pickupSizes = [9, 14, 22, 30, 41, 55] as const;

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, EngineItem>[] {
  const fresh = new Set<Concept>(unlockOrder[number - 1] ?? []);
  const order = shuffle([...clocks], random);
  const sizes = shuffle([...pickupSizes], random);
  // Seeds drawn without replacement, and never two items saying different things about one place, name or version.
  const taken = new Set<string>();
  const usedSeeds = new Set<string>();
  // How often each kind has come up today (callbacks aside), so a kind that repeats brings its counter seed.
  const seen = new Map<Concept, number>();
  const made = picks.map(({ concept, returning }, index) => {
    const total = seedCount(concept);
    const plain = plainSeeds[concept];
    const times = returning ? 0 : (seen.get(concept) ?? 0) + 1;
    if (!returning) seen.set(concept, times);
    // A kind met before may bring a seed whose facts change its usual move (never on its first day or a callback). It
    // is certain on the first two days after the kind is new, and whenever the kind comes up a second time in a day, so
    // no learner reaches the settings having met only the familiar case.
    const early = number - unlockDay(concept) <= 2 && times === 1;
    const counter = total > plain && !fresh.has(concept) && !returning && (early || times > 1 || random() < .4);
    const pool = shuffle(counter ? Array.from({ length: total - plain }, (_, at) => plain + at) : Array.from({ length: plain }, (_, at) => at), random);
    const clock = concept === "long-session" ? undefined : order[index % order.length];
    const voice = Math.floor(random() * voiceCount);
    const size = concept === "fixed-willcall" || concept === "varied-willcall" ? sizes[index % sizes.length] : undefined;
    const fits = (pick: number) => {
      const item = itemFor(concept, pick, clock, voice, size);
      return !usedSeeds.has(`${concept}:${pick}`) && !item.places.some((place) => taken.has(place));
    };
    const pick = pool.find(fits) ?? pool.find((at) => !usedSeeds.has(`${concept}:${at}`)) ?? pool[0];
    const item = { ...itemFor(concept, pick, clock, voice, size), fresh: fresh.has(concept) };
    usedSeeds.add(`${concept}:${pick}`);
    for (const place of item.places) taken.add(place);
    return { concept, returning, item };
  });
  made.sort((left, right) => left.item.clock.localeCompare(right.item.clock));
  return made.map(({ concept, returning, item }, index) => ({
    id: `ae${number}-t${index + 1}`, concept, returning, customer: item.source, line: item.line, kind: "single" as const, items: [item],
  }));
}

export const content: ShiftContent<Concept, EngineItem> = {
  concepts: ["fixed-willcall", "timeout", "varied-willcall", "found-none", "restart", "long-session", "release", "policy-change", "policy-unindexed"],
  unlockOrder,
  easy: "fixed-willcall",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: EngineItem): DayCustomer<EngineItem> => ({ name: item.source, line: item.line, item });

/** A normal event: one of every kind, doors to close, and one gift-card top-up caught mid-deploy (a counter seed the
 *  restart setting has to cover). Will-call batches carry their own sizes. */
export const normalPlan: readonly (readonly [Concept, number, string, number?])[] = [
  ["fixed-willcall", 0, "12:10", 60], ["timeout", 0, "12:40"], ["found-none", 0, "13:05"], ["varied-willcall", 1, "13:20", 10],
  ["restart", 4, "13:40"], ["restart", 1, "14:02"], ["fixed-willcall", 2, "14:20", 50], ["release", 1, "14:45"], ["long-session", 1, "15:00"],
  ["policy-change", 1, "15:30"], ["policy-unindexed", 0, "15:40"],
];
function normal(): DayCustomer<EngineItem>[] {
  serial = 0;
  return normalPlan.map(([kind, pick, clock, size]) => customer(itemFor(kind, pick, clock, 0, size)));
}

/** Event day: four hours, 500 will-call pickups in batches (460 on the usual steps, 40 that vary), two season-ticket
 *  holders' long conversations, the 14:02 deploy, v13 shipping, the bag policy ranked low and the outside-food policy not
 *  yet indexed. Plain seeds only. */
export const eventPlan: readonly (readonly [Concept, number, string, number?])[] = [
  ["fixed-willcall", 0, "12:05", 60], ["fixed-willcall", 0, "12:12", 60], ["policy-change", 0, "12:15"], ["varied-willcall", 0, "12:20", 10],
  ["fixed-willcall", 1, "12:30", 55], ["found-none", 0, "12:40"], ["timeout", 0, "12:50"], ["fixed-willcall", 0, "13:00", 60],
  ["varied-willcall", 1, "13:10", 10], ["release", 0, "13:20"], ["fixed-willcall", 1, "13:30", 55], ["timeout", 1, "13:40"],
  ["varied-willcall", 2, "13:50", 10], ["restart", 0, "14:02"], ["restart", 1, "14:02"], ["fixed-willcall", 1, "14:10", 55],
  ["found-none", 1, "14:30"], ["fixed-willcall", 0, "14:40", 60], ["policy-unindexed", 0, "14:50"], ["long-session", 0, "15:00"],
  ["varied-willcall", 3, "15:05", 10], ["fixed-willcall", 1, "15:10", 55], ["release", 1, "15:20"], ["timeout", 2, "15:30"],
  ["restart", 2, "15:40"], ["long-session", 1, "15:45"], ["found-none", 2, "15:50"],
];
function big(): DayCustomer<EngineItem>[] {
  serial = 300;
  return eventPlan.map(([kind, pick, clock, size]) => customer(itemFor(kind, pick, clock, 0, size)));
}

const platformRules: ContextPaper = { title: "Platform rules", tag: "policy", trusted: true,
  text: "A payment may run once per order. Releases must be reversible in under a minute. Season-ticket holders’ wishes must carry over to their next game. Nothing is kept about guests without an account after the event." };

export const arenaEngine: MissionPack<Concept, EngineItem, Route, Concept> = {
  id: "arena-engine",
  missionId: "venue-agent-runtime",
  replaces: ["venue-agent-runtime"],
  track: "developer-professional",
  place: "enterprise-center",
  building: "Enterprise Center",
  room: "Event operations desk",
  title: "Stabilize the event-day agent runtime",
  objectives: ["1.1", "1.2", "1.3", "1.4", "2.3", "2.4"],
  people: {
    brief: morgan, summary: morgan,
    // Each look-alike pair has one speaker, so who is talking never tells the pair apart.
    why: (concept) => concept === "fixed-willcall" || concept === "varied-willcall" || concept === "policy-change" || concept === "policy-unindexed" ? morgan : priyanka,
    setup: priyanka, bigDay: morgan,
  },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({ heading: `${item.clock} · ${item.heading}`, lines: item.lines, quote: item.quote }),
  context: (ticket) => {
    const item = ticket.items[0];
    const papers: ContextPaper[] = [platformRules];
    if (item.kind === "restart") papers.push({ title: "Restart log", tag: "log",
      text: `Last deploy: ${item.session} had sent ${item.twist === "nokey" ? "add_gift_card_funds" : "issue_refund"} for $${item.amount}; no answer came back before the restart. Our runtime restarts a session by sending its first message again.` });
    if (item.kind === "fixed-willcall" || item.kind === "varied-willcall") papers.push({ title: "Usage", tag: "traces",
      text: "Will-call: 92% of pickups take the same four steps in order; through the agent a pickup costs 24¢, through the script 4¢. The other 8% take different steps each time." });
    if (item.kind === "long-session") papers.push({ title: "Usage", tag: "traces", text: "Hour three: 70% or more of a long conversation is old seat-map results." });
    if (item.kind === "release") papers.push({ title: "Release history", tag: "history",
      text: "v12 went into the live prompt for every guest; transfers to Morgan's desk doubled; undoing it took a 40-minute redeploy." });
    if (item.kind === "policy-change") papers.push({ title: "Retrieval log", tag: "log",
      text: `For “${item.question}”, today's ${item.doc} ranked ${placeText(item.rank!)}; last season's ranked 2nd. The top 5 reach the agent.` });
    if (item.kind === "policy-unindexed") papers.push({ title: "Retrieval log", tag: "log",
      text: `For “${item.question}”, no result came from today's ${item.doc}; last season's ranked 2nd. The top 5 reach the agent.` });
    return papers;
  },
  copy: {
    person: "Event",
    routesLabel: "What the agent does",
    itemsLabel: "What reached the engine",
    howto: "Read what's about to happen, then decide what the agent does.",
    done: "That's today's decisions made. More tomorrow.",
    back: "Back to the engine room",
    first: "Last event day our guest agent told 31 guests there was no parking, refunded someone twice, and a prompt change doubled the guests sent to my desk. Today you decide what it does.",
    clean: (mission) => `Mission ${mission}. Yesterday everything that reached the engine went the right way. Let's keep it that way.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday cost my desk ${minutes} minutes of follow-up. Some of those guests are back.`,
    unlock: {
      restart: "New today: a deploy in the middle of a refund, and a season-ticket holder here all afternoon.",
      release: "New today: new instructions going live, and two policies that changed this morning.",
    },
    closingClean: "Every lookup told the truth, every refund ran once, and nothing reached every guest at once. That's the engine running.",
    closingSome: (minutes) => `My desk still owes ${minutes} minutes of follow-up from today's misses.`,
    stakeLabel: "Guests misinformed or charged twice",
  },
  rules: {
    intro: "You've decided each arrival by hand. On event day the engine runs on standing settings: what a worker's reply carries, how sessions pick up, which pickups the script runs, how conversations make room, how instructions ship and how search keeps up. Set them, then run a normal event.",
    kinds: [
      { id: "timeout", label: "A worker runs out of time", detail: "its search never finished; it hands back nothing", sample: itemFor("timeout", 0) },
      { id: "found-none", label: "A worker's search finishes and finds nothing", detail: "the search finished; the place really is full", sample: itemFor("found-none", 0) },
      { id: "restart", label: "A deploy mid-payment", detail: "the payment was sent; no answer came back", sample: itemFor("restart", 0) },
      { id: "fixed-willcall", label: "Will-call on the usual steps", detail: "the same four steps in order (92%)", sample: itemFor("fixed-willcall", 0) },
      { id: "varied-willcall", label: "Will-call that varies", detail: "names that don't match, split orders (8%)", sample: itemFor("varied-willcall", 0) },
      { id: "long-session", label: "A long conversation fills up", detail: "mostly old seat maps; a season-ticket holder coming back", sample: itemFor("long-session", 0) },
      { id: "release", label: "New instructions", detail: "a new version, offline tests passed", sample: itemFor("release", 0) },
      { id: "policy-change", label: "A changed policy ranks low", detail: "indexed, but below the top 5", sample: itemFor("policy-change", 0) },
      { id: "policy-unindexed", label: "A changed policy isn't indexed yet", detail: "saved after the last index run", sample: itemFor("policy-unindexed", 0) },
    ],
    // The gift-card restart and the live release are covered by their own kind's sound setting. The one-time guest's
    // right move, "clear old lookups only", is the `status` route, so the setting that decides it is the timeout's
    // (scripts/check-missions.cjs: every item of one kind shares its right route). It plays by hand only.
    kindOf: (item) => item.twist === "once" ? "timeout" : item.kind,
  },
  day: {
    name: "Event day",
    kind: "Rush",
    brief: "Doors at noon, four hours: 500 will-call pickups, season-ticket holders all afternoon, a deploy at 14:02, v13 and two policy changes. Nobody's at the controls: the engine runs on your settings, beside the old runtime.",
    limits: { staffMinutes: 30, spendCents: 340 },
    routeMinutes: { status: 2, rollout: 5, again: 1 },
    personCents: 4,
    routeCents: { agent: 24, workflow: 4, journal: 1, drain: 1, rollout: 2, rank: 1, again: 3 },
    handoffRoutes: [],
    stakeGoal: "No guest told something false or charged twice",
    normal,
    big,
    held: "Every lookup told the truth, every refund ran once, and v13 never reached everyone at once. Keep these settings.",
    missed: "Some arrivals went the wrong way. Each one below names the setting that sent it.",
    replacedName: "The old runtime",
  },
  scene: { stake: "guest-harm", shape: "engine" },
  guide: {
    hand: {
      name: "The engine room",
      goal: "Decide what the agent does with each thing that reaches the engine, so no guest is told something false or charged twice.",
      talk: [
        { line: "Last event day our guest agent told 31 guests there was no parking, refunded someone twice, and a prompt change doubled the guests sent to my desk.", reply: "What's behind it?" },
        { line: "Each part of the engine does one job for the agent: looking things up, taking payments, running ticket pickups, remembering, shipping new instructions, searching our documents.", reply: "And my part?" },
        { line: "Things reach the engine through the day. For each one, you decide what happens. Good means every answer is true and every refund runs once.", reply: "Start the engine" },
      ],
      steps: [
        "Read what's about to happen.",
        "Look at the evidence; more is under More details.",
        "Answer the question. The engine shows what happened.",
        "Stuck? Two hints: where to look, then the rule.",
      ],
    },
    setup: {
      name: "The engine settings",
      goal: "Set how the engine runs when nobody is deciding by hand, one page at a time, then run a normal event where every arrival goes the right way.",
      talk: [
        { line: "On event day nobody decides arrivals one by one. The engine runs on standing settings: six pages, from what a worker's reply carries to how search keeps up.", reply: "Where do they start?" },
        { line: "On the old runtime, the way it ran last event. A setting has to cover every arrival of its kind, the odd ones too. Then we run a normal event and see what each setting sent the wrong way.", reply: "Show me the first page" },
      ],
      steps: [
        "Each page is one setting. It opens on how the old runtime does it.",
        "Pick an answer on each page; the camera turns to the part it sets.",
        "Run a normal event. Each miss names the setting that sent it: change it and run again.",
      ],
    },
    bigDay: {
      name: "Event day",
      goal: "Run the four-hour event day on your settings and meet every goal under “To hold the day”.",
      talk: [
        { line: "Doors at noon, four hours: 500 will-call pickups, two season-ticket holders, a deploy at 14:02, v13 and two policy changes. Nobody's at the controls: the engine runs on your settings.", reply: "What does holding it look like?" },
        { line: "No guest told something false or charged twice, every arrival the right way, my desk's follow-ups inside 30 minutes, and the model bill under $3.40. The old runtime runs the same day beside yours.", reply: "Open the doors" },
      ],
      steps: [
        "Check your settings and the goals under “To hold the day”.",
        "Guess which limit your engine will come closest to; the day starts.",
        "Watch the engine: the clock, Morgan's desk, the model bill, guests let down.",
        "If a goal is missed, open the setting that sent it, change it and run again.",
      ],
    },
  },
};
