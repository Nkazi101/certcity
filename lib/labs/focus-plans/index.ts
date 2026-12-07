// Focus plans by lab id. A lab with a plan opens as a focused bench (components/academy/focused-bench.tsx).
import type { FocusPlan } from "../focus";
import { plan as permitAgent } from "./permit-agent";
import { plan as vendorBatchApi } from "./vendor-batch-api";
import { plan as communityHandoff } from "./community-handoff";
import { plan as repairShopTools } from "./repair-shop-tools";
import { plan as printworksCi } from "./printworks-ci";
import { plan as enrollmentReplies } from "./enrollment-replies";
import { plan as supplierInvoices } from "./supplier-invoices";
import { plan as libraryWorkers } from "./library-workers";
import { plan as repairDeskSafety } from "./repair-desk-safety";
import { plan as developerRelease } from "./developer-release";
import { plan as librarySearch } from "./library-search";
import { plan as printworksRules } from "./printworks-rules";
import { plan as archiveCoordination } from "./archive-coordination";
import { plan as releaseReview } from "./release-review";
import { plan as marketBulletin } from "./market-bulletin";
import { plan as communityPolicy } from "./community-policy";
import { plan as schoolNoticePilot } from "./school-notice-pilot";
import { plan as kitchenBillingAudit } from "./kitchen-billing-audit";
import { plan as professionalEvalGate } from "./professional-eval-gate";
import { plan as tenantTools } from "./tenant-tools";
import { plan as marketScale } from "./market-scale";
import { plan as communityControls } from "./community-controls";
import { plan as regionalOperations } from "./regional-operations";
import { plan as publicPermitDiscovery } from "./public-permit-discovery";
import { plan as stadiumFallbacks } from "./stadium-fallbacks";

const plans: Readonly<Record<string, FocusPlan>> = {
  "permit-agent": permitAgent,
  "vendor-batch-api": vendorBatchApi,
  "community-handoff": communityHandoff,
  "repair-shop-tools": repairShopTools,
  "printworks-ci": printworksCi,
  "enrollment-replies": enrollmentReplies,
  "supplier-invoices": supplierInvoices,
  "library-workers": libraryWorkers,
  "repair-desk-safety": repairDeskSafety,
  "developer-release": developerRelease,
  "library-search": librarySearch,
  "printworks-rules": printworksRules,
  "archive-coordination": archiveCoordination,
  "release-review": releaseReview,
  "market-bulletin": marketBulletin,
  "community-policy": communityPolicy,
  "school-notice-pilot": schoolNoticePilot,
  "kitchen-billing-audit": kitchenBillingAudit,
  "professional-eval-gate": professionalEvalGate,
  "tenant-tools": tenantTools,
  "market-scale": marketScale,
  "community-controls": communityControls,
  "regional-operations": regionalOperations,
  "public-permit-discovery": publicPermitDiscovery,
  "stadium-fallbacks": stadiumFallbacks,
};

/** The plan for a lab, once it has steps. */
export function focusPlanFor(labId: string): FocusPlan | undefined {
  return Object.hasOwn(plans, labId) && plans[labId].steps.length ? plans[labId] : undefined;
}
