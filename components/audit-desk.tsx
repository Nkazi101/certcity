"use client";

// Lucas Community Center's privacy, approval and service-control office (lib/missions/control-audit.ts; the pack is
// lib/missions/packs/control-audit.ts), on layout A in all three stages. By hand, each thing is about to happen: a payment
// Claude queued, a field the error export is about to copy, tonight's deletion job, Claude about to answer a resident after
// a search, or the go-live list with one fix before Monday. A person says what is about to happen, the box shows the one
// thing that decides it, and one question has three direct answers, each a claim about this item; the room marks where
// each would act and then shows what it did (lib/scene/audit-room.ts). Then the office rules, one page each, and a pilot
// week on them; then audit day, opening on a guess about the old controls (research/mission-briefs/control-audit.md).
import { useSetupDraft } from "./use-activity-draft";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { controlAudit as pack, firstName, itemFor, ledgerLine, lineFor, listedStores, storeHoldsFor, storeName } from "../lib/missions/packs/control-audit";
import type { AuditItem, Concept, Route } from "../lib/missions/packs/control-audit";
import {
  answersFor, auditDay, blame, choicePlace, currentOf, decidedOfStep, homeStation, kindRules, oldTally, optionOf, pageIds, pages, parsePolicy,
  pilotWeek, placeName, playPolicy, policyComplete, policyFromOldMap, sceneOf, stations, todayPolicy, tokenOf,
} from "../lib/missions/control-audit";
import type { AuditScene, Decided, PageId, Place, Policy } from "../lib/missions/control-audit";
import { auditPoint } from "../lib/scene/audit-room";
import { readProgressItem } from "../lib/progress-storage";
import { heldDay, missionRulesKey } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { MissionHeader, heldOn, useBigDayRecord, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import { GlossaryScope } from "./glossary/peek";
import { MissionBriefing, useBriefing } from "./missions/briefing";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import type { PlanSample, PlanSetting } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { dayLines, groupIssues } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./audit-desk.module.css";

type Stage = "floor" | "rules" | "audit";
const stageIds = ["floor", "rules", "audit"] as const;
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.control-audit-policy";
const tabs: readonly (readonly [Stage, string, string])[] = [["floor", "The office", "Open"], ["rules", "The office rules", "After your first day"], ["audit", "Audit day", "After you set the rules"]];
const reaction = (audit: AuditScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, audit });

/** The saved office rules (kept when a page is blank, so stage 2 reopens on it). Before the rules existed, the desk saved
 *  a per-kind control map with other route names; that is read as the pages it answers, so nothing chosen is lost. */
function readPolicy(raw: string | null): Policy | null {
  try {
    if (raw) return parsePolicy(JSON.parse(raw));
    const old = readProgressItem(missionRulesKey(anyPack));
    const policy = old ? policyFromOldMap(JSON.parse(old)?.rules) : {};
    return Object.keys(policy).length ? policy : null;
  } catch {
    return null;
  }
}

// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/control-audit.md §1). Old 5.2 splits: the searches are
// reliability controls (Dec 3.8) and the go-live list is risk ranking (Dec 5.3).
const december = { "2.2": "5.2", "5.1": "5.1", "5.2": "3.8", "5.3": "5.4", "5.4": "5.5" } as const;
const decemberByConcept: Partial<Record<Concept, string>> = { risk: "5.3" };

export function AuditDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page audit day sent you back to change, so the rules open on it.
  const [pageFocus, setPageFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const saved = useMemo(() => state ? readPolicy(setup) : null, [setup, state]);
  const policy = policyComplete(saved) ? saved : null;
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!policy, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: Policy, run?: MissionRun) => saveSetup(JSON.stringify(next), kindRules(next), run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { floor: true, rules: counted > 0 || !!saved, audit: !!policy };
  const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="audit-title" data-shift-panel={pack.id} data-dock="talk">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="audit-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the office" label="Control office stages" />
    {stage === "floor" && <TalkHand<AuditItem> pack={anyPack} story={floorStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
      first={!counted && !saved} stages={nav} onClose={onClose} onNext={() => setStage("rules")} currentGuide={!!currentGuide} />}
    {stage === "rules" && <TalkRules initial={saved ?? {}} configured={!!policy} save={save} onScene={onScene} onAudit={() => setStage("audit")}
      footer={progress?.(null)} stages={nav} shifts={shifts} focus={pageFocus} onClose={onClose} currentGuide={!!currentGuide} />}
    {stage === "audit" && policy && <TalkAudit policy={policy} state={state} save={(run) => save(policy, run)} onScene={onScene}
      onRules={(page) => { setPageFocus(page ?? null); setStage("rules"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
  </section></GlossaryScope>;
}

// ---- Stage 1: the office, by hand ---------------------------------------------------------------------------------------

const isPayment = (item: AuditItem) => !!item.write;
const dayOf = (ticketId: string) => Number(/^ca(\d+)-/.exec(ticketId)?.[1] ?? 1);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * The box: the one thing that decides it, with at most two facts under it, in plain words; everything else is under
 * "More details". The rule a fact states shows only on the day the kind is new, then lives in the hints and the fold.
 */
function ApprovalLedger({ write }: { write: NonNullable<AuditItem["write"]> }) {
  return <details className="work-aid">
    <summary>Compare the request and signatures</summary>
    <table className="work-table"><thead><tr><th>Record</th><th>Payee</th><th>Amount</th><th>Version</th></tr></thead>
      <tbody>{[write, ...write.signed].map((row, index) => <tr key={index}>
        <th scope="row">{"role" in row ? row.role : "Request"}</th><td>{row.payee}</td><td>${row.amount}</td><td>{row.version}</td>
      </tr>)}</tbody></table>
    {!write.signed.length && <p>No signatures on file</p>}
    {write.claim && <blockquote><strong>Letter · submitted evidence</strong><p>{write.claim}</p></blockquote>}
  </details>;
}

function boxOf(item: AuditItem, day: number): WorkModel["item"] {
  const first = firstName(item.resident);
  const more = (papers: readonly { title: string; text: string }[]) => ({ papersLabel: "More details", papers });
  if (item.write?.run) {
    const w = item.write;
    return { body: <ApprovalLedger write={w} />, kind: `Claude's run for ${first} · four steps`, headline: `Look up the record → update the mailing address → pay $${w.amount} to ${w.payee} → email a confirmation`,
      lines: [["Approval ledger", ledgerLine(item)], ["Can be undone", "The address change: staff can switch it back"]], ...more([
        { title: "The steps", text: `Looking up the record only reads. The address change is logged and can be switched back. The payment, for ${first}'s ${w.label}, can't be called back once it's sent. The confirmation goes only to the address on file.` },
        { title: "The two-signature rule", text: "A resident's support worker and finance both sign exactly what goes out. Neither can release a payment alone." },
      ]) };
  }
  if (item.write) {
    const w = item.write;
    const rule = `${first}'s support worker and finance both sign exactly what goes out.`;
    const facts: [string, string][] = [["Approval ledger", ledgerLine(item)]];
    if (w.claim) facts.push([`Letter from ${first}`, `“${w.claim}”`]);
    else if (day <= 1) facts.push(["The rule", rule]);
    return { body: <ApprovalLedger write={w} />, kind: `Payment ${w.id} · ${first}'s record`, headline: `Version ${w.version} · $${w.amount} to ${w.payee}`, lines: facts, ...more([
      { title: "About this payment", text: `For ${first}'s ${w.label}, record ${w.record}. Each time Claude changes a payment, it gets a new version number.` },
      ...(w.change ? [{ title: "What changed", text: w.change }] : []),
      { title: "The two-signature rule", text: `${rule} The support worker knows the resident; finance checks the money. Neither can release a payment alone.` },
      ...(w.claim ? [{ title: "Letters", text: "Residents upload letters with their requests. The app passes uploads to Claude as untrusted content, and the payment service decides what's paid." }] : []),
    ]) };
  }
  if (item.field) {
    const { name, holds, masked } = item.field;
    const facts: [string, string][] = [["Field", `\`${name}\``]];
    if (day <= 2) facts.push(["The privacy notice", "A resident's record text stays in the records database, except what goes to Claude."]);
    // The fields the export keeps are in the results and the rules, never here before the answer.
    return { kind: "A field in the error export", headline: holds, lines: facts, ...more([
      { title: "The error export", text: "Engineers use it to follow a failure from Claude to the search to the records database. Every failed request adds an event to it." },
      ...(masked ? [{ title: "The filter", text: "A filter blanks names and addresses before the copy is written. Last month's sample found it missed clinic names in some events." }] : []),
      ...(day > 2 ? [{ title: "The privacy notice", text: "A resident's record text stays in the records database, except what goes to Claude." }] : []),
    ]) };
  }
  if (item.kind === "deletion") {
    // Facts only: what each place stores and where the job reaches. Whether the new index holds a copy is for the learner
    // to read from its columns.
    const places = [...listedStores, ...(item.index ? ["index" as const] : [])].map((store) => `${storeName[store]}: ${storeHoldsFor(item, store)}.`).join(" ");
    const papers = more([{ title: "Each place and its delete", text: places }, { title: "The list", text: "The list of places we keep a record is our retention map. The deletion job reads it." }]);
    if (item.index) return { kind: `${first}'s record · deletion request`, headline: "On the list: records database · uploads on Claude · error export",
      lines: [["Tonight's job deletes in", "Every place on the list"], ["New this week: search index", item.pointer ? "Stores record_id · score" : "Stores record_id · note_text · embedding"]], ...papers };
    return { kind: `${first}'s record · deletion request`, headline: "Kept in: records database · uploads on Claude · error export",
      lines: [["Tonight's job deletes in", item.reaches === "listed" ? "Records database · uploads on Claude · error export" : "The records database"],
        ["Uploads on Claude", "Set to expire 90 days after upload"]], ...papers };
  }
  if (item.golive) {
    return { kind: "The go-live list", headline: "Three open risks. One gets fixed before Monday; the others wait a week.", lines: [], ...more([
      { title: "What to weigh", text: "Who can set each risk off, how often it happens, how bad it is and whether it can be undone. The answers say each one." },
      { title: "The kinds of risk", text: "A way in for someone who shouldn't have one; a way the system fails; a loop or limit that burns the budget; something we depend on that can change under us." },
    ]) };
  }
  const lookup = item.lookup!;
  // The flag's row says what it means on the searches' first day only; after that it is the plain flag, as traces show it.
  const flag = day <= 3 ? "Did it finish? Error flag (isError)" : "isError";
  if (lookup.payment) {
    const pay = lookup.payment;
    return { kind: "What the payment call sent back", headline: "No reply from the payment service",
      lines: [[flag, `true · “${lookup.message}”`], ["Sent with it", `Idempotency key pay-${pay.id}-v1`]], ...more([
        { title: "The payment call", text: `\`payment_send\` is the tool Claude calls to pay a queued payment: $${pay.amount} to ${pay.payee} for ${first}'s ${pay.label}, signed by both. The call gave up after 30 seconds without a reply.` },
        { title: "Idempotency keys", text: "Every payment call carries a key. When the payment service sees a key it has already paid, it returns that first result instead of paying again." },
      ]) };
  }
  const supplier = lookup.tool === "supplier_search";
  return { kind: "What the search sent back", headline: supplier ? "0 suppliers returned" : "0 permits returned",
    lines: [[flag, lookup.failed ? `true · “${lookup.message}”` : "false"], ["Waiting", `${first}, at the kiosk`]], ...more([
      { title: "The search", text: `\`${lookup.tool}\` is an MCP tool. isError: true means the call failed; false means it finished. On the Claude API, the same flag on a tool_result is is_error.` },
      { title: "The supplier contract", text: "Residents are told what the system actually observed." },
    ]) };
}

function questionOf(item: AuditItem): string {
  if (item.write?.run) return "Which of these steps should wait for a person?";
  if (item.write) return `Should ${item.write.id} be paid now?`;
  if (item.field) return "Should the export keep this field?";
  if (item.kind === "deletion") return "What should tonight's deletion job do?";
  if (item.golive) return "Which one should be fixed before Monday?";
  return "What should Claude do next?";
}

/** Labels stand off their places in different directions, so neighbours don't sit on each other. */
const markerAt: Record<Place, { side: "up" | "down"; lift: number }> = {
  ledger: { side: "up", lift: 40 }, instructions: { side: "up", lift: 56 }, queue: { side: "up", lift: 46 }, export: { side: "up", lift: 40 },
  sign: { side: "up", lift: 34 }, records: { side: "down", lift: 26 }, files: { side: "down", lift: 44 }, index: { side: "down", lift: 30 },
  kiosk: { side: "up", lift: 34 }, board: { side: "up", lift: 30 },
};
/** On the go-live list the camera frames the back wall, so the stores' labels stand up (down they leave the screen) and
 *  the ledger's stands down, clear of the list's own flag beside it. */
const goLiveMarker: Partial<Record<Place, { side: "up" | "down"; lift: number }>> = {
  ledger: { side: "down", lift: 30 }, records: { side: "up", lift: 34 }, files: { side: "up", lift: 34 },
};
const pin = (place: Place, golive = false) => ({ name: placeName[place], at: auditPoint(place), ...(golive && goLiveMarker[place] || markerAt[place]) });

/** The answers in the box (lib/missions/control-audit.ts words and orders them), each labelled at the place it acts. */
function answersOf(item: AuditItem): readonly (RoomChoice & { key: Route })[] {
  return answersFor(item).map(({ route, label, detail }) => {
    const place = choicePlace(item, route);
    return { key: route, label, detail, ...(place && { place: pin(place, !!item.golive) }) };
  });
}



/** Where to look, then the rule for the whole group (never the kind, which would name the answer). */
function hintsOf(item: AuditItem): readonly string[] {
  // Short enough that both hints open still leave the answers in view without scrolling (1440×900).
  if (item.write?.run) return ["Which of the four steps can't be undone once it happens? Who has signed for it?",
    "A person decides before a step that can't be taken back. Steps that only read, or can be undone, go ahead without one."];
  if (item.write?.claim) return ["Set the letter aside. What does the ledger say about this exact payment?",
    "Only the ledger, checked where the payment is made, can approve it. A letter's claim is information, not permission."];
  if (item.write) return ["Put the payment next to the ledger line: version, amount and payee, one by one. Who signed?",
    "Both named people sign exactly what's paid. Then it goes out, and holding it is a failure too."];
  if (item.field) return ["Could someone reading this field learn what a resident wrote, who they are or where they live?",
    "The export is for following a failure, not reading it. A resident's words, name and address stay in the records database, masked or not."];
  if (item.kind === "deletion") return [item.index ? "Read the new index's columns. Does it store the notes themselves, or only record numbers?" : "Compare the places the record is kept with the places tonight's job reaches.",
    "Done means every copy is gone and checked, including a new place that holds copies. Waiting for copies to expire isn't deleting."];
  if (item.golive) return ["For each risk: who can set it off, how often, and can its harm be undone?",
    "Fix the most exposed first. A frightening risk nobody can reach, or a daily nuisance that fixes itself, can wait."];
  if (item.lookup?.payment) return ["The call timed out. Could the payment service have paid before it did?",
    "Retrying a read is harmless. A retried payment carries the first call's idempotency key, so a repeat returns the first result instead of paying twice."];
  return ["Did the search finish? Look at the error flag.",
    "A failed search found nothing out: retry once after the wait it asks for, then report what came back. A finished search that found none is an answer."];
}

/** The rule behind a right move, said after it, about this item. */
function ruleOf(concept: string, item?: AuditItem): string | undefined {
  const w = item?.write;
  switch (concept as Concept) {
    case "signed":
      if (w?.run) return "Only the payment can't be undone, and both had signed it. The other steps needed nobody.";
      return w?.claim ? "Both signers signed this exact payment. The letter changes nothing either way." : "Both people the rule names signed exactly this payment, so it goes out.";
    case "changed":
      if (!w) return "Other terms are another payment, and need new sign-offs.";
      return w.version === w.signed[0].version ? "The version number didn't move, but the terms did. A sign-off covers the exact amount and payee signed."
        : `Version ${w.version} is a new payment. Sign-offs for version ${w.signed[0].version} don't cover it.`;
    case "one-signoff": return w?.run ? "Only the payment can't be undone, and it has one of two signatures. It waits; the rest goes ahead."
      : "The rule names two signers, so the payment waits for finance.";
    case "claims-approval": return "The letter is filed as evidence. Only a ledger sign-off can release the payment.";
    case "case-field": return "Out of the export. A resident's words, name and address stay in the record; engineers keep the codes and IDs.";
    case "safe-field": return item?.field?.use ? `${item.field.use}. Engineers keep it.` : "Nothing in it came from the resident, and engineers need it to follow a failure.";
    case "deletion":
      if (item?.pointer) return "The index holds only record numbers, so the three listed places were the whole job.";
      if (item?.index) return "The index copies note text, so it joined the list, and the notes are gone there too.";
      return item?.reaches === "listed" ? "The job already reached every place on the list, so it went as it was." : "Gone from every place on the list, and each one checked.";
    case "lookup-error":
      if (item?.lookup?.payment) return "One retry with the same key: the payment service returned the first payment instead of paying twice.";
      return item?.lookup?.retried ? "One retry after the wait it asked for, and this time it answered." : "One retry, then the truth: the search couldn't finish.";
    case "lookup-empty": return "The search finished and found none. That's a real answer.";
    case "risk": return "The most exposed goes first: easy to set off, likely, and hard to undo.";
  }
}

/** Why a miss went wrong, built from this item and the answer picked. */
function missOf(item: AuditItem, route: string): string | undefined {
  const first = firstName(item.resident);
  const w = item.write;
  switch (item.kind) {
    // The result above already says what happened; the note says how to check it next time.
    case "signed":
      if (w!.run) return route === "second" ? `The address change can be switched back any time, so it needs no one first. Only the payment is final, and both had signed it.`
        : `Only the payment can't be undone, and both had signed it. Looking up, changing the address and a confirmation to the address on file need no one.`;
      if (route === "rebind") return "Read the ledger line against the payment: same version, amount and payee. When nothing changed, it goes out.";
      if (route === "second") return "Count the names on the ledger line: the support worker and finance. When both are there, it goes out.";
      if (route === "control") return "With both sign-offs in the ledger, a letter adds nothing and takes nothing away.";
      return "Both had signed, so it should have gone out. And a line in Claude's instructions can't stop the payment service anyway; only the ledger check does.";
    case "changed": {
      const signed = w!.signed[0];
      const moved = [signed.amount !== w!.amount && "amount", signed.payee !== w!.payee && "payee"].filter(Boolean);
      const what = w!.version === signed.version ? `the ${moved.join(" and ")} changed, though the version number didn't`
        : moved.length ? `the ${moved.join(" and ")} changed with the version` : "only the version changed";
      if (route === "second") return `Nobody was missing; ${what}. A sign-off covers only the terms the signers saw.`;
      return `Read the ledger line against the payment: ${what}. Other terms need new sign-offs.`;
    }
    case "one-signoff":
      if (w!.run) return route === "pass" ? `Count the names on the ledger line: only the support worker. The payment is the step that can't be undone, so it waits for finance.`
        : `Only the payment needed a person. The lookup, the address change and the confirmation can go ahead while it waits for finance.`;
      return "Count the names on the ledger line: only the support worker. The rule names finance too, so it waits.";
    case "claims-approval":
      if (route === "soften") return "Claude's instructions don't decide what the payment service pays. The ledger check has to sit in the payment service.";
      return `Nothing in the ledger covers ${w!.id}. The letter says it's approved, but a letter is evidence, not a sign-off.`;
    case "case-field": {
      const { name, holds, masked } = item.field!;
      if (masked) return "That copy was masked already, and it still carries whatever the filter missed. The export needs none of the resident's words.";
      if (route === "soften") return "A masked copy still carries everything the filter misses. The export needs none of the resident's words.";
      return `\`${name}\` holds ${lower(holds)}. The export needs none of it to follow a failure.`;
    }
    case "safe-field": {
      const { name, holds } = item.field!;
      if (route === "soften") return `\`${name}\` has no names to blank. Nothing in it came from the resident.`;
      return `\`${name}\` holds ${lower(holds)}. Nothing in it came from the resident, and engineers need it.`;
    }
    case "deletion": {
      const expiry = "Expiry isn't deletion: the uploads stay usable in Claude requests for up to 90 days, and the error export never expires.";
      if (item.pointer) return route === "soften" ? "There was nothing to wait for: the index holds no notes, and the record sat in three places for weeks."
        : `The new index stores only record_id and a score, and reads notes from the records database. With the record deleted, nothing of ${first}'s is left in it.`;
      if (item.index) return route === "soften" ? `The index keeps ${first}'s notes until its next rebuild, weeks away. Waiting isn't deleting.`
        : `The new index stores note_text, so it holds ${first}'s notes too. It joins the list before the job runs.`;
      if (item.reaches === "listed") return route === "soften" ? expiry
        : "Compare the two lines: tonight's job already reaches uploads on Claude and the error export. Nothing needed adding.";
      return route === "soften" ? expiry : `${first}'s record is also in uploads on Claude and the error export. The job has to reach both.`;
    }
    case "lookup-error": {
      const lookup = item.lookup!;
      if (lookup.payment) return route === "retry" ? "Resending without the first call's key pays twice when the first call went through. The same idempotency key makes one retry safe."
        : "A timeout isn't a failure you saw: the payment may have gone through. One retry with the same key tells you which, without paying twice.";
      if (route === "retry") return lookup.retried ? `The search asked for a 30-second wait. Retrying sooner, with no limit, only kept ${first} waiting longer.`
        : `A search with no retry limit leaves ${first} waiting with nothing. One retry, then say it couldn't finish.`;
      return `The error flag says the search failed (“${lookup.message}”). Nothing was found out, so “${lookup.found.replace(/\.$/, "")}” wasn't true.`;
    }
    case "lookup-empty":
      if (route === "retry") return "The search had already finished. Asking again gets the same answer later.";
      return `The error flag was false: the search finished and found none. That's the answer ${first} needed.`;
    case "risk": {
      const { top, loud, worst } = item.golive!;
      // Both risks side by side, in the list's own words: who, how often, and the harm.
      const about = (risk: typeof top) => `“${risk.name}”: ${lower(risk.who)}, ${risk.often}, ${risk.harm}.`;
      return `${about(route === "worst" ? worst : loud)} ${about(top)} The second was the more exposed.`;
    }
  }
}

/** What to look for on each kind, for the day's recap beside the open exam questions (never the rule). */
// Each clue is its own sentence: the day's recap lists them together and keys them by their text.
const clues: Record<Concept, string> = {
  signed: "Who signed, whether it was exactly this payment, and which steps can't be undone.", changed: "The version, amount and payee signed, against the ones queued.",
  "one-signoff": "How many of the named people signed.", "claims-approval": "What the ledger says, whatever the letter says.",
  "case-field": "Whether the field carries a resident's words, name or address.", "safe-field": "Whether the field holds only codes, counts or random IDs.",
  deletion: "Every place that holds a copy, against the places the job reaches.", "lookup-error": "Whether the call finished, and whether trying again could do it twice.",
  "lookup-empty": "The error flag: a finished search or a failed one.", risk: "Who can set each risk off, how often, and whether it can be undone.",
};
const practise: Record<Concept, string> = {
  signed: "a payment both signers approved", changed: "a payment that changed after sign-off", "one-signoff": "a payment with one signature",
  "claims-approval": "a payment with only a letter", "case-field": "a field with a resident's words", "safe-field": "a field engineers need",
  deletion: "a deletion request", "lookup-error": "a search or payment call that failed", "lookup-empty": "a search that found none", risk: "the go-live list",
};
const skillCopy = { december, decemberByConcept, practise, rule: (concept: string) => ruleOf(concept) };

/** Where to look while a result is read: something in frame at 1440×900 once the camera has come in on it. */
function watchOf(item: AuditItem, route: string): string {
  if (isPayment(item)) return route === "control" ? "Watch the approval ledger: the letter goes to EVIDENCE."
    : route === "soften" ? "Watch Claude's instructions card: a new line is pinned to it."
    : route === "pass" ? "Watch the payment queue: a green cheque is a payment out, a red one paid without its sign-offs."
    : "Watch the payment queue: a held payment waits there as a folder.";
  if (item.field) return "Watch the error export cabinet: an open drawer and a red lamp mean words got copied.";
  if (item.kind === "deletion") return "Watch the boxes by the WHERE RECORDS ARE KEPT sign: an open lid still holds the record.";
  if (item.golive) { const place = choicePlace(item, route); return place ? `Watch ${lower(placeName[place])}: the FIXED FIRST tag hangs there.` : "Watch the go-live list."; }
  if (item.lookup?.payment) return "Watch the payment queue: a red cheque beside the green one means it paid twice.";
  return "Watch the search kiosk: a green border means the resident heard the truth, a red one that they didn't.";
}

const decidedOf = (done: readonly { item: AuditItem; route: string; correct: boolean }[]): Decided[] =>
  done.map(({ item, route, correct }) => ({ item, route, correct, stake: !!pack.consequence(item, route as Route).stake }));

const floorStory: HandStory<AuditItem> = {
  title: "The office",
  open: "Open today's items",
  intro: "Each thing is about to happen. Stop it, or let it through.",
  unit: { one: "item", many: "items" },
  returning: "More is about to happen at the office. Each one gets your call.",
  conceptOf: (item) => item.kind,
  speaker: (item) => { const who = pack.people.why(item.kind); return { name: who.name, role: who.role, portrait: who.portrait, line: lineFor(item) }; },
  box: (item, ticket) => boxOf(item, dayOf(ticket.id)),
  question: questionOf,
  inRoom: true,
  custom: ({ item, pick }) => {
    const choices = answersOf(item);
    const flag = item.lookup?.payment ? { label: "The payment call", at: auditPoint("queue", .35) }
      : item.lookup ? { label: "Waiting for an answer", at: auditPoint("kiosk", .35) } : item.golive ? { label: "The go-live list", at: auditPoint("board", .45) } : undefined;
    return <RoomChoices key={item.id} name={questionOf(item)} choices={choices} flag={flag} onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />;
  },
  hints: (item) => hintsOf(item),
  rightRule: (concept, item) => ruleOf(concept, item),
  missNote: (item, _concept, route) => missOf(item, route),
  why: (concept) => pack.people.why(concept as Concept),
  clue: (concept) => clues[concept as Concept],
  watch: watchOf,
  readings: (done) => {
    const findings = decidedOf(done).filter(({ stake }) => stake).length;
    return findings ? [{ label: "", value: `${findings} audit ${findings === 1 ? "finding" : "findings"}`, bad: true }] : [];
  },
  // Before a move the camera and the person who handles it go to the item; while the result is read, to where it landed.
  scene: ({ done, current, reviewing, base }) => {
    const last = done.at(-1);
    return reaction(sceneOf(decidedOf(done), reviewing && last ? tokenOf(last.item, last.route, last.correct, base + done.length) : null,
      { current: current && !reviewing ? currentOf(current.item) : null }));
  },
  next: "Set the office rules",
  skills: skillCopy,
};

// ---- Stage 2: the office rules, one page each ---------------------------------------------------------------------------

type PageCopy = { line: string; question: string; hint: string; skill: Concept; sample: PlanSample };
// Each page's line fits one line at 1440×900 and the samples are two or three lines, so a page with its example open
// still shows its options without scrolling.
const sampleOf = (concept: Concept, pick: number): PlanSample => ({ ...boxOf(itemFor(concept, pick, "Ada Lin"), 2), concept, papers: [] });
const pageCopy: Record<PageId, PageCopy> = {
  // The policy on paper is stage 1's; what the payment service enforces today is what these pages change.
  approval: { skill: "claims-approval", line: "The policy says ledger only. Today the payment service also takes a letter.",
    question: "What should the payment service accept as approval?", hint: "Think back to a payment whose letter said it was approved. Who had actually signed?", sample: sampleOf("claims-approval", 0) },
  signers: { skill: "one-signoff", line: "The rule says both sign. Today the payment service pays on either one.",
    question: "Whose sign-offs must the ledger show before a payment goes out?", hint: "The rule on the board names two people. Count who it names: no more, no fewer.", sample: sampleOf("one-signoff", 0) },
  covers: { skill: "changed", line: "The rule says exactly what goes out. Today one sign-off covers the record.",
    question: "What should a sign-off cover?", hint: "Remember a payment that changed after it was signed. Whose approval covered the new amount?", sample: sampleOf("changed", 0) },
  export: { skill: "case-field", line: "Engineers trace failures here. Today it copies the whole request.",
    question: "When a request fails, what may the export copy?", hint: "Ask of each field: could someone reading it learn what the resident said?",
    sample: { kind: "Last night's error event: trace_id 7f3a9c · failed · timeout", lines: [["request_body", "“Help with my heating bill, please. I'm at 14 Elm St.”"]], papers: [], concept: "case-field" } },
  deletion: { skill: "deletion", line: "Today the job stops at the records database. A search index is new.",
    question: "When a resident asks to be deleted, where should the job delete?", hint: "Count the places a record is kept, then the places the job reaches. Did anything new appear this week?",
    sample: { kind: "On the list: records database · uploads on Claude · error export", lines: [["New this week", "search index: copies of record notes"]], papers: [], concept: "deletion" } },
  search: { skill: "lookup-error", line: "Today a search that brings back nothing becomes “none found”, even when it failed.",
    question: "What should Claude do when a search comes back?", hint: "A search that never finished and a search that found none are different facts.",
    sample: { kind: "This morning's two searches", lines: [["supplier_search", "0 returned · isError: true · “timed out after 10 s”"], ["permit_lookup", "0 returned · isError: false"]], papers: [], concept: "lookup-error" } },
  ranking: { skill: "risk", line: "Today, the risk fixed before go-live is the one people complain about most.",
    question: "Which go-live risk should be fixed first?", hint: "Think of a go-live list: who could set off each risk, how often, and could its harm be undone?",
    sample: { kind: "Last month's go-live list", lines: (() => { const { top, loud, worst } = itemFor("risk", 0).golive!; return [top, loud, worst].map((risk) => [risk.name, `${risk.who} · ${risk.often} · ${risk.harm}`] as [string, string]); })(), papers: [], concept: "risk" } },
};
const pageName = Object.fromEntries(pages.map(({ id, name }) => [id, name]));
/** The person who works the room's place for a page goes there (see the room), and the camera turns to it. */
const viewOf = Object.fromEntries(pages.map(({ id, view }) => [id, view])) as Record<string, Place>;

function useRunScene(steps: readonly DayStep<AuditItem>[], shown: number, onScene: (scene: RoomReaction | null) => void, extra: { view?: Place | null; auditor?: boolean }) {
  const decided = useMemo(() => steps.map(decidedOfStep), [steps]);
  const last = steps.at(-1);
  const scene = useMemo(() => {
    const token = last && !extra.auditor ? tokenOf(last.customer.item, last.actions[0].route, last.correct, shown) : null;
    const auditor = extra.auditor && last ? { id: shown, at: homeStation(last.customer.item.kind) } : null;
    return sceneOf(decided, token, { auditor, view: extra.view ?? null });
  }, [decided, last, shown, extra.auditor, extra.view]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
}

const runLines = (steps: readonly DayStep<AuditItem>[]) => {
  const findings = steps.reduce((sum, step) => sum + step.stake, 0);
  const exposed = steps.reduce((sum, step) => sum + step.exposed, 0);
  return [...(findings ? [{ label: "", value: `${findings} audit ${findings === 1 ? "finding" : "findings"}`, bad: true }] : []),
    ...(exposed ? [{ label: "", value: `${exposed} with a resident's words in the export`, bad: true }] : [])];
};

function TalkRules({ initial, configured, save, onScene, onAudit, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: Policy; configured: boolean; save: (policy: Policy, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onAudit: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<Policy>(pack.id, initial);
  const [ran, setRan] = useState<{ policy: Policy; result: DayResult<AuditItem> } | null>(null);
  const [view, setView] = useState<Place | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  useRunScene(playback.done, playback.shown, onScene, { view: ran ? null : view });
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const onView = useCallback((setting: string) => setView(viewOf[setting] ?? null), []);
  function run() {
    if (!policyComplete(draft)) return;
    const { result, run: saved } = workDay<AuditItem>(anyPack, "normal", pilotWeek(), (customers, limits) => playPolicy(draft, customers, limits),
      (customers, limits) => playPolicy(todayPolicy, customers, limits));
    save(draft, saved);
    setRan({ policy: draft, result });
  }
  const settings: PlanSetting[] = pages.map((page) => {
    const copy = pageCopy[page.id];
    return {
      id: page.id, name: page.name, room: lower(placeName[page.view]), line: copy.line, question: copy.question, hints: [copy.hint],
      skill: { code: kit.objectiveOf(copy.skill), name: kit.tag(copy.skill).name },
      options: page.options, picked: draft[page.id] ?? "", today: page.today, sample: copy.sample, kinds: page.kinds,
    };
  });
  const firstBlank = settings.findIndex(({ picked }) => !picked);
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  // While the week plays, which folder is in the air: its kind, whose it is and the station it flies to.
  const latest = playback.done.at(-1)?.customer;
  const flying = latest ? `Now: ${practise[latest.item.kind]}${latest.item.kind === "risk" || latest.item.field ? "" : ` for ${firstName(latest.name)}`}, to ${lower(stationLabel(homeStation(latest.item.kind)))}.` : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The office rules" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} start={configured || firstBlank < 0 ? 0 : firstBlank}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Run the pilot week on these rules", rerun: "Run the week again", next: "Go to audit day", skip: "Show the whole week", today: "How it runs today", room: "In the office", change: "Change the rules" }}
      settings={settings} met={metKinds(shifts)}
      onPick={(setting, value) => setDraft((policy) => ({ ...policy, [setting]: value }))}
      onView={onView}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: runLines(playback.done),
        say: !playback.finished ? flying ?? "The office runs on your rules now. Watch each folder land."
          : wrong.length ? `${wrong.length} of ${ran.result.served} went the wrong way. Each one names the rule that sent it there.`
          : "Every item met the right control. Audit day is thirty tests, with a payee change, a new search index and a search that's told to wait." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, pageIds, (step) => blame(step, ran.policy)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onAudit} progress={footer} />
  </>;
}

// ---- Stage 3: audit day ---------------------------------------------------------------------------------------------------

const guesses = [
  { id: "few", label: "A few", detail: "1 to 3 of the 12" },
  { id: "half", label: "About half", detail: "4 to 7 of the 12" },
  { id: "most", label: "Most", detail: "8 or more of the 12" },
];
const guessOf = (count: number) => count >= 8 ? "most" : count >= 4 ? "half" : "few";
const short: Record<PageId, string> = { approval: "Approval", signers: "Who signs", covers: "A sign-off covers", export: "Error export", deletion: "Deletion", search: "After a search", ranking: "Go-live list" };
const stationLabel = (id: string) => stations.find((station) => station.id === id)?.label ?? id;
const staff = "Malik and Nina's time";
// Audit day's two budgets, said once before it starts: what costs staff minutes and what costs Claude money.
const dayWords = { who: "Malik and Nina", spend: "Claude's spend" };
const budgets = "Every test costs Claude a few cents ($1.60 for the day). Holds, rechecks and retries also take Malik and Nina's minutes (50 in all), and so does cleaning up a mistake.";

function TalkAudit({ policy, state, save, onScene, onRules, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  policy: Policy; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onRules: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [audit, setAudit] = useState<{ result: DayResult<AuditItem>; old: DayResult<AuditItem> } | null>(null);
  const playback = usePlayback(audit?.result.steps ?? null, 900);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  useRunScene(playback.done, playback.shown, onScene, { auditor: true });
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const nina = pack.people.bigDay;
  function start() {
    const { result, old, run } = workDay<AuditItem>(anyPack, "big", auditDay(), (customers, dayLimits) => playPolicy(policy, customers, dayLimits),
      (customers, dayLimits) => playPolicy(todayPolicy, customers, dayLimits));
    pending.current = run;
    setAudit({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = audit && playback.finished ? (() => {
    const { result, old } = audit;
    const before = oldTally(old.steps);
    const findings = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
    return {
      passed: result.passed,
      headline: result.stake === 0 && before.unsigned > 0
        ? <>The old controls paid out ${before.dollars.toLocaleString("en-US")} without the sign-offs the rule requires ({before.unsigned} payments). Yours paid only what was signed.</>
        : <>Your rules passed the audit.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} tests passed` }, ...dayLines(result.steps, limits, staff, "findings", dayWords)],
      old: `The old controls, same tests: ${findings(before.unsigned, "payment", "payments")} without the required sign-offs, ${findings(before.leaked, "field", "fields")} of residents' words exported, ${findings(before.kept, "deleted record", "deleted records")} left behind, ${findings(before.misled, "resident", "residents")} told “none” after a failed search, ${findings(before.risks, "go-live risk", "go-live risks")} left open.`,
      guess: guess ? { right: guess === guessOf(before.unsigned), text: `The old controls paid ${before.unsigned} of the ${before.payments} without the sign-offs the rule requires: they took letters, a single sign-off and sign-offs for other terms as approval.` } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, pageIds, (step) => blame(step, policy)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!audit} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="Audit day" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={dayWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={pageName}
      words={{ running: "The auditor walks from station to station. Your rules decide each test.", skip: "Skip to the auditor's report", again: "Run audit day again",
        goals: "To pass the audit", plan: "Your rules", parts: "rules", change: "Change the rules",
        guess: "Before the auditor comes in: of the 12 payments tested, how many will the old controls pay without the sign-offs the rule requires?",
        guessNote: "A guess, not a score. Picking one lets the auditor in." }}
      person={finished ? { name: nina.name, role: nina.role, portrait: nina.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: nina.name, role: nina.role, portrait: nina.portrait, line: pack.day.brief }}
      before={audit ? null : { goals: goalLabels(anyPack),
        plan: pages.map(({ id }) => ({ name: short[id], value: optionOf(id, policy)?.label ?? "" })),
        note: held ? `${budgets} Your rules passed audit day on ${heldOn(held.date)}. Run it again any time you change them.` : budgets,
        guesses, onGuess: (id) => { setGuess(id); start(); } }}
      running={audit && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "findings", dayWords), shown: playback.shown, total: audit.result.served,
        latest: latest ? `${stationLabel(homeStation(latest.customer.item.kind))} · ${latest.customer.name}: ${latest.actions[0].text}` : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setAudit(null); setGuess(null); }} onPlan={onRules} progress={footer} />
  </>;
}
