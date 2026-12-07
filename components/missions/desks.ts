// The desks of building missions registered by shape (lib/missions/packs/*: scene.shape), with the dock button that opens
// each. The CCAR-F desks (night, map, crib, wall, shelf, lanes, pipeline) are wired in components/certcity.tsx directly;
// their rooms are registered with the rest in lib/scene/mission-rooms.ts.
import type { ComponentType, ReactNode } from "react";
import type { RoomReaction } from "../../lib/scene/room-reactions";
import { LightTableDesk } from "../light-table-desk";
import { TillDesk } from "../till-desk";
import { SeatsDesk } from "../seats-desk";
import { RaceDesk } from "../race-desk";
import { ConsoleDesk } from "../console-desk";
import { EngineDesk } from "../engine-desk";
import { ScalesDesk } from "../scales-desk";
import { FreightDesk } from "../freight-desk";
import { KeysDesk } from "../keys-desk";
import { TubesDesk } from "../tubes-desk";
import { NightWatchDesk } from "../night-watch-desk";
import { AuditDesk } from "../audit-desk";
import { GlasswareDesk } from "../glassware-desk";
import { HandoverBinderDesk } from "../handover-binder-desk";
import { CatalogDesk } from "../catalog-desk";
import { HearingDesk } from "../hearing-desk";
import { BreakerPanelDesk } from "../breaker-panel-desk";
import { ReleaseYardDesk } from "../release-yard-desk";
import { FormsDesk } from "../forms-desk";
import { TickerDesk } from "../ticker-desk";
import { FreshChatDesk } from "../fresh-chat-desk";
import { ScoreboardDesk } from "../scoreboard-desk";
import { KitTableDesk } from "../kit-table-desk";
import { RedactionDesk } from "../redaction-desk";
import { RecipeDesk } from "../recipe-desk";
import { EditionsDesk } from "../editions-desk";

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
