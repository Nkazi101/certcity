// Terms from the trades and the engineering around them that missions use: print shops, archives, kitchens, releases.
// Kept apart from the Claude glossary so exam terms and everyday-work terms can be reviewed separately.
import { entries as batcha } from "./batch-a";
import { entries as batchb } from "./batch-b";
import { entries as batchc } from "./batch-c";
import { entries as batchd } from "./batch-d";
import { entries as batche } from "./batch-e";
import { entries as batchf } from "./batch-f";
import type { GlossaryEntry } from "../types";

export const workEntries: readonly GlossaryEntry[] = [
  ...batcha, ...batchb, ...batchc, ...batchd, ...batche, ...batchf,
];
