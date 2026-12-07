// Stifel Theatre's incident room (the theatre-seats pack): what each item says and asks, the three answers it offers,
// the runbook's pages, and what the room shows. Pure logic; scripts/check-seats.cjs runs it.
//   By hand: a person says what is about to happen (`sayOf`), the box holds the evidence (`evidenceOf`: one large thing,
//     at most two facts, the rest under "More details"), one question per kind (`questionOf`) and three answers about
//     this item (`answersOf`), each one of the pack's routes. Evidence that depends on the night so far (how many
//     conversations failed, whether v8 is back) is computed from the board before the item (`boardOf`, `windowOf`).
//   The runbook: one page per kind (`runbookPages`), whose options are that kind's three answers made generic; the old
//     setup is the proposal on the table. Every single wrong line fails opening night.
//   The house: 400 seats, a random 1 in 100 of the night's conversations, dark until someone pages (or a guest complains),
//     red where a guest got a wrong seat; the numbers behind it come from one place (`cohortsFor`, `windowOf`).
import { itemFor, pageMinute, theatreSeats, dataRules, timeline } from "./packs/theatre-seats";
import type { Concept, IncidentItem, Route } from "./packs/theatre-seats";
import { replacedRules, runDay, soundRules } from "./kit";
import type { AnyPack, DayCustomer, DayLimits, DayResult, DayStep } from "./kit";

const pack = theatreSeats as unknown as AnyPack;
const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
const time = (minute: number) => clockText(minute);

// ---- Stage 1: what each item says, shows and asks ----------------------------------------------------------------------

export type Answer = { key: Route; route: Route; label: string; detail: string };
const answer = (route: Route, label: string, detail: string): Answer => ({ key: route, route, label, detail });

/** The three answers to this item's question: the right one, the proposal on the table (sometimes the right one itself),
 *  and a plausible third. Their order turns with the item, so the right one is never always in the same place. */
export function answersOf(item: IncidentItem): readonly Answer[] {
  const set = answerSet(item);
  const turn = hash(item.id) % 3;
  return [...set.slice(turn), ...set.slice(0, turn)];
}

// The proposal on the table is sometimes the right move (IR-108, 109, 116, 153, 145, 168) and sometimes half of it
// (IR-192), and the right answer is worded for its item, so neither "strike the proposal" nor a remembered label works.
function answerSet(item: IncidentItem): readonly Answer[] {
  const v = item.variant;
  switch (item.kind) {
    case "telemetry": switch (item.id) {
      case "IR-112": return [
        answer("spans", "Each step as its own linked record", "Tool call and model requests, each timed."),
        answer("quick", "The same line, plus an error count per hour", "Failures would show up as they pile up."),
        answer("slice", "One structured event per conversation", "Its total tokens and time, easy to query."),
      ];
      case "IR-125": return [
        answer("spans", "Record every step under one trace", "Seat tool and model requests, timed."),
        answer("quick", "The same line, plus the reply the guest got", "Then you can read exactly what was said."),
        answer("slice", "One summary per conversation, with totals", "Tokens, time and reply in one record."),
      ];
      case "IR-108": return [
        answer("spans", "A trace per conversation, a span per step", "Each request and tool call timed."),
        answer("quick", "One log line, plus the reply and total time", "Less to store, the answer still there."),
        answer("slice", "Totals per conversation in one event", "Tokens and time, ready for a dashboard."),
      ];
      default: return [
        answer("spans", "A trace per conversation, a span per step", "Each request and tool call timed."),
        answer("quick", "The same line, plus the reply the guest got", "Then you can read exactly what was said."),
        answer("slice", "One summary event per conversation", "Total tokens, time and the reply."),
      ];
    }
    case "privacy": switch (v) {
      case "conv-id": return [
        answer("scrub", "A random key, matched in-house", "Lookups stay inside the box office."),
        answer("quick", "The guest's name: content capture is off", "Metadata only, so it isn't sent."),
        answer("spans", "Hash the guest's name and booking first", "Nobody can read a hash."),
      ];
      case "leave": return [
        answer("scrub", "Switch to Metadata only right now", "Steps, timings and counts keep flowing."),
        answer("quick", "Leave full capture on until the incident closes", "Then switch it off and clean up."),
        answer("spans", "Mask card numbers from now on", "Full chats still sent, numbers blanked."),
      ];
      case "v4-only": return [
        answer("scrub", "No chats for any group: metadata only", "The seat log holds v4's answers."),
        answer("quick", "Full chats for the trial seat tool only", "Only 1 in 20 chats saved."),
        answer("spans", "v4 chats only, with card numbers masked", "A pattern blanks out the numbers."),
      ];
      case "metadata": return [
        answer("scrub", "Metadata only: steps, timings, counts", "Seat answers stay in the in-house log."),
        answer("quick", "Full chats too: we're on zero data retention", "Then the chats can be read later."),
        answer("spans", "Mask card numbers, then add full chats", "A pattern blanks out every number."),
      ];
      default: return [
        answer("scrub", "Steps, timings and counts; no chats", "Metadata only. The seat log stays in-house."),
        answer("quick", "Full chats: we're on zero data retention", "Zero retention means nothing is kept."),
        answer("spans", "Mask card numbers, then send full chats", "A pattern blanks out every card number."),
      ];
    }
    case "alert": return [
      v === "spend" ? answer("sli", "Judged wrong seats over an hour and 5 minutes", "Pages on-call above 1.5% on both.")
        : v === "complaint" ? answer("sli", "Wrong seats the checker finds, two windows", "Pages on-call above 1.5% on both.")
        : v === "checker" ? answer("sli", "Checker's wrong-seat rate, hour and 5 minutes", "Pages on-call above 1.5% on both.")
        : answer("sli", "Checker's wrong-seat rate, by the hour", "Pages on-call above 1.5%, hour and last 5 minutes."),
      v === "spend" ? answer("quick", "Model spend, when it jumps 20% over normal", "Finance sees it the same minute.")
        : v === "complaint" ? answer("quick", "Guest complaints, passed on by front of house", "Real guests, real problems.")
        : answer("quick", "API errors, threshold lowered from 5% to 2%", "The alarm we trust, ringing sooner."),
      v === "checker" ? answer("slice", "The checker's rate, on one daily window", "Pages above 1.5% for the day.")
        : answer("slice", "A day-long average of the checker's wrong-seat rate", "Pages above 1.5% for the day, so blips pass."),
    ];
    case "mitigate": switch (v) {
      case "wait": return [
        answer("gate", "Roll back to v8 first, diagnose after", "Tonight's traces stay for the diagnosis."),
        answer("quick", "Change nothing until the cause is known", "No guessing under pressure, no new risk."),
        answer("scrub", "Patch v9 live with a stricter accessibility rule", "Change only the part that looks broken."),
      ];
      case "rollback": return [
        answer("gate", "Switch back to v8 now, cause unknown", "Tonight's traces stay for the diagnosis."),
        answer("replay", "Replay a few failing traces before switching", "Ten minutes to be sure it's v9."),
        answer("scrub", "Patch v9 with a stricter accessibility rule", "A smaller change than a rollback."),
      ];
      case "hotfix": return [
        answer("gate", "Put v8 back instead of a live edit", "v8 ran clean all week before 19:10."),
        answer("quick", "Edit v9's wording and push it out live", "Fixes it in about ten minutes, tops."),
        answer("replay", "Find the cause first by replaying traces", "Then fix the right thing, once."),
      ];
      default: return [
        answer("gate", "Switch back to v8 now; traces are kept", "Every failing trace stays for the diagnosis."),
        answer("quick", "Keep v9 live an hour to collect evidence", "More failing traces to study, all tonight."),
        answer("replay", "Find the cause first by replaying traces", "Then fix the right thing, once."),
      ];
    }
    case "cohort": switch (v) {
      case "keep": return [
        answer("slice", "Every flagged trace kept, the rest thinned", "With errors, refusals; 1% of the rest, weighted."),
        answer("quick", "Thin to 1% of all traces, at random", "The store shrinks evenly, so nothing is favoured."),
        answer("replay", "Keep the first 1% of each hour's traces", "An even spread across the whole night, hour by hour."),
      ];
      case "venue": return [
        answer("slice", "Compare failure rates across every tag", "Tool version, venue, language and time."),
        answer("quick", "Start with the Stifel Theatre traces", "Our own house first."),
        answer("replay", "Have Claude sum up what the failures share", "It reads every failing trace at once."),
      ];
      case "group": return [
        answer("slice", "Compare failure rates tag by tag", "Seat-tool version, venue, language, time."),
        answer("quick", "Read 20 more traces; it's quicker", "A careful look at a handful."),
        answer("replay", "Have Claude sum up what the failures share", "It reads every failing trace at once."),
      ];
      default: return [
        answer("slice", "Compare failure rates group by group", "By tool version, venue, language and time."),
        answer("quick", "Read another 20 traces, picked at random", "A careful look at a handful."),
        answer("replay", "Have Claude sum up what the failures share", "It reads every failing trace at once."),
      ];
    }
    case "trace": {
      const row = item.row ?? "K";
      const patch = answer("gate", "Add a line to v9: always trust the seat tool", "Spell out the rule it broke.");
      switch (v) {
        case "harness": return [
          answer("replay", `Rerun row ${row} on v8 and v9, answer fixed`, "A few times each."),
          answer("quick", "Rebuild the seat data tonight", "Fresh data for every row, just in case."),
          answer("gate", "Add a line to v9: read the whole answer", "Spell out the rule it broke."),
        ];
        case "rerun": return [
          answer("replay", "Rerun it on v8 and v9, v4's answer fixed", "A few times each."),
          answer("quick", "Rebuild the seat data first, then rerun", "Rule the data out before anything else."),
          answer("gate", "Patch v9 with the rule it broke, then rerun", "Spell it out and check it."),
        ];
        case "replica": return [
          answer("replay", "Hold v4's answer fixed and rerun the turn", "On v8 and v9, a few runs."),
          answer("quick", "Point the seat tool at the other copy", "In case this one's gone stale."),
          patch,
        ];
        case "model": return [
          answer("replay", "Replay v8 and v9 before moving models", "v4's answer fixed, a few runs each."),
          answer("quick", "Move seat questions to a larger model", "It'd read the tool's results better."),
          patch,
        ];
        default: return [
          item.id === "IR-158" ? answer("replay", `Replay row ${row} on v8 and v9`, "The tool's answer fixed, a few runs each.")
            : item.id === "IR-171" ? answer("replay", "Rerun the turn, the tool's answer fixed", "v8 against v9, a few times each.")
            : answer("replay", "Rerun this turn, v4's answer held fixed", "On v8 and v9, a few times each."),
          answer("quick", "Rebuild the seat data tonight", "Fresh data for every row, just in case."),
          patch,
        ];
      }
    }
    case "closeout": {
      const alarm = answer("sli", "A tighter seat alarm, a postmortem, guests told", "A repeat pages within five minutes.");
      switch (v) {
        case "v10": return [
          answer("gate", "Test v10 on tonight's seat chats first", "Ship only if it passes them."),
          answer("quick", "Ship v10: it passed the release check", "The check ran clean this morning."),
          answer("sli", "Let v10 out with the seat alarm watching", "A repeat pages within five minutes."),
        ];
        case "partial": return [
          answer("gate", "That, plus the alarm, a postmortem, guests told", "Each covers a different gap."),
          answer("quick", "Add tonight's chats to the release check, close", "The check learns the fault."),
          alarm,
        ];
        case "freeze": return [
          answer("gate", "Release checks from tonight's failures", "With the alarm, a postmortem, guests told."),
          answer("quick", "Freeze prompt changes for a month, then review", "A postmortem now, guests emailed."),
          alarm,
        ];
        case "email": return [
          answer("gate", "Failures into the release check, then email", "The alarm kept, postmortem published."),
          answer("quick", "Email everyone the summary, then close", "Guests and staff told, postmortem attached."),
          alarm,
        ];
        default: return [
          answer("gate", "Tonight's failures into the release check", "Plus the alarm, a postmortem, guests told."),
          answer("quick", "Close it now: v8 is back, postmortem later", "Guests emailed, the ticket closed tonight."),
          alarm,
        ];
      }
    }
  }
}

/** One question per kind, shared by its variants so the wording never tells them apart; closing up asks each of its
 *  variants its own (two in a row on one day read as the same item twice). */
export function questionOf(item: IncidentItem): string {
  switch (item.kind) {
    case "telemetry": return "What should each conversation record from tonight?";
    case "privacy": return item.variant === "conv-id" ? "What should each trace's conversation ID be?" : "What should tonight's tracing send out?";
    case "alert": return "What should wake Marcus tonight?";
    case "mitigate": return "What happens to the release right now?";
    case "cohort": return "How do we find what the failing 2% share?";
    case "trace": return `What's the next step on row ${item.row ?? "K"}?`;
    case "closeout": switch (item.variant) {
      case "close": return "What has to happen before this ticket closes?";
      case "email": return "What does closing this incident take?";
      case "partial": return "Is that enough to close the incident?";
      case "v10": return "What decides whether v10 is safe to ship?";
      default: return "What stops this mistake shipping again?";
    }
  }
}

/** Where to look, then the rule. Neither names the answer. */
export function hintsOf(item: IncidentItem): readonly string[] {
  switch (item.kind) {
    case "telemetry": return ["Look at what the log can show: does anything link the seat tool's answer to the reply?",
      "To find where an answer went wrong, each step has to be recorded on its own and linked to the others."];
    case "privacy": return item.variant === "conv-id"
      ? ["Read the data rules under the evidence. Would a name in a trace's label stay inside the box office?",
        "Content mode decides what goes in a trace's body. Labels such as the conversation ID go out either way."]
      : ["Read the data rules under the evidence: where may card numbers and names go?",
        "The trace service is a destination too. Debugging needs steps, timings and the seat tool's answers, not what guests typed."];
    case "alert": return ["Compare the numbers: which one moved when guests got wrong seats, and how fast would each alarm notice?",
      "Page on what guests get, not what the API returns. A wrong answer comes back as a successful reply. Watch a window short enough to catch tonight."];
    case "mitigate": return ["Is there a version that ran clean, and how fast can it come back?",
      "Stop the harm first with the fastest safe reversal. Find the cause afterwards, from the traces you kept."];
    case "cohort": return ["Every single trace looks fine. What would you compare them against?",
      "A rare shared cause shows up when you compare failure rates between groups, not inside the failures alone. When you thin, decide after the outcome is known, so the failures stay."];
    case "trace": return ["Compare the seat map, what the seat tool returned and what the agent said. Where did the right answer stop being right?",
      "Locate before you fix. If the tool's answer already disagrees with the seat map, the data is the origin. If it agrees and the reply doesn't, replay the turn with that answer held fixed, one change at a time."];
    case "closeout": return ["If next month's prompt, v10, brings back the same mistake, what would stop it before a guest sees it? And who still needs to hear about tonight?",
      "An incident becomes protection when its failures become automated checks before release, with an alarm, an owned postmortem, and the people affected told."];
  }
}

/** The rule behind a right answer, said after it. */
export function ruleOf(concept: string, item?: IncidentItem): string | undefined {
  switch (concept as Concept) {
    case "telemetry": return "One trace per conversation, one span per step (a distributed trace), with timings and tokens: a wrong answer leads back to the step that made it.";
    case "privacy": return item?.variant === "conv-id"
      ? "The conversation ID is sent in both content modes, so it must never hold a name or a secret."
      : "Metadata only (the default content mode) keeps IDs, timings, status and token counts. Chats and names stay where the data rules keep them.";
    case "alert": return "Track the judged share of right answers as a service level indicator (SLI). Its target, 99% right, is the SLO; the 1% allowed wrong is the error budget. Page when wrong answers use it faster than the team allows on two windows: tonight 1.5% over the last hour (it's real) and the last 5 minutes (it's still happening).";
    case "mitigate": return "Mitigate first: put back the last good version, then diagnose from the traces you kept.";
    case "cohort": return item?.variant === "keep"
      ? "Tail-based sampling: decide what to keep after the outcome is known, so every flagged trace stays and a weighted sample keeps the overall rates. It needs a signal on the trace, which is why quality failures need a judge."
      : "Failure cohort analysis: compare failure rates group by group. The group that jumps, and when it started, points at what changed.";
    case "trace": return item?.variant === "harness"
      ? "Controlled replay names the layer. Here v8 and v9 gave the same wrong reply, so the prompt wasn't it, and the tool's answer was right: the harness cut it short before the agent saw it."
      : "Controlled replay: hold the tool's answer fixed and change one layer at a time. The layer that flips the answer is the origin.";
    case "closeout": return item?.variant === "v10"
      ? "Tonight's failures become release-check items, so v10 fails the check and never reaches a guest."
      : "Regression items in the release check, a monitor, a postmortem, and the affected guests told: the same fault is caught before release, and a variant is caught by the alarm.";
  }
  return undefined;
}

/** Why a miss went wrong, for items where the kind's note would explain a different miss (the alarm's note is about API
 *  errors, which most alarm items don't offer; row C's data was wrong, which the trace note says it wasn't). The rest use
 *  the kind's note. Both wrong answers on an item are covered, since the note doesn't know which one was picked. */
export function missOf(item: IncidentItem): string | undefined {
  const windows = "a day's average dilutes a two-hour spike. Page on the checker's wrong-seat rate over two windows: a long one shows it's real, a short one that it's still happening.";
  if (item.kind === "alert") switch (item.variant) {
    case "spend": return `A wrong seat costs what a right one does, so spend never moves, and ${windows}`;
    case "complaint": return `The first complaint comes two and a half hours in, and ${windows}`;
    default: return `A wrong seat comes back as a successful reply, so an API-error alarm never sees it, and ${windows}`;
  }
  if (item.kind === "closeout" && item.variant === "partial") return "The release check stops this fault coming back. Closing an incident also needs the alarm kept for variants, a blameless postmortem on why v9 shipped untested, and the guests who got wrong seats told.";
  return undefined;
}

/** What to look for on each kind, said in the day's recap beside the open exam questions (the kit's "Look for:" list):
 *  the evidence that decides it, never the rule, which would read as their answer key. Once the questions are checked
 *  the recap gives the rules (ruleOf). */
export function clueOf(concept: string): string | undefined {
  switch (concept as Concept) {
    case "telemetry": return "Whether anyone can tell which step went wrong.";
    case "privacy": return "Where the traces go, and what the chats hold.";
    case "alert": return "Which numbers moved with the wrong seats.";
    case "mitigate": return "What changed tonight, and what ran clean before.";
    case "cohort": return "What one trace on its own can't show.";
    case "trace": return "Where right turned wrong, step by step.";
    case "closeout": return "What the release check tests, and who was told.";
  }
  return undefined;
}

/** Where to look in the room while the result is read (in the words of what the chosen answer put there). */
export function watchOf(item: IncidentItem, route?: string): string {
  switch (item.kind) {
    case "telemetry": return route === undefined || route === "spans" ? "Watch the projector: the steps of one conversation." : "Watch the projector: still one line per conversation.";
    case "privacy": return "Watch the trace service cabinet: do card numbers pile up behind its glass?";
    case "alert": return "Watch the ON-CALL lamp and the projector: paged, or not?";
    case "mitigate": return "Watch the prompt switch and the projector: when do the wrong seats stop?";
    case "cohort": return "Watch the house: where does the red cluster?";
    case "trace": return "Watch the projector: the replay, step by step.";
    case "closeout": return "Watch the release check: is next month's prompt, v10, held or let through?";
  }
}

/** How each kind reads in "to practise it, handle … right". */
export const practise: Readonly<Record<Concept, string>> = {
  telemetry: "what each conversation records", privacy: "what tracing may send out", alert: "what wakes Marcus",
  mitigate: "what happens to the release when the alarm rings", cohort: "finding what failing conversations share",
  trace: "a wrong answer with the right data", closeout: "closing the incident",
};

/** Marcus or Taylor says what is about to happen. Two lines depend on the night so far: the alarm that is really a
 *  complaint when nothing paged, and the first trace after v8 is back. */
export function sayOf(item: IncidentItem, before: HouseView = emptyView()): string {
  if (item.kind === "mitigate" && before.paged === null && before.litFrom === complaintAt) return item.line.replace("The seat alarm just went off.", "A guest just complained about a wrong seat.");
  if (item.kind === "trace" && item.from === "marcus" && item.variant !== "harness" && before.located === null && before.rollback !== null && before.rollback <= item.minute) return `v8 is back, but why did v9 break? ${item.line}`;
  return item.line;
}

export type Evidence = { kind: string; headline: string; lines: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
const rules = { title: dataRules.title, text: dataRules.text };
const night = { title: timeline.title, text: timeline.text };
const howItWorks = { title: "How the agent works", text: "In every conversation the agent asks the seat tool about a seat, then writes the reply. The harness, the code around Claude, calls the tool and passes its answer on. Prompt v9 is the agent's written instructions, version 9; v8 is last week's." };

/** The evidence in the box: one large thing, at most two facts, the rest under "More details". */
export function evidenceOf(item: IncidentItem, before: HouseView = emptyView()): Evidence {
  const row = item.row ?? "K";
  switch (item.kind) {
    // The gap shows as a symptom (nobody can say which step), not as a list of missing fields the answers would repeat.
    case "telemetry": return {
      kind: "What each conversation records now",
      headline: item.id === "IR-125" ? "“Row K is accessible”: the logged reply" : "One log line per conversation",
      lines: item.id === "IR-125" ? [["Logged with it", "total time 6.2 s"], ["Which step said “accessible”", "nobody can tell"]]
        : item.variant === "errors" ? [["Since 19:10", "replies 2 s slower"], ["Which step slowed", "nobody can tell"]]
        : [["Logged in it", "the reply and the total time"], ["Last week's slow evening", "p95 4 s → 11 s, step unknown"]],
      papers: [howItWorks, ...(item.variant === "errors" ? [{ title: "Tonight's release", text: "Released 19:10: prompt v9. Seat tool v4 has been on trial in 1 in 20 conversations for a week." }] : []), night],
    };
    case "privacy": return {
      kind: "What tracing would send out",
      headline: item.variant === "leave" ? "“Card 4242 ···· ···· ····, hold two seats in row F?”"
        : item.variant === "v4-only" ? "Full chats, trial seat tool only"
        : item.variant === "conv-id" ? "Conversation ID: “Ana Ruiz · booking 5512”"
        : item.variant === "metadata" ? "Marcus's plan: IDs, timings, status, token counts"
        : "Every prompt and reply, word for word",
      lines: [item.variant === "conv-id" ? ["Tracing", "Metadata only"] : ["In the chats", "card numbers, guest names"],
        item.variant === "conv-id" ? ["Data rules", "no names outside the box office"] : ["Data rules", "keep them in the box office"]],
      papers: [
        { title: "Where traces go", text: "Traces go to an outside trace service, not to the box office's own systems." },
        { title: "Content modes", text: "Tracing has two content modes, set per destination. Metadata only (the default): IDs, timings, status and token counts. Full content: every prompt and reply too." },
        { title: "The seat log", text: "The harness keeps its own seat log in-house: each seat-tool answer, with no guest details." },
        rules,
      ],
    };
    case "alert": return {
      kind: "Since 19:10",
      headline: "Wrong seats the checker found: about 2%, normally 0.4%",
      lines: item.variant === "spend" ? [["API errors", "0.1%"], ["Model spend", "normal for a sold-out night"]]
        : item.variant === "complaint" ? [["API errors", "0.1%"], ["First complaint, last time", "21:40, two and a half hours in"]]
        : [["API errors", "0.1%"], ["Today's alarm", "API errors above 5%"]],
      papers: [
        { title: "The checker", text: "The checker is a second model that grades 1 in 5 seat answers, about 40 a minute. Its marks were checked against staff ratings." },
        { title: "The target", text: "99% of seat answers right: that target is the SLO, and the 1% allowed wrong is the error budget. Normal nights run at 0.4% wrong. Wrong seats and refusals both come back as successful (HTTP 200) replies." },
        night,
      ],
    };
    case "mitigate": {
      const complaint = before.paged === null && before.litFrom === complaintAt;
      return {
        kind: complaint ? "A guest complaint" : "The seat alarm",
        headline: "Wrong seats: 2.1% for the last hour, normally 0.4%",
        lines: [["Tonight's only change", "prompt v9 at 19:10"], ["Cause", "not found yet"]],
        papers: [
          { title: "Prompt versions", text: "A prompt is the agent's written instructions. Versions sit behind a switch: v8, last week's, ran clean until 19:10." },
          { title: "Traces", text: "Every trace from tonight is kept." },
          night,
        ],
      };
    }
    case "cohort": {
      const window = windowOf(before.rollback, Math.max(item.minute, before.clock));
      const label = window.rolledBack ? `19:10 to the ${time(window.end)} rollback` : "Since 19:10";
      return {
        kind: label,
        headline: `${about(window.failed).toLocaleString("en-US")} of ${about(window.conversations).toLocaleString("en-US")} conversations got a wrong seat (${rate(window.failed, window.conversations)})`,
        lines: [["Tagged by", "tool version, venue, language, time"],
          item.variant === "keep" ? ["Trace storage", "filling fast"] : item.variant === "venue" ? ["Venues", "Stifel, Pageant, Enterprise Center"] : ["Read so far", "30 traces, all fine"]],
        papers: [{ title: "Seat tool v4", text: "Seat tool v4 has been on trial in 1 in 20 conversations for a week." }, night],
      };
    }
    // Row C's trace looks like row K's, on the old seat tool: the replay is still next, and it names another layer.
    case "trace": return item.variant === "harness" ? {
      kind: "A trace kept from 20:27",
      headline: `Seat tool: “not accessible” → agent: “Row ${row} is accessible”`,
      lines: [["Seat map", `row ${row} not accessible`], ["Running", "prompt v9 · seat tool v3"]],
      papers: [
        { title: "The trace, step by step", text: `Span: model request 1. Span: seat tool v3, 12 ms; the seat log says row ${row}, “wheelchair space removed for repairs · not accessible”. Span: model request 2; the chat transcript says “Row ${row} is accessible”.` },
        { title: "Seat tool v3", text: "The old seat tool, in 19 of 20 conversations. Its answers run longer than v4's: a seat's notes come before its status." },
        howItWorks,
        night,
      ],
    } : {
      kind: `A trace kept from ${row === "M" ? "19:38" : "19:31"}`,
      headline: `Seat tool: “not accessible” → agent: “Row ${row} is accessible”`,
      lines: [["Seat map", `row ${row} not accessible`], ["Running", "prompt v9 · seat tool v4"]],
      papers: [
        { title: "The trace, step by step", text: `Span: model request 1. Span: seat tool v4, 14 ms; the seat log says row ${row}, not accessible. The harness passed that answer to the agent as it was. Span: model request 2; the chat transcript says “Row ${row} is accessible”.` },
        howItWorks,
        night,
      ],
    };
    // Each close-out variant shows its own evidence, so two on one day never read as the same item twice.
    case "closeout": {
      const guests = { title: "The guests", text: "The guests sent to wrong seats tonight haven't heard from the box office yet." };
      const check = { title: "The release check", text: "A release check runs a set of saved conversations against each new prompt before it ships. It has no seat items in it." };
      switch (item.variant) {
        case "v10": return { kind: "A month later", headline: "Prompt v10 changes how seat answers are read",
          lines: [["Release check", "runs before every prompt release"], ["Seat items in it", "none yet"]], papers: [check, night] };
        case "freeze": return { kind: "Leadership's plan", headline: "No prompt changes for a month",
          lines: [["Prompt v10", "planned for next month"], ["Tonight's failing conversations", "saved"]], papers: [check, guests, night] };
        case "email": return { kind: "Taylor's draft", headline: "“Tonight's seat problem: what happened”",
          lines: [["To", "all staff"], ["Prompt v10", "planned for next month"]], papers: [check, guests, night] };
        case "partial": return { kind: "Taylor's plan", headline: "Tonight's failing conversations → the release check",
          lines: [["Then", "close the ticket"], ["Prompt v10", "planned for next month"]], papers: [{ ...check, text: "A release check runs a set of saved conversations against each new prompt before it ships." }, guests, night] };
        default: return { kind: "After the rollback", headline: "v8 is back; the wrong seats stopped",
          lines: [["Tonight's failing conversations", "saved"], ["Prompt v10", "planned for next month"]], papers: [check, guests, night] };
      }
    }
  }
}

// ---- Stage 2: the runbook ---------------------------------------------------------------------------------------------

export type RunbookPage = {
  kind: Concept;
  /** The page's name, in plain words, short enough that all seven fit one row of the runbook's page list. */
  name: string;
  /** Where it acts in the room. */
  room: string;
  line: string;
  question: string;
  hint: string;
  options: readonly { route: Route; label: string; detail: string }[];
};
const option = (route: Route, label: string, detail: string) => ({ route, label, detail });

const pages: readonly RunbookPage[] = [
  { kind: "telemetry", name: "What's recorded", room: "the projector",
    line: "The runbook is the rules the room follows next time, and opening night runs on it. First: nobody adds logging mid-show, so what we record, we record from the doors.",
    question: "What does each conversation record?", hint: "Think back to the one log line: could anyone tell which step made a wrong answer?",
    options: [option("spans", "Each step as its own linked record", "Seat tool, replies, timings, tokens."), option("quick", "One log line, plus the reply the guest got", "What was said, not how."), option("slice", "One summary event per conversation", "Totals: tokens, time, the reply.")] },
  { kind: "privacy", name: "What tracing sends", room: "the trace service cabinet",
    line: "Guests type card numbers into the chat. Tracing sends to an outside service.",
    question: "What may tracing send out?", hint: "Think back to what guests type into the chats, and where the trace service sits.",
    options: [option("scrub", "Metadata only; seat answers in our own log", "No chats, no names."), option("quick", "Full content while we debug", "Zero retention, switched off later."), option("spans", "Full content, card numbers masked", "A pattern blanks them out.")] },
  { kind: "alert", name: "The alarm", room: "the ON-CALL lamp",
    line: "Wrong answers come back as successful replies. The alarm must watch what guests get.",
    question: "What pages Marcus?", hint: "Think back to the sold-out night: which number moved when guests got wrong seats, and how soon would each alarm notice?",
    options: [option("sli", "Checker's wrong-seat rate, hour and last 5 minutes", "Above 1.5%."), option("quick", "API errors, spend or complaints", "What we already watch."), option("slice", "Checker's wrong-seat rate, averaged over the day", "No blips.")] },
  { kind: "mitigate", name: "When it rings", room: "the prompt switch",
    line: "When the page comes, nobody will know the cause yet. Then what?",
    question: "What happens to the release when the seat alarm pages?", hint: "Think back to the house: red seats kept coming for as long as v9 stayed live.",
    options: [option("gate", "Switch back to the last good prompt, then investigate", "Traces are kept."), option("quick", "Keep it live until the cause is found", "Collect evidence first."), option("replay", "Replay traces to find the cause first", "Fix the right thing once.")] },
  { kind: "cohort", name: "Comparing", room: "the house",
    line: "Thousands of conversations, and most traces look fine on their own.",
    question: "How do we find what failing conversations share?", hint: "Think back to the house: a random few seats showed no pattern. What made the red cluster?",
    options: [option("slice", "Keep every failure, compare groups", "By tool version, venue, language, time."), option("quick", "Read a few, or keep 1% at random", "A careful sample."), option("replay", "Have Claude sum up the failures", "Every failure at once.")] },
  { kind: "trace", name: "Tool vs agent", room: "the projector",
    line: "The tool says one thing, the agent another, and someone wants a fix fast.",
    question: "What happens before anyone changes the data, the prompt or the model?", hint: "Think back to row K: the seat tool's answer was right. What would changing the data or the model have fixed?",
    options: [option("replay", "Rerun the turn with the tool answer held fixed", "One change at a time."), option("quick", "Take the proposed fix: data, copy or model", "Act on the hunch."), option("gate", "Patch the prompt with the rule it broke", "Spell it out.")] },
  { kind: "closeout", name: "Closing up", room: "the release check",
    line: "A month from now someone ships a change like v9. Is that safe?",
    question: "What closes an incident?", hint: "A month later prompt v10 reads seat answers like v9. What stops it before a guest sees it?",
    options: [option("gate", "Release checks from the failures, and the rest", "Alarm, postmortem, guests told."), option("quick", "The rollback, a freeze, or a summary email", "Done for now."), option("sli", "A tighter alarm, a postmortem, guests told", "Rings within five minutes.")] },
];
/** The pages with their options turned, so the right line is never always first (the order is fixed per page). */
export const runbookPages: readonly RunbookPage[] = pages.map((page) => {
  const turn = hash(`runbook-${page.kind}`) % 3;
  return { ...page, options: [...page.options.slice(turn), ...page.options.slice(0, turn)] };
});
export const pageOf = (kind: Concept) => runbookPages.find((page) => page.kind === kind)!;
export const kinds = theatreSeats.rules.kinds;

export type Runbook = Partial<Record<Concept, Route>>;
const offered = (kind: Concept, route: unknown) => pageOf(kind).options.some((entry) => entry.route === route);
export const runbookComplete = (runbook: Runbook | undefined): runbook is Record<Concept, Route> =>
  !!runbook && kinds.every(({ id }) => offered(id, runbook[id]));
/** A saved runbook: lines that are no longer on their page (and the retired "fix" kind) are dropped. */
export function parseRunbook(value: unknown): Runbook {
  if (!value || typeof value !== "object") return {};
  const stored = value as Record<string, unknown>;
  return Object.fromEntries(kinds.flatMap(({ id }) => offered(id, stored[id]) ? [[id, stored[id] as Route]] : []));
}
/** The runbook a careful SRE writes (used by the checks; never shown as an answer). */
export const soundRunbook = () => soundRules(pack) as Record<Concept, Route>;
/** The old setup, written as a runbook: the proposal on the table, every time. */
export const oldRunbook = () => replacedRules(pack) as Record<Concept, Route>;
/** A saved runbook with any missing line (a new page such as "When the alarm rings") filled from the old setup. */
export const filledRunbook = (runbook: Runbook): Record<Concept, Route> => ({ ...oldRunbook(), ...runbook });
export const ruleLabel = (kind: Concept, route: string) => pageOf(kind).options.find((entry) => entry.route === route)?.label ?? route;

/** Why a runbook line sent an item the wrong way, in the learner's words. */
export function blameOf(kind: Concept, route: string): string {
  const line: Partial<Record<Concept, Partial<Record<Route, string>>>> = {
    telemetry: { quick: "Your runbook keeps one log line, so nobody could tell which step went wrong.", slice: "Your runbook logs totals per conversation, so nobody could tell which step went wrong." },
    privacy: { quick: "Your runbook sends full chats to the trace service: card numbers left the box office.", spans: "Your runbook masks card numbers, but names still left the box office." },
    alert: { quick: "Your alarm watches API errors, spend or complaints, and wrong seats move none of them.", slice: "Your alarm averages the whole day: it never rang tonight." },
    mitigate: { quick: "Your runbook keeps the release live while you look: guests kept getting wrong seats.", replay: "Your runbook finds the cause before rolling back: guests got wrong seats meanwhile." },
    cohort: { quick: "Your runbook reads or keeps a random few: the failures never showed a pattern.", replay: "Your runbook summarizes the failures without comparing them to the rest." },
    trace: { quick: "Your runbook takes the proposed fix: the data was right, so nothing changed.", gate: "Your runbook patches the prompt on a guess, before anyone has located the fault." },
    closeout: { quick: "Your runbook closes without release checks: v10 shipped the same fault.", sli: "Your runbook tightens the alarm but leaves the release check as it was: v10 reached guests before it rang." },
  };
  return line[kind]?.[route as Route] ?? "";
}

/** A night on a runbook, judged by the pack. */
export const playRunbook = (runbook: Record<string, string>, customers: readonly DayCustomer<IncidentItem>[], limits?: DayLimits) =>
  runDay(pack, runbook, customers, limits) as DayResult<IncidentItem>;
export const normalShow = () => theatreSeats.day.normal();
export const openingNight = () => theatreSeats.day.big();

// ---- The numbers, worked out once (brief §2a) ---------------------------------------------------------------------------

/** Conversations a minute: 2,400 in the ten minutes before 19:10, 37,600 over the 175 minutes to 22:05. */
const perMinuteBefore = 240;
const perMinuteAfter = 37_600 / 175;
/** Seat tool v4's trial share (2,090 of 40,000), and how often a v4 conversation fails under prompt v9. */
const v4Share = 2_090 / 40_000;
const v4FailsPerMinute = 648 / 175;
/** The everyday rate: 0.4% of v3 conversations get a wrong seat, whatever the prompt. */
const baseRate = .004;
/** A complaint lights the house at 21:40 when nothing pages; the old night was back on v8 at 22:05. */
export const complaintAt = 160;
export const oldRollbackAt = 185;
const nightEnd = 185;

type Counts = { conversations: number; failed: number; v4: number; v4failed: number; v3: number; v3failed: number };
/** Conversations and failures between two minutes, with v9 live from 19:10 until `rollback`. */
function counts(from: number, to: number, rollback: number | null): Counts {
  const before = Math.max(0, Math.min(to, 10) - Math.max(from, 0));
  const after = Math.max(0, Math.min(to, nightEnd) - Math.max(from, 10));
  const live = Math.max(0, Math.min(to, nightEnd, rollback ?? nightEnd) - Math.max(from, 10));
  const conversations = before * perMinuteBefore + after * perMinuteAfter;
  const v4 = conversations * v4Share;
  const v3 = conversations - v4;
  const v4failed = live * v4FailsPerMinute;
  const v3failed = v3 * baseRate;
  return { conversations, failed: v4failed + v3failed, v4, v4failed, v3, v3failed };
}

export type Window = Counts & { start: number; end: number; rolledBack: boolean };
/** The board's window: from 19:10 up to the rollback or `minute`, whichever comes first (and never past 22:05). */
export function windowOf(rollback: number | null, minute: number): Window {
  const end = Math.max(10, Math.min(minute, rollback ?? nightEnd, nightEnd));
  return { ...counts(10, end, rollback), start: 10, end, rolledBack: rollback !== null && rollback <= minute };
}
/** A count as the copy says it: to the nearest 10 above 100, the nearest 100 above 1,000. */
export function about(value: number) {
  return value >= 1000 ? Math.round(value / 100) * 100 : value >= 100 ? Math.round(value / 10) * 10 : Math.round(value);
}
/** A failure rate as the table prints it ("31%", "0.4%"). */
export function rate(failed: number, conversations: number) {
  const percent = conversations ? failed / conversations * 100 : 0;
  return `${percent >= 10 ? Math.round(percent) : percent.toFixed(1)}%`;
}

export type Dimension = "tool" | "venue" | "language" | "time";
export type CohortRow = { value: string; label: string; conversations: number; failed: number };
export type Cohort = { by: Dimension; label: string; rows: readonly CohortRow[] };
/** The cohort table from 19:00 to `end`, with v9 live from 19:10 until `rollback`. Venue and language are flat. */
export function cohortsFor(end: number, rollback: number | null = null): readonly Cohort[] {
  const all = counts(0, end, rollback);
  const before = counts(0, Math.min(end, 10), rollback);
  const after = counts(10, end, rollback);
  const split = (shares: readonly (readonly [string, string, number])[]): CohortRow[] =>
    shares.map(([value, label, share]) => ({ value, label, conversations: Math.round(all.conversations * share), failed: Math.round(all.failed * share) }));
  return [
    { by: "tool", label: "Seat-tool version", rows: [
      { value: "v3", label: "Seat tool v3", conversations: Math.round(all.v3), failed: Math.round(all.v3failed) },
      { value: "v4", label: "Seat tool v4", conversations: Math.round(all.v4), failed: Math.round(all.v4failed) },
    ] },
    { by: "venue", label: "Venue", rows: split([["stifel", "Stifel Theatre", .4], ["pageant", "The Pageant", .3], ["enterprise", "Enterprise Center", .3]]) },
    { by: "language", label: "Language", rows: split([["en", "English", .72], ["es", "Spanish", .28]]) },
    { by: "time", label: "Time", rows: [
      { value: "before", label: "Before 19:10", conversations: Math.round(before.conversations), failed: Math.round(before.failed) },
      { value: "after", label: `19:10 to ${clockText(Math.max(10, Math.min(end, nightEnd)))}`, conversations: Math.round(after.conversations), failed: Math.round(after.failed) },
    ] },
  ];
}
/** The whole sold-out night's table (40,000 conversations, about 800 failed). */
export const cohorts = cohortsFor(nightEnd);
export const cohortOf = (by: Dimension, table: readonly Cohort[] = cohorts) => table.find((cohort) => cohort.by === by)!;
/** The cohort that stands out in a dimension: one whose rate is at least five times another's. */
export function standsOut(by: Dimension, table: readonly Cohort[] = cohorts) {
  const rates = cohortOf(by, table).rows.map((row) => ({ ...row, share: row.conversations ? row.failed / row.conversations : 0 }));
  const top = rates.reduce((best, row) => row.share > best.share ? row : best);
  const low = Math.min(...rates.map(({ share }) => share));
  return top.share >= low * 5 && top.share > .1 ? top : null;
}

// ---- The house ----------------------------------------------------------------------------------------------------------

export type Seat = {
  index: number; row: number; col: number;
  tool: "v3" | "v4"; venue: "stifel" | "pageant" | "enterprise"; language: "en" | "es"; time: "before" | "after";
  /** Minutes after 19:00 when the conversation happened. */
  minute: number;
  /** Fails while prompt v9 is live (a seat tool v4 conversation). */
  v4fail: boolean;
  /** Fails whatever the release (the everyday 0.4%). */
  baseFail: boolean;
  /** Its place in a random draw of traces (the first 40 hold no failure). */
  rank: number;
};

export const rows = 16;
export const seatsPerRow = 25;
/** The house as the room shows it: 400 seats, a random 1 in 100 of the night's conversations. 21 are seat tool v4
 *  conversations (about the trial's 1 in 20), 7 of them failing under v9 (about a third) at minutes spread over the
 *  night; 2 v3 seats fail at the everyday rate; 24 come before 19:10. */
export const house: readonly Seat[] = (() => {
  let state = 1910;
  const random = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
  const order = (count: number) => {
    const list = Array.from({ length: count }, (_, index) => index);
    for (let index = count - 1; index > 0; index -= 1) { const pick = Math.floor(random() * (index + 1)); [list[index], list[pick]] = [list[pick], list[index]]; }
    return list;
  };
  const total = rows * seatsPerRow;
  const shuffled = order(total);
  const failMinutes = [16, 33, 58, 79, 104, 138, 171];
  const baseMinutes = [27, 150];
  const v4 = new Set(shuffled.slice(0, 21));
  const v4fail = new Map(shuffled.slice(0, 7).map((index, at) => [index, failMinutes[at]]));
  const base = new Map(shuffled.slice(21, 23).map((index, at) => [index, baseMinutes[at]]));
  const before = new Set(shuffled.slice(23, 47));
  const seats = Array.from({ length: total }, (_, index): Seat => {
    const venueDraw = random();
    const languageDraw = random();
    const drawn = Math.floor(random() * 175);
    const minute = v4fail.get(index) ?? base.get(index) ?? (before.has(index) ? Math.floor(drawn / 17.5) : 10 + drawn);
    return {
      index, row: Math.floor(index / seatsPerRow), col: index % seatsPerRow,
      tool: v4.has(index) ? "v4" : "v3", venue: venueDraw < .4 ? "stifel" : venueDraw < .7 ? "pageant" : "enterprise",
      language: languageDraw < .72 ? "en" : "es", time: minute < 10 ? "before" : "after", minute,
      v4fail: v4fail.has(index), baseFail: base.has(index), rank: 0,
    };
  });
  // A random draw of traces: the failing seats come late in it, so 20 random traces (or a random 1%) hold none of them.
  const draw = order(total);
  const failing = draw.filter((index) => seats[index].v4fail || seats[index].baseFail);
  const rest = draw.filter((index) => !seats[index].v4fail && !seats[index].baseFail);
  [...rest.slice(0, 40), ...failing, ...rest.slice(40)].forEach((index, rank) => { seats[index].rank = rank; });
  return seats;
})();

// ---- What the room shows ----------------------------------------------------------------------------------------------

export type Slice = { by: Dimension; value: string } | { by: "random"; count: number };
export type Screen =
  | { mode: "idle" }
  | { mode: "log" }
  | { mode: "spans"; cards: boolean }
  | { mode: "burn"; paged: number | null; back: number | null; daily?: boolean }
  | { mode: "cohort"; slice: Slice | null; end: number; rollback: number | null }
  | { mode: "summary" }
  | { mode: "waterfall"; row: string; verdict: "isolated" | "unchanged" | "patched" | "open" | "harness"; harness?: boolean }
  | { mode: "gate"; v10: "held" | "shipped" };

export type HouseView = {
  /** Minutes after 19:00 (999: a month later, when v10 ships or is held). */
  clock: number;
  /** When the house lit up: the page, or the complaint when nothing paged. null while nobody is looking. */
  litFrom: number | null;
  /** When the seat alarm paged Marcus, if it did. */
  paged: number | null;
  /** When v8 came back, ending the wrong seats. */
  rollback: number | null;
  slice: Slice | null;
  /** Times card numbers or names reached the trace service. */
  exposed: number;
  traced: boolean | null;
  /** Whether a replay has located the fault (null: no trace item yet). */
  located: boolean | null;
  v10: "held" | "shipped" | null;
  screen: Screen;
  /** The ON-CALL lamp. */
  alarm: boolean;
  /** The latest move; `id` changes with each. */
  latest: { id: number; harm: boolean; kind: Concept } | null;
};

export const emptyView = (): HouseView => ({ clock: -30, litFrom: null, paged: null, rollback: null, slice: null, exposed: 0, traced: null, located: null, v10: null, screen: { mode: "idle" }, alarm: false, latest: null });
export type Decided = { item: IncidentItem; route: string; correct: boolean };
export const decidedOf = (steps: readonly DayStep<IncidentItem>[]): Decided[] =>
  steps.map((step) => ({ item: step.actions[0].item as IncidentItem, route: step.actions[0].route, correct: step.actions[0].correct }));

/** Which prompt is live at a minute of the night. */
export const promptAt = (view: Pick<HouseView, "rollback">, minute: number): "v8" | "v9" =>
  minute < 10 || minute >= 999 || (view.rollback !== null && minute >= view.rollback) ? "v8" : "v9";

/** What the room shows after a run of decisions, in order. */
export function boardOf(decided: readonly Decided[]): HouseView {
  const view = emptyView();
  let paged: number | null = null;
  let complained = false;
  // The rollback the first "when the alarm rings" item decided; without one, 36 minutes after the page (or the old 22:05).
  let mitigated: number | null = null;
  const rollbackNow = () => mitigated ?? (paged !== null ? paged + 36 : complained ? oldRollbackAt : null);
  let id = 0;
  for (const { item, route, correct } of decided) {
    let clock = item.minute;
    switch (item.kind) {
      case "telemetry": view.traced = correct; view.screen = correct ? { mode: "spans", cards: view.exposed > 0 } : { mode: "log" }; break;
      case "privacy": if (!correct) view.exposed += 1; view.screen = { mode: "spans", cards: view.exposed > 0 }; break;
      case "alert":
        if (correct) { paged = Math.min(paged ?? Infinity, pageMinute(item.minute)); clock = Math.max(clock, paged); } else complained = true;
        view.screen = { mode: "burn", paged, back: mitigated, ...(!correct && route === "slice" ? { daily: true } : {}) };
        break;
      case "mitigate": {
        // A night with no alarm item yet keeps the alarm from the first night: paged at 19:49.
        if (paged === null && !complained) paged = pageMinute(0);
        const at = paged !== null ? Math.max(item.minute, paged) : complaintAt;
        clock = at;
        const back = correct ? at + 2 : route === "quick" && item.variant === "keep-live" ? at + 60 : route === "replay" ? at + (item.variant === "rollback" ? 40 : 80) : oldRollbackAt;
        if (mitigated === null) mitigated = Math.min(oldRollbackAt, back);
        view.screen = { mode: "burn", paged, back: mitigated };
        break;
      }
      case "cohort":
        view.slice = correct ? { by: "tool", value: "v4" }
          : route !== "quick" ? null
            : item.variant === "venue" ? { by: "venue", value: "stifel" } : { by: "random", count: item.variant === "keep" ? 4 : 20 };
        view.screen = route === "replay" && !correct ? { mode: "summary" }
          : { mode: "cohort", slice: view.slice, end: Math.max(10, Math.min(Math.max(clock, view.clock), rollbackNow() ?? nightEnd, nightEnd)), rollback: rollbackNow() };
        break;
      case "trace":
        // Row C (the harness) is an everyday failure: it says nothing about v9, so it never locates tonight's fault.
        if (item.variant === "harness") {
          view.screen = { mode: "waterfall", row: item.row ?? "C", harness: true, verdict: correct ? "harness" : route === "quick" ? "unchanged" : "patched" };
          break;
        }
        view.located = !!view.located || correct;
        view.screen = { mode: "waterfall", row: item.row ?? "K", verdict: correct ? "isolated" : route === "quick" ? "unchanged" : route === "gate" ? "patched" : "open" };
        break;
      case "closeout": {
        const rollback = rollbackNow();
        if (item.minute < 999 && rollback !== null) clock = Math.max(clock, rollback);
        // Half a close-out (tonight's conversations in the check, nothing else) still holds v10 at the release check.
        const held = correct || (item.variant === "partial" && route === "quick");
        view.v10 = view.v10 === "shipped" || !held ? "shipped" : "held";
        view.screen = { mode: "gate", v10: view.v10 };
        break;
      }
    }
    view.clock = Math.max(view.clock, clock);
    id += 1;
    view.latest = { id, harm: !correct, kind: item.kind };
  }
  view.paged = paged;
  view.litFrom = paged ?? (complained ? complaintAt : null);
  view.rollback = rollbackNow();
  view.alarm = paged !== null && view.clock >= paged && view.clock < 999;
  if (view.clock >= 999 && view.v10 === "shipped") view.alarm = true;
  return view;
}

export type SeatLook = "dark" | "ok" | "wrong" | "dim";
export function seatLook(seat: Seat, view: HouseView): SeatLook {
  const later = view.clock >= 999;
  const happened = later || seat.minute <= view.clock;
  const fault = later ? view.v10 === "shipped" : promptAt(view, seat.minute) === "v9";
  const wrong = seat.baseFail ? happened : seat.v4fail && happened && fault;
  const outcome: SeatLook = wrong ? "wrong" : "ok";
  if (later) return outcome;
  if (view.slice) {
    const inside = view.slice.by === "random" ? seat.rank < view.slice.count : seat[view.slice.by] === view.slice.value;
    return inside && happened ? outcome : "dim";
  }
  return view.litFrom !== null && view.clock >= view.litFrom && happened ? outcome : "dark";
}
/** Every seat's look, one character each ("." dark, "o" right, "x" wrong, "-" dimmed), for the room and the chart. */
export const houseLooks = (view: HouseView) => house.map((seat) => ({ dark: ".", ok: "o", wrong: "x", dim: "-" } as const)[seatLook(seat, view)]).join("");

export function clockText(minute: number) {
  return minute >= 999 ? "A month later" : minute < -29 ? "Before the doors" : `${19 + Math.floor(minute / 60)}:${String(((minute % 60) + 60) % 60).padStart(2, "0")}`;
}

/** The replayed trace as a waterfall: each bar says where it came from (spans carry no content under Metadata only; the
 *  seat tool's answer is the harness's seat log, the reply is the box office's chat transcript). */
export function traceSpans(row: string, harness = false) {
  return [
    { label: "conversation", source: "span", detail: "one trace", start: 0, end: 100, tone: "root" },
    { label: "model request 1", source: "span", detail: "1,840 input tokens (1,600 from cache) · 96 out", start: 2, end: 30, tone: "model" },
    harness ? { label: "seat tool v3", source: "span", detail: `12 ms · seat log: row ${row}, not accessible`, start: 32, end: 44, tone: "tool" }
      : { label: "seat tool v4", source: "span", detail: `14 ms · seat log: row ${row}, not accessible`, start: 32, end: 46, tone: "tool" },
    harness ? { label: "passed to the agent", source: "harness", detail: "cut at 200 characters, before “not accessible”", start: 44, end: 52, tone: "bad" }
      : { label: "passed to the agent", source: "harness", detail: "as the seat tool sent it", start: 46, end: 52, tone: "harness" },
    { label: "model request 2", source: "span", detail: `chat transcript: “Row ${row} is accessible”`, start: 54, end: 96, tone: "bad" },
  ] as const;
}

/** Wrong seats while v9 was live, as the copy counts them ("about 190"). */
export const wrongSeats = (view: Pick<HouseView, "rollback">) => about(windowOf(view.rollback, nightEnd).failed);

/** How a night went, as the ending tells it. */
export function nightReport(view: HouseView) {
  return {
    paged: view.paged !== null ? `Paged at ${clockText(view.paged)}` : view.litFrom === complaintAt ? "Dark until the 21:40 complaint" : "Nothing paged",
    back: view.rollback !== null ? clockText(view.rollback) : "Still on v9",
    wrong: `about ${wrongSeats(view).toLocaleString("en-US")}`,
    slice: !view.slice ? "Not compared" : view.slice.by === "random" ? `${view.slice.count} random traces: nothing stands out` : view.slice.by === "tool" ? "v4 conversations stand out: about a third fail" : "One venue: nothing stands out",
    replay: view.located ? "Prompt v9 misreads v4's answer" : "Not located",
    v10: view.v10 === "held" ? "v10 held at the release check" : view.v10 === "shipped" ? "v10 shipped the same fault" : "v10 not reached",
    cards: view.exposed ? "Card numbers or names sent out" : "No card numbers or names",
  };
}

/** One line for the opening night's running log: the consequence's first sentence. */
export const nightLine = (text: string) => text.split(/(?<=[.!?])\s/)[0];

// ---- The older panel (?work=panel) -------------------------------------------------------------------------------------

export type Move = { route: Route; label: string; hint: string };
/** The answers on offer for an item, as the older panel lists them. */
export const moves = (item: IncidentItem): Move[] => answersOf(item).map(({ route, label, detail }) => ({ route, label, hint: detail }));
export const moveLabel = (item: IncidentItem, route: string) => moves(item).find((move) => move.route === route)?.label ?? route;
/** The runbook's options for a kind, as the older panel lists them. */
export const ruleOptions = (kind: Concept): Move[] => pageOf(kind).options.map(({ route, label, detail }) => ({ route, label, hint: detail }));

export { itemFor };
export type { Concept, IncidentItem, Route };
