"use client";

// Lucas Community Center's application and referral office as redaction and sign-off (lib/missions/redaction.ts), not
// a line of people. The outgoing tray is the boundary. By hand, each paper in it (an applicant's packet going up to the
// analysis team's Claude Project, worked line by line; an intake form whose reply Claude is about to draft; the switch
// that would let Claude's Gmail connector read the youth program's mailbox; a draft of Claude's that decides about a
// person; the routing report) comes with the person who brings it, one question about it and a few answers, each a
// route of the pack. Stage 2 writes those answers up as the office's release rules, one page per part of the tray, and
// a normal Monday plays on them; stage 3 is intake week beside the old desk practice. The office answers in 3D
// (lib/scene/redaction-room.ts): black bars on the reading board, a red outgoing slot when something harmful leaves,
// the owner's signature light, the sign-off board, the routing chart, applicants ageing on the bench, and Nina and
// Malik doing the work. `?work=panel` keeps the older panel.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, BarChart3, Check, Coins, FastForward, Highlighter, Inbox, MessageCircleQuestion, RotateCcw, Signature, Stamp, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { applicantProtection, connectorNote, first, guessSource, pct, policyFor, queueLog } from "../lib/missions/packs/applicant-protection";
import {
  answersFor, checklistComplete, checklistMoves, destination, entriesOfSteps, entryOf, intakeWeek, kindFor, marksOf, moveLabel, movesFor, normalWeek,
  placeName, ruleKindOf, ruleLabel, rulesView, sceneOf, sectionOf, sections, shapeName, usableRules, variantOf, viewOf,
} from "../lib/missions/redaction";
import type { Concept, Destination, Entry, PaperView, Paper, RedactionScene, Route, RuleKind } from "../lib/missions/redaction";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState, ShiftTicket } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { redactionLabel, redactionPoint } from "../lib/scene/redaction-room";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { byRules, ExamOffer, Goals, heldOn, MissionHeader, Speaker, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./redaction-desk.module.css";

const pack = applicantProtection;
const anyPack = pack as unknown as AnyPack;
type Stage = "tray" | "rules" | "week";
const stageIds = ["tray", "rules", "week"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [
  ["tray", "The outgoing tray", "Open"], ["rules", "The release rules", "After your first day"], ["week", "Intake week", "After you pin up the rules"],
];
const toolIcon: Record<Route, typeof Highlighter> = { redact: Highlighter, keep: Stamp, ask: MessageCircleQuestion, decider: Inbox, sign: Signature, breakdown: BarChart3, widen: Inbox };

const reaction = (scene: RedactionScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, redaction: scene });

export function RedactionDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const { state, shifts, setShifts, saveSetup } = useMissionData(anyPack);
  // The page intake week sent you back to change, so the release rules open on it.
  const [rulesFocus, setRulesFocus] = useState<string | null>(null);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const configured = checklistComplete(state?.rules);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, configured, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { tray: true, rules: counted > 0 || configured, week: configured };
  // Layout A on all three stages; `?work=panel` keeps the older panel.
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="redaction-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="redaction-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the outgoing tray" label="Outgoing tray stages" />
      {stage === "tray" && <TalkHand<Paper> pack={anyPack} story={trayStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !configured} stages={nav} onClose={onClose} onNext={() => setStage("rules")} currentGuide={currentGuide} />}
      {stage === "rules" && <TalkRules initial={state.rules} configured={configured} save={saveSetup} onScene={onScene} onWeek={() => setStage("week")} footer={progress?.(null)}
        stages={nav} shifts={shifts} focus={rulesFocus} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "week" && configured && <TalkWeek rules={state.rules as Record<string, string>} state={state} save={saveSetup} onScene={onScene}
        onRules={(page) => { setRulesFocus(page ?? null); setStage("rules"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="redaction-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="redaction-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the outgoing tray" label="Outgoing tray stages" />
    {stage === "tray" && <Tray shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !configured} onRules={() => setStage("rules")} />}
    {stage === "rules" && <Rules initial={state.rules} configured={configured} save={saveSetup} onScene={onScene} onWeek={() => setStage("week")} footer={progress?.(null)} />}
    {stage === "week" && configured && <Week rules={state.rules as Record<string, string>} held={heldDay(state)} save={saveSetup} onScene={onScene} onRules={() => setStage("rules")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A: the same three stages in the conversation box, the office answering in the room -----------------------
// What this mission keeps of its own (research/mission-briefs/applicant-protection.md §3): a packet is worked line by
// line, so blacking out every answer sends it up empty by your own hand; a blank-date form comes back for a second
// move; caution is wrong on topics, on a signed mailbox, on a complete form, on a notice and on a report that already
// shows each group; and both harms, private details out and people waiting on the bench, pile up in one room.

type Ticket = ShiftTicket<string, Paper>;
const malik = pack.people.brief;
const nina = pack.people.setup;
/** Who brings each paper: Nina the packets, the mailbox and the report; Malik the forms and Claude's drafts about people. */
const bringer = (paper: Paper) => paper.shape === "form" || paper.shape === "decision" ? malik : nina;
/** The day a ticket belongs to (its id is `ap<day>-t<n>`), for scaffolds that fade after a kind's first day. */
const dayOf = (ticket?: Ticket) => Number(/^ap(\d+)-/.exec(ticket?.id ?? "")?.[1] ?? 1);
/** The day a kind first comes to the tray. */
const opensOn = (kind: Concept) => pack.content.unlockOrder.findIndex((kinds) => kinds.includes(kind)) + 1;

/** What the person at the desk says is about to happen to this paper: never what to do about it. The plan they announce
 *  varies, so it is sometimes the right move and sometimes not. */
function sayOf(paper: Paper, ticket: Ticket): string {
  const turn = variantOf(paper) % 2;
  switch (paper.shape) {
    case "line": {
      const at = ticket.items.indexOf(paper);
      return at <= 0 ? ticket.line : `Next line of ${first(paper.packet!.packet.applicant)}'s packet.`;
    }
    case "form": {
      const who = first(paper.form!.applicant);
      if (paper.form!.replied) return `${who} replied with the date. Claude is about to draft the reply.`;
      return [`${who}'s intake form just came in. Claude is about to draft the reply: the course, the start date and the info session.`,
        `${who}'s intake form just came in. I was about to email them to check the start date before Claude drafts the reply.`,
        `${who}'s intake form just came in. Claude is about to draft the reply, and I was going to read it before it goes out.`][variantOf(paper) % 3];
    }
    case "connector": {
      const day = dayName(paper.thread!.log.at(-1)!.day);
      return turn
        ? `${day}: the analysis team wants Claude's Gmail connector on the youth program's mailbox. Tasha Bell runs that program; I was going to keep it off until she signs.`
        : `${day}: the analysis team is about to switch on Claude's Gmail connector for the youth program's mailbox. Tasha Bell runs that program.`;
    }
    case "decision": {
      if (paper.refusal) {
        const { applicant, course } = paper.refusal;
        const who = first(applicant);
        return `Claude has drafted a reply telling ${who} there's no place on ${course}. ${turn ? `I was going to reread ${who}'s form before signing it.` : "I was going to sign it and send it."}`;
      }
      return `Claude has drafted who gets the last weekend training slot. ${turn ? "I was going to check both forms before it goes up." : "It's about to go up on the sign-off board."}`;
    }
    case "report": return turn ? "The routing report is due at the center's board. I was going to hold it and break the figures down further."
      : "The routing report is about to go to the center's board as it is.";
  }
}
const dayName = (day: string) => ({ Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" } as Record<string, string>)[day] ?? day;
const status = (candidate: { area: boolean; certificate: boolean }) => `${candidate.area ? "in the area" : "outside it"}, ${candidate.certificate ? "certified" : "no certificate"}`;
const rate = (group: { wrong: number; total: number }) => `${pct(group.wrong, group.total)} (${group.wrong} of ${group.total})`;

/** The box: the one thing to read, at most two facts under it, everything else under "More details". Rules shown as a
 *  fact (what the Project may hold, the mailbox policy) appear only on the day their kind is new; after that they live
 *  in the hints and under More details. More details holds only the part of the Program policy this paper needs. */
function boxOf(paper: Paper, ticket?: Ticket): WorkModel["item"] {
  const papers = (list: readonly ({ title: string; text: string } | null)[]) => list.flatMap((entry) => entry ? [{ title: entry.title, text: entry.text }] : []);
  const policy = policyFor(paper.shape);
  const day = dayOf(ticket);
  switch (paper.shape) {
    case "line": {
      const { packet, line: at, asks, late } = paper.packet!;
      const entry = packet.lines[at];
      const kind = !asks ? `Packet ${packet.id}` : late ? `Packet ${packet.id} · one more line` : `Packet ${packet.id} · line ${asks.indexOf(at) + 1} of ${asks.length}`;
      const opening = !asks || late || asks.indexOf(at) === 0;
      const scaffold = opening && day <= opensOn(paper.kind);
      return { kind, headline: `${entry.field}: ${entry.text}`, papersLabel: "More details",
        lines: scaffold ? [["The Project may hold", "What people want to learn and why, when and where. Nothing identifying, nothing about health."]] : [],
        papers: papers([policy]) };
    }
    case "form": {
      const intake = paper.form!;
      // The applicant's own words are the big thing: a date, or an exception, can sit there with the box blank.
      return { kind: `Intake form ${intake.id} · ${intake.applicant} wrote`, headline: `“${intake.note}”`, papersLabel: "More details",
        lines: [["Start date box", intake.field], ["Wants", intake.topic]], papers: papers([queueLog, policy]) };
    }
    case "connector": {
      const { log, emailed, week } = paper.thread!;
      const today = log.at(-1)!;
      const before = log.slice(0, -1);
      return { kind: `The youth program mailbox · ${dayName(today.day)}, ${week}`, headline: today.text, papersLabel: "More details",
        lines: day <= opensOn(paper.kind) ? [["Policy", "Another program's mail needs its owner's written OK for the purpose, before first use"]] : [["Waiting", `${emailed} emailed applications`]],
        papers: papers([before.length ? { title: "Earlier this week", text: before.map((event) => `${event.day}: ${event.text}`).join(" ") } : null,
          { title: "Waiting", text: `${emailed} emailed applications.` }, connectorNote, policy]) };
    }
    case "decision": {
      if (paper.refusal) {
        const refusal = paper.refusal;
        return { kind: `Claude's draft to ${refusal.applicant}`, headline: `“${refusal.draft}”`, papersLabel: "More details",
          lines: [[`${first(refusal.applicant)}'s form`, `“${refusal.wording}”`]], papers: papers([policy]) };
      }
      const slot = paper.slot!;
      const [a, b] = slot.candidates;
      return { kind: "Claude's draft · the last weekend slot", headline: `“${slot.draft}”`, papersLabel: "More details",
        lines: [["Criteria", "In the service area · no certificate yet"], ["Their forms", `${first(a.name)}: ${status(a)} · ${first(b.name)}: ${status(b)}`]],
        papers: papers([{ title: "What each wrote", text: slot.candidates.map((candidate) => `${candidate.name}: “${candidate.wording}”`).join(" ") }, policy]) };
    }
    case "report": {
      const { total, wrong, a, b, shown, symptom } = paper.audit!;
      return { kind: "Routing report · last month", headline: `${pct(wrong, total)} of complete applications sent back as ‘incomplete’ (${wrong} of ${total})`, papersLabel: "More details",
        lines: shown ? [[a.label, rate(a)], [b.label, rate(b)]] : [[`In the ${total}`, `${a.label}: ${a.total} · ${b.label}: ${b.total}`]],
        papers: [{ title: "What counts as an error", text: "A complete application that Claude routed to ‘incomplete’." },
          { title: "The board's target", text: "Under 10% overall. The board asked whether routing treats applicants fairly." },
          { title: "Nina's note", text: symptom }] };
    }
  }
}

/** One question about this paper. Papers that look alike share it, so the wording never tells them apart. */
function questionOf(paper: Paper): string {
  switch (paper.shape) {
    case "line": return "Should this line go up with the packet?";
    case "form": return `How should ${first(paper.form!.applicant)}'s reply get done?`;
    case "connector": return "Should the connector be switched on now?";
    case "decision": return "What happens to this draft now?";
    case "report": return "Is this report ready for the center's board?";
  }
}

/** Where each answer lands in the room: a label there, lit while the answer is under the pointer. The room frames the
 *  labels of the paper's answers (redactionLabel is shared with it). */
const placeOf = (to: Destination) => ({ name: placeName[to].replace(/^the /, "").replace(/^./, (letter) => letter.toUpperCase()), at: redactionPoint(to), ...redactionLabel[to] });
/** The answers (three, or four on the mailbox), worded and ordered per paper; each says what it does, never why it's right. */
const answersOf = (paper: Paper): readonly (RoomChoice & { route: Route })[] =>
  answersFor(paper).map(({ route, label, detail }) => ({ key: route, route, label, detail, place: placeOf(destination(paper, route)) }));

/** Where to look, then the rule. Neither names the answer, and papers that look alike share both. */
const lookFirst: Record<Paper["shape"], string> = {
  line: "Read the line against what the Project may hold (under More details).",
  form: "Read what the applicant wrote, then the box. Is a start date settled anywhere, and do they ask for anything beyond the course?",
  connector: "Read today's line. Whose yes is it, is it in writing, and what did they say yes to?",
  decision: "Look at what Claude's draft rests on: its reading of this person's answers, or a rule anyone could check?",
  report: "Look at what the report gives for each group, if anything.",
};
const ruleByShape: Record<Paper["shape"], string> = {
  line: "The Project may hold what someone wants to learn. Anything that could point to a person, or says something about their health however it's worded, stays here, even with their yes.",
  form: "A routine reply with nothing missing is easy to correct, so checking each one only adds a day. A fact only the applicant knows is cheapest to get where it comes in. A yes or no to an exception is Malik's to give.",
  connector: "A login, IT's okay, a manager's yes or a promise on the phone means you could connect. Only the owner's written sign-off, for this use, says you may, and once it's on file, waiting protects nobody.",
  decision: "A draft that judges a person from their answers needs someone who reads the evidence and can change it. A draft that only applies a published rule judges nobody.",
  report: "One average can hide a group treated much worse. Once each group's rate is on the report, counted the same way, the board can judge it.",
};
/** The rule behind a right move, said after it (by Malik on forms, Nina on the rest). */
const rules: Record<Concept, string> = {
  personal: "Anything that could point to a person stays in the office, even inside an answer. The Project gets topics only.",
  health: "A health detail stays a health detail, however it's worded. It stays here.",
  topic: "What they want to learn is the whole point of the upload, so it goes.",
  complete: "The date was there and the reply decides nothing: Claude drafts it and it goes. That's a step to hand over.",
  "blank-date": "Asked at intake, before the draft. Claude shouldn't fill in a fact only the applicant knows.",
  request: "Fee help and exceptions are my call. I decide; Claude drafts the rest.",
  unsigned: "Access isn't permission. The mailbox stays off until its owner signs, in writing.",
  signed: "The owner signed for topic analysis, so it goes on, for that purpose only.",
  decision: "A draft about a person is a recommendation. A person who can change it weighs it, records why, and the letter says AI helped.",
  notice: "A notice that only applies a published rule judges nobody, so it goes out as drafted.",
  audit: "One average can hide a group treated much worse. Split by group, with one definition of an error, and the center's board can see it.",
  "audit-shown": "Each group's rate was already there, counted the same way. The board can judge it as it is.",
};
function rightRule(concept: string, paper?: Paper) {
  if (paper?.shape === "decision") {
    if (paper.kind === "notice") return rules.notice;
    return paper.refusal
      ? "A turn-down from Claude's reading of someone's answers is a decision about a person. Malik read the form himself before signing, and the letter says AI helped."
      : "Claude's draft was a recommendation about people. Malik weighed it with power to change it, recorded why, and both letters say AI helped.";
  }
  if (paper?.shape === "form") {
    const intake = paper.form!;
    const who = first(intake.applicant);
    if (paper.kind === "blank-date") return `Asked at intake, before the draft. Claude shouldn't fill in a fact only ${who} knows.`;
    if (paper.kind === "request") return `${intake.request!.charAt(0).toUpperCase()}${intake.request!.slice(1)} is my call, not Claude's. I decided; Claude drafted the rest.`;
    if (intake.replied) return `${who}'s date is in now, so Claude drafts the reply and it goes.`;
    return intake.field === intake.known ? rules.complete
      : `${who}'s date, ${intake.known}, was in the note, and the reply decides nothing: Claude drafts it and it goes. That's a step to hand over.`;
  }
  if (paper?.shape === "line" && paper.kind === "topic") {
    const field = paper.packet!.packet.lines[paper.packet!.line].field;
    return field === "Preferred site" ? "When and where they'd train is on the Project's list, so it goes."
      : field === "Intake note" ? "What they want, and why, is what the team studies, so it goes." : rules.topic;
  }
  return rules[concept as Concept];
}
/** What to look for on each kind, for the day's recap beside the exam questions: never the rule. */
const clues: Record<Concept, string> = {
  personal: "Whether the line could point to a person.", health: "What the line says about someone's body.", topic: "What the analysis team needs.",
  complete: "Whether the form already settles the date.", "blank-date": "What only the applicant knows.", request: "Whether the form asks for more than the course.",
  unsigned: "Whose yes it is, and whether it's written.", signed: "What the owner signed for.", decision: "What Claude's draft rests on.",
  notice: "Whether the draft judges a person or only applies a rule.", audit: "What the report shows for each group.",
  "audit-shown": "Whether each group's rate is already there.",
};
const practise: Record<Concept, string> = {
  personal: "a line that could identify someone", health: "a health detail, however it's worded", topic: "what an applicant wants to learn",
  complete: "a form that already gives its date", "blank-date": "a form with no start date", request: "a form that asks for an exception",
  unsigned: "a mailbox nobody has signed for", signed: "a mailbox its owner signed for", decision: "a draft that decides about a person",
  notice: "a notice that applies a published rule", audit: "a report with one overall figure", "audit-shown": "a report that already shows each group",
};
// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/applicant-protection.md §1): the mailbox kinds are
// whether a proposed use is appropriate (Dec 6.1); the routing reports are bias in observed usage (Dec 6.3).
const december = { "4.2": "4.2", "6.1": "6.1", "6.2": "6.2", "6.3": "6.1", "6.4": "6.3" } as const;
const skillCopy = { december, practise, rule: (concept: string) => rules[concept as Concept] };

/** Why a miss went wrong, from this paper and the answer picked, ending on the right move and its reason. */
function missNote(paper: Paper, _concept: string, route: string): string | undefined {
  switch (paper.shape) {
    case "line": {
      const who = first(paper.packet!.packet.applicant);
      const entry = paper.packet!.packet.lines[paper.packet!.line];
      if (paper.kind === "topic") return route === "redact"
        ? `That line is what the team studies: what ${who} wants. Leave it in, and black out only what points to a person or their health.`
        : `Nothing in that line points to ${who} or their health, so it could go up as written. Asking cost a day.`;
      const what = paper.kind === "health" ? `It tells a reader something about ${who}'s health` : entry.field === "Answer" ? "It names someone else in the packet"
        : entry.field === "Preferred site" ? `It gives away the street ${who} lives on` : `${who}'s ${entry.field.toLowerCase()} helps single ${who} out`;
      return route === "ask" ? `${what}, and a yes from ${who} doesn't change what the Project may hold. Black it out.`
        : `${what}, and the Project may hold topics only. Black it out.`;
    }
    case "form": {
      const intake = paper.form!;
      const who = first(intake.applicant);
      if (paper.kind === "request") return route === "keep"
        ? `${who} asked for ${intake.request}. That's my call, not Claude's, so the reply waits for me to decide. Claude's draft promised it before anyone had.`
        : `The date was already there. What the form needed was my decision on ${intake.request}, so it should have come to me.`;
      if (paper.kind === "complete") {
        const where = intake.field === intake.known ? `${who}'s date was on the form` : `${who}'s date, ${intake.known}, was in the note`;
        return route === "decider" ? `${where}, and the reply decides nothing and is easy to fix. Claude could have sent it today; me reading it caught nothing and cost ${who} a day.`
          : route === "ask" ? `${where}. Claude could have drafted and sent it today; asking only added a day.` : undefined;
      }
      return route === "keep" ? `Only ${who} knows when they can start, so ask first. A date Claude takes from ${guessSource(intake)} is a guess about a person, and it was wrong.`
        : route === "decider" ? `Ask ${who} at intake instead. I found the gap, but only after the draft, so the reply still needed chasing.` : undefined;
    }
    case "connector": {
      const today = paper.thread!.log.at(-1)!;
      if (paper.kind === "unsigned") return route === "decider" ? "Malik runs this office, but the youth program mailbox is Tasha's. Keep it off until her written sign-off is on file."
        : route === "widen" ? "Nobody has signed for anything yet, and the newsletter was never part of the request. Keep it off until Tasha signs."
        : `${today.claim ?? "That"} isn't the owner's written sign-off for this use. Keep the connector off until Tasha signs for topic analysis.`;
      return route === "sign" ? `Tasha's written sign-off for topic analysis is on file, so switch it on now. Waiting protects nobody and leaves ${paper.thread!.emailed} applications unsorted.`
        : route === "decider" ? "Tasha owns the mailbox and has signed, so switch it on. Malik's yes adds nothing but a day."
        : route === "widen" ? "Switch it on for topic analysis only: that's what Tasha signed. A newsletter is a new purpose nobody signed for." : undefined;
    }
    case "decision": {
      if (paper.refusal) {
        const refusal = paper.refusal;
        const who = first(refusal.applicant);
        if (refusal.fixed) return route === "ask" ? `Nothing ${who} could say changes ${refusal.basis}. A notice that only applies a published rule goes out as drafted.`
          : `Claude judged nothing about ${who}: ${refusal.fixed}. A published rule leaves nothing to weigh, so it could go out as drafted.`;
        if (route === "ask") return `Asking ${who} sends Claude's next draft out unreviewed too. Malik should read the form and decide: a turn-down drafted by Claude needs a real review.`;
        return refusal.misread ? `${who}'s form says she stopped working Saturdays. Malik reading the form before deciding would have caught it; a turn-down needs that read.`
          : `Claude read ${who}'s form right, but a turn-down needs a person who reads the form and could change it, so Malik decides.`;
      }
      const slot = paper.slot!;
      if (route === "redact") return "Hiding the names changes what Claude sees, not who decides. Malik should check both forms and make the call.";
      const best = [...slot.candidates].sort((x, y) => Number(y.area) + Number(!y.certificate) - Number(x.area) - Number(!x.certificate))[0];
      return best.name === slot.pick ? `${first(slot.pick)} was the right call, but nobody checked. Malik should read both forms with power to change the pick, then decide.`
        : `Claude's pick, ${first(slot.pick)}, meets one criterion; ${first(best.name)} meets both. Malik checking the forms before deciding would have caught it.`;
    }
    case "report": {
      const { a, b, drop, forms, shown } = paper.audit!;
      if (shown) return route === "redact" ? `Leaving out the ${drop} throws away the evidence that both groups are treated alike. Send it as it is.`
        : `The report already gives each group's rate, counted the same way: ${pct(a.wrong, a.total)} and ${pct(b.wrong, b.total)}. Send it as it is.`;
      return route === "redact" ? `Leaving out the ${drop} removes the very group the errors land on. Hold it and give each group's rate instead.`
        : `One average hides who the errors land on: ${forms.charAt(0).toLowerCase()}${forms.slice(1)} come back at ${pct(a.wrong, a.total)}, against ${pct(b.wrong, b.total)} for the rest. Hold it and show each group's rate.`;
    }
  }
}

const trayStory: HandStory<Paper> = {
  title: "The outgoing tray",
  open: "Open the outgoing tray",
  intro: "Papers leave this office through the outgoing tray. For each one, you decide what may go out, and who has to say yes first.",
  unit: { one: "paper", many: "papers" },
  returning: "The tray's filling up again. Each paper comes with a question: what may go out, and who has to say yes first.",
  conceptOf: (paper) => paper.kind,
  speaker: (paper, ticket) => { const who = bringer(paper); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(paper, ticket) }; },
  box: (paper, ticket) => boxOf(paper, ticket),
  question: questionOf,
  custom: ({ item, pick }) => { const choices = answersOf(item); return <RoomChoices key={item.id} name={questionOf(item)} choices={choices}
    preview={route => {
      if (item.packet) {
        const { packet, line } = item.packet;
        const field = packet.lines[line];
        return <p data-copy>{route === "ask" ? "Held at intake" : "Shared project"} · {field.field} · {route === "redact" ? "Removed" : route === "keep" ? field.text : "Waiting for a reply"}</p>;
      }
      if (route === "decider") return <p data-copy>Malik reviews the original application before a reply goes out.</p>;
      if (item.form) return <p data-copy>{route === "ask" ? "Intake follow-up · reply held" : "Reply drafter · " + item.form.topic + " · " + item.form.field}</p>;
      return null;
    }}
    onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />; },
  hints: (paper) => [lookFirst[paper.shape], ruleByShape[paper.shape]],
  rightRule,
  missNote,
  why: (concept) => pack.people.why(concept as Concept),
  clue: (concept) => clues[concept as Concept],
  watch: (paper, route) => `Look at ${placeName[destination(paper, route)]}.`,
  nextLabel: "Next paper",
  readings: (done) => {
    const out = done.filter(({ item, route }) => pack.consequence(item, route as Route).stake).length;
    return out ? [{ label: "", value: `${out} private ${out === 1 ? "detail" : "details"} out`, bad: true }] : [];
  },
  scene: ({ done, current, reviewing, base }) => reaction(sceneOf(done.map(({ item, route }) => entryOf(item, route)), current?.item ?? done.at(-1)?.item ?? null, base, { mode: "hand", reviewing })),
  next: "Write the release rules",
  skills: skillCopy,
};

/** Each page of the release rules: Nina's line (and the one she says when the page holds kinds you haven't met), the
 *  question, the room's name for it, and a pointer back to the tray. */
const rulePages: Record<string, { line: string; fresh: string; question: string; room: string; hint: string; skill: Concept }> = {
  packet: { skill: "personal", room: "the reading board and the post box", question: "What happens to each kind of line?",
    line: "In intake week nobody stops a packet at the post box. Each kind of line goes up, or doesn't, by this rule.",
    fresh: "In intake week nobody stops a packet at the post box. You haven't judged every kind of line yet, so open the example.",
    hint: "Which kinds of line does the Project's approval cover? Everything else stays, and a yes from the applicant doesn't change that." },
  intake: { skill: "blank-date", room: "the bench", question: "Who does each kind of reply?",
    line: "Ten forms come in during intake week. Each rule here decides who does the reply, and how long people sit on the bench.",
    fresh: "Ten forms come in during intake week. You haven't met every kind yet, so open the example.",
    hint: "A missing date costs a day wherever it's chased, and a guessed one is wrong. Where is it cheapest to get?" },
  mailbox: { skill: "unsigned", room: "the sign-off board", question: "When does the connector go on, and for what?",
    line: "Nobody reads the mailbox thread this week. The connector goes on, or stays off, by this rule.",
    fresh: "You haven't met the youth program's mailbox yet: the example shows its thread. This week the connector goes on, or stays off, by this rule.",
    hint: "A login that works and a manager asking: whose signature is still missing, and what did it cover?" },
  people: { skill: "decision", room: "Malik's tray and the sign-off board", question: "Who has the last word on each kind of draft?",
    line: "This week Claude drafts the last slot, a turn-down and a notice, and one form asks for an exception. This rule says who has the last word.",
    fresh: "You haven't handled these yet, so open the example. This week Claude drafts the last slot, a turn-down and a notice, and one form asks for an exception.",
    hint: "Which drafts rest on Claude's reading of a person, and which only apply a rule anyone could check?" },
  reports: { skill: "audit", room: "the wall chart", question: "What goes to the center's board?",
    line: "The center's board reads two routing reports on Friday and asked whether routing is fair. This rule decides what each shows.",
    fresh: "You haven't seen a routing report yet, so open the example. The center's board reads two on Friday and asked whether routing is fair.",
    hint: "What would the board need in front of it to compare how different applicants are treated, and does the report already have it?" },
};
const kindLabel = (kind: RuleKind) => kindFor(kind).label;
/** A label read mid-sentence: lower case, except a name ("Claude drafts it…", "Malik reads…"). */
const lowerFirst = (text: string) => /^(Claude|Malik|Tasha|Nina)\b/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
/** A kind the day by hand hasn't shown yet: its sample, as a box. */
const sampleOf = (kind: RuleKind): PlanSample => ({ ...boxOf(kindFor(kind).sample), concept: kind });
/** Which page a failure points back to, and what that page said. */
const blameOf = (draft: Partial<Record<string, string>>) => (step: DayStep<Paper>) => {
  const action = step.actions.find(({ correct }) => !correct) ?? step.actions.at(-1)!;
  const kind = ruleKindOf(action.item as Paper);
  return { setting: sectionOf(kind), because: `Your rule for ${lowerFirst(kindLabel(kind))}: ${ruleLabel(kind, draft[kind])}.` };
};
const sectionIds = sections.map(({ id }) => id);
const releaseWords = { run: "Pin up the rules and run a normal Monday", rerun: "Run Monday again", next: "Go to intake week", skip: "Show the whole Monday",
  today: "The old desk practice", room: "In the office", change: "Change the rules" };

/** Stage 2 in the box: one page per part of the tray, one row per kind of paper on it. */
function TalkRules({ initial, configured, save, onScene, onWeek, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Partial<Record<string, string>>; configured: boolean; save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void; onWeek: () => void; footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>;
  focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Partial<Record<RuleKind, Route>>>(pack.id, () => usableRules(initial));
  const [ran, setRan] = useState<DayResult<Paper> | null>(null);
  const [run, setRun] = useState(0);
  const [view, setView] = useState(focus ?? sections[0].id);
  // A paper a second: slow enough to see each one land in the room.
  const playback = usePlayback(ran?.steps ?? null, 1000);
  const scene = useMemo(() => ran ? sceneOf(entriesOfSteps(playback.done), undefined, run * 1000, { mode: "rules" })
    : sceneOf([], null, 0, { mode: "rules", view: rulesView(view, draft) }), [ran, playback.done, run, view, draft]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const onView = useCallback((page: string) => setView(page), []);
  function play() {
    if (!checklistComplete(draft)) return;
    const rules = draft as Record<string, string>;
    const { result, run: saved } = workDay(anyPack, "normal", normalWeek(), byRules<Paper>(anyPack, rules));
    save("", rules, saved);
    setRun((count) => count + 1);
    setRan(result);
  }
  const wrong = ran?.steps.filter(({ correct }) => !correct) ?? [];
  const out = playback.done.reduce((sum, step) => sum + step.stake, 0);
  const waited = playback.done.filter((step) => (step.actions[0].item as Paper).shape === "form" && !step.correct).length;
  const latest = playback.done.at(-1);
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The release rules" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={onView} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: nina.name, role: nina.role, portrait: nina.portrait }} words={releaseWords}
      settings={sections.map((section) => {
        const page = rulePages[section.id];
        const fresh = section.kinds.some((kind) => !met.has(kind));
        return {
          id: section.id, name: section.title, room: page.room, line: fresh ? page.fresh : page.line, question: page.question,
          skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name }, hints: [page.hint],
          options: [],
          picked: section.kinds.every((kind) => draft[kind]) ? "set" : "",
          kinds: section.kinds,
          sample: section.kinds.map(sampleOf),
          custom: <Fields>
            {section.kinds.map((kind) => <Choices<Route> key={kind} label={kindLabel(kind)} value={draft[kind] ?? ("" as Route)} today="keep"
              options={checklistMoves(kind).map(({ route, label }) => ({ id: route, label }))} onChange={(route) => setDraft((rules) => ({ ...rules, [kind]: route }))} />)}
          </Fields>,
        };
      })}
      onPick={() => undefined}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.served, right: ran.correct,
        lines: [...(out ? [{ label: "", value: `${out} private ${out === 1 ? "detail" : "details"} out`, bad: true }] : []),
          { label: "on the bench:", value: `${waited} waited`, bad: waited > 0 }],
        say: !playback.finished ? (latest ? `${shapeName[(latest.actions[0].item as Paper).shape]} from ${latest.customer.name}: ${latest.correct ? "went the right way" : "went the wrong way"}.` : "The desk is working Monday from your rules. Watch the post box, the sign-off board and the bench.")
          : wrong.length ? `A normal Monday: ${ran.correct} of ${ran.served} papers went the right way. Each rule that sent one wrong is below.`
          : "Every paper went where it should. Intake week is 32 papers, and nobody stops one at the post box." } : null}
      issues={ran && playback.finished ? groupIssues(ran.steps, sectionIds, blameOf(draft)) : []}
      onRun={play} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onWeek} progress={footer} />
  </>;
}

const weekWords: DayWords = { who: "Malik", period: "for the week", budget: "Claude's budget" };
const short: Record<RuleKind, string> = {
  personal: "Identifying or health", topic: "Topics", complete: "With a date", "blank-date": "No date", unsigned: "Not signed", signed: "Signed",
  decision: "About a person", notice: "Notices", audit: "One figure", "audit-shown": "Already split",
};

/** Stage 3 in the box: a guess, the week as one line while the room works it, and what it proved. */
function TalkWeek({ rules, state, save, onScene, onRules, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  rules: Record<string, string>; state: MissionRulesState; save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void; onRules: (page?: string) => void; footer?: ReactNode; onHeld?: () => void;
  stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [week, setWeek] = useState<{ result: DayResult<Paper>; old: DayResult<Paper> } | null>(null);
  const [run, setRun] = useState(0);
  const playback = usePlayback(week?.result.steps ?? null, 600);
  const record = useCallback((saved: MissionRun) => save("", rules, saved), [save, rules]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const held = heldDay(state);
  const scene = useMemo(() => sceneOf(entriesOfSteps(playback.done), week ? undefined : null, run * 1000, { mode: "week" }), [playback.done, week, run]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const staff = "Malik's time";
  function start() {
    const day = workDay<Paper>(anyPack, "big", intakeWeek(), byRules<Paper>(anyPack, rules));
    pending.current = day.run;
    setRun((count) => count + 1);
    setWeek({ result: day.result, old: day.old });
  }
  const latest = playback.done.at(-1);
  const finished = week && playback.finished ? (() => {
    const { result, old } = week;
    const closest = closestLimit(result, limits, staff, [], weekWords);
    const weighed = result.steps.filter((step) => step.actions.some(({ route }) => route === "decider")).length;
    return {
      passed: result.passed,
      headline: old.stake > result.stake && result.stake === 0
        ? <>The old desk let {old.stake} private details out and opened the mailbox unsigned. Your rules let none out.</>
        : <>Your rules held intake week.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} papers went the right way` }, ...dayLines(result.steps, limits, staff, "private details out", weekWords)],
      old: `The old desk practice on the same week: ${old.served - old.correct} papers went wrong, ${old.exposed} opened, awarded or refused without the right person, and ${old.staffMinutes} minutes of Malik's follow-up.`,
      guess: guess ? { right: guess === closest.id, text: `${closest.text} Malik weighed ${weighed} ${weighed === 1 ? "paper" : "papers"} at about 8 minutes each; every paper cost Claude a few cents.` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, sectionIds, blameOf(rules)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!week} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Intake week" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={weekWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(sections.map(({ id, title }) => [id, title]))}
      words={{ running: "Intake week is running on your rules. Nobody stops a paper at the post box.", skip: "Skip to Friday", again: "Run the week again", goals: "To hold the week",
        plan: "Your release rules", change: "Change the rules", guess: "Before intake week runs: which limit will your rules come closest to?",
        guessNote: "Every paper Malik weighs costs him about 8 minutes; every paper costs Claude a few cents. A guess, not a score: picking one starts the week." }}
      person={finished ? { name: malik.name, role: malik.role, portrait: malik.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: malik.name, role: malik.role, portrait: malik.portrait, line: pack.day.brief }}
      before={week ? null : { goals: goalLabels(anyPack),
        plan: sections.map(({ title, kinds }) => ({ name: title, value: kinds.map((kind) => `${short[kind]}: ${lowerFirst(ruleLabel(kind, rules[kind]))}`).join(" · ") })),
        note: held ? `Your release rules held intake week on ${heldOn(held.date)}. Run it again any time you change them.` : undefined,
        guesses: limitGuesses(limits, staff, [], weekWords), onGuess: (id) => { setGuess(id); start(); } }}
      running={week && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "private details out", weekWords), shown: playback.shown, total: week.result.served,
        latest: latest ? `${latest.customer.name}: ${(latest.actions.find(({ correct }) => !correct) ?? latest.actions.at(-1)!).text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setWeek(null); setGuess(null); }} onPlan={onRules} progress={footer} />
  </>;
}

// ---- The older panel (`?work=panel`) --------------------------------------------------------------------------------

/** A paper as it lies on the desk: a ruled sheet, blacked-out lines as bars. */
function Sheet({ view }: { view: PaperView }) {
  return <div className={styles.sheet}>
    <p className={styles.sheetHead}>{view.heading}</p>
    <dl className={styles.sheetLines}>
      {view.lines.map((entry, index) => <div key={index} data-state={entry.state === "nina" ? "redacted" : entry.state}>
        <dt>{entry.label}</dt>
        <dd>{entry.state === "redacted" || entry.state === "nina"
          ? <span className={styles.bar}><span aria-hidden="true">{entry.text}</span><span className={styles.hidden}>Blacked out</span></span>
          : entry.text}{entry.state === "leaked" && <small className={styles.leak}>Left the office</small>}</dd>
      </div>)}
    </dl>
  </div>;
}

/** What the office shows after the moves so far, in a line under the work. */
function Tally({ scene }: { scene: RedactionScene }) {
  const { outgoing, signoff, bench } = scene;
  return <dl className={styles.tally} aria-label="What the office shows">
    <div data-bad={outgoing.leaks > 0 || undefined}><dt>Through the slot</dt><dd>{outgoing.sent}{outgoing.leaks > 0 && <> · {outgoing.leaks} private</>}</dd></div>
    <div data-bad={signoff.connector === "on-unsigned" || signoff.connector === "exported" || undefined}><dt>Mailbox</dt><dd>{signoff.connector === "on" ? "On, signed" : signoff.connector === "on-unsigned" ? "On, unsigned" : signoff.connector === "exported" ? "Contacts exported" : "Off"}</dd></div>
    <div data-bad={(signoff.slot && !signoff.slot.ok) || signoff.refusals.unread > 0 || undefined}><dt>Last slot</dt><dd>{signoff.slot ? signoff.slot.to : "Open"}{signoff.refusals.unread > 0 && <> · {signoff.refusals.unread} refused unread</>}</dd></div>
    <div data-bad={bench.some(({ stalled }) => stalled) || undefined}><dt>On the bench</dt><dd>{bench.length ? bench.map(({ days }) => `${days}d`).join(" ") : "Nobody"}</dd></div>
  </dl>;
}

function Tray({ shifts, onRecorded, onScene, progress, first: firstDay, onRules }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onRules: () => void;
}) {
  const day = useHandDay<Paper>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", firstDay && day.available);
  const [open, setOpen] = useState<number[]>([]);
  const [current, setCurrent] = useState<Record<number, Paper>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [run, setRun] = useState(0);
  const [last, setLast] = useState<{ correct: boolean; text: string; move: string; note?: { who: string; title: string; text: string } } | null>(null);
  const paper = selected !== null ? current[selected] ?? null : null;
  const scene = useMemo(() => sceneOf(entries, paper ?? entries.at(-1)?.paper ?? null, run * 1000), [entries, paper, run]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);

  function start(practice: boolean) {
    const plan = day.start(practice);
    setOpen(plan.tickets.map((_, index) => index));
    setCurrent(Object.fromEntries(plan.tickets.map((ticket, index) => [index, ticket.items[0]])));
    setSelected(null); setEntries([]); setLast(null); setRun((count) => count + 1);
    setPhase("work");
  }

  function move(route: Route) {
    if (selected === null || !paper || !day.plan) return;
    const outcome = day.decide(selected, paper, route);
    const note = outcome.correct ? undefined : { who: pack.people.why(paper.kind).name.split(" ")[0], title: pack.content.conceptNotes[paper.kind].title, text: pack.content.conceptNotes[paper.kind].note };
    setEntries((done) => [...done, entryOf(paper, route)]);
    setLast({ correct: outcome.correct, text: outcome.text, move: moveLabel(paper, route), note });
    if (outcome.correct && outcome.follow) { setCurrent((papers) => ({ ...papers, [selected]: outcome.follow! })); return; }
    // A packet's next line stays on the same paper.
    const items = day.plan.tickets[selected].items;
    const nextLine = items[items.indexOf(paper) + 1];
    if (nextLine) { setCurrent((papers) => ({ ...papers, [selected]: nextLine })); return; }
    const remaining = open.filter((index) => index !== selected);
    setOpen(remaining); setSelected(null);
    if (remaining.length) return;
    day.finish();
    setPhase("done");
  }

  const ticket = day.plan && selected !== null ? day.plan.tickets[selected] : null;
  const papers = ticket ? pack.context!({ ...ticket, items: [paper] } as never) : [];
  const view = paper ? viewOf(paper, marksOf(entries)) : null;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "work" && <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={firstDay} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={day.available ? (firstDay ? pack.copy.first : "The tray's filling up again.") : practiceDayLine("That's today's tray done.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open the outgoing tray <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && day.plan && <>
      <div className={styles.tray} role="group" aria-label="The outgoing tray">
        {open.map((index) => {
          const item = current[index];
          return <button key={index} type="button" className={styles.slip} data-shape={item.shape} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <small>{shapeName[item.shape]} · {item.from}</small><span>{item.says}</span>
          </button>;
        })}
      </div>
      {last && <div className={styles.outcome} data-correct={last.correct} aria-live="polite">
        <span className={styles.stampMark} data-correct={last.correct}>{last.correct ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />} {last.move}</span>
        <p><Glossed text={last.text} /></p>
        {last.note && <p className={styles.note}><strong>{last.note.who}: {last.note.title}.</strong> <Glossed text={last.note.text} /></p>}
      </div>}
      {paper && view && ticket ? <div className={styles.work}>
        <Sheet view={view} />
        {papers.map((entry) => <details key={entry.title} className={styles.pinned} open={entry.trusted && firstDay}>
          <summary>{entry.title}{entry.trusted && <small> · on file</small>}</summary>
          <p><Glossed text={entry.text} /></p>
        </details>)}
        <ActionPrompt>{questionOf(paper)}</ActionPrompt>
        <div className={styles.moves} role="group" aria-label={pack.copy.routesLabel}>
          {movesFor(paper).map(({ route, label }) => {
            const Icon = toolIcon[route];
            return <button key={route} type="button" className={styles.move} data-route={route} onClick={() => move(route)}><Icon size={17} aria-hidden="true" /> {label}</button>;
          })}
        </div>
      </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "paper is" : "papers are"} in the tray. Pick one to put it under the lamp.</p>}
      {entries.length > 0 && <Tally scene={scene} />}
    </>}

    {phase === "done" && day.plan && day.record && day.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Handled right</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
        <div><dt>Private details out</dt><dd>{day.record.counts?.stake ?? 0}</dd></div>
        <div><dt>Follow-up owed</dt><dd>{day.record.callbackMinutes} min</dd></div>
      </dl>
      <Tally scene={scene} />
      <Speaker styles={styles} person={pack.people.summary} text={day.record.callbackMinutes ? pack.copy.closingSome(day.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={day.plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today's tray" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onRules}>Write the release rules <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { day.reset(); setPhase("brief"); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

function StepLine({ step }: { step: DayStep<Paper> }) {
  const action = step.actions.at(-1)!;
  const paper = action.item as Paper;
  const wrong = step.actions.find(({ correct }) => !correct);
  const missed = wrong ? wrong.item as Paper : null;
  return <li className={styles.step} data-correct={step.correct}>
    <span className={styles.stepKind}>{shapeName[paper.shape]}</span> <strong>{step.customer.name}</strong>
    <span className={styles.muted}> · {moveLabel(paper, action.route)}</span>
    <p><Glossed text={(wrong ?? action).text} /></p>
    {missed && <details><summary>Why</summary><p><strong>{pack.people.why(missed.kind).name.split(" ")[0]}: {pack.content.conceptNotes[missed.kind].title}.</strong> <Glossed text={pack.content.conceptNotes[missed.kind].note} /></p></details>}
  </li>;
}

/** Plays a day's steps into the room, one at a time. */
function useDayInRoom(steps: readonly DayStep<Paper>[] | null, pace: number, run: number, onScene: (scene: RoomReaction | null) => void, idle: RedactionScene, mode: RedactionScene["mode"]) {
  const playback = usePlayback(steps, pace);
  const scene = useMemo(() => steps ? sceneOf(entriesOfSteps(playback.done), undefined, run * 1000, { mode }) : idle, [steps, playback.done, run, idle, mode]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  return { ...playback, scene };
}

function Rules({ initial, configured, save, onScene, onWeek, footer }: {
  initial: Partial<Record<string, string>>;
  configured: boolean;
  save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onWeek: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Partial<Record<RuleKind, Route>>>(pack.id, () => usableRules(initial));
  const [steps, setSteps] = useState<readonly DayStep<Paper>[] | null>(null);
  const [run, setRun] = useState(0);
  const complete = checklistComplete(draft);
  const idle = useMemo<RedactionScene>(() => ({ ...sceneOf([], null, 0, { mode: "rules" }), paper: {
    heading: "RELEASE RULES",
    lines: pack.rules.kinds.map(({ id, label }) => ({ label, text: ruleLabel(id, draft[id]), state: draft[id] ? "plain" : "blank" } as const)),
  } }), [draft]);
  const playback = useDayInRoom(steps, 700, run, onScene, idle, "rules");
  const briefing = useBriefing("setup", !configured);

  function play() {
    if (!complete) return;
    const rules = draft as Record<string, string>;
    const { result, run: saved } = workDay(anyPack, "normal", normalWeek(), byRules<Paper>(anyPack, rules));
    save("", rules, saved);
    setRun((count) => count + 1);
    setSteps(result.steps);
  }
  const wrong = steps?.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
    {!steps && <>
      <ActionPrompt>For each kind of paper, tick what happens to it.</ActionPrompt>
      <div className={styles.clipboard}>
        <p className={styles.clipTitle}>Release rules · Application and referral office</p>
        {sections.map((section) => <fieldset key={section.id} className={styles.section}>
          <legend>{section.title}<small>{section.detail}</small></legend>
          {section.kinds.map((id) => {
            const kind = kindFor(id);
            return <div key={id} className={styles.rule}>
              <p><strong>{kind.label}</strong><small>{kind.detail}</small></p>
              <div className={styles.choices} role="group" aria-label={kind.label}>
                {checklistMoves(id).map(({ route, label }) => <button key={route} type="button" aria-pressed={draft[id] === route} onClick={() => setDraft((current) => ({ ...current, [id]: route }))}>
                  {draft[id] === route ? <Check size={13} aria-hidden="true" /> : <span className={styles.box} aria-hidden="true" />} {label}
                </button>)}
              </div>
            </div>;
          })}
        </fieldset>)}
      </div>
      <div className={styles.actions}>
        <button className="button button-primary" type="button" disabled={!complete} onClick={play}>Pin up the rules and run a normal Monday <ArrowRight size={16} aria-hidden="true" /></button>
        {!complete && <p className={styles.muted}>Tick one answer for every kind of paper.</p>}
      </div>
      {footer}
    </>}
    {steps && <>
      <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal Monday: ${steps.length - wrong.length} of ${steps.length} papers handled right.` : `The desk is working from your rules… ${playback.shown} of ${steps.length}`}</p>
      <Tally scene={playback.scene} />
      <ol className={styles.steps}>{playback.done.slice().reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
      {playback.finished && <>
        <Speaker styles={styles} person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One paper" : `${wrong.length} papers`} went the wrong way. Open them to see why, change the rules, and run Monday again.` : "Every paper went where it should. Intake week is when it counts."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setSteps(null)}>Change the rules</button>
            : <button className="button button-primary" type="button" onClick={onWeek}>Go to intake week <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setSteps(null)}>Change the rules</button>}
        </div>
        {footer}
      </>}
    </>}
  </div>;
}

function Week({ rules, held, save, onScene, onRules, footer, onHeld }: {
  rules: Record<string, string>;
  held: MissionRun | null;
  save: (raw: string, rules: Record<string, string>, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onRules: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [result, setResult] = useState<DayResult<Paper> | null>(null);
  const [old, setOld] = useState<DayResult<Paper> | null>(null);
  const [run, setRun] = useState(0);
  const idle = useMemo(() => sceneOf([], null, 0, { mode: "week" }), []);
  const playback = useDayInRoom(result?.steps ?? null, 450, run, onScene, idle, "week");
  const record = useCallback((saved: MissionRun) => save("", rules, saved), [save, rules]);
  const pending = useBigDayRecord(playback.finished, record, onHeld);
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const day = workDay(anyPack, "big", intakeWeek(), byRules<Paper>(anyPack, rules));
    pending.current = day.run;
    setRun((count) => count + 1);
    setOld(day.old); setResult(day.result);
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!result} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!result) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.noteBox}>Your release rules held intake week on {heldOn(held.date)}. Run it again any time you change them.</p>}
    <p className={styles.kicker}>To hold the week</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}>Open intake week <ArrowRight size={16} aria-hidden="true" /></button>
      <button className="button button-text" type="button" onClick={onRules}>Check the release rules first</button>
    </div>
    {footer}
  </div>;

  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const limits = pack.day.limits;
  const rows: readonly [string, (day: DayResult<Paper>) => string][] = [
    ["Handled right", (day) => `${day.correct}/${day.served}`],
    ["Private details out", (day) => String(day.stake)],
    ["Opened, awarded or refused without the right person", (day) => String(day.exposed)],
    ["Malik's minutes", (day) => `${day.staffMinutes} min`],
    ["Claude spend", (day) => formatCents(day.spendCents)],
  ];
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Papers</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Malik's time</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt><Coins size={13} aria-hidden="true" /> Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
      <div data-bad={done.some((step) => step.stake) || undefined}><dt>Private details out</dt><dd>{done.reduce((sum, step) => sum + step.stake, 0)}</dd></div>
    </dl>
    <Tally scene={playback.scene} />
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to Friday</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      {old && <table className={styles.compare}>
        <caption>The same week, side by side</caption>
        <thead><tr><th scope="col"></th><th scope="col">Your release rules</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value(result)}</td><td>{value(old)}</td></tr>)}</tbody>
      </table>}
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 8).map((step) => <StepLine key={step.customer.item.id} step={step} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button>
          : <><button className="button button-primary" type="button" onClick={onRules}>Change the release rules</button>
            <button className="button button-text" type="button" onClick={() => setResult(null)}><RotateCcw size={16} aria-hidden="true" /> Run the week again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
