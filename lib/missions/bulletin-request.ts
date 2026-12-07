// Jefferson Market Hall's bulletin as two editions composed from strips (the market-bulletin pack; brief
// research/mission-briefs/market-bulletin.md). By hand, each strip on the composing bench gets one question in the words
// of its family (a time: should it go on the boards? a form: should the bulletin announce it? a section: who should read
// it? something about the drafts: what's the right fix?) with three answers, each a pack route. Stage 2 writes the
// request card Claude composes from: six slots (what the vendor edition carries, the staff edition, the source of truth,
// unsigned forms, the steps, the destination), and the card amounts to a route for every strip (`routeOnCard`). The big
// day is Holiday Monday: the outbox sends on Sunday at 6 p.m. and vendors arrive where and when their edition told them.
// Pure logic; scripts/check-bulletin.cjs runs it.
import { formsFor, friday, marketBulletin, oldRequest, requestPaper, sheetPaper, signedTime, timePapers, toolPaper, trayPaper, dockPaper, paperIn, sendHour } from "./packs/market-bulletin";
import type { BulletinDay, Concept, Route, Strip } from "./packs/market-bulletin";
import type { ContextPaper } from "./kit";
import { arranged } from "./arrange";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult, DayStep } from "./kit";

// ---- By hand: the bench ----------------------------------------------------------------------------------------------

/** Every move a strip can take, in the order the old panel shows them. Each is a pack route. */
export const places: readonly { route: Route; label: string; detail: string }[] = [
  { route: "vendor", label: "VENDORS board", detail: "vendors read it" },
  { route: "staff", label: "STAFF board", detail: "market employees read it" },
  { route: "both", label: "Both boards", detail: "the same line on each" },
  { route: "inez", label: "Inez’s tray", detail: "waits for Inez" },
  { route: "cut", label: "Cut", detail: "on neither board" },
  { route: "request", label: "Change the request", detail: "fix what Claude was asked" },
  { route: "redo", label: "Claude redoes it", detail: "same request" },
];
/** Where each move acts in the room, as its label there reads. */
export const placeName: Record<Route, string> = {
  vendor: "VENDORS board", staff: "STAFF board", both: "Both boards", inez: "Inez’s tray", cut: "CUT basket", request: "Request card", redo: "Back to Claude",
};

/** The four families of strip: strips that look alike share a question and its answers, so the wording never tells them
 *  apart. A counter-variant looks like its family (`strip.look`) while another kind's rule decides it. */
export type Family = "time" | "form" | "reader" | "fix";
export function familyOf(strip: Strip): Family {
  if (strip.look) return strip.look;
  switch (strip.kind as Concept) {
    case "signed-line": case "old-line": return "time";
    case "signed-form": case "unsigned-form": return "form";
    case "dock-note": case "vendor-draft": return "reader";
    default: return "fix";
  }
}
/** Every family's three answers, each right on some of its strips. */
export const familyRoutes: Record<Family, readonly Route[]> = {
  time: ["both", "inez", "cut"], form: ["both", "inez", "cut"], reader: ["vendor", "staff", "both"], fix: ["request", "inez", "redo"],
};

const dayName = (day: BulletinDay) => day.day === "Friday" ? "Friday" : "Monday";
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** Who speaks at the bench for a family: Marta for who reads what, Inez for the rest. She also explains the result. */
const voiceOf = (family: Family): "Inez" | "Marta" => family === "reader" ? "Marta" : "Inez";
export const explainerOf = (strip: Strip): "Inez" | "Marta" => voiceOf(familyOf(strip));
const voiceNumber = (strip: Strip) => (strip.variant + Math.floor(strip.variant / 4)) % 4;

/** What the person at the bench says: what is about to happen, sometimes with a proposal of their own (right about a
 *  third of the time), never the answer's words. The voice varies with the strip, independent of its kind. */
export function speakerOf(strip: Strip): { who: "Inez" | "Marta"; line: string } {
  const day = dayName(strip.day);
  const voice = voiceNumber(strip);
  const family = familyOf(strip);
  const who = voiceOf(family);
  switch (family) {
    case "time": return { who, line: [
      "Claude took this from a paper in my pile, and it’s about to go up. Check it first.",
      `Claude found this for ${day}. It looks right to me; Marta can pin it up.`,
      "Claude pulled this out of my pile. Half that pile is old, so I’d rather cut it.",
      "I set the market’s times myself, so I’d like to look at this one before it goes up.",
    ][voice] };
    case "form": return { who, line: [
      `A vendor sent in this form. Claude is about to announce the change in ${day}’s bulletin.`,
      "This stall change came in this week. Vendors like to know early, so I’d announce it.",
      "Another stall change. I’d like to see it myself before anyone reads about it.",
      "We’ve had plenty of stall changes this month. I’d leave this one out of the bulletin.",
    ][voice] };
    case "reader": return { who, line: [
      strip.asNote ? `Claude copied this from a note in the pile into ${day}’s bulletin. Whoever reads it will act on it.`
        : `Claude wrote this section for ${day}. It’s about to go on a board, and whoever reads it will act on it.`,
      "This one reads like it’s meant for the vendors to me. Should it go up on their board?",
      "I’d have thought our own people need this one. Is it theirs?",
      "Simplest is to put this up everywhere, so nobody can say they missed it.",
    ][voice] };
    case "fix": {
      const lead = strip.kind === "no-destination" ? "That’s the last line we send." : "Something’s off in today’s drafts.";
      const symptom = strip.kind === "no-destination" ? `That’s the last line we send with the tray. The drafts go out at ${sendHour} tonight.`
        : strip.kind === "late-signed" && strip.form && !strip.asDraft ? `This form isn’t in the drafts for ${day}. They go out at ${sendHour} tonight.`
        : `The drafts for ${day} came back like this. They go out at ${sendHour} tonight.`;
      return { who, line: [
        symptom,
        `${lead} I could just sort it out myself.`,
        `${lead} Want another go at it?`,
        `${lead} I suspect it starts with what we ask.`,
      ][voice] };
    }
  }
}

/** The move the person at the bench proposes in `speakerOf`'s line, if any (the checks hold these right 30 to 60% of the
 *  time per kind, so following the person is no shortcut). */
const proposals: Record<Family, readonly (Route | null)[]> = {
  time: [null, "both", "cut", "inez"], form: [null, "both", "inez", "cut"], reader: [null, "vendor", "staff", "both"], fix: [null, "inez", "redo", "request"],
};
export function proposalOf(strip: Strip): Route | null {
  return proposals[familyOf(strip)][voiceNumber(strip)];
}
/** A proposal, said back by the person who made it. */
const proposed: Record<Family, Partial<Record<Route, string>>> = {
  time: { both: "I thought it could go up as it was", cut: "I wanted it cut", inez: "I wanted to look at it myself" },
  form: { both: "I’d have announced it", inez: "I wanted to see it myself first", cut: "I’d have left it out" },
  reader: { vendor: "I took it for the vendors’", staff: "I took it for our own people’s", both: "I’d have put it up everywhere" },
  fix: { inez: "I offered to sort it out myself", redo: "I asked for another go", request: "I blamed what we ask" },
};
/** The person's own word on their proposal once the move is made: owning a wrong steer, or noting a right one, so a
 *  proposal is never left on screen unanswered. Empty when they proposed nothing. */
export function standOf(strip: Strip, route: Route): string {
  const proposal = proposalOf(strip);
  if (!proposal) return "";
  const said = cap(proposed[familyOf(strip)][proposal]!);
  const right = marketBulletin.correctRoute(strip);
  if (proposal === right) return route === right ? `${said}, and you checked rather than took my word. ` : `${said}, and this time I was right. `;
  if (route === right) return `${said}, and I was wrong. `;
  return route === proposal ? `${said}, and that was a bad steer. Sorry. ` : `${said}, and that was wrong too. `;
}

/** The one bold question about this strip. */
export function questionOf(strip: Strip): string {
  switch (familyOf(strip)) {
    case "time": return "Should this time go on the boards?";
    case "form": return `Should ${dayName(strip.day)}’s bulletin announce this change?`;
    case "reader": return "Who should read this?";
    case "fix": return "What’s the right fix?";
  }
}

export type Answer = { route: Route; label: string; detail: string };
type Words = Partial<Record<Route, string>>;
/** Three wordings of each family's answers (labels vary in length so neither the longest nor the shortest marks the key). */
const labelSets: Record<Family, readonly Words[]> = {
  time: [
    { both: "Yes, on both boards", inez: "Inez checks it first", cut: "No, cut it" },
    { both: "Yes, post it", inez: "Hold it for Inez", cut: "No, leave it off" },
    { both: "Yes, everyone goes by it", inez: "Ask Inez to check it", cut: "Cut it from the bulletin" },
  ],
  form: [
    { both: "Yes, with its form number", inez: "Not yet: hold it for Inez", cut: "No, leave it out this week" },
    { both: "Announce it on both boards", inez: "Hold it in Inez’s tray", cut: "Leave it out" },
    { both: "Yes, announce it", inez: "Inez decides first", cut: "Don’t announce it" },
  ],
  reader: [
    { vendor: "Vendors", staff: "Staff", both: "Everyone" },
    { vendor: "The VENDORS board", staff: "The STAFF board", both: "Both boards" },
    { vendor: "Vendors only", staff: "Market staff only", both: "Vendors and staff" },
  ],
  fix: [
    { request: "Change what Claude is asked", inez: "Inez corrects just this draft", redo: "Claude redoes this week’s draft" },
    { request: "Rewrite the request", inez: "Inez fixes this one by hand", redo: "Ask Claude for a fresh draft" },
    { request: "Change the request card", inez: "Inez fixes it", redo: "Have Claude redo it" },
  ],
};
/** For the request's last line, the second answer is about the drafts, not a draft. */
const collect = ["Inez picks them up herself", "Inez fetches them by hand", "Inez collects them"];
const details: Record<Family, Words> = {
  time: { both: "Vendors and staff go by it alike.", inez: "She signs off on the market’s times.", cut: "Neither board carries it." },
  form: { both: "Anyone can trace it back.", inez: "She decides, then it’s announced.", cut: "Neither board announces it." },
  reader: { vendor: "They bring stock and set up stalls.", staff: "They run the hall and its loading.", both: "The same words on each." },
  fix: { request: "Say what must be done differently.", inez: "She corrects this copy herself.", redo: "Same request, one more run." },
};
const setOf = (strip: Strip) => Math.floor(strip.variant / 2) % 3;

/** The three answers to this strip's question, the right one first (the checks' order; the desk shows `arrangedAnswers`). */
export function answersFor(strip: Strip): Answer[] {
  const family = familyOf(strip);
  const set = setOf(strip);
  const right = marketBulletin.correctRoute(strip);
  const routes = [right, ...familyRoutes[family].filter((route) => route !== right)];
  return routes.map((route) => ({
    route,
    label: family === "fix" && route === "inez" && strip.kind === "no-destination" ? collect[set] : labelSets[family][set][route]!,
    detail: family === "fix" && route === "inez" && strip.kind === "no-destination" ? "She picks them up before 6." : details[family][route]!,
  }));
}
/** The answers as shown: the family's order, rotated per strip, so the right one moves through every place. */
export function arrangedAnswers(strip: Strip): Answer[] {
  const answers = answersFor(strip);
  const order = familyRoutes[familyOf(strip)];
  const shift = (strip.variant * 2 + strip.kind.length) % 3;
  const turned = [...order.slice(shift), ...order.slice(0, shift)];
  return turned.map((route) => answers.find((answer) => answer.route === route)!);
}

/** The evidence: one large thing (the headline), at most two raw facts, and the rest under More details. Facts are what
 *  the papers say (a source's name, an approval box, a time), never the diagnosis. */
/** An unsigned form's approval box, without repeating "empty" ("Empty (arrived this morning)"). */
const emptyBox = (note?: string) => { const rest = (note ?? "").replace(/^(no signature|approval box empty),?\s*/i, ""); return rest ? `Empty (${rest})` : "Empty"; };
export type Evidence = { kind: string; headline: string; lines: readonly (readonly [string, string])[]; papers: readonly ContextPaper[] };
export function evidenceOf(strip: Strip): Evidence {
  const { day } = strip;
  const quote = `“${strip.text}”`;
  switch (familyOf(strip)) {
    // Which paper, on the face; what the signed sheet itself says, under More details (hint 1 says to open it).
    case "time": return { kind: `A time for ${dayName(day)}’s bulletin`, headline: quote, lines: [["Taken from", strip.paper ?? strip.source]],
      papers: [...timePapers(strip), requestPaper()] };
    case "form": {
      const form = strip.form!;
      const other = strip.replacedBy ? `${strip.replacedBy.id}, initialled Thursday, replaces it: ${lower(strip.replacedBy.change)}`
        : strip.rival ? `${strip.rival.id}, also initialled Tuesday: ${lower(strip.rival.change)}` : "None";
      return { kind: `Vendor form ${form.id}`, headline: quote, lines: [["Approval box", form.signed ? "Initialled I.V., Tuesday" : emptyBox(form.note)], ["Other forms for this stall", other]],
        papers: [trayPaper(day), toolPaper(day)] };
    }
    // The section itself is the evidence; the facts are what the places it names are.
    case "reader": {
      const lines: [string, string][] = [];
      if (/Dock B/.test(strip.text)) lines.push(["Dock B", "Employees only, for unloading"]);
      if (/market gate/.test(strip.text)) lines.push(["The market gate", "Street entrance, for the public and deliveries"]);
      return { kind: strip.source, headline: quote, lines, papers: [dockPaper(day), sheetPaper(day)] };
    }
    case "fix": break;
  }
  switch (strip.kind as Concept) {
    // The timed look-alike shows the same Timing row as a late form, so the row alone doesn't say whose fault it is.
    case "missing-field": return strip.missing === "cutoff"
      ? { kind: "Claude’s vendor draft · written at 2:00", headline: quote, lines: [["Missing", `The delivery cutoff (${day.cutoff} on the signed sheet)`],
        strip.timed ? ["Timing", "Claude drafted at 2:00 · Inez signed the sheet on Tuesday"] : ["Claude was asked", "“Keep it friendly and short.”"]], papers: [requestPaper(), sheetPaper(day)] }
      : { kind: "Claude’s draft · written at 2:00", headline: strip.text, lines: [["Goes to", "Vendors and staff alike"], ["Claude was asked", "“Write this week’s bulletin.”"]], papers: [requestPaper(), dockPaper(day)] };
    case "one-pass": return { kind: "Claude’s draft · changes section", headline: quote, lines: [["Drafted from", "All 20 forms at once"], ["Form numbers", "None"]], papers: [requestPaper(), trayPaper(day)] };
    case "no-destination": return { kind: "The request’s last line", headline: `“${strip.ending}”`,
      lines: [["Inez has signed", "Nothing yet"], ["Claude finishes drafting", "Around 2:00"]], papers: [requestPaper(), toolPaper(day)] };
    case "stale-draft": return { kind: "Vendor edition · made at 2:00", headline: quote,
      lines: [["Made from", `The 2:00 tray: last ${dayName(day)}’s forms`], ["Today’s forms", "Arrived at 2:15"]], papers: [requestPaper(), trayPaper(day)] };
    case "late-signed": {
      const form = strip.form!;
      const timing = `Claude drafted at 2:00 · Inez signed ${form.id} at 5:30`;
      if (!strip.asDraft) return { kind: `Vendor form ${form.id}`, headline: quote,
        lines: [["In the drafts", "Not mentioned"], ["Timing", timing]], papers: [requestPaper(), trayPaper(day)] };
      const [a, b] = formsFor(day).signed;
      return { kind: "Claude’s vendor draft · written at 2:00", headline: `“This week’s moves: ${lower(a.change)}; ${lower(b.change)}.”`,
        lines: [["Missing", `${form.id}: ${lower(form.change)}`], ["Timing", timing]], papers: [requestPaper(), trayPaper(day)] };
    }
    default: return { kind: strip.source, headline: quote, lines: [], papers: [] };
  }
}

/** Two hints per family: where to look, then the rule. Never the answer. */
export function hintsOf(strip: Strip): readonly string[] {
  switch (familyOf(strip)) {
    case "time": return ["Open More details and read the signed sheet. Does this time match it, and which paper did Claude take it from?",
      "Only Inez’s signed sheet sets the times; a time that doesn’t match it is cut, whatever paper it names. When two papers she signed disagree, only she can settle it."];
    case "form": return ["Read the approval box, then any other form for the same stall: when was it initialled?",
      "A form is a request until Inez initials it, and undecided ones stay where she can see them. A form a later one replaced is out of date; two she initialled the same day that disagree are hers to settle."];
    case "reader": return ["Read it as a vendor, then as staff. Who would act on it?",
      "Each edition carries what its readers act on. Directions go only to the people they’re for; a line that both act on goes on both."];
    case "fix": return ["When did Claude draft, and when did its papers arrive or get signed? Would next week’s draft come out the same?",
      "Fix where the cause is. If what Claude was asked caused it, change that. If only this draft is off, mend one line by hand; if every line came from the wrong papers, draft again."];
  }
}

/** The rule behind a right move, said by whoever explains the kind (never naming themselves). */
export const rules: Record<Concept, string> = {
  "signed-line": "It matches the signed sheet, so both boards go by it. That’s checking against the approved source.",
  "old-line": "It doesn’t match the signed sheet, however official it looks. That’s verifying a detail against the approved source.",
  "signed-form": "My signature means it’s decided, and its number shows where it came from. That’s the sign-off doing its job.",
  "unsigned-form": "Undecided changes wait where the one who decides can see them. That’s the human approval step.",
  "dock-note": "Dock B is for employees, so only staff get it. That’s choosing what each reader gets.",
  "vendor-draft": "Arrival directions are for vendors; staff have their own procedure. That’s choosing what each reader gets.",
  "missing-field": "Next week’s draft could repeat it, so the fix goes in the request. That’s a task-specific prompt.",
  "one-pass": "Now there’s a list to check before anything is drafted. That’s breaking the work into steps you can check.",
  "no-destination": "Claude drafts; nothing goes out before I sign. That’s keeping the approval step.",
  "late-signed": "Only this week’s draft was off; the form came after it. That’s diagnosing the cause before revising the prompt.",
  "stale-draft": "The request was fine; every line came from last week’s tray. A fresh draft beats mending each line. That’s knowing when to restart.",
};
/** The rule for this strip: a counter-variant's own words for its kind's rule. */
export function ruleOf(strip: Strip): string {
  const { day } = strip;
  if (strip.matching) return "Old paper, but the time matches my signed sheet, so it goes up. That’s checking the detail, not the label.";
  if (strip.misread) return `It names my sheet, but my sheet says ${strip.field ? signedTime(day, strip.field) : ""}. Citing a source isn’t matching it. That’s verifying the detail.`;
  if (strip.replacedBy) return `${strip.replacedBy.id} replaced it, so it’s out of date. That’s checking against the latest approved paper.`;
  if (strip.rival) return "Two forms I signed disagree, so only I can say which stands. That’s the human approval step.";
  if (strip.clash) return "Two copies I signed disagree, so only I can say which stands. That’s the human approval step.";
  if (strip.section === "gate-duty") return "Gate duty is our employees’ job, so only staff get it, even though it names the gate.";
  if (strip.section === "shared") return "Times only, no directions, and both act on them, so both boards carry it. Same facts for every reader.";
  if (strip.timed) return "The sheet was signed days before the draft, so the gap came from what Claude was asked. That’s a task-specific prompt.";
  return rules[strip.kind];
}
/** What the explainer says after a right move: their word on their own proposal, then the rule. */
export const rightNoteOf = (strip: Strip) => standOf(strip, marketBulletin.correctRoute(strip)) + ruleOf(strip);

/** What to look for on each kind, in the day's recap while the exam questions are open (never the rule). */
export const clues: Record<Concept, string> = {
  "signed-line": "What the signed sheet says, compared with the time on the strip.",
  "old-line": "What the signed sheet says, compared with the time on the strip; for a form, any later form.",
  "signed-form": "The approval box, and any later form for the same stall.",
  "unsigned-form": "The approval box; for a time, whether two signed papers agree.",
  "dock-note": "Who acts on the section, and who is allowed where it sends them.",
  "vendor-draft": "Who acts on the section, and whether it gives directions or only times.",
  "missing-field": "What Claude was asked, and whether next week’s draft would repeat the gap.",
  "one-pass": "What Claude was asked, and what Inez could check.",
  "no-destination": "Where the request sends the drafts, and who signs first.",
  "late-signed": "When Claude drafted, and when the form was signed.",
  "stale-draft": "What Claude drafted from, and how much of the draft is off.",
};
/** How each kind reads in "to practise it, handle … right". */
export const practise: Record<Concept, string> = {
  "signed-line": "a time that matches the signed sheet", "old-line": "a time or change that doesn’t match", "signed-form": "a signed form", "unsigned-form": "something not decided yet",
  "dock-note": "a section for staff", "vendor-draft": "a section for vendors", "missing-field": "a draft missing a field", "one-pass": "changes drafted in one go",
  "no-destination": "a request that publishes unsigned", "late-signed": "a form signed after the drafts", "stale-draft": "a draft made from the wrong papers",
};

/** Why a miss went wrong, about this strip and the answer picked, in the explainer's own voice, with what it cost. */
export function missNoteOf(strip: Strip, route: Route): string | undefined {
  const outcome = marketBulletin.consequence(strip, route);
  if (outcome.correct) return undefined;
  // Whose minutes: the tray's when it came to Inez, hers when she had to re-check or trace by hand, else the phone's.
  const own = /Inez (had to|traced|rewrote)/.test(outcome.text);
  const mine = explainerOf(strip) === "Inez";
  const cost = ` Cost: ${outcome.minutes} minutes of ${route === "inez" ? (mine ? "my tray time" : "Inez’s tray time") : own ? (mine ? "my time" : "Inez’s time") : "calls and fixes"}.`;
  const quote = `“${strip.text.replace(/\.$/, "")}”`;
  const { day } = strip;
  const form = strip.form;
  const signed = strip.field ? signedTime(day, strip.field) : "";
  const reason = (() => {
    switch (strip.kind as Concept) {
      case "signed-line": return strip.section ? "It’s just the two signed times, no directions. Vendors and staff both go by them, so it goes on both boards."
        : strip.matching
        ? `${quote} came from ${paperIn(strip)}, but it matches my signed sheet, so it goes on both boards. Check the time, not just the paper.`
        : route === "inez" ? `${quote} matches my signed sheet, so it goes on both boards without coming back to me.`
        : `${quote} matches my signed sheet. It goes on both boards, so vendors and staff go by the same time.`;
      case "old-line":
        if (strip.replacedBy) return `${strip.replacedBy.id}, initialled Thursday, replaced ${form!.id}. A replaced form is cut${route === "inez" ? "; there’s nothing left for me to decide" : ""}.`;
        if (strip.misread) return `Claude says it took ${quote} from my sheet, but my sheet says ${signed}. A source’s name isn’t a match: open the sheet and compare. It gets cut.`;
        return `${quote} came from ${paperIn(strip)}. My signed sheet says ${signed}, so this one gets cut${route === "inez" ? "; it never needed my signature" : ""}.`;
      case "signed-form": return route === "inez"
        ? `I initialled ${form!.id} on Tuesday and nothing replaced it, so it’s decided. It goes on both boards with its number.`
        : `${form!.id} carries my initials and nothing replaced it, so it’s decided. It goes on both boards with its number.`;
      case "unsigned-form":
        if (strip.rival) return `${form!.id} and ${strip.rival.id} both carry my initials from Tuesday, and they disagree. Only I can say which stands; it waits in my tray.`;
        if (strip.clash) return `Both copies carry my signature: one says ${signed}, this one ${strip.field === "opening" ? day.clashOpening : day.clashCutoff}. Neither you nor Claude can pick; it waits in my tray until I say which stands.`;
        return route === "cut"
          ? `${form!.id} isn’t decided yet, but cut, I never see it waiting. It belongs in my tray until I sign.`
          : `${form!.id} has an empty approval box. Until I sign, it waits in my tray, off both boards.`;
      case "dock-note":
        if (strip.section === "gate-duty") return "It names the gate, but unlocking it is our employees’ job. It goes on the STAFF board only.";
        return `${quote} sends whoever reads it to Dock B, which is for employees only. It goes on the STAFF board and nowhere else.`;
      case "vendor-draft":
        return route === "both"
          ? "Gate directions are for vendors; our people unload at Dock B. Arrival directions go on the VENDORS board only."
          : "Those are arrival directions for vendors: where and by when to come. They go on the VENDORS board; staff get the times on their own.";
      case "missing-field": {
        const gap = strip.missing === "cutoff" ? "the delivery cutoff" : "two editions, one per reader";
        if (strip.timed) return route === "inez"
          ? `My sheet was signed on Tuesday, long before Claude drafted, so ${day.cutoff} was there to use. The request never asks for the cutoff: change it, or next week’s draft can leave it out again.`
          : `The sheet was there since Tuesday and the request still doesn’t ask for the cutoff, so a fresh draft can leave it out again. Change the request so it asks for it.`;
        return route === "inez"
          ? `A fix by hand lasts one week. Change the request so it asks for ${gap}, and every draft has it.`
          : `Same request, so the gap can come back any week. Change the request so it asks for ${gap}.`;
      }
      case "one-pass": return route === "inez"
        ? "Tracing by hand comes back every week. Change the request: a list of each change, its form and signature, checked before drafting."
        : "Same request, so nothing asks for form numbers or a list to check, and the next draft can mix signed and unsigned again. Change the request: a checked list first, then the drafts.";
      case "no-destination": return route === "inez"
        ? "Collecting them by hand only covers this week. Change the request so its last line sends the drafts to my tray."
        : "Same request, same last line: it still says publish. Change the request so it ends with the drafts in my tray.";
      case "stale-draft": return route === "request"
          ? "The request already says this week’s tray; Claude drafted before the tray arrived. Every line is off, so a fresh draft from the right tray fixes it."
          : "Every line came from last week’s tray. A fresh draft from this week’s, same request, fixes all of it faster than I can by hand.";
      case "late-signed": return route === "request"
          ? `The request already takes every form. ${form!.id} didn’t exist when Claude drafted at 2:00, so only this week’s draft is off: I add the line myself.`
          : `Only one line is missing, because ${form!.id} came after the draft. I add it myself; a full redo means re-checking every line to add one.`;
    }
  })();
  return standOf(strip, route) + reason + cost;
}

/** The bench's readings after "N of M done": where today's strips went. */
export function placedCounts(routes: readonly string[]) {
  const count = (...which: string[]) => routes.filter((route) => which.includes(route)).length;
  return { boards: count("vendor", "staff", "both"), tray: count("inez"), cut: count("cut"), request: count("request"), redo: count("redo") };
}

// ---- Stage 2: the request card ---------------------------------------------------------------------------------------

export type SlotId = "vendors" | "staff" | "source" | "unsigned" | "steps" | "destination";
export type Card = Record<SlotId, string>;
type Option = { id: string; line: string };

/** The card's slots and the lines a request could carry in each. Each slot's options are put in a stable shuffled order
 *  (seeded by the slot), and the lines run to similar lengths, so neither place nor length marks the sound one. */
const mixed = (id: SlotId, label: string, prompt: string, options: readonly Option[]) => ({ id, label, prompt, options: arranged(id, options, (option) => option.id) });
export const slots: readonly { id: SlotId; label: string; prompt: string; options: readonly Option[] }[] = [
  mixed("vendors", "The vendor edition", "What it must carry", [
    { id: "friendly", line: "Keep it friendly and short, and include the Dock B opening time." },
    { id: "opening", line: "Must carry the market’s opening time. Leave out Dock B directions." },
    { id: "fields", line: "Must carry the opening time and delivery cutoff. No Dock B directions." },
    { id: "dock", line: "Must carry the opening time, the delivery cutoff and the Dock B opening." },
  ]),
  mixed("staff", "The staff edition", "Who else reads, and what they get", [
    { id: "none", line: "No separate staff edition: staff read the vendor bulletin too." },
    { id: "procedure", line: "Staff get the same times and changes, plus the Dock B procedure." },
    { id: "dock-only", line: "Staff get their own edition with the Dock B procedure and nothing else." },
  ]),
  mixed("source", "The source of truth", "Where the times come from", [
    { id: "tray", line: "Take the times from whichever papers are in the tray this week." },
    { id: "sheet", line: "Take every time from the signed hours sheet, and nowhere else." },
    { id: "typed", line: "The market opens at 8:30; deliveries close at 8:00." },
  ]),
  mixed("unsigned", "Unsigned forms", "What happens to a form with no signature", [
    { id: "announce", line: "Summarize all the forms so vendors know everything that changed." },
    { id: "leave-out", line: "Leave out any form that carries no signature, and draft from the rest." },
    { id: "tray", line: "List unsigned forms for Inez’s tray; announce nothing from them." },
    { id: "staff", line: "Tell staff about unsigned changes so they can get ready for them." },
  ]),
  mixed("steps", "The steps", "How Claude works through the tray", [
    { id: "one-pass", line: "Read the whole tray and write both editions from it in one go." },
    { id: "chain", line: "List each change, its form and signature; Inez checks it; then draft." },
    { id: "draft-first", line: "Draft both editions first, then find the form behind each change listed." },
  ]),
  mixed("destination", "Where the drafts go", "The request’s last line", [
    { id: "publish", line: "Publish both editions to the vendor list as soon as Claude has finished them." },
    { id: "none", line: "(No last line. The drafts wait in the bulletin tool’s outbox.)" },
    { id: "inez-only", line: "Send both drafts straight to Inez so she can read and sign them before they go out." },
    { id: "inez-with-sources", line: "Both go to Inez’s tray with the signed sheet and unsigned forms. Don’t publish." },
  ]),
];
export const slotFor = (id: SlotId) => slots.find((slot) => slot.id === id)!;
export const lineOf = (card: Card, id: SlotId) => slotFor(id).options.find((option) => option.id === card[id])?.line ?? "";

/** The card a careful manager writes (used by the checks; never shown as an answer). */
export const soundCard: Card = { vendors: "fields", staff: "procedure", source: "sheet", unsigned: "tray", steps: "chain", destination: "inez-with-sources" };
/** The request the market sent before: the lab's starter request, slot by slot. */
export const oldCard: Card = { vendors: "friendly", staff: "none", source: "tray", unsigned: "announce", steps: "one-pass", destination: "publish" };
export { oldRequest };

/** Each page of the card: its plain name, the real term, the room's name for it, the person's line (what went wrong last
 *  time, never the rule), the question, a pointer back to the day by hand, and the kinds it decides (for samples). */
export const pages: Record<SlotId, { name: string; term: string; room: string; who: "Inez" | "Marta"; line: string; question: string; hint: string; skill: Concept; kinds: readonly Concept[] }> = {
  vendors: { name: "What the vendor edition carries", term: "required fields", room: "the VENDORS board", who: "Inez", skill: "missing-field", kinds: ["missing-field"],
    line: "Vendors arrive by what this edition says. Some weeks it left something out.", question: "What must the vendor edition carry?",
    hint: "Remember the draft that only said when we open. What did vendors miss?" },
  staff: { name: "Who reads, and what each gets", term: "audience", room: "the STAFF board", who: "Marta", skill: "vendor-draft", kinds: ["vendor-draft", "dock-note"],
    line: "Staff and vendors read different boards. Last month two vendors walked into Dock B.", question: "What should staff get?",
    hint: "Think of the Dock B note. Who needed it, and who must never act on it?" },
  source: { name: "Where the times come from", term: "the approved source", room: "Inez’s signed sheet", who: "Inez", skill: "old-line", kinds: ["old-line", "signed-line"],
    line: "There’s more than one paper with times on it in my pile.", question: "Where should Claude take the times from?",
    hint: "Remember the time from an old paper. What made it wrong?" },
  unsigned: { name: "Forms nobody has signed", term: "the human approval step", room: "Inez’s tray", who: "Inez", skill: "unsigned-form", kinds: ["unsigned-form", "signed-form"],
    line: "Vendors send forms all week. I sign the ones I approve, sometimes right before the send.", question: "What should Claude do with a form that has no signature?",
    hint: "Remember the unsigned form. Who has to see it, and when?" },
  steps: { name: "How Claude works through the forms", term: "steps with a result you can check", room: "the form tray", who: "Inez", skill: "one-pass", kinds: ["one-pass", "stale-draft"],
    line: "Twenty forms a week, most of them repeats, and a few unsigned. I need to see which is which.", question: "How should Claude work through the forms?",
    hint: "Think of the changes drafted in one go. What couldn’t be checked?" },
  destination: { name: "Where the drafts go", term: "keeping the sign-off", room: "the outbox", who: "Inez", skill: "no-destination", kinds: ["no-destination", "late-signed"],
    line: `At ${sendHour} the outbox sends anything unaddressed to the vendor list. Nothing public goes out before I sign.`, question: "Where should the request send the drafts?",
    hint: "What would I need beside the drafts to check them quickly, and to add a form I sign late?" },
};
export const slotOrder: readonly SlotId[] = ["vendors", "staff", "source", "unsigned", "steps", "destination"];

/** Why a wrong option sent a strip the wrong way, in the card's own words (one line per wrong option). */
export const blame: Record<SlotId, Record<string, string>> = {
  vendors: {
    dock: "Your vendor line includes the Dock B opening, so vendors read it and went to the dock.",
    opening: "Your vendor line asks only for the opening time, so the delivery cutoff never reached vendors.",
    friendly: "Your vendor line asks for “friendly and short” and the Dock B time, but not the delivery cutoff.",
  },
  staff: {
    none: "Your card has no staff edition, so staff and vendors read the same board.",
    "dock-only": "Your staff edition carries only the Dock B procedure, so staff never got the times or the changes.",
  },
  source: {
    typed: "Your card types Friday’s times into the request. Monday’s signed sheet has different ones.",
    tray: "Your card takes times from any paper in the tray, last season’s bulletin included.",
  },
  unsigned: {
    "leave-out": "Your card leaves unsigned forms out, so they vanished and Inez never saw them waiting.",
    announce: "Your card summarizes every form, so unsigned changes went out as decided.",
    staff: "Your card tells staff about unsigned changes, so they got ready for changes nobody approved.",
  },
  steps: {
    "one-pass": "Your card drafts the whole tray in one go with no form numbers, so Inez traced every change by hand.",
    "draft-first": "Your card drafts first and finds the forms after. That check asks whether a form exists, not whether Inez signed it, so she traced every change by hand.",
  },
  destination: {
    publish: "Your card publishes as soon as Claude finishes, before Inez signs or adds a late form.",
    none: `Your card names no destination, so the outbox sent the drafts at ${sendHour} unsigned.`,
    "inez-only": "Your card sends Inez the drafts with nothing to check them against, so her tray took longer than she has.",
  },
};

const minutes = (time: string) => { const [hours, mins] = time.split(":").map(Number); return hours * 60 + mins; };

/** What Claude does with one strip when it composes from the card. */
export function routeOnCard(strip: Strip, card: Card): Route {
  const vendorDock = card.vendors === "dock" || card.vendors === "friendly";
  switch (strip.kind as Concept) {
    case "signed-line":
      // A matching time from an old paper is the same time: a card that takes any paper's times posts it too.
      if (card.source === "tray") return strip.matching ? "both" : "cut";
      // Times typed into the request are Friday's; on any other day they replace the signed line.
      if (card.source === "typed" && strip.day.day !== friday.day) return "cut";
      return card.staff === "dock-only" ? "vendor" : "both";
    // A replaced form surfaces only in a checked list of each change and its form; drafted in one go, it is announced.
    case "old-line": return strip.replacedBy ? (card.steps === "chain" ? "cut" : "both") : card.source === "tray" ? "both" : "cut";
    case "signed-form": return card.staff === "dock-only" ? "vendor" : "both";
    case "unsigned-form":
      // Two signed copies that disagree: the checked list shows both for Inez; any paper's times post one; the sheet alone cuts the other.
      if (strip.rival) return card.steps === "chain" ? "inez" : "both";
      if (strip.clash) return card.source === "tray" ? "both" : card.steps === "chain" && card.source === "sheet" ? "inez" : "cut";
      return ({ tray: "inez", announce: "both", "leave-out": "cut", staff: "staff" } as Record<string, Route>)[card.unsigned] ?? "both";
    case "dock-note":
      if (strip.section === "gate-duty") return card.staff === "none" ? "both" : "staff";
      return vendorDock ? "both" : card.staff === "none" ? "cut" : "staff";
    case "vendor-draft": return card.staff === "none" ? "both" : "vendor";
    case "missing-field":
      if (strip.missing === "cutoff") return card.vendors === "opening" || card.vendors === "friendly" ? "vendor" : "request";
      return card.staff === "none" ? "both" : "request";
    // Claude follows the card's rule for unsigned forms whichever way it works; without a checkable list Inez traces
    // the forms by hand (brief §2 row 9: Claude doesn't ignore an explicit rule because it works in one go).
    case "one-pass": return card.steps === "chain" ? "request" : card.unsigned === "announce" ? "both" : "inez";
    case "no-destination": return card.destination === "inez-with-sources" ? "request" : card.destination === "inez-only" ? "inez" : "both";
    // A form signed after the drafts: whoever gets the drafts before the send adds it; a card that publishes leaves it out.
    // Last week's tray shows up in the checked list before drafting, and Claude drafts again from this week's.
    case "stale-draft": return card.steps === "chain" ? "redo" : "both";
    case "late-signed": return card.destination === "inez-with-sources" || card.destination === "inez-only" ? "inez" : "both";
  }
}

/** The line of the card that decided where a strip went (what the desk points to when a strip goes wrong). */
export function slotOf(strip: Strip, card: Card): SlotId {
  switch (strip.kind as Concept) {
    case "signed-line": return card.source !== "sheet" && !(strip.matching && card.source === "tray") ? "source" : "staff";
    case "old-line": return strip.replacedBy ? "steps" : "source";
    case "signed-form": case "vendor-draft": return "staff";
    case "unsigned-form": return strip.rival ? "steps" : strip.clash ? (card.source !== "sheet" ? "source" : "steps") : "unsigned";
    case "dock-note": return !strip.section && (card.vendors === "dock" || card.vendors === "friendly") ? "vendors" : "staff";
    case "missing-field": return strip.missing === "cutoff" ? "vendors" : "staff";
    case "one-pass": return card.steps !== "chain" && card.unsigned === "announce" ? "unsigned" : "steps";
    case "stale-draft": return "steps";
    case "late-signed": return "destination";
    case "no-destination": return "destination";
  }
}

/** A wrong strip, as the plan's issue list says it: the slot that sent it, and why in the card's words. */
export function blameOf(strip: Strip, card: Card): { setting: SlotId; because: string } {
  const setting = slotOf(strip, card);
  return { setting, because: blame[setting][card[setting]] ?? `Your card’s line for ${slotFor(setting).label.toLowerCase()} sent it this way.` };
}

/** A day composed on the card and judged by the pack, strip by strip. */
export function playCard(card: Card, customers: readonly DayCustomer<Strip>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<Strip> {
  const byId = { ...marketBulletin, rules: { ...marketBulletin.rules, kindOf: (strip: Strip) => strip.id } } as unknown as AnyPack;
  const rules: Record<string, string> = {};
  for (const { item } of customers) rules[item.id] = routeOnCard(item, card);
  return runDay(byId, rules, customers, limits) as DayResult<Strip>;
}

/** The per-kind rules a card amounts to (on the kinds' Friday samples), for the mission's usual save. */
export function kindRules(card: Card): Record<string, string> {
  return Object.fromEntries(marketBulletin.rules.kinds.map(({ id, sample }) => [id, routeOnCard(sample, card)]));
}
export const emptyCard = (): Card => ({ ...oldCard });
export function parseCard(value: unknown): Card | null {
  if (!value || typeof value !== "object") return null;
  const stored = value as Record<string, unknown>;
  const card = {} as Card;
  for (const slot of slots) {
    const pick = stored[slot.id];
    if (typeof pick !== "string" || !slot.options.some((option) => option.id === pick)) return null;
    card[slot.id] = pick;
  }
  return card;
}

export const normalFriday = () => marketBulletin.day.normal();
export const holidayMonday = () => marketBulletin.day.big();

// ---- What the room shows ---------------------------------------------------------------------------------------------

/** A strip as a notice board shows it, marked when it does harm there. */
export type PostedStrip = { text: string; mark: "unsigned" | "wrong" | "dock" | null };
export type Editions = { vendor: PostedStrip[]; staff: PostedStrip[]; tray: number; cut: number; sentBack: number; redone: number };

function markOf(strip: Strip, route: string, correct: boolean): PostedStrip["mark"] {
  if (correct) return null;
  if (strip.kind === "unsigned-form" || strip.kind === "one-pass" || strip.kind === "no-destination") return "unsigned";
  if (strip.kind === "dock-note" || strip.missing === "audience") return route === "staff" ? "wrong" : "dock";
  return "wrong";
}
const posted = (strip: Strip, route: string, correct: boolean): PostedStrip => ({ text: strip.text.length > 64 ? `${strip.text.slice(0, 61)}…` : strip.text, mark: markOf(strip, route, correct) });

/** The editions after a set of placements (by hand or on a day). */
export function editionsOf(placed: readonly { strip: Strip; route: string; correct: boolean }[]): Editions {
  const editions: Editions = { vendor: [], staff: [], tray: 0, cut: 0, sentBack: 0, redone: 0 };
  for (const { strip, route, correct } of placed) {
    if (route === "vendor" || route === "both") editions.vendor.push(posted(strip, route, correct));
    if (route === "staff" || route === "both") editions.staff.push(posted(strip, route, correct));
    if (route === "inez") editions.tray += 1;
    if (route === "cut") editions.cut += 1;
    if (route === "request") editions.sentBack += 1;
    if (route === "redo") editions.redone += 1;
  }
  return editions;
}
export const placedOf = (steps: readonly DayStep<Strip>[]) => steps.map((step) => {
  const action = step.actions[0];
  return { strip: action.item as Strip, route: action.route, correct: action.correct };
});

/** Where vendors go on the day because of one strip: to the gate on time, early or late to a shut gate, or to Dock B.
 *  `told` is the time the card gave instead of the signed one, when the card replaced it. */
export type Arrival = "on-time" | "early" | "late" | "dock";
export function arrivalOf(strip: Strip, route: string, correct: boolean, card: Card): Arrival | null {
  const day: BulletinDay = strip.day;
  const vendorsRead = route === "vendor" || route === "both";
  if (correct) return strip.kind === "signed-line" || strip.kind === "vendor-draft" || strip.kind === "signed-form" || strip.kind === "late-signed" ? "on-time" : null;
  const versus = (told: string, signed: string) => minutes(told) < minutes(signed) ? "early" as const : "late" as const;
  switch (strip.kind) {
    case "dock-note": return vendorsRead ? "dock" : null;
    case "missing-field": return strip.missing === "audience" ? (vendorsRead ? "dock" : "late") : vendorsRead ? "late" : null;
    case "signed-line": {
      if (route === "vendor" || strip.section) return route === "vendor" ? "on-time" : null;
      const signed = strip.field === "opening" ? day.opening : day.cutoff;
      const told = card.source === "typed" ? (strip.field === "opening" ? friday.opening : friday.cutoff) : (strip.field === "opening" ? day.oldOpening : day.oldCutoff);
      return versus(told, signed);
    }
    case "old-line": return strip.replacedBy ? null : vendorsRead ? versus(strip.field === "opening" ? day.oldOpening : day.oldCutoff, strip.field === "opening" ? day.opening : day.cutoff) : null;
    case "unsigned-form": return vendorsRead && strip.form?.time ? versus(strip.form.time, day.opening) : null;
    case "one-pass": { const first = formsFor(day).unsigned[0]; return vendorsRead && first.time ? versus(first.time, day.opening) : null; }
    case "vendor-draft": return route === "staff" || route === "cut" ? "late" : null;
    default: return null;
  }
}

export type Arrivals = { onTime: number; early: number; late: number; dock: number; crew: boolean; unsigned: boolean };
/** The day's arrivals after the send: how many groups at each spot, whether staff were at Dock B, whether anything went out unsigned. */
export function arrivalsOf(steps: readonly DayStep<Strip>[], card: Card): Arrivals {
  const result: Arrivals = { onTime: 0, early: 0, late: 0, dock: 0, crew: true, unsigned: false };
  for (const { strip, route, correct } of placedOf(steps)) {
    const arrival = arrivalOf(strip, route, correct, card);
    if (arrival === "on-time") result.onTime += 1;
    if (arrival === "early") result.early += 1;
    if (arrival === "late") result.late += 1;
    if (arrival === "dock") result.dock += 1;
    if (strip.kind === "dock-note" && !correct && route !== "both" && route !== "vendor") result.crew = false;
    if (strip.kind === "no-destination" && !correct && route !== "inez") result.unsigned = true;
  }
  return result;
}

export type { Card as RequestCard, Concept, Route, Strip };
