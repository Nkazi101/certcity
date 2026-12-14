"use client";

import { createContext } from "react";

/**
 * Set by the city around the open desk: which mission it is (so a briefing heard once doesn't open by itself again), and
 * whether the building's entry bar asked to hear the briefing (the open stage's briefing then opens straight away).
 */
export const BriefingScope = createContext<{ packId: string; replay: boolean; onReplayed: () => void } | null>(null);
export const BriefingProvider = BriefingScope.Provider;
