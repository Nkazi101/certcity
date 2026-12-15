"use client";

// Northline's service handoff as a handover binder (lib/missions/handover-binder.ts; the pack is
// lib/missions/packs/handover-binder.ts), in the conversation box over the room (lib/scene/binder-room.ts).
//   The last afternoon: Priya's incident is live. Whoever raised a thing at the handover desk says what landed; the box
//     holds what's true right now; one move each, from three. The three incident kinds run on the red ten-minute clock;
//     the rest leave Devon follow-up when they go wrong. Priya walks to the thing being worked and works it.
//   The binder opens once the afternoons have brought every kind of trouble. One page per kind, each one of three moves
//     written down for Devon. The first visit runs the old handoff on a normal evening first; a later visit opens every
//     page blank, so a replay is decided again (a page Devon's night sent you back to keeps your move).
//   Devon's night: r23, W-31, thirty things worked from the binder alone, beside the old handoff. Before it runs you
//     predict how often the old handoff leaves residents at the door.
// Design: research/mission-briefs/handover-binder.md.
import { useSetupDraft } from "./use-activity-draft";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { answersOf, afternoon, evidenceOf, eventFor, handoverBinder as pack, night, nightPlan, papersOf, questions, sideAgent, stage as stageName, upper, workerOf } from "../lib/missions/packs/handover-binder";
import type { Concept, Event, Route } from "../lib/missions/packs/handover-binder";
import {
  afterMove, arrive, binderComplete, binderRules, clockLimit, clockOf, devonsNight, firstTenMinutes, normalEvening,
  oldBinder, pageIndex, pageLine, pageOf, pages, playBinder, rulesToBinder, sceneOfDay, startingDesk, tabsAfter,
} from "../lib/missions/handover-binder";
import type { Binder, BinderScene, DeskState } from "../lib/missions/handover-binder";
import { heldDay } from "../lib/missions/storage";
import type { MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { MissionHeader, heldOn, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope } from "./glossary/peek";
import { MissionBriefing, useBriefing } from "./missions/briefing";
import styles from "./handover-binder-desk.module.css";
import { arranged } from "../lib/missions/arrange";
import { TalkHand } from "./missions/talk-hand";
import type { HandDone, HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, RunLine } from "./missions/plan-layouts";
import { dayLines, groupIssues } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";

type Stage = "afternoon" | "binder" | "night";
const stageOrder = ["afternoon", "binder", "night"] as const;
const anyPack = pack as unknown as AnyPack;
const reaction = (scene: BinderScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, binder: scene });
const kinds = pages.map(({ kind }) => kind);

export function HandoverBinderDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page Devon's night sent you back to rewrite, so the binder opens on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, saveSetup } = useMissionData(anyPack);
  const counted = shifts ? completedShifts(shifts).length : 0;
  // The binder opens once every kind of trouble has landed on the desk (any afternoon, practice too): no page asks
  // about something the learner hasn't met.
  const allMet = useMemo(() => { const met = shifts ? metKinds(shifts) : new Set<string>(); return kinds.every((kind) => met.has(kind)); }, [shifts]);
  // An older binder's page whose move this binder no longer offers loads blank (rulesToBinder), so it is written again.
  const binder = useMemo(() => rulesToBinder(state?.rules as Record<string, string> | undefined), [state]);
  const written = !!state && binderComplete(state.rules as Record<string, string>);
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, allMet || written ? counted : 0, written, !!held, stageOrder);
  const story = useMemo(() => storyFor(counted, allMet || written), [counted, allMet, written]);
  // Moving between stages from the menu drops the page the night sent you back to.
  const go = useCallback((next: Stage) => { setPageFocus(null); setStage(next); }, [setStage]);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Binder, run?: MissionRun) => saveSetup("", binderRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { afternoon: true, binder: allMet || written, night: written };
  const tabs: readonly (readonly [Stage, string, string])[] = [
    ["afternoon", "The last afternoon", "Open"], ["binder", "The binder", `Once the afternoons have brought all ${kinds.length} kinds of trouble`], ["night", "Devon's night", "After the binder is written"],
  ];
  const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => go(id as Stage) };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="binder-title" data-shift-panel={pack.id} data-dock="talk">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="binder-title"
      tabs={tabs} stage={stage} open={open} onStage={go} onClose={onClose} closeLabel="Close the handover desk" label="Handover stages" />
    {stage === "afternoon" && <TalkHand<Event> pack={anyPack} story={story} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
      first={!counted && !written} stages={nav} onClose={onClose} onNext={() => go("binder")} currentGuide={currentGuide} />}
    {stage === "binder" && <TalkBinder initial={binder} configured={written} save={save} onScene={onScene} onNight={() => go("night")} footer={progress?.(null)}
      stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
    {stage === "night" && written && <TalkNight binder={binder} heldOnDate={held?.date ?? null} save={(run) => save(binder, run)} onScene={onScene}
      onBinder={(page) => { setPageFocus(page ?? null); setStage("binder"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
  </section></GlossaryScope>;
}

// ---- Stage 1: the last afternoon --------------------------------------------------------------------------------------
// What this mission keeps of its own (research/mission-map.md): the incident moves carry their minutes on a red clock,
// the rest leave Devon follow-up, and the right move depends on the facts in the box, not on the kind of thing.

/** Where to look, then the principle. Hint 2 never uses an answer's words; a counter shares its kind's hints. */
const hints: Record<Concept, readonly [string, string]> = {
  alert: ["Read the box's “In charge” line, then ask who each move leaves in charge a minute from now.",
    "An incident needs one accountable owner before anything else. Once it has one, the next job is the cause."],
  stranded: ["Read what these residents came to do, and what still works while saving is down.",
    "Inside ten minutes each resident needs someone, or something, that can actually do what they came for. A notice or a promise for later isn't that."],
  denied: ["Compare the box's two facts: what changed, and what the agent asks for now against before.",
    "When the request is the same and the answer changed, look at what it's allowed to do. When the request changed, look at what made it."],
  packet: ["Picture Devon at midnight with only this packet. Can he replay the failure, test a change, and reach someone who'll answer?",
    "A handoff is complete when the next shift can reproduce, verify and escalate without anyone from this shift."],
  evidence: ["Read what each helper actually read, and what nobody read.",
    "A reader should be able to check every claim and see every gap. Work that depends on a gap waits until someone closes it."],
  import: ["Look at what the failed stage left behind, and at its last line.",
    "Never run finished work twice or write over a stage's leftovers, and fix whatever stopped it before any restart."],
  prompt: ["Read the instruction line, then look at which answers went wrong and what they have in common.",
    "Uneven answers usually mean the instructions leave the shape unsaid. Facts missing from a tool's result are the tool's problem, not the wording's."],
  procedure: ["Count the places the steps would live under each move, and who could switch each part off.",
    "Steps every repo should follow come from one versioned source each repo loads by itself. A rule nobody may switch off sits where only the platform team sets things."],
  findings: ["Compare what each report is about: the API call, the input file, the words, the line of code, and what actually goes wrong.",
    "Two reports describe one bug only when one request fails in one way. Titles and code locations don't decide it."],
  config: ["Ask who is there to approve anything, and what else the run could reach.",
    "With nobody watching, pre-approve only the job's own command, so anything else that needs approval is refused. With a person at hand and a change that can't be undone, read what Claude intends before anything is edited."],
  accountability: ["Ask who could explain a change that broke at night, and whether they really read it.",
    "Someone has to answer for each change, and they can only answer for what they could read properly."],
};

/** The rule behind the usual right move on each kind, in Priya's words (she explains every result). */
const rules: Record<Concept, string> = {
  alert: "Page on-call first: one named person in charge within a minute, who then decides on a rollback or a dashboard post. That's the escalation path.",
  stranded: "With saving down, a person takes each request by hand. That's the fallback route, and nothing gets filed twice.",
  denied: "Same request, now refused: what changed is what its account may do. Compare that, and give back only what it lost.",
  packet: "A packet the next shift can act on: what's running (release, model ID, instructions version), a replay file, the test set to rerun before any change, and who's on call.",
  evidence: "Each finding with its source, and the gap written down, so the reader knows what's been checked and what hasn't.",
  import: "Resume at the failed stage after clearing its partial rows: finished work isn't redone, and nothing is written twice.",
  prompt: "Say what every answer must contain and how long it can be, without forcing one reply onto questions that really differ.",
  procedure: "One plugin every repo installs: the Skill inside it loads the same review steps for every team, kept in one place.",
  findings: "The same API call, broken by the same input in the same way, is one finding, whatever the wording or the line of code.",
  config: "A run with nobody watching: dontAsk, with one allow rule for the job's own command. Anything else that would need approval is refused; reads still run. bypassPermissions belongs only in an isolated sandbox.",
  accountability: "A named person reads and approves each change Claude writes, and answers for it.",
};
/** The rule on a counter, whose facts make the usual move wrong. */
function ruleOf(concept: string, event?: Event): string | undefined {
  const i = event?.incident ?? afternoon;
  const s = event?.agent ?? sideAgent;
  switch (event?.twist) {
    case "owned": return `Mo already had ${s.worker}. A second page adds nothing; what's missing is the cause, so look at what ${s.release} changed.`;
    case "reads": return `Reading still worked, so ${i.worker} could answer these itself, and staff stayed free for the requests that need saving.`;
    case "line": return `This time ${s.worker}'s account hadn't changed, but where it asked to save had. The instruction line made the request, so fix the line.`;
    case "has-all": return "The packet already had what's running, the replay and the tests. What it lacked was a person who answers tonight.";
    case "depends": return "Writing the gap down wasn't enough: a one-way change at 19:00 depended on collection P2, so someone had to read it first.";
    case "disk": return "The importer stopped on a full disk. Find out why a stage stopped before restarting it, or it stops again.";
    case "tool": return "The line already said what an answer holds. The missing days came from the street lookup, so check what the tool returned.";
    case "central": return "A rule no team may switch off goes in managed settings, which teams can't change. The review steps still ship as the plugin.";
    case "two-failures": return "Same call and input, but two different failures: a price below zero and an email sent twice. Two bugs, two fixes.";
    case "plan": return "Devon is at the keyboard and the change can't be undone. Plan mode lets him read Claude's plan before any edit runs.";
    case "rubber-stamp": return "A name means nothing if nobody could read the change. Keep each one small enough to review properly.";
    default: return rules[concept as Concept];
  }
}

/** What to look for on each kind, for the day's recap beside the exam questions (never the rule). */
const clues: Record<Concept, string> = {
  alert: "Who is in charge right now, and who each move puts in charge.",
  stranded: "What the residents came to do, and what still works.",
  denied: "What the agent asks for now, against before the update.",
  packet: "Whether Devon could replay, test and escalate with nobody to ask.",
  evidence: "What each helper read, and what nobody read.",
  import: "What the failed stage left behind, and why it stopped.",
  prompt: "What the instruction line says, and which answers went wrong.",
  procedure: "How many copies of the steps each move leaves, and who can switch them off.",
  findings: "The API call, the failing input and what goes wrong in each report.",
  config: "Who is there to approve anything, and what the run could reach.",
  accountability: "Who really read each change before it merged.",
};
const practise: Record<Concept, string> = {
  alert: "an alarm nobody has picked up", stranded: "residents who can't get through", denied: "saves refused after an update", packet: "the packet for the next shift",
  evidence: "the Claude helpers' reports", import: "a half-written import", prompt: "an agent whose answers vary", procedure: "review steps for two repos",
  findings: "reports that may be one bug", config: "a run nobody watches", accountability: "changes Claude wrote",
};
// Pre-December code → December 7, 2026 code (research/mission-briefs/handover-binder.md §1, "## December crosswalk").
// 7.2 splits: findings (dedupe) is Dec 1.4 and accountability is Dec 7.3, so both are mapped per concept.
const december = { "1.2": "3.8", "1.4": "1.4", "1.5": "3.8", "2.2": "2.2", "2.5": "7.1", "4.4": "4.5", "6.4": "6.3", "6.5": "6.3", "7.1": "7.2", "7.2": "7.3" } as const;
const decemberByConcept = { findings: "1.4", accountability: "7.3" } as const;
/** The rule in the day's recap and the skill cards: one sentence true of the usual item and its counter alike, since a day
 *  can bring either (the plain `rules` would contradict a counter the learner just got right). */
const recapRules: Record<Concept, string> = {
  alert: "One named owner first: page on-call unless someone already has it, then find the cause before undoing anything.",
  stranded: "Within ten minutes each resident needs something that does what they came for: a person for saves, the agent for look-ups.",
  denied: "Compare what the agent asks for with what it may do: same request, check its account; changed request, fix its instructions.",
  packet: "A packet the next shift can act on: what's running, a replay file, the test set, and a named person to call.",
  evidence: "Each finding with its source and the gap written down; if tonight's work depends on the gap, someone reads it first.",
  import: "Find out why a stage stopped, then clear its partial rows and resume there: nothing finished runs twice.",
  prompt: "Say what every answer holds and how long it can be; when a fact is missing, check what the tool returned.",
  procedure: "The review steps ship as one plugin every repo installs; a rule no team may switch off goes in managed settings.",
  findings: "Same API call, same input, same failure: one bug. Two failures from one input are two.",
  config: "Nobody watching: dontAsk with one allow rule, so anything else needing approval is refused. A person at the keyboard and a change that can't be undone: plan mode.",
  accountability: "A named person reads and approves each change Claude writes, and changes stay small enough to read.",
};
const skillCopy = { december, decemberByConcept, practise, rule: (concept: string) => recapRules[concept as Concept] };

/** Why a miss went wrong, about this item and the answer picked, in Priya's words. Built from the item's own names. */
function missNoteOf(event: Event, route: Route): string | undefined {
  const i = event.incident;
  const s = event.agent ?? sideAgent;
  const [a, b] = i.same;
  const first = i.reports.find(({ id }) => id === a)!;
  const third = i.reports.find(({ id }) => id !== a && id !== b)!;
  switch (event.twist) {
    case "owned":
      if (route === "person") return `Mo has had ${s.worker} since ${s.pagedAt}. Another page doesn't move it on: the cause is what's missing, and ${s.release}'s change is where to look.`;
      if (route === "pile") return `Mo is already in charge of ${s.worker}. Logs in every inbox won't find the cause; what ${s.release} changed will.`;
      return undefined;
    case "reads":
      if (route === "person") return `They only wanted to read their bin day, and reading still works. ${i.worker} could answer them in a minute and leave staff for saves.`;
      if (route === "defer") return `They only wanted to read their bin day, and reading still works. ${i.worker} could answer them now instead of sending them home.`;
      return undefined;
    case "line":
      if (route === "trace") return `${s.worker}'s account hasn't changed since ${s.previous}; where it asks to save has. Its instruction line now says the archive, so fix the line.`;
      if (route === "pile") return `Writing anywhere hides the real change: ${s.worker} asks to save in /archive because its instruction line says so. Fix the line, not the account.`;
      return undefined;
    case "has-all":
      if (route === "defer") return "I'm off this project at 18:00, so my mobile is the wrong number. The packet needs whoever's on call tonight, by name.";
      if (route === "announce") return `${s.worker}'s packet already has the release, the replay and the tests. Screenshots don't answer at midnight; name who Devon pages.`;
      return undefined;
    case "depends":
      if (route === "trace") return "Writing down that P2 wasn't read is right as a rule, but Devon's 19:00 change is to P2. Someone has to read it before then.";
      if (route === "redo") return "A rerun tonight lands after Devon's one-way change at 19:00. Someone has to read P2 before then.";
      return undefined;
    case "disk":
      if (route === "pin") return "Clearing and resuming is the right restart, but its last line says the records disk is full. Resume before freeing space and it stops again.";
      if (route === "defer") return "The backup throws away validate's saved result, and the disk is still full. Find out why it stopped first.";
      return undefined;
    case "tool":
      if (route === "pin") return "The line already asks for the day. The four without one are all March streets, so the street lookup is where the day went missing.";
      if (route === "redo") return "A bigger model can't invent a day the lookup never gave it. The four without a day are all March streets: check what the lookup sends back.";
      return undefined;
    case "central":
      if (route === "pin") return "A plugin a team turned on itself can be switched off, hooks and all. Security's rule belongs in managed settings, which teams can't change.";
      if (route === "trace") return "A line in each repo's own settings is still a switch each team can flip. A rule nobody may switch off belongs in managed settings.";
      return undefined;
    case "two-failures":
      if (route === "trace") return "Same call and input, but a price below zero and an email sent twice are two different failures. Merged, one of them never gets fixed.";
      if (route === "person") return "Grouping by input file merges them, but a price below zero and an email sent twice need two different fixes.";
      return undefined;
    case "plan":
      if (route === "pin") return "Pre-approving is for runs with nobody there. Devon is at the keyboard and the change can't be undone, so he should read Claude's plan before any edit.";
      if (route === "announce") return "Letting edits through as they come gives Devon nothing to read before a one-way change runs. Plan mode shows him the plan first.";
      return undefined;
    case "rubber-stamp":
      if (route === "person") return "Sam's name is already on all 41. Nobody reads 2,000 lines in under half a minute: cap the size so a name means a reading.";
      if (route === "defer") return "Handing approvals to the Claude reviewer leaves nobody answerable at all. Keep changes small enough that Sam really reads them.";
      return undefined;
    default: break;
  }
  switch (event.kind) {
    case "alert":
      if (route === "announce") return "A dashboard post tells everyone and puts nobody in charge. Paging on-call gets one named person on it in a minute, and they decide what comes next.";
      if (route === "redo") return `Rolling back is a decision for whoever's in charge, and nobody was. ${i.release} had changed the records one way, which on-call would have weighed first.`;
      if (route === "trace") return "The cause comes second. With nobody in charge, a lead has nobody to act on it: get one named person on it first.";
      return undefined;
    case "stranded":
      if (route === "pile") return "Holding them leaves every resident with nobody until saving returns, and each retry gets filed. A person taking the request by hand serves them now, once.";
      if (route === "announce") return "A message saying we know doesn't take a single request. With saving down, a person writing each request by hand is what gets them seen.";
      if (route === "pin") return `They came to ${event.residents?.need ?? "save something"}, and ${i.worker} can't save either. Only a person writing it down takes their request now.`;
      return undefined;
    case "denied":
      if (route === "redo") return `${i.worker} asks to save exactly as under ${i.previous}, so the instruction line isn't it. ${i.release} also changed the account its tools run as: compare that.`;
      if (route === "announce") return "More logs of the same refusal don't say why. The request didn't change and the account did, so compare the account in both releases.";
      if (route === "pin") return `${i.worker} asks to save exactly where it did under ${i.previous}, so the folder isn't it. ${i.release} changed the account its tools run as: compare that.`;
      return undefined;
    case "packet":
      if (route === "trace") return `Release and replay let Devon fix tonight's bug, but ${i.next} ships tonight too. Without the ${i.evals}-request test set, nobody can tell what it breaks.`;
      if (route === "announce") return "Devon can't replay a screenshot, and it doesn't say which release, model or instructions are running.";
      if (route === "person") return "Mo answers the pager, but with nothing to replay or test, Devon can't check a fix himself. The packet needs what's running, the replay and the tests too.";
      return undefined;
    case "evidence":
      if (route === "announce") return `A score can't be checked, and it hides that ${i.gap} was never read. Name where each finding came from, and write the gap down.`;
      if (route === "defer") return `“Records fine” only covers ${i.checked}. An agreed summary drops the fact that ${i.gap} wasn't read.`;
      if (route === "pile") return `Two full transcripts bury the findings, and nothing in them says ${i.gap} was never read. Each finding with its source, and the gap, is what Devon can check.`;
      return undefined;
    case "import":
      if (route === "redo") return `${upper(stageName(i.done))} finished and saved its result; starting from the top runs it again. Clear ${stageName(i.failed)}'s partial rows and resume there.`;
      if (route === "pile") return `Resuming without clearing writes over the ${i.rows} partial rows. --discard-partial clears them first.`;
      if (route === "trace") return `The disk has room, and the records server it lost is back. Nothing to fix first: clear ${stageName(i.failed)}'s partial rows and resume there.`;
      return undefined;
    case "prompt":
      if (route === "pile") return "One template fits bin days and nothing else, and residents also ask about missed pickups and bulky waste. Say what an answer holds instead.";
      if (route === "defer") return "“Be consistent” doesn't say consistent how. The line has to say what an answer holds and how long it can be.";
      if (route === "trace") return "The lookup returned a day for all five. The line never says what an answer holds, so lengths still run from 12 to 240 words.";
      return undefined;
    case "procedure":
      if (route === "redo") return "A copy is one more version to keep in step, and the two today already disagree. One plugin, installed by both repos, keeps one source.";
      if (route === "announce") return "Claude Code doesn't read a wiki page by itself, and the wiki copy is already out of date. A plugin loads the same steps in every repo.";
      if (route === "defer") return "Personal copies drift, one per reviewer, and a repo gets nothing it can load. One plugin both repos install keeps one source.";
      return undefined;
    case "findings":
      if (route === "defer") return `${a} and ${b} have different titles but the same call and the same failing input: one bug. Titles describe; the call and the input identify.`;
      if (route === "pin") return event.variant === 1
        ? `${a} and ${b} break the same call with the same input file: one bug. Filed apart, the ${first.contract} owner fixes it twice.`
        : `One bug can fail in two places in the code. ${a} and ${b} break the same call with the same input file, so they're one bug for one owner.`;
      if (route === "announce") return `All three are rated “high”, so severity lumps ${third.id} in with the others. The call and the failing input say which reports are one bug.`;
      return undefined;
    case "config":
      if (route === "pile") return "bypassPermissions turns off every check on a server that also holds the production deploy key. It's only for an isolated sandbox.";
      if (route === "defer") return "With no mode set, a claude -p run stops at any call that needs approval, and nobody's there to give it. dontAsk plus one allow rule lets the test command run.";
      if (route === "trace") return "Allowing every shell command lets the night run do anything a shell can, on a server with the production deploy key. Allow only the test command.";
      return undefined;
    case "accountability":
      if (route === "defer") return "An AI reviewer can catch bugs, but it can't answer for a change. A named person has to read and approve each one.";
      if (route === "announce") return "A tag says where a change came from, not who checked it. Each one needs a person who read it and answers for it.";
      if (route === "pin") return "Small changes are easier to read, but size alone makes nobody answerable. Each change needs a named person who reads and approves it.";
      return undefined;
  }
}

/** The object in the room each kind is worked at, for the result's "watch" line. */
const watchOf: Record<Concept, string> = {
  alert: "Watch the red clock run to your move's minutes, and the beacon on top of it.",
  stranded: "Watch the residents' door and the STAFFED QUEUE sign over it.",
  denied: "Watch the agent cabinet's lamp, and the red clock.",
  packet: "Watch the binder on the desk: the page shows what your move wrote.",
  evidence: "Watch the binder on the desk: the page shows what your move wrote.",
  import: "Watch the import tray on the desk.",
  prompt: "Watch the five answer lamps on the agent cabinet.",
  procedure: "Watch the binder on the desk: the page shows what your move wrote.",
  findings: "Watch the findings spike: one ticket per bug.",
  config: "Watch the build server's lamp, beside the agent cabinet.",
  accountability: "Watch the sign-off tray on the desk.",
};

/** A detail's first letter in capitals, except a name that is lower case on purpose (r17, /requests, dontAsk, importer). */
const capital = (text: string) => /^(?:[a-z]\d|\/|dontAsk|bypassPermissions|importer|resume|discard)/.test(text) ? text : upper(text);

/** The follow-up a day's moves owe so far: the same minutes the day's record sums (its callbackMinutes). */
const owedOf = (done: readonly HandDone<Event>[]) => done.reduce((sum, { item, route }) => sum + pack.consequence(item, route as Route).minutes, 0);

/** The room by hand: every move on W-19's afternoon so far left its mark; the thing in front of you has arrived; Priya
 *  works it. A counter is about another agent or team, so its mark shows only while its result is read: it never rings
 *  W-19's alarm again or undoes a fix the afternoon already made. */
function handScene({ done, current, reviewing, base }: { done: readonly HandDone<Event>[]; current: { item: Event } | null; reviewing: boolean; base: number }): BinderScene {
  let desk: DeskState = startingDesk();
  done.forEach(({ item, route }, at) => {
    if (item.twist && !(reviewing && at === done.length - 1)) return;
    desk = afterMove(arrive(desk, item), item, route);
  });
  if (current && !reviewing) desk = arrive(desk, current.item);
  const last = done.at(-1) ?? null;
  const item = current?.item ?? last?.item ?? null;
  return {
    ...desk, token: base + done.length * 2 + Number(!!current && !reviewing), mode: "afternoon", worker: item ? workerOf(item) : afternoon.worker, devon: false,
    // The clock runs only on the incident kinds, and only while their result is read.
    clock: reviewing && last ? clockOf(last.item, last.route) : null,
    tabs: tabsAfter(done.map(({ item: move, correct }) => ({ kind: move.kind, correct }))),
    kind: item?.kind ?? null, voice: current ? current.item.voice : null, right: reviewing && last ? last.correct : null,
    open: item ? pageIndex(item.kind) : null,
    line: reviewing && last ? pageLine(last.item.kind, last.route as Route) : null,
  };
}

function ShiftLog({ event }: { event: Event }) {
  const incident = event.incident;
  const timed = answersOf(event).filter(answer => answer.minutes !== null);
  if (event.kind === "import") return <details className="work-aid"><summary>Inspect import checkpoints</summary>
    <ol>{incident.stages.map(stage => <li key={stage}>{stage} · {stage === incident.done ? incident.doneAt + " saved"
      : stage === incident.failed ? incident.failedAt + " interrupted · " + incident.rows + " partial rows" : "Not started"}</li>)}</ol>
  </details>;
  if (!timed.length) return null;
  return <details className="work-aid"><summary>Incident clock · {clockLimit} min limit</summary>
    <p>{event.agent?.worker ?? incident.worker} · {event.agent?.at ?? incident.at} · handover to {incident.taker}</p>
    <dl>{timed.map(choice => <div key={choice.route}><dt>{choice.label}</dt><dd>{choice.minutes} min</dd></div>)}</dl>
  </details>;
}

const afternoonStory: HandStory<Event> = {
  title: "The last afternoon",
  open: "Take the afternoon",
  unit: { one: "thing", many: "things" },
  conceptOf: (event) => event.kind,
  // Whoever raised it says what landed: a symptom and a pointer, sometimes a proposal, never the answer.
  speaker: (event) => ({ name: event.who, role: event.role, portrait: event.portrait, line: event.line }),
  box: (event) => {
    const { kind, headline, facts, details } = evidenceOf(event);
    return { kind, headline, lines: facts, body: <ShiftLog event={event} />, papersLabel: "More details", papers: [{ title: "The rest", text: details }, ...papersOf(event).map(({ title, text }) => ({ title, text }))] };
  },
  // The packet's question asks what's still missing only when the packet already holds most of it (the counter);
  // otherwise one of the answers is what it already has.
  question: (event) => event.kind === "packet" && event.twist !== "has-all" ? "What should Devon's packet hold when he takes over?" : questions[event.kind],
  // Minutes show only on the incident clock's kinds; the details say what a move does, never why it's right.
  answers: (event) => answersOf(event).map(({ route, label, detail, minutes }) => ({ key: route, route, label, detail: minutes === null ? capital(detail) : `${capital(detail)} · ${minutes} min` })),
  hints: (event) => hints[event.kind],
  rightRule: ruleOf,
  missNote: (item, _concept, route) => missNoteOf(item, route as Route),
  clue: (concept) => clues[concept as Concept],
  watch: (item) => watchOf[item.kind],
  nextLabel: "Next on the desk",
  readings: (done) => {
    const last = done.at(-1);
    const reading = last ? clockOf(last.item, last.route) : null;
    const owed = owedOf(done);
    return [
      // The clock reading is the last move's (it stays on the line while the next item is read), so it says so.
      ...(reading ? [reading.settled
        ? { label: "Last urgent move", value: `${reading.minutes} min`, of: `${clockLimit} min`, hint: "settled" }
        : { label: "Last urgent move", value: "still open", bad: true, hint: `at minute ${clockLimit}` }] : []),
      { label: "Follow-up for Devon", value: `${owed} min`, bad: owed > 0, hint: owed ? "his time tonight, putting misses right" : "none so far" },
    ];
  },
  scene: (state) => reaction(handScene(state)),
  next: "Write the binder",
  skills: skillCopy,
};
/** The opener on a day after the first names what's new that day (TalkHand reads `returning`). */
const returningFor = (counted: number) => counted === 1 ? pack.copy.unlock?.packet
  : counted === 2 ? pack.copy.unlock?.prompt
  : counted === 3 ? pack.copy.unlock?.config
  : "More lands on the handover desk. One move each; the urgent ones run on the clock.";
/** "Write the binder" is offered only once the binder is open (every kind met, or already written). */
const storyFor = (counted: number, binderOpen: boolean): HandStory<Event> => ({ ...afternoonStory, returning: returningFor(counted), next: binderOpen ? afternoonStory.next : undefined });

// ---- Stage 2: the binder, one page per kind ---------------------------------------------------------------------------

/** The question on each page. It never names the move. */
const pageQuestions: Record<Concept, string> = {
  alert: "What does page 1 tell Devon to do first?",
  stranded: "What does page 2 give the residents?",
  denied: "Where does page 3 send Devon to look first?",
  packet: "What does page 4 say goes in the packet?",
  evidence: "How does page 5 say their findings are written up?",
  import: "How does page 6 say to restart it?",
  prompt: "What does page 7 say to change in the instructions?",
  procedure: "Where does page 8 say the steps live?",
  findings: "What does page 9 say makes two reports one bug?",
  config: "How does page 10 say to set the run's permissions?",
  accountability: "What does page 11 say keeps a person answerable?",
};
const moveDetail = ({ detail, minutes }: { detail: string; minutes: number | null }) => minutes === null ? detail : `${detail} · ${minutes} min`;
/** A page that sent Devon the wrong way, in the binder's own words. */
const blameOf = (binder: Binder, verb: string) => (step: DayStep<Event>) => {
  const kind = (step.actions[0].item as Event).kind;
  return { setting: kind, because: `Page ${pageIndex(kind) + 1} ${verb}: “${pageLine(kind, binder[kind]) ?? "nothing"}”.` };
};
const minuteText = (minute: number | null) => minute === null ? "not by minute 10" : `minute ${minute}`;
/** The three pages on the incident clock: the old handoff's evening is told through these (the rest show the old move on
 *  their own page), so the opening fits on one screen. */
const clockKinds: readonly Concept[] = ["alert", "stranded", "denied"];
const tenLines = (binder: Binder, incident = afternoon): RunLine[] => {
  const ten = firstTenMinutes(binder, incident);
  return [
    { label: "someone in charge:", value: minuteText(ten.owner), bad: ten.owner === null },
    { label: "residents reach a person:", value: minuteText(ten.person), bad: ten.person === null },
    { label: "cause found:", value: minuteText(ten.cause), bad: ten.cause === null },
  ];
};
/** The example on a page whose kind the afternoon hasn't shown yet: the box as stage 1 shows it. */
const sampleOf = (kind: Concept) => ({ ...afternoonStory.box!(eventFor(kind, 0), undefined as never), concept: kind });

/** Stage 2 in the box. The first visit runs the old handoff on a normal evening, then each page starts blank with the
 *  old handoff's move marked. Once the binder is written, a visit opens every page blank and unmarked, so a replay is
 *  decided again rather than read off a tag; a page the night sent you back to opens on your binder as it stands. */
function TalkBinder({ initial, configured, save, onScene, onNight, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Binder; configured: boolean; save: (next: Binder, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onNight: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const replay = configured && !focus;
  const [draft, setDraft] = useSetupDraft<Binder>(pack.id, () => replay ? {} as Binder : initial);
  const [viewing, setViewing] = useState<Concept>(pages[0].kind);
  const [steps, setSteps] = useState<readonly DayStep<Event>[] | null>(null);
  // The old handoff's evening, shown in the room while its result is read (before the first page).
  const [oldShown, setOldShown] = useState(false);
  const playback = usePlayback(steps, 900);
  const old = useMemo(() => oldBinder(), []);
  const oldEvening = useMemo(() => playBinder(old, normalEvening()), [old]);
  const writing = useMemo<BinderScene>(() => ({
    ...startingDesk(), alarm: false, token: pageIndex(viewing), mode: "writing", worker: afternoon.worker, devon: false, clock: null, kind: null, voice: null, right: null,
    tabs: tabsAfter([], draft), open: pageIndex(viewing), line: pageLine(viewing, draft[viewing]),
  }), [draft, viewing]);
  const evening = useMemo(() => steps ? sceneOfDay(playback.done, draft, "evening", afternoon)
    : oldShown ? sceneOfDay(oldEvening.steps, old, "evening", afternoon) : null, [steps, playback.done, draft, oldShown, oldEvening, old]);
  useEffect(() => { onScene(reaction(evening ?? writing)); }, [evening, writing, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const view = useCallback((id: string) => { setOldShown(false); setViewing(id as Concept); }, []);
  // Kinds met on any afternoon (practice ones too): a page shows its example only for a kind not met yet.
  const met = useMemo(() => metKinds(shifts), [shifts]);

  function handOver() {
    const { result, run } = workDay<Event>(anyPack, "normal", normalEvening(), (customers, limits) => playBinder(draft, customers, limits));
    save(draft, run);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  const job = anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The binder" stages={stages} job={job} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      opening={configured ? undefined : {
        before: "Here's the old handoff, written as a binder: the dashboard, an auto-reply, screenshots, a wiki link. Run it on a normal evening and see where it sends Devon.",
        say: `The old handoff on a normal evening: Devon got ${oldEvening.correct} of ${oldEvening.served} right. Here's its first ten minutes; every page shows what it said.`,
        lines: tenLines(old),
        issues: groupIssues(oldEvening.steps.filter(({ actions }) => clockKinds.includes((actions[0].item as Event).kind)), kinds, blameOf(old, "said")),
        onRun: () => setOldShown(true),
      }}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Hand the binder to Devon", rerun: "Hand it over again", next: "Go to Devon's night", skip: "Show the whole evening", today: "The old handoff", room: "In the binder",
        change: "Rewrite the binder", old: "Run the old handoff", begin: "Write the binder" }}
      settings={pages.map((page) => ({
        id: page.kind, name: page.title, room: `page ${pageIndex(page.kind) + 1} of ${pages.length}`,
        line: `Devon opens this page when ${page.when}.`,
        question: pageQuestions[page.kind],
        // No exam-skill tag before the pick: its name would say which move the page wants.
        hints: [page.hint],
        options: arranged(page.kind, page.moves, ({ route }) => route).map((move) => ({ id: move.route, label: move.page, detail: moveDetail(move) })),
        picked: draft[page.kind] ?? "", ...(configured ? {} : { today: old[page.kind] }),
        sample: sampleOf(page.kind),
      }))}
      onPick={(kind, route) => setDraft((before) => ({ ...before, [kind]: route as Route }))}
      run={steps ? { finished: playback.finished, shown: playback.shown, total: steps.length, right: steps.length - wrong.length,
        lines: playback.finished ? tenLines(draft) : [],
        say: !playback.finished ? "Devon is working a normal evening from your binder. Watch him turn to each page."
          : wrong.length ? `A normal evening: ${steps.length - wrong.length} of ${steps.length} went the right way. Each page that sent Devon wrong is below.`
          : "Every page worked. Tonight is the real test: a new update, a different Claude agent, and thirty things with nobody from our team to ask." } : null}
      issues={steps && playback.finished ? groupIssues(steps, kinds, blameOf(draft, "told Devon")) : []}
      onRun={handOver} onSkip={playback.skip} onEdit={() => setSteps(null)} onNext={onNight} progress={footer} />
  </>;
}

// ---- Stage 3: Devon's night -------------------------------------------------------------------------------------------

// The night has no spend to judge (the goals are the door, the pages and Devon's follow-up), so no budget reading.
const nightWords: DayWords = { who: "Devon", period: "for the night", spend: false };
const staff = "Devon's follow-up";
const numberWords: Record<number, string> = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 30: "thirty" };
const inWords = (count: number) => numberWords[count] ?? String(count);
/** How many times residents come to the door tonight (the guess asks about these). */
const doorVisits = nightPlan.filter((kind) => kind === "stranded").length;
/** The guess's buckets, and which one a count falls in. */
const doorBucket = (stake: number) => stake === 0 ? "none" : stake >= doorVisits ? "all" : "some";

/** Stage 3 in the box: a prediction about the old handoff, the night as one line while Devon works it, and the result. */
function TalkNight({ binder, heldOnDate, save, onScene, onBinder, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  binder: Binder; heldOnDate: string | null; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onBinder: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [night_, setNight] = useState<{ result: DayResult<Event>; old: DayResult<Event> } | null>(null);
  const playback = usePlayback(night_?.result.steps ?? null, 600);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const waiting = useMemo<BinderScene>(() => ({ ...startingDesk(), token: 0, mode: "night", worker: night.worker, devon: true, clock: null, kind: null, voice: null, right: null,
    tabs: tabsAfter([], binder), open: null, line: null }), [binder]);
  const live = useMemo(() => night_ ? sceneOfDay(playback.done, binder, "night", night) : null, [night_, playback.done, binder]);
  useEffect(() => { onScene(reaction(live ?? waiting)); }, [live, waiting, onScene]);
  const limits = pack.day.limits;
  const briefing = useBriefing("bigDay", !heldOnDate);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const devon = pack.people.bigDay;

  function start() {
    const { result, old, run } = workDay<Event>(anyPack, "big", devonsNight(), (customers, dayLimits) => playBinder(binder, customers, dayLimits));
    pending.current = run;
    setNight({ result, old });
  }
  const latest = playback.done.at(-1)?.actions[0].item as Event | undefined;
  const guesses = [
    { id: "none", label: "None", detail: "Every visit reaches someone" },
    { id: "some", label: "Some of them", detail: "A few get through" },
    { id: "all", label: `All ${inWords(doorVisits)}`, detail: "Not one visit reaches a person" },
  ];
  const finished = night_ && playback.finished ? (() => {
    const { result, old } = night_;
    const mine = firstTenMinutes(binder, night), theirs = firstTenMinutes(oldBinder(), night);
    const right = doorBucket(old.stake);
    const issues: PlanIssue[] = groupIssues(result.steps, kinds, blameOf(binder, "told Devon"));
    return {
      passed: result.passed,
      headline: <>The old handoff got {old.correct} of {old.served} right and left residents at the door {old.stake} times. Your binder: {result.correct} of {result.served}{result.stake ? `, and residents left at the door ${result.stake} times` : ", nobody left waiting"}.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} handled right` }, ...dayLines(result.steps, limits, staff, "residents stranded", nightWords)],
      old: `The old handoff on the same night: ${old.served - old.correct} wrong and ${old.staffMinutes} minutes of follow-up. Someone in charge: ${minuteText(theirs.owner)} with it; ${minuteText(mine.owner)} with yours.`,
      guess: guess ? { right: guess === right,
        text: `The old handoff left residents without a person ${old.stake} of ${doorVisits} times: an auto-reply takes no one's request.` } : undefined,
      goals: result.goals,
      issues,
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!night_} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Devon's night" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={nightWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(pages.map(({ kind, title }) => [kind, title]))}
      words={{ running: `${guess ? `You guessed “${guesses.find(({ id }) => id === guess)?.label ?? guess}” for the old handoff. ` : ""}I'm working the night from your binder, one page at a time.`, skip: "Skip to the morning", again: "Run the night again",
        guess: `Before the night runs: of the ${inWords(doorVisits)} times residents come to the door, how many will the old handoff leave without a person?`,
        guessNote: "Think back to the old handoff's evening at the door. A guess, not a score; picking one starts the night.",
        goals: "To hold the night", plan: "Your binder", parts: "pages", change: "Rewrite the binder" }}
      person={finished ? { name: devon.name, role: devon.role, portrait: devon.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: devon.name, role: devon.role, portrait: devon.portrait,
          line: `Tonight's update broke ${night.worker}, the night agent: it can't save permits. ${upper(inWords(nightPlan.length))} things will reach me, ${inWords(doorVisits)} of them at the residents' door, and all I have is your binder.` }}
      before={night_ ? null : { goals: goalLabels(anyPack), plan: pages.map((page) => ({ name: page.title, value: pageLine(page.kind, binder[page.kind]) ?? "blank" })),
        note: heldOnDate ? `Your binder held this night on ${heldOn(heldOnDate)}.` : undefined,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={night_ && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "residents stranded", nightWords), shown: playback.shown, total: night_.result.served,
        latest: latest ? `Devon turns to page ${pageIndex(latest.kind) + 1}: ${pageOf(latest.kind).title}.` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setNight(null); setGuess(null); }} onPlan={onBinder} progress={footer} />
  </>;
}
