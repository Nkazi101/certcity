import dynamic from "next/dynamic";
// The desks of building missions registered by shape (lib/missions/packs/*: scene.shape), with the dock button that opens
// each. The CCAR-F desks (night, map, crib, wall, shelf, lanes, pipeline) are wired in components/certcity.tsx directly;
// their rooms are registered with the rest in lib/scene/mission-rooms.ts.
import type { ComponentType, ReactNode } from "react";
import type { RoomReaction } from "../../lib/scene/room-reactions";
const LightTableDesk = dynamic(() => import("../light-table-desk").then(m => m.LightTableDesk), { ssr: false });
const TillDesk = dynamic(() => import("../till-desk").then(m => m.TillDesk), { ssr: false });
const SeatsDesk = dynamic(() => import("../seats-desk").then(m => m.SeatsDesk), { ssr: false });
const RaceDesk = dynamic(() => import("../race-desk").then(m => m.RaceDesk), { ssr: false });
const ConsoleDesk = dynamic(() => import("../console-desk").then(m => m.ConsoleDesk), { ssr: false });
const EngineDesk = dynamic(() => import("../engine-desk").then(m => m.EngineDesk), { ssr: false });
const ScalesDesk = dynamic(() => import("../scales-desk").then(m => m.ScalesDesk), { ssr: false });
const FreightDesk = dynamic(() => import("../freight-desk").then(m => m.FreightDesk), { ssr: false });
const KeysDesk = dynamic(() => import("../keys-desk").then(m => m.KeysDesk), { ssr: false });
const TubesDesk = dynamic(() => import("../tubes-desk").then(m => m.TubesDesk), { ssr: false });
const NightWatchDesk = dynamic(() => import("../night-watch-desk").then(m => m.NightWatchDesk), { ssr: false });
const AuditDesk = dynamic(() => import("../audit-desk").then(m => m.AuditDesk), { ssr: false });
const GlasswareDesk = dynamic(() => import("../glassware-desk").then(m => m.GlasswareDesk), { ssr: false });
const HandoverBinderDesk = dynamic(() => import("../handover-binder-desk").then(m => m.HandoverBinderDesk), { ssr: false });
const CatalogDesk = dynamic(() => import("../catalog-desk").then(m => m.CatalogDesk), { ssr: false });
const HearingDesk = dynamic(() => import("../hearing-desk").then(m => m.HearingDesk), { ssr: false });
const BreakerPanelDesk = dynamic(() => import("../breaker-panel-desk").then(m => m.BreakerPanelDesk), { ssr: false });
const ReleaseYardDesk = dynamic(() => import("../release-yard-desk").then(m => m.ReleaseYardDesk), { ssr: false });
const FormsDesk = dynamic(() => import("../forms-desk").then(m => m.FormsDesk), { ssr: false });
const TickerDesk = dynamic(() => import("../ticker-desk").then(m => m.TickerDesk), { ssr: false });
const FreshChatDesk = dynamic(() => import("../fresh-chat-desk").then(m => m.FreshChatDesk), { ssr: false });
const ScoreboardDesk = dynamic(() => import("../scoreboard-desk").then(m => m.ScoreboardDesk), { ssr: false });
const KitTableDesk = dynamic(() => import("../kit-table-desk").then(m => m.KitTableDesk), { ssr: false });
const RedactionDesk = dynamic(() => import("../redaction-desk").then(m => m.RedactionDesk), { ssr: false });
const RecipeDesk = dynamic(() => import("../recipe-desk").then(m => m.RecipeDesk), { ssr: false });
const EditionsDesk = dynamic(() => import("../editions-desk").then(m => m.EditionsDesk), { ssr: false });

export type MissionDeskProps = {
  onClose: () => void;
  onScene: (scene: RoomReaction | null) => void;
  /** The mission's progress card; `skills` (the exam skills the desk trains, with where you stand) goes at its top. */
  progress?: (bridge: ReactNode | null, skills?: ReactNode) => ReactNode;
  onHeld?: () => void;
  /** The learner is preparing for the exam guide in force from December 7, 2026 (so skill codes follow that guide). */
  currentGuide?: boolean;
};

export const missionDesks: Readonly<Record<string, { Desk: ComponentType<MissionDeskProps>; open: string }>> = {
  editions: { Desk: EditionsDesk, open: "Open the composing bench" },
  recipe: { Desk: RecipeDesk, open: "Open the pass" },
  redaction: { Desk: RedactionDesk, open: "Open the outgoing tray" },
  kit: { Desk: KitTableDesk, open: "Open the prep table" },
  scoreboard: { Desk: ScoreboardDesk, open: "Open the pilot scoreboard" },
  freshchat: { Desk: FreshChatDesk, open: "Open the test bench" },
  ticker: { Desk: TickerDesk, open: "Open the ticker" },
  forms: { Desk: FormsDesk, open: "Open the drafting table" },
  railyard: { Desk: ReleaseYardDesk, open: "Open the rail yard" },
  breakers: { Desk: BreakerPanelDesk, open: "Open the breaker panel" },
  hearing: { Desk: HearingDesk, open: "Open the hearing" },
  catalog: { Desk: CatalogDesk, open: "Open the cutting table" },
  binder: { Desk: HandoverBinderDesk, open: "Open the handover desk" },
  glassware: { Desk: GlasswareDesk, open: "Open the lab bench" },
  audit: { Desk: AuditDesk, open: "Open the control floor" },
  watch: { Desk: NightWatchDesk, open: "Open the floor plan" },
  tubes: { Desk: TubesDesk, open: "Open the tube room" },
  keys: { Desk: KeysDesk, open: "Open the key bench" },
  freight: { Desk: FreightDesk, open: "Open the loading dock" },
  scales: { Desk: ScalesDesk, open: "Open the scales" },
  engine: { Desk: EngineDesk, open: "Open the engine room" },
  console: { Desk: ConsoleDesk, open: "Open the console" },
  race: { Desk: RaceDesk, open: "Open the review table" },
  seats: { Desk: SeatsDesk, open: "Open the seating chart" },
  till: { Desk: TillDesk, open: "Open the adding machine" },
  lighttable: { Desk: LightTableDesk, open: "Open the light table" },
};
