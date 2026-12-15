// The exam skills a mission pack trains, built the same way for every desk (first written for the cutting table,
// components/catalog-desk.tsx): each objective with where the learner stands on it, what it means in this mission, the
// lesson's key rule and the mission's own plain rules.
//
// One rule for every chip, tag, list, primer and recap: the guide the learner is preparing for (`currentGuide`) decides,
// and the code, the name and the lesson link all come from that guide. Lessons are written for each track's current guide
// (December 7, 2026 where a track has one, lib/claude/lessons/paths.ts), so a learner on the older guide of a dated track
// sees the older code and name and no lesson link: a link would open a lesson numbered for the other guide.
import { tracks } from "../../lib/claude/blueprints";
import { decemberBlueprint, decemberVersion, examGuideLabel } from "../../lib/claude/december-blueprints";
import { lessonHref, lessonObjectiveFor } from "../../lib/claude/lessons/paths";
import { lessonPreviews } from "../../lib/glossary/claude-lessons";
import type { AnyPack } from "../../lib/missions/kit";
import type { ShiftState } from "../../lib/shifts/engine";
import type { ExamSkill } from "./exam-skills";

export type SkillCopy = {
  /** Pack objective (guide before December 7, 2026) → the same skill's code in the December guide, for tracks that have one.
   *  A code it leaves out falls back to the track's own crosswalk (lib/claude/assessment/december-alignment.ts). */
  december?: Readonly<Record<string, string>>;
  /** Concept → its code in the December guide, consulted before `december`. For an old code that splits across several
   *  December objectives (eval-glassware's 4.2 becomes Dec 4.2, 4.3 and 4.4), where a code-to-code map would misfile. */
  decemberByConcept?: Readonly<Record<string, string>>;
  /** How each kind reads in "to practise it, handle … right". */
  practise?: Readonly<Record<string, string>>;
  /** The rule behind a right move on each kind, in the mission's plain words. */
  rule?: (concept: string) => string | undefined;
};

export function skillKit(pack: AnyPack, copy: SkillCopy, currentGuide: boolean) {
  const track = tracks.find(({ id }) => id === pack.track)!;
  const dated = !!decemberBlueprint(track);
  // The learner's guide decides: December codes whenever they prepare for the December guide of a track that has one.
  const december = currentGuide && dated;
  const byConcept = copy.decemberByConcept;
  /** An older-guide code → its December code (the pack's crosswalk first, then the track's), or undefined. */
  const toDecember = (code: string) => copy.december?.[code] ?? lessonObjectiveFor(track, undefined, code) ?? undefined;
  const shown = (code: string) => december ? toDecember(code) ?? code : code;
  const name = (code: string) => {
    const [domain, index] = code.split(".").map(Number);
    const domains = december ? decemberBlueprint(track)!.domains : track.domains;
    return domains.find(({ id }) => id === domain)?.objectives[index - 1] ?? code;
  };
  // A lesson is linked only when it is numbered in the guide the code comes from: always on a track with one guide, and on
  // a dated track only for December codes. `code` is as shown.
  const lessonFor = (code: string) => !dated || december ? code : undefined;
  // The lesson's key rule (a sentence, no number) is still worth showing on the older guide: it is read through the
  // crosswalk, so it teaches the same skill. `concept`, when given, lets the concept crosswalk pick it.
  const ruleLesson = (code: string, concept?: string) => !dated || december ? code
    : (concept ? byConcept?.[concept] : undefined) ?? toDecember(code);
  const notes = pack.content.conceptNotes as Record<string, { examTerm: string; objective: string }>;
  const concepts = Object.keys(notes);
  const objectiveOf = (concept: string) => (december ? byConcept?.[concept] : undefined) ?? shown(notes[concept]?.objective ?? "");
  // A proof question about one of the pack's concepts follows that concept's code; a general one keeps its own.
  const questionObjective = new Map(pack.content.proofQuestions.map(({ id, concept, objective }) =>
    [id, december && byConcept?.[concept] ? byConcept[concept] : shown(objective)]));
  // Each pack objective as shown: the codes its concepts map to (several, when an old code split), or the code itself.
  const objectives = () => [...new Set(pack.objectives.flatMap((code) => {
    const mapped = concepts.filter((concept) => notes[concept].objective === code).map(objectiveOf);
    return mapped.length ? mapped : [shown(code)];
  }))];
  const label = examGuideLabel(track, december ? decemberVersion : undefined);
  // Said in the card when the learner's guide has no lessons of its own, so a missing link isn't a mystery.
  // One sentence that doesn't contradict a key rule shown above it (the rule is read through the crosswalk).
  const noLesson = dated && !december ? "Lessons are numbered by the December 7, 2026 guide, so this older code has no lesson link." : undefined;

  /** `answeredNow`: the kinds answered so far today at the desk, right or not. Given (stage 1), a skill's key rule is shown
   *  in its chip only once it is among them; left out (the later stages), once the skill has been practised. */
  function skills(saved: ShiftState<string>, rightNow: readonly string[], answeredNow?: readonly string[]): ExamSkill[] {
    const practised = new Set([
      ...Object.entries(saved.concepts).filter(([, record]) => record && record.correct > 0).map(([concept]) => objectiveOf(concept)),
      ...rightNow.map(objectiveOf),
    ]);
    const answered = answeredNow ? new Set(answeredNow.map(objectiveOf)) : practised;
    const right = new Set(saved.shifts.flatMap(({ proof }) => Object.entries(proof).filter(([, ok]) => ok).map(([id]) => questionObjective.get(id) ?? "")));
    return objectives().map((code) => {
      const mine = concepts.filter((concept) => objectiveOf(concept) === code);
      const lesson = lessonFor(code);
      const preview = ruleLesson(code, mine.find((concept) => byConcept?.[concept]));
      return {
        code, name: name(code), practised: practised.has(code), right: right.has(code), answered: answered.has(code), guide: label,
        lesson: lesson ? lessonHref(track, lesson) : undefined, lessonObjective: lesson, track: track.id, noLesson, relatedLesson: !lesson ? preview : undefined,
        here: [...new Set(mine.map((concept) => notes[concept].examTerm.replace(/^./, (letter) => letter.toLowerCase())))],
        rule: preview ? lessonPreviews[pack.track]?.[preview]?.[1].replace(/`([^`]+)`/g, "$1") : undefined,
        practise: copy.practise ? [...new Set(mine.map((concept) => copy.practise![concept]).filter(Boolean))].join(" or ") || undefined : undefined,
        plain: copy.rule ? mine.map((concept) => copy.rule!(concept)).filter((line): line is string => !!line) : undefined,
      };
    });
  }
  /** The tag under a result: the skill this move used, with its lesson (from the same guide as the code). */
  function tag(concept: string) {
    const code = objectiveOf(concept);
    const lesson = lessonFor(code);
    return { code, name: name(code), here: notes[concept]?.examTerm, lesson: lesson ? lessonHref(track, lesson) : undefined, track: track.id, lessonObjective: lesson };
  }
  /** A pack objective (as the pack numbers it) as the learner's guide shows it, with its name. */
  const objective = (code: string) => ({ code: shown(code), name: name(shown(code)) });
  return { skills, tag, objective, objectiveOf, objectives, firstDay: () => new Set(pack.content.unlockOrder[0].map((concept: string) => objectiveOf(concept))) };
}
