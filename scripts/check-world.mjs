// Use a local production export. Run with --posters to refresh the loading images from the live scene.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin = process.env.CERTCITY_URL || "http://127.0.0.1:48273/";
const posters = process.argv.includes("--posters");
const browser = await chromium.launch({ channel: "chromium", headless: true });
const errors = [];

async function open(phone, preset = "day", route = "", corruptSidecar = false) {
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 3 : 1,
    reducedMotion: posters ? "reduce" : "no-preference",
  });
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" || message.text().includes("Character assets unavailable")) errors.push(message.text());
  });
  await page.addInitScript(light => {
    if (light === "twilight") {
      Date.prototype.getHours = () => 19;
      Date.prototype.getMinutes = () => 54;
    } else localStorage.setItem("certcity.time-of-day.v1", light);
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener("observe", event => {
      const renderer = event.detail;
      if (!renderer.isWebGLRenderer) return;
      const draw = renderer.render;
      renderer.render = function (scene, camera) {
        const shadow = this.shadowMap.needsUpdate;
        draw.call(this, scene, camera);
        window.world = { renderer, scene, camera };
        if (!shadow) window.frameStats = { ...renderer.info.render };
        if (window.captureFrame) {
          window.poster = renderer.domElement.toDataURL("image/webp", .84);
          window.captureFrame = false;
        }
      };
    });
  }, preset);
  if (corruptSidecar) {
    await page.route("**/models/city-view/bodies.bin", route => route.fulfill({ body: Buffer.alloc(10) }));
  }
  await page.goto(new URL(route, origin).href);
  await page.waitForSelector('[data-world-state="ready"]');
  await page.waitForFunction(() => window.world?.scene.getObjectByName("Dressed person"));
  return page;
}

async function verifyPeople(page) {
  const stats = await page.evaluate(() => {
    let people = 0, blocks = 0;
    const levels = new Set(), bodies = new Set();
    window.world.scene.traverseVisible(object => {
      if (object.userData.actorFallback) blocks++;
      if (!object.isSkinnedMesh) return;
      if (object.geometry.getAttribute("cloth")) {
        people++;
        bodies.add(object.material.name);
        levels.add(object.geometry.index.count / 3);
      }
    });
    const resources = performance.getEntriesByType("resource");
    const bytes = suffix => resources.filter(entry => new URL(entry.name).pathname.endsWith(suffix))
      .reduce((sum, entry) => sum + entry.decodedBodySize, 0);
    return { people, blocks, bodies: [...bodies], levels: [...levels], js: bytes(".js"), models: bytes(".glb") + bytes(".bin"),
      calls: window.frameStats?.calls, triangles: Math.round(window.frameStats?.triangles ?? 0) };
  });
  assert(stats.people > 0, "No production character rigs");
  assert.equal(stats.blocks, 0, "A fallback body was visible");
  console.log(stats);
  return stats;
}

async function capture(phone, light) {
  const page = await open(phone, light);
  await page.waitForSelector('[data-olive-art="ready"]');
  await page.evaluate(() => {
    window.captureFrame = true;
    const { renderer, scene, camera } = window.world;
    renderer.render(scene, camera);
  });
  await verifyPeople(page);
  const image = await page.evaluate(() => window.poster);
  assert(image.startsWith("data:image/webp;base64,"));
  const file = `public/brand/city-poster-${light}-${phone ? "portrait" : "landscape"}.webp`;
  await writeFile(file, Buffer.from(image.split(",")[1], "base64"));
  await page.close();
}

async function checkCity(phone) {
  const page = await open(phone);
  await page.waitForSelector('[data-olive-art="ready"]');
  await page.waitForFunction(() => !!window.frameStats);
  const initial = await verifyPeople(page);
  assert.deepEqual(initial.bodies.sort(), ["MI_Superhero_Female", "MI_Superhero_Male"]);
  assert(initial.levels.includes(1350), "Overview mesh not in use");
  const fullWidth = await page.locator(".world-canvas").evaluate(canvas => canvas.width);
  await page.getByText("Meet the people").click();
  assert.equal(await page.locator(".city-welcome-case:visible").count(), 5);
  await page.getByText("Back to first mission").click();
  await page.getByText("Explore the city").click();
  await page.getByLabel("Hide city controls").click();
  await page.getByLabel("Show city controls").waitFor();
  await page.keyboard.press("Escape");
  await page.getByLabel("Hide city controls").waitFor();
  await page.getByRole("button", { name: "Environment and sound" }).click();
  await page.getByRole("slider").fill("37");
  assert.equal(await page.evaluate(() => localStorage.getItem("certcity.volume.v1")), "0.37");
  for (const mode of ["clear", "rain", "snow"]) await page.getByRole("button", { name: new RegExp("Weather: " + mode) }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search places" }).click();
  await page.getByRole("searchbox").fill("Jordan");
  await page.locator(".place-row").filter({hasText:"Maplewood School"}).waitFor();
  await page.keyboard.press("Escape");
  const cafe = page.locator(".map-marker:visible").filter({ hasText: "Olive & Rye" }).first();
  await cafe.click();
  await page.locator(".inspection-panel").waitFor();
  await page.waitForFunction(() => window.world.camera.zoom > 1.1);
  await page.waitForTimeout(1300);
  const close = await verifyPeople(page);
  if (!phone) assert(close.levels.some(level => level > 12000), "Close-up did not restore the full rig");
  assert.equal(await page.locator(".world-canvas").evaluate(canvas => canvas.width), fullWidth);
  await page.getByRole("button", { name: /Talk to Micah/ }).click();
  await page.locator("dialog[open]").first().waitFor();
  await page.close();
}

try {
  for (const phone of [false, true]) {
    if (posters) {
      for (const light of ["day", "night", "dawn", "dusk", "twilight"]) await capture(phone, light);
    } else await checkCity(phone);
  }
  if (!posters) {
    const guest = await open(false);
    await guest.getByRole("button", { name: "Start your first mission" }).click();
    await guest.getByRole("button", { name: "Start the task" }).waitFor();
    assert.equal(await guest.evaluate(() => localStorage.getItem("certcity.city.active-assignment.v1")), null);
    await guest.close();
    const trial = await open(true);
    await trial.setViewportSize({ width: 320, height: 568 });
    const click = name => trial.getByRole("button", { name, exact: true }).first().click();
    await click("Meet the people");
    await trial.locator(".city-welcome-case").first().click();
    const enter = trial.getByRole("button", {name:"Enter building", exact:true}).first();
    await enter.waitFor();
    const box = await enter.boundingBox();
    assert(box.y >= 0 && box.y + box.height <= 568, "Entry button outside the phone viewport");
    assert(!await trial.locator(".assignment-card").first().evaluate(el => [...el.childNodes].some(n => n.textContent === "0")));
    await click("Minimize place details");
    assert(!await enter.isVisible());
    await click("Expand place details");
    const portrait = await trial.locator(".person-portrait").innerHTML();
    await enter.click();
    await trial.locator(".conversation-portrait").waitFor();
    assert.equal(await trial.locator(".conversation-portrait").innerHTML(), portrait);
    await click("What do I do with each reply?");
    await click("Conversation history");
    await trial.locator(".conversation-history").waitFor();
    await click("Start the task");
    await trial.locator("[data-room-answers]").first().waitFor();
    await trial.waitForTimeout(500);
    await trial.getByRole("button",{name:/Check a source/}).click();
    await click("Bulletin, this year");
    await trial.locator("[data-room-answers] button").first().click();
    await click("Undo");
    await trial.locator("[data-room-answers] button").last().click();
    await trial.locator("[data-commit]").click();
    await trial.getByText(/1 of 5/).first().waitFor({state:"attached"});
    await trial.goto(origin);
    await trial.locator("#city-next-assignment").waitFor();
    await trial.locator("#district-toggle").filter({ hasText: "Maplewood" }).waitFor();
    assert.equal(await trial.evaluate(() => localStorage.getItem("certcity.city.active-assignment.v1")), null);
    await click("Missions");
    assert.equal(await trial.locator(".journal-feature-title").textContent(), "Prepare enrollment replies");
    await click("Resume mission");
    await trial.getByText("Resumed on this device").first().waitFor({state:"attached",timeout:8000});
    await trial.getByText(/1 of 5/).first().waitFor({state:"attached"});
    await trial.close();
    const recovery = await open(false, "day", "", true);
    const original = await verifyPeople(recovery);
    assert(original.levels.every(level => level > 12000), "Damaged sidecar should keep the original bodies");
    await recovery.close();
    const exam = await open(false);
    await exam.getByRole("link", { name: "Choose by exam" }).click();
    await exam.locator(".city-exam-list button").first().click();
    await exam.getByRole("button", { name: "Skip for now" }).click();
    await exam.locator("#city-next-assignment").waitFor();
    await exam.locator(".certification-nav").click();
    await exam.locator(".mission-journal[open] .journal-section").first().waitFor();
    await exam.close();
    for (const shift of ["central-library", "market-bulletin", "dispatch"]) {
      const page = await open(false, "day", "?shift=" + shift);
      await page.waitForSelector(shift === "dispatch" ? '[data-scene="depot"]' : '[data-scene="mission"]');
      await verifyPeople(page);
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
