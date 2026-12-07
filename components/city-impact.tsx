import { ChevronRight, Clock3, Coins, MapPin, MessageSquareCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { RefObject } from "react";
import type { ShiftResult } from "../lib/shift";
import { cityImpact, formatCents, formatMinutes } from "../lib/city-impact";
import type { CityImpactInput } from "../lib/city-impact";
import { shiftInfo } from "../lib/shifts";
import type { ShiftId } from "../lib/shifts";
import { readShiftState, shiftStorageKey } from "../lib/shifts/storage";
import { subscribeToProgress } from "../lib/progress-storage";
import { dispatchRulesKey, passedPeak, readRulesState } from "../lib/shifts/dispatch-rules-storage";
import type { DayRun } from "../lib/shifts/dispatch-rules-storage";
import { missionPacks } from "../lib/missions/packs";
import { heldDay, missionRulesKey, readMissionState } from "../lib/missions/storage";
import type { ShiftState } from "../lib/shifts/engine";

function readShifts(): CityImpactInput["shifts"] {
  return (Object.keys(shiftInfo) as ShiftId[]).map((id) => ({ id, building: shiftInfo[id].building, state: readShiftState(id) as ShiftState }));
}

/**
 * What the learner's work changed for the city: staff time, wrong or missing answers and spend, added up across every
 * building that measures them (see lib/city-impact.ts). One sentence stays on screen; the dialog shows each source.
 */
export function CityImpact({ savedShift, savedAssignments, missions, inRoom = false, dialog }: {
  savedShift: ShiftResult | null;
  savedAssignments: readonly { place: string; outcome: string; title?: string }[];
  missions: CityImpactInput["missions"];
  dialog: RefObject<HTMLDialogElement | null>;
  inRoom?: boolean;
}) {
  const [shifts, setShifts] = useState<CityImpactInput["shifts"]>([]);
  const [peak, setPeak] = useState<DayRun | null>(null);
  const [buildings, setBuildings] = useState<NonNullable<CityImpactInput["buildings"]>>([]);
  useEffect(() => {
    const read = () => {
      setShifts(readShifts());
      setPeak(passedPeak(readRulesState()));
      setBuildings(missionPacks.flatMap((pack) => {
        const run = heldDay(readMissionState(pack));
        return run ? [{ id: pack.id, place: pack.building, title: pack.title, dayName: pack.day.name, stakeLabel: pack.copy.stakeLabel, replacedName: pack.day.replacedName, run }] : [];
      }));
    };
    read();
    const keys = new Set([...(Object.keys(shiftInfo) as ShiftId[]).map(shiftStorageKey), dispatchRulesKey, ...missionPacks.map(missionRulesKey)]);
    return subscribeToProgress((key) => { if (key === null || keys.has(key)) read(); });
  }, []);
  const { sources, totals } = cityImpact({ policy: savedShift, shifts, missions, peak, buildings });
  const measured = sources.length > 0;
  const counters = [
    { label: totals.staffMinutes < 0 ? "Staff time added" : "Staff time saved", value: formatMinutes(Math.abs(totals.staffMinutes)), icon: Clock3, worse: totals.staffMinutes < 0 },
    { label: totals.wrongAnswers < 0 ? "Wrong replies added" : "Wrong replies prevented", value: String(Math.abs(totals.wrongAnswers)), icon: MessageSquareCheck, worse: totals.wrongAnswers < 0 },
    // Spend shows only once something measured has a cost (the lookup policy, a mission's replayed workload).
    ...(sources.some(({ spendCents }) => spendCents !== 0)
      ? [{ label: totals.spendCents < 0 ? "Extra spend" : "Spend saved", value: formatCents(Math.abs(totals.spendCents)), icon: Coins, worse: totals.spendCents < 0 }] : []),
  ];
  return (
    <>
      {/* One sentence with the numbers that matter, not a row of stat tiles; the breakdown (and spend) is in the dialog. */}
      {/* Before anything is measured or saved, it stays off screen: a first visit gets one instruction, not two. */}
      {(measured || savedAssignments.length > 0) && <button type="button" className="city-impact" aria-haspopup="dialog" data-room={inRoom || undefined} onClick={() => dialog.current?.showModal()}>
        {inRoom || !measured
          ? <span className="impact-line">{inRoom ? "What your fixes changed"
            : `${savedAssignments.length} ${savedAssignments.length === 1 ? "outcome" : "outcomes"} saved. Fix something at City Dispatch to measure it.`}</span>
          : <span className="impact-line">Your fixes so far: <strong>{counters[0].value}</strong> {counters[0].worse ? "more staff time" : "of staff time saved"} and{" "}
            <strong>{counters[1].value}</strong> {counters[1].worse ? "more wrong replies" : "wrong replies prevented"}.</span>}
        <ChevronRight size={16} aria-hidden="true" />
      </button>}
      <dialog className="game-dialog" ref={dialog} aria-labelledby="city-impact-title">
        <header className="dialog-header">
          <Clock3 size={21} aria-hidden="true" /><h2 id="city-impact-title">City impact</h2>
          <button type="button" className="icon-button" aria-label="Close city impact" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
        </header>
        <div className="dialog-body city-impact-detail">
          {sources.length > 0 && <>
            <p>What your work changed, compared with what each place had before, on the same work.</p>
            <dl className="city-impact-totals">
              {counters.map(({ label, value, icon: Icon }) => <div key={label}><dt><Icon size={16} aria-hidden="true" /> {label}</dt><dd>{value}</dd></div>)}
            </dl>
            <ul className="city-impact-sources">
              {sources.map((source) => <li key={source.id}>
                <h3>{source.place} · {source.title} <small>{source.period}</small></h3>
                <p className="city-impact-figures">
                  <span>{formatMinutes(Math.abs(source.staffMinutes))} {source.staffMinutes < 0 ? "more staff time" : "staff time saved"}</span>
                  <span>{source.wrongAnswers < 0 ? `${-source.wrongAnswers} more` : `${source.wrongAnswers} fewer`} wrong replies</span>
                  {source.spendCents !== 0 && <span>{source.spendCents < 0 ? `${formatCents(-source.spendCents)} more` : `${formatCents(source.spendCents)} less`} spend</span>}
                </p>
                <p>{source.detail}</p>
              </li>)}
            </ul>
            <p className="city-impact-note">Staff time is capacity freed for other work; payroll stays fixed. Each source keeps its own period, so the totals add work you actually did and replayed.</p>
          </>}
          {!sources.length && <p>Nothing measured yet. Do a mission at City Dispatch, or finish one that replays its workload, and this shows the staff time, wrong replies and spend your work changed compared with what was there before.</p>}
          {!!savedAssignments.length && <>
            <h3>Saved outcomes</h3>
            <ul className="city-outcome-list">
              {savedAssignments.map(({ place, outcome, title }) => <li key={title ?? place}>
                <MapPin size={16} aria-hidden="true" /><span><strong>{place}{title && `: ${title}`}</strong><br />{outcome}</span>
              </li>)}
            </ul>
          </>}
        </div>
      </dialog>
    </>
  );
}
