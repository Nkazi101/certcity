// The application release room as a model rail yard, not a line of people. A release is a train of three cars (its
// settings: the model, the prompt, the test set) on the test bench; test results come back to the bench; the release
// gate at the end of the bench reads every kind of message against 80%; the live group (a canary cohort) has a rollback
// lever back to address-v17; the routing points send each batch of messages to the Opus or the Sonnet siding. By hand,
// each arrival is one question with three direct answers (movesFor), in the plain words of research/mission-briefs/
// release-yard.md §4: the real term comes after, in the result's skill tag. For release day you write the yard's
// standing rules (exact versions, how results are measured, the gate, switching back, which model answers), and every
// arrival goes the way those rules send it. Judgements come from the release-yard pack. Pure logic;
// scripts/check-release-yard.cjs runs it.
import { average, consequence, contractPaper, correctRoute, fixtureOf, lastGood, lowest, means, pct, registryPaper, releaseYard, settingWord, short, sliceName, sliceWord, trialPaper, trains, wagonShareCents } from "./packs/release-yard";
import type { CarName, Concept, Fixture, Route, Slice, YardItem } from "./packs/release-yard";
import { runDay } from "./kit";
import type { AnyPack, DayCustomer, DayResult } from "./kit";

// ---- By hand: one question, three answers ---------------------------------------------------------------------------

/** Where in the room an answer acts, when that place is the lesson (the live check's lever and gate, the two sidings). */
export type Place = "lever" | "signal" | "opus" | "sonnet";
export type Move = { route: Route; label: string; detail: string; place?: Place };
export const placeName: Record<Place, string> = { lever: "Rollback lever", signal: "Release gate", opus: "Opus siding", sonnet: "Sonnet siding" };

const pick = <T,>(item: YardItem, options: readonly [T, T]) => options[item.variant % 2];

/** The three answers to the question about this arrival. Every one is a pack route; their order is the desk's (arranged).
 *  At each place one answer is never right (holding a setting, stopping results, testing a scorecard again, closing the
 *  gate on a live group, max effort on a batch). Its length must not mark it: in the first wording it is the longest, in
 *  the second the shortest, with the two answers that can be right tied for longest (character for character), so the
 *  right one is never the strictly longest either (scripts/check-release-yard.cjs). */
export function movesFor(item: YardItem): Move[] {
  const train = item.train, v = short(item.train);
  switch (fixtureOf(item)) {
    case "coupling": {
      const { name } = item.car!;
      // Generic on every car: the learner compares the setting with "Release being tested", not two identical strings.
      const pin: Record<CarName, readonly [readonly [string, string], readonly [string, string]]> = {
        model: [["Write in one exact model ID", "A name that can't change by Thursday."], ["Name one exact model", "One model ID that can't move by Thursday."]],
        prompt: [["Write in this release's own version", "Its own version number, nothing else."], ["Name this release's version", "Its own version, and nothing else."]],
        eval: [["Write in one fixed revision", "The examples can't change by Thursday."], ["Name one exact revision", "Its examples can't change by Thursday."]],
      };
      const [green, red] = [pick(item, [["Test it exactly as written", "The bench uses this setting unchanged."], ["Run it as it reads", "Nothing in it changes before the bench run."]] as const),
        pick(item, [["Hold this release for a day", "Nobody touches the setting until its owner is back."], ["Wait a day on it", "Ask its owner first."]] as const)];
      const pinned = pick(item, pin[name]);
      return [
        { route: "green", label: green[0], detail: green[1] },
        { route: "pin", label: pinned[0], detail: pinned[1] },
        { route: "red", label: red[0], detail: red[1] },
      ];
    }
    case "trials": {
      const green = pick(item, [["Send them to the gate", "The gate reads each kind against 80%."], ["Pass them on to the gate", "It reads each kind against the 80% bar."]] as const);
      const rerun = pick(item, [["Rerun it", "Three runs, no extra settings, marked on the address."], ["Run them again", "Three runs, nothing extra, marked on the address."]] as const);
      const stop = pick(item, [[`Stop ${v} at the bench`, "It doesn't ship this week; the review waits for it."], [`Hold ${v} back`, "It waits a week."]] as const);
      return [{ route: "green", label: green[0], detail: green[1] }, { route: "trials", label: rerun[0], detail: rerun[1] }, { route: "red", label: stop[0], detail: stop[1] }];
    }
    case "signal": {
      const open = pick(item, [["Yes, open the gate", `${train} replaces address-v17 for everyone.`], ["Yes, let it through", `Everyone moves from v17 to ${v} at once.`]] as const);
      const keep = pick(item, [["No, keep address-v17", `${train} doesn't reach any customer.`], ["No, keep the gate shut", "Every customer stays on address-v17."]] as const);
      const again = pick(item, [["Not yet: test it again", "Three more runs on every kind before anyone decides."], ["Test it once more", "Three more runs first."]] as const);
      return [{ route: "green", label: open[0], detail: open[1] }, { route: "red", label: keep[0], detail: keep[1] }, { route: "trials", label: again[0], detail: again[1] }];
    }
    case "switch": {
      const { was } = item.window!;
      // The check after a rollback has answers of its own: "back to address-v17" would be where it already is.
      if (was) return [
        { route: "green", label: "Keep it on address-v17", detail: "No change until the next check." },
        { route: "red", label: `Put it back on ${was}`, detail: "Its routine messages never dropped.", place: "lever" },
        { route: "trials", label: "Check it again first", detail: "A second look before relaxing." },
      ];
      const keep = pick(item, [[`Keep it on ${train}`, "No change until the next check."], ["Leave it running", "Look again when the next check comes back."]] as const);
      const back = pick(item, [["Back to address-v17", "It switches within this check."], ["Switch it back to v17", "The lever moves it within 10 minutes."]] as const);
      const shut = pick(item, [["Close the release gate", `${v} goes no further than this group.`], ["Shut the gate", "No new customers."]] as const);
      return [{ route: "green", label: keep[0], detail: keep[1] }, { route: "rollback", label: back[0], detail: back[1], place: "lever" }, { route: "red", label: shut[0], detail: shut[1], place: "signal" }];
    }
    case "points": {
      const opus = pick(item, [["Opus, the larger model", "$1.08 for the batch."], ["Send it to Opus", "The larger model, at $1.08 for this batch."]] as const);
      const sonnet = pick(item, [["Sonnet, the standard model", "$0.54 for the batch."], ["Send it to Sonnet", "The standard model: $0.54 for the batch."]] as const);
      // Max effort is a setting on the same siding, not a new place, so it carries no room label (two labels would stack).
      const harder = pick(item, [["Sonnet, thinking harder", "Same siding, max effort: $0.81."], ["Sonnet at max effort", "$0.81 a batch."]] as const);
      return [{ route: "opus", label: opus[0], detail: opus[1], place: "opus" }, { route: "sonnet", label: sonnet[0], detail: sonnet[1], place: "sonnet" }, { route: "pin", label: harder[0], detail: harder[1] }];
    }
  }
}

/** The question about this arrival. Arrivals that look alike share one, so its wording never tells them apart. */
export function questionOf(item: YardItem): string {
  switch (fixtureOf(item)) {
    case "coupling": return `What should the bench test ${item.train} with?`;
    case "trials": return "What should happen to these results?";
    case "signal": return `Should ${item.train} go to every customer?`;
    case "switch": return item.window!.was ? "What should happen to the live group now?" : "What should happen to the live group?";
    case "points": return "Which model should answer this batch?";
  }
}

export type Evidence = { kind: string; headline: string; raw?: boolean; lines: readonly (readonly [string, string])[]; papers: readonly { title: string; text: string }[] };
const settingName: Record<CarName, string> = { model: "Model", prompt: "Prompt", eval: "Test-set" };
const kindsLine = (slices: Partial<Record<Slice, number>>) => (Object.entries(slices) as [Slice, number][]).map(([slice, value]) => `${sliceName[slice]} ${pct(value)}`).join(" · ");
const paper = ({ title, text }: { title: string; text: string }) => ({ title, text });

/**
 * The box: one large thing (the setting, the results, the scorecard, the check, the batch), at most two facts under it,
 * and everything else under "More details". Facts and symptoms only: the rule is in the hints and the result.
 */
export function evidenceOf(item: YardItem): Evidence {
  if (item.car) {
    const { name, reads } = item.car;
    return { kind: `${settingName[name]} setting · ${item.train} release`, headline: reads, raw: true,
      lines: [["Release being tested", item.train], ["Every customer gets", lastGood]],
      papers: [paper(registryPaper), paper(contractPaper), { title: "The config file", text: "evals/address-release.json (our eval config, not an Anthropic API)." }] };
  }
  if (item.trial) {
    const { runs, rejected, exactText, scores } = item.trial;
    const revision = trains[item.train]?.revision ?? "r12";
    // Each number is right answers out of 10, said in the headline; a kind the test set doesn't have is said too.
    const headline = rejected ? "Every run rejected: 400 invalid_request_error"
      : `${(Object.entries(scores) as [Slice, readonly number[]][]).map(([slice, values]) => `${sliceName[slice]} ${values.join(" · ")}`).join("   ")}${missingKinds(scores, `test set ${revision}`, "   ")}   (right of 10, each run)`;
    return { kind: `Test results · ${item.train}`, headline, raw: true,
      lines: rejected ? [["Runs per example", String(runs)], ["Also in the request", "temperature: 0"]]
        : [["Runs per example", String(runs)], ["Marked right when", exactText ? "its reply matches the expected text word for word" : "it picks the right address"]],
      papers: [{ title: "About these results", text: rejected ? `10 examples per kind of message, from test set ${revision}, on claude-sonnet-5-5.`
        : `10 examples per kind of message, from test set ${revision}. Each number is how many of the 10 came back right on one run.` }, paper(contractPaper)] };
  }
  if (item.score) {
    const values = means(item.score.slices);
    return { kind: `Scorecard · ${item.train} · test set ${item.score.revision}`, headline: `${kindsLine(values)}${missingKinds(values, item.score.revision)}`,
      lines: [["Average of the kinds", pct(average(values))], ["Measured", "3 runs on 10 examples of each kind"]],
      papers: [{ title: "Each kind's runs", text: `${(Object.entries(item.score.slices) as [Slice, readonly number[]][]).map(([slice, runs]) => `${sliceName[slice]} ${runs.join(" · ")} of 10`).join(", ")}.` }, paper(contractPaper)] };
  }
  if (item.window) {
    const { cohort, slices, overall, was } = item.window;
    const traffic = releaseYardTraffic[was ?? cohort] ?? releaseYardTraffic["address-v18"];
    return { kind: `10-minute check · live group on ${cohort}`, headline: `${kindsLine(slices)}${missingKinds(slices, "this group's traffic")}`,
      lines: was ? [["Overall, weighted by traffic", pct(overall)], ["Before the switch", was]] : [["Overall, weighted by traffic", pct(overall)], ["Last version that passed the gate", lastGood]],
      papers: [{ title: "About the live group", text: `The live group (a canary cohort) is a small share of all customers. Each kind's share of its traffic: ${traffic}.` }, paper(contractPaper)] };
  }
  // Simon's trial for both kinds, so the learner reads the flag, finds its row and compares it with 80%.
  const { number, messages, flagged, chars } = item.wagon!;
  return { kind: `Batch ${number} · ${messages} messages`, headline: `${flagged ? "Flagged as corrections" : "Not flagged"} · about ${chars} characters each`,
    lines: [["Simon's trial on corrections", "Sonnet 52% · max effort 63% · Opus 90%"], ["Simon's trial on routine", "Sonnet 92% · max effort 93% · Opus 94%"]],
    papers: [paper(trialPaper)] };
}
/** The kinds a result doesn't cover, said where they would be ("PO boxes: none in test set r12"). */
const missingKinds = (present: Partial<Record<Slice, unknown>>, where: string, gap = " · ") => (["correction", "po_box"] as const)
  .filter((slice) => !(slice in present)).map((slice) => `${gap}${sliceName[slice]}: none in ${where}`).join("");
const releaseYardTraffic: Record<string, string> = {
  "address-v18": "routine 90%, corrections 10%", "address-v21": "routine 80%, corrections 15%, PO boxes 5%", "address-v22": "routine 83%, corrections 12%, PO boxes 5%",
};

/** Where to look, then the rule. Look-alike kinds share both, so a hint never tells them apart. Never the answer. */
export function hintsOf(item: YardItem): readonly string[] {
  switch (fixtureOf(item)) {
    case "coupling": return ["Read the setting against the two facts under it, and the registry under More details. Will it mean the same thing on Thursday, and is it this release's?",
      "A rerun only tests the same thing if each setting names one exact version: a model ID (every Claude model ID is a fixed snapshot, even without a date), this release's own prompt version, one test-set revision."];
    case "trials": return ["Check three things: did every run come back, how many runs did each example get, and how was a run marked right?",
      "Claude's answers vary from run to run, so one good run can be luck. Our contract counts a result once each example has run three times, marked on the address it picked. claude-sonnet-5-5 returns a 400 for temperature."];
    case "signal": return ["Read each kind of message on its own, not the average.",
      "The contract is 80% on every kind of message. One kind under it keeps the release out; every kind at or over it lets it go."];
    case "switch": return ["Look at each kind of message in this check, not the overall number. Then look at where each answer acts in the yard.",
      "When any kind drops under 80% live, the group goes back to the last version that passed the gate, within the 10 minutes. The gate only guards what hasn't shipped."];
    case "points": return ["Compare each answer's score on this kind of message with the 80% bar, then the price.",
      "Use the cheapest answer that clears 80% on this kind of message. The flag is the signal Simon tested; length isn't."];
  }
}

/** The rule behind a right move, said after it (about this arrival when it is given). */
export function ruleOf(concept: string, item?: YardItem): string | undefined {
  switch (concept as Concept) {
    case "plated-car": return item?.car?.name === "model"
      ? "claude-sonnet-5-5 is a fixed snapshot even without a date: every Claude model ID is pinned, the dateless ones from the 4.6 generation on included. Thursday reruns the same model."
      : "It already names one exact version, so Thursday reruns the same thing.";
    case "loose-car": return item?.car?.loose === "production" || item?.car?.loose === "newer" || item?.car?.loose === "older"
      ? `Pinned to this release's own version, so the test measures ${item.train}, not another prompt.`
      : "Pinned to one exact version, so Thursday reruns the same thing.";
    // Without an item (the day's recap, which can't tell which results were met) one line covers all three.
    case "no-spread": return !item ? "Count a result after three runs per example, marked on the address, with no temperature: one run can be luck, word-for-word marking fails right addresses, and claude-sonnet-5-5 returns a 400 for temperature."
      : item.trial?.rejected ? "claude-sonnet-5-5 returns a 400 for temperature, like every Claude 4.7 and later model. Leave it out, and measure how far results move instead."
      : item.trial?.exactText ? "Mark the address it picked, not the wording, and run each example three times."
      : "One run can be a lucky draw, so it can't tell a real result from a fluke. Run each example three times.";
    case "spread": return "Three runs each, marked on the address: the gate can read it.";
    case "slice-under": return "One kind under 80% keeps the release out, whatever the average says.";
    case "all-clear": return "Every kind at 80% or more meets the contract, even the one that's close.";
    case "window-breach": return "A live kind under 80% sends the group back to address-v17 now, and it stays there until a new release passes the gate. The gate only guards what hasn't shipped yet.";
    case "window-steady": return item?.window?.was ? "The group stays on the last version that passed the gate until a new release passes it."
      : "Every kind is at 80% or more, so the group keeps running.";
    case "flagged": return "Only Opus clears 80% on corrections, and the flag finds them.";
    case "routine": return "Sonnet is the cheapest model in my trial that clears 80% on routine messages, long or short.";
  }
}

/** Why a miss went wrong, built from this arrival and the answer picked (its own setting, numbers and names). */
export function missOf(item: YardItem, route: string): string | undefined {
  const v = short(item.train);
  if (item.car) {
    const { reads, plate, loose, name } = item.car;
    if (item.kind === "plated-car") return route === "pin"
      ? name === "model" ? "`claude-sonnet-5-5` was already exact: every Claude model ID is a fixed snapshot, even without a date. Test it as written."
        : `\`${reads}\` already names one exact version of this release, so test it as written.`
      : `\`${reads}\` already names one exact version, so there was nothing to wait for. Test it as written.`;
    if (route === "red") return `Waiting doesn't fix it: \`${reads}\` would read the same tomorrow. Writing in \`${plate}\` lets the test run today.`;
    switch (loose) {
      case "default": return "`default` means the notebook's default on the day it runs: claude-sonnet-5-5 now, claude-haiku-5-5 from Wednesday. Write in one exact model ID.";
      case "latest": return `\`address@latest\` moves on every merge, so Thursday would test a newer prompt. Write in \`${item.train}\` itself.`;
      case "file": return `The year in its name isn't a revision: the file is edited in place and gets a new revision on Wednesday. Write in one, like \`${plate.split("@").pop()}\`.`;
      default: return `\`${reads}\` is exact, but it isn't ${item.train}, the release under test. Write in this release's own version.`;
    }
  }
  if (item.trial) {
    const { rejected, exactText, lucky } = item.trial;
    if (item.kind === "spread") {
      if (route === "trials") return "Three runs per example, marked on the address, is what the contract asks for. These already had it.";
      const low = lowest(means(item.trial.scores));
      return low.value < .8 ? `These results are ready: judging them against 80% is the gate's job. Sent on, the gate keeps ${v} out on ${sliceWord[low.slice]} and says so.`
        : "The gate decides on these results; stopping first means nobody read them against 80%.";
    }
    const why = rejected ? "claude-sonnet-5-5 returned a 400 for every request with temperature in it" : exactText ? "a word-for-word check marked right addresses wrong"
      : lucky ? `one run gave ${sliceName[lucky.slice]} ${lucky.one} of 10, and one run can be a lucky draw` : "one run per example can be a lucky draw";
    if (route === "red") return `These results can't show how ${v} really does: ${why}. Rerun it properly before deciding.`;
    return lucky ? "One run can be a lucky draw. Rerun it: three runs, nothing extra in the request, marked on the address."
      : `${why.charAt(0).toUpperCase()}${why.slice(1)}. Rerun it: three runs, nothing extra in the request, marked on the address.`;
  }
  if (item.score) {
    const values = means(item.score.slices);
    const low = lowest(values);
    if (item.kind === "slice-under") return route === "green"
      ? `The average (${pct(average(values))}) passes, but ${sliceName[low.slice]} is at ${pct(low.value)}. One kind under 80% keeps the release out.`
      : `Three runs already showed ${sliceName[low.slice]} at ${pct(low.value)}. More runs measure the same thing; keep address-v17.`;
    return route === "red" ? `Every kind is at 80% or more (lowest ${sliceName[low.slice]} ${pct(low.value)}), so ${v} meets the contract. Holding it blocks a good release.`
      : "Three runs already showed every kind at 80% or more. That's what the contract asks for.";
  }
  if (item.window) {
    const { slices, overall, was, cohort } = item.window;
    const low = lowest(slices);
    if (was) return route === "red" ? `${was} is the version that dropped. The group stays on the last version that passed the gate until a new release passes it.`
      : "Every kind is back over 80%. Keep it on address-v17; a second look only costs time.";
    if (item.kind === "window-breach") return route === "green"
      ? `Overall reads ${pct(overall)} because ${sliceName[low.slice]} is a small share of traffic, but ${sliceName[low.slice]} is at ${pct(low.value)}. Any kind under 80% sends the group back to address-v17.`
      : `The gate only guards what hasn't shipped. These customers already have ${cohort}; only the lever moves them back.`;
    return route === "rollback" ? `Every kind is at 80% or more (lowest ${pct(low.value)}). Switching back over a healthy check costs the rollout for nothing.`
      : `Nothing is under 80% here (lowest ${pct(low.value)}). Closing the gate stops a healthy rollout.`;
  }
  if (item.wagon) {
    // Simon explains the batches, in his own trial's numbers.
    // The result already gives the numbers; the note gives the rule behind them.
    if (item.wagon.flagged) return route === "pin" ? "Effort was worth trying first, and my trial measured it: still under 80% on corrections. When effort can't reach the bar, the larger model is the next step."
      : "Read the corrections row of my trial: Sonnet is far under 80% on them. Only Opus clears it, and the flag finds them.";
    return route === "pin" ? "Raise effort where your evals show a gain you need. On routine messages Sonnet's default effort already clears 80%."
      : "Pay for the larger model only where the bar needs it. Sonnet already clears 80% on routine messages at half the price.";
  }
  return undefined;
}

/** What to look for on each kind, for the day's recap while the exam questions are open (never the rule). */
// Distinct per kind: the recap lists them side by side (and keys them by their text).
export const clueOf: Record<Concept, string> = {
  "plated-car": "Whose version the setting names: this release's, or another's.",
  "loose-car": "Whether the setting will mean the same thing on Thursday.",
  "no-spread": "How many runs each example got.",
  spread: "How a run was marked right, and whether every run came back.",
  "slice-under": "Each kind of message against 80%, not the average.",
  "all-clear": "The lowest kind, even when it sits close to 80%.",
  "window-breach": "Each live kind against 80%, not the overall number.",
  "window-steady": "Where each answer acts in the yard: the lever or the gate.",
  flagged: "Each model's score on this kind against the 80% bar.",
  routine: "The price, once more than one model clears the bar.",
};

/** How each kind reads in "to practise it, handle … right". */
export const practise: Record<Concept, string> = {
  "plated-car": "a setting that already names its version", "loose-car": "a setting that can change underneath you",
  "no-spread": "test results from one run, word-for-word marking or a rejected run", spread: "test results with three runs per example",
  "slice-under": "a scorecard with one kind under 80%", "all-clear": "a scorecard over 80% everywhere",
  "window-breach": "a live check with a kind under 80%", "window-steady": "a healthy live check",
  flagged: "a batch of flagged corrections", routine: "a routine batch",
};

export const fixtureName: Record<Fixture, string> = { coupling: "Settings", trials: "Test bench", signal: "Release gate", switch: "Live group", points: "Routing points" };
/** The verb the learner uses at each fixture (the old panel). */
export const fixtureVerb: Record<Fixture, string> = { coupling: "Set", trials: "Send", signal: "Decide", switch: "Switch", points: "Route" };

// ---- Stage 2: the yard's standing rules ------------------------------------------------------------------------------

export type YardRuleId = "couplings" | "trials" | "signal" | "rollback" | "points";
export type Yard = Record<YardRuleId, string>;
export type YardOption = { id: string; label: string; detail: string; code?: string };

/** The standing rules, as the team's own eval and routing configs hold them (evals/address-release.json is our format,
 *  not an Anthropic API). Option ids are the saved ones; only the words changed (2026-11-29). */
export const yardRules: readonly { id: YardRuleId; label: string; detail: string; fixture: Fixture; options: readonly YardOption[] }[] = [
  { id: "couplings", label: "Exact versions", detail: "What each setting names before the bench runs", fixture: "coupling", options: [
    { id: "as-read", label: "Run every setting as written", detail: "The bench runs exactly what the config says" },
    { id: "prompt-only", label: "Write in the prompt's version only", detail: "The prompt changes most; model and test set go as written" },
    { id: "exact", label: "Write in this release's exact version everywhere", detail: "Model ID, prompt version and test-set revision, where one is missing" },
    { id: "replate-all", label: "Rewrite every setting, every time", detail: "A fresh exact version on all three before each run, to be safe" },
  ] },
  { id: "trials", label: "How results are measured", detail: "When a test result counts", fixture: "trials", options: [
    { id: "one", label: "One run per example", detail: "The notebook's setup: quick and cheap", code: "\"trials\": 1" },
    { id: "exact-text", label: "Three runs, marked word for word", detail: "A reply passes when it matches the expected text", code: "\"trials\": 3, \"match\": \"exact\"" },
    { id: "three", label: "Three runs, marked on the address", detail: "A reply passes when it picks the right address", code: "\"trials\": 3, \"match\": \"address\"" },
    { id: "rerun-all", label: "Three runs, then three more on everything", detail: "Every result measured twice over, to be sure", code: "\"trials\": 3, \"repeat\": 2" },
  ] },
  { id: "signal", label: "The release gate", detail: "What a scorecard must show before the gate opens", fixture: "signal", options: [
    { id: "routine-0.4", label: "Routine at 40% or more", detail: "", code: "\"routine\": 0.4" },
    { id: "every-0.6", label: "Every kind at 60% or more", detail: "", code: "\"every_slice\": 0.6" },
    { id: "average-0.8", label: "The average of the kinds at 80%", detail: "", code: "\"average\": 0.8" },
    { id: "every-0.8", label: "Every kind at 80% or more", detail: "", code: "\"every_slice\": 0.8" },
    { id: "every-0.85", label: "Every kind at 85% or more", detail: "", code: "\"every_slice\": 0.85" },
  ] },
  // No config lines here: each label already reads as its rule ("Any kind under 80% → address-v17"), and six options with
  // a code line each don't fit the box at 1440×900 without scrolling.
  { id: "rollback", label: "Switching back", detail: "When the live group switches back, and to what", fixture: "switch", options: [
    { id: "overall-latest", label: "Overall under 80% → the newest prompt", detail: "" },
    { id: "overall-v17", label: "Overall under 80% → address-v17", detail: "" },
    { id: "min-latest", label: "Any kind under 80% → the newest prompt", detail: "" },
    { id: "min-v17", label: "Any kind under 80% → address-v17", detail: "" },
    { id: "min-0.9", label: "Any kind under 90% → address-v17", detail: "" },
    { id: "patch", label: "Never switch: fix the prompt live", detail: "" },
  ] },
  { id: "points", label: "Which model answers", detail: "Which messages go to Opus, and which to Sonnet", fixture: "points", options: [
    { id: "all-opus", label: "Every message to Opus", detail: "", code: "all → opus" },
    { id: "long", label: "Long messages to Opus, rest to Sonnet", detail: "", code: "chars > 600 → opus" },
    { id: "flagged", label: "Flagged corrections to Opus, rest to Sonnet", detail: "", code: "flagged → opus" },
    { id: "all-sonnet", label: "Every message to Sonnet", detail: "", code: "all → sonnet" },
    { id: "all-sonnet-max", label: "Every message to Sonnet at max effort", detail: "", code: "all → sonnet, max" },
  ] },
];
export const optionOf = (rule: YardRuleId, id: string) => yardRules.find((entry) => entry.id === rule)!.options.find((option) => option.id === id);
export const ruleOfFixture: Record<Fixture, YardRuleId> = { coupling: "couplings", trials: "trials", signal: "signal", switch: "rollback", points: "points" };

/** The rules a careful release engineer writes (used by the checks; never shown as an answer). */
export const soundYard: Yard = { couplings: "exact", trials: "three", signal: "every-0.8", rollback: "min-v17", points: "flagged" };
/** The old yard: the notebook's setup, the starter gate, a rollback that watched overall accuracy toward @latest, all on Opus. */
export const oldYard: Yard = { couplings: "as-read", trials: "one", signal: "routine-0.4", rollback: "overall-latest", points: "all-opus" };

const gate = (rule: string, slices: Partial<Record<Slice, readonly number[]>>): boolean => {
  const values = means(slices);
  if (rule === "routine-0.4") return (values.routine ?? 0) >= .4;
  if (rule === "average-0.8") return average(values) >= .8;
  const bar = rule === "every-0.6" ? .6 : rule === "every-0.85" ? .85 : .8;
  return lowest(values).value >= bar;
};

/** What the yard does with an arrival on its standing rules. */
export function routeFromYard(item: YardItem, yard: Yard): Route {
  switch (fixtureOf(item)) {
    case "coupling": {
      const loose = item.kind === "loose-car";
      if (yard.couplings === "replate-all") return "pin";
      if (yard.couplings === "exact") return loose ? "pin" : "green";
      if (yard.couplings === "prompt-only") return loose && item.car!.name === "prompt" ? "pin" : "green";
      return "green";
    }
    case "trials": {
      if (yard.trials === "rerun-all") return "trials";
      if (yard.trials === "three") return item.kind === "no-spread" ? "trials" : "green";
      return "green";
    }
    case "signal": return gate(yard.signal, item.score!.slices) ? "green" : "red";
    case "switch": {
      const { slices, overall } = item.window!;
      const low = lowest(slices).value;
      // A rule that "switches" to address@latest sends the group to the version it's already on.
      if (yard.rollback === "min-v17") return low < .8 ? "rollback" : "green";
      if (yard.rollback === "min-0.9") return low < .9 ? "rollback" : "green";
      if (yard.rollback === "overall-v17") return overall < .8 ? "rollback" : "green";
      return "green";
    }
    case "points": {
      const { flagged, chars } = item.wagon!;
      if (yard.points === "all-opus") return "opus";
      if (yard.points === "all-sonnet") return "sonnet";
      // Sonnet at max effort: the pack's `pin` at the routing points (the same siding, effort written in).
      if (yard.points === "all-sonnet-max") return "pin";
      if (yard.points === "long") return chars > 600 ? "opus" : "sonnet";
      return flagged ? "opus" : "sonnet";
    }
  }
}

/** Why a yard rule sent an arrival the wrong way, in the rule's own words (stage 2 and 3's "Change …" list). */
export function becauseOf(item: YardItem, yard: Yard): string {
  switch (fixtureOf(item)) {
    case "coupling": {
      if (yard.couplings === "replate-all") return "Your rule rewrote a setting that was already exact.";
      if (yard.couplings === "prompt-only") return `Your rule wrote in only the prompt's version; this was the ${settingWord[item.car!.name]} setting.`;
      const { reads, loose } = item.car!;
      return loose === "production" || loose === "newer" || loose === "older" ? `Your rule ran \`${reads}\` as written, so ${item.train} itself was never tested.`
        : `Your rule ran \`${reads}\` as written, so Thursday's rerun tested something else.`;
    }
    case "trials": return yard.trials === "rerun-all" ? "Your rule reran results that already had three runs."
      : item.trial?.rejected ? "Your rule sent on results where every run got a 400 for temperature."
      : yard.trials === "exact-text" ? "Your rule marked right addresses wrong when they were worded differently."
      : "Your rule counted one run per example, which can't show how far results move.";
    case "signal": {
      const low = lowest(means(item.score!.slices));
      return yard.signal === "every-0.85" ? `Your gate held ${item.train} with every kind over 80% (lowest ${pct(low.value)}).`
        : `Your gate let ${item.train} through with ${sliceName[low.slice]} at ${pct(low.value)}.`;
    }
    case "switch": {
      const { slices, overall, cohort } = item.window!;
      const low = lowest(slices);
      if (yard.rollback === "min-0.9") return `Your rule switched back a healthy group (lowest ${pct(low.value)}).`;
      if (yard.rollback === "patch") return `Your rule left the group on ${cohort} while someone patched it.`;
      if (yard.rollback.endsWith("latest") && low.value < .8) return yard.rollback.startsWith("min")
        ? `Your rule switched to the newest prompt, address@latest, which is ${cohort} itself.`
        : `Your rule watched overall (${pct(overall)}) while ${sliceName[low.slice]} was at ${pct(low.value)}, and pointed at address@latest, ${cohort} itself.`;
      return `Your rule watched overall (${pct(overall)}) while ${sliceName[low.slice]} was at ${pct(low.value)}.`;
    }
    case "points": {
      if (yard.points === "all-opus") return "Your routing sent routine messages to Opus at twice the price.";
      if (yard.points === "long") return item.wagon!.flagged ? "Your routing sent a short batch of corrections to Sonnet." : "Your routing sent a long routine batch to Opus at twice the price.";
      if (yard.points === "all-sonnet-max") return item.wagon!.flagged ? "Your routing sent flagged corrections to Sonnet at max effort, which doesn't clear 80%." : "Your routing paid for max effort on routine messages that clear 80% without it.";
      return "Your routing sent flagged corrections to Sonnet.";
    }
  }
}

/** A day judged by the pack, every arrival (and what follows it) taking its yard rule's route. */
export function playYard(yard: Yard, customers: readonly DayCustomer<YardItem>[], limits?: { staffMinutes: number; spendCents: number }): DayResult<YardItem> {
  const byId = { ...releaseYard, rules: { ...releaseYard.rules, kindOf: (item: YardItem) => item.id } } as unknown as AnyPack;
  const rules: Record<string, string> = {};
  for (const { item } of customers) for (let next: YardItem | undefined = item; next; next = next.next) rules[next.id] = routeFromYard(next, yard);
  return runDay(byId, rules, customers, limits) as DayResult<YardItem>;
}

/** The per-kind rules a yard amounts to, for the mission's usual save (debrief, completion, city impact). */
export function kindRules(yard: Yard): Record<string, string> {
  return Object.fromEntries(releaseYard.rules.kinds.map(({ id, sample }) => [id, routeFromYard(sample, yard)]));
}
export const yardToRules = (yard: Yard): Record<string, string> => Object.fromEntries(yardRules.map(({ id }) => [`yard:${id}`, yard[id]]));
export function rulesToYard(rules: Record<string, string | undefined> | undefined): Yard | null {
  if (!rules) return null;
  const yard = {} as Yard;
  for (const { id, options } of yardRules) {
    const stored = rules[`yard:${id}`];
    if (!stored || !options.some((option) => option.id === stored)) return null;
    yard[id] = stored;
  }
  return yard;
}
export function parseYard(raw: string | null | undefined): Yard | null {
  if (!raw) return null;
  try { return rulesToYard(JSON.parse(raw)); } catch { return null; }
}

export const normalDay = () => releaseYard.day.normal();
export const releaseDay = () => releaseYard.day.big();

// ---- What the room shows ---------------------------------------------------------------------------------------------

/** A setting on the release train: written in as one exact version (pinned), able to change underneath you (floating),
 *  or pinned to a version that isn't this release's (wrong: solid, with a red plate). */
export type CarState = { state: "empty" | "pinned" | "floating" | "wrong"; plate: string };
/** The runs slate by the bench's loco: runs per example, and one bar per run for each kind (out of 10, a tick at 8). */
export type Slate = { heading: string; kinds: readonly { slice: Slice; runs: readonly number[] }[] };
/** What has just come into the yard, before it is answered (the room shows the thing before the answer). */
export type Arriving = {
  at: Fixture;
  car?: { name: CarName; plate: string; state: "floating" | "pinned" | "wrong" };
  slices?: readonly { slice: Slice; value: number }[];
  cohort?: { prompt: string; reading: string; alarm: boolean };
  wagon?: "flagged" | "routine";
};
/** The rail yard on the release room's table (lib/scene/railyard-room.ts reads it from RoomReaction.railyard). */
export type RailyardScene = {
  /** The release on the test bench, and its three settings. */
  train: string | null;
  cars: Record<CarName, CarState>;
  /** Where the release stands: on the bench, held at a shut gate, or gone on to every customer. */
  trainAt: "eval" | "held" | "production";
  /** The prompt every customer gets, and whether a regressing one got there. */
  production: { prompt: string; bad: boolean };
  signal: { aspect: "off" | "red" | "green"; slices: { slice: Slice; value: number }[] };
  cohort: { prompt: string | null; thrown: boolean; alarm: boolean; reading: string };
  points: "opus" | "sonnet" | null;
  /** The latest batches on each siding, oldest first ("flagged" batches are the corrections). */
  sidings: { opus: ("routine" | "flagged")[]; sonnet: ("routine" | "flagged")[] };
  /** Spend so far and the budget for the batches seen (cents). */
  spend: number;
  budget: number;
  /** Wrong-address letters piled at each line. */
  harm: { production: number; cohort: number; sonnet: number };
  /** The latest action, flashing at its fixture; `id` changes with each one. */
  pulse: { id: number; at: Fixture; harm: boolean; route: string } | null;
  /** The runs slate by the loco: the latest test results shown (arriving, or the last handled). */
  slate: Slate | null;
  /** What is waiting for an answer right now (null while a result is read, or on a run). */
  arriving: Arriving | null;
  /** The stage-2 page open (the camera turns to its fixture). */
  view: Fixture | null;
};
export type YardAction = { item: YardItem; route: string };

const emptyCars = (): Record<CarName, CarState> => ({ model: { state: "empty", plate: "" }, prompt: { state: "empty", plate: "" }, eval: { state: "empty", plate: "" } });
export const emptyScene = (): RailyardScene => ({
  train: null, cars: emptyCars(), trainAt: "eval", production: { prompt: lastGood, bad: false },
  signal: { aspect: "off", slices: [] }, cohort: { prompt: null, thrown: false, alarm: false, reading: "" }, points: null,
  sidings: { opus: [], sonnet: [] }, spend: 0, budget: 0, harm: { production: 0, cohort: 0, sonnet: 0 }, pulse: null,
  slate: null, arriving: null, view: null,
});

/** How a setting looks on the train: as it reads (before an answer, or tested as written), or as written in. */
const carStateOf = (item: YardItem): "floating" | "pinned" | "wrong" => item.kind === "plated-car" ? "pinned"
  : item.car!.loose === "production" || item.car!.loose === "newer" || item.car!.loose === "older" ? "wrong" : "floating";
const slateOf = (item: YardItem): Slate => {
  const { runs, rejected, scores } = item.trial!;
  return { heading: rejected ? "REJECTED" : runs === 1 ? "1 RUN" : `${runs} RUNS`, kinds: (Object.entries(scores) as [Slice, readonly number[]][]).map(([slice, values]) => ({ slice, runs: values })) };
};
const readingOf = (at: string, slices: Partial<Record<Slice, number>>) => { const low = lowest(slices); return `${at} · ${sliceName[low.slice].toLowerCase()} ${pct(low.value)}`; };

/** The yard after these actions, in order (by hand or on a day), with what is waiting for an answer, if anything. */
export function yardSceneOf(actions: readonly YardAction[], current: YardItem | null = null, view: Fixture | null = null): RailyardScene {
  const scene = emptyScene();
  scene.view = view;
  const onTrack = (train: string) => {
    if (scene.train === train) return;
    scene.train = train; scene.cars = emptyCars(); scene.trainAt = "eval"; scene.signal = { aspect: "off", slices: [] };
  };
  actions.forEach(({ item, route }, index) => {
    const result = consequence(item, route as Route);
    const fixture = fixtureOf(item);
    scene.spend += (releaseYard.day.routeCents[route as Route] ?? 0) + (result.cents ?? 0);
    if (fixture === "coupling") {
      onTrack(item.train);
      const { name, reads, plate } = item.car!;
      scene.cars[name] = route === "pin" ? { state: "pinned", plate } : { state: carStateOf(item), plate: reads };
      if (route === "red") scene.trainAt = "held";
    } else if (fixture === "trials") {
      onTrack(item.train);
      scene.slate = slateOf(item);
      if (route === "red") scene.trainAt = "held";
    } else if (fixture === "signal") {
      onTrack(item.train);
      const values = means(item.score!.slices);
      scene.signal = { aspect: route === "green" ? "green" : route === "red" ? "red" : "off",
        slices: (Object.entries(values) as [Slice, number][]).map(([slice, value]) => ({ slice, value })) };
      if (route === "green") {
        scene.trainAt = "production";
        scene.production = { prompt: item.train, bad: item.kind === "slice-under" };
        if (result.stake) scene.harm.production += 1;
      } else if (route === "red") scene.trainAt = "held";
    } else if (fixture === "switch") {
      const { cohort, slices, at, was } = item.window!;
      // Thrown back to address-v17 (a rollback, or already there after one), or put back on the candidate it came from.
      const back = route === "rollback" || (cohort === lastGood && route !== "red");
      const prompt = route === "red" && was ? was : back ? lastGood : cohort;
      const breach = item.kind === "window-breach" || (route === "red" && !!was);
      scene.cohort = { prompt, thrown: prompt === lastGood, alarm: !back && breach, reading: readingOf(at, slices) };
      if (route === "red" && item.kind === "window-breach") scene.signal = { ...scene.signal, aspect: "red" };
      if (result.stake) scene.harm.cohort += 1;
    } else {
      scene.budget += wagonShareCents(item.wagon!);
      const kind: "flagged" | "routine" = item.wagon!.flagged ? "flagged" : "routine";
      // Sonnet at max effort (`pin` at the points) takes the Sonnet siding.
      const siding = route === "opus" ? "opus" : route === "sonnet" || route === "pin" ? "sonnet" : null;
      if (siding) {
        scene.points = siding;
        scene.sidings[siding] = [...scene.sidings[siding], kind].slice(-6);
      } else scene.points = null;
      if (result.stake) scene.harm.sonnet += 1;
    }
    scene.pulse = { id: index + 1, at: fixture, harm: !result.correct, route };
  });
  if (current) {
    const at = fixtureOf(current);
    if (at === "coupling") {
      onTrack(current.train);
      scene.arriving = { at, car: { name: current.car!.name, plate: current.car!.reads, state: carStateOf(current) } };
    } else if (at === "trials") {
      onTrack(current.train);
      scene.slate = slateOf(current);
      scene.arriving = { at };
    } else if (at === "signal") {
      onTrack(current.train);
      scene.arriving = { at, slices: (Object.entries(means(current.score!.slices)) as [Slice, number][]).map(([slice, value]) => ({ slice, value })) };
    } else if (at === "switch") {
      const { cohort, slices, at: time } = current.window!;
      scene.arriving = { at, cohort: { prompt: cohort, reading: readingOf(time, slices), alarm: lowest(slices).value < .8 } };
    } else scene.arriving = { at, wagon: current.wagon!.flagged ? "flagged" : "routine" };
  }
  return scene;
}

/** Whether the sound yard sends this arrival right (the checks use it). */
export const soundAgrees = (item: YardItem) => routeFromYard(item, soundYard) === correctRoute(item);

export type { CarName, Concept, Fixture, Route, Slice, YardItem };
