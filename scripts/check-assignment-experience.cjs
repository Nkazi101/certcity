const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

require.extensions[".ts"] = (module, file) => {
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(code.outputText, file);
};

// Run against the static export, with the same local server as check:drafts.
const { chromium } = require("playwright");
const { missionPacks } = require("../lib/missions/packs/index.ts");
const { probes } = require("../lib/missions/field-notes.ts");
const { replays } = require("../lib/missions/case-replays.ts");
const { professionalCases } = require("../lib/claude/cases/professional.ts");
const { startingCase, replayCasework } = require("../lib/claude/casework.ts");
const assignmentIds = [...missionPacks.map(pack => pack.id), "front-office", "dispatch", "support-pilot"];
for (const collection of [probes, replays]) assert.deepEqual(Object.keys(collection).sort(), [...assignmentIds].sort());
for (const id of assignmentIds) {
  assert.ok(probes[id][probes[id][3] + 1]);
  assert.ok(replays[id].length >= 4 && replays[id].slice(2).every(path => path.length >= 3));
}
const pilot = professionalCases["support-pilot"];
const blank = startingCase(pilot);
const record = values => replayCasework(pilot, { ...blank, ...values }).output[0][1];
assert.doesNotMatch(record({}), /null|0\.0|before staff|first unauthorized/);
assert.match(record({ candidate: "C" }), /Not evaluated/);
assert.match(record({ candidate: "C", close: "Staff before closure" }), /2\.1 s/);
assert.match(record({ candidate: "A", close: "Staff before closure", stop: 0 }), /Stop on the first/);

const origin = process.env.CERTCITY_URL || "http://127.0.0.1:48273/";
// One full journey through the checklist, including the learner's own earlier case.
async function enrollmentWeek(page, button) {
  const next = page.locator("[data-review] .button-primary:visible").first();
  await next.click();
  for (let index = 1; index < 5; index++) {
    await page.locator("[data-source-picker]").click();
    await button("Bulletin, this year").click();
    await page.locator("[data-room-answers] > button").first().click();
    await page.locator("[data-commit]").click();
    await next.click();
  }
  await button("Skip the questions").click();
  await button("Start the task").click();
  await page.getByText(/A case for this rule/).first().waitFor();
  const pages = [[0], [0], [1, 1], [1, 1], [1, 0], [2]];
  for (const [index, rows] of pages.entries()) {
    for (const [row, choice] of rows.entries()) {
      await page.getByRole("radiogroup").nth(row).getByRole("radio").nth(choice).click();
    }
    if (index < pages.length - 1) await button(/^Next:/).click();
  }
  await button("Run a normal morning").click();
  const week = button(/Go to enrollment week/);
  await week.click();
  await button("Start the task").click();
  await button(/Her time holds/).click();
  const transfer = page.locator("[data-transfer]");
  await transfer.locator("summary").click();
  await transfer.locator("button").first().click();
  await button("Check my reasoning").click();
  assert.match(await transfer.innerText(), /Right\./);
}

// Visit every ticket of the initial shift, including follow-ups. A resume
// between the first two moves forces replay of the first grade.
async function finishShift(page, id, roomState) {
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" }).first();
  const feedback = page.locator("[data-review] [data-correct][role=status]").first();
  const read = suffix => page.evaluate(suffix => JSON.parse(localStorage.getItem("certcity.shift.v1." + suffix) || "null"), suffix);
  const grades = [];
  for (let i=1; i<=24; i++) {
    await feedback.waitFor();
    const correct = await feedback.getAttribute("data-correct") === "true";
    grades.push(correct);
    await roomState(id, correct ? "accepted" : "review");
    const record = (await read(id))?.shifts.at(-1);
    const progress = (await read("draft-hand-" + id))?.value;
    if (record) {
      assert.equal(progress, null, "Completed checkpoint still active");
      assert.equal(record.served, missionPacks.find(p => p.id === id).content.size(1));
      if (record.served === grades.length) assert.equal(record.correct, grades.filter(Boolean).length, "Result and record differ");
      console.log("SHIFT",id, grades.length, "moves", record.correct + "/" + record.served);
      return;
    }
    assert.equal(progress.moves.length, i, "Decision missing from saved shift");
    if (i === 1) await page.reload();
    else await page.locator("[data-review] .button-primary:visible").first().click();
    await page.locator("[data-case-desk]:not([data-review])").waitFor();
    if (id === "supplier-ledger") {
      const total = button("Total");
      if (await total.isVisible()) {
        const keys = page.getByRole("button", { name: /^Ring / }).and(page.locator(":enabled"));
        while (await keys.count()) await keys.first().click();
        await total.click();
      } else if (await button("Run the check").isVisible()) await button("Run the check").click();
    }
    if (id === "enrollment-table") {
      await page.locator("[data-source-picker]").click();
      await button("Bulletin, this year").click();
    }
    const task = page.locator("[data-case-task]").first();
    if (await task.count()) {
      if (id === "central-library") {
        const facts = page.getByRole("button", {name:/pick up a thread/});
        for (let j=0; j<await facts.count(); j++) {
          await facts.nth(j).click();
          await button("No matching record").click();
        }
      } else {
        if (await task.locator("summary").count()) await task.locator("summary").first().click();
        await task.locator("[data-mark]").last().click();
      }
    }
    await page.locator("[data-room-answers] > [data-answer]").first().click();
    const commit = page.locator("[data-commit]");
    if (await page.locator("[data-sign]").count()) {
      assert.equal(id,"market-bulletin");
      assert.ok(await commit.isDisabled());
      await page.locator("[data-sign]").click();
      await page.reload();
      await page.locator("[data-commit]:enabled").waitFor();
    }
    await roomState(id,"routed");
    await commit.click();
  }
  assert.fail("Unexpected number of follow-ups");
}

async function finishCounter(page,id,roomState) {
  const feedback = page.locator("[data-shift-panel] [role=status][data-correct]").first();
  let correct = 0;
  for (let i=0; i<15; i++) {
    const action = page.locator("[data-follow], [data-reveal], [data-route], [data-slot], [data-shift-panel] [role=status][data-correct]").first();
    await action.waitFor();
    if (await feedback.isVisible()) {
      const right = await feedback.getAttribute("data-correct") === "true";
      await roomState(id,right ? "accepted" : "review");
      if (right) correct++;
      const next = feedback.locator(".button-primary");
      const end = (await next.innerText()).includes("Finish the mission");
      await next.click();
      if (end) {
        const record = await page.evaluate(id => JSON.parse(localStorage.getItem("certcity.shift.v1." + id)).shifts.at(-1),id);
        assert.equal(record.correct,correct);
        console.log("SHIFT",id,record.correct + "/" + record.served);
        return;
      }
    } else if (await page.locator("[data-follow]").count()) await action.click();
    else if (await page.locator("[data-reveal]").count()) {
      await action.click();
      await page.locator("[data-reveal]").waitFor({state:"detached"});
    } else {
      if (await page.locator("[data-slot]").count()) {
        while (await page.locator("[data-parcel]:enabled").count()) {
          await page.locator("[data-parcel]:enabled").first().click();
          await page.locator("[data-slot]:enabled").first().click();
        }
      } else await page.locator("[data-route]").first().click();
      await roomState(id,"routed");
      await page.locator("[data-commit]").click();
    }
  }
  assert.fail("Unexpected counter sequence");
}

async function run() {
  const browser = await chromium.launch({ channel: "chromium" });
  const phone = !process.env.DESKTOP;
  const viewport = phone ? { width: 390, height: 844 } : { width: 1366, height: 768 };
  const page = await browser.newPage({ viewport, isMobile: phone, hasTouch: phone, reducedMotion: "reduce" });
  const failures = [];
  const coverage = [];
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" }).first();
  page.on("pageerror", err => failures.push(err.message));
  page.setDefaultTimeout(10000);
  const roomState = async (id,status) => {
    const canvas = page.locator('canvas[data-desk-work^="' + id + '/' + status + '/"]').first();
    await canvas.waitFor({ state: "attached" });
    return canvas.getAttribute("data-desk-work");
  };
  try {
    for (const id of assignmentIds) {
      if (process.env.ONLY && !process.env.ONLY.split(",").includes(id)) continue;
      try {
        await page.goto(origin + "?" + (id === "support-pilot" ? "pathway=architect-professional&mission=support-pilot" : "shift=" + id));
        const checkStudy = async () => {
          const link = page.locator("[data-study]").first();
          await link.click();
          const lesson = page.locator("dialog[open]").filter({has: page.getByRole("button", {name:"Continue working"})}).last();
          await lesson.waitFor();
          assert.ok((await lesson.locator("h2").first().textContent()).trim().length > 3);
          assert.ok(await lesson.locator("a").count() || await lesson.locator("p").count());
          await lesson.getByRole("button", {name:"Continue working"}).click();
          await page.waitForTimeout(100);
          const sizes = await page.evaluate(() => {
            const desk = document.querySelector("dialog[open]:has([data-pilot]), [data-shift-panel]");
            const rect = desk.getBoundingClientRect();
            const frame = document.querySelector(".world-scene").getBoundingClientRect();
            const paper = desk.querySelector("[data-case-desk]") ?? desk;
            return [Math.round(100*rect.width*rect.height/(innerWidth*innerHeight)), paper.scrollWidth-paper.clientWidth, Math.round(frame.width*frame.height/(innerWidth*innerHeight)*100)];
          });
          if (!coverage.some(entry => entry.id === id)) coverage.push({ id, sheet: sizes[0], room: sizes[2] });
          assert.ok(sizes[0] <= (phone ? 61 : 39), "Panel coverage " + sizes);
          assert.ok(sizes[1] <= 2, "Horizontal overflow " + sizes);
          assert.ok(sizes[2] >= (phone ? 39 : 61), "Room coverage " + sizes);
        };
        if (id === "support-pilot") {
          await button(/Skip to the pilot/).click();
          const output = page.locator(".casework .case-draft-paper pre");
          await output.waitFor({ state: "visible" });
          await checkStudy();
          await output.scrollIntoViewIfNeeded();
          assert.match(await output.innerText(), /Choose a pilot candidate/);
          const firstTopic = await page.locator("[data-study]").first().textContent();
          await page.locator('[data-field="candidate"] select').selectOption("C");
          await button(/Next.*Dispute queue/).click();
          assert.notEqual(await page.locator("[data-study]").first().textContent(), firstTopic);
          await checkStudy();
          await page.locator('[data-field="close"] select').selectOption("Staff before closure");
          assert.match(await output.innerText(), /Predict the total below/);
          await page.locator('[data-field="owner"] select').selectOption("Staffed queue");
          await button(/Next.*Stop condition/).click();
          await page.locator('[data-field="stop"] input').fill("0");
          assert.match(await output.innerText(), /Stop on the first unauthorized closure/);
          assert.match(await roomState(id,"routed"), /\/40$/);
          if (process.env.FULL) {
            await page.reload();
            await button(/Continue at the pilot/).click();
            await roomState(id, "routed");
            assert.match(await output.innerText(), /Stop on the first unauthorized closure/);
          }
          await button("Simulate the plan").click();
          await roomState(id,"review");
        } else if (id === "dispatch" || id === "front-office") {
          await button("Start mission 1").click();
          if (id === "dispatch") await button("Run the lookup").click();
          await checkStudy();
          await page.locator("[data-route]").last().click();
          await checkStudy();
          assert.equal(await page.locator("[data-route]").last().getAttribute("aria-pressed"), "true");
          await roomState(id,"routed");
          await page.reload();
          await roomState(id,"routed");
          await page.locator("[data-commit]").click();
        } else {
          await button("Start the task").click();
          if (id === "supplier-ledger") {
            await button(/^Ring sourdough/).click();
            await button(/^Ring brioche/).click();
            await button("Total").click();
          }
          await checkStudy();
          if (id === "enrollment-table") {
            await page.locator("[data-flag] button").click();
            await button("Bulletin, this year").click();
            await button(/Compare another source/).waitFor();
            // Closing the eight-paper picker changes the sheet height. Wait
            // for ResizeObserver to remove the jump once all six routes fit.
            await button(/^See .*choices/).waitFor({ state: "hidden" });
            const lastRow = await page.locator("[data-answer]").last().boundingBox();
            assert.ok(lastRow.y + lastRow.height <= viewport.height);
          } else if (id === "market-close") {
            await page.locator("[data-flag] button").click();
            await page.locator("[data-papers][open]").waitFor();
            await page.locator("[data-papers] > summary").click();
          }
          const answers = page.locator("[data-room-answers] > button[aria-pressed]");
          assert.ok(await answers.count() > 1);
          const jump = button(/^See .*choices/);
          if (await jump.isVisible()) await jump.click();
          const aux = page.locator("[data-shift-panel] details.work-aid > summary").first();
          if (await aux.isVisible()) { await aux.click(); await aux.click(); }
          await button("Expand").click();
          await button("Show room").waitFor();
          const wide = await page.locator("[data-shift-panel]").boundingBox();
          assert.ok(wide.height > viewport.height * .9 && wide.width >= Math.min(720, viewport.width - 2), "Expanded document");
          if (phone && ["central-library", "supplier-ledger", "activity-kit"].includes(id)) {
            await page.addStyleTag({ content: "html {font-size:200% !important}" });
            await page.setViewportSize({ width: 844, height: 390 });
            await button("Show room").waitFor();
            await page.setViewportSize(viewport);
          }
          await button("Show room").click();
          await answers.last().focus();
          await page.keyboard.press("Enter");
          const selected = await answers.last().textContent();
          const task = page.locator("[data-case-task]").first();
          const route = await roomState(id,"routed");
          if (await task.count()) {
            assert.ok(await page.locator("[data-commit]").isDisabled(), "Incomplete evidence was accepted");
            await page.locator("[data-required]").click();
            if (id === "central-library") {
              await button(/pick up a thread/).click();
              await page.getByRole("list", { name: "Records on the desk" }).getByRole("button").first().click();
            } else {
              await task.locator("[data-mark]").first().click();
            }
            await page.waitForFunction(old => document.querySelector("canvas[data-desk-work]")?.dataset.deskWork !== old, route);
          }
          const draft = await roomState(id, "routed");
          if (phone) {
            await page.reload();
            assert.equal(await roomState(id,"routed"), draft, "Draft layout lost on resume");
            await page.locator("[data-commit]:enabled").waitFor();
          }
          if (id === "enrollment-table") assert.match(await page.locator("[data-commit]").innerText(), /Request new draft/);
          await checkStudy();
          assert.equal(await answers.last().getAttribute("aria-pressed"), "true");
          assert.equal(await answers.last().textContent(), selected);
          await page.locator("[data-commit]").click();
          const feedback = page.locator("[data-review] [data-correct][role=status]").first();
          await feedback.waitFor();
          const correct = (await feedback.innerText()).includes("Right.");
          await roomState(id, correct ? "accepted" : "review");
          const receipt = await page.locator("[data-shift-panel]").boundingBox();
          if (phone) assert.ok(receipt.height <= viewport.height * .33, "Result covers room");
          assert.match(await feedback.innerText(), /Right\.|Not quite\./);
          assert.ok((await feedback.boundingBox()).y < viewport.height, "Feedback starts outside viewport");
        }
        const replay = page.locator("[data-replay]").first();
        await replay.locator("summary").click();
        await replay.locator(".field-options button").last().click();
        await replay.getByRole("button", { name: /Follow the result/ }).click();
        assert.equal(await replay.locator("li").count(), 2);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
        if (process.env.FULL && missionPacks.some(p => p.id === id)) await finishShift(page,id,roomState);
        else if (process.env.FULL && ["dispatch","front-office"].includes(id)) await finishCounter(page,id,roomState);
        else if (id === "enrollment-table") await enrollmentWeek(page, button);
        console.log("PASS", id);
      } catch (err) {
        const message = id + " " + err.message.slice(0, 360);
        console.error(message);
        failures.push(message);
      } finally {
        await page.setViewportSize(viewport);
        await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      }
    }
    assert.deepEqual(failures, []);
    if (!process.env.ONLY) {
      assert.equal(coverage.length, 36);
      const sorted = coverage.map(entry => entry.sheet).sort((a,b) => a-b);
      console.log(`${coverage.length} stations · median panel ${(sorted[17]+sorted[18])/2}% · smallest room ${Math.min(...coverage.map(entry => entry.room))}%`);
    }
  } finally { await browser.close(); }
}
run().catch(error => {console.error(error); process.exitCode = 1;});
