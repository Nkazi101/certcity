"use client";

import {
  Search, Compass, ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, ChevronRight,
  CircleHelp, ClipboardList, GraduationCap, Map, MapPin, MessagesSquare, X, Wrench,
} from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { dispatchName, places, stations } from "../lib/world";
import { defaultDistrict, districts } from "../lib/scene/districts";
import type { DistrictId } from "../lib/scene/districts";
import type { CityCamera, MissionRoomReplay } from "../lib/scene/renderer";
import type { PlaceId, StationId } from "../lib/world";
import { baselineShift, dispatchProgressKey, meetsDispatchGoal, readDispatch, runShift } from "../lib/shift";
import type { DispatchPolicy } from "../lib/shift";
import { dispatchRulesKey, passedPeak, readRulesState } from "../lib/shifts/dispatch-rules-storage";
import { rulesComplete } from "../lib/shifts/dispatch-rules";
import type { DispatchRules } from "../lib/shifts/dispatch-rules";
import { savePeakRun } from "../lib/supabase/dispatch";
import { WorldScene } from "./world-scene";
import { useWorldProgress } from "./use-world-progress";
import { ExamLens } from "./dialogs";
import { ModuleProgressButton, ModuleProgressCard, useCertificationProgress } from "./certification-progress-hook";
import { dispatchPreparationSteps, followupAt } from "../lib/certification-progress";
import type { CertificationPage } from "./certification-dialog";
import { CityImpact } from "./city-impact";
import { tracks } from "../lib/claude/blueprints";
import type { Track } from "../lib/claude/blueprints";
import { assignments as cityCases, isCityAssignment } from "../lib/claude/assignments";
import type { CityAssignmentId } from "../lib/claude/assignments";
import { activeAssignmentKey, readActiveAssignment, readCityAssignment, saveActiveAssignment, saveCityAssignment } from "../lib/claude/city-progress";
import { subscribeToProgress } from "../lib/progress-storage";
import { recordPracticeMilestone } from "../lib/practice-measurement";
import { AccountButton, useAccount } from "./account";
import { CityCertificationDialog, MissionJournal } from "./academy/city-certifications";
import type { BuildingStation } from "./academy/building-assignment";
import { lensForMission } from "../lib/claude/assignment-lens";
import { assignmentOutcome, assignmentStations, hasAssignmentWork } from "../lib/claude/assignment-work";
import { missingExpertise, missionBriefed, missionCompleted, missionPreparationSteps, missionsFor, readPortfolio, recordMissionLens, unmetMissions } from "../lib/claude/pathway";
import type { PortfolioRecords } from "../lib/claude/pathway";
import { replayMission } from "../lib/claude/missions";
import type { Mission } from "../lib/claude/missions";
import { missionExperiences } from "../lib/claude/mission-experiences";
import { citySigns } from "../lib/city-signs";
import { caseworkFor } from "../lib/claude/cases";
import { workLayout } from "../lib/claude/cases/layouts";
import { roomCaseOutcome, roomFirstAction, stationName, stationPlace } from "../lib/claude/cases/presentation";
import { labFor } from "../lib/labs";
import { decemberBlueprint, decemberVersion } from "../lib/claude/december-blueprints";
import { guideObjectives } from "../lib/claude/curriculum/city-placements";
import { savedGuideVersion, readinessKey } from "../lib/claude/progress-keys";
import { firstRunDone, markFirstRunDone } from "../lib/first-run";
import { missionDesks } from "./missions/desks";
import { missionPacks, packForMission } from "../lib/missions/mission-index";
import { readHeldDay, missionRulesKey } from "../lib/missions/storage";
import { useRestoreGate } from "./restore-gate";
import { draftKey } from "../lib/activity-drafts";
import { lastMission, rememberMission } from "../lib/city-resume";
import { CityFeedback } from "./city-feedback";
import { CityWelcome } from "./city-welcome";
import { TodayWork } from "./today/today-work";
import { decemberGuideStart } from "../lib/exam-date";
import { useTodaysWork } from "./today/use-today";
import type { TodayItem } from "../lib/today/plan";
import type { RoomReaction } from "../lib/scene/room-reactions";
import { missionStagesOf } from "../lib/missions/progress";
import { heardBriefings, stageNow } from "../lib/missions/briefed";
import { BriefingProvider } from "./missions/briefing-scope";
import { shiftStorageKey } from "../lib/shifts/storage";
import type { MissionStages } from "../lib/missions/progress";
import { IllustratedPortrait } from "./illustrated-portrait";
import { previewConversations } from "../lib/city-dialogue";

const ResumeQuestions = dynamic(() => import("./missions/mission-frame").then(m => m.ResumeQuestions), { ssr: false });
const FirstRunSetup = dynamic(() => import("./first-run-setup").then(m => m.FirstRunSetup), { ssr: false });
const ExamDatePrompt = dynamic(() => import("./today/exam-date-prompt").then(m => m.ExamDatePrompt), { ssr: false });
const PlaceConversation = dynamic(() => import("./city-visits").then(m => m.PlaceConversation), { ssr: false });
const DispatchDesk = dynamic(() => import("./dispatch-desk").then(m => m.DispatchDesk), { ssr: false });
const MissionDesk = dynamic(() => import("./mission-desk").then(m => m.MissionDesk), { ssr: false });
const NightDesk = dynamic(() => import("./night-desk").then(m => m.NightDesk), { ssr: false });
const CommandMapDesk = dynamic(() => import("./command-map-desk").then(m => m.CommandMapDesk), { ssr: false });
const ToolCribDesk = dynamic(() => import("./tool-crib-desk").then(m => m.ToolCribDesk), { ssr: false });
const EvidenceWallDesk = dynamic(() => import("./evidence-wall-desk").then(m => m.EvidenceWallDesk), { ssr: false });
const FileShelfDesk = dynamic(() => import("./file-shelf-desk").then(m => m.FileShelfDesk), { ssr: false });
const MarketLanesDesk = dynamic(() => import("./market-lanes-desk").then(m => m.MarketLanesDesk), { ssr: false });
const BookingPipelineDesk = dynamic(() => import("./booking-pipeline-desk").then(m => m.BookingPipelineDesk), { ssr: false });
const FrontOfficeShift = dynamic(() => import("./front-office-shift").then(m => m.FrontOfficeShift), { ssr: false });
const Glossed = dynamic(() => import("./glossary/peek").then(m => m.Glossed), { ssr: false });
const CertificationDialog = dynamic(() => import("./certification-dialog").then((module) => module.CertificationDialog), { ssr: false });
const BuildingAssignmentDialog = dynamic(() => import("./academy/building-assignment").then((module) => module.BuildingAssignmentDialog), { ssr: false });
const CityAssignmentDialog = dynamic(() => import("./academy/assignment").then((module) => module.CityAssignmentDialog), { ssr: false });
const MissionWorkbench = dynamic(() => import("./academy/mission-workbench").then((module) => module.MissionWorkbench), { ssr: false });

type View = "city" | "depot" | "mission";

const cityMarkers = places.map((place) => ({
  ...place,
  name: place.shortName,

}));
// Dialogs that carry question content load in their own chunks after first paint, keeping the city's first load light.

const libraryTrack = tracks.find(({ id }) => id === "architect-foundations")!;
const referenceDesk = missionsFor(libraryTrack.id).find(({ id }) => id === "library-search")!;
const nolanMarker = { id: "olive-library", label: "Talk to Nolan", name: "Nolan" } as const;

// Nothing is locked: the suggested order (a mission's `requires`) shapes today's work and the labels below, but any
// case can be opened. Each case's brief stands on its own, so starting out of order costs context, never access.
function canEnterMission(_mission: Mission, _records: PortfolioRecords, _legacy: ReadonlySet<string>) {
  return true;
}

function replaceMissionLocation(mission?: Mission, guideObjective?: string | null, sample = false) {
  const url = new URL(window.location.href);
  const preserveGuide = mission && (url.searchParams.get("pathway") === mission.track || url.searchParams.get("assignment") === mission.place);
  url.searchParams.delete("study");
  url.searchParams.delete("shift");
  if (sample) url.searchParams.set("sample", "1");
  else url.searchParams.delete("sample");
  if (mission) {
    url.searchParams.set("pathway", mission.track);
    url.searchParams.set("mission", mission.id);
  } else {

    url.searchParams.delete("mission");
    url.searchParams.delete("pathway");
  }
  if (guideObjective !== undefined) {
    url.searchParams.set("guide", decemberVersion);
    if (guideObjective) url.searchParams.set("objective", guideObjective);
    else url.searchParams.delete("objective");
  } else {
    if (!preserveGuide) url.searchParams.delete("guide");
    url.searchParams.delete("objective");
  }
  url.searchParams.delete("assignment");
  window.history.replaceState(window.history.state, "", url);
}

function CityInspector({ selected, district, onSelect, onMission, onTalk, onDistrict, missions, available, legacy, records }: {
  selected: PlaceId | null;
  district: DistrictId;
  onSelect: (id: PlaceId | null) => void;
  onMission: (mission: Mission) => void;
  missions: readonly Mission[];
  available: readonly Mission[];
  legacy: ReadonlySet<string>;
  records: PortfolioRecords;
  onTalk: (place: PlaceId) => void;
  onDistrict: () => void;
}) {
  const place = places.find(({ id }) => id === selected);
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const districtPlaces = places.filter(site => term
    ? [site.name, site.person, site.role, districts.find(d => d.id === site.district)?.name].join(" ").toLowerCase().includes(term)
    : site.district === district);
  const [size, setSize] = useState<"compact" | "medium" | "full">("medium");
  const expanded = size === "full";

  // The case you can do now leads, so arriving at a building always shows its open door first.
  const rank = (mission: Mission) => missionCompleted(mission, records, legacy) ? 1
    : unmetMissions(mission, records, legacy).length || missingExpertise(mission, records).length ? 2 : 0;
  const local = missions.filter((mission) => mission.place === selected).sort((a, b) => rank(a) - rank(b));

  const completed = local.filter(m => missionCompleted(m, records, legacy));
  const lastSuccess = completed[completed.length - 1];

  return (
    <aside className="inspector city-inspector" data-sheet-size={size} aria-labelledby="places-heading">
      <div className="panel-sizes">
        <button type="button" className="icon-button" aria-label={size === "compact" ? "Show place details" : "Minimize place details"}
          onClick={() => setSize(size === "compact" ? "medium" : "compact")}>
          <ChevronDown size={18} style={{ transform: size === "compact" ? "rotate(180deg)" : undefined }} />
        </button>
        <button type="button" className="icon-button" aria-label={expanded ? "Restore panel size" : "Expand place details"}
          onClick={() => setSize(expanded ? "medium" : "full")}>{expanded ? "−" : "+"}</button>
      </div>
      <header className="inspector-header">
        <div className="inspector-heading">
          {place ? (
            <button className="icon-button inspector-back" type="button" aria-label="Back to places"
              onClick={() => onSelect(null)}>
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
          ) : <MapPin size={19} aria-hidden="true" />}
          <h2 id="places-heading" tabIndex={-1}>{place?.name ?? districts.find(({ id }) => id === district)?.name}</h2>
        </div>
      </header>

      {place ? (
        <div className="inspector-body place-detail" aria-live="polite">
          <div className="person">
            <IllustratedPortrait className="person-portrait" id={previewConversations[place.id as keyof typeof previewConversations]?.portrait} name={place.person} />
            <div>
              <h3>{place.person}</h3>
              <p>{place.role}</p>
            </div>
          </div>
          {lastSuccess && <p className="welcome-back">Welcome back, and thanks for helping with “{lastSuccess.title}”.</p>}
          {!local.length && <p className="body-copy">{place.activity}</p>}
          {"address" in place && <p className="place-address"><MapPin size={14} aria-hidden="true" />{place.address}</p>}
          {place.id === "olive-library" && (
            <button className="button button-outline" type="button" onClick={() => onTalk(place.id)}>
              <MessagesSquare size={17} aria-hidden="true" /> Talk to Nolan
            </button>
          )}
          {local.map((mission) => {
            const done = missionCompleted(mission, records, legacy);
            const unmet = unmetMissions(mission, records, legacy);
            const missing = missingExpertise(mission, records);
            const later = !done && (unmet.length > 0 || missing.length > 0);
            return <div className="assignment-card" data-state={done ? "done" : later ? "later" : "active"} key={mission.id}>
              <span className="small-label">{done ? "Mission done" : later ? "Later mission · open any time" : "Open mission"}</span>
              <h3>{mission.title}</h3>
              <p>{mission.brief}</p>
              {later && <p className="mission-suggested">{unmet.length ? `Easier after ${unmet.map(({ title }) => title).join(" and ")}.` : `Easier after the practice questions for ${missing.join(", ")}.`}</p>}
              <button className={later ? "button button-outline" : "button button-primary"} type="button" onClick={() => onMission(mission)}>
                {done ? "Re-enter building" : later ? "Start it anyway" : "Enter building"} <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>;
          })}
          {!local.length && <div className="example-card">
            <p>{place.example}</p>
            {place.id !== "olive-library" && <button className="button button-outline" type="button" onClick={() => onTalk(place.id)}>
              <MessagesSquare size={17} aria-hidden="true" /> Talk to {place.person.split(" ")[0]}
            </button>}
          </div>}
        </div>
      ) : (
        <>
          <label className="city-search"><Search size={17} aria-hidden="true" />
            <input type="search" aria-label="Search all places and people" placeholder="Search all places and people" value={query}
              onChange={e => setQuery(e.target.value)} /></label>
          {term && <p role="status" className="search-count">{districtPlaces.length ? `${districtPlaces.length} matches across the city` : "No matches. Try another name."}</p>}
          {!term && !districtPlaces.length && <div className="inspector-body district-empty">
            <p>Explore this neighborhood on the map, or switch districts to find a building you can enter.</p>
            <button className="button button-outline" type="button" onClick={onDistrict}>
              <MapPin size={16} aria-hidden="true" /> Choose a district
            </button>
          </div>}
          <ul className="places-list" aria-label={term ? "Search results" : "Places in this district"}>
            {districtPlaces.map(({ id, name, role, person, district: home, color, icon: Icon }) => {
              const readyCount = available.filter(({ place }) => place === id).length;
              return <li key={id}>
                <button className="place-row" type="button" onClick={() => onSelect(id)}>
                  <span className="place-icon" data-color={color}><Icon size={18} aria-hidden="true" /></span>
                  <span className="place-row-copy">
                    <strong>{name}</strong><span>{person} · {term ? districts.find(d => d.id === home)?.name : role}</span>
                    {readyCount > 0 && <span className="place-availability">{readyCount} {readyCount === 1 ? "mission" : "missions"} open</span>}
                  </span>
                  <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
                </button>
              </li>;
            })}
            {!term && citySigns.flatMap(({ kind, name, href, placements }) => placements.filter((placement) => placement.district === district).map(({ location }) => (
              <li key={location}>
                <a className="place-row" href={href} target="_blank" rel="noopener noreferrer">
                  <span className="place-icon"><ArrowUpRight size={18} aria-hidden="true" /></span>
                  <span className="place-row-copy">
                    <strong>{name}</strong>
                    <span>{kind === "billboard" ? `Billboard at ${location}` : location}</span>
                  </span>
                </a>
              </li>
            )))}
          </ul>

        </>
      )}
    </aside>
  );
}

function DepotInspector({ selected, onSelect, onShift, lookupRepaired }: {
  onShift: () => void;
  /** Until the counter's rules hold a peak day, Nia's T-17 customer waits on the callback bench. */
  lookupRepaired: boolean;
  selected: StationId;
  onSelect: (id: StationId) => void;
}) {
  const station = stations.find(({ id }) => id === selected) ?? stations[0];

  return (
    <aside className="inspector" aria-labelledby="depot-heading">
      <header className="inspector-header">
        <div className="inspector-heading">
          <MessagesSquare size={19} aria-hidden="true" />
          <h2 id="depot-heading" tabIndex={-1}>Inside the depot</h2>
        </div>
      </header>
      <div className="inspector-body">
        <div className="station-select" role="group" aria-label="Talk to a stakeholder">
          {stations.map(({ id, person }) => (
            <button className="station-button" key={id} type="button" aria-pressed={station.id === id}
              onClick={() => onSelect(id)}>
              {person.split(" ")[0]}
            </button>
          ))}
        </div>
        <div className="person">
          <span className="place-icon person-icon" data-color={station.color}>
            <station.icon size={22} aria-hidden="true" />
          </span>
          <div><h3>{station.person}</h3><p>{station.role}</p></div>
        </div>
        <blockquote className="stakeholder-quote">{station.quote}</blockquote>
        {!lookupRepaired && <p className="body-copy">The T-17 customer is on the callback bench until the counter can tell a timeout from an empty search, even on a peak day.</p>}
        <button className="button button-primary" type="button" onClick={onShift}>
          Work the counter <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}

/** A big day's name as it reads after "Hold": "the exhibit opening", "a quiet weekend", "Devon's night", "the Saturday
 *  close", "the March volume". Names, weekdays and months keep their capitals; "The"/"A" lead-ins aren't doubled. */
function dayPhrase(name: string) {
  const [first, ...rest] = name.split(" ");
  if (/^(The|A|An)$/.test(first)) return [first.toLowerCase(), ...rest].join(" ");
  if (/['’]s$/.test(first)) return name;
  const proper = /^((Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|January|February|March|April|May|June|July|August|September|October|November|December)$/.test(first);
  return `the ${proper ? name : name.replace(/^./, (letter) => letter.toLowerCase())}`;
}

export function CertCity() {
  const { ready, user } = useAccount();
  const [view, setView] = useState<View>("city");
  const [selectedPlace, setSelectedPlace] = useState<PlaceId | null>(null);
  const [districtVisit, setDistrictVisit] = useState(0);
  const [station, setStation] = useState<StationId>("support");
  const [inspecting, setInspecting] = useState(false);
  const [shiftOpen, setShiftOpen] = useState(false);
  const [shiftHours, setShiftHours] = useState<number | null>(null);
  const [shiftScene, setShiftScene] = useState<RoomReaction | null>(null);
  // Maplewood School's daily front-office shift, and whether the saved lookup design has been read yet (so the
  // depot's T-17 customer doesn't walk out on every visit while saves load).
  const [frontOfficeOpen, setFrontOfficeOpen] = useState(false);
  const [schoolScene, setSchoolScene] = useState<RoomReaction | null>(null);
  // A building mission (lib/missions): its panel, the room's reaction, and which buildings' big days are held.
  const [missionDeskOpen, setMissionDeskOpen] = useState(false);
  const [missionScene, setMissionScene] = useState<RoomReaction | null>(null);
  const [heldMissions, setHeldMissions] = useState<ReadonlySet<string>>(new Set());
  const [dispatchChecked, setDispatchChecked] = useState(false);
  const [district, setDistrict] = useState<DistrictId>(defaultDistrict);
  const [districtMenu, setDistrictMenu] = useState(false);
  const [savedPolicy, setSavedPolicy] = useState<DispatchPolicy | null>(null);
  const [peakHeld, setPeakHeld] = useState(false);
  const [cityAssignment, setCityAssignment] = useState<Track | null>(null);
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [records, setRecords] = useState<PortfolioRecords>({});
  const [journalProgress, setJournalProgress] = useState(false);
  const [requestedMission, setRequestedMission] = useState<string | null>(null);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // The prerendered page is a first-time guest in the city. Keep the parts that depend on this learner's saves or on
  // a deep link veiled until the restore below has run (see lib/restore-gate.ts).
  useRestoreGate("progress", loaded);
  useRestoreGate("route", loaded);
  const [placeVisit, setPlaceVisit] = useState<PlaceId | null>(null);
  const [taskConversationOpen, setTaskConversationOpen] = useState(false);
  const [buildingStation, setBuildingStation] = useState<BuildingStation | null>(null);
  // The latest judged lab run: the person at the work station shows ✓ or ! in the room.
  const [labResult, setLabResult] = useState<boolean | null>(null);
  const [roomReplay, setRoomReplay] = useState<{ replay: MissionRoomReplay; preview: HTMLCanvasElement | null } | null>(null);
  const [currentGuide, setCurrentGuide] = useState(false);
  const pinnedGuides = useRef<Partial<Record<Track["id"], boolean>>>({});
  /** Sets the session's exam guide for a track (see the pinning effect below). */
  function pinGuide(track: Track, december: boolean) {
    const current = !!decemberBlueprint(track) && december;
    pinnedGuides.current[track.id] = current;
    setCurrentGuide(current);
  }
  const [guideObjective, setGuideObjective] = useState<string>();
  const [completedAssignments, setCompletedAssignments] = useState<Partial<Record<CityAssignmentId, boolean>>>({});
  const [selectedCertification, setSelectedCertification] = useState<Track | null>(null);
  const cameraMemory = useRef<CityCamera | null>(null);
  const [previewTrack, setPreviewTrack] = useState<Track | null>(null);
  const [sampling, setSampling] = useState(false);
  const [remoteRevision, setRemoteRevision] = useState<Record<string, number>>({});
  const [recent, setRecent] = useState<string | null>(null);
  const [setupTrack, setSetupTrack] = useState<Track | null>(null);
  const focusQuest = useRef(false);
  const [certificationPage, setCertificationPage] = useState<CertificationPage | null>(null);
  const heading = useRef<HTMLElement>(null);
  const districtSwitcher = useRef<HTMLDivElement>(null);
  const journal = useRef<HTMLDialogElement>(null);
  const missionDialog = useRef<HTMLDialogElement>(null);
  const certificationMenu = useRef<HTMLDialogElement>(null);
  const buildingDialog = useRef<HTMLDialogElement>(null);
  const stationOpener = useRef<HTMLButtonElement | null>(null);
  const restoreStationFocus = useRef(false);
  const savedBuildingOutcome = useRef(false);
  const openPriorReplay = useRef(false);
  const savedLegacyOutcome = useRef(false);
  const fromLibrarySteps = useRef(false);
  const cityAssignmentDialog = useRef<HTMLDialogElement>(null);
  const visitDialog = useRef<HTMLDialogElement>(null);
  const examLens = useRef<HTMLDialogElement>(null);
  const certificationDialog = useRef<HTMLDialogElement>(null);
  const impactDialog = useRef<HTMLDialogElement>(null);
  const savedResult = savedPolicy && runShift(savedPolicy.contract, savedPolicy.routes);
  // City Dispatch is done when Claude's counter rules hold the peak day (or, for older saves, the lookup policy met its goal).
  const shiftComplete = peakHeld || (!!savedResult && meetsDispatchGoal(savedResult));
  // The depot's room reaction: the daily shift's line and callbacks, plus Nia's T-17 customer on the callback bench
  // until Claude's counter rules hold the peak day (then they get a ✓ and leave).
  const heldCustomer = !dispatchChecked ? null : shiftComplete ? "resolved" as const : "waiting" as const;
  const depotReaction = useMemo<RoomReaction>(() => ({ waiting: 0, callbacks: 0, event: null, ...shiftScene, held: heldCustomer }), [shiftScene, heldCustomer]);
  const certification = useCertificationProgress(shiftComplete);
  const committedDispatchCheck = certification.committedDispatchCheck;
  const activeCase = cityAssignment && isCityAssignment(cityAssignment.id) ? cityCases[cityAssignment.id] : null;
  const activeMissionPlaceId = activeMission?.place ?? cityAssignment?.place;
  const activePlace = activeMissionPlaceId ? places.find(({ id }) => id === activeMissionPlaceId) : null;
  const interiorMission = activeMission ?? (cityAssignment ? missionsFor(cityAssignment.id).find(({ kind }) => kind === "original") ?? null : null);
  const certificationMission = view === "mission" ? interiorMission : null;
  const lensQuestion = certificationMission ? lensForMission(certificationMission) : undefined;
  const interior = interiorMission ? missionExperiences[interiorMission.id] : undefined;
  const guideCases = currentGuide && interiorMission ? guideObjectives(interiorMission.track, interiorMission.id) : [];
  const workId = activeMission?.kind === "workbench" && hasAssignmentWork(activeMission.id) ? activeMission.id : undefined;
  const exercise = interiorMission ? caseworkFor(interiorMission.id) : undefined;
  const caseRecord = interiorMission ? records[interiorMission.id] : undefined;
  const localOutcome = interiorMission && exercise && caseRecord?.casework ? roomCaseOutcome(interiorMission.id, exercise, caseRecord.casework)
    : workId && records[workId]?.work ? assignmentOutcome(records[workId].work) : null;
  // One name for the station everywhere: this button, its 3D marker, and the heading of the station it opens.
  const workLabel = (interiorMission && stationName(interiorMission.id)) ?? (workId ? assignmentStations[workId] : "Work station");
  const interiorLab = interiorMission ? labFor(interiorMission.id) : undefined;
  const workStarted = !!(caseRecord?.lab || caseRecord?.caseDraft || caseRecord?.casework || caseRecord?.workDraft || caseRecord?.work);
  const firstName = (name: string) => name.split(" ")[0];
  const buildingMarkers = interiorMission && interior ? [
    { id: "stakeholder-0" as const, name: `Talk to ${firstName(interior.interviews[0].name)}`, icon: MessagesSquare, color: "blue" },
    { id: "stakeholder-1" as const, name: `Talk to ${firstName(interior.interviews[1].name)}`, icon: MessagesSquare, color: "blue" },
    { id: "work" as const, name: workLabel, icon: Wrench, color: "gold", assignment: true },
  ] : [];
  const activeSave = cityAssignment ? readCityAssignment(cityAssignment) : null;
  const visitorPlace = placeVisit ? places.find(({ id }) => id === placeVisit) : null;
  const legacy = new Set([
    ...heldMissions,
    ...(shiftComplete ? ["dispatch-lookup"] : []),
    ...(completedAssignments["associate-foundations"] ? ["enrollment-replies"] : []),
    ...(completedAssignments["developer-foundations"] ? ["supplier-invoices"] : []),
    ...(completedAssignments["architect-professional"] ? ["support-pilot"] : []),
  ]);
  const missions = selectedCertification ? missionsFor(selectedCertification.id) : [];
  const missionRecord = certificationMission ? records[certificationMission.id] : undefined;
  const missionComplete = !!certificationMission && missionCompleted(certificationMission, records, legacy);
  const moduleSteps = certificationMission ? missionPreparationSteps(missionComplete, missionRecord)
    : view === "depot" ? dispatchPreparationSteps(certification.progress, shiftComplete) : null;
  // City Dispatch's path to the exam, as its shift panel shows it: each step and the page that opens it. Index-matched to
  // modulePreparationSteps' flags; the debrief entry (debriefStepIndex) is shown as a plain link, never as the next step.
  const dispatchSteps: readonly { label: string; page: CertificationPage | null }[] = [
    { label: "Hold the peak day with Claude's rules", page: null },
    { label: "What changed, in exam terms", page: "debrief" },
    { label: "Answer the practice questions", page: "first" },
    { label: "Come back for the 7-day review", page: "pathway" },
  ];
  /** A building mission's path to the exam, as its panel shows it (index-matched the same way). */
  const missionSteps = (dayName: string): readonly { label: string; page: CertificationPage | null }[] => [
    { label: `Hold ${dayPhrase(dayName)} with Claude's rules`, page: null },
    { label: "What changed, in exam terms", page: "mission-debrief" },
    { label: "Answer the practice questions", page: "mission-check" },
    { label: "Come back for the 7-day review", page: "pathway" },
  ];
  const moduleProgress = moduleSteps && <ModuleProgressButton completed={moduleSteps} onOpen={() => openCertification("pathway")} />;
  const available = missions.filter((mission) => !unmetMissions(mission, records, legacy).length && !missingExpertise(mission, records).length && !missionCompleted(mission, records, legacy));
  const draftMission = available.find(({ id }) => {
    const record = records[id];
    return record?.caseDraft || record?.workDraft || (!record?.casework && record?.draft);
  });
  const today = useTodaysWork(loaded && !sampling ? selectedCertification : null, records, legacy);
  const daily = today?.items.find(item => !item.done);
  const action = daily?.action;
  const planned = action?.type === "mission" ? missions.find(m => m.id === action.missionId) : undefined;
  const resume = missions.find(m => m.id === recent && !missionCompleted(m, records, legacy)) ?? draftMission;
  const showResume = !!resume && (resume.id !== planned?.id || action?.type !== "mission" || !!action.study);
  const nextMission = resume ?? planned ?? available.find((mission) => mission.place === selectedCertification?.place && mission.kind !== "workbench") ?? available[0];
  const nextPlace = nextMission && places.find(({ id }) => id === nextMission.place);
  const libraryComplete = missionCompleted(referenceDesk, records, legacy);

  // The building that holds today's next case is the one the city highlights.
  const todayPlace = resume?.place ?? daily?.place ?? nextPlace?.id ?? null;
  const worldProgress = useWorldProgress(records, legacy, selectedCertification?.id ?? null, todayPlace);
  const [datePrompt, setDatePrompt] = useState(false);
  const datePromptShown = useRef(false);
  const starterPerson = selectedCertification ? places.find(({ id }) => id === missionsFor(selectedCertification.id).find(({ kind }) => kind === "original" || kind === "dispatch")?.place)?.person : undefined;
  // After the first case, back in the city, ask for the exam date once, in the story rather than on a setup form.
  const dateDue = !!today?.items.some(({ kind, done }) => kind === "date" && !done);
  useEffect(() => {
    if (dateDue && view === "city" && !datePromptShown.current) {
      datePromptShown.current = true;
      setDatePrompt(true);
    }
  }, [dateDue, view]);

  function startTodayItem(item: TodayItem) {
    const track = selectedCertification;
    if (!track) return;
    const { action } = item;
    if (action.type === "date") { setDatePrompt(true); return; }
    if (action.type === "mission") {
      const mission = missionsFor(track.id).find(({ id }) => id === action.missionId);
      if (mission) openMission(mission, track, false, action.study);
      return;
    }
    if (action.href.startsWith("/?shift=dispatch")) {
      enterDepot();
      openShift();
      return;
    }
    if (action.href.startsWith("/?shift=front-office")) {
      openFrontOffice();
      return;
    }
    window.location.assign(action.href);
  }
  const markers = cityMarkers.map((place) => ({ ...place, assignment: missions.some((mission) =>
    mission.place === place.id && (missionCompleted(mission, records, legacy) || (!unmetMissions(mission, records, legacy).length && !missingExpertise(mission, records).length))) }));
  const cityStatuses = Object.fromEntries(places.flatMap((place) => {
    const count = available.filter(({ place: id }) => id === place.id).length;
    return count ? [[place.id, `${count} ${count === 1 ? "mission" : "missions"} open`]] : missions.some((mission) =>
      mission.place === place.id && missionCompleted(mission, records, legacy)) ? [[place.id, "Mission done"]] : [];
  }));
  // Completed missions that model their workload: the deployed setup against the learner's, for the city impact totals.
  const impactMissions = tracks.flatMap(({ id }) => missionsFor(id)).flatMap((mission) => {
    const choices = records[mission.id]?.choices;
    if (!mission.simulate || !choices || !missionCompleted(mission, records, new Set())) return [];
    return [{ id: mission.id, place: places.find(({ id }) => id === mission.place)!.name, title: mission.title,
      before: mission.simulate({}), after: mission.simulate(choices) }];
  });
  const savedCityOutcomes = [
    ...tracks.flatMap((track) =>
      isCityAssignment(track.id) && completedAssignments[track.id] &&
        !missionsFor(track.id).some(({ id, kind }) => kind === "original" && records[id]?.casework)
        ? [{ place: places.find(({ id }) => id === track.place)!.name, outcome: cityCases[track.id].impact }]
        : []),
    ...tracks.flatMap(({ id }) => missionsFor(id)).filter((mission) => missionCompleted(mission, records, new Set())).flatMap((mission) => {
      const exercise = caseworkFor(mission.id);
      const record = records[mission.id];
      if (exercise && record?.casework) {
        return [{ place: places.find(({ id }) => id === mission.place)!.name, title: mission.title,
          outcome: roomCaseOutcome(mission.id, exercise, record.casework) }];
      }
      if (mission.kind !== "workbench") return [];
      const choices = record.choices!;
      const base = mission.simulate?.({});
      const workload = mission.simulate?.(choices);
      const result = replayMission(mission, choices).filter(({ passed }) => passed).length;
      const work = records[mission.id].work;
      const outcome = work ? assignmentOutcome(work) : base && workload
        ? `Staff follow-up ${base.staffMinutes} → ${workload.staffMinutes} min. Unresolved or incorrect ${base.unresolved} → ${workload.unresolved}. Direct spend $${(base.cents / 100).toFixed(2)} → $${(workload.cents / 100).toFixed(2)}.`
        : `${mission.measure}: 0/${mission.decisions.length} before, ${result}/${mission.decisions.length} after`;
      return [{ place: places.find(({ id }) => id === mission.place)!.name, title: mission.title, outcome }];
    }),
  ];

  function refreshPortfolio() {
    setRecords(readPortfolio(committedDispatchCheck));
  }

  // Whether Claude's counter rules have held City Dispatch's peak day (components/dispatch-desk.tsx).
  useEffect(() => {
    if (!ready) return;
    const read = () => setPeakHeld(!!passedPeak(readRulesState()));
    read();
    return subscribeToProgress((key) => { if (key === null || key === dispatchRulesKey) read(); });
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const saved = readDispatch();
    setDispatchChecked(true);
    if (!saved) return;
    setSavedPolicy(saved);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    function refresh() {
      const completed = Object.fromEntries(tracks.filter(({ id }) => isCityAssignment(id))
        .map((track) => [track.id, !!readCityAssignment(track)]));
      setCompletedAssignments(completed);
    }
    refresh();
    refreshPortfolio();
    return subscribeToProgress((key, local) => {
      if (local) return;
      if (key === draftKey("resume")) { setRecent(lastMission()); return; }
      // The day engines reconstruct the queue on mount. A background sync
      // must not leave them editing the previous device's older queue.
      if (key?.startsWith("certcity.shift.v1.draft-")) {
        const id = key.match(/\.draft-(?:hand|counter|proof)-(.+)$/)?.[1];
        if (id) setRemoteRevision(prev => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
        return;
      }
      if (key === dispatchProgressKey || key === null) setSavedPolicy(readDispatch());
      if (key === activeAssignmentKey) {
        const track = readActiveAssignment();
        if (track) {
          setSampling(false);
          setSelectedCertification(track);
          certificationMenu.current?.close();
        }
      }
      refresh();
      refreshPortfolio();
    });
  }, [ready, committedDispatchCheck]);

  // The exam guide is pinned for the session, per track: worked out once when the track first loads, then changed only
  // by the learner choosing a guide or exam date in this tab. Another tab (or a cloud sync) writing the saved choice
  // must not flip skill codes (4.2 vs 4.4) under a mission that's already open.
  useEffect(() => {
    if (!ready || !selectedCertification) return;
    const track = selectedCertification;
    let seen = savedGuideVersion(track);
    const pinned = pinnedGuides.current[track.id];
    if (pinned !== undefined) setCurrentGuide(pinned);
    else {
      const linked = new URLSearchParams(window.location.search).get("guide");
      const version = linked === decemberVersion || linked === "july-2026" ? linked : seen;
      pinGuide(track, version === decemberVersion || (!version && Date.now() >= decemberGuideStart));
    }
    return subscribeToProgress((key, local) => {
      // Only this tab's own writes count, and only when the saved guide itself changed (not a practice answer).
      if (!local || key !== readinessKey(track)) return;
      const version = savedGuideVersion(track);
      if (!version || version === seen) return;
      seen = version;
      pinGuide(track, version === decemberVersion);
    });
  }, [ready, selectedCertification]);

  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    const assignmentTrack = tracks.find(({ place }) => place === url.searchParams.get("assignment"));
    const pathwayTrack = tracks.find(({ id }) => id === url.searchParams.get("pathway"));
    const saved = readActiveAssignment();
    const last = lastMission();
    setRecent(last);
    const trial = !saved && !assignmentTrack && !pathwayTrack && last
      ? tracks.find(t => missionsFor(t.id).some(m => m.id === last)) : undefined;
    const sample = !!trial || (!!pathwayTrack && url.searchParams.has("sample"));
    const track = assignmentTrack ?? pathwayTrack ?? saved ?? trial;
    setSampling(sample);
    setLoaded(true);
    if (!track) return;
    setSelectedCertification(track);
    if (saved && !sample) markFirstRunDone();
    if (!url.searchParams.has("mission") && !assignmentTrack) {
      if (!saved && !sample && !firstRunDone()) setSetupTrack(track);
      else focusQuest.current = true;
    }
    if (!sample && (assignmentTrack || pathwayTrack)) saveActiveAssignment(track);
    if (pathwayTrack && url.searchParams.has("mission")) {
      const mission = missionsFor(track.id).find(({ id }) => id === url.searchParams.get("mission"));
      const restored = readPortfolio(committedDispatchCheck);
      const saved = readDispatch();
      const legacy = new Set([
        ...((saved && meetsDispatchGoal(runShift(saved.contract, saved.routes))) || passedPeak(readRulesState()) ? ["dispatch-lookup"] : []),
        ...(isCityAssignment(track.id) && readCityAssignment(track)
          ? missionsFor(track.id).filter(({ kind }) => kind === "original").map(({ id }) => id) : []),
      ]);
      setDistrict(places.find(({ id }) => id === track.place)!.district);
      const linkedGuide = url.searchParams.get("guide") === decemberVersion && url.searchParams.has("objective") && mission && guideObjectives(track.id, mission.id).length > 0;
      if (mission && canEnterMission(mission, restored, legacy)) {
        const study = mission.kind === "dispatch" && url.searchParams.get("study") === "followup" ? "followup" : undefined;
        enterMission(mission, track, study, linkedGuide ? url.searchParams.get("objective") : undefined, false, sample);
      }
      else {
        replaceMissionLocation();
        if (mission) setRequestedMission(mission.id);
      }
      return;
    }
    if (!assignmentTrack) {
      const lastPlace = missionsFor(track.id).find(m => m.id === last)?.place;
      const arrival = pathwayTrack ? track.place : lastPlace ?? track.place;
      setDistrict(places.find(({ id }) => id === arrival)!.district);
      if (pathwayTrack) {
        url.searchParams.delete("pathway");
        url.searchParams.delete("sample");
        window.history.replaceState(window.history.state, "", url);
      }
      return;
    }
    const starter = missionsFor(track.id).find(({ kind }) => kind === "original" || kind === "dispatch");
    if (starter) {
      enterMission(starter, track);
      return;
    }
    url.searchParams.delete("assignment");
    window.history.replaceState(window.history.state, "", url);
  }, [ready]);

  // A direct link opens today's shift: ?shift=dispatch (City Dispatch) or ?shift=front-office (Maplewood School).
  useEffect(() => {
    if (ready && new URL(window.location.href).searchParams.get("shift") === "front-office") openFrontOffice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  // ?shift=<building mission id> walks into that building with its mission panel open.
  useEffect(() => {
    if (!ready) return;
    const pack = missionPacks.find(({ id }) => id === new URL(window.location.href).searchParams.get("shift"));
    const track = pack && tracks.find(({ id }) => id === pack.track);
    const mission = pack && track && missionsFor(track.id).find(({ id }) => id === pack.missionId);
    if (!pack || !track || !mission) return;
    enterMission(mission, track, undefined, undefined, true);
    setMissionDeskOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => {
    if (!ready || new URL(window.location.href).searchParams.get("shift") !== "dispatch") return;
    setDistrict("maplewood");
    setView("depot");
    setInspecting(false);
    setShiftOpen(true);
  }, [ready]);

  useEffect(() => {
    if (view !== "depot") setShiftOpen(false);
  }, [view]);

  const inSchoolRoom = view === "mission" && interior?.kind === "school";
  const summary = view === "mission" ? packForMission(interiorMission?.id) : undefined;
  // A visit to the front door is a good time to warm just this mission on unconstrained connections.
  useEffect(() => {
    if (view !== "city" || !selectedPlace || !selectedCertification) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const upcoming = missionPacks.find(pack => pack.place === selectedPlace && pack.track === selectedCertification.id);
    if (!upcoming) return;
    const timer = window.setTimeout(() => {
      void upcoming.load().catch(() => {});
      void import("../lib/scene/mission-rooms").then(({ missionRooms }) => upcoming.scene.shape ? missionRooms[upcoming.scene.shape]?.() : undefined).catch(() => {});
    }, 450);
    return () => window.clearTimeout(timer);
  }, [view, selectedPlace, selectedCertification]);
  const [loadedPack, setLoadedPack] = useState<import("../lib/missions/kit").AnyPack>();
  const [packError, setPackError] = useState(false);
  const [retryPack, setRetryPack] = useState(0);
  const interiorPack = summary && loadedPack?.id === summary.id ? loadedPack : undefined;
  useEffect(() => {
    if (!summary) return;
    let live = true;
    setPackError(false);
    void summary.load().then(pack => { if (live) setLoadedPack(pack); }, () => { if (live) setPackError(true); });
    return () => { live = false; };
  }, [summary, retryPack]);
  useEffect(() => {
    if (!summary) setMissionDeskOpen(false);
  }, [summary]);
  // Which buildings' big days the learner's rules have held: those missions count as done.
  useEffect(() => {
    if (!ready) return;
    const read = () => setHeldMissions(new Set(missionPacks.filter((pack) => readHeldDay(pack)).map(({ missionId }) => missionId)));
    read();
    const keys = new Set(missionPacks.map(missionRulesKey));
    return subscribeToProgress((key) => { if (key === null || keys.has(key)) read(); });
  }, [ready]);
  // How far the open building's mission has got (a day by hand, the setup, the big day), for its progress card.
  const [missionStages, setMissionStages] = useState<MissionStages | null>(null);
  // Past the first stage, the entry bar names the stage you're on (stage 2 or 3), not the first stage's desk.
  const stageAhead = (() => {
    const now = interiorPack?.guide && missionStages ? stageNow(missionStages) : null;
    if (!now || now === "hand" || !interiorPack?.guide) return null;
    return { name: interiorPack.guide[now].name, number: now === "setup" ? 2 : 3 };
  })();
  // The entry bar's "Hear the briefing": the desk opens with its stage's briefing showing.
  const [briefingReplay, setBriefingReplay] = useState(false);
  const briefingScope = useMemo(() => interiorPack ? { packId: interiorPack.id, replay: briefingReplay, onReplayed: () => setBriefingReplay(false) } : null,
    [interiorPack, briefingReplay]);
  useEffect(() => {
    if (!ready || !interiorPack) { setMissionStages(null); return; }
    const read = () => setMissionStages(missionStagesOf(interiorPack));
    read();
    const keys = new Set([missionRulesKey(interiorPack), shiftStorageKey(interiorPack.id)]);
    return subscribeToProgress((key) => { if (key === null || keys.has(key)) read(); });
  }, [ready, interiorPack]);
  useEffect(() => {
    if (!inSchoolRoom) setFrontOfficeOpen(false);
  }, [inSchoolRoom]);

  useEffect(() => {
    if (view !== "mission" || buildingStation || !restoreStationFocus.current) return;
    restoreStationFocus.current = false;
    stationOpener.current?.focus({ preventScroll: true });
  }, [view, buildingStation]);

  useEffect(() => {
    if (!loaded || !selectedCertification || !focusQuest.current) return;
    focusQuest.current = false;
    requestAnimationFrame(() => document.getElementById("city-next-assignment")?.focus({ preventScroll: true }));
  }, [loaded, selectedCertification]);

  function goTo(next: View) {
    if (view === next) return;
    setView(next);
    if (next === "city") {
      setSelectedPlace(null);
      if (cameraMemory.current) setDistrict(cameraMemory.current.district);
      replaceMissionLocation();
    }
    setDistrictMenu(false);
    setInspecting(next === "depot");
    requestAnimationFrame(() => heading.current?.focus());
  }

  /** Opens the school's front office (Associate Foundations' starter room) with today's shift. Never locked. */
  function openFrontOffice() {
    const track = tracks.find(({ id }) => id === "associate-foundations");
    const room = track && missionsFor(track.id).find(({ place, kind }) => place === "school" && kind === "original");
    if (!track || !room) return;
    const inSchool = view === "mission" && interiorMission?.place === "school";
    if (!inSchool) enterMission(room, track, undefined, undefined, true);
    setBuildingStation(null);
    setTaskConversationOpen(false);
    // One panel drives the room at a time: the front office closes the building mission's desk.
    setMissionDeskOpen(false);
    setFrontOfficeOpen(true);
    // The counter and the light table share the school room but have different drafts.
    const url = new URL(window.location.href);
    url.searchParams.delete("mission");
    url.searchParams.delete("pathway");
    url.searchParams.set("shift", "front-office");
    window.history.replaceState(window.history.state, "", url);
  }

  function closeFrontOffice() {
    setFrontOfficeOpen(false);
    if (frontOfficeOpen && interiorMission) replaceMissionLocation(interiorMission, undefined, sampling);
  }

  function openShift() {
    setInspecting(false);
    setShiftOpen(true);
  }

  function enterDepot() {
    setDistrict("maplewood");
    goTo("depot");
    setInspecting(true);
  }

  function selectPlace(id: PlaceId | null, focus = true, preview?: Track) {
    const starter = !selectedCertification && id ? tracks.find(track => track.place === id) : undefined;
    setPreviewTrack(preview ?? starter ?? null);
    setSelectedPlace(id);
    const place = places.find((site) => site.id === id);
    if (place) setDistrict(place.district);
    setDistrictMenu(false);
    setInspecting(true);
    if (focus) requestAnimationFrame(() => document.getElementById("places-heading")?.focus());
  }

  function tryCase(track: Track, chosen?: Mission) {
    const mission = chosen ?? missionsFor(track.id).find(m => m.kind === "original" || m.kind === "dispatch");
    if (!mission) return;
    setSelectedCertification(track);
    setSampling(true);
    setPreviewTrack(null);
    enterMission(mission, track, undefined, undefined, false, true);
  }

  function chooseTrack(track: Track) {
    setSampling(false);
    setPreviewTrack(null);
    certificationMenu.current?.close();
    setSelectedCertification(track);
    saveActiveAssignment(track);
    goTo("city");
    setSelectedPlace(null);
    setInspecting(false);
    setDistrict(places.find(({ id }) => id === track.place)!.district);
    setDistrictMenu(false);
    if (!firstRunDone()) {
      setSetupTrack(track);
      return;
    }
    requestAnimationFrame(() => document.getElementById("city-next-assignment")?.focus());
  }

  function openJournal(progress: boolean) {
    if (!selectedCertification) {
      certificationMenu.current?.showModal();
      return;
    }
    setJournalProgress(progress);
    setRequestedMission(null);
    journal.current?.showModal();
  }

  function openMission(mission: Mission, track = selectedCertification, fromSteps = false, study?: "check" | "followup") {
    if (!track || mission.track !== track.id || !canEnterMission(mission, records, legacy)) return;
    if (track !== selectedCertification) {
      setSampling(false);
      setSelectedCertification(track);
      saveActiveAssignment(track);
    }
    setRequestedMission(null);
    journal.current?.close();
    fromLibrarySteps.current = fromSteps;
    enterMission(mission, track, study, undefined, false, sampling && track === selectedCertification);
  }

  function enterMission(mission: Mission, track: Track, study?: "check" | "followup", requestedObjective?: string | null, forShift = false, sample = false) {
    // Walking in for the daily shift isn't starting the case.
    if (!study && !forShift) recordPracticeMilestone("started", track.id, "city");
    if (!forShift && !study) {
      setRecent(mission.id);
      rememberMission(mission);
    }
    replaceMissionLocation(mission, requestedObjective, sample);
    setRoomReplay(null);
    setLabResult(null);
    if (mission.kind === "dispatch") {
      enterDepot();
      if (study) openCertification(study === "check" ? "first" : "followup");
      else openShift();
      return;
    }
    const place = places.find(({ id }) => id === mission.place)!;
    setDistrict(place.district);
    setSelectedPlace(place.id);
    setInspecting(false);
    setDistrictMenu(false);
    setActiveMission(mission.kind === "workbench" ? mission : null);
    setCityAssignment(mission.kind === "original" ? track : null);
    const roomHasStations = hasAssignmentWork(mission.id) || !!caseworkFor(mission.id) || !!labFor(mission.id);
    setTaskConversationOpen(!study && requestedObjective === undefined && !roomHasStations);
    setGuideObjective(guideObjectives(track.id, mission.id).some(id => id === requestedObjective) ? requestedObjective! : undefined);
    if (requestedObjective !== undefined) pinGuide(track, true);
    // Walking into a room for the first time, someone is already talking: the briefing opens on arrival. Read the saved
    // record directly, since a deep link can arrive before the portfolio state has loaded.
    const saved = readPortfolio(committedDispatchCheck);
    const brief = !study && !forShift && requestedObjective === undefined && roomHasStations && !!missionExperiences[mission.id]
      && !missionBriefed(mission, saved[mission.id]) && !missionCompleted(mission, saved, legacy);
    // Choosing a building mission is the intention to do it, so its desk opens on arrival: one click from the city to the
    // person who needs you (design-direction.md, rule 2). An unheard stage's briefing opens with it; after that the desk
    // offers it again. Closing the desk leaves the entry bar in the room for coming back to the work.
    const pack = packForMission(mission.id);
    setMissionDeskOpen(!!pack && !study && requestedObjective === undefined);
    setBuildingStation(pack ? (requestedObjective !== undefined ? "guide" : null) : requestedObjective !== undefined ? "guide" : brief ? "briefing" : null);
    if (pack) setTaskConversationOpen(false);
    goTo("mission");
    if (study) openCertification(study === "check" ? "mission-check" : "mission-followup");
  }

  function selectBuildingStation(station: BuildingStation | null) {
    // A building mission's work station is its mission panel.
    if (station === "work" && packForMission(interiorMission?.id)) {
      setBuildingStation(null);
      closeFrontOffice();
      setMissionDeskOpen(true);
      return;
    }
    if (station && !buildingStation && document.activeElement instanceof HTMLButtonElement) stationOpener.current = document.activeElement;
    setBuildingStation(station);
    if (station === "guide") setGuideObjective(undefined);
    // A lab, casework or assignment station opens in the building dialog; only legacy workbenches use the task conversation.
    setTaskConversationOpen(station === "work" && !workId && !exercise && !interiorLab);
  }

  function returnToMissionPathway() {
    setBuildingStation(null);
    setTaskConversationOpen(false);
    refreshPortfolio();
    if (savedLegacyOutcome.current) {
      savedLegacyOutcome.current = false;
      if (fromLibrarySteps.current) {
        fromLibrarySteps.current = false;
        goTo("city");
      } else openCertification("pathway");
    }
  }

  function openLens() {
    examLens.current?.showModal();
    if (certificationMission && lensQuestion) {
      void recordMissionLens(certificationMission, lensQuestion.id).then(refreshPortfolio);
    }
  }

  function completeCityAssignment(track: Track, choices: Record<string, number>) {
    if (!isCityAssignment(track.id) || !saveCityAssignment(track, choices)) return false;
    setCompletedAssignments((current) => ({ ...current, [track.id]: true }));
    return true;
  }

  function selectStation(id: StationId) {
    setStation(id);
    setInspecting(true);
  }

  function closeInspector() {
    setInspecting(false);
    if (view === "city") { setSelectedPlace(null); setPreviewTrack(null); }
    requestAnimationFrame(() => document.getElementById("places-toggle")?.focus());
  }

  useEffect(() => {
    if (!inspecting && !districtMenu) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape" || document.querySelector("dialog[open], .city-tool-panel:popover-open")) return;
      if (districtMenu) {
        setDistrictMenu(false);
        document.getElementById("district-toggle")?.focus();
        return;
      }
      setInspecting(false);
      if (view === "city") { setSelectedPlace(null); setPreviewTrack(null); }
      document.getElementById("places-toggle")?.focus();
    }
    function closeDistrictMenuOutside(event: PointerEvent) {
      if (event.target instanceof Node && !districtSwitcher.current?.contains(event.target)) setDistrictMenu(false);
    }
    window.addEventListener("keydown", dismiss);
    if (districtMenu) window.addEventListener("pointerdown", closeDistrictMenuOutside);
    return () => {
      window.removeEventListener("keydown", dismiss);
      window.removeEventListener("pointerdown", closeDistrictMenuOutside);
    };
  }, [inspecting, districtMenu, view]);

  function openDistrictMenu() {
    setDistrictMenu(true);
    document.getElementById("district-toggle")?.focus();
  }

  function visitDistrict(id: DistrictId) {
    setPreviewTrack(null);
    setDistrict(id);
    cameraMemory.current = null;
    setDistrictVisit((visit) => visit + 1);
    setDistrictMenu(false);
    setInspecting(false);
    setSelectedPlace(null);
    document.getElementById("district-toggle")?.focus();
  }

  /** A held peak day goes to the server, which replays the rules and, if they hold, opens the scored check there. */
  async function recordPeak(rules: Required<DispatchRules>) {
    if (!user) return null;
    const saved = await savePeakRun(rules);
    if (saved.passed) certification.retryStudy();
    return saved.error ? `${saved.error} The result is saved in this browser.` : null;
  }

  // A peak day held before the server could accept one (or on another device while signed out) is sent once.
  const sentPeak = useRef(false);
  useEffect(() => {
    if (!user || !peakHeld || certification.eligible !== false || sentPeak.current) return;
    const { rules } = readRulesState();
    if (!rulesComplete(rules)) return;
    sentPeak.current = true;
    void savePeakRun(rules).then(({ passed }) => { if (passed) certification.retryStudy(); });
  }, [user, peakHeld, certification]);

  function openCertification(page: CertificationPage) {
    setCertificationPage(page);
  }

  const districtLabel = districts.find(({ id }) => id === district)?.name;
  const showWelcome = view === "city" && !inspecting && !selectedCertification && !welcomeDismissed;
  const previewMissions = previewTrack ? missionsFor(previewTrack.id) : missions;
  const DistrictHeading = showWelcome ? "div" : "h1";

  return (
    <div className="game-shell" data-view={view} data-inspecting={inspecting || undefined} data-welcome={showWelcome || undefined}>
      <header className="world-hud">
        <div className="header-content">
          <button className="wordmark" type="button" aria-label="CertCity home" onClick={() => {
            goTo("city");
            visitDistrict(defaultDistrict);
            setWelcomeDismissed(false);
          }}>
            <picture className="wordmark-art">
              <source media="(max-width: 700px)" srcSet="/brand/mark-reversed.svg" width={400} height={400} />
              <img src="/brand/wordmark-reversed.svg" width={2000} height={545} alt="" />
            </picture>
          </button>
          <div className="district-switcher" ref={districtSwitcher} data-restore="route">
            <DistrictHeading ref={(element) => { heading.current = element; }} tabIndex={-1}>
              {view === "city"
                ? <button className="world-title" type="button" id="district-toggle" aria-label="Choose district" aria-describedby="city-district-name"
                    aria-expanded={districtMenu} aria-controls="district-menu" onClick={() => setDistrictMenu((open) => !open)}>
                    <MapPin size={16} aria-hidden="true" />
                    <span className="world-title-label" id="city-district-name">{districtLabel}</span>
                    <ChevronDown size={15} aria-hidden="true" />
                  </button>
                : <span className="world-title"><MapPin size={17} aria-hidden="true" />{view === "mission" ? activePlace?.shortName ?? "Mission" : dispatchName}</span>}
            </DistrictHeading>
            {view === "city" && (
              <nav id="district-menu" className="district-menu" aria-label="Choose a district" hidden={!districtMenu}>
                {districts.map(({ id, name, description }) => (
                  <button className="district-option" key={id} type="button" aria-current={district === id ? "location" : undefined}
                    onClick={() => visitDistrict(id)}>
                    <span><strong>{name}</strong><small>{description}</small></span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                ))}
              </nav>
            )}
          </div>
          <nav aria-label="City navigation" className="main-nav">
            <div className="city-route-actions" data-restore="progress route">
              {view !== "city" && (
                <button className="nav-button" type="button" onClick={() => goTo("city")}>
                  <Map size={17} aria-hidden="true" /> City
                </button>
              )}
              {view !== "mission" && <button className="nav-button" type="button" id="places-toggle" aria-expanded={inspecting}
                aria-controls="city-inspection-panel" onClick={() => {
                  if (inspecting) closeInspector();
                  else if (view === "city") selectPlace(null);
                  else {
                    setInspecting(true);
                    requestAnimationFrame(() => document.getElementById("depot-heading")?.focus());
                  }
                }}>
                {view === "city" ? <><Compass size={18} aria-hidden="true" /> Explore</> : <><MapPin size={17} aria-hidden="true" /> Stations</>}
              </button>}
              {view === "city" && selectedCertification && (
                <button className="nav-button assignments-nav" type="button" aria-haspopup="dialog" onClick={() => openJournal(false)}>
                  <ClipboardList size={17} aria-hidden="true" /> <span>Missions</span>
                </button>
              )}
              <button className="nav-button certification-nav" type="button" aria-haspopup="dialog"
                aria-label={selectedCertification ? `${selectedCertification.code} progress` : "Choose your exam"}
                onClick={() => moduleSteps ? openCertification("pathway") : selectedCertification ? openJournal(true) : certificationMenu.current?.showModal()}>
                <GraduationCap size={18} aria-hidden="true" /> <span>{selectedCertification ? "Progress" : "Choose exam"}</span>
              </button>
            </div>
            <div className="city-utility-actions">
              {view === "city" && <button className="nav-button city-search-button" type="button" aria-label="Search places" onClick={() => {
                selectPlace(null, false);
                requestAnimationFrame(() => document.querySelector<HTMLInputElement>(".city-search input")?.focus());
              }}><Search size={18} aria-hidden="true" /></button>}
              <Link className="nav-button city-help-nav" href="/help" aria-label="Study help and contact" title="Study help">
                <CircleHelp size={18} aria-hidden="true" />
              </Link>
              <AccountButton city />
            </div>
          </nav>
        </div>
      </header>

      <CityFeedback view={view} title={view === "depot" ? "City Dispatch" : interiorMission?.title}
        completed={view === "depot" ? shiftComplete : missionComplete} />
      <main className="game-world" data-restore="route">
          <p className="world-message restore-status" role="status" data-restore-status="route">Opening your place in CertCity…</p>
          {view === "city" ? (
            <WorldScene
              key="city"
              cameraMemory={cameraMemory}
              kind="city"
              district={district}
              districtVisit={districtVisit}
              panelOpen={inspecting}
              description="CertCity’s 3D city. Choose a building, move the camera, or open Explore."
              markers={markers}
              selected={selectedPlace}
              onSelect={selectPlace}
              onTalk={setPlaceVisit}
              conversationMarker={nolanMarker}
              assignmentComplete={libraryComplete}
              assignmentStatuses={cityStatuses}
              progress={worldProgress}
            />
          ) : view === "depot" ? (
            <WorldScene
              key="depot"
              kind="depot"
              panelOpen={inspecting}
              staffHours={shiftHours ?? (peakHeld ? 0 : savedResult?.staffHours ?? baselineShift.staffHours)}
              roomReaction={depotReaction}
              description="City Dispatch 3D cutaway with a support counter, order lookup terminal, and dispatch bench."
              markers={stations}
              selected={station}
              onSelect={selectStation}
            />
          ) : (
            <WorldScene
              key={`mission-${interiorMission?.id ?? "unknown"}`}
              kind="mission"
              missionRoom={interior ? { ...interior, missionId: interiorMission?.id, workId, surface: exercise && interiorMission ? workLayout(interiorMission.id).kind : undefined } : undefined}
              assignmentComplete={missionComplete}
              roomReplay={roomReplay}
              stationOutcomes={labResult === null ? undefined : { work: labResult ? "passed" : "failed" }}
              roomReaction={inSchoolRoom && frontOfficeOpen ? schoolScene : summary ? missionScene : inSchoolRoom ? schoolScene : null}
              panelOpen={buildingStation === "work" || buildingStation === "evidence" || buildingStation === "guide"}
              description={`${interior?.room ?? "Mission room"} interior for ${interiorMission?.title ?? "the assignment"}.`}
              markers={buildingMarkers}
              selected={buildingStation === "guide" ? "evidence" : buildingStation}
              onSelect={selectBuildingStation}
              assignmentStatuses={missionComplete ? { work: "Mission done" } : undefined}
            />
          )}

          {/* Always on screen: what the learner's work changed, or how to start measuring it. */}
          <div className="city-status-hud" data-restore="progress">
            <CityImpact savedShift={savedResult} savedAssignments={savedCityOutcomes} missions={impactMissions} inRoom={view === "mission"} dialog={impactDialog} />
          </div>

          {view === "mission" && interior && interiorMission && summary && !interiorPack && (
            <aside className="building-work-dock" role="status">
              {packError ? <button className="button" onClick={() => setRetryPack(n => n + 1)}>Retry opening {summary.title}</button> : <span className="desk-skeleton">Opening the work station…</span>}
            </aside>
          )}
          {view === "mission" && interior && interiorMission && (!summary || interiorPack) && !frontOfficeOpen && !missionDeskOpen && <aside className="building-work-dock" aria-label="Inside the building">
            <div className="building-arrival">
              <header><h2>{interior.room}</h2>{missionComplete && <span>Outcome saved</span>}</header>
              <p className="building-first-action" data-saved={!!localOutcome || undefined}>{interiorPack
                ? `${interiorPack.title}. ${heldMissions.has(interiorPack.missionId) ? `Your rules held the ${interiorPack.day.name.toLowerCase()}; today's mission keeps the skills fresh.` : stageAhead ? `Stage ${stageAhead.number} of 3 is next: ${stageAhead.name.charAt(0).toLowerCase()}${stageAhead.name.slice(1)}.` : "Today's mission picks up where you left off."}`
                : localOutcome ?? <Glossed text={roomFirstAction(interiorMission.id, interior.interviews[0].opening)} track={interiorMission.track} />}</p>
            </div>
            {/* One way forward: the station. The briefing, guide practice and the school shift are quiet extras. */}
            <div className="building-station-controls">
              <button type="button" className="button button-primary" aria-haspopup="dialog" onClick={() => selectBuildingStation("work")}>
                {interiorPack ? stageAhead ? `Continue: ${stageAhead.name}` : (interiorPack.scene.shape === "night" ? "Open the war-room wall" : interiorPack.scene.shape === "map" ? "Open the map table" : interiorPack.scene.shape === "crib" ? "Open the tool wall" : interiorPack.scene.shape === "wall" ? "Open the exhibit wall" : interiorPack.scene.shape === "shelf" ? "Open the shop's shelf" : interiorPack.scene.shape === "lanes" ? "Open the closing lanes" : interiorPack.scene.shape === "pipeline" ? "Open the booking pipeline" : missionDesks[interiorPack.scene.shape ?? ""]?.open ?? "Open today's mission") : <>{missionComplete ? "Return to" : workStarted ? "Continue at" : "Go to"} {stationPlace(interiorMission.id)}</>}<ArrowRight size={16} aria-hidden="true" />
              </button>
              <div className="building-extras">
                {interiorPack
                  ? <button type="button" className="button button-text" aria-haspopup="dialog" onClick={() => { setBriefingReplay(true); selectBuildingStation("work"); }}>
                    {heardBriefings(interiorPack.id).has((missionStages && stageNow(missionStages)) ?? "hand") ? "Hear the briefing again" : "Hear the briefing"}
                  </button>
                  : <button type="button" className="button button-text" aria-haspopup="dialog" onClick={() => selectBuildingStation("briefing")}>
                    {missionBriefed(interiorMission, caseRecord) ? "Hear the briefing again" : "Hear the briefing"}
                  </button>}
                {guideCases.length > 0 && <button type="button" className="button button-text" aria-haspopup="dialog"
                  onClick={() => selectBuildingStation("guide")}>Exam guide practice</button>}
                {inSchoolRoom && <button type="button" className="button button-text" onClick={openFrontOffice}>Today's front office mission</button>}
              </div>
            </div>
          </aside>}
          {inSchoolRoom && frontOfficeOpen && <FrontOfficeShift key={remoteRevision["front-office"]} onClose={closeFrontOffice} onScene={setSchoolScene} />}
          {interiorPack && missionDeskOpen && briefingScope && <BriefingProvider value={briefingScope}><ResumeQuestions pack={interiorPack} key={interiorPack.id + ":" + (remoteRevision[interiorPack.id] ?? 0)}>{(() => {
            // Each building plays its mission its own way: Northline's migration as a night on the war-room wall, the
            // branch library's search on the map table, the repair shop's tools on the pegboards, Central Library's captions
            // on the exhibit wall, the printworks' cards on the shop's shelf, Market Hall's slips down the lanes,
            // the community center's bookings through the pipeline; the rest at a desk.
            const props = {
              onClose: () => setMissionDeskOpen(false), onScene: setMissionScene, currentGuide,
              onHeld: () => setHeldMissions((current) => new Set([...current, interiorPack.missionId])),
              progress: (bridge: ReactNode | null, skills?: ReactNode) => <ModuleProgressCard skills={skills} completed={missionPreparationSteps(missionComplete, missionRecord)} steps={missionSteps(interiorPack.day.name)}
                pathway="pathway" onOpen={openCertification} stages={interiorPack.guide && missionStages ? ([["hand", 0], ["setup", 1], ["bigDay", 2]] as const).map(([key, index]) => ({ name: interiorPack.guide![key].name, done: missionStages[index] })) : undefined}>{bridge}</ModuleProgressCard>,
            };
            switch (interiorPack.scene.shape) {
              case "night": return <NightDesk {...props} />;
              case "map": return <CommandMapDesk {...props} />;
              case "crib": return <ToolCribDesk {...props} />;
              case "wall": return <EvidenceWallDesk {...props} />;
              case "shelf": return <FileShelfDesk {...props} />;
              case "lanes": return <MarketLanesDesk {...props} />;
              case "pipeline": return <BookingPipelineDesk {...props} />;
              default: {
                const registered = missionDesks[interiorPack.scene.shape ?? ""];
                return registered ? <registered.Desk key={interiorPack.id} {...props} /> : <MissionDesk key={interiorPack.id} pack={interiorPack} {...props} />;
              }
            }
          })()}</ResumeQuestions></BriefingProvider>}

          {datePrompt && selectedCertification && <ExamDatePrompt track={selectedCertification} person={starterPerson}
            onClose={() => setDatePrompt(false)} onDismiss={() => today?.dismissDate()} />}
          {view === "depot" && shiftOpen && <DispatchDesk key={remoteRevision.dispatch} onClose={() => setShiftOpen(false)} onWorkload={setShiftHours} onScene={setShiftScene}
            onPeakHeld={recordPeak}
            progress={(bridge) => <ModuleProgressCard completed={dispatchPreparationSteps(certification.progress, shiftComplete)} steps={dispatchSteps}
              pathway="pathway" onOpen={openCertification}>{bridge}</ModuleProgressCard>} />}
          {showWelcome && (
            <CityWelcome ready={loaded} onStart={tryCase}
              onVisit={(place, track) => selectPlace(place, true, track)}
              onExplore={() => {
                setWelcomeDismissed(true);
                requestAnimationFrame(() => document.getElementById("places-toggle")?.focus());
              }}
              onChooseExam={() => openJournal(false)} />
          )}
          {view === "city" && loaded && selectedCertification && !inspecting && (
            !showResume && today && today.items.length > 0 ? <section className="city-next-assignment city-today" aria-label="Today’s work">
              <div id="city-next-assignment" tabIndex={-1}>
                <TodayWork view={today} compact heading={resume ? "Resume mission" : "Today’s work"} onAction={startTodayItem} />
              </div>
            </section> : <section className="city-next-assignment" aria-label="Next mission">
              <button id="city-next-assignment" className="quest-hud" type="button" aria-haspopup={nextMission ? undefined : "dialog"}
                onClick={() => nextMission ? openMission(nextMission) : openJournal(false)}>
                <span className="quest-hud-copy">
                  <span className="small-label">{resume ? "Resume mission" : nextMission ? "Next mission" : selectedCertification.code}</span>
                  <strong>{nextMission?.title ?? "Review your missions"}</strong>
                  <span className="quest-hud-place">{nextPlace && `${nextPlace.name} · `}<span className="quest-hud-progress">{missions.filter((mission) => missionCompleted(mission, records, legacy)).length} of {missions.length} done</span></span>
                </span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </section>
          )}
          {view !== "mission" && (
            <div className="inspection-panel" id="city-inspection-panel" hidden={!inspecting}>
              <button className="icon-button panel-close" type="button" aria-label="Close inspection" onClick={closeInspector}>
                <X size={19} aria-hidden="true" />
              </button>
              {inspecting && (view === "city"
                ? <CityInspector key={selectedPlace ?? district} selected={selectedPlace} district={district} onSelect={selectPlace}
                    onMission={mission => previewTrack ? tryCase(previewTrack, mission) : openMission(mission)}
                    onTalk={setPlaceVisit} onDistrict={openDistrictMenu} missions={previewMissions} available={available} records={records} legacy={legacy} />
                : <DepotInspector selected={station} onSelect={selectStation} onShift={openShift} lookupRepaired={shiftComplete} />)}
            </div>
          )}
      </main>


      <CityCertificationDialog dialog={certificationMenu} selected={sampling ? null : selectedCertification} onSelect={chooseTrack} />
      {setupTrack && <FirstRunSetup key={setupTrack.id} track={setupTrack} caseTitle={selectedCertification?.id === setupTrack.id ? nextMission?.title : undefined}
        onGuide={(version) => pinGuide(setupTrack, version === decemberVersion)}
        onFirstCase={() => {
          setSetupTrack(null);
          if (nextMission) openMission(nextMission, setupTrack);
          else openJournal(false);
        }}
        onClose={() => {
          setSetupTrack(null);
          requestAnimationFrame(() => document.getElementById("city-next-assignment")?.focus());
        }} />}
      {selectedCertification && <MissionJournal dialog={journal} track={selectedCertification} records={records} legacy={legacy}
        nextId={nextMission?.id} resume={!!resume} sampling={sampling} today={today}
        onToday={item => { journal.current?.close(); startTodayItem(item); }}
        onImpact={() => impactDialog.current?.showModal()}
        progress={journalProgress} onToggleProgress={() => setJournalProgress((current) => !current)} currentGuide={currentGuide} requestedMission={requestedMission} onMission={openMission} onStudy={(mission, page) => openMission(mission, selectedCertification, false, page)}
        dispatchDueAt={certification.progress.followup ? null : certification.dueAt ?? (certification.progress.first ? followupAt(certification.progress.first) : null)}
        onChangeTrack={() => {
          journal.current?.close();
          certificationMenu.current?.showModal();
        }} />}
      {view === "mission" && interior && buildingStation && interiorMission && !taskConversationOpen && (buildingStation !== "work" || workId || exercise || interiorLab) &&
        <BuildingAssignmentDialog key={`${interiorMission.id}:${buildingStation}`} mission={interiorMission} id={workId} experience={interior} caseFiles={activeCase?.cases}
          station={buildingStation} dialog={buildingDialog} record={records[interiorMission.id]} onChange={refreshPortfolio} moduleProgress={moduleProgress} objective={guideObjective}
          onRoomReplay={(replay, preview) => setRoomReplay({ replay, preview })} onLabResult={setLabResult}
          onClose={() => {
            setRoomReplay((latest) => latest ? { ...latest, preview: null } : null);
            if (buildingStation === "guide") replaceMissionLocation(interiorMission, undefined, sampling);
            if (openPriorReplay.current) {
              openPriorReplay.current = false;
              setBuildingStation("work");
              setTaskConversationOpen(true);
              return;
            }
            restoreStationFocus.current = !savedBuildingOutcome.current;
            setBuildingStation(null);
            if (savedBuildingOutcome.current) {
              savedBuildingOutcome.current = false;
              openCertification("pathway");
            }
          }}
          onLegacyReplay={exercise && (caseRecord?.choices || caseRecord?.draft || activeSave) ? () => {
            openPriorReplay.current = true;
            buildingDialog.current?.close();
          } : undefined}
          onWork={() => selectBuildingStation("work")}
          onSaved={() => {
            recordPracticeMilestone("completed", interiorMission.track, "city");
            savedBuildingOutcome.current = true;
            buildingDialog.current?.close();
          }} />}
      {taskConversationOpen && activeMission?.kind === "workbench" && <MissionWorkbench key={`workbench:${activeMission.id}`} mission={activeMission} record={records[activeMission.id]}
        dialog={missionDialog} enterWork={buildingStation === "work"} onChange={refreshPortfolio} onTaskSaved={() => {
          recordPracticeMilestone("completed", activeMission.track, "city");
          savedLegacyOutcome.current = true;
          missionDialog.current?.close();
        }}
        onClose={returnToMissionPathway} moduleProgress={moduleProgress} />}
      {taskConversationOpen && cityAssignment && activeCase && activePlace && isCityAssignment(cityAssignment.id) &&
        <CityAssignmentDialog key={`city-assignment:${cityAssignment.id}`} dialog={cityAssignmentDialog} assignment={activeCase}
          mission={interiorMission!} enterWork={buildingStation === "work"} record={records[interiorMission!.id]} experience={missionExperiences[interiorMission!.id]!}
          person={activePlace.person} role={activePlace.role} savedChoices={activeSave?.choices ?? null} complete={!!completedAssignments[cityAssignment.id]}
          onClose={returnToMissionPathway} onCheck={refreshPortfolio} onComplete={(choices) => completeCityAssignment(cityAssignment, choices)}
          onTaskSaved={() => {
            recordPracticeMilestone("completed", cityAssignment.id, "city");
            savedLegacyOutcome.current = true;
            cityAssignmentDialog.current?.close();
          }} moduleProgress={moduleProgress} />}
      {visitorPlace && <PlaceConversation key={visitorPlace.id} dialog={visitDialog} place={visitorPlace}
        library={visitorPlace.id === "olive-library" ? {
          complete: libraryComplete,
          // Starting Nolan's case changes the learner's active exam, so the button says so rather than switching silently.
          action: libraryComplete ? "View Central Library" : selectedCertification?.id === libraryTrack.id ? referenceDesk.title
            : `Try it: switches your exam from ${selectedCertification?.code ?? "none"} to ${libraryTrack.code}`,
          onContinue: () => {
            if (libraryComplete) selectPlace("olive-library");
            else openMission(referenceDesk, libraryTrack, true);
          },
        } : undefined}
        onClose={() => setPlaceVisit(null)} />}
      {certificationPage && <CertificationDialog dialog={certificationDialog} page={certificationPage} progress={certification.progress} currentGuide={currentGuide}
        shiftComplete={shiftComplete} sessionOnly={certification.sessionOnly} mission={certificationMission}
        startStudy={certification.startStudy} studyPending={certification.studyPending}
        studyError={certification.studyError} retryStudy={certification.retryStudy} studyDueAt={certification.dueAt}
        browserStudy={certification.browserStudy}
        missionRecord={missionRecord} missionComplete={missionComplete}
        onMissionChange={refreshPortfolio} onMissionStart={() => {
          certificationDialog.current?.close();
          if (buildingDialog.current?.open || missionDialog.current?.open || cityAssignmentDialog.current?.open) return;
          requestAnimationFrame(() => selectBuildingStation("work"));
        }} onNavigate={openCertification}
        onClose={() => setCertificationPage(null)} onDispatch={() => {
          certificationDialog.current?.close();
          enterDepot();
          openShift();
        }} onLens={openLens}
        onDispatchDebrief={() => certification.update({ kind: "debrief" })}
        onSubmit={async (stage, answers) => {
          const error = await certification.update({ kind: "submit", stage, answers });
          if (!error) refreshPortfolio();
          return error;
        }} />}
      <ExamLens key={`lens:${certificationMission?.id ?? "dispatch"}`} dialog={examLens} question={lensQuestion}
        onPractice={() => {
          if (certificationMission && lensQuestion) void recordMissionLens(certificationMission, lensQuestion.id, true).then(refreshPortfolio);
          else void certification.update({ kind: "practice" });
        }} />
    </div>
  );
}
