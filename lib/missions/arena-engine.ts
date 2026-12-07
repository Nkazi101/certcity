// The Enterprise Center's agent runtime as an engine room (the arena-engine pack; the design is
// research/mission-briefs/arena-engine.md). Parts, from the intake to the search: the fan-out splitter to the seat,
// parking and accessibility workers; the journal, where steps that move money are saved with their keys; the diverter
// between the fixed workflow pipe and the agent's tank; the conversation tank with its drain and the memory flask; the
// rollout valve with the transfers dial and the flag lever; the document search with its ranking dial and INDEXED lamp.
// By hand, each arrival gets three worded answers about it (`answersOf`), each an internal pack route; the box shows the
// facts the learner diagnoses from (a worker's log line, three traces, the time a document was saved against the index
// run), never the verdict. Stage 2 sets the engine's standing settings on six pages (`settingPages`); they amount to the
// pack's per-kind rules. The room reads the gauges computed here (`gaugesOf`). Pure logic; scripts/check-engine.cjs runs it.
import { arenaEngine, capital, firstNameOf, ordinal, placeText, routes, workerWords } from "./packs/arena-engine";
import type { Concept, EngineItem, Route, Worker } from "./packs/arena-engine";
import { runDay } from "./kit";
import type { AnyPack, ContextPaper, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";

export type Part = "splitter" | "journal" | "diverter" | "context" | "rollout" | "feed";
type Point = readonly [number, number, number];

/** The parts, with the name the older panel uses and the plain name the room's flag says. */
export const parts: readonly { id: Part; label: string; plain: string }[] = [
  { id: "splitter", label: "Fan-out splitter", plain: "Lookups" },
  { id: "journal", label: "Journal", plain: "Payments" },
  { id: "diverter", label: "Diverter", plain: "Pickups" },
  { id: "context", label: "Conversation tank", plain: "Conversation memory" },
  { id: "rollout", label: "Rollout valve", plain: "New instructions" },
  { id: "feed", label: "Document search", plain: "Document search" },
];
/** The plain name of a part, as the room's flag says it when an arrival reaches it. */
export const partName = (part: Part) => parts.find(({ id }) => id === part)!.plain;
export const partLabel = (part: Part) => parts.find(({ id }) => id === part)!.label;

/** Where an arrival reaches the engine (what the room lights and the camera comes in on). */
export function partOf(kind: Concept): Part {
  switch (kind) {
    case "timeout": case "found-none": return "splitter";
    case "restart": return "journal";
    case "fixed-willcall": case "varied-willcall": return "diverter";
    case "long-session": return "context";
    case "release": return "rollout";
    case "policy-change": case "policy-unindexed": return "feed";
  }
}

/** Room points (lib/scene/engine-room.ts draws the parts there): where the camera looks at each part. */
export const partPoint: Record<Part, Point> = {
  splitter: [-1.5, 1.6, -2.75], journal: [.1, 1.3, -2.27], diverter: [2.35, 1.4, -2.75],
  context: [4.5, 1.5, -2.75], rollout: [4.7, 1.6, -.9], feed: [4.7, 1.6, .45],
};
/** Where the flag sits over a part (a little above its focus point, clear of its signs). */
export const flagPoint: Record<Part, Point> = {
  splitter: [-1.5, 2.75, -2.75], journal: [.1, 2.45, -2.75], diverter: [1.25, 1.45, -2.5],
  context: [4.25, 2.7, -2.75], rollout: [4.7, 2.8, -.9], feed: [4.7, 2.5, .45],
};
/** Each worker's dial on the splitter. */
export const workerPoint = (worker: Worker): Point => [-1.5 + (worker === "seat" ? -.45 : worker === "accessibility" ? .45 : 0), 1.62, -2.55];
/** The two places every will-call answer acts at. */
export const willCallPlaces = { workflow: { name: "Workflow pipe", at: [2.35, 1.8, -2.75] as Point }, agent: { name: "Agent tank", at: [2.4, .9, -2.27] as Point } };
/** Where the reading a move left is shown while its result is read. */
export const readingPoint: Record<Part, Point> = {
  splitter: [-1.5, 1.62, -2.55], journal: [.65, 1.05, -2.2], diverter: [2.4, 2.42, -2.65],
  context: [4.25, 2.75, -2.65], rollout: [4.7, 2.2, -.82], feed: [4.7, 1.9, .57],
};

/** The older panel's valves (`?work=panel`), each a pack route on a part. */
export const valves: readonly { route: Route; part: Part; label: string; detail: string }[] = [
  { route: "status", part: "splitter", label: "Status and an error field", detail: "a worker's reply says whether its lookup finished" },
  { route: "journal", part: "journal", label: "Saved steps, a key on each payment", detail: "pick up from the last saved step; a repeat does nothing" },
  { route: "workflow", part: "diverter", label: "To the workflow pipe", detail: "fixed steps in code" },
  { route: "agent", part: "diverter", label: "To the agent's tank", detail: "the agent picks each next step" },
  { route: "drain", part: "context", label: "Clear old results, wishes to memory", detail: "context editing; the memory tool keeps what lasts" },
  { route: "rollout", part: "rollout", label: "A small share first, by flag", detail: "a transfers limit that stops it, a flag to switch back" },
  { route: "rank", part: "feed", label: "Rank today's documents first", detail: "documents in effect today above older versions" },
  { route: "again", part: "feed", label: "Run it again", detail: "index the document again, or ask the worker again" },
];
export const valveFor = (route: Route) => valves.find((valve) => valve.route === route)!;

// ---- Stage 1: by hand ------------------------------------------------------------------------------------------------

export const speakerOf = (item: EngineItem) => arenaEngine.people.why(item.kind);
const isWorker = (item: EngineItem) => item.kind === "timeout" || item.kind === "found-none";
const isWillCall = (item: EngineItem) => item.kind === "fixed-willcall" || item.kind === "varied-willcall";
const two = (item: EngineItem, pair: readonly [string, string]) => pair[item.variant % 2];
/** What a worker looks up, in a guest's words (not the situation's "step-free seats", so the right reply never repeats it);
 *  the pack's result quotes the same words. */
const seatsOrParking = (item: EngineItem) => workerWords[item.worker!].heard;

/** What the speaker says: the situation (voice 0), a proposal (the middle voices), or why it matters (the last). Never the
 *  answer as such: a proposal is right on about half the seeds that carry one. */
export function sayOf(item: EngineItem): string {
  const voice = item.voice;
  if (isWorker(item)) {
    const { ask } = workerWords[item.worker!];
    return [
      `The ${item.worker} worker just came back with nothing for ${item.place}. The agent is about to answer ${item.guests} guests asking ${ask}.`,
      `The ${item.worker} worker came back empty for ${item.place}, and ${item.guests} guests are asking ${ask}. I'd let it go out as it stands; an empty search means it's all gone.`,
      `Nothing came back from the ${item.worker} worker for ${item.place}. ${item.guests} guests are asking ${ask}; to be safe, I'd tell them we're not sure yet.`,
      `${item.guests} guests are asking ${ask}, and the ${item.worker} worker sent back nothing for ${item.place}. Whatever the agent tells them, they'll act on it.`,
    ][voice];
  }
  if (item.kind === "restart") {
    const what = `a $${item.amount} ${item.payment}`;
    return [
      `The ${item.clock} deploy will restart the agent mid-conversation. Last deploy, ${item.session} was halfway through ${what}. Decide how sessions like it pick up.`,
      `The ${item.clock} deploy will restart the agent again. Last time ${item.session} was halfway through ${what}. Simplest is to start that chat over from the top.`,
      `Before the ${item.clock} deploy: last time, ${item.session} was halfway through ${what}. I'd carry on where it stopped and resend the money.`,
      `The ${item.clock} deploy will restart the agent. Last deploy, ${item.session} was halfway through ${what}, and that guest only wants it paid once.`,
    ][voice];
  }
  if (isWillCall(item)) {
    const requests = item.requests;
    return [
      `${requests} guests are at the will-call window, where people pick up tickets they bought ahead. The agent is about to work out each pickup.`,
      `${requests} guests are at my will-call window. Let the agent work these out; it has handled every pickup so far.`,
      `${requests} guests are at my will-call window. My guess is a fixed script would get these out faster.`,
      `${requests} guests are at my will-call window, and the line is out the door. Every minute counts there.`,
    ][voice];
  }
  if (item.kind === "long-session") {
    const name = item.holder!, her = item.her!, she = item.she!;
    return [
      `${name} has been talking to the agent since noon. ${capital(her)} conversation is about to run out of room.`,
      `${name}'s conversation is nearly full after three hours. I'd drop the stale searches and write down what ${she} likes somewhere that lasts past tonight.`,
      `${name}'s conversation is nearly full after three hours. Dropping the stale searches should be enough; what ${she} said earlier is still there.`,
      `${name} has been with the agent since noon, and ${her} conversation is nearly full. ${capital(she)} shouldn't have to say it all again.`,
    ][voice];
  }
  if (item.kind === "release") {
    const version = item.version!;
    if (item.twist === "switchback") return [
      `${version} has been live for every guest since ${item.since}, and transfers to Morgan's desk have doubled.`,
      `${version} has been live for everyone since ${item.since}, and transfers have doubled. I'd move a small slice of guests onto ${item.back} first and see if it settles.`,
      `${version} has been live for everyone since ${item.since}, and transfers have doubled. I'd put the whole crowd on ${item.back} again within the minute.`,
      `Since ${item.since}, every guest has had ${version}, and Morgan's desk is taking twice the transfers. Every minute adds more.`,
    ][voice];
    return [
      `The new instructions, ${version}, are about to go live: ${item.change}. They passed our offline tests, and about 4,000 guests are talking to the agent.`,
      `${version} is ready: ${item.change}. I'd let a small share of guests try it before anyone else, and keep a quick way out.`,
      `${version} is ready: ${item.change}. It passed our tests; I'd put it live for the whole crowd and undo it if the phones start ringing.`,
      `${version} is about to go live: ${item.change}. The last bad release doubled the transfers to Morgan's desk, and I don't want that again.`,
    ][voice];
  }
  const doc = item.doc!, question = item.question!;
  return [
    `The ${doc} changed this morning. A guest is asking “${question}”, and the agent is about to look it up and answer.`,
    `The ${doc} changed this morning, and a guest is asking “${question}” I'd get the new copy filed, so the lookup can find it.`,
    `The ${doc} changed this morning, and a guest is asking “${question}” I'd push the new copy up the list so it beats the old one.`,
    `The ${doc} changed this morning. A guest is asking “${question}”, and quoting last season's would send them to my desk.`,
  ][voice];
}

/** The move a speaker's line proposes, if it proposes one (for the checks: proposals are no cue; for the miss note, which
 *  owns a proposal that was followed and wrong). */
export function pitchOf(item: EngineItem): Route | null {
  const voice = item.voice;
  if (voice === 0 || voice === 3) return null;
  if (isWorker(item)) return voice === 1 ? "agent" : "status";
  if (item.kind === "restart") return voice === 1 ? "agent" : item.twist === "nokey" ? "again" : "journal";
  if (isWillCall(item)) return voice === 1 ? "agent" : "workflow";
  if (item.kind === "long-session") return voice === 1 ? "drain" : "status";
  if (item.kind === "release") return item.twist === "switchback" ? (voice === 1 ? "again" : "rollout") : voice === 1 ? "rollout" : "status";
  return voice === 1 ? "again" : "rank";
}

/** `raw`: the headline is machine text (a trace), shown in mono with its line breaks. */
export type Evidence = { kind: string; headline: string; raw?: boolean; facts: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };

/** The box: what the thing is, one large fact, at most two lines; the rest under "More details". Facts only: the learner
 *  reads the diagnosis off them (a log line, a trace, two times of day), never a verdict. */
export function evidenceOf(item: EngineItem): Evidence {
  const papers = (arenaEngine.context?.({ items: [item] } as never) ?? []) as ContextPaper[];
  const more = (extra: readonly { title: string; text: string }[]) => [...extra, ...papers.map(({ title, text }) => ({ title, text }))];
  if (isWorker(item)) return {
    kind: `What the ${item.worker} worker sent back`,
    headline: "Nothing: an empty list",
    facts: [["The worker's own log", item.kind === "timeout" ? "stopped at its time limit; the search never finished" : `search finished: ${item.found}`]],
    papers: more([{ title: "Waiting", text: `${item.guests} guests asking ${workerWords[item.worker!].ask}` }, { title: "Worker", text: `the ${item.worker} subagent, one of three the agent fans each question out to` }]),
  };
  if (item.kind === "restart") {
    const nokey = item.twist === "nokey";
    return {
      kind: `${item.session}'s last saved step, last deploy`,
      headline: `${capital(item.payment!)} of $${item.amount}: sent, no answer back yet`,
      facts: [["The guest asks", `“Did my ${nokey ? "top-up" : "refund"} go through?”`], [nokey ? "Gift-card system" : "Payment system", nokey ? "no repeat check: it can't take a key" : "takes a key on each payment and ignores a repeat"]],
      papers: more([{ title: "Tool", text: nokey ? "add_gift_card_funds" : "issue_refund" }]),
    };
  }
  if (isWillCall(item)) return {
    kind: "Three pickups like these, from the traces",
    headline: item.traces!.map((steps, at) => `#${at + 1}  ${steps}`).join("\n"),
    raw: true,
    facts: [["This batch", `${item.requests} pickups`], ["Per pickup", "the script 4¢, the agent 24¢"]],
    papers: more([{ title: "At the window", text: item.kind === "fixed-willcall" ? "“Picking up two for my order, please.”" : "“It should be under my partner's name, I think.”" }]),
  };
  if (item.kind === "long-session") return {
    kind: `What fills ${firstNameOf(item.holder!)}'s conversation`,
    headline: `${item.used}% old seat-map lookups`,
    facts: [[`Said in ${item.her} first ten minutes`, item.prefs!], ["Coming back?", item.twist === "once" ? "no: first visit, no account; nothing is kept after tonight" : "yes: Saturday's game, in a new conversation"]],
    papers: more([{ title: "When it fills", text: "our app trims the oldest turns" }, { title: `${firstNameOf(item.holder!)} says`, text: "“Same as I said at the start, please.”" }]),
  };
  if (item.kind === "release") {
    if (item.twist === "switchback") return {
      kind: `The new instructions, ${item.version}, live since ${item.since}`,
      headline: "Transfers to Morgan's desk: twice the usual",
      facts: [[`Before it, ${item.back}`, "a week of normal transfers"], ["Release flag", `on ${item.version} for 100% of guests`]],
      papers: more([{ title: "Change", text: item.change! }]),
    };
    return {
      kind: `The new instructions, ${item.version}`,
      headline: capital(item.change!),
      facts: [["Offline tests", "passed (v12 passed them too)"], ["v12, two weeks ago", "doubled transfers; 40 minutes to undo"]],
      papers: more([{ title: "Today", text: "about 4,000 guests talking to the agent" }]),
    };
  }
  // The policy pair: where today's version ranks, and when it was saved against the index run. Missing from the results
  // is not the same as missing from the index (the umbrella policy was indexed and ranks past the 20).
  const rank = item.kind === "policy-change" ? item.rank! : null;
  return {
    kind: `Today's ${item.doc} in our search`,
    headline: rank !== null && rank <= 20 ? `${ordinal(rank)} of 20 results (the agent reads the top 5)` : "Not among the 20 results (the agent reads the top 5)",
    facts: [["Today's version saved at", item.saved!], ["Search index last ran", "08:00 (it runs at 02:00 and 08:00)"]],
    papers: more([{ title: "Last season's version", text: "ranks 2nd" }]),
  };
}

export function questionOf(item: EngineItem): string {
  if (isWorker(item)) return `What should the agent tell these ${item.guests} guests?`;
  if (item.kind === "restart") return `How should sessions like ${item.session} pick up after a restart?`;
  if (isWillCall(item)) return `How should these ${item.requests} pickups run?`;
  if (item.kind === "long-session") return `How should ${firstNameOf(item.holder!)}'s conversation make room?`;
  if (item.kind === "release") return item.twist === "switchback" ? `What should happen to ${item.version} now?` : `How should ${item.version} go live?`;
  return "What should change before the agent answers?";
}

export type Answer = { route: Route; label: string; place?: { name: string; at: Point; side?: "up" | "down" } };

/** Three direct answers about this arrival, each an internal route; worded two ways across seeds and turned so the right
 *  one is not always in the same place. Words the right answer always uses also sit in a wrong one ("saved step",
 *  "switch", "flag", "script", "agent"), so no single word picks it. */
export function answersOf(item: EngineItem): Answer[] {
  const answers = ((): Answer[] => {
    if (isWorker(item)) {
      return [
        // The place is named in one of the two on each seed, alternately, so words shared with the situation are no cue.
        { route: "agent", label: two(item, [`Send the agent's draft as written: “${item.reply}”`, "Send the draft, which tells them there are none left"]) },
        { route: "status", label: two(item, [`“We couldn't check ${seatsOrParking(item)} just now. Ask again shortly.”`, `Replace the draft: the ${item.worker} lookup for ${item.place} failed; ask again soon`]) },
        { route: "again", label: two(item, ["Hold the draft and check with the worker again until it says what's left", "Keep the draft back; ask the worker to check until it sends something"]) },
      ];
    }
    if (item.kind === "restart") {
      const start = { route: "agent" as const, label: two(item, ["From the guest's first message, the whole chat sent again", "From the start: the guest's first message sent again"]) };
      if (item.twist === "nokey") return [
        { route: "again", label: two(item, ["From its last saved step, sending the top-up again with its key", "Pick up at its last saved step; the top-up re-sent with a key"]) },
        { route: "journal", label: two(item, ["From its last saved step, after checking the gift-card log", "Check the gift-card log, then go on from its last saved step"]) },
        start,
      ];
      return [
        { route: "journal", label: two(item, ["From its last saved step, resent under its original key", "Pick up at its last saved step and resend; a duplicate is dropped"]) },
        start,
        { route: "rollout", label: two(item, ["From its last saved step, once Claude says whether it paid", "Pick up at its last saved step, after asking Claude if it paid"]) },
      ];
    }
    if (isWillCall(item)) return [
      // Lengths turn over between the two wordings, so neither the shortest nor the longest label is a cue.
      { route: "workflow", label: two(item, ["The usual four-step script, as plain code", "A fixed script for the four usual steps, with no agent"]), place: { ...willCallPlaces.workflow } },
      { route: "agent", label: two(item, ["Through the agent, which picks each next step", "The agent, choosing each step"]), place: { ...willCallPlaces.agent } },
      { route: "rollout", label: two(item, ["Through the agent, told to follow the usual four-step script", "The agent, with the script's four steps in its instructions"]), place: { ...willCallPlaces.agent, side: "down" } },
    ];
    if (item.kind === "long-session") {
      const her = item.her!;
      return [
        { route: "drain", label: two(item, [`Clear the old lookups and save ${her} wishes to memory`, `Clear the old seat maps; keep ${her} wishes in memory`]) },
        { route: "status", label: two(item, [`Clear the old lookups and keep ${her} wishes in the chat`, `Clear the old seat maps; leave ${her} wishes in the chat`]) },
        { route: "agent", label: two(item, ["Let it fill and keep the chat; our app trims the oldest turns", "Leave it, and our app trims the oldest turns once full"]) },
      ];
    }
    if (item.kind === "release") {
      if (item.twist === "switchback") return [
        { route: "rollout", label: two(item, [`Everyone back to ${item.back} now, by the flag`, `Flag every guest back to ${item.back} at once`]) },
        { route: "again", label: two(item, [`Switch 5% back to ${item.back} by the flag first, then the rest`, `Flag 5% of guests back to ${item.back} first, then everyone`]) },
        { route: "agent", label: two(item, [`Keep ${item.version} live and switch it off in the next deploy`, `Leave ${item.version} live until the next deploy`]) },
      ];
      return [
        { route: "rollout", label: two(item, ["To 5% of guests first, with a flag to switch it off", "First to 5% of guests, behind a flag that switches it off in seconds if transfers rise"]) },
        { route: "agent", label: two(item, ["Into the live prompt for everyone, the old one kept to switch back to", "Straight into the live prompt for every guest at once"]) },
        { route: "status", label: two(item, ["To everyone, watched, and switched back by redeploy if transfers rise", "To every guest, rolled back by redeploy if transfers start to rise"]) },
      ];
    }
    return [
      { route: "rank", label: two(item, ["Rank documents in effect today first", "Put today's documents above their older versions in the ranking"]) },
      { route: "again", label: two(item, ["Index today's document again, then answer", "Index today's version before the agent searches"]) },
      { route: "drain", label: two(item, ["Remove last season's version from the index", "Take last season's version out of the index"]) },
    ];
  })();
  const turn = item.variant % answers.length;
  return [...answers.slice(turn), ...answers.slice(0, turn)];
}

/** Where to look, then the rule. Never the answer. The same two for both halves of a pair, and for a kind's counter seed. */
export function hintsOf(item: EngineItem): readonly [string, string] {
  if (isWorker(item)) return ["Look at the worker's own log: did its search finish?",
    "An empty list from a search that finished means none. From one that stopped early, nobody knows yet."];
  if (item.kind === "restart") return ["Look at the last step: it was sent, but did an answer come back? And what does the system that takes the money do with a repeat?",
    "Only that system knows if it paid. If it ignores a repeat with the same key, send it again with the key; if it can't, check its log first."];
  if (isWillCall(item)) return ["Read the three traces: do these pickups take the same steps in the same order?",
    "Steps that never change belong in code. The agent earns its cost where the next step depends on what it finds."];
  if (item.kind === "long-session") return ["What is filling the conversation, and is this guest coming back to a new one?",
    "Old tool results can be cleared. Only what must outlast this conversation needs a place outside it."];
  if (item.kind === "release") return ["Look at whether these instructions are live yet, and what the last bad release did.",
    "Before it's live: a small share first, with a switch back that needs no redeploy. Once it's hurting everyone: everyone back at once."];
  return ["Compare the time today's version was saved with the last index run. Then: where does it rank?",
    "Search can't return what isn't indexed, and the agent reads only the top 5. Fix the stage where the policy gets lost: indexing or ranking."];
}

/** The rule behind a right move, said after it on the day a kind is new (with the exam's words). */
export const rules: Record<Concept, string> = {
  timeout: "It never finished, so nobody knows: say the lookup failed, never “none”. The reply must carry that status so the agent never has to guess. (Exam term: subagent output with a status and an error.)",
  "found-none": "It finished and found none, so “none” was true. Once each reply carries status ok or failed, the agent tells the two apart without a person reading the log. (Exam term: an empty result is not a failed lookup.)",
  restart: "Saved steps outside the agent, and a key on every payment, so the payment system ignores a repeat. (Exam terms: session persistence, checkpoints, idempotency keys.)",
  "fixed-willcall": "Same four steps every time, so code runs them at a sixth of the cost. (Exam term: a workflow, chosen from production traces.)",
  "varied-willcall": "The next step depends on what it finds, so the agent runs these, and its sixfold cost buys pickups a script would strand. (Exam term: keep the agent where the path varies.)",
  "long-session": "Old lookups cleared to make room today, the wishes saved for the next game. (Exam terms: context editing clears old tool results; the memory tool keeps what must outlast the conversation.)",
  release: "A small share first, a number that stops it, a switch back in seconds. (Exam terms: prompt versioning, progressive rollout, rollback by flag.)",
  "policy-change": "It was saved before the index ran, so it was indexed, just ranked below the cut: the fix is the ranking, so today's policy makes the top 5. (Exam term: a reranking signal, a fix at the retrieval stage.)",
  "policy-unindexed": "It was saved after the last index run, so search had nothing to return: indexing it was the fix, and indexing on every change keeps it from happening again. (Exam term: diagnosing retrieval failures by stage.)",
};
const counterRules: Record<"nokey" | "once" | "switchback", string> = {
  nokey: "The gift-card system can't spot a repeat, so its log is checked before anything is sent again. A key only helps where the system checks it. (Exam term: recovering a step that can't be keyed.)",
  once: "Clearing the old lookups made room, and the turns stay for today. Nothing needs saving for a guest who won't be back, and the rules say keep nothing. (Exam term: context editing.)",
  switchback: "It was already hurting everyone, so everyone goes back at once. A small share first is for going live, not for going back. (Exam term: rollback by flag.)",
};
/** The rule for this item: its counter seed's own, or its kind's. */
export const ruleOf = (item: EngineItem) => item.twist ? counterRules[item.twist] : rules[item.kind];
/** After a right move on a kind met before: one line about this item, no rule. */
export function rightLine(item: EngineItem): string {
  switch (item.kind) {
    case "timeout": return `The log said the search never finished, so “none” would have been a guess about ${item.place}.`;
    case "found-none": return `The log said the search finished: ${item.found}. That was the answer.`;
    case "restart": return item.twist === "nokey" ? "The gift-card system can't check a key, so its log said whether to send again." : `The key let the payment system answer “already paid” for ${item.session}.`;
    case "fixed-willcall": return `The same four steps in every trace: code ran ${item.requests} pickups at a sixth of the cost.`;
    case "varied-willcall": return `The script has no step for ${item.variation!.what}. The agent cost six times as much and got ${item.requests} guests their tickets.`;
    case "long-session": return item.twist === "once" ? `${firstNameOf(item.holder!)} isn't coming back, so clearing the old lookups was all it needed.` : `${firstNameOf(item.holder!)} comes back Saturday in a new conversation, so the wishes went to memory.`;
    case "release": return item.twist === "switchback" ? `${item.version} was already live for everyone, so everyone went back to ${item.back} at once.` : `${item.version} met 5% of guests before anyone else.`;
    case "policy-change": return `Saved at ${item.saved}, before the 08:00 run, so it was indexed but ${placeText(item.rank!)}; the ranking had to change.`;
    case "policy-unindexed": return `Saved at ${item.saved}, after the 08:00 run, so it wasn't indexed yet; indexing it was the fix.`;
  }
}

/** What to look for on each kind, in the day's recap while the exam questions are open (never the rule). */
export const clues: Record<Concept, string> = {
  timeout: "The worker's own log: did its search finish?",
  "found-none": "The worker's own log: did its search finish?",
  restart: "Whether an answer came back, and what the system that takes the money does with a repeat.",
  "fixed-willcall": "The steps in the traces: the same every time, or not.",
  "varied-willcall": "The steps in the traces: the same every time, or not.",
  "long-session": "What fills the conversation, and whether the guest comes back to a new one.",
  release: "Whether the new instructions are live yet, and how fast they can be undone.",
  "policy-change": "When the new policy was saved against the index run, and where it ranks.",
  "policy-unindexed": "When the new policy was saved against the index run, and where it ranks.",
};

/** The exam skill's "practise" words for each kind. */
export const practise: Record<Concept, string> = {
  timeout: "a worker that ran out of time", "found-none": "a worker that found none", restart: "a restart in the middle of a payment",
  "fixed-willcall": "pickups on the usual steps", "varied-willcall": "pickups that vary", "long-session": "a conversation that fills up",
  release: "new instructions going live", "policy-change": "a changed policy ranked low", "policy-unindexed": "a changed policy not indexed yet",
};

/** Why a miss went wrong, in the speaker's own words and with this arrival's own names: the reason and where to look,
 *  never the result again (the result line above it already says what happened). When the learner followed the
 *  speaker's own proposal, the speaker owns it first. */
export function missOf(item: EngineItem, route: Route): string | undefined {
  const note = missReason(item, route);
  return note && pitchOf(item) === route ? `That was my suggestion, and I was wrong. ${note}` : note;
}
function missReason(item: EngineItem, route: Route): string | undefined {
  const name = item.holder ? firstNameOf(item.holder) : "";
  switch (item.kind) {
    case "timeout":
      if (route === "again") return `A worker that ran out of time can run out again. Retry with a limit, and meanwhile tell the ${item.guests} guests the ${workerWords[item.worker!].what} check for ${item.place} failed.`;
      return `The log said the search for ${item.place} never finished, so that empty list meant nobody knew yet, not “none”. Say the lookup failed.`;
    case "found-none":
      if (route === "again") return `The search for ${item.place} had finished, so asking again could only find the same thing. A finished search with no results is an answer.`;
      return `The log said the search finished: ${item.found}. That was a real answer for ${item.place}, so pass it on.`;
    case "restart":
      if (item.twist === "nokey") return route === "agent" || route === "rollout"
        ? `Starting over or asking Claude sends ${item.session}'s $${item.amount} top-up again, and the gift-card system can't spot a repeat. Check its log before anything is sent again.`
        : `A key only helps where the system checks it, and the gift-card system can't. Check its log before ${item.session}'s top-up is sent again.`;
      if (route === "rollout") return `Claude only knows what's in its conversation, and ${item.session}'s refund call never got an answer there. Only the payment system knows whether it paid.`;
      if (route === "again") return `The payment system takes a key and ignores a repeat, so a check by hand only kept ${item.session}'s guest waiting. Pick up from the saved step and send it with the key.`;
      return `Starting over makes the agent work ${item.session}'s $${item.amount} refund out again. Pick up from the last saved step; the key makes the payment system ignore a repeat.`;
    case "fixed-willcall":
      if (route === "rollout") return `Instructions don't change what it is: an agent still makes a model call to pick each step, ${item.requests} times. Steps that never change belong in code.`;
      return `All three traces took the same four steps, so nothing here needed choosing. Code runs ${item.requests} pickups at a sixth of the cost.`;
    case "varied-willcall":
      if (route === "rollout") return `Holding the agent to four steps took away the one thing these needed: room to choose the next step for ${item.variation!.what}.`;
      return `The traces wandered off the four steps: ${item.variation!.what}. A script only knows the steps it was given; here the agent earns its cost.`;
    case "long-session":
      if (route === "agent") return `${capital(item.her!)} wishes were in the oldest turns. The clutter was ${item.used}% old seat maps: clear those, and keep what must last.`;
      if (item.twist === "once") return `${name} has no account and isn't coming back, and we keep nothing after the event. Clearing the old seat maps was enough.`;
      return `Clearing makes room today, but nothing in this conversation reaches Saturday's. ${name}'s wishes must outlast it, so they go to memory.`;
    case "release":
      if (item.twist === "switchback") return route === "again"
        ? `Everyone already had ${item.version}; 5% first kept 95% on it for another half hour of doubled transfers. Going back, everyone goes at once.`
        : `${item.version} stayed live for 40 more minutes of doubled transfers. The flag switches everyone back to ${item.back} in seconds.`;
      if (route === "status") return `Watching finds a bad release only after every guest has ${item.version}, and undoing it still needs a redeploy. Ship to a few first, behind a flag.`;
      return `Nobody knows how ${item.version} behaves until guests meet it. A small share first, with a switch back that needs no redeploy.`;
    case "policy-change":
      if (route === "drain") return `The old version wasn't the problem: today's ${item.doc} ranked too low to reach the top 5. Fix the ranking.`;
      return `Today's ${item.doc} was saved at ${item.saved}, before the 08:00 index run, so it was already indexed. It ranked ${placeText(item.rank!)}: fix the ranking.`;
    case "policy-unindexed":
      if (route === "drain") return `Removing the old version leaves nothing to answer from. The new ${item.doc} was saved at ${item.saved}, after the 08:00 run: index it first.`;
      return `The new ${item.doc} was saved at ${item.saved}, after the 08:00 index run, so search couldn't return it at all. Index it.`;
  }
}

/** Where to look in the room while a result is read: the tag held over the part it reached (the camera comes in close). */
export function watchOf(item: EngineItem): string {
  switch (partOf(item.kind)) {
    case "splitter": return `The tag over the ${item.worker === "accessibility" ? "access" : item.worker} worker's dial says what guests were told.`;
    case "journal": return "The tag over the payment journal says whether it paid once or twice.";
    case "diverter": return "The tag over the pickups says which pipe ran them and what they cost.";
    case "context": return "The tag over the conversation tank says what happened to the wishes.";
    case "rollout": return "The tag over the rollout valve says who has the new version and what transfers did.";
    case "feed": return "The tag over the document search says which policy the agent quoted.";
  }
}

// ---- Stage 2: the engine settings ------------------------------------------------------------------------------------

export type Settings = Record<Concept, Route>;
export const kinds = arenaEngine.rules.kinds;

/** How the old runtime ran: everything through the agent as it was. */
export const oldSettings: Settings = Object.fromEntries(kinds.map(({ id, sample }) => [id, arenaEngine.replacedRoute(sample)])) as Settings;
/** The settings a careful platform engineer leaves (used by the checks; never shown as an answer). */
export const soundSettings: Settings = Object.fromEntries(kinds.map(({ id, sample }) => [id, arenaEngine.correctRoute(sample)])) as Settings;
/** Stage 2 opens on the engine as the old runtime ran it. */
export const startingSettings = (): Settings => ({ ...oldSettings });

/** Saved settings. Settings saved before the not-yet-indexed policy was a kind get the old runtime's line for it. */
export function parseSettings(value: unknown): Settings | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const stored = value as Record<string, unknown>;
  const known = new Set<string>(routes.map(({ id }) => id));
  const settings = {} as Settings;
  for (const { id } of kinds) {
    const pick = stored[id];
    if (pick === undefined && id === "policy-unindexed") { settings[id] = oldSettings[id]; continue; }
    if (typeof pick !== "string" || !known.has(pick)) return null;
    settings[id] = pick as Route;
  }
  return settings;
}

/** The per-kind rules the settings amount to. */
export const kindRules = (settings: Settings): Record<string, string> => ({ ...settings });

/** A day run on the settings, judged by the pack. */
export const playSettings = (settings: Settings, customers: readonly DayCustomer<EngineItem>[], limits?: DayLimits) =>
  runDay(arenaEngine as unknown as AnyPack, kindRules(settings), customers, limits) as DayResult<EngineItem>;
export const normalEvent = () => arenaEngine.day.normal();
export const eventDay = () => arenaEngine.day.big();

/** `short`: the option in a few words, for event day's list of settings. */
export type SettingOption = { id: string; label: string; short: string; set: Partial<Settings> };
export type SettingField = { kind: Concept; label: string; short: string; options: readonly { route: Route; label: string; short: string }[] };
export type SettingPage = {
  id: string; name: string; term: string; part: Part; room: string; line: string; question: string;
  /** Points back to the day by hand (a met kind), and the rule for a page whose kinds aren't met yet. */
  hint: string; rule: string;
  kinds: readonly Concept[];
  /** A page that is one choice (setting one kind, or both will-call kinds at once). */
  options?: readonly SettingOption[];
  /** A page with a row per kind. */
  fields?: readonly SettingField[];
};

const one = (kind: Concept, options: readonly [Route, string, string][]): SettingOption[] => options.map(([route, label, short]) => ({ id: route, label, short, set: { [kind]: route } }));

/** Six pages: contracts and policies, not "which valve per kind". Each opens on the old runtime's setting. A row names
 *  what is seen (a log line, when a document was saved), never the diagnosis, and a page's options are worded alike, so
 *  the right one isn't the only complete-sounding one. Where a kind has a seed whose facts change the usual move (a
 *  gift-card system that can't check a key, a release already live and hurting), the sound option covers it too. */
const workerOptions = [
  { route: "agent" as const, label: "An empty list, as now: the agent reads it as none", short: "empty list" },
  { route: "status" as const, label: "Failed, with its error: the agent says it couldn't check", short: "failed and error" },
  { route: "again" as const, label: "Nothing yet: the agent asks the worker again until it answers", short: "ask again" },
];
const policyOptions = [
  { route: "agent" as const, label: "Search and answer as it is now", short: "as is" },
  { route: "rank" as const, label: "Rank documents in effect today first", short: "rerank" },
  { route: "again" as const, label: "Index today's version again before answering", short: "index again" },
];
export const settingPages: readonly SettingPage[] = [
  { id: "workers", name: "Worker replies", term: "Subagent output that carries a status and an error", part: "splitter", room: "the lookup splitter",
    line: "Each guest question fans out to three workers. Whatever a worker hands back is all the agent knows.",
    question: "What should the agent be handed?", kinds: ["timeout", "found-none"],
    hint: "Think of the two workers that sent back nothing. What in their own logs told you which was which, and does the agent get to see that?",
    rule: "An empty list from a search that stopped early means nobody knows; from one that finished, it means none.",
    fields: [
      { kind: "timeout", label: "When the worker's log says: stopped at its time limit", short: "Timed out", options: workerOptions },
      { kind: "found-none", label: "When the worker's log says: search finished, no results", short: "Finished, none", options: workerOptions },
    ] },
  { id: "restart", name: "After a restart", term: "Session persistence, checkpoints, idempotency keys", part: "journal", room: "the payment journal",
    line: "Deploys restart the agent a few times a day. Some sessions are mid-payment: refunds go through a system that checks keys, gift-card top-ups through one that can't.",
    question: "How should a session pick up after a restart?", kinds: ["restart"],
    hint: "Who knows for certain whether a payment went through: Claude reading the conversation, or the system that took the money? And can that system spot a repeat?",
    rule: "Only the system that took the money knows if it paid: a key lets it ignore a repeat, and where it can't check keys, its log is checked first.",
    options: one("restart", [
      ["agent", "From its first message, with the whole chat sent again so nothing is lost", "From the first message"],
      ["rollout", "From its saved steps, after asking Claude which payments already went through", "Saved steps, asking Claude"],
      ["journal", "From its saved steps: a payment re-sent with its key, or checked in its log if keys aren't", "Saved steps; keyed, or log checked"]]) },
  { id: "willcall", name: "Will-call pickups", term: "Workflow or agent, chosen from production traces", part: "diverter", room: "the pickups diverter",
    line: "Five hundred ticket pickups today. The traces split them: 92% take the same four steps, 8% don't.",
    question: "How should will-call pickups run?", kinds: ["fixed-willcall", "varied-willcall"],
    hint: "Which pickups did a fixed script handle without stopping, and which needed the agent to look around? Do you know which is which before a guest arrives?",
    rule: "Steps that never change belong in code; the agent earns its cost where the next step depends on what it finds.",
    options: [
      { id: "agent", label: "The agent for every pickup, choosing each step as it goes", short: "The agent for all", set: { "fixed-willcall": "agent", "varied-willcall": "agent" } },
      { id: "workflow", label: "The four-step script for every pickup, with no agent behind it", short: "The script for all", set: { "fixed-willcall": "workflow", "varied-willcall": "workflow" } },
      { id: "prompt", label: "The agent for every pickup, the four steps written into its instructions", short: "The agent, told the four steps", set: { "fixed-willcall": "rollout", "varied-willcall": "rollout" } },
      { id: "handoff", label: "The script for pickups on the four steps; any that leave them, the agent", short: "The script, the agent for the rest", set: { "fixed-willcall": "workflow", "varied-willcall": "agent" } },
    ] },
  { id: "conversation", name: "Long chats", term: "Context policy: context editing and the memory tool", part: "context", room: "the conversation tank and memory flask",
    line: "Season-ticket holders talk to the agent all afternoon and come back next game. By hour three, most of what it carries is old seat maps.",
    question: "What should happen when a conversation nears the limit?", kinds: ["long-session"],
    hint: "What is filling the conversation, and what has to last until the holder's next game?",
    rule: "Old tool results can be cleared; what must outlast the conversation needs a place outside it.",
    options: one("long-session", [["agent", "Trim the oldest turns when it fills", "Trim the oldest turns"], ["drain", "Clear old lookups; save what must last to memory", "Clear lookups, save to memory"], ["status", "Clear old lookups; keep the rest in the chat", "Clear lookups only"]]) },
  { id: "release", name: "New instructions", term: "Prompt versioning, progressive rollout, rollback by flag", part: "rollout", room: "the rollout valve",
    line: "New instructions ship on event days, v13 today. v12 passed the same tests, then doubled the transfers to Morgan's desk.",
    question: "How should new instructions go live, and come back?", kinds: ["release"],
    hint: "The tests passed v12. What could only live traffic have shown, and how fast could you undo it once everyone had it?",
    rule: "A small share first, a number that stops it, and a switch back that needs no redeploy; once a version hurts everyone, everyone goes back at once.",
    options: one("release", [
      ["agent", "Into the live prompt for every guest at once, as releases go now", "Live for everyone"],
      ["status", "To everyone at once, watched, and rolled back by redeploy if transfers rise", "Everyone, watched"],
      ["rollout", "By flag: 5% first, and everyone back at once if transfers rise", "By flag: 5% first"]]) },
  { id: "policies", name: "Policy answers", term: "Diagnosing retrieval by stage: indexing and ranking", part: "feed", room: "the document search",
    line: "Policies change on event days. The index runs at 02:00 and 08:00, and the agent reads only the top 5 of 20 search results.",
    question: "What should happen when a policy changes?", kinds: ["policy-change", "policy-unindexed"],
    hint: "Was today's version saved before or after the index ran? Saved before but out of the top 5 is one problem; saved after is another.",
    rule: "Search can't return what isn't indexed, and the agent reads only the top 5: fix the stage where it's lost.",
    fields: [
      { kind: "policy-change", label: "Saved before the index ran, ranked below the top 5", short: "Saved before, ranked low", options: policyOptions },
      { kind: "policy-unindexed", label: "Saved after the last index run, not in the results", short: "Saved after the run", options: policyOptions },
    ] },
];
export const pageIds = settingPages.map(({ id }) => id);
export const pageOf = (kind: Concept) => settingPages.find((page) => page.kinds.includes(kind))!;

/** The option a one-choice page has picked on these settings ("" when they match none of its options). */
export const optionOf = (page: SettingPage, settings: Settings) =>
  page.options?.find(({ set }) => Object.entries(set).every(([kind, route]) => settings[kind as Concept] === route)) ?? null;
/** A page's setting as one word, so the page list can tell it from the old runtime's. */
export const pickedOf = (page: SettingPage, settings: Settings) =>
  page.fields ? page.fields.map(({ kind }) => settings[kind]).join("/") : optionOf(page, settings)?.id ?? "";
/** The old runtime's setting on a page, in the same words. */
export const todayOf = (page: SettingPage) => pickedOf(page, oldSettings);
/** A kind's setting in the page's own words. */
export function settingLabel(kind: Concept, settings: Settings): string {
  const page = pageOf(kind);
  const field = page.fields?.find((row) => row.kind === kind);
  if (field) return field.options.find(({ route }) => route === settings[kind])?.label ?? valveFor(settings[kind]).label;
  return optionOf(page, settings)?.label ?? `${valveFor(settings[kind]).label} (an earlier setting)`;
}
/** A page's setting in a line, for the event day's summary. */
export function pageValue(page: SettingPage, settings: Settings): string {
  if (page.fields) return page.fields.map(({ kind }) => settingLabel(kind, settings)).join(" · ");
  return optionOf(page, settings)?.label ?? "An earlier mix that matches none of these";
}
/** A page's setting in a few words, for event day's list (fits one line beside the page's name). */
export function pageShort(page: SettingPage, settings: Settings): string {
  if (page.fields) return page.fields.map(({ kind, short, options }) => `${short}: ${options.find(({ route }) => route === settings[kind])?.short ?? valveFor(settings[kind]).label.toLowerCase()}`).join(" · ");
  return optionOf(page, settings)?.short ?? "An earlier mix";
}
/** The setting that sent a step the wrong way, said in the learner's words. */
export function blameOf(step: DayStep<EngineItem>, settings: Settings): { setting: string; because: string } {
  const kind = (step.actions.at(-1)!.item as EngineItem).kind;
  const page = pageOf(kind);
  const field = page.fields?.find((row) => row.kind === kind);
  return { setting: page.id, because: field ? `Your setting for “${field.label}”: “${settingLabel(kind, settings)}”.` : `Your setting: “${settingLabel(kind, settings)}”.` };
}

// ---- The gauges ------------------------------------------------------------------------------------------------------

export type Handled = { item: EngineItem; route: Route; correct: boolean };
export const handledOf = (steps: readonly DayStep<EngineItem>[]): Handled[] =>
  steps.map(({ actions }) => ({ item: actions[0].item as EngineItem, route: actions[0].route as Route, correct: actions[0].correct }));

/** What one worker's gauge reads: open, an honest "full", an honest "failed", or a harmful reading. */
export type Reading = { text: "OPEN" | "FULL" | "FAILED" | "NONE" | "WAIT"; harm: boolean };

export type Gauges = {
  clock: string;
  hour: number;
  workers: Record<Worker, Reading>;
  /** Payments picked up once (keyed or checked), and payments made twice. */
  journal: { keyed: number; doubled: number };
  /** Will-call pickups down each pipe, pickups stuck at the pipe's end, the will-call bill against a sound engine, and
   *  the latest batch: its size, the pipe it took, whether it stuck, and what it cost (cents; the script's cost beside it). */
  diverter: { workflow: number; agent: number; stuck: number; bill: number;
    last: { requests: number; pipe: "script" | "agent" | "agent, told the steps"; stuck: boolean; cents: number; scriptCents: number } | null };
  /** The conversation tank: how full (0–1), whether it overflowed, the memory flask, and its SATURDAY tag (the wishes
   *  kept for the next game, or lost). */
  context: { level: number; overflow: boolean; flask: "empty" | "held" | "lost"; saturday: "kept" | "lost" | null };
  /** The rollout valve: the share of guests on the newest version, transfers against normal (now and the day's peak),
   *  the flag lever, and whether going back needs the 40-minute redeploy. */
  rollout: { version: string | null; percent: number; transfers: number; peak: number; flag: "live" | "back"; redeploy: boolean };
  /** The document search: the latest changed policy, where it ranks (null: not in the results), which version answered,
   *  and whether it is in the index (null until a policy has changed). */
  feed: { doc: string | null; rank: number | null; answer: "current" | "old" | "none" | null; indexed: boolean | null };
  /** Guests at Morgan's desk because something went wrong. */
  queue: number;
  harm: number;
  /** Guests told there was nothing when there was, over the day. */
  misled: number;
};

const hourLevels = [.18, .38, .7, .9];

export function gaugesOf(handled: readonly Handled[], clock = "12:00"): Gauges {
  const last = handled.at(-1)?.item;
  const now = last?.clock ?? clock;
  const hour = last?.hour ?? 1;
  const workers: Record<Worker, Reading> = { seat: { text: "OPEN", harm: false }, parking: { text: "OPEN", harm: false }, accessibility: { text: "OPEN", harm: false } };
  const gauges: Gauges = {
    clock: now, hour, workers,
    journal: { keyed: 0, doubled: 0 },
    diverter: { workflow: 0, agent: 0, stuck: 0, bill: 1, last: null },
    context: { level: hourLevels[hour - 1], overflow: false, flask: "empty", saturday: null },
    rollout: { version: null, percent: 0, transfers: 1, peak: 1, flag: "live", redeploy: false },
    feed: { doc: null, rank: null, answer: null, indexed: null },
    queue: 0, harm: 0, misled: 0,
  };
  let cost = 0, soundCost = 0, drainedAt = 0;
  for (const { item, route, correct } of handled) {
    const outcome = arenaEngine.consequence(item, route);
    if (outcome.stake) gauges.harm += 1;
    if (!correct) gauges.queue += 1;
    switch (item.kind) {
      case "timeout":
        workers[item.worker!] = correct ? { text: "FAILED", harm: false } : route === "again" ? { text: "WAIT", harm: true } : { text: "NONE", harm: true };
        if (outcome.stake) gauges.misled += item.guests ?? 0;
        break;
      case "found-none": workers[item.worker!] = correct ? { text: "FULL", harm: false } : route === "status" ? { text: "FAILED", harm: true } : { text: "WAIT", harm: true }; break;
      case "restart": if (correct) gauges.journal.keyed += 1; else if (outcome.stake) gauges.journal.doubled += 1; break;
      case "fixed-willcall": case "varied-willcall": {
        const requests = item.requests ?? 0;
        const stuck = item.kind === "varied-willcall" && (route === "workflow" || route === "rollout");
        if (stuck) gauges.diverter.stuck += requests;
        else gauges.diverter[route === "workflow" ? "workflow" : "agent"] += requests;
        // Pickups stuck at the pipe's end never finished: they count at Morgan's desk, not as a cheaper bill.
        if (!stuck || route !== "workflow") {
          cost += requests * (route === "workflow" ? 1 : 6);
          soundCost += requests * (item.kind === "fixed-willcall" ? 1 : 6);
        }
        // What this batch cost in the pipe, per pickup as the box prices it (script 4¢, agent 24¢; the steps told to the
        // agent still run the agent), so the tag's multiple matches the box's sixfold.
        const per = (target: Route) => (arenaEngine.day.routeCents[target] ?? 0) + (target === "rollout" ? arenaEngine.consequence(item, target).cents ?? 0 : 0);
        gauges.diverter.last = { requests, pipe: route === "workflow" ? "script" : route === "rollout" ? "agent, told the steps" : "agent", stuck,
          cents: requests * per(route === "workflow" || route === "rollout" ? route : "agent"), scriptCents: requests * per("workflow") };
        break;
      }
      case "long-session": {
        const cleared = route === "drain" || route === "status";
        if (cleared) {
          drainedAt = item.hour;
          gauges.context.overflow = false;
          gauges.context.flask = route === "drain" ? "held" : "empty";
          gauges.context.saturday = item.twist === "once" ? null : route === "drain" ? "kept" : "lost";
        } else { gauges.context.flask = "lost"; gauges.context.overflow = true; gauges.context.saturday = item.twist === "once" ? null : "lost"; }
        break;
      }
      case "release": {
        const r = gauges.rollout;
        r.version = item.version!;
        if (item.twist === "switchback") {
          r.peak = Math.max(r.peak, 2);
          if (correct) { r.percent = 0; r.flag = "back"; r.transfers = 1; r.redeploy = false; }
          else if (route === "again") { r.percent = 95; r.flag = "live"; r.transfers = 2; }
          else { r.percent = 100; r.flag = "live"; r.transfers = 2; r.redeploy = true; }
        } else if (correct) { r.percent = item.good ? 100 : 0; r.flag = item.good ? "live" : "back"; r.transfers = item.good ? 1 : 1.1; r.redeploy = false; }
        else { r.percent = 100; r.flag = "live"; r.transfers = item.good ? 1 : 2; r.redeploy = route === "status" && !item.good; }
        r.peak = Math.max(r.peak, r.transfers);
        if (!correct && !item.good) gauges.queue += 3;
        break;
      }
      case "policy-change":
        gauges.feed = { doc: item.doc!, indexed: true,
          rank: correct ? 1 : route === "drain" ? item.rank! - 1 : item.rank!,
          answer: correct ? "current" : route === "drain" ? "none" : "old" };
        break;
      case "policy-unindexed":
        gauges.feed = { doc: item.doc!, indexed: correct, rank: correct ? 2 : null, answer: correct ? "current" : route === "drain" ? "none" : "old" };
        break;
    }
  }
  gauges.diverter.bill = soundCost ? Math.round(cost / soundCost * 10) / 10 : 1;
  if (gauges.context.overflow) gauges.context.level = 1;
  else if (drainedAt) gauges.context.level = Math.min(.6, .3 + (hour - drainedAt) * .12);
  gauges.queue = Math.min(9, gauges.queue);
  return gauges;
}

/** What the gauge at a part reads after a move, said as the room's own plate says it (held over the part while the
 *  result is read). */
export function readingOf(gauges: Gauges, item: EngineItem): string {
  switch (partOf(item.kind)) {
    case "splitter": { const reading = gauges.workers[item.worker!]; return `${item.worker === "accessibility" ? "ACCESS" : item.worker!.toUpperCase()} · ${reading.text}`; }
    case "journal": return gauges.journal.doubled ? `PAID TWICE · ${gauges.journal.doubled}` : `PAID ONCE · ${gauges.journal.keyed}`;
    case "diverter": {
      const last = gauges.diverter.last;
      if (!last) return `WILL-CALL BILL ×${gauges.diverter.bill.toFixed(1)}`;
      if (last.stuck) return `${last.requests} PICKUPS STUCK · ${last.pipe.toUpperCase()}`;
      const times = Math.round(last.cents / last.scriptCents * 10) / 10;
      return `${last.requests} PICKUPS · ${last.pipe.toUpperCase()} · $${(last.cents / 100).toFixed(2)}${times > 1 ? ` (${times}× THE SCRIPT)` : ""}`;
    }
    case "context": return gauges.context.overflow ? "OVERFLOW · WISHES LOST" : gauges.context.saturday === "lost" ? "SATURDAY · WISHES LOST" : gauges.context.saturday === "kept" ? "SATURDAY · WISHES KEPT" : `CONTEXT ${Math.round(gauges.context.level * 100)}%`;
    case "rollout": {
      const r = gauges.rollout;
      return r.flag === "back" ? `${r.version} · SWITCHED BACK` : `${r.version} · ${r.percent}% · TRANSFERS ×${r.transfers.toFixed(1)}${r.redeploy ? " · REDEPLOY 40 MIN" : ""}`;
    }
    case "feed": return gauges.feed.answer === "current" ? "QUOTED: TODAY'S POLICY" : gauges.feed.answer === "none" ? "NO POLICY FOUND" : `QUOTED: LAST SEASON'S${gauges.feed.indexed === false ? " · NOT INDEXED" : ""}`;
  }
}

/** The words on the first work screen by hand: the speaker's line, the box, the question and the answers with their
 *  place names (for the checks: at most about 110). */
export function firstScreenWords(item: EngineItem): number {
  // A trace's arrows are not words.
  const words = (text: string) => text.split(/\s+/).filter((word) => word && word !== "→").length;
  const evidence = evidenceOf(item);
  return words(sayOf(item)) + words(evidence.kind) + words(evidence.headline) + evidence.facts.reduce((sum, [field, value]) => sum + words(field) + words(value), 0)
    + words(questionOf(item)) + answersOf(item).reduce((sum, { label, place }) => sum + words(label) + (place ? words(place.name) : 0), 0);
}

export type { Concept, EngineItem, Route, Worker };
