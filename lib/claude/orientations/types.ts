/**
 * What a newcomer needs before any task: the place, what Claude does there, their own role, and the goal. Plain words
 * only; anything that is not everyday language is either avoided or listed in `terms` and defined in the glossary.
 */
export type Orientation = {
  /** 15–40 words. Who runs this place and what it does, what Claude does there, what you are here to do. Never the answer. */
  text: string;
  /**
   * Every term in this mission's learner-facing text (briefing, station, steps, facts, choices) that a capable adult new to
   * software and to this trade would not know. Each must be defined by the glossary (scripts/check-orientation.cjs).
   */
  terms: readonly string[];
};
