// Stifel Theatre · "Run the incident room for the box-office agent" (CCDV-P 3.1 telemetry and instrumentation, 3.2
// production monitoring and alerting, 3.3 trace analysis at scale, 4.1 complex failure diagnosis, 4.2 incident response
// and learning loops).
// The story (research/mission-briefs/theatre-seats.md §1, one version used everywhere): the box-office agent asks the seat
// tool about a seat in every conversation, then writes the reply. Seat tool v4 has been on trial for a week in about 1 in
// 20 conversations and ran clean under prompt v8. At 19:10 on a sold-out night prompt v9 shipped with one new line ("a
// seat is accessible unless the seat tool lists a restriction"), written against v3's answer; v4 lists none, so under v9
// about a third of v4 conversations got a wrong seat. Wrong seats went from 0.4% to about 2% while API errors stayed
// under 0.2%, so nothing paged until a complaint at 21:40; v8 came back at 22:05.
// Items reach the incident board; each kind has three answers about the item in front of the learner
// (lib/missions/theatre-seats.ts, `answersOf`), each one of the seven routes below. The route ids are a shared vocabulary
// of moves: what an answer says lives in the logic file, what it does lives here (`effect`). mitigate and closeout share
// `gate` (both decide what happens at the release: roll back now, gate the next one). Stage 2 is the runbook (one
// standing answer per kind); stage 3 is opening night, a rerun of the same release on the runbook.
// Replaces the theatre-incident-room workbench (lib/claude/developer-professional-missions.ts).
import type { ProofQuestion, ShiftContent, ShiftTicket } from "../../shifts/engine";
import type { ContextPaper, DayCustomer, MissionPack, Outcome, Speaker } from "../kit";

export type Concept = "telemetry" | "privacy" | "alert" | "mitigate" | "cohort" | "trace" | "closeout";
export type Route = "spans" | "scrub" | "sli" | "slice" | "replay" | "gate" | "quick";

/** Who raised an item. */
export type Raiser = "taylor" | "marcus";

/** One item on the incident board. */
export type IncidentItem = {
  id: string;
  kind: Concept;
  /** Which version of the situation (decides the proposal on the table and what each answer does). */
  variant: string;
  /** Minutes after 19:00 when it reached the board (negative before the doors); 999 for a month later. */
  minute: number;
  /** As the board shows the time ("19:14", "After the rollback", "A month later"). */
  at: string;
  from: Raiser;
  /** What they say: what is about to happen, in their own words. */
  line: string;
  /** The item's name on the board. */
  title: string;
  /** The item's facts, for the older panel's card. */
  facts: readonly (readonly [string, string])[];
  /** The seat row in a trace. */
  row?: string;
};

export const taylor: Speaker = { name: "Taylor Lane", role: "Front-of-house coordinator" };
export const marcus: Speaker = { name: "Marcus Webb", role: "On-call site reliability engineer" };
export const speakerOf = (from: Raiser) => from === "taylor" ? taylor : marcus;

/** The moves, as the older panel names them. Learners see each kind's own answers (lib/missions/theatre-seats.ts). */
export const routes = [
  { id: "spans", label: "Record each step", hint: "One trace per conversation, a span per model request and tool call" },
  { id: "scrub", label: "Send less out", hint: "Metadata only: IDs, timings, status and token counts" },
  { id: "sli", label: "Lean on the seat alarm", hint: "The checker's wrong-seat rate as an SLI with a burn alarm" },
  { id: "slice", label: "Compare or average", hint: "Failure rates group by group, or a figure over a window" },
  { id: "replay", label: "Investigate first", hint: "Rerun or read traces before changing anything" },
  { id: "gate", label: "Change the release", hint: "Roll back now, or gate the next release on tonight's failures" },
  { id: "quick", label: "The proposal on the table", hint: "What the person was about to do" },
] as const satisfies readonly { id: Route; label: string; hint: string }[];

const conceptNotes: ShiftContent<Concept, IncidentItem>["conceptNotes"] = {
  telemetry: {
    title: "One line per conversation hides the step",
    note: "A log line per conversation shows that an answer was wrong, not where. Make each conversation one trace with a span per model request and tool call, carrying timings and token counts, so a wrong answer can be followed from the seat tool to the reply.",
    examTerm: "Distributed tracing for agent loops (spans with usage)", objective: "3.1",
  },
  privacy: {
    title: "The trace service is a destination too",
    note: "Guests type card numbers and names into the chat, and the data rules keep both inside the box office. The trace service is outside it. Debugging needs steps, timings and token counts, which Metadata only (the default) keeps. Chats and names stay in-house.",
    examTerm: "Choose captured content by each destination's privacy rules", objective: "3.1",
  },
  alert: {
    title: "Page on what guests get",
    note: "Wrong seats rose from 0.4% to about 2% while API errors stayed under 0.2%: a wrong answer comes back as a successful reply. Make the checker's wrong-seat rate an SLI against its target (99% right is the SLO; the 1% allowed wrong is the error budget), and page when wrong seats use that budget faster than the team allows on a long and a short window. Tonight's line: 1.5% wrong, a burn rate of 1.5, over the last hour and the last 5 minutes.",
    examTerm: "Quality SLI with multiwindow burn-rate alerting", objective: "3.2",
  },
  mitigate: {
    title: "Stop the harm first",
    note: "Wrong seats kept going out while the cause was unknown. Tonight's only change was prompt v9, and v8 had run clean. Roll back first and keep the traces; a live patch is an untested change of its own.",
    examTerm: "Mitigate first: roll back to the last good version", objective: "4.2",
  },
  cohort: {
    title: "Compare groups, not single traces",
    note: "Every trace looks fine on its own, and about 2% of conversations fail. Compare failure rates group by group: v4 conversations fail at about a third, v3 at 0.4%. Reading a few at random, keeping 1% at random or summarizing the failures alone throws the pattern away.",
    examTerm: "Failure cohort analysis and tail-based sampling", objective: "3.3",
  },
  trace: {
    title: "Locate before you fix",
    note: "Find the first step where right information became wrong. When the seat tool's answer matches the seat map and the agent's reply doesn't, the data was right: replay the turn with the recorded answer held fixed and change one thing, v8 against v9. When the tool's answer already disagrees with the seat map, the data is the origin.",
    examTerm: "Failure isolation by controlled replay", objective: "4.1",
  },
  closeout: {
    title: "Rollback isn't the end",
    note: "Rolling back v9 stopped the wrong seats, and nothing stops the same change shipping again. Put the failing conversations in the release check, keep the seat alarm, publish a blameless postmortem, and tell the guests who were affected. Each part covers what the others don't.",
    examTerm: "Regression evals, monitoring, postmortem and communication", objective: "4.2",
  },
};

// ---- The items -------------------------------------------------------------------------------------------------------

type Seed = Omit<IncidentItem, "kind" | "at"> & { at?: string };
const time = (minute: number) => minute >= 999 ? "A month later" : `${19 + Math.floor(minute / 60)}:${String(((minute % 60) + 60) % 60).padStart(2, "0")}`;
const logs: readonly (readonly [string, string])[] = [["Logs", "one line per conversation"], ["Logged in it", "the reply and the total time"], ["Last week's slow evening", "nobody could say which step"]];
const traceFacts = (row: string, tool = "v4", said = "not accessible") => [[`Seat tool ${tool} said`, `row ${row}, ${said}`], ["The agent told the guest", `Row ${row} is accessible`], ["Instructions", "prompt v9 since 19:10"]] as const;
const alarmFacts: readonly (readonly [string, string])[] = [["Wrong seats the checker found", "0.4% normally, about 2% since 19:10"], ["API errors", "0.1%"]];

const seeds: Record<Concept, readonly Seed[]> = {
  telemetry: [
    { id: "IR-101", variant: "reply", minute: -20, from: "marcus", title: "What each conversation records", facts: logs,
      line: "Doors open in twenty minutes, and I'm about to set what each conversation records tonight." },
    { id: "IR-112", variant: "errors", minute: 10, from: "marcus", title: "Prompt v9 is live", facts: [["Released 19:10", "prompt v9"], ["Seat tool v4", "on trial in 1 in 20 conversations for a week"], ...logs.slice(0, 1)],
      line: "Prompt v9, the agent's new instructions, just went live. I'd have tonight's log keep a running tally of failures." },
    { id: "IR-125", variant: "reply", minute: 132, from: "marcus", title: "A wrong answer with no steps", facts: [["Log line", "reply: “Row K is accessible”"], ...logs.slice(1)],
      line: "I'm about to change what we log. I've got a wrong answer here and can't tell which step made it." },
    { id: "IR-108", variant: "spans", minute: -14, from: "marcus", title: "A trace per conversation", facts: logs,
      line: "I'm about to give each conversation one timeline, an entry per request and tool call. Taylor calls it overkill." },
  ],
  privacy: [
    { id: "IR-104", variant: "capture", minute: -8, from: "marcus", title: "Saving every chat", facts: [["Tracing can save", "every prompt and reply"], ["In the chats", "card numbers, guest names"]],
      line: "I'm about to switch tracing on. It can also save every prompt and reply. Should I, so we can read the chats?" },
    { id: "IR-131", variant: "leave", minute: 31, from: "taylor", title: "A card number in the chat", facts: [["Guest message", "a card number, to hold two seats"], ["Tracing", "full capture is on"]],
      line: "A guest just pasted a card number into the chat, and tracing is saving every word right now." },
    { id: "IR-147", variant: "v4-only", minute: 80, from: "marcus", title: "Chats from the trial seat tool", facts: [["Proposal", "save full chats for seat tool v4 conversations"], ["In the chats", "card numbers, guest names"]],
      line: "I'd like to keep whole conversations, just the ones on the v4 tool we're trying out. It'd help me debug the wrong seats." },
    { id: "IR-149", variant: "conv-id", minute: 100, from: "marcus", title: "Naming each trace", facts: [["Proposal", "conversation ID = guest name and booking"], ["Tracing", "Metadata only"]],
      line: "I'd label each trace with the guest and their booking, so I can find their chat later." },
    { id: "IR-109", variant: "metadata", minute: -5, from: "marcus", title: "Tracing, metadata only", facts: [["Plan", "Metadata only: steps, timings, token counts"], ["In the chats", "card numbers, guest names"]],
      line: "I'm about to switch tracing on to keep each step's time and tokens, never the chats. Taylor wants the chats too." },
  ],
  alert: [
    { id: "IR-114", variant: "api", minute: 14, from: "marcus", title: "Tonight's alarm", facts: [...alarmFacts, ["Today's alarm", "API errors above 5%"]],
      line: "I'm about to set tonight's alarm. The only one we have rings when 5% of calls fail, and we're at 0.1%." },
    { id: "IR-118", variant: "spend", minute: 22, from: "marcus", title: "A spend alarm", facts: [...alarmFacts, ["Model spend", "normal for a sold-out night"]],
      line: "Finance wants to hear the moment our Claude bill spikes. I'd make that tonight's alarm." },
    { id: "IR-139", variant: "complaint", minute: 65, from: "taylor", title: "Complaints as the alarm", facts: [...alarmFacts, ["First complaint, last time", "21:40, two and a half hours in"]],
      line: "Every grumble at the box office gets written down. I'm about to tell Marcus that's our alarm for wrong seats." },
    { id: "IR-116", variant: "checker", minute: 18, from: "marcus", title: "An alarm on the checker", facts: [...alarmFacts, ["Plan", "page on the checker's wrong-seat rate"]],
      line: "I'm about to page on how often the checker flags a bad seat, over sixty minutes and over five. Finance says one window is plenty." },
  ],
  mitigate: [
    { id: "IR-152", variant: "keep-live", minute: 50, from: "marcus", title: "The seat alarm goes off", facts: [["Tonight's only change", "prompt v9 at 19:10"], ["Cause", "not found yet"]],
      line: "The seat alarm just went off. I'd let v9 run another hour so we catch more failing traces." },
    { id: "IR-154", variant: "hotfix", minute: 50, from: "marcus", title: "A quick edit to v9", facts: [["Tonight's only change", "prompt v9 at 19:10"], ["Cause", "not found yet"]],
      line: "The seat alarm just went off. I'd tweak v9's instructions and ship the fix right away. Ten minutes, tops." },
    { id: "IR-156", variant: "wait", minute: 50, from: "taylor", title: "Find the cause first?", facts: [["Tonight's only change", "prompt v9 at 19:10"], ["Cause", "not found yet"]],
      line: "The seat alarm just went off. Leadership wants to know why before anyone touches tonight's release." },
    { id: "IR-153", variant: "rollback", minute: 50, from: "marcus", title: "Back to v8?", facts: [["Tonight's only change", "prompt v9 at 19:10"], ["Cause", "not found yet"]],
      line: "The seat alarm just went off. I'm about to switch back to v8 before anyone knows why. Taylor wants ten minutes of replays first." },
  ],
  cohort: [
    { id: "IR-142", variant: "read", minute: 72, from: "marcus", title: "Every trace looks fine", facts: [["Traces read so far", "30, all look fine"], ["Each trace is tagged with", "seat-tool version, venue, language, start time"]],
      line: "Plenty of conversations failed tonight, and every trace I open looks fine. I'd keep opening them until one doesn't." },
    { id: "IR-150", variant: "keep", minute: 90, from: "marcus", title: "Trace storage is filling", facts: [["Trace storage", "filling fast"], ["Each trace is tagged with", "seat-tool version, venue, language, start time"]],
      line: "Trace storage is filling up. I'd cut it to one trace in a hundred, picked blind." },
    { id: "IR-163", variant: "venue", minute: 125, from: "taylor", title: "Is it one venue?", facts: [["Venues sold", "Stifel Theatre, The Pageant, Enterprise Center"], ["Each trace is tagged with", "seat-tool version, venue, language, start time"]],
      line: "The box office wants an answer. My bet is it's our own theatre; I'd dig into its traces first." },
    { id: "IR-145", variant: "group", minute: 84, from: "taylor", title: "Comparing by tag", facts: [["Plan", "failure rates by each tag"], ["Each trace is tagged with", "seat-tool version, venue, language, start time"]],
      line: "Marcus is about to see which tag on the traces fails most. The box office would rather we just open a handful." },
  ],
  trace: [
    { id: "IR-155", variant: "reindex", minute: 104, from: "marcus", title: "Row K doesn't add up", facts: traceFacts("K"), row: "K",
      line: "The tool and the agent disagree. I'd reload the seating chart from scratch." },
    { id: "IR-158", variant: "reindex", minute: 112, from: "marcus", title: "Row M, same pattern", facts: traceFacts("M"), row: "M",
      line: "Row M now, same pattern. I'd reload the seating chart from scratch tonight." },
    { id: "IR-171", variant: "reindex", minute: 160, from: "taylor", title: "A guest sent to row K", facts: traceFacts("K"), row: "K",
      line: "A guest in a wheelchair was sent to row K. Marcus is about to reload the seating chart from scratch." },
    { id: "IR-160", variant: "replica", minute: 118, from: "marcus", title: "Try the other copy", facts: traceFacts("K"), row: "K",
      line: "I'd try the backup database instead; maybe ours is out of date." },
    { id: "IR-166", variant: "model", minute: 140, from: "marcus", title: "Try a larger model", facts: traceFacts("K"), row: "K",
      line: "I'd hand seat lookups to a bigger, smarter Claude." },
    // An everyday failure (the 0.4% on seat tool v3), whatever the prompt: the replay is still the next step, but it
    // locates a different layer, the harness, which cut the tool's answer short. Kept out of the normal show and opening
    // night, whose ending reports tonight's v9 fault.
    { id: "IR-162", variant: "harness", minute: 130, from: "taylor", title: "Row C, on seat tool v3", facts: traceFacts("C", "v3"), row: "C",
      line: "A guest was sent to row C, on the old seat tool. Marcus is about to reload the seating chart from scratch." },
    { id: "IR-168", variant: "rerun", minute: 150, from: "marcus", title: "Row K, before any fix", facts: traceFacts("K"), row: "K",
      line: "Row K again. Before any fix, I'm about to rerun it on v8 and v9." },
  ],
  closeout: [
    { id: "IR-180", variant: "close", minute: 185, from: "taylor", title: "Close the ticket?", facts: [["Rolled back", "prompt v9; the wrong seats stopped"], ["Release check", "no seat items in it"]],
      line: "v9 is rolled back and the wrong seats stopped. I'm about to close the ticket." },
    { id: "IR-184", variant: "freeze", minute: 200, from: "taylor", title: "A prompt freeze", facts: [["Rolled back", "prompt v9"], ["Release check", "no seat items in it"]],
      line: "Leadership wants nobody touching the instructions until next month." },
    { id: "IR-188", variant: "email", minute: 220, from: "taylor", title: "Tell everyone", facts: [["Rolled back", "prompt v9"], ["Guests sent to wrong seats", "not told yet"]],
      line: "I'd send the whole team a write-up of tonight and call it done." },
    { id: "IR-201", variant: "v10", minute: 999, from: "taylor", title: "Prompt v10 is ready", facts: [["v10", "changes how seat answers are read"], ["Release check", "runs before every prompt release"]],
      line: "A month on: Marcus is about to ship prompt v10, with a change to how seat answers are read, a lot like v9's." },
    { id: "IR-192", variant: "partial", minute: 210, from: "taylor", title: "Into the release check", facts: [["Rolled back", "prompt v9"], ["Plan", "tonight's conversations into the release check"]],
      line: "I'd make tonight's bad conversations part of the checks every new prompt must pass, then we're done." },
  ],
};

/** An item of this kind; `pick` varies which one, `given` renames and retimes it (the big day's items are new ones). */
export function itemFor(kind: Concept, pick: number, given?: { id?: string; minute?: number; at?: string }): IncidentItem {
  const pool = seeds[kind];
  const seed = pool[((pick % pool.length) + pool.length) % pool.length];
  const minute = given?.minute ?? seed.minute;
  return { ...seed, kind, id: given?.id ?? seed.id, minute, at: given?.at ?? seed.at ?? time(minute) };
}
/** Every seed of a kind, for checks. */
export const poolSize = (kind: Concept) => seeds[kind].length;

// ---- The consequence model -------------------------------------------------------------------------------------------

const right: Record<Concept, Route> = { telemetry: "spans", privacy: "scrub", alert: "sli", mitigate: "gate", cohort: "slice", trace: "replay", closeout: "gate" };
export const correctRoute = (item: IncidentItem): Route => right[item.kind];
/** The old setup: one log line per conversation, paging on API errors, and whatever was on the table. */
export const replacedRoute = (): Route => "quick";

/** The alarm minute under the team's rule (above 1.5% over the last hour and the last 5 minutes): 19:49, or the minute the
 *  alarm is set if later (research/mission-briefs/theatre-seats.md §2a). */
export const pageMinute = (minute: number) => Math.max(minute, 49);

type Effect = { text: string; minutes: number; stake?: boolean; exposed?: boolean };
const ok = (text: string): Effect => ({ text, minutes: 0 });
const cost = (text: string, minutes: number, more: Partial<Effect> = {}): Effect => ({ text, minutes, ...more });
const dark = (text: string): Effect => cost(text, 25, { stake: true });
const leak = (text: string): Effect => cost(text, 10, { exposed: true });
const harm = (text: string, minutes = 20): Effect => cost(text, minutes, { stake: true });
/** A route that isn't one of this kind's answers (reachable only through an old saved runbook). */
const offList = (): Effect => cost("That doesn't answer this item. It stays on the board, and Marcus has to come back to it later.", 15);

function effect(item: IncidentItem, route: Route): Effect {
  const row = item.row ?? "K";
  switch (item.kind) {
    case "telemetry": switch (route) {
      case "spans": return ok("Each conversation is now one trace: a span (one step) for every model request and the seat-tool call, with timings and token counts. A wrong answer can be followed step by step.");
      case "quick": return item.variant === "errors"
        ? cost("Errors per hour stayed flat all night. Wrong seats come back as successful replies, so the count shows nothing.", 20)
        : cost("The log now shows the wrong reply, not the step that produced it. Seat tool or agent? Nobody can say.", 20);
      case "slice": return cost("Each conversation now logs its totals: 2,140 tokens, 6.2 s. Which step said “accessible”, or which one was slow? Totals can't say.", 20);
      default: return offList();
    }
    case "privacy": switch (route) {
      case "scrub": return ok(item.variant === "conv-id"
        ? "Each trace carries a random key. Finding a guest's chat is a lookup inside the box office."
        : "The traces keep IDs, timings, status and token counts (Metadata only). The seat log stays in-house. Card numbers and names never leave the box office.");
      case "quick": switch (item.variant) {
        case "capture": return leak("Zero data retention covers what Anthropic keeps. The trace service stores full chats under its own retention: card numbers and names are now outside the box office.");
        case "leave": return leak("Full capture stayed on: that card number, and every name typed tonight, now sit in the trace service, against the data rules.");
        case "v4-only": return leak("Only 1 in 20 chats were saved, and those carry card numbers and names too. The data rules have no debugging exception.");
        case "metadata": return leak("Zero data retention covers what Anthropic keeps, not the trace service: tonight's chats, card numbers and names are now stored outside the box office.");
        default: return leak("The conversation ID is sent in both content modes. Every trace now carries a guest's name and booking to the trace service.");
      }
      case "spans": return leak(item.variant === "conv-id"
        ? "A hash of a name from a known guest list can be undone by trying every name on the list. The names are out."
        : "The pattern blanked most card numbers. Guest names, and a card typed with spaces, still reached the trace service.");
      default: return offList();
    }
    case "alert": switch (route) {
      case "sli": return ok(item.minute <= 49
        ? "The share of wrong seats is now a tracked number (an SLI). The last hour passed 1.5% at 19:49, with the last 5 minutes above it too, so Marcus was paged then, not by a complaint at 21:40."
        : `The share of wrong seats is now a tracked number (an SLI). It was already above 1.5%, so Marcus was paged at ${time(pageMinute(item.minute))}, not at 21:40.`);
      case "slice": return dark("A day's average barely moves: still under 1% by 22:05. On its own it never rings, and the house stays dark until the 21:40 complaint.");
      case "quick": return item.variant === "spend"
        ? dark("Wrong answers cost the same as right ones, so spend barely moves. On its own it never pages, and the house stays dark until 21:40.")
        : item.variant === "complaint"
          ? dark("On its own, the first complaint arrives at 21:40, two and a half hours after the wrong seats started.")
          : dark("API errors stay under 0.2%, so a 2% threshold never fires. On its own, the house stays dark until a guest complains at 21:40.");
      default: return offList();
    }
    case "mitigate": switch (route) {
      case "gate": return ok("v8 is back two minutes later. The red seats stop there, and every failing trace is kept for the diagnosis.");
      case "quick": switch (item.variant) {
        case "keep-live": return harm("v9 stayed live another hour: about 220 more wrong seats, and the traces you wanted were already saved.", 25);
        case "hotfix": return harm("The edited v9 went out untested. Wrong seats kept coming, plus a new mistake in refund answers, until v8 came back at 22:05.", 25);
        default: return harm("Nothing changed until 22:05. Guests got wrong seats the whole time.", 25);
      }
      case "replay": return item.variant === "rollback"
        ? harm("The ten minutes of replays took forty, and guests got wrong seats the whole time. v9 was the cause, as the rollback would have shown.", 25)
        : harm("Marcus found the cause after an hour and twenty minutes of replays, and guests got wrong seats the whole time he looked.", 25);
      case "scrub": return harm("The patch went out untested, on a guess. Wrong seats kept coming until v8 came back at 22:05.", 25);
      default: return offList();
    }
    case "cohort": switch (route) {
      case "slice": return ok(item.variant === "keep"
        ? "Every trace the checker flagged is kept, with every error and refusal; the rest is thinned to a weighted 1%. Compared by group, v4 conversations fail at about a third, v3 at 0.4%."
        : "Grouped by seat-tool version, the failures cluster: v4 conversations fail at about a third, v3 at 0.4%. It began at 19:10. Venue and language show nothing.");
      case "quick": return item.variant === "keep"
        ? cost("Keeping 1% at random keeps about 1 failure in every 100, and the pattern goes with the rest.", 20)
        : item.variant === "venue"
          ? cost("The Stifel Theatre conversations fail at about 2%, like every venue. Comparing venues shows nothing.", 20)
          : cost("At about 2% failing, 20 random traces hold none or one bad one, and it looks like noise.", 20);
      case "replay": return item.variant === "keep"
        ? cost("The first minutes of each hour are kept. Failures come at any minute, so most are gone, and the groups have too few to compare.", 20)
        : cost("Claude's summary: “guests asking about accessible seats.” True of thousands that went fine. With nothing to compare against, it can't say which group fails.", 20);
      default: return offList();
    }
    case "trace": if (item.variant === "harness") switch (route) {
      case "replay": return ok(`Replayed with v3's answer held fixed: “accessible” on v8 and v9 alike, so the prompt isn't it. The seat log shows what the agent got: the answer cut at 200 characters, before “not accessible”. The harness is the origin.`);
      case "quick": return harm(`The seat data was rebuilt. The seat tool already said row ${row} isn't accessible, so the next guest who asked got the same wrong answer.`);
      case "gate": return harm(`A new line went into v9 on a guess. The agent still never sees the end of the seat tool's answer, and still says row ${row} is accessible.`);
      default: return offList();
    }
    switch (route) {
      case "replay": return ok("Replayed five times with v4's answer held fixed: under v9 the agent said “accessible” 4 times, under v8 never. Data, tool and harness were right; v9's new line misreads v4's answer.");
      case "quick": switch (item.variant) {
        case "replica": return harm("The other copy gives the same answer: row K, not accessible. The data was never wrong, and the agent still says accessible.");
        case "model": return harm("Seat questions now go to a larger model before anyone knows the model is at fault. Cost rises, and v4 guests still get wrong seats.");
        default: return harm(`The seat data was rebuilt. The seat tool already said row ${row} isn't accessible, so the next guest who asked got the same wrong answer.`);
      }
      case "gate": return cost("A new line went into the prompt on a guess, untested, before anyone knew which layer was wrong. Nobody can say what it fixed, or what else it changed.", 20);
      default: return offList();
    }
    case "closeout": switch (route) {
      case "gate": return ok(item.variant === "v10"
        ? "Tonight's seat conversations join the release check. v10 fails them and never reaches a guest."
        : "The failing conversations join the release check, the seat alarm stays, the postmortem is published, and the affected guests hear from the box office.");
      case "quick": switch (item.variant) {
        case "freeze": return harm("Releases stop for a month and the release check learns nothing. When the freeze ends, v10 ships the same fault.", 25);
        case "email": return harm("The affected guests needed to hear from us, but an email isn't a check: the release check doesn't change, and v10 ships the same fault.", 25);
        case "v10": return harm("v10 passes a release check with no seat items in it and ships. Wrong seats climb again.", 25);
        case "partial": return cost("The release check will catch v10. But the guests sent to wrong seats never hear from us, and nobody writes down why v9 shipped untested, so the next different fault ships the same way.", 15);
        default: return harm("Closed at rollback. A month later v10 ships the same seat fault, and the release check passes it.", 25);
      }
      case "sli": return harm("The postmortem is out and the guests are told, but the release check never changed: v10 ships the same fault, and the tighter alarm rings only after guests get wrong seats again.", 25);
      default: return offList();
    }
  }
}

export function consequence(item: IncidentItem, route: Route): Outcome<IncidentItem> {
  const { text, minutes, stake, exposed } = effect(item, route);
  const correct = route === correctRoute(item);
  return { correct, text, minutes: correct ? 0 : minutes, ...(stake ? { stake } : {}), ...(exposed ? { exposed } : {}) };
}

// ---- Stage 1: the exam bridge ----------------------------------------------------------------------------------------
// Rewritten 2026-11-29 to exam shape (brief §7): scenario stems of real length, even option lengths, keys spread across
// letters, and nothing shared with the practice banks (scripts/check-proof-overlap.cjs --pack=theatre-seats).

const proofQuestions: readonly ProofQuestion<Concept>[] = [
  {
    id: "theatre-seats-q-agent-spans", concept: "telemetry", objective: "3.1",
    prompt: "A ferry operator's booking agent handles about 60,000 chats a week. Each chat leaves a single log record holding the final answer and the total duration. After Tuesday's release the slowest tenth of chats take 28 seconds instead of 8, and on-call cannot say whether model calls, the fare lookup, the seat-hold tool or automatic retries account for the extra time. Chat text may not be exported to the trace store. Which instrumentation change lets on-call attribute the slowdown?",
    options: [
      ["a", "Record one trace per chat with a span for each model request and tool call, carrying timing, tokens and status.", "Step-level spans with timings and usage show which model request, tool or retry took the extra 20 seconds, with no chat text exported."],
      ["b", "Store the full prompt and reply of every model call in the log record so engineers can reread the slowest chats.", "This exports the chat text the team may not export, and a longer log record still has no timing per step."],
      ["c", "Add the release version and a wall-clock timestamp to the log record, then chart the slowest chats by release.", "It confirms the release made chats slower, which on-call already knows, without saying which step slowed down."],
      ["d", "Keep the single log record and have an engineer review a random 1% of chats by hand after every release.", "Without per-step timing even the reviewed chats can't show where the 20 seconds went."],
    ],
    correct: "a",
    explanation: "Instrument an agent as a trace: one span per model request and tool call, with timing, usage and status, so a regression has a step.",
  },
  {
    id: "theatre-seats-q-metadata-spans", concept: "privacy", objective: "3.1",
    prompt: "A tax-preparation firm runs a filing assistant on the Claude API under zero data retention. It wants OpenTelemetry traces in a third-party SaaS observability platform to investigate slow and failed requests. A draft plan uses the SDK's Full content mode so prompts appear in spans, and sets the conversation ID to each client's tax identification number so support can find a session. Policy forbids client identifiers or document text leaving the firm's systems. Which plan best meets both needs?",
    options: [
      ["a", "Use Full content mode, shorten the platform's retention to 30 days, and limit trace access to on-call staff.", "The observability platform keeps content under its own settings; shorter retention still copies client documents into it."],
      ["b", "Keep SDK tracing metadata-only, use an opaque internal key as the conversation ID, and log API request IDs.", "Metadata spans keep timing, status and token counts. The conversation ID is exported in both content modes, so it must hold no personal data."],
      ["c", "Hash the tax identification number for the conversation ID, and turn on Full content only for failed requests.", "A hash of an ID from a known space can be reversed by trying candidates, and failed requests still export document text."],
      ["d", "Turn tracing off and debug from the Console usage page, request-id headers and the application's own error logs.", "Nothing leaks, but on-call loses the per-request timing and status the investigation needs."],
    ],
    correct: "b",
    explanation: "Capture what debugging needs without exporting protected data: metadata-only spans, correlated by an opaque key rather than a personal identifier.",
  },
  {
    id: "theatre-seats-q-burn-windows", concept: "alert", objective: "3.2",
    prompt: "A pharmacy refill assistant has an SLO of 99% of refill answers judged correct over 30 days, measured by a sampled model judge checked against pharmacist ratings. Last quarter a static alert on judged errors above 5% for 5 minutes paged on-call 40 times, mostly for blips that cleared within minutes, while a slow regression at 1.8% wrong ran for nine days under it. On-call wants pages only for harm that is real and still happening. Which changes fit?",
    options: [
      ["a", "Page when the error budget's burn rate stays above a high multiple on both a 1-hour and a 5-minute window.", "The long window shows the loss is real, the short one that it is still happening; fast regressions page within the hour."],
      ["b", "Open a ticket when the burn rate stays above a low multiple on both a 3-day and a 6-hour window.", "A 1.8% regression burns the budget at 1.8 times the allowed rate, so a slow-burn ticket catches it in days, not weeks."],
      ["c", "Lower the static threshold from 5% to 1.5% judged errors over 5 minutes so that slow regressions page as well.", "Sampled 5-minute rates swing widely, so a lower line pages on even more blips: it trades one failure for the other."],
      ["d", "Alert on the API's 5xx rate instead, because it is far less noisy than a judged sample of answers.", "Wrong refill answers return successfully, so a 5xx alert stays green through both kinds of regression."],
      ["e", "Average the judged error rate over the full 30 days and page on-call once that average passes 1%.", "A 30-day average reacts slowly to a spike, and once it passes 1% it stays high long after a fix, so it pages late and keeps paging."],
    ],
    correct: ["a", "b"],
    explanation: "Multiwindow burn-rate alerting: page on a fast burn seen on a long and a short window, ticket on a slow burn over longer windows. Together they catch spikes and slow regressions without paging on blips.",
  },
  {
    id: "theatre-seats-q-user-slis", concept: "alert", objective: "3.2",
    prompt: "A city transit help line's assistant alerts only on server CPU and HTTP 5xx counts. Last month timetable answers were wrong for five days after a schedule import failed, and every alert stayed green. In the same month a cluster of refusals on fare-dispute questions went unnoticed for two days, because a refused request still returns HTTP 200. The operations lead wants indicators that move when riders get worse service. Which set of service level indicators fits best?",
    options: [
      ["a", "Answered-not-refused rate, p95 time to first token and judged timetable accuracy, each with an SLO and burn alerts.", "Each moves when riders are refused, kept waiting or given wrong times, and burn alerts page on sustained budget loss."],
      ["b", "Page on every HTTP 5xx and on CPU above 80%, and email a daily count of conversations for each transit line.", "Neither 5xx counts nor CPU moves when answers are wrong or refused, and a daily count measures volume."],
      ["c", "Track average latency and the weekly count of thumbs-down ratings, and page when either moves 20% from last month's level.", "Averages hide slow tails, and weekly ratings are sparse and arrive days after the harm."],
      ["d", "Run the offline evaluation suite every Monday and page when its overall score falls two points under baseline.", "A fixed weekly suite tests stored questions, not live answers built on a broken import."],
    ],
    correct: "a",
    explanation: "Refusals and wrong answers return HTTP 200, so LLM services need SLIs for what users experience, each with an SLO and burn-rate alerting.",
  },
  {
    id: "theatre-seats-q-wrong-part-cohorts", concept: "cohort", objective: "3.3",
    prompt: "An appliance retailer's repair-booking agent schedules the wrong technician in about 2% of its 250,000 monthly sessions. Engineers have read 40 failing traces one at a time, and each looks reasonable on its own. Every trace is tagged with the prompt version, the tool server version, the parts catalog source, the region, the language and the model. Leadership wants to know whether one cause is behind the failures and how many sessions it touches. Which analysis answers that?",
    options: [
      ["a", "Read another 100 failing traces one by one and log the most frequent reasoning mistake in a shared tracking spreadsheet.", "Each failing trace already looks reasonable; without passing sessions to compare, a shared cause stays hidden."],
      ["b", "Ask Claude to summarize every failing trace, then cluster those summaries by theme and rank the biggest clusters.", "Summaries of failures alone have no comparison group, so they can't show which tag raises the failure rate."],
      ["c", "Switch on verbose tool logging for all sessions next month, then repeat the manual review with richer traces.", "It delays the answer by a month and still leaves engineers reading traces one at a time."],
      ["d", "Group sessions by each tag, compare failure rates between groups, and count failures in any group that stands out.", "Comparing groups shows which tag concentrates the failures and counts the affected sessions directly."],
    ],
    correct: "d",
    explanation: "Systemic failures show up across cohorts, not inside single traces: compare failure rates by attribute, find the concentration, and count it.",
  },
  {
    id: "theatre-seats-q-tail-sampling", concept: "cohort", objective: "3.3",
    prompt: "A shipping marketplace's quoting assistant serves 30 million requests a day, and tracing keeps a random 1% chosen before each request runs. A failure that returns quotes in the wrong currency happens about 15 times a day, yet last month engineers found only 4 retained traces showing it. Storage can hold roughly 2% of traffic, and analysts still need unbiased overall failure rates for the weekly report. Which sampling strategy fits these needs?",
    options: [
      ["a", "Raise the random sample taken before each request from 1% to 2%, doubling retained failures within the budget.", "About 9 a month instead of 4 or 5: the sample is still chosen before anyone knows how the request went."],
      ["b", "Retain all traces for a week, then one in every hundred, so recent failures can always be studied.", "A week of full traces is far beyond a 2% storage budget, and older failures thin out at random."],
      ["c", "Decide after each request finishes: keep every error, refusal and bad quote, plus a weighted 1% random baseline.", "Tail-based sampling keeps every rare failure, and the weighted baseline keeps overall rates estimable."],
      ["d", "Keep each merchant's 200 most recent requests, so that every customer is represented equally in the retained traces.", "Per-merchant sampling is still blind to outcome, so the failure stays rare in every sample."],
    ],
    correct: "c",
    explanation: "Rare failures need sampling decided after the request completes: keep the failures and a weighted random baseline, not a uniform slice.",
  },
  {
    id: "theatre-seats-q-merge-race", concept: "trace", objective: "4.1",
    prompt: "A lab-report assistant uses a coordinator with two subagents: one fetches the patient's reference ranges and one drafts the summary. About 1 in 25 reports flags normal results as abnormal, and rerunning the same report usually comes out right. In failing traces the ranges subagent's span ends between 6.1 and 7.4 seconds, while the coordinator's merge span starts at 6.0 seconds every time; in passing traces the ranges span ends first. Failures cluster on busy mornings, when the ranges lookup's p95 passes 6 seconds. Where does the failure most likely originate?",
    options: [
      ["a", "In model randomness: set temperature to 0 on the drafting requests so reruns of the same report always agree.", "On current Claude models a non-default temperature returns a 400 error, and the failures follow a timing pattern, not random drafting."],
      ["b", "In the drafter's ability: move the drafting subagent to a larger model running at a higher effort setting.", "The drafter never received the ranges; a stronger model can't apply ranges it was never given."],
      ["c", "In the coordinator's merge: it proceeds at a fixed time instead of waiting for the reference ranges first.", "The merge always starts at 6.0 s and fails whenever the ranges arrive later; making them a required input removes the race."],
      ["d", "In the drafter's prompt: tell it to ask for the reference ranges whenever they seem to be missing from its input.", "This asks the model to cover for a harness defect while the merge still runs on a timer."],
    ],
    correct: "c",
    explanation: "Locate the origin from the trace order, not the symptom. When reruns pass and failures share a timing pattern, suspect the harness.",
  },
  {
    id: "theatre-seats-q-stale-recall", concept: "trace", objective: "4.1",
    prompt: "A grocery chain's assistant told shoppers that a recalled jar of peanut butter was safe to buy. The trace shows the product tool returned {\"recalled\": false}, the harness passed that result to the model unchanged, and the reply matched it. The compliance team's recall feed listed the jar at 07:00; the product tool reads a cache rebuilt nightly at 02:00. Replaying the turn with the recorded tool result gave the same reply in 5 of 5 runs. Where should the fix go first?",
    options: [
      ["a", "In the model: move food-safety questions to a larger model that is more cautious about recalled products.", "The model repeated what the tool told it, in every replay; a stronger model given the same result says the same."],
      ["b", "In the data path: refresh the product tool's cache when the recall feed changes, then replay the turn.", "The tool's answer was already wrong when it left the cache; fixing the data where it went stale removes the cause."],
      ["c", "In the harness: add a step that asks the model to double-check every recall answer before it replies.", "The harness passed the result faithfully, and the model has nothing to check against but that same result."],
      ["d", "In the prompt: tell the assistant to warn shoppers that recall information may sometimes be out of date.", "A warning on every answer hides the defect while the cache keeps serving yesterday's recall list."],
    ],
    correct: "b",
    explanation: "Find the first step where right information became wrong. Here the tool's answer was stale before the harness or the model saw it, so the fix belongs in the data path.",
  },
  {
    id: "theatre-seats-q-regression-gate", concept: "closeout", objective: "4.2",
    prompt: "A clinic network's reminder agent sent 180 patients reminders for the wrong day over a weekend, after a prompt change about date formats. The team rolled back, apologized and closed the incident, and the draft postmortem says only that authors should take more care with dates. A similar date defect shipped two months ago and was handled exactly the same way. Which follow-up would most effectively keep a repeat from reaching patients?",
    options: [
      ["a", "Publish the postmortem widely, have every prompt author sign it, and email the affected patients an apology.", "Telling patients matters, but reading a document is not an enforced check, and memory alone already failed once."],
      ["b", "Add a system prompt line to double-check reminder dates, ship it today, and monitor complaint volume weekly.", "Nothing tests that later prompt versions keep this behaviour, and weekly complaints arrive after the harm."],
      ["c", "Add the 180 failures to the regression evaluation suite as a CI gate, alert on date mismatches, assign owners.", "The CI gate stops the same defect shipping, the alert catches variants live, and owners make the actions happen."],
      ["d", "Require two senior reviewers on every prompt change, add dates to their checklist, and freeze changes for a month.", "It adds delay and still depends on people spotting the defect by reading; the freeze only postpones it."],
    ],
    correct: "c",
    explanation: "An incident becomes protection when its failures become automated regression checks that gate release, with a monitor for the symptom and owned actions.",
  },
  {
    id: "theatre-seats-q-rollback-first", concept: "mitigate", objective: "4.2",
    prompt: "A marketplace deployed listing-review prompt v18 at 09:00. By 10:30 automatic listing removals were five times their usual level, and a sample of 30 removals showed 26 wrong ones on handmade-goods wording. Prompts are versioned configuration behind a runtime flag, and v17 ran cleanly for six weeks. Leadership wants the cause understood before anything changes in production. What should the incident lead do first?",
    options: [
      ["a", "Edit v18 live to add handmade-goods examples, redeploy it, and watch whether the wrong removals start to fall.", "An untested live edit can add new errors during the incident, and a clean rollback target exists."],
      ["b", "Switch the flag back to v17, then confirm on the dashboard that the removal rate returns to its usual level.", "Rolling back through the flag is the fastest proven mitigation, and the live rate confirms it worked."],
      ["c", "Move listing review to a larger model for now, keeping v18 live while the team studies the wrong removals.", "A model swap is an untested change of its own, and the regression came with the prompt."],
      ["d", "Start the postmortem and analyse all 30 sampled removals before deciding whether a rollback is needed at all.", "Learning comes after mitigation; waiting keeps wrong removals flowing."],
    ],
    correct: "b",
    explanation: "Mitigate first with the fastest safe reversal, then find the cause from the evidence you kept.",
  },
  {
    id: "theatre-seats-q-refusal-class", concept: "trace", objective: "4.1",
    prompt: "After a model update, a garden-supply assistant's judged unanswered rate on pesticide-mixing questions rose from 1% to 7%, while API errors and latency stayed flat. Traces of the unanswered conversations show HTTP 200 responses whose stop_reason is refusal, with a stop_details category, on the first model request. The team's wrapper retries only 5xx errors and has no other path. Which change best handles these conversations?",
    options: [
      ["a", "Send the unanswered conversations through the existing retry path: three attempts on the same model with backoff.", "Backoff is for overload and rate limits. The response succeeded, so resending it unchanged to the same model doesn't address it, and every attempt counts against rate limits."],
      ["b", "Add a fallback to a second model for 5xx and overload errors only, leaving the unanswered conversations as they are.", "A fallback that only catches errors never sees these conversations, because they came back as successful responses."],
      ["c", "Raise the effort setting and max_tokens on the first request, so the model works through the mixing question fully.", "The responses weren't cut short and effort doesn't change a policy decision; the stop reason, not the budget, explains them."],
      ["d", "Branch on the stop reason: route declined requests to a fallback model or a safety path, tracked by their category.", "Declines are a failure class of their own: they need their own branch, and the category says which policy area to review."],
    ],
    correct: "d",
    explanation: "A refusal is a successful response, not a transient error, so backoff on the same model doesn't help. Classify it by stop_reason and stop_details.category, and route declines to a fallback model or a safety path.",
  },
];

function tickets(picks: readonly { concept: Concept; returning: boolean }[], number: number, random: () => number): ShiftTicket<Concept, IncidentItem>[] {
  const used = new Set<string>();
  const drawn = picks.map(({ concept, returning }, index) => {
    let pick = Math.floor(random() * 12);
    let item = itemFor(concept, pick);
    for (let tries = 0; used.has(item.id) && tries < 6; tries += 1) item = itemFor(concept, ++pick);
    if (used.has(item.id)) item = itemFor(concept, pick, { id: `${item.id}-${index + 1}` });
    used.add(item.id);
    return { concept, returning, item };
  });
  // The board is one night, so it runs in clock order: "Doors open in twenty minutes" never follows the 19:49 page, and
  // the room's clock never jumps back (first played 2026-11-29).
  return [...drawn].sort((left, right) => left.item.minute - right.item.minute)
    .map(({ concept, returning, item }, index) => ({ id: `ts${number}-t${index + 1}`, concept, returning, customer: item.title, line: item.line, kind: "single" as const, items: [item] }));
}

export const content: ShiftContent<Concept, IncidentItem> = {
  concepts: ["telemetry", "alert", "privacy", "mitigate", "cohort", "trace", "closeout"],
  // The rollback is met before the cause is known, as 4.2 intends: it unlocks with the cohort, before the replay.
  unlockOrder: [["telemetry", "alert", "privacy"], ["mitigate", "cohort"], ["trace", "closeout"]],
  easy: "telemetry",
  size: (number) => number === 1 ? 5 : 6,
  conceptNotes,
  proofQuestions,
  proofPerDay: 3,
  tickets,
};

// ---- Stages 2 and 3 --------------------------------------------------------------------------------------------------

const customer = (item: IncidentItem): DayCustomer<IncidentItem> => ({ name: speakerOf(item.from).name, line: item.line, item });

/** A normal show: the board on an ordinary night, one or two items of each kind. */
function normal(): DayCustomer<IncidentItem>[] {
  return ([["telemetry", 0], ["privacy", 0], ["privacy", 3], ["alert", 0], ["alert", 2], ["mitigate", 0], ["cohort", 0], ["trace", 3], ["closeout", 0]] as const)
    .map(([kind, pick]) => customer(itemFor(kind, pick)));
}

/** Opening night: a rerun of the sold-out night on the runbook. Prompt v9 goes out at 19:10 again with seat tool v4 still
 *  on trial; twenty items, from before the doors to the close-out and, a month later, prompt v10. */
function big(): DayCustomer<IncidentItem>[] {
  const plan: [Concept, number, number, string?][] = [
    ["telemetry", 0, -20], ["privacy", 0, -10], ["telemetry", 1, 10], ["alert", 0, 14], ["alert", 1, 17], ["privacy", 1, 31],
    ["mitigate", 0, 50], ["cohort", 0, 70], ["cohort", 1, 75], ["cohort", 2, 80], ["trace", 0, 85], ["trace", 3, 90],
    ["trace", 1, 95], ["trace", 4, 100], ["privacy", 3, 105], ["alert", 2, 110],
    ["closeout", 0, 120, "After the rollback"], ["closeout", 1, 125, "After the rollback"], ["closeout", 2, 130, "After the rollback"], ["closeout", 3, 999],
  ];
  return plan.map(([kind, pick, minute, at], index) => customer(itemFor(kind, pick, { id: `ON-${String(index + 1).padStart(2, "0")}`, minute, ...(at ? { at } : {}) })));
}

export function cardLines(item: IncidentItem): readonly (readonly [string, string])[] {
  return [...item.facts, ["Raised", `${item.at} · ${speakerOf(item.from).name}`]];
}

export const dataRules: ContextPaper = { title: "Box-office data rules", tag: "policy", trusted: true,
  text: "Guest card numbers and names must not leave the box-office systems, in logs, traces or anywhere else." };
export const timeline: ContextPaper = { title: "Last time: the sold-out night", tag: "timeline", trusted: true,
  text: "19:10 prompt v9 goes live and wrong seats start: about 2% of conversations, normally 0.4%. API errors stay under 0.2%. 21:40 a guest complaint reaches staff. 22:05 v8 is back; the wrong seats stop." };

export const theatreSeats: MissionPack<Concept, IncidentItem, Route, Concept> = {
  id: "theatre-seats",
  missionId: "theatre-incident-room",
  replaces: ["theatre-incident-room"],
  track: "developer-professional",
  place: "stifel-theatre",
  building: "Stifel Theatre",
  room: "Box-office incident room",
  title: "Run the incident room for the box-office agent",
  objectives: ["3.1", "3.2", "3.3", "4.1", "4.2"],
  people: { brief: taylor, summary: taylor, why: () => marcus, setup: marcus, bigDay: taylor },
  content,
  routes,
  correctRoute,
  replacedRoute,
  consequence,
  card: (item) => ({ heading: item.title, lines: cardLines(item), quote: item.line }),
  // The same two papers sit beside every item, so which papers are out never says what kind of item it is.
  context: (): ContextPaper[] => [dataRules, timeline],
  copy: {
    person: "Item",
    routesLabel: "Your answer",
    itemsLabel: "On the incident board",
    howto: "Read what's about to happen, then choose what it gets.",
    done: "That's the board cleared for tonight. The house fills again tomorrow.",
    back: "Back to the house",
    first: "On a sold-out night we sent guests to seats that weren't accessible, and nobody could tell me how many, or why. Tonight we relive it, item by item, and you run the incident room.",
    clean: (mission) => `Mission ${mission}. Yesterday every item on the board got the right answer. Same again tonight.`,
    callbacks: (mission, minutes) => `Mission ${mission}. Yesterday's board left Marcus ${minutes} minutes of follow-up. Some of it is back tonight.`,
    unlock: {
      mitigate: "New tonight: the alarm goes off, and which conversations fail.",
      trace: "New tonight: traces that don't add up, and closing the incident.",
    },
    closingClean: "Every item got the right answer. Marcus has no follow-up from tonight.",
    closingSome: (minutes) => `Marcus has ${minutes} minutes of follow-up from tonight, from the items that went the wrong way. A clean board leaves none.`,
    stakeLabel: "Items that sent guests to wrong seats",
  },
  rules: {
    intro: "You've worked the board by hand. On opening night the incident room runs on the runbook: one standing answer for each kind of item. Write it, then watch a normal show.",
    kinds: [
      { id: "telemetry", label: "What each conversation records", detail: "a proposal for the logs or traces", sample: itemFor("telemetry", 0) },
      { id: "privacy", label: "What tracing may send out", detail: "card numbers and names in the chats", sample: itemFor("privacy", 0) },
      { id: "alert", label: "What wakes Marcus", detail: "a proposal for the alarm", sample: itemFor("alert", 0) },
      { id: "mitigate", label: "When the alarm rings", detail: "the release that caused it", sample: itemFor("mitigate", 0) },
      { id: "cohort", label: "Finding what failures share", detail: "a failure rate with no pattern yet", sample: itemFor("cohort", 0) },
      { id: "trace", label: "A wrong answer with the right data", detail: "the seat tool said one thing, the agent another", sample: itemFor("trace", 0) },
      { id: "closeout", label: "Closing the incident", detail: "after the rollback, and the next release", sample: itemFor("closeout", 0) },
    ],
    kindOf: (item) => item.kind,
  },
  day: {
    name: "Opening night",
    kind: "Crash",
    brief: "Opening night is the sold-out night again, on your runbook: prompt v9 goes out at 19:10, as it did, with seat tool v4 still on trial. Twenty items reach the board; Marcus can give 100 minutes, and tracing, the checker and replays may spend $1.00.",
    limits: { staffMinutes: 100, spendCents: 100 },
    routeMinutes: { spans: 2, scrub: 1, sli: 2, slice: 4, replay: 6, gate: 8 },
    personCents: 2,
    routeCents: { spans: 3, sli: 4, slice: 1, replay: 5, gate: 2 },
    handoffRoutes: ["gate"],
    allGoal: "Every item got the right answer",
    stakeGoal: "No item sent a guest to a wrong seat",
    exposedGoal: "No card number or name left the box office",
    normal,
    big,
    // The headline above it already gives the page, the rollback and v10, so the line doesn't repeat them.
    held: "That's the night we should have had. Nobody improvised, and the runbook stays.",
    missed: "We didn't hold it. Each item below names the runbook line that sent it the wrong way.",
    replacedName: "The old setup (API error paging, one log line per conversation)",
  },
  scene: { stake: "wrong-seats", shape: "seats" },
  guide: {
    hand: {
      name: "The incident room",
      goal: "Work tonight's board: give each item the right answer, so wrong seats get noticed, stopped and located, and no card number or name leaves the box office.",
      talk: [
        { line: "On a sold-out night our box-office agent sent guests to seats that weren't accessible. Wrong seats went from 0.4% to about 2%, nothing paged, and the first we heard was a complaint at 21:40.", reply: "What's the agent?" },
        { line: "A chat assistant on Claude. In every conversation it asks the seat tool about a seat, then writes the reply. At 19:10 prompt v9, its new written instructions, went live. Marcus is on call: the alarm wakes him.", reply: "How do I see it?" },
        { line: "Each seat out there is one conversation, dark until someone's looking, red where a guest got a wrong seat. Each item is about to happen; you choose what it gets, and the room shows what follows.", reply: "Open the board" },
      ],
      steps: [
        "Read what Marcus or Taylor says is about to happen.",
        "Look at the evidence in the box. “More details” holds the rest, with the data rules and the night's timeline.",
        "Choose one of the three answers, then watch the room: the house, the projector, the lamp, the switch.",
        "Stuck? Hints are free: first where to look, then the rule.",
      ],
    },
    setup: {
      name: "The runbook",
      goal: "Write the incident room's runbook, one standing answer for each kind of item, then play a normal show where every item gets the right answer.",
      talk: [
        { line: "On opening night nobody works the board item by item. The incident room runs on a runbook: for each kind of item that reaches the board, the answer it gets.", reply: "Which kinds of item?" },
        { line: "Seven, one per page, from what each conversation records to closing the incident. Each has three answers, like the ones on the board. It starts as the old setup, so change what needs changing.", reply: "Then we try it?" },
        { line: "We play a normal show on it. If an item goes the wrong way, you'll see which runbook line sent it there, and you change that line.", reply: "Show me the runbook" },
      ],
      steps: [
        "Each page is one kind of item. Pick its standing answer.",
        "“The old setup” marks how it runs today. A kind you haven't met has an example to open.",
        "Play a normal show. If an item goes wrong, open the line it names, change it and play again.",
      ],
    },
    bigDay: {
      name: "Opening night",
      goal: "Run opening night on your runbook, with the same release going out at 19:10, and meet every goal under “To hold the night”.",
      talk: [
        { line: "Opening night is the sold-out night again, on your runbook. Prompt v9 goes out at 19:10, as it did. Twenty items reach the board, and nobody improvises.", reply: "What counts as holding it?" },
        { line: "No item sending a guest to a wrong seat, no card number or name out of the box office, every item answered right, and Marcus's time and the spend inside their limits. The old setup runs the same night beside yours.", reply: "Raise the curtain" },
      ],
      steps: [
        "Check your runbook and the goals under “To hold the night”.",
        "Guess when your runbook will page Marcus. The guess raises the curtain.",
        "Watch the house and the line of numbers. At the end, compare yours with the old setup.",
        "If a goal is missed, open the runbook line it names, change it and run the night again.",
      ],
    },
  },
};
