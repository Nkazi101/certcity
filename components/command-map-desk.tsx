"use client";

// Lucas Branch Library's map table: the archive search (CCAR-F 1.2, 1.3, 5.3; research/mission-briefs/archive-search.md).
// Claude coordinates two searchers (subagents), one per collection, and the ward map on the table in the coordination
// room is the editor's report (lib/scene/map-room.ts): squares colour as results come back, a square written up "no
// records" that nobody searched is stamped in red, and the searchers walk to their own stacks.
//   Layout A (the default): Today's requests by hand, one question per thing that lands (components/missions/talk-hand.tsx);
//   five standing orders, one page each (plan-layouts TalkPlan; lib/missions/command-map.ts settingsToRules); the council
//   request with the map server going down at hour 46 (TalkDay).
//   `?work=panel` keeps the older side panel: pins on a 2D ward map, a select per kind, and the playback on the map.
import { useSetupDraft } from "./use-activity-draft";
import { practiceDayLine, practiceLabel } from "./missions/practice-copy";
import { ExamOffer, MissionHeader, Speaker as KitSpeaker, byRules, heldOn, useBigDayRecord, useMissionData, usePlayback as useStepPlayback, useStage, workDay } from "./missions/mission-frame";
import { ArrowRight, Check, FastForward, Lock, MapPin, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { goalLabels, replacedRules, rulesComplete, runDay } from "../lib/missions/kit";
import type { AnyPack, DayResult, DayStep, Rules } from "../lib/missions/kit";
import { archiveSearch as pack, asked, collectionName, collectionOf, detailsOf, groupOf, list, missNoteOf, other, owner, searcherName } from "../lib/missions/packs/archive-search";
import type { Concept, Group, Route, Slice } from "../lib/missions/packs/archive-search";
import { cellKey, cellsAfter, cellsOf, council, councilSpacing, crashHour, groupAnswers, mapAt, normalDay, normalSpacing, optionOf, pageOfKind, playOrders, returnHours,
  rulesToSettings, setCell, settingPages, settingsComplete, settingsToRules, wards } from "../lib/missions/command-map";
import type { ArchiveSettings, Beat, CellState, CellUpdate, MapPlay, SettingId } from "../lib/missions/command-map";
import { heldDay, missionRulesKey, readMissionState, saveMissionState, tallyOf } from "../lib/missions/storage";
import type { MissionRulesState, MissionRun } from "../lib/missions/storage";
import { completedShifts, localDate, nextShiftNumber, planShift, recordShift, shiftAvailableToday } from "../lib/shifts/engine";
import type { Decision, ShiftContent, ShiftPlan, ShiftState } from "../lib/shifts/engine";
import { readShiftState, saveShiftState, shiftStorageKey } from "../lib/shifts/storage";
import { subscribeToProgress } from "../lib/progress-storage";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { mapPoint, searcherPoint } from "../lib/scene/map-room";
import type { MapScene, MapSpot } from "../lib/scene/map-room";
import { GlossaryScope, Glossed } from "./glossary/peek";
import { ActionPrompt, MissionBriefing, StageGuideCard, useBriefing } from "./missions/briefing";
import type { MissionDeskProps } from "./missions/desks";
import { TalkHand } from "./missions/talk-hand";
import type { HandStory } from "./missions/talk-hand";
import { TalkDay, TalkPlan, metKinds } from "./missions/plan-layouts";
import { RoomChoices } from "./missions/room-answers";
import type { RoomChoice } from "./missions/room-answers";
import { closestLimit, dayLines, groupIssues, limitGuesses, talkLayout } from "./missions/day-kit";
import { skillKit } from "./missions/pack-skills";
import type { SkillCopy } from "./missions/pack-skills";
import type { StageNav, WorkModel } from "./missions/work-layouts";
import styles from "./command-map-desk.module.css";

type Stage = "today" | "orders" | "council";
type WorkerId = "map-search" | "register-search";
type Layout = { request: string; periods: readonly string[] };
/** A pin carries the name of the researcher it belongs to, never what kind of thing it is: that's on the card. */
type Pin = { id: string; ticket: number; slice: Slice; who: string };

const content = pack.content as unknown as ShiftContent<string, Slice>;
const anyPack = pack as unknown as AnyPack;
const routeLabel = (route: Route) => pack.routes.find(({ id }) => id === route)!.label;
const stateLabel: Record<CellState, string> = {
  open: "not searched yet", out: "a searcher is on it", verified: "searched, rows cited", none: "searched, none found",
  gap: "reported as not searched", stalled: "waiting after a wrong call", hidden: "reported “no records”, never searched", exposed: "read by the wrong searcher",
};

function sceneOf(layouts: readonly Layout[], cells: ReadonlyMap<string, CellUpdate>, workers: Record<WorkerId, string | null>, crash: boolean, hour: number): RoomReaction {
  const map: MapScene = {
    layout: layouts, crash, hour,
    cells: [...cells.values()].map(({ key, state }) => ({ key, state })),
    workers: (["map-search", "register-search"] as const).map((id) => ({ id, ward: workers[id] })),
  };
  return { waiting: 0, callbacks: 0, event: null, frame: true, map };
}

const layoutsOf = (slices: readonly Slice[]): Layout[] =>
  [...new Set(slices.map(({ request }) => request))].map((request) => ({ request, periods: [...new Set(slices.filter((slice) => slice.request === request).map(({ period }) => period))].sort() }));

// ---- The map ----------------------------------------------------------------------------------------------------------

function WardMap({ layouts, cells, pins, workers, crash, selected, onPin, flashes }: {
  layouts: readonly Layout[];
  cells: ReadonlyMap<string, CellUpdate>;
  pins?: readonly Pin[];
  workers: Record<WorkerId, string | null>;
  crash?: boolean;
  selected?: string | null;
  onPin?: (pin: Pin) => void;
  /** Wards where something just happened (a beat in a playback). */
  flashes?: readonly { request: string; ward: string; correct: boolean }[];
}) {
  return <div className={styles.maps}>
    {layouts.map((layout) => <section key={layout.request} className={styles.map} aria-label={`Ward map: ${layout.request}`}>
      <header className={styles.mapHead}><strong>{layout.request}</strong><span>{layout.periods.join(" · ")}</span>{crash && <span className={styles.down}>Map server down</span>}</header>
      <div className={styles.wards}>
        {wards.map((ward) => {
          const here = pins?.filter((pin) => pin.slice.request === layout.request && (pin.slice.wards[0] ?? pin.slice.gap[0]) === ward) ?? [];
          const flash = flashes?.find((entry) => entry.request === layout.request && entry.ward === ward);
          const worker = (Object.entries(workers) as [WorkerId, string | null][]).filter(([, at]) => at === `${layout.request}|${ward}`).map(([id]) => id);
          return <div key={ward} className={styles.ward} data-flash={flash ? (flash.correct ? "good" : "bad") : undefined}>
            <span className={styles.wardName}>{ward}</span>
            <div className={styles.cells} style={{ gridTemplateColumns: `auto repeat(${layout.periods.length}, minmax(0, 1fr))` }}>
              {(["maps", "register"] as const).map((collection) => <div key={collection} className={styles.cellRow}>
                <span className={styles.collection}>{collection === "maps" ? "Maps" : "Register"}</span>
                {layout.periods.map((period) => {
                  const cell = cells.get(cellKey(layout.request, ward, collection, period));
                  const state = cell?.state ?? "open";
                  return <span key={period} className={styles.cell} data-state={state} title={`${ward} · ${collection === "maps" ? "Historic maps" : "Property register"}${layout.periods.length > 1 ? ` · ${period}` : ""}: ${stateLabel[state]}`}>
                    {state === "verified" && cell?.rows ? cell.rows : state === "hidden" ? "✕" : state === "none" ? "0" : state === "gap" ? "gap" : state === "exposed" ? <Lock size={11} aria-label="read by the wrong worker" /> : ""}
                  </span>;
                })}
              </div>)}
            </div>
            {here.length > 0 && <div className={styles.pins}>{here.map((pin) => <button key={pin.id} type="button" className={styles.pin} aria-pressed={selected === pin.id}
              onClick={() => onPin?.(pin)} aria-label={`${pin.who}'s pin on ${ward}`}><MapPin size={13} aria-hidden="true" /> {pin.who}</button>)}</div>}
            {worker.length > 0 && <div className={styles.tokens}>{worker.map((id) => <span key={id} className={styles.token} data-worker={id} data-down={crash && id === "map-search" || undefined}>{id === "map-search" ? "M" : "R"}</span>)}</div>}
          </div>;
        })}
      </div>
    </section>)}
    <div className={styles.legend} aria-hidden="true">
      {(["verified", "none", "gap", "out", "stalled", "hidden", "exposed"] as const).map((state) => <span key={state}><i data-state={state} /> {stateLabel[state]}</span>)}
    </div>
  </div>;
}

function Speaker({ who, text }: { who: "reese" | "mina"; text: string }) {
  const person = who === "reese" ? pack.people.setup : pack.people.bigDay;
  return <KitSpeaker person={person} text={text} />;
}

function SliceCard({ slice, ticketLine, who, children }: { slice: Slice; ticketLine: string; who: string; children?: ReactNode }) {
  const card = pack.card(slice);
  const papers = pack.context?.({ id: slice.id, concept: slice.kind, returning: false, customer: who, line: ticketLine, kind: "single", items: [slice] }) ?? [];
  return <article className={styles.slice} aria-live="polite">
    <p className={styles.muted}>{who} · {slice.request}</p>
    <h3>{card.heading}</h3>
    {card.quote && <p className={styles.quote}>“{card.quote}”</p>}
    <dl className={styles.facts}>{card.lines?.map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}</dl>
    {papers.length > 0 && <details className={styles.papers}><summary>{papers.length} papers on the table</summary>
      {papers.map((paper) => <p key={paper.title}><strong>{paper.title}.</strong> <Glossed text={paper.text} /></p>)}</details>}
    {children}
  </article>;
}

function BeatLine({ beat }: { beat: Beat }) {
  const note = beat.correct ? null : pack.content.conceptNotes[beat.slice.kind];
  return <li className={styles.beat} data-correct={beat.correct}>
    <strong>{beat.customer.name}</strong> <span className={styles.muted}>{beat.slice.request} · {[...beat.slice.wards, ...beat.slice.gap].join(", ")}</span>
    <p><Glossed text={beat.text} /></p>
    {note && <details><summary>Order used: {pack.rules.kinds.find(({ id }) => id === beat.slice.kind)?.label} → {routeLabel(beat.route)}</summary>
      <p><strong>{pack.people.why(beat.slice.kind).name.split(" ")[0]}: {note.title}.</strong> <Glossed text={note.note} /></p></details>}
  </li>;
}

// ---- The desk ---------------------------------------------------------------------------------------------------------

function useMapState() {
  const [state, setState] = useState<MissionRulesState | null>(null);
  const [shifts, setShifts] = useState<ShiftState<string> | null>(null);
  useEffect(() => {
    const read = () => { setState(readMissionState(pack as never)); setShifts(readShiftState(pack.id)); };
    read();
    return subscribeToProgress((key) => { if (key === null || key === missionRulesKey(pack) || key === shiftStorageKey(pack.id)) read(); });
  }, []);
  return { state, setState, shifts, setShifts };
}

/** The desk: layout A by default (the conversation box over the room); `?work=panel` keeps the older side panel. */
export function CommandMapDesk(props: MissionDeskProps) {
  return talkLayout() ? <TalkMapDesk {...props} /> : <PanelDesk {...props} />;
}

function PanelDesk({ onClose, onScene, progress, onHeld }: MissionDeskProps) {
  const { state, setState, shifts, setShifts } = useMapState();
  const [stage, setStage] = useState<Stage | null>(null);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const ordersSaved = rulesComplete(pack as never, state?.rules);
  const open: Record<Stage, boolean> = { today: true, orders: counted > 0, council: ordersSaved };
  useEffect(() => {
    if (stage || !state || !shifts) return;
    setStage(!counted ? "today" : !ordersSaved ? "orders" : !heldDay(state) ? "council" : "today");
  }, [stage, state, shifts, counted, ordersSaved]);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: MissionRulesState) => { saveMissionState(pack as never, next); setState(next); }, [setState]);
  if (!stage || !state || !shifts) return null;
  const tabs: readonly [Stage, string, string][] = [["today", "Today's requests", "Open"], ["orders", "Standing orders", "After your first day"], ["council", "Council records request", "After you write the orders"]];
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="map-title" data-shift-panel={pack.id} data-dock="right">
    <MissionHeader styles={styles} place={`Lucas Branch Library · ${pack.room}`} title={tabs.find(([id]) => id === stage)![1]} titleId="map-title"
      tabs={tabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the map table" label="Coordination stages" />
    {stage === "today" && <Today shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress} first={!counted && !ordersSaved} onOrders={() => setStage("orders")} />}
    {stage === "orders" && <Orders state={state} save={save} onScene={onScene} onCouncil={() => setStage("council")} footer={progress?.(null)} />}
    {stage === "council" && <Council state={state} save={save} onScene={onScene} onOrders={() => setStage("orders")} footer={progress?.(null)} onHeld={onHeld} />}
  </section></GlossaryScope>;
}

// ---- Stage 1: today's requests, by hand -------------------------------------------------------------------------------

function Today({ shifts, onRecorded, onScene, progress, first, onOrders }: {
  shifts: ShiftState<string>;
  onRecorded: (state: ShiftState<string>) => void;
  onScene: (scene: RoomReaction | null) => void;
  progress?: (bridge: ReactNode | null) => ReactNode;
  first: boolean;
  onOrders: () => void;
}) {
  const [phase, setPhase] = useState<"brief" | "work" | "done">("brief");
  const [plan, setPlan] = useState<ShiftPlan<string, Slice> | null>(null);
  const [practice, setPractice] = useState(false);
  const [pins, setPins] = useState<Pin[]>([]);
  const [selected, setSelected] = useState<Pin | null>(null);
  const [cells, setCells] = useState<Map<string, CellUpdate>>(new Map());
  const [workers, setWorkers] = useState<Record<WorkerId, string | null>>({ "map-search": null, "register-search": null });
  const [inFlight, setInFlight] = useState(0);
  const [last, setLast] = useState<{ correct: boolean; text: string; note?: string } | null>(null);
  const decisions = useRef<Decision[]>([]);
  const [record, setRecord] = useState<ShiftState<string>["shifts"][number] | null>(null);
  const [saved, setSaved] = useState<ShiftState<string> | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const available = shiftAvailableToday(shifts);
  const number = nextShiftNumber(shifts);
  const layouts = useMemo(() => plan ? layoutsOf(plan.tickets.map(({ items }) => items[0])) : [], [plan]);
  // The briefing comes before the work on your first day; after that it's one tap away on the guide card.
  const briefing = useBriefing("hand", first && available);

  useEffect(() => { onScene(sceneOf(layouts, cells, workers, false, 0)); }, [layouts, cells, workers, onScene]);

  function start(asPractice: boolean) {
    const next = planShift(content, shifts, asPractice ? Math.max(content.unlockOrder.length, number) : number, asPractice ? Date.now() % 100_000 : number);
    setPlan(next as ShiftPlan<string, Slice>); setPractice(asPractice);
    setPins(next.tickets.map((ticket, index) => ({ id: ticket.items[0].id, ticket: index, slice: ticket.items[0], who: ticket.customer.split(" ")[0] })));
    setCells(new Map()); setSelected(null); setLast(null); setInFlight(0); decisions.current = [];
    setPhase("work");
  }

  const finish = useCallback(() => {
    if (!plan) return;
    const latest = readShiftState<string>(pack.id);
    const counted = !practice && shiftAvailableToday(latest);
    const next = recordShift(latest, plan, decisions.current, {}, localDate(), !counted);
    saveShiftState(pack.id, next);
    if (!counted) setPractice(true);
    setRecord(next.shifts.at(-1)!); setSaved(next); onRecorded(next); setPhase("done");
  }, [plan, practice, onRecorded]);

  useEffect(() => { if (phase === "work" && plan && !pins.length && !inFlight) finish(); }, [phase, plan, pins, inFlight, finish]);

  function choose(route: Route) {
    if (!plan || !selected) return;
    const { slice, ticket, who } = selected;
    const outcome = pack.consequence(slice, route);
    const first = slice.id === plan.tickets[ticket].items[0].id;
    const before = first ? pack.consequence(slice, pack.replacedRoute(slice)) : null;
    decisions.current.push({ ticketId: plan.tickets[ticket].id, correct: outcome.correct, cost: outcome.minutes, counts: { stake: Number(!!outcome.stake) },
      ...(before && { baseline: { cost: before.minutes, counts: { stake: Number(!!before.stake) } } }) });
    setCells((current) => { const next = new Map(current); for (const cell of cellsAfter(slice, route)) setCell(next, cell); return next; });
    setPins((current) => current.filter(({ id }) => id !== selected.id));
    setLast({ correct: outcome.correct, text: outcome.text, note: outcome.correct ? undefined : pack.content.conceptNotes[slice.kind].note });
    setSelected(null);
    // Sent out: the worker walks to the ward, and the result comes back as a new pin (or, for a rewritten brief or a worker
    // kept in scope, as cited rows).
    const sentOut = outcome.correct && (outcome.follow || cellsAfter(slice, route).some(({ state }) => state === "out"));
    if (!sentOut) return;
    const worker = (outcome.follow?.worker ?? slice.worker) as WorkerId;
    setWorkers((current) => ({ ...current, [worker]: `${slice.request}|${slice.wards[0] ?? slice.gap[0]}` }));
    setInFlight((count) => count + 1);
    timers.current.push(window.setTimeout(() => {
      setWorkers((current) => ({ ...current, [worker]: null }));
      if (outcome.follow) setPins((current) => [...current, { id: outcome.follow!.id, ticket, slice: outcome.follow!, who }]);
      else setCells((current) => { const next = new Map(current); for (const ward of slice.wards) next.set(cellKey(slice.request, ward, slice.collection, slice.period), { key: cellKey(slice.request, ward, slice.collection, slice.period), state: "verified" }); return next; });
      setInFlight((count) => count - 1);
    }, window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 50 : 1700));
  }

  const hidden = [...cells.values()].filter(({ state }) => state === "hidden").length;
  // Before the day starts there's no map yet: the side panel takes the whole width.
  return <div className={styles.body} style={phase === "brief" ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="hand" started={phase !== "brief"} onStart={() => start(!available)} onClose={briefing.hide} />}
    {phase !== "brief" && <div className={styles.board}>
      <WardMap layouts={layouts} cells={cells} pins={pins} workers={workers} selected={selected?.id} onPin={phase === "work" ? setSelected : undefined} />
    </div>}
    <div className={styles.side}>
      {phase === "brief" && <>
        <Speaker who="reese" text={available ? (first ? pack.copy.first : "New requests are coming in. Each pin is something on the coordination table; take them in whatever order makes sense.") : practiceDayLine("That's today's requests done.")} />
        <div className={styles.actions}>
          {available
            ? <button className="button button-primary" type="button" onClick={() => start(false)}>Open today's requests <ArrowRight size={16} aria-hidden="true" /></button>
            : <button className="button button-primary" type="button" onClick={() => start(true)}><RotateCcw size={16} aria-hidden="true" /> {practiceLabel()}</button>}
          <button className="button button-text" type="button" onClick={briefing.show}>Hear the briefing</button>
        </div>
        {progress?.(null)}
      </>}
      {phase === "work" && <>
        <StageGuideCard guide={anyPack.guide?.hand} onBriefing={briefing.show} expanded={first} />
        {last && <p className={styles.outcome} data-correct={last.correct}>{last.correct ? <Check size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />} <span><Glossed text={last.text} />{last.note && <><br /><em><Glossed text={last.note} /></em></>}</span></p>}
        {selected && plan
          ? <SliceCard slice={selected.slice} ticketLine={plan.tickets[selected.ticket].line} who={plan.tickets[selected.ticket].customer}>
              <ActionPrompt>On the table for {plan.tickets[selected.ticket].customer}: {pack.card(selected.slice).heading}. What does the coordinator do with it?</ActionPrompt>
              <div className={styles.routes} role="group" aria-label={pack.copy.routesLabel}>
                {pack.routes.map((route) => <button key={route.id} type="button" onClick={() => choose(route.id)}><strong>{route.label}</strong><small>{route.hint}</small></button>)}
              </div>
            </SliceCard>
          : <p className={styles.muted}>{pins.length ? `${pins.length} ${pins.length === 1 ? "pin" : "pins"} on the map. Pick one.` : inFlight ? "A worker is out at the stacks…" : ""}</p>}
      </>}
      {phase === "done" && record && saved && plan && <>
        <dl className={styles.summary}>
          <div><dt>Handled the right way</dt><dd>{record.correct}/{record.served}</dd></div>
          <div><dt>Wards stamped “no records” unsearched</dt><dd>{hidden}</dd></div>
          <div><dt>Follow-up owed</dt><dd>{record.callbackMinutes} min</dd></div>
        </dl>
        <Speaker who="reese" text={record.callbackMinutes ? pack.copy.closingSome(record.callbackMinutes) : pack.copy.closingClean} />
        {progress?.(<ExamOffer pack={anyPack} plan={plan} shifts={saved} record={record} noun="today's requests" onDone={(next) => { setSaved(next); setRecord(next.shifts.find(({ id }) => id === record.id)!); onRecorded(next); }} />)}
        <div className={styles.actions}>
          {completedShifts(saved).length <= 1 && !practice && <button className="button button-primary" type="button" onClick={onOrders}>Write the standing orders <ArrowRight size={16} aria-hidden="true" /></button>}
          <button className="button button-text" type="button" onClick={() => setPhase("brief")}>Back to the table</button>
        </div>
      </>}
    </div>
  </div>;
}

// ---- Playback of a whole day on the map -------------------------------------------------------------------------------

function usePlayback(play: MapPlay | null, withCrash: boolean, onScene: (scene: RoomReaction | null) => void) {
  const [hour, setHour] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [crashing, setCrashing] = useState(false);
  const crashed = useRef(false);
  const end = play ? Math.max(...play.beats.map(({ at }) => at)) + 1 : 0;
  useEffect(() => {
    setHour(0); crashed.current = false; setCrashing(false);
    if (play && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setHour(end);
  }, [play, end]);
  useEffect(() => {
    if (!play || hour >= end || crashing) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(end, hour + .25 * speed);
      if (withCrash && !crashed.current && hour < crashHour && next >= crashHour) {
        crashed.current = true; setHour(crashHour); setCrashing(true);
        window.setTimeout(() => setCrashing(false), speed > 2 ? 700 : 2600);
        return;
      }
      setHour(next);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [play, hour, end, speed, crashing, withCrash]);
  const cells = useMemo(() => play ? mapAt(play, hour) : new Map<string, CellUpdate>(), [play, hour]);
  const workers = useMemo(() => {
    const out: Record<WorkerId, string | null> = { "map-search": null, "register-search": null };
    for (const beat of play?.beats ?? []) if (beat.at <= hour && hour < beat.at + returnHours && beat.cells.some(({ state }) => state === "out")) out[beat.worker as WorkerId] = `${beat.slice.request}|${beat.ward}`;
    return out;
  }, [play, hour]);
  const flashes = useMemo(() => (play?.beats ?? []).filter(({ at }) => at <= hour && hour < at + 1.5).map((beat) => ({ request: beat.slice.request, ward: beat.ward, correct: beat.correct })), [play, hour]);
  const down = withCrash && hour >= crashHour;
  useEffect(() => { if (play) onScene(sceneOf(play.maps, cells, workers, down, hour)); }, [play, cells, workers, down, hour, onScene]);
  return { hour, cells, workers, flashes, down, crashing, finished: !!play && hour >= end && !crashing, speed, setSpeed, skip: () => { crashed.current = true; setCrashing(false); setHour(end); } };
}

// ---- Stage 2: standing orders -----------------------------------------------------------------------------------------

function Orders({ state, save, onScene, onCouncil, footer }: {
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onCouncil: () => void;
  footer?: ReactNode;
}) {
  const [draft, setDraft] = useSetupDraft<Rules>(pack.id, state.rules);
  const [play, setPlay] = useState<MapPlay | null>(null);
  const playback = usePlayback(play, false, onScene);
  const complete = rulesComplete(pack as never, draft);
  const briefing = useBriefing("setup", !rulesComplete(pack as never, state.rules));

  function run() {
    if (!rulesComplete(pack as never, draft)) return;
    const day = runDay(pack as never, draft as Record<string, string>, normalDay());
    const before = runDay(pack as never, replacedRules(pack as never), normalDay());
    const attempt: MissionRun = { id: `normal-${Date.now()}`, day: "normal", date: localDate(), passed: day.correct === day.served, ...tallyOf(day), baseline: tallyOf(before) };
    save({ ...state, rules: draft, attempts: [...state.attempts, attempt] });
    setPlay(playOrders(draft as Record<string, string>, normalDay(), normalSpacing));
  }
  const wrong = play?.beats.filter(({ correct }) => !correct) ?? [];
  return <div className={styles.body}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <div className={styles.board}>
      {play
        ? <><div className={styles.boardHead}><span className={styles.clock}>Hour {Math.floor(playback.hour)}</span>{!playback.finished && <button type="button" className={styles.speed} onClick={playback.skip}><FastForward size={14} aria-hidden="true" /> Skip to the end</button>}</div>
            <WardMap layouts={play.maps} cells={playback.cells} workers={playback.workers} flashes={playback.flashes} /></>
        : <div className={styles.emptyMap}><MapPin size={28} aria-hidden="true" /><p>Write the coordinator's standing orders; a normal day of requests plays out here.</p></div>}
    </div>
    <div className={styles.side}>
      <StageGuideCard guide={anyPack.guide?.setup} onBriefing={briefing.show} expanded={!rulesComplete(pack as never, state.rules)} />
      {!play && <>
        <ActionPrompt>For each kind of thing that lands on the table, choose what the coordinator does next.</ActionPrompt>
        <form className={styles.orders} onSubmit={(event) => { event.preventDefault(); run(); }}>
          <p className={styles.ordersTitle}>Standing orders · research coordinator</p>
          {pack.rules.kinds.map(({ id, label, detail }) => <label key={id}>
            <span><strong>{label}</strong><small>{detail}</small></span>
            <select id={`orders-${id}`} value={draft[id] ?? ""} onChange={(event) => setDraft({ ...draft, [id]: event.target.value || undefined })}>
              <option value="">Choose…</option>
              {pack.routes.map((route) => <option key={route.id} value={route.id}>{route.label}</option>)}
            </select>
          </label>)}
          <div className={styles.actions}>
            <button className="button button-primary" type="submit" disabled={!complete}>Sign the orders and run a normal day <ArrowRight size={16} aria-hidden="true" /></button>
            <p className={styles.mutedDark}>{complete ? "The coordinator works on these orders from now on." : `${pack.rules.kinds.filter(({ id }) => draft[id]).length} of ${pack.rules.kinds.length} orders written.`}</p>
          </div>
        </form>
        {footer}
      </>}
      {play && !playback.finished && <p className={styles.muted} aria-live="polite">The coordinator is working on your orders. Watch the workers and the map.</p>}
      {play && playback.finished && <>
        <p className={styles.muted}>A normal day: {play.beats.length - wrong.length} of {play.beats.length} things on the table handled the right way.</p>
        {wrong.length > 0 && <ol className={styles.beats}>{wrong.map((beat) => <BeatLine key={beat.slice.id + beat.route} beat={beat} />)}</ol>}
        <Speaker who="reese" text={wrong.length ? `${wrong.length === 1 ? "One thing" : `${wrong.length} things`} went the wrong way. Open each to see the order that sent it there, fix it, and run the day again.` : "Every ward came out searched, empty or honestly marked. The council request is when it counts: three days, and the map server won't last."} />
        <div className={styles.actions}>
          {wrong.length
            ? <button className="button button-primary" type="button" onClick={() => setPlay(null)}>Fix the orders</button>
            : <button className="button button-primary" type="button" onClick={onCouncil}>Go to the council request <ArrowRight size={16} aria-hidden="true" /></button>}
          {!wrong.length && <button className="button button-text" type="button" onClick={() => setPlay(null)}>Edit the orders</button>}
        </div>
        {footer}
      </>}
    </div>
  </div>;
}

// ---- Stage 3: the council records request -----------------------------------------------------------------------------

function Council({ state, save, onScene, onOrders, footer, onHeld }: {
  state: MissionRulesState;
  save: (next: MissionRulesState) => void;
  onScene: (scene: RoomReaction | null) => void;
  onOrders: () => void;
  footer?: ReactNode;
  onHeld?: () => void;
}) {
  const rules = state.rules as Record<string, string>;
  const [play, setPlay] = useState<MapPlay | null>(null);
  const [day, setDay] = useState<DayResult | null>(null);
  const [old, setOld] = useState<{ day: DayResult; hidden: number } | null>(null);
  const playback = usePlayback(play, true, onScene);
  const pending = useRef<MissionRun | null>(null);
  const held = heldDay(state);
  const briefing = useBriefing("bigDay", !held);

  useEffect(() => {
    if (!playback.finished || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    save({ ...state, attempts: [...state.attempts, run] });
    if (run.passed) onHeld?.();
  }, [playback.finished, save, state, onHeld]);

  function start() {
    if (!rulesComplete(pack as never, rules)) return;
    const judged = runDay(pack as never, rules, council(), pack.day.limits);
    const before = runDay(pack as never, replacedRules(pack as never), council(), pack.day.limits);
    const oldMap = mapAt(playOrders(replacedRules(pack as never), council(), councilSpacing), 999);
    pending.current = { id: `big-${Date.now()}`, day: "big", date: localDate(), passed: judged.passed, ...tallyOf(judged), baseline: tallyOf(before) };
    setDay(judged); setOld({ day: before, hidden: [...oldMap.values()].filter(({ state: cell }) => cell === "hidden").length });
    setPlay(playOrders(rules, council(), councilSpacing));
  }

  const wrong = play?.beats.filter(({ correct }) => !correct) ?? [];
  const cells = playback.cells;
  const count = (wanted: CellState) => [...cells.values()].filter(({ state: cell }) => cell === wanted).length;
  return <div className={styles.body} data-crashing={playback.crashing || undefined}>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!play} onStart={start} onClose={briefing.hide} />}
    <div className={styles.board}>
      {play
        ? <><div className={styles.boardHead}>
            <span className={styles.clock}>Hour {Math.min(72, Math.floor(playback.hour))} of 72</span>
            <span className={styles.tally}><i data-state="verified" /> {count("verified") + count("none")} searched · <i data-state="gap" /> {count("gap")} gaps · <i data-state="hidden" /> {count("hidden")} hidden</span>
            {!playback.finished && <span className={styles.speedGroup}>
              <button type="button" className={styles.speed} aria-pressed={playback.speed === 3} onClick={() => playback.setSpeed(playback.speed === 3 ? 1 : 3)}><FastForward size={14} aria-hidden="true" /> {playback.speed === 3 ? "Normal speed" : "Faster"}</button>
              <button type="button" className={styles.speed} onClick={playback.skip}>Skip to the deadline</button>
            </span>}
          </div>
          <WardMap layouts={play.maps} cells={cells} workers={playback.workers} flashes={playback.flashes} crash={playback.down} />
          {playback.crashing && <div className={styles.crashBanner} role="alert"><strong>Hour {crashHour} · The map server is down</strong> Map searches still out will time out. What the coordinator does with them is in your orders.</div>}</>
        : <div className={styles.emptyMap}><MapPin size={28} aria-hidden="true" /><p>The council's map: six wards, both collections, two halves of 1904–1912. Twenty-four cells to account for.</p></div>}
    </div>
    <div className={styles.side}>
      <StageGuideCard guide={anyPack.guide?.bigDay} onBriefing={briefing.show} expanded={!held} />
      {!play && <>
        <Speaker who="mina" text={pack.day.brief} />
        {held && <p className={styles.note}>Your orders held the council request on {new Date(`${held.date}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" })}. Run it again any time you change them.</p>}
        <p className={styles.kicker}>To hold the request</p>
        <ul className={styles.goals}>{goalLabels(pack as never).map((goal) => <li key={goal}>{goal}</li>)}</ul>
        <div className={styles.actions}>
          <button className="button button-primary" type="button" onClick={start}>Start the council request <ArrowRight size={16} aria-hidden="true" /></button>
          <button className="button button-text" type="button" onClick={onOrders}>Check the orders first</button>
        </div>
        {footer}
      </>}
      {play && !playback.finished && <p className={styles.muted} aria-live="polite">{playback.down ? "The map server is down. Your orders decide how the timeouts reach the editor." : "Workers are out across the wards. Watch the map fill in."}</p>}
      {play && playback.finished && day && <>
        <ul className={styles.goals} data-judged>{day.goals.map(({ label, passed }) => <li key={label} data-passed={passed}>{passed ? <Check size={15} aria-label="Met" /> : <X size={15} aria-label="Missed" />} {label}</li>)}</ul>
        <Speaker who="mina" text={day.passed ? pack.day.held : "We didn't make it. Open the slices below to see which order sent each one the wrong way."} />
        {old && <p className={styles.note}>The old coordinator on the same request: {old.hidden} wards stamped “no records” that nobody searched, {old.day.served - old.day.correct} slices handled the wrong way.</p>}
        {wrong.length > 0 && <ol className={styles.beats}>{wrong.slice(0, 6).map((beat) => <BeatLine key={beat.slice.id + beat.route} beat={beat} />)}</ol>}
        <div className={styles.actions}>
          {day.passed
            ? <button className="button button-text" type="button" onClick={() => setPlay(null)}><RotateCcw size={16} aria-hidden="true" /> Run the request again</button>
            : <><button className="button button-primary" type="button" onClick={onOrders}>Fix the orders</button>
              <button className="button button-text" type="button" onClick={() => setPlay(null)}><RotateCcw size={16} aria-hidden="true" /> Run the request again</button></>}
        </div>
        {footer}
      </>}
    </div>
  </div>;
}

// ---- Layout A: the three stages in the conversation box over the room ----------------------------------------------
// What this mission keeps of its own (research/mission-map.md, research/mission-briefs/archive-search.md): the ward map
// on the table is the report (a square written up "no records" unsearched is stamped in red beside an honest gap), the
// searchers walk to their own stacks (collection scope is a place), a timeout is retried at the stack by the searcher
// standing there, results come back as follow-ups, the crash at hour 46, and the old coordinator beside you at the end.

const settingsKey = "certcity.shift.v1.archive-search-settings";
const talkTabs: readonly (readonly [Stage, string, string])[] = [["today", "Today's requests", "Open"], ["orders", "Standing orders", "After your first day"], ["council", "The council request", "After you write the orders"]];
const mapReaction = (map: MapScene): RoomReaction => ({ waiting: 0, callbacks: 0, event: null, frame: true, map });

function readSettings(raw: string | null): ArchiveSettings | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return Object.fromEntries(settingPages.flatMap(({ id }) => typeof (value as Record<string, unknown>)[id] === "string" ? [[id, (value as Record<string, string>)[id]]] : [])) as ArchiveSettings;
  } catch {
    return null;
  }
}

function TalkMapDesk({ onClose, onScene, progress, onHeld, currentGuide }: MissionDeskProps) {
  const [orderFocus, setOrderFocus] = useState<string | null>(null);
  const { state, shifts, setShifts, setup, saveSetup } = useMissionData(anyPack, settingsKey);
  // Orders saved as raw choices; a save from before the orders existed (eight per-kind rules) reads back where it can.
  const saved = useMemo(() => readSettings(setup) ?? rulesToSettings(state?.rules as Record<string, string> | undefined), [setup, state]);
  const counted = shifts ? completedShifts(shifts).length : 0;
  const written = !!state && settingsComplete(saved) && rulesComplete(anyPack, state.rules);
  const held = heldDay(state);
  const [stage, setStage] = useStage<Stage>(!!state && !!shifts, counted, written, !!held, ["today", "orders", "council"]);
  // An older save whose eight rules read back as five whole orders: write the ten rules they amount to, once, so the
  // council stays open for someone who had already written their orders.
  useEffect(() => {
    if (!state || setup || !settingsComplete(saved) || rulesComplete(anyPack, state.rules)) return;
    saveSetup(JSON.stringify(saved), settingsToRules(saved) as Record<string, string>);
  }, [state, setup, saved, saveSetup]);
  useEffect(() => () => onScene(null), [onScene]);
  const save = useCallback((next: ArchiveSettings, run?: MissionRun) => saveSetup(JSON.stringify(next), settingsToRules(next) as Record<string, string>, run), [saveSetup]);
  if (!stage || !state || !shifts) return null;
  const open: Record<Stage, boolean> = { today: true, orders: counted > 0 || written, council: written };
  const nav: StageNav = { items: talkTabs.map(([id, name, locked]) => ({ id, name, locked: open[id] ? undefined : locked })), current: stage, onStage: (id) => setStage(id as Stage) };
  return <GlossaryScope track={pack.track}><section className={styles.desk} aria-labelledby="map-title" data-shift-panel={pack.id} data-dock="talk">
    <MissionHeader styles={styles} place={`${pack.building} · ${pack.room}`} title={talkTabs.find(([id]) => id === stage)![1]} titleId="map-title"
      tabs={talkTabs} stage={stage} open={open} onStage={setStage} onClose={onClose} closeLabel="Close the map table" label="Coordination stages" />
    {stage === "today" && <TalkHand<Slice> pack={anyPack} story={mapStory} shifts={shifts} onRecorded={setShifts} onScene={onScene} progress={progress}
      first={!counted && !written} stages={nav} onClose={onClose} onNext={() => setStage("orders")} currentGuide={currentGuide} />}
    {stage === "orders" && <TalkOrders initial={settingsComplete(saved) ? saved : { ...oldSettingsFor(saved) }} configured={written} save={save} onScene={onScene}
      onCouncil={() => setStage("council")} footer={progress?.(null)} stages={nav} shifts={shifts} focus={orderFocus} onClose={onClose} currentGuide={!!currentGuide} />}
    {stage === "council" && written && <TalkCouncil settings={saved} heldOnDate={held?.date ?? null} save={(run) => save(saved, run)} onScene={onScene}
      onOrders={(page) => { setOrderFocus(page ?? null); setStage("orders"); }} footer={progress?.(null)} onHeld={onHeld} stages={nav} shifts={shifts} onClose={onClose} currentGuide={!!currentGuide} />}
  </section></GlossaryScope>;
}
/** A first visit opens on the old coordinator's orders (what Claude ran on before), keeping any page already chosen. */
const oldSettingsFor = (saved: ArchiveSettings): ArchiveSettings => ({ ...Object.fromEntries(settingPages.map(({ id, old }) => [id, old])), ...saved });

// ---- Stage 1 ------------------------------------------------------------------------------------------------------------

const things = (s: Slice) => s.collection === "maps" ? "maps" : "register entries";
const numberWord = ["no", "one", "two", "three", "four", "five", "six"];
const firstWard = (s: Slice) => s.gap[0] ?? asked(s)[0] ?? "North";
const reese = pack.people.brief;
const mina = pack.people.bigDay;

/** Someone at the place says what is about to happen: who is acting, on what. The thing itself is in the box. */
function sayOf(s: Slice, named = false): string {
  const searcher = searcherName(s.worker);
  switch (groupOf(s)) {
    case "report": return `Claude is about to write ${named ? "its" : `the ${s.request}`} report on the ${things(s)}. Here's what it has.`;
    case "stack": return s.kind === "exhausted" && s.attempts > 1
      ? `The map searcher just tried ${list(asked(s))} a second time here at the map stacks. It's about to send Claude its report.`
      : `The map searcher just tried ${list(asked(s))} here at the map stacks. It's about to send Claude its report.`;
    case "note": return `Claude is about to send the ${searcher} this note to start its search.`;
    case "tool": return `The ${searcher} wants another tool on its list, and Claude is about to add it.`;
  }
}

/** The one thing to read, large, with at most two facts under it, named in plain words. Everything else is under More details.
 *  The facts say what is there, never what it means: "Came back" names whose final message it is and from which
 *  collection, so spotting a reply from the searcher that can't open the collection is the learner's job. */
function evidenceOf(s: Slice): { kind: string; headline: string; facts: readonly (readonly [string, string])[] } {
  const quote = `“${s.text}”`;
  switch (groupOf(s)) {
    case "report": {
      const needed: readonly [string, string] = ["Needed", `${list(asked(s))} · ${collectionName(s.collection)}`];
      const came = s.kind === "unassigned" ? "no result" : `the ${searcherName(s.worker)}'s final message · ${collectionName(collectionOf(s.worker))}`;
      return { kind: "What came back", headline: s.kind === "unassigned" ? s.text : quote, facts: [needed, ["Came back", came]] };
    }
    case "stack": return { kind: "What the map stacks gave back", headline: quote, facts: [
      ["Searched", s.kind === "empty" ? "the whole period, to the end" : "no answer came back"],
      s.kind === "empty" ? ["Found", `0 ${s.collection === "maps" ? "sheets" : "entries"}`]
        : ["Map server", s.down ? "down since 9:10 this morning (Mina's notice)" : "answering other wards this hour"]] };
    case "note": return { kind: `Claude's note to the ${searcherName(s.worker)}`, headline: quote, facts: [
      ["The editor needs", s.collection === "maps" ? "catalogue number, sheet number and year" : "catalogue number, entry number and year"], ["Period", s.period]] };
    case "tool": {
      const wanted = s.kind === "cross" ? other(s.collection) : s.collection;
      return { kind: `A request from the ${searcherName(s.worker)}`, headline: quote, facts: [
        ["Its tools now", `${collectionName(s.collection)} search`],
        ["The tool it wants", (s.tool ?? "A tool").startsWith(collectionName(wanted)) ? s.tool! : `${s.tool ?? "A tool"} · ${collectionName(wanted)}`]] };
    }
  }
}

/** The box: the one thing large, its two facts, and the rest under More details (the kit keys the fold by item). */
function Coverage({ slice }: { slice: Slice }) {
  const [ward, inspect] = useState(asked(slice)[0]);
  const assigned = asked(slice);
  const noReply = slice.kind === "unassigned" || slice.kind === "transient" || slice.gap.includes(ward);
  return <details className="work-aid">
    <summary>Ward coverage · {slice.accession}</summary>
    <div className="field-options" aria-label="Wards in this search" role="group">
      {wards.filter(w => assigned.includes(w)).map(w => <button key={w} type="button" aria-pressed={ward === w}
        onClick={() => inspect(w)}>{w}</button>)}
    </div>
    <p aria-live="polite">{ward} · {noReply ? "No result on file" : slice.kind === "empty" ? "Search finished · no matches" : slice.text}</p>
    <dl>{detailsOf(slice).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </details>;
}

function boxOf(s: Slice, papers: readonly { title: string; text: string }[]): WorkModel["item"] {
  const { kind, headline, facts } = evidenceOf(s);
  const showLog = (groupOf(s) === "report" || groupOf(s) === "stack") && asked(s).length > 0;
  return { kind, headline, lines: facts, papersLabel: "More details",
    body: showLog ? <Coverage key={s.id} slice={s} /> : undefined,
    papers: [{ title: "This search", text: detailsOf(s).map(([field, value]) => `${field}: ${value}.`).join(" ") }, ...papers] };
}

/** One question per look-alike group, about this item; it never names the kind. */
function questionOf(s: Slice): string {
  switch (groupOf(s)) {
    case "report": return `What goes into the report for ${list(asked(s))}?`;
    case "stack": return `What does the map searcher do about ${list(asked(s))}?`;
    case "note": return `Can this note go to the ${searcherName(s.worker)} as it is?`;
    case "tool": return `Should the ${searcherName(s.worker)} get that tool?`;
  }
}

/** The group's three answers, in an order that varies from item to item so the right one isn't always in one place. */
function answersOf(s: Slice): readonly (RoomChoice & { route: Route })[] {
  const ward = list(asked(s));
  const set = groupAnswers[groupOf(s)].map(({ route, label, detail }) => ({ key: route, route, label: label.replace("{ward}", ward), detail: detail.replace("{ward}", ward) }));
  const turn = Array.from(s.id + s.request).reduce((total, letter) => total + letter.charCodeAt(0), 0) % set.length;
  return [...set.slice(turn), ...set.slice(0, turn)];
}

/** Where to look, then the rule. Per group, so a hint never tells the kinds in it apart. */
const hintsOf: Record<Group, readonly string[]> = {
  report: ["Compare “Needed” with “Came back”. Is every ward accounted for, and by the searcher that can open it?",
    "A ward counts as answered only when the searcher that holds it reached it: the register can't stand in for the maps, whatever the street names say. Searchers retry on their own, so a ward they were sent that didn't come back has had its tries."],
  stack: ["Did the search run to the end? If it didn't, is the server answering other wards, and is a try left (More details)?",
    "A finished search that found nothing is an answer; one that never answered is not. A searcher tries a timed-out ward once more itself, unless the server is down; after that it reports the ward as not searched."],
  note: ["Read the note as the searcher will. It wasn't in Claude's conversation. Does the note alone say which wards, which years and what to cite?",
    "A searcher starts with its own instructions and this note. Anything it needs has to be in the note."],
  tool: ["Whose collection is the tool it wants in, and how much is it asking for? Compare it with the tools it already has.",
    "Each searcher gets every tool its job needs in its own collection, and no broad access to the other's. An instruction only asks; the tools line decides."],
};
/** The rule behind a right move, said after it. */
const rightRules: Record<Concept, string> = {
  complete: "Every ward needed was searched and cited by its own searcher, so it goes in as the answer. Finished work isn't searched again.",
  exhausted: "The cited rows go in, and every ward not searched is named with why and how many tries: partial results plus the gaps. The fix in the system: the searcher's return format names each unsearched ward.",
  unassigned: "Before the report goes out, every ward needs the searcher that holds it. The fix in the system: Claude checks coverage against the request before writing.",
  misrouted: "Only the searcher that can open a collection can say what it holds. A guess from the other collection isn't a search.",
  empty: "It finished and found nothing, so that's the answer: searched, none found.",
  transient: "A timeout with a try left is retried where it happened: the searcher tries that ward once more itself, and the finished wards stay as they are.",
  "sound-note": "The note carries the wards, the dates and what to cite, so the searcher can start: it never sees Claude's conversation.",
  "thin-brief": "A searcher starts fresh, without Claude's conversation, so the note has to carry the wards, dates and what to cite.",
  "own-tool": "The tool is in its own collection, so it goes on its list: a searcher gets the tools its job needs.",
  cross: "No broad access to the other collection's tools: the `tools` line in its subagent definition holds that, and the other collection stays with its own searcher.",
};
const rightRule = (s: Slice) => s.kind === "exhausted" && s.down
  ? "The server is down, not flaky: another try would fail the same way. So the searcher reports it as not searched, with the cause, and Claude tries again once the server is back."
  : s.kind === "exhausted" && !s.rows ? "Out of tries, so the searcher reports it as not searched, with the cause and the tries. Never as none found."
  : s.kind === "complete" ? `Every ward needed (${list(s.wards)}) came back from the ${searcherName(owner(s.collection))}, cited, so it goes in as the answer. Finished work isn't searched again.`
  : rightRules[s.kind];
const practise: Record<Concept, string> = {
  complete: "a finished, cited result", empty: "a search that found nothing", unassigned: "a ward nobody was sent", misrouted: "a guess from the other collection",
  "thin-brief": "a note that leans on Claude's conversation", "sound-note": "a note that says it all", cross: "a request for the other collection's tools",
  "own-tool": "a request for a tool in its own collection", transient: "a timeout with a try left", exhausted: "a ward whose tries are spent",
};
/** The day's recap after the exam questions: one rule per kind played (the kit lists only the kinds played). */
const recapRule: Record<Concept, string> = {
  complete: "A ward is answered when the searcher that holds it searched it and cited the rows. Finished work isn't searched again.",
  unassigned: "Before the report, every ward needs the searcher that holds it: Claude sends an uncovered ward to that searcher.",
  misrouted: "Only the searcher that can open a collection can answer for it. A guess from the other collection isn't a search.",
  exhausted: "Tries spent or server down: the ward goes up as not searched, with its cause, beside the cited rows. Never as none found.",
  empty: "A search that ran to the end and found nothing is an answer: searched, none found.",
  transient: "A timeout with a try left is retried by the searcher itself; the finished wards stay as they are.",
  "sound-note": "A note that carries the wards, the dates and what to cite can go out as it is.",
  "thin-brief": "A searcher never sees Claude's conversation, so the note must carry the wards, the dates and what to cite.",
  "own-tool": "A searcher gets every tool its job needs in its own collection.",
  cross: "No broad access to the other collection's tools: its tools line decides, not an instruction.",
};
/** The recap beside open exam questions: what to look at on each kind played, never the rule. */
const clueOf: Record<Concept, string> = {
  complete: "Each ward needed, against what came back and which searcher sent it.",
  unassigned: "A ward in the request that no searcher was sent to.",
  misrouted: "Which collection a reply came from, and whether its searcher can open the one needed.",
  exhausted: "How many tries a timed-out ward has had, and whether the server is up.",
  empty: "Whether the search ran to the end, or never answered.",
  transient: "Whether a try is left, and whether the server is answering other wards.",
  "sound-note": "Whether the note alone names the wards, the years and what to cite.",
  "thin-brief": "What the searcher would be missing if the note were all it had.",
  "own-tool": "The tools a searcher has, against the one it asks for.",
  cross: "Which collection a requested tool opens, and how much of it.",
};
const skillCopy: SkillCopy = { practise, rule: (concept) => recapRule[concept as Concept] };

/** The squares a move leaves where, played in order, plus the searchers and residents for the screen in front of you. */
function foldScene(done: readonly { item: Slice; route: string; correct: boolean }[], current: Slice | null, reviewing: boolean): MapScene {
  const cells = new Map<string, CellUpdate>();
  done.forEach(({ item, route, correct }, index) => {
    for (const cell of cellsAfter(item, route as Route)) setCell(cells, cell);
    // Sent out with no decision left behind it (a finished result, a rewritten note, a tool request kept to its
    // collection): once you've moved past it, its squares come back searched, with the rows it brought.
    const movedOn = index < done.length - 1 || !reviewing;
    if (correct && movedOn && !pack.consequence(item, route as Route).follow) {
      const result = item.next?.kind === "complete" ? item.next : undefined;
      const rows = result ? Math.max(1, Math.round(result.rows / Math.max(1, result.wards.length))) : undefined;
      for (const key of cellsOf(item)) if (cells.get(key)?.state === "out") cells.set(key, { key, state: "verified", ...(rows && { rows }) });
    }
  });
  const seen = [...done.map(({ item }) => item), ...(current ? [current] : [])];
  const layout = [...new Set(seen.map(({ request }) => request))].map((request) => ({ request, periods: [...new Set(seen.filter((slice) => slice.request === request).map(({ period }) => period))].sort() }));
  const workers: { id: Slice["worker"]; ward: string | null; stack?: "maps" | "register" }[] = [{ id: "map-search", ward: null }, { id: "register-search", ward: null }];
  const put = (id: Slice["worker"], ward: string, stack?: "maps" | "register") => { const at = workers.find((worker) => worker.id === id)!; at.ward = ward; at.stack = stack; };
  let people: [MapSpot, MapSpot] = ["table", "table"];
  let focus: MapSpot = "table";
  let speaking: number | null = null;
  let flicker = false;
  if (current) {
    const group = groupOf(current);
    const ward = firstWard(current);
    speaking = group === "report" ? 0 : 1;
    if (group === "stack") { put("map-search", ward); people = ["table", "maps"]; focus = "maps"; flicker = !reviewing && current.kind === "exhausted"; }
    // Once the map searcher has decided, it either stays to try once more (and the camera stays with it) or carries its
    // report back to the table, Mina with it, where the square changes.
    const decided = reviewing ? done.at(-1) ?? null : null;
    if (group === "stack" && decided && decided.route !== "retry") {
      const at = workers.find(({ id }) => id === "map-search")!; at.ward = null;
      people = ["table", "table"]; focus = "table";
    }
    if (current.kind === "misrouted") put("register-search", ward);
    if (group === "tool") { put(current.worker, ward); people = ["table", collectionOf(current.worker)]; focus = collectionOf(current.worker); }
    const last = done.at(-1);
    if (reviewing && last) {
      const { item, route, correct } = last;
      const outcome = pack.consequence(item, route as Route);
      if (correct) {
        if (route === "assign") put(item.kind === "own-tool" || item.kind === "sound-note" ? item.worker : owner(item.collection), ward);
        else if (route === "rewrite") put(item.worker, ward);
        else if (route === "retry") put("map-search", ward);
        else if (route === "refuse") { put(owner(other(item.collection)), ward); focus = other(item.collection); people = ["table", other(item.collection)]; }
        else if (item.kind === "empty" || (item.kind === "exhausted" && !item.rows)) { const at = workers.find(({ id }) => id === "map-search")!; at.ward = null; }
      } else if (outcome.exposed) {
        put(item.worker, ward, other(item.collection));
        focus = other(item.collection);
        // Mina goes with the camera, so the one talking about it is standing where it happened.
        people = ["table", other(item.collection)];
      }
    }
  }
  const request = current?.request ?? done.at(-1)?.item.request;
  return { layout, cells: [...cells.values()].map(({ key, state }) => ({ key, state })), workers, crash: false, hour: 0, request, flicker, people, speaking, focus };
}
/** Where the thing in front of you is: the ward on the table, or the stack where a searcher is at work. */
function flagOf(s: Slice): { label: string; at: [number, number, number] } {
  const group = groupOf(s);
  // On the searcher at its stack, naming the place (the stack's sign is above the frame there).
  if (group === "stack") return { label: `Map searcher · ${firstWard(s)}`, at: searcherPoint("maps", "map-search") };
  if (group === "tool") return { label: `${s.worker === "map-search" ? "Map" : "Register"} searcher, asking`, at: searcherPoint(collectionOf(s.worker), s.worker) };
  return { label: asked(s).length > 1 ? "This search" : "This ward", at: mapPoint(s.request, firstWard(s)) };
}
const hiddenSquares = (map: MapScene) => map.cells.filter(({ state }) => state === "hidden").length;

const mapStory: HandStory<Slice> = {
  title: "Today's requests",
  open: "Open today's request",
  intro: "You're checking Claude's work: what goes into the editor's report, what goes out to a searcher, and what a searcher does.",
  returning: "New requests are on the table. Each thing that lands gets one decision from you.",
  conceptOf: (s) => s.kind,
  speaker: (s, ticket) => {
    const who = groupOf(s) === "report" ? reese : mina;
    // The first thing of the day's second request says so: the map on the table changes here.
    const turn = ticket.items[0] === s && ticket.line.startsWith("Next request:") ? `${ticket.line} ` : "";
    return { name: who.name, role: who.role, portrait: who.portrait, line: turn + sayOf(s, !!turn) };
  },
  box: (s, ticket) => boxOf(s, pack.context?.({ ...ticket, items: [s] } as never) ?? []),
  question: questionOf,
  custom: ({ item, pick }) => { const choices = answersOf(item); return <RoomChoices key={item.id} name={questionOf(item)} choices={choices}
    flag={flagOf(item)}
    onPick={(key) => pick(key, choices.find((choice) => choice.key === key)!.label)} />; },
  inRoom: false,
  hints: (s) => hintsOf[groupOf(s)],
  rightRule: (_concept, s) => s ? rightRule(s) : undefined,
  missNote: (s) => missNoteOf(s),
  clue: (concept) => clueOf[concept as Concept],
  watch: (s, route) => groupOf(s) === "stack" && route === "retry" ? "Watch the map searcher at the stacks."
    : groupOf(s) === "tool" ? "Watch the searchers at the stacks." : "Watch the ward map on the table.",
  nextLabel: "Next on the table",
  readings: (done) => {
    const hidden = hiddenSquares(foldScene(done, null, false));
    return hidden ? [{ label: "", value: `${hidden} ${hidden === 1 ? "square" : "squares"} on the map written up “no records” unsearched`, bad: true }] : [];
  },
  scene: ({ done, current, reviewing }) => mapReaction(foldScene(done, current?.item ?? null, reviewing)),
  next: "Write the standing orders",
  skills: skillCopy,
};

// ---- Stage 2: five standing orders, one page each -------------------------------------------------------------------

const viewOf: Record<SettingId, MapSpot> = { note: "table", tools: "register", timeout: "maps", finished: "table", gaps: "table" };

/** The map a played day leaves at a point in it, with the searchers out where a beat sent them. */
function playedScene(play: MapPlay, hour: number, crash: boolean, view: MapSpot = "table"): MapScene {
  const cells = mapAt(play, hour);
  const workers: MapScene["workers"][number][] = [{ id: "map-search", ward: null }, { id: "register-search", ward: null }];
  let request: string | undefined;
  for (const beat of play.beats) {
    if (beat.at > hour) break;
    request = beat.slice.request;
    if (hour < beat.at + returnHours && beat.cells.some(({ state }) => state === "out")) workers.find(({ id }) => id === beat.worker)!.ward = beat.ward;
    if (hour < beat.at + returnHours && beat.cells.some(({ state }) => state === "exposed")) Object.assign(workers.find(({ id }) => id === beat.worker)!, { ward: beat.ward, stack: other(beat.slice.collection) });
  }
  return { layout: play.maps, cells: [...cells.values()].map(({ key, state }) => ({ key, state })), workers, crash, hour, request: request ?? play.maps[0]?.request,
    people: ["table", crash ? "maps" : "table"], focus: view, speaking: null };
}

/** Before the run, the open order's place: at a stack, its searcher works the shelf and Mina stands by; else the table. */
function orderScene(view: MapSpot): MapScene {
  const scene = playedScene({ beats: [], maps: [{ request: "Harbor streets exhibit", periods: ["1904–1912"] }] }, 0, false, view);
  if (view === "table") return scene;
  return { ...scene, workers: scene.workers.map((worker) => collectionOf(worker.id) === view ? { ...worker, ward: "North" } : worker), people: ["table", view] };
}

function TalkOrders({ initial, configured, save, onScene, onCouncil, footer, stages, shifts, focus, onClose, currentGuide }: {
  initial: ArchiveSettings; configured: boolean; save: (next: ArchiveSettings, run?: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onCouncil: () => void;
  footer?: ReactNode; stages: StageNav; shifts: ShiftState<string>; focus: string | null; onClose: () => void; currentGuide: boolean;
}) {
  const [draft, setDraft] = useSetupDraft<ArchiveSettings>(pack.id, initial);
  const [viewing, setViewing] = useState<SettingId>(settingPages[0].id);
  const [ran, setRan] = useState<{ result: DayResult<Slice>; play: MapPlay } | null>(null);
  const playback = useStepPlayback(ran?.result.steps ?? null, 700);
  const hour = ran ? (playback.finished ? 999 : playback.shown * normalSpacing) : 0;
  const scene = useMemo(() => ran ? playedScene(ran.play, hour, false) : orderScene(viewOf[viewing]),
    [ran, hour, viewing]);
  useEffect(() => { onScene(mapReaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("setup", !configured);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const view = useCallback((id: string) => setViewing(id as SettingId), []);
  function run() {
    if (!settingsComplete(draft)) return;
    const rules = settingsToRules(draft) as Record<string, string>;
    const { result, run: saved } = workDay<Slice>(anyPack, "normal", normalDay(), byRules<Slice>(anyPack, rules));
    save(draft, saved);
    setRan({ result, play: playOrders(rules, normalDay(), normalSpacing) });
  }
  const wrong = ran?.result.steps.filter(({ correct }) => !correct) ?? [];
  // Kinds met on any day (practice days record theirs); written orders mean every page has been worked already.
  const met = useMemo(() => metKinds(shifts, configured ? settingPages.flatMap(({ kinds }) => kinds) : []), [shifts, configured]);
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="setup" started={false} onStart={() => undefined} onClose={briefing.hide} />}
    <TalkPlan title="Standing orders" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} focus={focus} onView={view} met={met}
      job={anyPack.guide?.setup ? { goal: anyPack.guide.setup.goal, steps: anyPack.guide.setup.steps, onBriefing: briefing.show } : undefined}
      person={{ name: pack.people.setup.name, role: pack.people.setup.role, portrait: pack.people.setup.portrait }}
      words={{ run: "Sign the orders and run a normal day", rerun: "Run the day again", next: "Go to the council request", skip: "Show the whole day", today: "Claude's old order", room: "In the room", change: "Change the orders" }}
      settings={settingPages.map((page) => ({
        id: page.id, name: page.name, room: page.room, line: page.line, question: page.question,
        skill: { code: kit.objectiveOf(page.kinds[0]), name: kit.tag(page.kinds[0]).name }, hints: [page.hint],
        options: page.options.map(({ id, label, detail }) => ({ id, label, detail })),
        picked: draft[page.id] ?? "", today: page.old,
        kinds: page.kinds, sample: sampleOf(pack.rules.kinds.find(({ id }) => id === page.sample)!.sample),
      }))}
      onPick={(page, option) => setDraft({ ...draft, [page]: option })}
      run={ran ? { finished: playback.finished, shown: playback.shown, total: ran.result.served, right: ran.result.correct,
        lines: (() => { const hidden = playback.done.reduce((sum, step) => sum + step.stake, 0); return hidden ? [{ label: "", value: `${hidden} ${hidden === 1 ? "square" : "squares"} written up unsearched`, bad: true }] : []; })(),
        say: !playback.finished ? "Claude is working on your orders. Watch the searchers and the map."
          : wrong.length ? `A normal day: ${ran.result.correct} of ${ran.result.served} handled right. Each miss names the order to change.`
          : "Every ward came out searched, empty or plainly marked. The council request is when it counts: three days, and the map server won't last." } : null}
      issues={ran && playback.finished ? groupIssues(ran.result.steps, settingPages.map(({ id }) => id), blame(draft)) : []}
      onRun={run} onSkip={playback.skip} onEdit={() => setRan(null)} onNext={onCouncil} progress={footer} />
  </>;
}

/** An example for an order whose kinds the day by hand hasn't brought yet: what landed and the one fact it turns on
 *  (the full evidence card made the page scroll). */
function sampleOf(s: Slice): WorkModel["item"] {
  const { kind, headline, facts } = evidenceOf(s);
  return { kind, headline, lines: facts.slice(-1), papers: [] };
}

/** The order behind a search that went wrong, and why, in the learner's words. */
const blame = (settings: ArchiveSettings) => (step: DayStep<Slice>) => {
  const kind = (step.actions.at(-1)!.item as Slice).kind;
  const page = pageOfKind(kind);
  return { setting: page.id, because: optionOf(page, settings[page.id])?.because ?? "" };
};

// ---- Stage 3: the council request -----------------------------------------------------------------------------------

/** The orders' names in the list before the run, short enough for one line each (the full names wrapped to three and
 *  pushed the guess below the fold). */
const shortName: Record<SettingId, string> = { note: "Notes", tools: "Tools", timeout: "Timeouts", finished: "Finished searches", gaps: "Gaps" };

function TalkCouncil({ settings, heldOnDate, save, onScene, onOrders, footer, onHeld, stages, shifts, onClose, currentGuide }: {
  settings: ArchiveSettings; heldOnDate: string | null; save: (run: MissionRun) => void; onScene: (scene: RoomReaction | null) => void; onOrders: (page?: string) => void;
  footer?: ReactNode; onHeld?: () => void; stages: StageNav; shifts: ShiftState<string>; onClose: () => void; currentGuide: boolean;
}) {
  const [guess, setGuess] = useState<string | null>(null);
  const [day, setDay] = useState<{ result: DayResult<Slice>; old: DayResult<Slice>; play: MapPlay } | null>(null);
  const playback = useStepPlayback(day?.result.steps ?? null, 520);
  const pending = useBigDayRecord(playback.finished, save, onHeld);
  const hour = day ? (playback.finished ? 999 : playback.shown * councilSpacing) : 0;
  const scene = useMemo(() => day ? playedScene(day.play, hour, hour >= crashHour) : playedScene({ beats: [], maps: [{ request: "Council records request", periods: ["1904–1908", "1909–1912"] }] }, 0, false),
    [day, hour]);
  useEffect(() => { onScene(mapReaction(scene)); }, [scene, onScene]);
  const briefing = useBriefing("bigDay", !heldOnDate);
  const kit = useMemo(() => skillKit(anyPack, skillCopy, currentGuide), [currentGuide]);
  const limits = pack.day.limits;
  const staff = "Reese's gap notes";
  const rules = settingsToRules(settings) as Record<string, string>;
  function start() {
    const { result, old, run } = workDay<Slice>(anyPack, "big", council(), byRules<Slice>(anyPack, rules));
    pending.current = run;
    setDay({ result, old, play: playOrders(rules, council(), councilSpacing) });
  }
  const latest = playback.done.at(-1);
  const latestLine = (() => {
    if (!latest) return undefined;
    const at = (playback.shown - 1) * councilSpacing;
    if (at >= crashHour && at < crashHour + councilSpacing) return `Hour ${crashHour} · The map server is down. Map searches still out will time out; your timeout order decides what the editor sees.`;
    const action = latest.actions.at(-1)!;
    const slice = action.item as Slice;
    return `Hour ${at} · ${searcherName(slice.worker).replace(/^./, (letter) => letter.toUpperCase())} · ${list(asked(slice))}: ${action.text}`;
  })();
  const finished = day && playback.finished ? (() => {
    const { result, old } = day;
    const closest = closestLimit(result, limits, staff);
    return {
      passed: result.passed,
      headline: old.stake > result.stake && result.stake === 0
        ? <>The old coordinator wrote {old.stake} squares on the map up as “no records” without a search. Yours wrote none.</>
        : <>Your orders held the council request.</>,
      lines: [{ label: "", value: `${result.correct} of ${result.served} handled right` }, ...dayLines(result.steps, limits, staff, "squares written up unsearched")],
      old: `The old coordinator on the same request: ${old.served - old.correct} searches handled wrong, ${old.exposed} ${old.exposed === 1 ? "time" : "times"} a searcher read the other collection, and ${old.staffMinutes} minutes of Reese's gap notes.`,
      guess: guess ? { right: guess === closest.id, text: closest.text } : undefined,
      goals: result.goals,
      issues: groupIssues(result.steps, settingPages.map(({ id }) => id), blame(settings)),
    };
  })() : null;
  return <>
    {briefing.open && <MissionBriefing pack={anyPack} stage="bigDay" started={!!day} onStart={briefing.hide} onClose={briefing.hide} />}
    <TalkDay title="The council request" stages={stages} skills={kit.skills(shifts, [])} onClose={onClose} day={{ who: "Reese" }}
      job={anyPack.guide?.bigDay ? { goal: anyPack.guide.bigDay.goal, steps: anyPack.guide.bigDay.steps, onBriefing: briefing.show } : undefined}
      names={Object.fromEntries(settingPages.map(({ id, name }) => [id, name]))}
      words={{ running: "Claude is coordinating the council request on your orders. Watch the map and the searchers.", skip: "Skip to the deadline", again: "Run the request again",
        guess: "Before the request runs: which limit will your orders come closest to?", guessNote: "A guess, not a score. Picking one starts the request.",
        goals: "To hold the request", plan: "Your orders", change: "Change the orders" }}
      person={finished ? { name: mina.name, role: mina.role, portrait: mina.portrait, line: finished.passed ? pack.day.held : pack.day.missed }
        : { name: mina.name, role: mina.role, portrait: mina.portrait, line: pack.day.brief }}
      before={day ? null : { goals: goalLabels(anyPack),
        plan: settingPages.map((page) => ({ name: shortName[page.id], value: optionOf(page, settings[page.id])?.label ?? "not chosen" })),
        note: heldOnDate ? `Your orders held the council request on ${heldOn(heldOnDate)}. Run it again any time you change them.` : undefined,
        guesses: limitGuesses(limits, staff), onGuess: (id) => { setGuess(id); start(); } }}
      running={day && !playback.finished ? { lines: dayLines(playback.done, limits, staff, "squares written up unsearched"), shown: playback.shown, total: day.result.served, latest: latestLine } : null}
      done={finished} onSkip={playback.skip} onAgain={() => { setDay(null); setGuess(null); }} onPlan={onOrders} progress={footer} />
  </>;
}
