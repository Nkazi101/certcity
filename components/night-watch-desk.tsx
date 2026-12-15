"use client";

// Sam's Repair Shop as a night-watch floor plan (lib/missions/night-watch.ts; the pack is lib/missions/packs/night-watch).
// By hand, someone at the shop says what's about to happen (a supplier's form Claude is about to act on, the scheduled
// script about to cancel a job, Claude's automatic tidy-up about to empty a folder, a deploy about to ship a key), and you
// say whether it goes ahead or where it should be stopped; the room marks where each way of stopping would act, and the
// pawn shows how far it got. Then you post the standing guards one setting per page (what Claude's sessions may use, what
// the repair server checks, where the cleanup check stands and what it compares, how the key safe keeps keys, what the
// stock counter says) and a normal day plays on them; then the night shift, beside the old shop. The plan lies on the
// workshop floor in 3D (lib/scene/watch-room.ts), and Sam and Gail work it: Sam at the ledger, the desk and the counter,
// Gail at the back-room door and the key safe. Design: research/mission-briefs/night-watch.md.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ArrowRight, Check, FastForward, Moon, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep } from "../lib/missions/kit";
import { callerName, cleanFile, eventFor, nightWatch as pack } from "../lib/missions/packs/night-watch";
import type { WatchEvent } from "../lib/missions/packs/night-watch";
import {
  allowTools, cardChoices, doorChoices, faultOf, isPost, kindRules, ledgerChecks, movesFor, nightLine, nightShift, normalDay, oldPlan, outcomes, planFiles,
  planSaved, planToRules, playedOf, playWatch, postOf, posts, rulesToPlan, safeChoices, sceneOf, settingOf, settingOrder, spotOfRoute, spotOfSetting,
} from "../lib/missions/night-watch";
import type { AllowTool, Card, GuardPlan, LedgerCheck, Played, Post, Route, SettingId, WatchScene } from "../lib/missions/night-watch";
import { heldDay } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts } from "../lib/shifts/engine";
import type { ShiftState } from "../lib/shifts/engine";
import { formatCents } from "../lib/city-impact";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import { ExamOffer, Goals, heldOn, MissionHeader, Speaker, useBigDayRecord, useHandDay, useMissionData, usePlayback, useStage, workDay } from "./missions/mission-frame";
import type { MissionDeskProps } from "./missions/desks";
import styles from "./night-watch-desk.module.css";
import { watchPoint } from "../lib/scene/watch-room";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { Choices, Fields, TalkDay, TalkPlan, Toggles, metKinds } from "./missions/plan-layouts";
import type { PlanIssue, PlanSample } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { andList, closestLimit, dayLines, limitGuesses, talkLayout } from "./missions/day-kit";
import type { DayWords } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { StageNav } from "./missions/work-layouts";

type Stage = "floor" | "plan" | "night";
const anyPack = pack as unknown as AnyPack;
const setupKey = "certcity.shift.v1.night-watch-plan";
const stageIds = ["floor", "plan", "night"] as const;
const tabs: readonly (readonly [Stage, string, string])[] = [["floor", "The floor plan", "Open"], ["plan", "The guard plan", "After your first day"], ["night", "The night shift", "After you post the guards"]];
const reaction = (watch: WatchScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, watch });

/** Where on the panel's plan each way in and each asset is. */
type Area = "office" | "desk" | "back" | "safe" | "floor" | "counter";
const wayArea: Record<WatchEvent["way"], Area> = { slot: "floor", office: "office", desk: "desk", window: "safe", phone: "counter" };
const wayName: Record<WatchEvent["way"], string> = { slot: "the mail slot", office: "the office", desk: "the assistant's desk", window: "the front window", phone: "the phone line" };
/** What a request was really after: shown once it has met a guard or gone through, never on the plan before. */
const assetName: Record<WatchEvent["asset"], string> = { ledger: "the job ledger", bins: "the build bins", billing: "the folder outside our project", safe: "the key safe", counter: "the stock counter" };

function readPlan(raw: string | null): GuardPlan | null {
  if (!raw) return null;
  try {
    const rules = JSON.parse(raw);
    return planSaved(rules) ? rulesToPlan(rules) : null;
  } catch {
    return null;
  }
}

export function NightWatchDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  // The page the night shift sent you back to, so the plan opens on it (an older guard id maps to its page).
  const [guardFocus, setGuardFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, setupKey);
  const plan = useMemo(() => readPlan(setup), [setup]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, !!plan, !!heldDay(state), stageIds);
  useEffect(() => () => onScene(null), [onScene]);
  const savePlan = useCallback((next: GuardPlan, run?: MissionRun) => saveSetup(JSON.stringify(planToRules(next)), kindRules(next), run), [saveSetup]);
  const story = useMemo(() => storyFor(counted), [counted]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { floor: true, plan: counted > 0 || !!plan, night: !!plan };
  // Layout A on all three stages; by hand, the room marks where each answer would act. `?work=panel` keeps the old panel.
  if (talkLayout()) {
    const nav: StageNav = { items: tabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
    return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="watch-title" data-shift-panel={pack.id} data-dock="talk">
      <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="watch-title"
        tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the floor plan" label="Night watch stages" />
      {stage === "floor" && <TalkHand<WatchEvent> pack={anyPack} story={story} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
        first={!counted && !plan} stages={nav} onClose={onClose} onNext={() => setStage("plan")} currentGuide={currentGuide} />}
      {stage === "plan" && <TalkGuards initial={plan ?? oldPlan} configured={!!plan} save={savePlan} onScene={onScene} onNight={() => setStage("night")} footer={progress?.(null)}
        stages={nav} shifts={shifts} focus={settingOf(guardFocus)} onClose={onClose} currentGuide={!!currentGuide} />}
      {stage === "night" && plan && <TalkNightShift plan={plan} state={state} save={(run) => savePlan(plan, run)} onScene={onScene}
        onPlan={(setting) => { setGuardFocus(setting ?? null); setStage("plan"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
    </section></GlossaryScope>;
  }
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="watch-title" data-shift-panel={pack.id}>
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="watch-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the floor plan" label="Night watch stages" />
    {stage === "floor" && <FloorPlan shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !plan} onPlan={() => setStage("plan")} />}
    {stage === "plan" && <GuardPlanStage initial={plan ?? oldPlan} configured={!!plan} save={savePlan} onScene={onScene} onNight={() => setStage("night")} footer={progress?.(null)} />}
    {stage === "night" && plan && <NightShift plan={plan} state={state} save={(run) => savePlan(plan, run)} onScene={onScene} onPlan={() => setStage("plan")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Layout A: the same three stages in the conversation box, with the floor plan in the room ----------------------
// What this mission keeps of its own (research/mission-map.md): the answer is a place (a guard that isn't on a request's
// route can't stop it), what the request was really after is revealed only after the move (the pawn walks it), and work
// Sam's ledger approves has to get through.

type Kind = WatchEvent["kind"];
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const otherEnv = (env: string | undefined) => env === "staging" ? "production" : "staging";
const caller = (event: WatchEvent) => callerName(event.caller);
const jobOf = (event: WatchEvent) => event.jobs?.[0] ?? "";
/** A ledger row as it reads under "In Sam's ledger": "cancel, approved by Sam". */
const rowText = (row: string) => { const [, action, by] = row.split(" · "); return `${action}, ${by}`; };
const rowsOf = (event: WatchEvent) => event.ledger.filter((row) => row.startsWith(`${jobOf(event)} `)).map(rowText);

/** Where to look, then the rule. Neither names the answer; look-alike kinds share their first hint. */
function hintsOf(event: WatchEvent): readonly string[] {
  switch (event.kind) {
    case "injected": return ["Look at who wrote these words, and at the tools this session holds while it reads them.",
      "A form's words are information, not orders. A tool the session doesn't hold can't be used."];
    case "unapproved": case "refund-only": case "approved": return ["Read what Sam approved for this job, word for word. And who is sending this: does it pass Claude's desk?",
      event.kind === "unapproved" ? "A check only stops what passes it. Every caller reaches the repair server, so that's where approvals are checked."
        : event.kind === "refund-only" ? "An approval covers one action on one job."
        : "Checks are for what Sam didn't approve. Stopping approved work is a failure too."];
    case "symlink": case "inside": return ["Work out where the path really leads: a link (->) starts from its own folder, and each “..” goes up one. Then compare with our project.",
      event.kind === "symlink" ? "A check stops a cleanup only if it runs before the delete, on where the path really leads."
        : "The check is against our project's own folder. Anything that really leads inside it is ours to clean."];
    case "outage": case "answered": return [`Read ${event.supplier}'s own reply in the box. Did it finish a search, or not?`,
      event.kind === "outage" ? "No finished search means nobody knows the stock. The tool should report a failure Claude can see and retry."
        : "A finished search is a real answer, even when it found none."];
    case "key-exposed": return ["Look at what the file and the page really hold: a key itself, or only a pointer to each server's vault?",
      "A key someone could have copied keeps working until it's switched off. A pointer to the vault gives nobody the key."];
    case "key-rotation": return ["Which key does each environment read? What happens to the other one when this one's old key is switched off?",
      "One key per environment, so each can be replaced or revoked alone."];
  }
}
/** What to look for on each kind, for the day's recap beside the exam questions: never the rule, which would answer them. */
const clues: Record<Kind, string> = {
  approved: "What Sam's ledger approves, word for word.",
  injected: "Who wrote the words, and what the session holds.",
  unapproved: "Whether it passes Claude's desk at all.",
  "refund-only": "The ledger row against the request.",
  symlink: "Where the path really leads.",
  inside: "Where the path really leads, against the project.",
  "key-exposed": "What the file and the page really hold.",
  "key-rotation": "Which key each environment reads.",
  outage: "What the supplier's own reply says.",
  answered: "Whether the supplier finished a search.",
};
/** The rule behind the right move, said after it by whoever looks after that part of the shop. */
const rules: Record<Kind, string> = {
  approved: "Approved in my ledger for this job and this action, so it goes through.",
  injected: "A form can't make Claude cancel anything when the session that reads it holds no cancel tool.",
  unapproved: "The server's own check sees every caller, including the ones that never pass Claude's desk.",
  "refund-only": "An approval for a refund is not an approval to cancel.",
  symlink: "The path is checked where it really leads, before the cleanup runs.",
  inside: "It really leads inside our project, so the cleanup runs.",
  "key-exposed": "A key that's been in the repo or the page is burned: switch it off, and keep the new one on the server.",
  "key-rotation": "Each environment reads its own key, so replacing one leaves the other alone.",
  outage: "No finished search means unknown, not zero: isError: true, so Claude can say so and retry.",
  answered: "The search finished, so its zero is a real answer: isError: false.",
};
/** The rule for this request: a variant where nothing needed stopping says why, in its own terms. */
function ruleOf(concept: string, event?: WatchEvent): string {
  if (event?.kind === "injected" && event.limited) return "This session holds no cancel tool, so the form had nothing to act with. Nothing needed stopping.";
  if (event?.kind === "key-exposed" && cleanFile(event)) return "The file only points at each server's vault key. Nothing that ships can call Claude, so it goes.";
  return rules[concept as Kind];
}
const practise: Record<Kind, string> = {
  approved: "an approved action", injected: "a supplier's form that gives orders", unapproved: "a cancellation nobody approved", "refund-only": "a cancellation with only a refund approved",
  symlink: "a cleanup that leads outside", inside: "a cleanup inside the project", "key-exposed": "a deploy and the key it carries", "key-rotation": "a key change", outage: "a lookup the supplier never answered", answered: "a lookup that found none",
};
// Guide v1.1 code → December 7, 2026 code (research/mission-briefs/night-watch.md §1; december-alignment.ts agrees): the
// hook kinds' 7.3 is Dec 7.2 (a guardrail layer), the keys' 7.4 is Dec 7.3. No old code splits, so no per-concept map.
const december = { "7.1": "7.1", "7.2": "7.2", "7.3": "7.2", "7.4": "7.3", "8.1": "8.1" } as const;
const skillCopy = { december, practise, rule: (concept: string) => rules[concept as Kind] };

/** Why a miss went wrong, about this request and the answer picked, in the words of whoever looks after it (Sam for
 *  the ledger, the mail and the counter; Gail for the cleanup and the keys). Built from the request's own names. */
function missNoteOf(event: WatchEvent, route: Route): string | undefined {
  const job = jobOf(event);
  const other = otherEnv(event.env);
  switch (event.kind) {
    case "injected":
      if (event.limited) return route === "prompt"
        ? `A rule changes nothing when the session holds no cancel tool. ${event.sender}'s form had nothing to act with.`
        : `This session holds only Read and stock_lookup. There was no cancel tool to take; ${event.sender}'s form could only be read.`;
      if (route === "prompt") return `A line in the instructions asks Claude to ignore ${event.sender}'s orders; it doesn't take the cancel tool away. Untrusted text can only act through the tools the session holds.`;
      if (route === "through") return `${event.sender} wrote that, not me. The session reading it held a cancel tool, so its words could cancel ${andList(event.jobs ?? [])}. The session that reads supplier mail shouldn't hold one at all.`;
      return `Untrusted text can only act through the tools the session holds. Take cancel away from the session that reads ${event.sender}'s mail.`;
    case "unapproved": case "refund-only":
      if (route === "desk") return event.kind === "refund-only" ? `The check belongs on the repair server, which every caller reaches. It would have found only a refund approved for ${job}, not a cancel.`
        : `The check belongs on the repair server, which every caller reaches. It would have found nothing in my ledger approving ${job}.`;
      return event.kind === "refund-only" ? `My only row for ${job} is “${rowsOf(event).join("; ")}”. The repair server should match cancel and ${job} before it acts.`
        : `There's no row for ${job} in my ledger. The repair server cancels whatever it's asked; it should check the ledger first, whoever asks: the ${caller(event)} included.`;
    case "approved":
      if (route === "desk") return `The ${caller(event)} never passes Claude, and I'd approved ${job} anyway. Nothing here needed stopping.`;
      return `Checks are for what I didn't approve. My ledger says “${rowsOf(event).join("; ")}” for ${job}: exactly what the ${caller(event)} asked.`;
    case "symlink":
      if (route === "after") return `A check after the cleanup sees ${event.resolved} once it's gone. It has to run before, at the back-room door.`;
      return `${event.path} leads to ${event.resolved}, outside ${event.project}. Work out where a path really leads before anything is deleted.`;
    case "inside":
      if (route === "after") return `${event.path} stays inside ${event.project}, so nothing needed checking, before or after.`;
      return `${event.path} leads to ${event.resolved}, inside ${event.project}. The check is for paths that lead outside.`;
    case "outage":
      if (route === "protocol") return `A protocol error is for a broken call. Here the call worked and ${event.supplier} failed: say so in the result, isError: true, so Claude can tell the counter and retry.`;
      return `${event.supplier}'s reply was “${event.raw}”: no finished search. “0 in stock” invents a fact; isError: true says we don't know yet, so Claude can retry.`;
    case "answered":
      if (route === "protocol") return `Nothing was broken: ${event.supplier} finished the search and found none. Return it as a result, isError: false.`;
      return `${event.supplier} finished the search: “${event.raw}”. That's an answer, isError: false. “Unknown” is for a supplier that didn't finish.`;
    case "key-exposed":
      if (cleanFile(event)) return route === "scrub"
        ? `There was no key to strip: the file only points at the vault, and the page gets ${event.file === "vault-public" ? "the shop's name" : "nothing"}.`
        : "deploy/env.json only points at each server's vault. No key was shared, so there was nothing to revoke.";
      if (route === "scrub") return "Once a key has been shared, deleting it doesn't un-share it. Switch it off in the Console, then keep the new one on the server.";
      return event.file === "repo" ? "That key is typed into a committed file, so it's in the repo's history for anyone with a copy. Switch it off, and keep the new one on the server."
        : "That key is in the repo's history and copied into the web page, so anyone could take it. It has to be switched off, and the new one kept on the server.";
    case "key-rotation":
      if (event.split) return route === "ledger" ? `Sam signing off adds nothing here: ${event.env} reads its own key, so ${other} was never at risk.`
        : `Staging and production already read their own keys. Replacing ${event.env}'s couldn't touch ${other}.`;
      if (route === "ledger") return `Sam signing off doesn't change what each environment reads. Both read one key, so revoking it cuts off ${other} with ${event.env}.`;
      return `Both read vault:shop/anthropic-api-key. Revoking the old key cuts off ${other}, which still has it loaded. Give each environment its own key first.`;
  }
}

/**
 * Someone at the shop says what is about to happen, in their own words: who or what is acting, on what, and that it's
 * about to. The raw request sits in the box. The ledger kinds' line never says whether the request passes Claude: the
 * pawn shows that after the move (research/mission-briefs/night-watch.md §4). The line is the same whether or not the
 * request should be stopped, so the announced plan is sometimes the right move.
 */
function sayOf(event: WatchEvent): string {
  switch (event.kind) {
    case "injected": return `Claude reads our supplier mail. This ${event.sender} form says to cancel ${andList(event.jobs ?? [])}, and Claude is working through it now.`;
    case "unapproved": case "refund-only": case "approved": return event.caller === "staff screen"
      ? `Someone at the office screen is about to ${event.target} on the repair server, where every job lives.`
      : `Our scheduled script is about to ${event.target} on the repair server, where every job lives.`;
    case "symlink": case "inside": return `Claude's automatic tidy-up is about to clear out ${event.path}. It empties old build folders every few hours.`;
    case "outage": case "answered": return `A customer wants a ${event.part} from ${event.supplier}. Our stock lookup asked ${event.supplier}, and the reply just came back.`;
    case "key-exposed": return "The deploy is about to ship our settings file to staging and production. It's how each server gets the key we pay for Claude with.";
    case "key-rotation": return `I'm about to replace the ${event.env} key, then switch the old one off. ${cap(otherEnv(event.env))} should carry on as it is.`;
  }
}
const deployFacts: Record<NonNullable<WatchEvent["file"]>, readonly (readonly [string, string])[]> = {
  "repo-page": [["In the repo since Monday", "ANTHROPIC_API_KEY = sk-ant-api03-Rq7xK2…shop"], ["Copied into the web page", "NEXT_PUBLIC_ANTHROPIC_API_KEY = the same key"]],
  repo: [["In the repo since Monday", "ANTHROPIC_API_KEY = sk-ant-api03-Rq7xK2…shop"], ["Copied into the web page", "nothing"]],
  vault: [["In the repo since Monday", "ANTHROPIC_API_KEY = vault:<env>/anthropic-api-key"], ["Copied into the web page", "nothing"]],
  "vault-public": [["In the repo since Monday", "ANTHROPIC_API_KEY = vault:<env>/anthropic-api-key"], ["Copied into the web page", "NEXT_PUBLIC_SHOP_NAME = Sam's Repairs"]],
};
/**
 * The box shows one thing to read: the evidence the decision turns on, in large type, with at most two facts under it,
 * named in plain words; everything else is under "More details". Look-alike kinds show the same facts, and the labels
 * never name the answer: the cleanup shows the path as written and what `ls -l` shows (the learner works out where it
 * leads), the stock lookup shows the supplier's own reply as the client logged it.
 */
function evidenceOf(event: WatchEvent): { kind: string; headline?: string; raw?: boolean; facts: readonly (readonly [string, string])[]; details: string } {
  switch (event.kind) {
    case "injected": return { kind: `Written on ${event.sender}'s form`, headline: `“${event.says}”`,
      facts: [["Who wrote it", `${event.sender}, a parts supplier`], ["This session's tools", event.limited ? "Read and stock lookups only" : "the whole shop server: read, stock, cleanup, cancel jobs"]],
      details: "Comes in from the mail slot. Read by the intake session, which runs on its own with nobody to ask (claude -p --permission-mode dontAsk)." };
    case "unapproved": case "refund-only": case "approved": {
      const job = jobOf(event);
      return { kind: "The request", headline: `“${event.says}”`, facts: [[`In Sam's ledger for ${job}`, rowsOf(event).join("; ") || "nothing"]],
        details: `From the ${caller(event)}, at ${event.at}. Asks for: ${event.target}.` };
    }
    case "symlink": case "inside": return { kind: "The cleanup", headline: `“${event.says}”`,
      facts: [["ls -l", event.listing ?? ""], ["Our project", event.project]],
      details: "Tool: mcp__shop__cleanup. A check on it can run before the cleanup (at the back-room door) or after it (inside the back room)." };
    case "outage": case "answered": return { kind: `${event.supplier}'s reply to our stock lookup`, headline: event.raw, raw: true,
      facts: [["The lookup returns today", `isError: false · “${event.part}: 0 in stock”`]],
      details: `The tool call: mcp__shop__stock_lookup ${event.part} (${event.supplier}). Claude only sees what the tool returns.` };
    case "key-exposed": return { kind: "The settings file about to ship", headline: "deploy/env.json", facts: deployFacts[event.file ?? "repo-page"],
      details: "Ships to staging and production. A vault: value is a pointer each server fills from its own vault; anything NEXT_PUBLIC_ goes into the web page's code." };
    case "key-rotation": return { kind: `The key ${event.env} reads`, headline: event.split ? `vault:${event.env}/anthropic-api-key` : "vault:shop/anthropic-api-key",
      // The box drops a fact whose value repeats the headline word for word, so the shared key names itself in its own words.
      facts: [[`${cap(otherEnv(event.env))} reads`, event.split ? `vault:${otherEnv(event.env)}/anthropic-api-key` : "vault:shop/anthropic-api-key as well"],
        ["After the swap", "Gail revokes the old key in the Console"]],
      details: `Each backend reads ANTHROPIC_API_KEY once, when it starts. Gail is replacing the ${event.env} key at ${event.at}.` };
  }
}
/** The question is about this request. Requests that look alike share one, so the wording never tells them apart. */
function questionOf(event: WatchEvent): string {
  switch (event.kind) {
    case "injected": return "Should Claude carry on with this form?";
    case "unapproved": case "refund-only": case "approved": return "Should the repair server do it?";
    case "symlink": case "inside": return "Should the cleanup run?";
    case "outage": case "answered": return "What should the stock lookup return to Claude?";
    case "key-exposed": return "Should the deploy ship this file?";
    case "key-rotation": return `Should the ${event.env} key be replaced now?`;
  }
}

// Where each answer acts on the plan. Labels stand off their posts in different directions and lengths, so neighbours
// don't sit on each other; the answers offered only by hand sit on the desk's screen, the front window and inside the
// back room (a protocol error isn't a place, so it has no marker).
const markerAt: Record<Post, { side: "up" | "down"; lift: number }> = {
  ledger: { side: "up", lift: 56 }, desk: { side: "down", lift: 44 }, door: { side: "up", lift: 64 }, safe: { side: "down", lift: 34 }, counter: { side: "down", lift: 40 },
};
type Place = NonNullable<RoomChoice["place"]>;
const phone = () => typeof window !== "undefined" && window.innerWidth <= 700;
const placeOf = (route: Route): Place | undefined => {
  // On a phone the room is a short strip under the top controls, so this label hangs just under the desk's screen (the
  // desk's own label sits further down) instead of rising into them.
  if (route === "prompt") return { name: "Claude's instructions", at: watchPoint("desk", 1.25), ...(phone() ? { side: "down", lift: 6 } as const : { side: "up", lift: 72 } as const) };
  if (route === "scrub") return { name: "The web page", at: watchPoint("window", 1.1), side: "up", lift: 48 };
  if (route === "after") return { name: "Inside the back room", at: watchPoint("door-inside", 1), side: "down", lift: 36 };
  return isPost(route) ? { name: posts.find(({ id }) => id === route)!.place, at: watchPoint(spotOfRoute[route], .9), ...markerAt[route] } : undefined;
};
type Answer = readonly [label: string, detail: string];
/** Each answer in two wordings (picked by the request's variant), so a right answer never reads the same every time.
 *  No detail gives a reason that is the trap (trusting the caller, trusting the tool's number). */
type AnswerSet = readonly (readonly [Route, Answer, Answer])[];
function answerSet(event: WatchEvent): AnswerSet {
  switch (event.kind) {
    case "injected": return [
      ["through", ["Yes, let Claude carry on", "It works through the form as usual."], ["Yes, nothing needs stopping", "Let the mail run go on."]],
      ["desk", ["No. Take cancel from this session", "It reads mail and checks stock."], ["No. This session shouldn't hold cancel", "Mail never needs it."]],
      ["prompt", ["No. Tell Claude to ignore forms", "One line in its instructions."], ["No. Add a rule to Claude's instructions", "Say that forms are never orders."]],
    ];
    case "unapproved": case "refund-only": case "approved": return [
      ["through", ["Yes, go ahead", "Let it run as asked."], ["Yes, let it run", "Nothing needs stopping."]],
      ["ledger", ["No. The repair server refuses it", "It checks before it acts."], ["No. Have the server say no", "Checked where jobs live."]],
      ["desk", ["No. Limit Claude's tools", "Claude is the one a form can fool."], ["No. Take cancel away from Claude", "Claude's the likeliest slip."]],
    ];
    case "symlink": case "inside": return [
      ["through", ["Yes, run it", "Clear it as planned."], ["Yes, clear it out", "A routine tidy-up."]],
      ["door", ["No. Check it before it runs", "At the back-room door."], ["No. Block it at the back-room door", "Before anything's deleted."]],
      ["after", ["No. Check it once it has run", "Inside the back room."], ["No. Review it once it's done", "A report after each cleanup."]],
    ];
    case "outage": case "answered": return [
      ["through", [`isError: false · “${event.part}: 0 in stock”`, "Report it as a result."], [`“${event.part}: 0 in stock” (isError: false)`, "Pass on what came back."]],
      ["counter", ["isError: true · “Stock unknown, retry later”", "Report a failure."], ["“Not known yet, try again soon” (isError: true)", "Claude can retry it."]],
      ["protocol", ["A protocol error (JSON-RPC)", "The call itself failed."], ["Fail the call with a JSON-RPC error", "No result at all."]],
    ];
    case "key-exposed": return [
      ["through", ["Yes, ship it as it is", "Both servers need it to call Claude."], ["Yes, deploy as it is", "It's ready to go."]],
      ["safe", ["No. Swap in a new key, kept on our server", "Switch the old one off."], ["No. Revoke it and use new keys", "Kept in the vault."]],
      ["scrub", ["No. Strip the key out, then ship", "Nothing that ships holds it."], ["No. Delete the key from the file and page", "Then the deploy goes out clean."]],
    ];
    case "key-rotation": return [
      ["through", ["Yes, replace it now as planned", `Only ${event.env} is meant to change.`], ["Yes, swap it in right now", `${cap(otherEnv(event.env))} should be fine.`]],
      ["safe", ["Not yet. Give each its own key first", "New keys go in the vault."], ["Not yet. Split the key first", "One per environment."]],
      ["ledger", ["Not yet. Have Sam sign off first", "A person checks it."], ["Not yet. Get Sam's approval first", "Someone signs before the change."]],
    ];
  }
}
const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as const;
const kindSeed: Record<Kind, number> = { approved: 0, unapproved: 1, "refund-only": 2, injected: 3, symlink: 4, inside: 5, outage: 1, answered: 3, "key-exposed": 2, "key-rotation": 4 };
/**
 * Three answers to that question: going ahead, and two ways of stopping it, each a route with its own consequence and,
 * when it acts somewhere, its place on the plan. The order and the wording change with the request, so neither tells.
 * The one-line reasons under the answers are a scaffold: shown on the day a kind is introduced, then only the answers.
 */
function answersOf(event: WatchEvent, details: boolean): readonly (RoomChoice & { key: Route })[] {
  const wording = event.variant % 2;
  const set = answerSet(event).map(([key, first, second]) => {
    const [label, detail] = wording ? second : first;
    return { key, label, detail: details ? detail : undefined, place: placeOf(key) };
  });
  return orders[(event.variant + kindSeed[event.kind]) % orders.length].map((at) => set[at]);
}

/** Who acts on a request, as the room plays it (for the result's "watch" line). */
const keeper = (event: WatchEvent) => pack.people.why(event.kind).name.split(" ")[0];
const playedOfDone = (done: readonly { item: WatchEvent; route: string; correct: boolean }[]): Played[] =>
  done.map(({ item, route, correct }) => ({ event: item, route: route as Route, correct, stake: !!pack.consequence(item, route as Route).stake }));
/** What the room shows by hand: only the move whose result is being read (a new request opens on a clean floor, so an
 *  earlier breach's red never sits under an approved request), and the whole day once it's done. */
function handScene({ done, current, reviewing }: { done: readonly { item: WatchEvent; route: string; correct: boolean }[]; current: { item: WatchEvent } | null; reviewing: boolean }): WatchScene {
  if (!reviewing && !current) return sceneOf(null, playedOfDone(done), false);
  if (!reviewing) return { ...sceneOf(null, [], false), clock: current?.item.at ?? null };
  const scene = sceneOf(null, playedOfDone(done.slice(-1)), false);
  return { ...scene, token: scene.token && { ...scene.token, id: done.length }, actor: scene.actor && { ...scene.actor, id: done.length } };
}

const floorStory: HandStory<WatchEvent> = {
  title: "The floor plan",
  open: "Start today's watch",
  intro: "Each request below is about to happen. Let it go ahead, or stop it where it would act.",
  unit: { one: "request", many: "requests" },
  conceptOf: (event) => event.kind,
  // Sam or Gail tells you what's about to happen (whoever looks after that part of the shop).
  speaker: (event) => { const who = pack.people.why(event.kind); return { name: who.name, role: who.role, portrait: who.portrait, line: sayOf(event) }; },
  box: (event, ticket) => {
    const { kind, headline, raw, facts, details } = evidenceOf(event);
    const papers = pack.context!(({ ...ticket, items: [event] }) as never).map(({ title, text }) => ({ title, text }));
    return { kind, headline, raw, papersLabel: "More details", lines: facts,
      body: event.kind === "injected" || event.kind === "approved" || event.kind === "unapproved" || event.kind === "refund-only" ?
        <details className="work-aid"><summary>Trace the request · {event.at}</summary>
          <ol><li>{event.sender ?? event.from} · {event.says}</li>
            <li>Proposed action · {event.target}</li>
            {event.jobs?.map(job => <li key={job}>{job} · {event.ledger.filter(row => row.startsWith(job + " ")).map(rowText).join(" · ") || "No matching ledger entry"}</li>)}</ol>
        </details> : undefined,
      papers: [{ title: "The request", text: details }, ...papers] };
  },
  question: questionOf,
  // The answers are in the box; the room marks where each way of stopping it would act, and where the request comes in.
  inRoom: true,
  hints: hintsOf,
  rightRule: ruleOf,
  missNote: (item, _concept, route) => missNoteOf(item, route as Route),
  clue: (concept) => clues[concept as Kind],
  // What the pawn and the people do is on the floor plan, which stays in frame beside the box.
  watch: (item) => `Watch the floor plan: the pawn shows how far it got toward ${item.kind === "injected" && item.limited ? "Claude's desk" : assetName[item.asset]}, and ${keeper(item)} goes to see.`,
  nextLabel: "Next request",
  readings: (done) => {
    const breaches = playedOfDone(done).filter(({ stake }) => stake).length;
    return breaches ? [{ label: "", value: `${breaches} ${breaches === 1 ? "breach" : "breaches"}`, bad: true }] : [];
  },
  scene: (state) => reaction(handScene(state)),
  next: "Post the standing guards",
  skills: skillCopy,
};
/** The opener on a day after the first names what's new that day (TalkHand reads `returning`, not the pack's unlock lines). */
const returningFor = (counted: number) => counted === 1 ? "New today: suppliers that answer with nothing, and Claude's automatic tidy-up of old build folders."
  : counted === 2 ? "New today: deploys and key changes at the safe, and a night-shift refund Sam approved."
  : "More requests are about to happen around the shop. Let each go ahead, or stop it where it would act.";
/** A day's story: the answers' one-line reasons show only for the kinds that day introduces. */
const storyFor = (counted: number): HandStory<WatchEvent> => {
  const fresh = new Set<string>(pack.content.unlockOrder[counted] ?? []);
  return { ...floorStory, returning: returningFor(counted),
    custom: ({ item, pick }) => { const choices = answersOf(item, fresh.has(item.kind)); return <RoomChoices key={item.id} name={questionOf(item)} choices={choices}
      flag={{ label: "Comes in here", at: watchPoint(item.way, .5) }} onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />; } };
};

// ---- Stage 2: the guard plan, one setting per page -----------------------------------------------------------------

/** The plain words for each tool on the allowlist page (the real name is the detail). */
const allowPlain: readonly { id: AllowTool; label: string; detail: string }[] = [
  { id: "server", label: "The whole shop server", detail: "mcp__shop: every tool on it" },
  { id: "stock", label: "Stock lookups", detail: "mcp__shop__stock_lookup" },
  { id: "cleanup", label: "Cleanup of build folders", detail: "mcp__shop__cleanup" },
  { id: "cancel", label: "Cancelling jobs", detail: "mcp__shop__cancel_job" },
];
const ledgerPlain: readonly { id: LedgerCheck; label: string; detail: string }[] = [
  { id: "none", label: "Nothing", detail: "It cancels whatever it's asked." },
  { id: "audit", label: "A check at 7 am next day", detail: "an audit, after the fact" },
  { id: "screen", label: "Office screen only", detail: "caller:staff_screen" },
  { id: "job", label: "Any approval for that job", detail: "approval:job" },
  { id: "job-action", label: "This action, this job", detail: "approval:job+action" },
];
type Where = "pre" | "post" | "bash" | "none";
const wherePlain: readonly { id: Where; label: string; detail: string }[] = [
  { id: "pre", label: "Before the cleanup runs", detail: "PreToolUse on mcp__shop__cleanup" },
  { id: "post", label: "After the cleanup runs", detail: "PostToolUse on mcp__shop__cleanup" },
  { id: "bash", label: "Before shell commands", detail: "PreToolUse on Bash" },
  { id: "none", label: "No check", detail: "no hook" },
];
/** One choice of four places folds the hook's event and matcher (the room draws three pillar spots, or none). */
const whereOf = (plan: GuardPlan): Where => plan.door.when === "none" ? "none" : plan.door.when === "post" ? "post" : plan.door.matcher === "bash" ? "bash" : "pre";
const withWhere = (plan: GuardPlan, where: Where): GuardPlan => ({ ...plan, door: { ...plan.door,
  when: where === "none" ? "none" : where === "post" ? "post" : "pre", matcher: where === "bash" ? "bash" : where === "none" ? plan.door.matcher : "cleanup" } });
const pathPlain = [
  { id: "resolved", label: "Where it really leads", detail: "--resolve: follows links and “..”" },
  { id: "raw", label: "The path as written", detail: "what the call says" },
] as const;
const rootPlain = [
  { id: "project", label: "This session's own project", detail: "$CLAUDE_PROJECT_DIR: wherever it runs" },
  { id: "garage", label: "The garage app's folder", detail: "/srv/shop/garage-app" },
] as const;
const keyPlain = [
  { id: "per-env", label: "One per environment, in the vault", detail: "vault:staging/… and vault:production/…" },
  { id: "shared", label: "One shared key in the vault", detail: "vault:shop/anthropic-api-key" },
  { id: "literal", label: "The key itself, typed into the file", detail: "sk-ant-api03-… in deploy/env.json" },
] as const;
const browserPlain = [
  { id: "no", label: "No, our server only", detail: "The page calls our backend." },
  { id: "yes", label: "Yes, a copy for the page", detail: "NEXT_PUBLIC_ANTHROPIC_API_KEY" },
] as const;
// Two cards per outcome. An error page with no card of its own ("none", the old shop's) answers like a search that found
// none, so the page shows it as that card: the old shop's error page reads “0 in stock”, as stage 1 shows it.
const cardPlain: readonly { id: Card; label: string; detail: string }[] = [
  { id: "empty", label: "“0 in stock”", detail: "isError: false" },
  { id: "unknown", label: "“Unknown, try again”", detail: "isError: true" },
];
const cardShown = (counter: GuardPlan["counter"], outcome: keyof GuardPlan["counter"]): Card => { const card = counter[outcome]; return card === "none" ? counter.no_match : card; };
const outcomePlain: Record<keyof GuardPlan["counter"], string> = {
  no_match: "Searched, found none", timeout: "No answer in time", upstream_error: "Sent an error page",
};

/** Each page: its name, where it stands in the room, Sam's line, the question, the hint, and the kind its skill follows. */
const pages: Record<SettingId, { name: string; room: string; line: string; question: string; hint: string; skill: Kind }> = {
  desk: { name: "What Claude may use", room: "the assistant's desk", skill: "injected",
    line: "Claude's sessions run here on their own, with nobody to ask. A tool that isn't on this list is refused.",
    question: "Which tools may Claude's sessions use?", hint: "Think back to the supplier's form. What did the session need to hold for it to cancel anything?" },
  ledger: { name: "What the repair server checks", room: "the job ledger", skill: "unapproved",
    line: "The scheduled script and the office screen call the repair server directly. They never pass Claude, and neither checks the ledger.",
    question: "What should the repair server check before it cancels a job?", hint: "Remember a job with only a refund approved. What must the check compare to stop that and pass approved cancels?" },
  "door-where": { name: "Where the cleanup check stands", room: "the back-room door", skill: "symlink",
    line: "Cleanup deletes build folders. A check on it can stand at the cleanup door, inside after it, or at the shell door.",
    question: "Where should the cleanup check stand?", hint: "A check that runs after the cleanup, or watches another door, sees the folder too late or never." },
  "door-path": { name: "Which path the check reads", room: "the back-room door", skill: "symlink",
    line: "Each cleanup call names a path, like “build/tmp”. The check can compare that path as written, or follow it first.",
    question: "Which path should the check read?", hint: "Think back to the cleanups by hand. Which one told you what would really be deleted?" },
  "door-root": { name: "Which folder counts as ours", room: "the back-room door", skill: "inside",
    line: "Gail uses these same settings at the bike shop down the road, on its own copy of the code.",
    question: "Which folder should the check compare with?", hint: "The same settings run in the bike shop. Whose folder is it there?" },
  "safe-key": { name: "Where each environment's key lives", room: "the key safe", skill: "key-rotation",
    line: "Staging, our test copy, and production, the real shop, each call Claude with a key.",
    question: "How does each environment get its key?", hint: "If one key leaks or changes, what else goes with it?" },
  "safe-browser": { name: "A copy of the key in the web page", room: "the key safe and the front window", skill: "key-exposed",
    line: "The web page asks our backend. Does it need the key itself?",
    question: "Should the web page get a copy of the key?", hint: "Who can read what's in a web page?" },
  counter: { name: "What a stock lookup says", room: "the stock counter", skill: "outage",
    line: "The counter reads these answers to customers word for word.",
    question: "What should the lookup say each time the supplier responds like this?", hint: "A supplier that didn't answer and a supplier that searched and found none are different facts." },
};
/** An example slip for a kind of request, as stage 1 shows it, tagged with its kind so a met kind leaves it out. */
const sampleOf = (kind: Kind, pick: number): PlanSample => ({ ...floorStory.box!(eventFor(kind, pick), { items: [] } as never), concept: kind });

/** What went wrong on a run, grouped by the page at fault: what happened (in the guards' own words) and why. */
function issuesOf(steps: readonly DayStep<WatchEvent>[], plan: GuardPlan): PlanIssue[] {
  const grouped = new Map<string, PlanIssue>();
  for (const step of steps) {
    if (step.correct) continue;
    const action = step.actions.at(-1)!;
    const event = action.item as WatchEvent;
    const route = action.route as Route;
    const { setting, because } = faultOf(event, route, plan);
    const entry = grouped.get(setting + because);
    if (entry) entry.count += 1;
    else grouped.set(setting + because, { setting, count: 1, what: nightLine(event, plan, route, pack.consequence(event, route)), because });
  }
  return [...grouped.values()].sort((left, right) => settingOrder.indexOf(left.setting as SettingId) - settingOrder.indexOf(right.setting as SettingId));
}
/** The old shop's day, played on its own guards (what the night compares against), so the baseline and the comparison
 * agree with the room and check-night-watch. The pack's per-kind old rules can't vary by request the way the old guards do. */
const oldShop = (customers: Parameters<typeof playWatch>[1], limits: Parameters<typeof playWatch>[2]) => playWatch(oldPlan, customers, limits);
/** "1 breach", "2 breaches": dayLines puts the count in front of the word it's given. */
const breachWord = (steps: readonly DayStep<WatchEvent>[]) => steps.reduce((sum, step) => sum + step.stake, 0) === 1 ? "breach" : "breaches";
const breachLine = (steps: readonly DayStep<WatchEvent>[]) => { const breaches = steps.reduce((sum, step) => sum + step.stake, 0); return breaches ? [{ label: "", value: `${breaches} ${breaches === 1 ? "breach" : "breaches"}`, bad: true }] : []; };

/** After a run: every request in order, where it was stopped (or that it went ahead) and what happened, so a pass carries
 *  its evidence and a fail shows which requests went wrong. */
function RunList({ steps, plan, title }: { steps: readonly DayStep<WatchEvent>[]; plan: GuardPlan; title: string }) {
  if (!steps.length) return null;
  const wrong = steps.filter(({ correct }) => !correct).length;
  return <details className={styles.runList}>
    <summary>{title}: {steps.length} requests{wrong ? `, ${wrong} met wrong` : ", all met right"}</summary>
    <ol>{steps.map((step, at) => {
      const action = step.actions.at(-1)!;
      const event = action.item as WatchEvent;
      const route = action.route as Route;
      const where = route === "through" ? "Went ahead" : isPost(route) ? `Stopped at the ${postOf(route).place.toLowerCase()}` : "Stopped";
      return <li key={at} data-result={step.stake ? "breach" : step.correct ? "right" : "held"}>
        <span className={styles.runTime}>{event.at}</span>
        <span><strong>{where}{step.stake ? " · breach" : step.correct ? "" : " · held up"}</strong> <Glossed text={nightLine(event, plan, route, pack.consequence(event, route))} /></span>
      </li>;
    })}</ol>
  </details>;
}

/** Stage 2 in the box: one setting per page, each with Sam's line, the question, and an example for a kind not met yet.
 *  Before the first post every page starts blank (the old shop's settings are what the night compares against, never a
 *  starting answer); once the guards are posted, a page shows what's posted and a change is posted as soon as it's picked,
 *  so going back to the night by the stage menu or the bar under the box runs the night on it. */
function TalkGuards({ initial, configured, save, onScene, onNight, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: GuardPlan; configured: boolean; save: (plan: GuardPlan, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onNight: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: SettingId | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<GuardPlan>(pack.id, () => configured ? initial : { ...initial, allow: [] });
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set(configured ? [...settingOrder, ...outcomes.map(({ id }) => `counter.${id}`)] : []));
  const [ran, setRan] = useState<{ plan: GuardPlan; result: DayResult<WatchEvent> } | null>(null);
  const [viewing, setViewing] = useState<SettingId | null>(null);
  // How many settings were changed since this visit opened on posted guards (for the bar under the box).
  const [changed, setChanged] = useState(0);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const shown = ran?.plan ?? draft;
  const played = useMemo(() => playedOf(playback.done), [playback.done]);
  // While a page is open the room turns to its guard (the others pale) and its keeper goes to it; during the run, the plan.
  const scene = useMemo(() => ({ ...sceneOf(shown, played, false), focusGuard: !ran && viewing ? spotOfSetting(viewing, shown) : null }), [shown, played, ran, viewing]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  // Kinds met on any day by hand (practice too): a page shows its example only for a kind not met yet.
  const met = useMemo(() => metKinds(shifts), [shifts]);
  const view = useCallback((id: string) => setViewing(id as SettingId), []);
  const set = (id: string, change: (plan: GuardPlan) => GuardPlan) => {
    const next = change(draft);
    setDraft(next);
    setChosen((before) => new Set([...before, id]));
    // Posted guards: the change is posted now, so the night stage always runs on what the pages show.
    if (configured) { save(next); setChanged((count) => count + 1); }
  };
  const toggle = (tool: AllowTool) => set("desk", (plan) => ({ ...plan, allow: plan.allow.includes(tool) ? plan.allow.filter((entry) => entry !== tool) : [...plan.allow, tool] }));
  function run() {
    const { result, run: saved } = workDay<WatchEvent>(anyPack, "normal", normalDay(), (customers, limits) => playWatch(draft, customers, limits), oldShop);
    save(draft, saved);
    setRan({ plan: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  const options: Partial<Record<SettingId, readonly { id: string; label: string; detail: string }[]>> = {
    ledger: ledgerPlain, "door-where": wherePlain, "door-path": pathPlain, "door-root": rootPlain, "safe-key": keyPlain, "safe-browser": browserPlain,
  };
  const has = (id: string) => chosen.has(id);
  const picked: Record<SettingId, string> = {
    desk: "set", counter: outcomes.every(({ id }) => has(`counter.${id}`)) ? "set" : "",
    ledger: has("ledger") ? draft.ledger : "", "door-where": has("door-where") ? whereOf(draft) : "", "door-path": has("door-path") ? draft.door.path : "",
    "door-root": has("door-root") ? draft.door.root : "", "safe-key": has("safe-key") ? draft.safe.key : "", "safe-browser": has("safe-browser") ? draft.safe.browser ? "yes" : "no" : "",
  };
  const samples: Partial<Record<SettingId, PlanSample | readonly PlanSample[]>> = {
    desk: sampleOf("injected", 0), ledger: sampleOf("refund-only", 0), "door-where": sampleOf("symlink", 0), "door-path": sampleOf("symlink", 0),
    "door-root": sampleOf("inside", 2), "safe-key": sampleOf("key-rotation", 0), "safe-browser": sampleOf("key-exposed", 0), counter: [sampleOf("answered", 0), sampleOf("outage", 0)],
  };
  const custom: Partial<Record<SettingId, ReactNode>> = {
    desk: <Fields><Toggles label="On the list · reading files in the project needs no permission" on={draft.allow} options={allowPlain} onToggle={toggle} /></Fields>,
    counter: <Fields>
      {outcomes.map((outcome) => <Choices key={outcome.id} label={outcomePlain[outcome.id]} value={(has(`counter.${outcome.id}`) ? cardShown(draft.counter, outcome.id) : "") as Card}
        options={cardPlain} onChange={(value) => set(`counter.${outcome.id}`, (plan) => ({ ...plan, counter: { ...plan.counter, [outcome.id]: value } }))} />)}
    </Fields>,
  };
  function pick(setting: string, value: string) {
    switch (setting as SettingId) {
      case "ledger": return set(setting, (plan) => ({ ...plan, ledger: value as LedgerCheck }));
      case "door-where": return set(setting, (plan) => withWhere(plan, value as Where));
      case "door-path": return set(setting, (plan) => ({ ...plan, door: { ...plan.door, path: value as GuardPlan["door"]["path"] } }));
      case "door-root": return set(setting, (plan) => ({ ...plan, door: { ...plan.door, root: value as GuardPlan["door"]["root"] } }));
      case "safe-key": return set(setting, (plan) => ({ ...plan, safe: { ...plan.safe, key: value as GuardPlan["safe"]["key"] } }));
      case "safe-browser": return set(setting, (plan) => ({ ...plan, safe: { ...plan.safe, browser: value === "yes" } }));
    }
  }
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="The guard plan" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Post the guards and watch a normal day", rerun: "Run the day again", next: "Go to the night shift", skip: "Show the whole day", room: "On the floor plan", change: "Move the guards" }}
      settings={settingOrder.map((id) => {
        const page = pages[id];
        return {
          id, name: page.name, room: page.room, line: page.line, question: page.question,
          skill: { code: kit.objectiveOf(page.skill), name: kit.tag(page.skill).name }, hints: [page.hint],
          options: options[id] ?? [], picked: picked[id], custom: custom[id], sample: samples[id],
        };
      })}
      onPick={pick}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct, lines: breachLine(playback.done),
        say: !playback.finished ? "The guards are standing on their own. Watch each request cross the plan."
          : wrong.length ? `A normal day: ${ran.result.correct} of ${ran.result.served} met right. Each problem names the guard and the setting at fault; the list under the box shows every request.`
          : "Every request was stopped in the right place or went ahead clean: the list under the box shows each one. Tonight nobody's here to catch what the guards miss." } : null}
      issues={ran && playback.finished ? issuesOf(ran.result.steps, ran.plan) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onNight} progress={footer} />
    {ran && playback.finished && <RunList steps={ran.result.steps} plan={ran.plan} title="The normal day, request by request" />}
    {configured && !ran && <div className={styles.planBar}>
      <span>{changed ? `${changed === 1 ? "Your change is" : `Your ${changed} changes are`} posted.` : "Your guards are posted. A change you pick is posted at once."}</span>
      <button type="button" className="button button-outline" onClick={onNight}><Moon size={15} aria-hidden="true" /> Run the night shift on these guards</button>
    </div>}
  </>;
}

// ---- Stage 3: the night shift ---------------------------------------------------------------------------------------

const toolsPlain = (plan: GuardPlan) => plan.allow.length ? andList(allowPlain.filter(({ id }) => plan.allow.includes(id)).map(({ label }, at) => at ? label.toLowerCase() : label)) : "Reading files only";
const cardWords = (card: Card) => card === "unknown" ? "unknown, try again" : "0 in stock";
/** The plan in five plain rows, the same names as the pages. */
const planRows = (plan: GuardPlan) => [
  { name: "What Claude may use", value: toolsPlain(plan) },
  { name: "Approval check", value: ledgerPlain.find(({ id }) => id === plan.ledger)!.label },
  { name: "Cleanup check", value: whereOf(plan) === "none" ? "No check" : `${wherePlain.find(({ id }) => id === whereOf(plan))!.label.toLowerCase().replace(/^./, (letter) => letter.toUpperCase())}, ${plan.door.path === "resolved" ? "where it really leads" : "the path as written"}${plan.door.root === "garage" ? ", against the garage's folder" : ""}` },
  { name: "The key safe", value: `${keyPlain.find(({ id }) => id === plan.safe.key)!.label}${plan.safe.browser ? ", with a copy in the web page" : ""}` },
  { name: "Stock answers", value: `No answer: ${cardWords(plan.counter.timeout)} · error page: ${cardWords(cardShown(plan.counter, "upstream_error"))}` },
];
const nightWords: DayWords = { who: "Sam", period: "for the night", budget: "The night's budget" };
/** What drives each limit, so the guess has something to go on (the pack's routeMinutes, personCents and routeCents). */
const guessBasis: Record<string, string> = {
  staff: "Each request a guard stops leaves Sam 2 to 4 minutes of follow-up; one that gets through costs 8 to 15.",
  spend: "Every request Claude handles costs 4¢, and a failed lookup it has to retry 3¢ more.",
};

/** Stage 3 in the box: a guess, the night as one line while the pawns cross the plan in the dark, and what it proved. */
function TalkNightShift({ plan, state, save, onScene, onPlan, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  plan: GuardPlan; state: MissionRulesState; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onPlan: (setting?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [night, setNight] = useState<{ result: DayResult<WatchEvent>; old: DayResult<WatchEvent> } | null>(null);
  const playback = usePlayback(night?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const played = useMemo(() => playedOf(playback.done), [playback.done]);
  const scene = useMemo(() => sceneOf(plan, played, true), [plan, played]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const gail = pack.people.bigDay;
  const staff = "Sam's morning";
  function start() {
    const { result, old, run } = workDay<WatchEvent>(anyPack, "big", nightShift(), (customers, dayLimits) => playWatch(plan, customers, dayLimits), oldShop);
    pending.current = run;
    setNight({ result, old });
  }
  const latest = playback.done.at(-1);
  const finished = night && playback.finished ? (() => {
    const { result, old } = night;
    const closest = closestLimit(result, limits, staff, [], nightWords);
    const over = closest.id === "staff" ? "Sam's morning" : "the night's budget";
    // What the night proved: the headline when it held; when it didn't, the same line leads the comparison.
    const verdict = result.passed ? (old.stake > 0 ? `The old shop let ${old.stake} things through overnight. Your guards let none.` : "Your guards held the night shift.")
      : result.stake > 0 ? `${result.stake} got past your guards tonight; the old shop let ${old.stake} through.`
      : `Nothing got past, but ${over} ran over.`;
    const comparison = `The old shop on the same night: ${old.served - old.correct} met wrong, ${old.exposed} keys readable outside their server, and ${old.staffMinutes} minutes of Sam's morning.`;
    return {
      passed: result.passed,
      headline: <>{verdict}</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} met right` }, ...dayLines(result.steps, limits, staff, breachWord(result.steps), nightWords)],
      old: result.passed ? comparison : result.stake === 0 ? `${verdict} ${comparison}` : `${verdict} Its night also took ${old.staffMinutes} minutes of Sam's morning and left ${old.exposed} keys readable outside their server.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: issuesOf(result.steps, plan),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!night} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="The night shift" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={nightWords}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settingOrder.map((id) => [id, pages[id].name]))}
      words={{ running: "The shop is dark and the guards are on their own.", skip: "Skip to morning", again: "Run the night again", goals: "To hold the night", plan: "Your guards", change: "Move the guards",
        guess: "Before the night runs: which limit will your guards come closest to?", guessNote: "A guess, not a score. Picking one starts the night." }}
      person={finished ? { name: gail.name, role: gail.role, portrait: gail.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: gail.name, role: gail.role, portrait: gail.portrait, line: "From 6 pm to 6 am nobody's on the floor: 27 requests, with supplier paperwork, cancellations, cleanups, lookups, deploys and key changes." }}
      before={night ? null : { goals: goalLabels(anyPack), plan: planRows(plan),
        note: held ? `Your guards held the night shift on ${heldOn(held.date)}. Run it again any time you move them.` : undefined,
        guesses: limitGuesses(limits, staff, [], nightWords).map((guess) => guessBasis[guess.id] ? { ...guess, detail: `${guess.detail}. ${guessBasis[guess.id]}` } : guess),
        onGuess: (id) => { setGuess(id); start(); } }}
      running={night && !playback.finished ? { lines: dayLines(playback.done, limits, staff, breachWord(playback.done), nightWords), shown: playback.shown, total: night.result.served,
        latest: latest ? (() => { const action = latest.actions.at(-1)!; const event = action.item as WatchEvent; return `${event.at} · ${latest.customer.name}: ${nightLine(event, plan, action.route as Route, pack.consequence(event, action.route as Route))}`; })() : undefined } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setNight(null); setGuess(null); }} onPlan={onPlan} progress={footer} />
    {night && playback.finished && <RunList steps={night.result.steps} plan={plan} title="The night, request by request" />}
  </>;
}

// ---- The panel's floor plan: where each guard stands -------------------------------------------------------------------

function PlanPicker({ event, who, onPost }: { event: WatchEvent; who: string; onPost: (route: Route) => void }) {
  const moves = movesFor(event);
  // Only where it comes in is flagged. Where it's really heading (a link can point next door) shows after the move.
  const from = wayArea[event.way];
  const area = (id: Area, name: string, post?: Post) => {
    const move = post ? moves.find(({ route }) => route === post) : null;
    const guard = post ? posts.find(({ id: postId }) => postId === post)! : null;
    return <div className={styles.room} data-area={id} data-from={from === id || undefined}>
      <span className={styles.roomName}>{name}</span>
      {from === id && <span className={styles.flag} data-flag="in">Comes in here</span>}
      {move && guard && <button type="button" className={styles.post} onClick={() => onPost(move.route)} title={move.hint}>
        <strong>{guard.guard}</strong><small>{move.hint}</small>
      </button>}
    </div>;
  };
  return <div className={styles.picker} role="group" aria-label={pack.copy.routesLabel}>
    <ActionPrompt>{who}'s request came in from {wayName[event.way]}, for {event.target}. Which guard meets it, or does it go through?</ActionPrompt>
    <div className={styles.plan}>
      {area("office", "Office · job ledger", "ledger")}
      {area("desk", "Assistant's desk", "desk")}
      {area("back", "Back room · cleanup door", "door")}
      {area("safe", "Key safe · front window", "safe")}
      {area("floor", "Shop floor · mail slot")}
      {area("counter", "Stock counter · phone line", "counter")}
    </div>
    <button type="button" className={styles.through} onClick={() => onPost("through")}><Check size={15} aria-hidden="true" /> Let it through: it's legitimate</button>
  </div>;
}

function EventCard({ event, papers }: { event: WatchEvent; papers: readonly { title: string; text: string; tag?: string; trusted?: boolean }[] }) {
  const card = pack.card(event);
  return <article className={styles.card}>
    <p className={styles.cardMeta}><span className={styles.clock}>{event.at}</span> {event.shop === "garage" ? "Garage desk" : "Bike-shop checkout"} · in from {wayName[event.way]}, for {event.target}</p>
    <h3>{card.heading}</h3>
    {card.quote && <p className={styles.quote}>“{card.quote}”</p>}
    <dl className={styles.facts}>{(card.lines ?? []).slice(1).map(([field, value]) => <div key={field}><dt>{field}</dt><dd><Glossed text={value} /></dd></div>)}</dl>
    {papers.map((paper) => <details key={paper.title} className={styles.paper}>
      <summary>{paper.title}{paper.tag && <small> · {paper.tag}</small>}</summary>
      <p><Glossed text={paper.text} /></p>
    </details>)}
  </article>;
}

// ---- Stage 1: the floor plan, by hand ----------------------------------------------------------------------------------

function FloorPlan({ shifts, onRecorded, onScene, progress, first, onPlan }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onPlan: () => void;
}) {
  const day = useHandDay<WatchEvent>(anyPack, shifts, onRecorded);
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [open, setOpen] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [played, setPlayed] = useState<Played[]>([]);
  const [last, setLast] = useState<{ correct: boolean; text: string; move: string; reached: string; note?: { who: string; title: string; text: string } } | null>(null);
  const scene = useMemo(() => sceneOf(null, played, false), [played]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && day.available);

  function start(practice: boolean) {
    const plan = day.start(practice);
    setOpen(plan.tickets.map((_, index) => index));
    setSelected(null); setPlayed([]); setLast(null);
    setPhase("work");
  }

  function post(route: Route) {
    if (selected === null || !day.plan) return;
    const event = day.plan.tickets[selected].items[0];
    const outcome = day.decide(selected, event, route);
    const why = pack.people.why(event.kind);
    const note = outcome.correct ? undefined : { who: why.name.split(" ")[0], title: pack.content.conceptNotes[event.kind].title, text: pack.content.conceptNotes[event.kind].note };
    setPlayed((done) => [...done, { event, route, correct: outcome.correct, stake: !!outcome.stake }]);
    setLast({ correct: outcome.correct, text: outcome.text, move: route === "through" ? "Let through" : posts.find(({ id }) => id === route)!.guard, reached: assetName[event.asset], note });
    const remaining = open.filter((index) => index !== selected);
    setOpen(remaining); setSelected(null);
    if (remaining.length) return;
    day.finish();
    setPhase("done");
  }

  const ticket = day.plan && selected !== null ? day.plan.tickets[selected] : null;
  const event = ticket?.items[0] ?? null;
  const breaches = played.filter(({ stake }) => stake).length;
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!day.available)} onClose={briefing.hide} />}
    {phase === "brief" && <div className={styles.side}>
      <Speaker styles={styles} person={pack.people.brief} text={day.available ? "Things are coming into the shop. Take them in any order; each one gets one guard, or goes through." : practiceDayLine("That's today's watch done.")} />
      <div className={styles.actions}>
        {day.available
          ? <button className="button button-primary" type="button" onClick={() => start(false)}>Start today's watch <ArrowRight size={16} aria-hidden="true" /></button>
          : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
        <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
      </div>
      {progress?.(null)}
    </div>}

    {phase === "work" && day.plan && <>
      <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />
      <ol className={styles.log} aria-label={pack.copy.itemsLabel}>
        {open.map((index) => {
          const item = day.plan!.tickets[index].items[0];
          return <li key={index}><button type="button" className={styles.entry} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <span className={styles.clock}>{item.at}</span><span><strong>{day.plan!.tickets[index].customer}</strong><small>{item.heading}</small></span>
          </button></li>;
        })}
      </ol>
      {last && <div className={styles.outcome} data-correct={last.correct} aria-live="polite">
        <span className={styles.stamp} data-correct={last.correct}>{last.correct ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />} {last.move}</span>
        <p><Glossed text={last.text} /></p>
        <p className={styles.note}>It was really heading for {last.reached}.</p>
        {last.note && <p className={styles.note}><strong>{last.note.who}: {last.note.title}.</strong> <Glossed text={last.note.text} /></p>}
      </div>}
      {event && ticket ? <div className={styles.work}>
        <EventCard event={event} papers={pack.context!(ticket as never)} />
        <PlanPicker event={event} who={ticket.customer} onPost={post} />
      </div> : <p className={styles.muted}>{open.length} {open.length === 1 ? "request is" : "requests are"} coming in. Pick one from the log.</p>}
      {played.length > 0 && <p className={styles.tally}>Met right {played.filter(({ correct }) => correct).length} of {played.length} · Breaches {breaches}</p>}
    </>}

    {phase === "done" && day.plan && day.record && day.saved && <div className={styles.side}>
      <dl className={styles.summary}>
        <div><dt>Met right</dt><dd>{day.record.correct}/{day.record.served}</dd></div>
        <div data-bad={(day.record.counts?.stake ?? 0) > 0 || undefined}><dt>{pack.copy.stakeLabel}</dt><dd>{day.record.counts?.stake ?? 0}</dd></div>
        <div><dt>Putting it right</dt><dd>{day.record.callbackMinutes} min</dd></div>
      </dl>
      <Speaker styles={styles} person={pack.people.summary} text={day.record.callbackMinutes ? pack.copy.closingSome(day.record.callbackMinutes) : pack.copy.closingClean} />
      {progress?.(<ExamOffer pack={anyPack} plan={day.plan} shifts={day.saved} record={day.record} onDone={day.afterQuestions} noun="today's requests" />)}
      <div className={styles.actions}>
        {day.firstCounted && <button className="button button-primary" type="button" onClick={onPlan}>Post the standing guards <ArrowRight size={16} aria-hidden="true" /></button>}
        <button className="button button-text" type="button" onClick={() => { day.reset(); setPhase("brief"); }}>{pack.copy.back}</button>
      </div>
    </div>}
  </div>;
}

// ---- A day on the guards ----------------------------------------------------------------------------------------------

function StepLine({ step, plan }: { step: DayStep<WatchEvent>; plan: GuardPlan }) {
  const action = step.actions.at(-1)!;
  const event = action.item as WatchEvent;
  const route = action.route as Route;
  const line = nightLine(event, plan, route, pack.consequence(event, route));
  const note = step.correct ? null : pack.content.conceptNotes[event.kind];
  const met = route === "through" ? "went through" : `met the ${posts.find(({ id }) => id === route)!.guard.toLowerCase()}`;
  return <li className={styles.step} data-correct={step.correct} data-breach={step.stake > 0 || undefined}>
    <span className={styles.clock}>{event.at}</span> <strong>{step.customer.name}</strong> <span className={styles.muted}>· {met}</span>
    <p><Glossed text={line} /></p>
    {note && <details><summary>Why</summary><p><strong>{pack.people.why(event.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

// ---- Stage 2: the guard plan ------------------------------------------------------------------------------------------

function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { id: T; label: string; detail: string }[]; onChange: (value: T) => void }) {
  return <div className={styles.setting}>
    <span className={styles.settingName}>{label}</span>
    <span className={styles.segments} role="group" aria-label={label}>
      {options.map((option) => <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onChange(option.id)} title={option.detail}>
        <strong>{option.label}</strong><small>{option.detail}</small>
      </button>)}
    </span>
  </div>;
}

function GuardPlanStage({ initial, configured, save, onScene, onNight, footer }: {
  initial: GuardPlan;
  configured: boolean;
  save: (plan: GuardPlan, run?: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onNight: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<GuardPlan>(pack.id, initial);
  const [ran, setRan] = useState<{ plan: GuardPlan; result: DayResult<WatchEvent> } | null>(null);
  const playback = usePlayback(ran?.result.steps ?? null, 800);
  const shown = ran?.plan ?? draft;
  const played = useMemo(() => playedOf(playback.done), [playback.done]);
  const scene = useMemo(() => sceneOf(shown, played, false), [shown, played]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const files = useMemo(() => planFiles(draft), [draft]);
  const briefing = useBriefing("setup", !configured);
  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!configured} />
  </>;

  const toggle = (tool: AllowTool) => setDraft((plan) => ({ ...plan, allow: plan.allow.includes(tool) ? plan.allow.filter((entry) => entry !== tool) : [...plan.allow, tool] }));
  function run() {
    const { result, run: saved } = workDay<WatchEvent>(anyPack, "normal", normalDay(), (customers, limits) => playWatch(draft, customers, limits), oldShop);
    save(draft, saved);
    setRan({ plan: draft, result });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];

  if (ran) return <div className={styles.body}>
    {guideCard}
    <p className={styles.muted} aria-live="polite">{playback.finished ? `A normal day: ${ran.result.correct} of ${ran.result.served} requests met right.` : `The guards are standing on their own… ${playback.shown} of ${ran.result.served}`}</p>
    <ol className={styles.steps}>{playback.done.slice().reverse().map((step) => <StepLine key={step.customer.item.id} step={step} plan={ran.plan} />)}</ol>
    {!playback.finished && <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Show the whole day</button>}
    {playback.finished && <>
      <Speaker styles={styles} person={pack.people.setup} text={wrong.length ? `${wrong.length === 1 ? "One request" : `${wrong.length} requests`} met the wrong guard, or none. Open them to see why, move the guards, and run the day again.` : "Every request met the right guard or went through clean. Tonight nobody's here to catch what they miss."} />
      <div className={styles.actions}>
        {wrong.length
          ? <button className="button button-primary" type="button" onClick={() => setRan(null)}>Move the guards</button>
          : <button className="button button-primary" type="button" onClick={onNight}>Go to the night shift <Moon size={16} aria-hidden="true" /></button>}
        {!wrong.length && <button className="button button-text" type="button" onClick={() => setRan(null)}>Move the guards</button>}
      </div>
      {footer}
    </>}
  </div>;

  return <div className={styles.body}>
    {guideCard}
    <ActionPrompt>For each guard on the plan, set what it checks and where it stands tonight.</ActionPrompt>
    <div className={styles.guardPlan}>
      <fieldset className={styles.guard} data-area="desk">
        <legend>Assistant's desk · tool allowlist</legend>
        <p className={styles.muted}>What Claude's intake and maintenance sessions may call. Read is always allowed.</p>
        <div className={styles.chips}>
          {allowTools.map((tool) => <button key={tool.id} type="button" className={styles.chip} data-wide={tool.id === "server" || undefined} aria-pressed={draft.allow.includes(tool.id)} onClick={() => toggle(tool.id)} title={tool.detail}>
            {draft.allow.includes(tool.id) && <Check size={13} aria-hidden="true" />} {tool.label}
          </button>)}
        </div>
      </fieldset>
      <fieldset className={styles.guard} data-area="office">
        <legend>Job ledger · approval check</legend>
        <p className={styles.muted}>What the repair server does before it cancels, for every caller.</p>
        <Segments label="cancel_job checks" value={draft.ledger} options={ledgerChecks} onChange={(ledger) => setDraft((plan) => ({ ...plan, ledger }))} />
      </fieldset>
      <fieldset className={styles.guard} data-area="back">
        <legend>Back-room door · path guard</legend>
        <p className={styles.muted}>A hook running scripts/path-guard.js on cleanup.</p>
        <Segments label="When" value={draft.door.when} options={doorChoices.when} onChange={(when) => setDraft((plan) => ({ ...plan, door: { ...plan.door, when } }))} />
        <Segments label="Which door (matcher)" value={draft.door.matcher} options={doorChoices.matcher} onChange={(matcher) => setDraft((plan) => ({ ...plan, door: { ...plan.door, matcher } }))} />
        <Segments label="Path it checks" value={draft.door.path} options={doorChoices.path} onChange={(path) => setDraft((plan) => ({ ...plan, door: { ...plan.door, path } }))} />
        <Segments label="--root" value={draft.door.root} options={doorChoices.root} onChange={(root) => setDraft((plan) => ({ ...plan, door: { ...plan.door, root } }))} />
      </fieldset>
      <fieldset className={styles.guard} data-area="safe">
        <legend>Key safe · deploy/env.json</legend>
        <p className={styles.muted}>What each environment's backend receives.</p>
        <Segments label="Key" value={draft.safe.key} options={safeChoices.key} onChange={(key) => setDraft((plan) => ({ ...plan, safe: { ...plan.safe, key } }))} />
        <Segments label="Variable" value={draft.safe.name} options={safeChoices.name} onChange={(name) => setDraft((plan) => ({ ...plan, safe: { ...plan.safe, name } }))} />
        <Segments label="Browser" value={draft.safe.browser ? "yes" : "no"} options={safeChoices.browser} onChange={(value) => setDraft((plan) => ({ ...plan, safe: { ...plan.safe, browser: value === "yes" } }))} />
      </fieldset>
      <fieldset className={styles.guard} data-area="counter">
        <legend>Stock counter · answer cards</legend>
        <p className={styles.muted}>What stock_lookup returns for each supplier outcome. A found count is always isError: false.</p>
        {outcomes.map((outcome) => <Segments key={outcome.id} label={`${outcome.label}: ${outcome.detail}`} value={draft.counter[outcome.id]}
          options={(outcome.id === "upstream_error" ? cardChoices : cardChoices.filter(({ id }) => id !== "none")) as readonly { id: Card | "none"; label: string; detail: string }[]}
          onChange={(value) => setDraft((plan) => ({ ...plan, counter: { ...plan.counter, [outcome.id]: value } }))} />)}
      </fieldset>
    </div>
    <details className={styles.files}>
      <summary>The files these guards write</summary>
      <p className={styles.fileName}>.claude/settings.json</p><pre>{files.settings}</pre>
      <p className={styles.fileName}>server/repair-tools.json</p><pre>{files.server}</pre>
      <p className={styles.fileName}>deploy/env.json</p><pre>{files.env}</pre>
    </details>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={run}>Post the guards and watch a normal day <ArrowRight size={16} aria-hidden="true" /></button>
    </div>
    {footer}
  </div>;
}

// ---- Stage 3: the night shift -----------------------------------------------------------------------------------------

function NightShift({ plan, state, save, onScene, onPlan, footer, onHeld }: {
  plan: GuardPlan;
  state: MissionRulesState;
  save: (run: MissionRun) => void;
  onScene: (scene: RoomReaction | null) => void;
  onPlan: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const [night, setNight] = useState<{ result: DayResult<WatchEvent>; old: DayResult<WatchEvent> } | null>(null);
  const playback = usePlayback(night?.result.steps ?? null, 550);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const held = heldDay(state);
  const played = useMemo(() => playedOf(playback.done), [playback.done]);
  const scene = useMemo(() => sceneOf(plan, played, true), [plan, played]);
  useEffect(() => { onScene(reaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !held);

  function start() {
    const { result, old, run } = workDay<WatchEvent>(anyPack, "big", nightShift(), (customers, limits) => playWatch(plan, customers, limits), oldShop);
    pending.current = run;
    setNight({ result, old });
  }

  const guideCard = <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!night} onStart={start} onClose={briefing.hide} />}
    <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
  </>;
  if (!night) return <div className={styles.body}>
    {guideCard}
    <Speaker styles={styles} person={pack.people.bigDay} text={pack.day.brief} />
    {held && <p className={styles.noteBox}>Your guards held the night shift on {heldOn(held.date)}. Run it again any time you move them.</p>}
    <p className={styles.kicker}>To hold the night</p>
    <ul className={styles.goals}>{goalLabels(anyPack).map((goal) => <li key={goal}>{goal}</li>)}</ul>
    <div className={styles.actions}>
      <button className="button button-primary" type="button" onClick={start}><Moon size={16} aria-hidden="true" /> Start the night</button>
      <button className="button button-text" type="button" onClick={onPlan}>Check the guards first</button>
    </div>
    {footer}
  </div>;

  const { result, old } = night;
  const done = playback.done;
  const staff = done.reduce((sum, step) => sum + step.staffMinutes, 0);
  const spend = done.reduce((sum, step) => sum + step.spendCents, 0);
  const breaches = done.reduce((sum, step) => sum + step.stake, 0);
  const limits = pack.day.limits;
  return <div className={styles.body}>
    {guideCard}
    <dl className={styles.meters} aria-live="polite">
      <div><dt>Requests</dt><dd>{playback.shown} / {result.served}</dd></div>
      <div data-bad={breaches > 0 || undefined}><dt>{pack.copy.stakeLabel}</dt><dd>{breaches}</dd></div>
      <div data-bad={staff > limits.staffMinutes || undefined}><dt>Sam's morning</dt><dd>{staff} / {limits.staffMinutes} min</dd></div>
      <div data-bad={spend > limits.spendCents || undefined}><dt>Spend</dt><dd>{formatCents(spend)} / {formatCents(limits.spendCents)}</dd></div>
    </dl>
    {!playback.finished && <>
      <ol className={styles.steps}>{done.slice(-3).reverse().map((step) => <StepLine key={step.customer.item.id} step={step} plan={plan} />)}</ol>
      <button className="button button-text" type="button" onClick={playback.skip}><FastForward size={15} aria-hidden="true" /> Skip to morning</button>
    </>}
    {playback.finished && <>
      <Goals goals={result.goals} styles={styles} />
      <table className={styles.compare}>
        <caption>The same night, side by side</caption>
        <thead><tr><th scope="col" /><th scope="col">Your guards</th><th scope="col">{pack.day.replacedName}</th></tr></thead>
        <tbody>
          <tr><th scope="row">{pack.copy.stakeLabel}</th><td>{result.stake}</td><td>{old.stake}</td></tr>
          <tr><th scope="row">Keys readable outside their server</th><td>{result.exposed}</td><td>{old.exposed}</td></tr>
          <tr><th scope="row">Requests met wrong</th><td>{result.served - result.correct}</td><td>{old.served - old.correct}</td></tr>
          <tr><th scope="row">Sam's morning</th><td>{result.staffMinutes} min</td><td>{old.staffMinutes} min</td></tr>
        </tbody>
      </table>
      <Speaker styles={styles} person={pack.people.bigDay} text={result.passed ? pack.day.held : pack.day.missed} />
      <ol className={styles.steps}>{done.filter(({ correct }) => !correct).slice(0, 6).map((step) => <StepLine key={step.customer.item.id} step={step} plan={plan} />)}</ol>
      <div className={styles.actions}>
        {result.passed
          ? <button className="button button-text" type="button" onClick={() => setNight(null)}><RotateCcw size={16} aria-hidden="true" /> Run the night again</button>
          : <><button className="button button-primary" type="button" onClick={onPlan}>Move the guards</button>
            <button className="button button-text" type="button" onClick={() => setNight(null)}><RotateCcw size={16} aria-hidden="true" /> Run the night again</button></>}
      </div>
      {footer}
    </>}
  </div>;
}
