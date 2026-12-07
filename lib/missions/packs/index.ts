// Every building mission pack, in the order the city lists them. Adding a pack here gives it a daily mission, Claude's
// rules and a big day in its building (components/mission-desk.tsx), and a place in the checks (scripts/check-missions.cjs).
import type { AnyPack } from "../kit";
import { centralLibrary } from "./central-library";
import { printworks } from "./printworks";
import { roomBooking } from "./room-booking";
import { migrationReview } from "./migration-review";
import { repairCounter } from "./repair-counter";
import { archiveSearch } from "./archive-search";
import { marketClose } from "./market-close";
import { marketBulletin } from "./market-bulletin";
import { billingAudit } from "./billing-audit";
import { applicantProtection } from "./applicant-protection";
import { activityKit } from "./activity-kit";
import { noticePilot } from "./notice-pilot";
import { referenceProject } from "./reference-project";
import { proofStream } from "./proof-stream";
import { catalogForms } from "./catalog-forms";
import { releaseYard } from "./release-yard";
import { stadiumBreakers } from "./stadium-breakers";
import { permitHearing } from "./permit-hearing";
import { archiveIndex } from "./archive-index";
import { handoverBinder } from "./handover-binder";
import { evalGlassware } from "./eval-glassware";
import { controlAudit } from "./control-audit";
import { nightWatch } from "./night-watch";
import { permitIntake } from "./permit-intake";
import { tenantKeys } from "./tenant-keys";
import { nightFreight } from "./night-freight";
import { marketScales } from "./market-scales";
import { arenaEngine } from "./arena-engine";
import { fleetConsole } from "./fleet-console";
import { plazaRace } from "./plaza-race";
import { theatreSeats } from "./theatre-seats";
import { supplierLedger } from "./supplier-ledger";
import { enrollmentTable } from "./enrollment-table";

export const missionPacks: readonly AnyPack[] = [centralLibrary, printworks, marketClose, roomBooking, archiveSearch, migrationReview, repairCounter,
  marketBulletin, billingAudit, applicantProtection, activityKit, noticePilot, referenceProject, proofStream, catalogForms, releaseYard, stadiumBreakers, permitHearing, archiveIndex, handoverBinder, evalGlassware, controlAudit, nightWatch, permitIntake, tenantKeys, nightFreight, marketScales, arenaEngine, fleetConsole, plazaRace, theatreSeats, supplierLedger, enrollmentTable] as unknown as AnyPack[];

export const packForMission = (missionId: string | null | undefined) => missionPacks.find((pack) => pack.missionId === missionId);
export const packById = (id: string | null | undefined) => missionPacks.find((pack) => pack.id === id);
