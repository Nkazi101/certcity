// Run against a production export. Two independent browsers use Supabase JS,
// with Auth sessions and the PostgREST transport isolated from real accounts.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import env from "@next/env";

env.loadEnvConfig(process.cwd());
const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
const origin = process.env.CERTCITY_URL || "http://127.0.0.1:48273/";
const rows = new Map();
const user = "00000000-0000-4000-a000-000000000001";
const errors = [];
const disconnected = new Set();
const browser = await chromium.launch({ channel: "chromium" });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn) {
  for (let i = 0; i < 100; i++) {
    if (fn()) return;
    await pause(100);
  }
  assert.fail("Timed out waiting for sync. Received " + [...rows.keys()].join(", "));
}
const key = id => "certcity.shift.v1.draft-" + id;
const value = id => JSON.parse(rows.get(key(id))?.payload ?? "null")?.value;
async function device(phone, id = user) {
  const p = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, reducedMotion: "reduce" });
  p.setDefaultTimeout(15000);
  p.on("pageerror", e => errors.push(e.message));
  await p.addInitScript(({ storage, id }) => {
    localStorage.setItem(storage, JSON.stringify({ access_token: "fixture", refresh_token: "fixture",
      expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id, email: "draft@example.test" } }));
  }, { storage: "sb-" + url.hostname.split(".")[0] + "-auth-token", id });
  await p.route("**/*", async route => {
    const request = route.request();
    const target = new URL(request.url());
    if (target.origin === new URL(origin).origin) return route.continue();
    if (target.origin !== url.origin) return route.abort();
    if (!target.pathname.endsWith("/learner_progress")) return route.fulfill({ json: [] });
    if (disconnected.has(p)) return route.fulfill({ status: 400, json: { message: "offline fixture" } });
    const eq = field => target.searchParams.get(field)?.slice(3);
    const verb = request.method();
    if (verb !== "POST") assert.equal(eq("user_id"), id);
    if (verb === "GET") return route.fulfill({ json: [...rows.values()].filter(row => row.user_id === id) });
    const data = request.postDataJSON();
    const name = data.save_key ?? eq("save_key");
    const row = rows.get(name);
    if (verb === "POST") {
      assert.equal(data.user_id, id);
      if (row) return route.fulfill({ status: 409, json: { code: "23505" } });
      rows.set(name, { ...data, revision: 1 });
    } else {
      assert.equal(verb, "PATCH");
      if (!row || row.user_id !== id || row.revision !== Number(eq("revision"))) return route.fulfill({ json: [] });
      rows.set(name, { ...row, ...data });
    }
    return route.fulfill({ json: [{ revision: rows.get(name).revision }] });
  });
  return p;
}
const click = (page, name) => page.getByRole("button", { name, exact: true }).first().click();
try {
  const phone = await device(true);
  await phone.goto(origin);
  await click(phone, "Start your first mission");
  await click(phone, "Start the task");
  await phone.locator("[data-room-answers] > button").first().waitFor();
  await phone.locator("[data-source-picker]").click();
  await click(phone, "Bulletin, this year");
  await pause(550);
  await phone.locator("[data-room-answers] > button").first().click();
  await until(() => value("pending-enrollment-table") && value("resume"));
  const desktop = await device(false);
  await desktop.goto(origin);
  await desktop.locator("#city-next-assignment").click();
  await desktop.locator("[data-commit]").waitFor();
  await pause(550);
  disconnected.add(desktop);
  await click(desktop, "Undo");
  await desktop.locator("[data-room-answers] > button").last().click();
  await desktop.locator("[data-commit]").click();
  await desktop.getByRole("button", { name: "Account, sync needs attention" }).first().waitFor();
  assert.equal(value("hand-enrollment-table").moves.length, 0);
  disconnected.delete(desktop);
  await desktop.evaluate(() => window.dispatchEvent(new Event("online")));
  await until(() => value("hand-enrollment-table")?.moves.length === 1 && value("pending-enrollment-table") === null);
  await phone.evaluate(() => window.dispatchEvent(new Event("focus")));
  await phone.getByText(/^1 of 5 done/).first().waitFor({ state: "attached" });
  assert.equal(await phone.locator("[data-commit]").count(), 0);
  await phone.reload();
  await phone.getByText(/^1 of 5 done/).first().waitFor({ state: "attached" });
  assert(!rows.has("certcity.city.active-assignment.v1"));
  // Actual intermediate work changes the graded outcome. Check the arrangement,
  // line IDs and action in independent profiles against one progress store.
  const begin = async id => {
    await phone.goto(origin + "?shift=" + id);
    await click(phone, "Start the task");
  };
  const resume = async id => {
    await desktop.goto(origin + "?shift=" + id);
    await desktop.locator("[data-shift-panel]").first().waitFor();
  };
  await begin("permit-intake");
  const slot = (page, index) => page.getByRole("button", { name: new RegExp("^Slot " + index + " holds") });
  await slot(phone, 1).click();
  await slot(phone, 3).click();
  await phone.getByRole("button", { name: /^Slot 1 holds .*landed 3.*Pick up to move/ }).waitFor();
  const arrangement = await slot(phone, 1).getAttribute("aria-label");
  await phone.locator("[data-room-answers] > button").last().click();
  await until(() => value("work-permit-intake")?.action);
  await resume("permit-intake");
  await desktop.locator("[data-commit]").waitFor();
  assert.equal(await slot(desktop, 1).getAttribute("aria-label"), arrangement);
  await desktop.reload();
  await desktop.locator("[data-commit]").click();
  await desktop.locator("[data-review]").waitFor();
  await until(() => value("work-permit-intake") === null);
  await begin("supplier-ledger");
  await phone.getByRole("button", { name: /^Ring sourdough/ }).click();
  await until(() => value("work-supplier-ledger")?.rung.length === 1);
  await resume("supplier-ledger");
  await desktop.getByText(/1 of 2 lines · \$36.00 so far/).waitFor();
  await desktop.getByRole("button", { name: /^Ring brioche/ }).click();
  await click(desktop, "Total");
  await desktop.locator("[data-room-answers] > button").last().click();
  await until(() => value("work-supplier-ledger")?.action);
  await phone.reload();
  await phone.locator("[data-commit]").waitFor();
  await click(phone, "Recheck lines");
  assert.equal(await phone.locator("[data-commit]").count(), 0);
  await click(phone, "Undo last line");
  await phone.getByText(/1 of 2 lines · \$36.00 so far/).waitFor();
  // The evidence links and annotations are part of the unfinished case.
  // They can be revised after a device switch and are retired at submission.
  await begin("central-library");
  await phone.getByRole("button", { name: /pick up a thread/ }).first().click();
  await phone.getByRole("list", { name: "Records on the desk" }).getByRole("button").first().click();
  await until(() => Object.keys(value("notes-central-library")?.links ?? {}).length);
  await resume("central-library");
  await desktop.getByText(/1 linked · Review or change/).waitFor();
  await desktop.locator("[data-answer]").first().click();
  await desktop.locator("[data-commit]").click();
  await until(() => value("notes-central-library") === null);
  await begin("notice-pilot");
  await phone.locator("[data-mark]").first().click();
  await until(() => value("notes-notice-pilot")?.marked === 0);
  await resume("notice-pilot");
  assert.equal(await desktop.locator("[data-mark]").first().getAttribute("aria-pressed"), "true");
  await desktop.locator("[data-answer]").first().click();
  await desktop.locator("[data-commit]").click();
  await until(() => value("notes-notice-pilot") === null);
  await desktop.close();
  await phone.close();
  const other = await device(false, "00000000-0000-4000-a000-000000000002");
  await other.goto(origin);
  await other.getByRole("button", { name: "Start your first mission" }).waitFor();
  assert.equal(await other.locator("#city-next-assignment").count(), 0);
  await other.close();
  const guest = await browser.newPage({ reducedMotion: "reduce" });
  guest.on("pageerror", e => errors.push(e.message));
  guest.setDefaultTimeout(10000);
  const shift = async id => {
    await guest.goto(origin + "?shift=" + id);
    await guest.locator("[data-shift-panel]").first().waitFor({ state: "attached" });
  };
  for (const id of ["dispatch", "front-office"]) {
    await shift(id);
    await click(guest, "Start mission 1");
    if (id === "dispatch") await click(guest, "Run the lookup");
    await guest.locator("[data-route]").first().click();
    await guest.locator("[data-commit]").click();
    await guest.locator("[data-correct] .button-primary").first().click();
    await shift(id);
    await guest.getByRole("heading", { name: /2 of 5/ }).waitFor();
    assert.equal(await guest.evaluate(id => localStorage.getItem("certcity.shift.v1." + id), id), null);
  }
  await shift("archive-index");
  await click(guest, "Start the task");
  const keyword = guest.getByRole("button", { name: /Keyword search/ }).first();
  await keyword.waitFor();
  await keyword.click();
  await guest.locator("[data-commit]").click();
  await guest.waitForFunction(key => JSON.parse(localStorage.getItem(key) || "null")?.value?.moves.length === 1, key("hand-archive-index"));
  await shift("archive-index");
  await guest.locator("[data-shift-panel]").filter({ hasText: "1 of 6 done" }).waitFor({ state: "attached" });
  await guest.evaluate(() => {
    localStorage.setItem("certcity.shift.v1.dispatch", JSON.stringify({ version: 1, shifts: [
      { id: "2026-01-01", number: 1, date: "2026-01-01", missed: [], proof: {} },
    ], concepts: {} }));
    localStorage.removeItem("certcity.shift.v1.draft-counter-dispatch");
  });
  await shift("dispatch");
  const rule = guest.locator("[data-shift-panel] select").first();
  const [chosen] = await rule.selectOption({ index: 1 });
  await shift("dispatch");
  assert.equal(await rule.inputValue(), chosen);
  await guest.close();
  assert.deepEqual(errors, []);
  console.log("Signed-in phone → desktop → phone, pending choice, undo, confirmed reply, evidence links, notes, account isolation, both counters, partial rules and the archive passed.");
} finally {
  await browser.close();
}
