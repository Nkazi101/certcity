// A practice run's words, the same at every desk. A practice day is a real run (its recap and skill list still show
// what was got right: lib/shifts/engine.ts keeps its `played` kinds), but it never moves the review schedule or the
// streak. So the copy says exactly that, rather than "doesn't count", which the recap then contradicts.
// `unit` is what the desk calls its run when that isn't a day ("night", "evening", "hearing", "close").

/** The button that starts a practice run once today's counted one is done. */
export function practiceLabel(unit = "day") {
  return `Practice ${unit} (off the schedule)`;
}

/** The brief person's line once today's work is done: the desk's own first clause ("That's today's tray done."), then
 *  what a practice run does and doesn't change. Apostrophes are set as typographic ones so the two halves match. */
export function practiceDayLine(done: string, unit = "day") {
  return `${done.replace(/'/g, "’")} A practice ${unit} won’t move your schedule or streak, but it still shows what you got right.`;
}
