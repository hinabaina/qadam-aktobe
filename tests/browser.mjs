import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { scenario, roles, experiment } from "../src/logic/mission.ts";
const host = process.env.BASE || "http://127.0.0.1:3000";
const out = process.env.OUT || "test-results";
assert(
  ["127.0.0.1", "localhost", "[::1]"].includes(new URL(host).hostname),
  "Only run against a clean local test instance.",
);
assert(
  process.env.QADAM_TEST_INSTANCE === "1",
  "Use a separate disposable QADAM_DB; confirm with QADAM_TEST_INSTANCE=1. This script creates synthetic records.",
);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  headless: true,
  args: ["--disable-dev-shm-usage"],
});
const sizes = [
  [1920, 1080],
  [1440, 900],
  [1280, 720],
  [768, 1024],
  [390, 844],
  [360, 800],
  [320, 700],
];
const stat = {
  browser: browser.version(),
  sizes,
  scenarios: 0,
  shots: 0,
  checks: [],
  axe: [],
  violations: [],
  errors: [],
  overflow: [],
  requests: 0,
};
let page;
const shot = async (p, name, fullPage = true) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({
    path: resolve(out, name + ".png"),
    fullPage,
    animations: "disabled",
  });
  stat.shots++;
};
const open = async (w = 1440, h = 900, lang = "ru") => {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    reducedMotion: "reduce",
    locale: "ru-KZ",
  });
  if (lang === "kk")
    await ctx.addInitScript(() => localStorage.setItem("qadam.locale", "kk"));
  const p = await ctx.newPage();
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => stat.errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().endsWith("/api/qadam")) stat.requests++;
  });
  return p;
};
const checkPage = async (p, name) => {
  const measure = await p.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const card = document.querySelector(".art-info")?.getBoundingClientRect();
    const time = document
      .querySelector(".artcap .eyebrow")
      ?.getBoundingClientRect();
    return {
      timeOverlapsCard: Boolean(card && time && time.bottom > card.top),
      extra: document.documentElement.scrollWidth - width,
      clip: [
        ...document.querySelectorAll(
          "h1,h2,h3,p,.btn,.chain,.role,.art-info,.art-info .row,.art-info b,button,.option,.values strong,.demo-step,code",
        ),
      ]
        .filter((x) => x.clientWidth > 0 && x.scrollWidth > x.clientWidth + 2)
        .map((x) => [
          x.className,
          x.scrollWidth - x.clientWidth,
          x.innerText.slice(0, 48),
        ]),
    };
  });
  if (measure.extra > 0 || measure.clip.length || measure.timeOverlapsCard)
    stat.overflow.push([name, measure]);
};
const scan = async (p, name) => {
  if (!(await p.evaluate(() => Boolean(window.axe))))
    await p.addScriptTag({ path: resolve("node_modules/axe-core/axe.min.js") });
  const result = await p.evaluate(async () => {
    const report = await window.axe.run({
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    });
    return {
      passes: report.passes.length,
      incomplete: report.incomplete.map((r) => r.id),
      violations: report.violations.map((v) => [
        v.id,
        v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
      ]),
    };
  });
  stat.axe.push([name, result.passes, result.incomplete]);
  if (result.violations.length) stat.violations.push([name, result.violations]);
};
const wait = async (p, op, fn, expected = 200) => {
  const [res] = await Promise.all([
    p.waitForResponse(
      (r) =>
        r.url().endsWith("/api/qadam") && r.request().postDataJSON()?.op === op,
    ),
    fn(),
  ]);
  assert.equal(res.status(), expected, op);
  const body = await res.json();
  await p.waitForFunction(
    () => !document.querySelector("button.profile-btn:disabled"),
  );
  return body;
};
const goto = (p, path = "/") =>
  p.goto(host + path, { waitUntil: "networkidle" });
const click = (p, sel) => p.locator(sel).click();
const choose = (p, n) => click(p, '[data-choice="' + n + '"]');
const check = (p) => click(p, "[data-check]");
const tab = (p, n) => p.locator("nav button").nth(n).click();
const close = (p) => p.context().close();
const setLink = async (p) => {
  await click(p, "[data-invite]");
  await p.locator("[data-accept]").check();
  await wait(p, "invite", () => click(p, "[data-create]"));
  const link = await p.locator(".pass .long").getAttribute("href");
  assert.ok(link.startsWith(host + "/m#"));
  assert.ok(await p.locator(".qr").isVisible());
  return link;
};
const sendReply = async (p, idx, status = 200) => {
  await p.locator(".option").nth(idx).click();
  await p.locator(".check input").check();
  await wait(p, "reply", () => click(p, ".stack .primary"), status);
};
const justSolved = async (p, role, lang, v, negative) => {
  const s = scenario(role, v, lang);
  await click(p, "[data-role=" + role + "]");
  for (let i = 0; i < v; i++) await click(p, ".exercise .link");
  assert.equal((await p.locator(".exercise h2").innerText()).trim(), s.title);
  assert(await p.locator("[data-check]").isDisabled());
  if (negative) {
    await choose(p, 1 - s.first);
    await check(p);
    assert.equal(
      (await p.locator(".feedback").innerText()).replace(/\s+/g, " "),
      s.hint.replace(/\s+/g, " "),
    );
  }
  await choose(p, s.first);
  await check(p);
  await p.locator('[data-choice="2"]').waitFor();
  if (negative) {
    await choose(p, (s.second + 1) % 3);
    await check(p);
    await p.locator(".feedback").waitFor();
  }
  await choose(p, s.second);
  await check(p);
  await p.locator("[data-save]").waitFor();
  await p.locator(".duo .option").nth(v).click();
  await wait(p, "save", () => click(p, "[data-save]"));
  await p.locator(".plan-grid").waitFor();
  assert.equal(await p.locator("aside select").inputValue(), String(v));
  if (negative) stat.scenarios++;
};
const fetchAction = async (p, cmd, expect = 200, headers = {}) => {
  const data = await p.evaluate(
    async ([cmd, headers]) => {
      const res = await fetch("/api/qadam", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-qadam": "1",
          ...headers,
        },
        body: JSON.stringify(cmd),
      });
      return [res.status, await res.json()];
    },
    [cmd, headers],
  );
  assert.equal(data[0], expect, cmd.op);
  return data[1];
};
const pass = (what) => {
  console.log(what);
  stat.checks.push(what);
};
try {
  page = await open();
  await goto(page);
  const bytes = await page.evaluate(
    () =>
      performance
        .getEntriesByType("resource")
        .reduce((a, b) => a + b.transferSize, 0) +
      performance.getEntriesByType("navigation")[0].transferSize,
  );
  stat.firstTransfer = bytes;
  await goto(page, "/#cargo");
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.className),
    "skip",
  );
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "main");
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    if (
      await page.evaluate(
        () => document.activeElement.getAttribute("data-choice") === "0",
      )
    )
      break;
  }
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator('[data-choice="0"]').getAttribute("aria-pressed"),
    "true",
  );
  await check(page);
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('[data-choice="2"]').waitFor();
  await page.locator("button[lang=kk]").click();
  assert.ok(
    (await page.locator(".exercise h2").innerText()).includes("кідіріс"),
  );
  await close(page);
  pass("Keyboard, skip link, language change and reloaded draft");
  page = await open();
  await goto(page);
  await scan(page, "start");
  await tab(page, 1);
  await page.locator(".empty").waitFor();
  await shot(page, "empty");
  await scan(page, "empty");
  await tab(page, 2);
  await shot(page, "about");
  await scan(page, "about");
  await tab(page, 0);
  await click(page, ".profile-btn");
  await page.locator("dialog").waitFor();
  await scan(page, "guest profile");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").count(), 0);
  await fetchAction(page, { op: "state" }, 403, { "x-qadam": "2" });
  await fetchAction(
    page,
    { op: "save", role: "cargo", a: 1, b: 1, variant: 0, barrier: 0 },
    400,
  );
  await fetchAction(page, { op: "save", role: "bad" }, 400);
  await fetchAction(page, { op: "bad", large: "x".repeat(2600) }, 413);
  await fetchAction(page, { op: "state" }, 403, {
    "content-type": "text/plain",
  });
  await close(page);
  pass(
    "Empty view, profile dialog, invalid data, size, content and origin guard",
  );
  for (const l of ["ru", "kk"]) {
    for (const [index, [w, h]] of sizes.entries()) {
      page = await open(w, h, l);
      await goto(page);
      for (const role of roles) {
        await click(page, "[data-role=" + role + "]");
        await checkPage(page, l + "-" + w + "-" + role);
        if (l === "ru" || role === "studio")
          await shot(page, [l, w, role].join("-"));
        await choose(page, scenario(role, 0, l).first);
        await checkPage(page, [l, w, role, "choice"].join("-"));
        await check(page);
        await page.locator('[data-choice="2"]').waitFor();
        await checkPage(page, [l, w, role, "change"].join("-"));
      }
      await tab(page, 1);
      await checkPage(page, l + "-" + w + "-empty");
      await tab(page, 2);
      await checkPage(page, l + "-" + w + "-about");
      await close(page);
      if (index >= 3) continue;
      for (const role of roles) {
        const [rw, rh] =
          sizes[(index * 2 + roles.indexOf(role)) % sizes.length];
        page = await open(rw, rh, l);
        await goto(page);
        await justSolved(page, role, l, index, true);
        await checkPage(page, [l, rw, role, index, "plan"].join("-"));
        if (role === "cargo" && index === 0) await scan(page, l + " plan");
        await shot(page, [l, rw, role, index, "plan"].join("-"));
        const s = scenario(role, index, l);
        const change = s.inputs.max;
        await page.locator("[data-lab=input]").fill(String(change + 1));
        assert(await page.locator("[data-lab=save]").isDisabled());
        await page.locator("[data-lab=input]").fill(String(change));
        await wait(page, "experiment", () => click(page, "[data-lab=save]"));
        await wait(page, "edit", () => page.locator('[data-day="4"]').check());
        await wait(page, "edit", () =>
          page.locator("aside select").selectOption("2"),
        );
        await wait(page, "edit", () =>
          page.locator(".plan-grid>div select").selectOption("1"),
        );
        await page.reload({ waitUntil: "networkidle" });
        await page.locator(".plan-grid").waitFor();
        assert(await page.locator('[data-day="4"]').isChecked());
        assert.equal(
          await page.locator(".plan-grid>div select").inputValue(),
          "1",
        );
        assert.equal(await page.locator("aside select").inputValue(), "2");
        assert.equal(
          await page.locator("[data-lab=input]").inputValue(),
          String(change),
        );
        assert.ok(
          (await page.locator(".trial strong").textContent()).includes(
            experiment(s, change, l).total,
          ),
        );
        await close(page);
      }
    }
  }
  pass(
    "18 complete bilingual paths with wrong turns, inputs, saved changes and reload",
  );
  page = await open();
  await goto(page);
  await justSolved(page, "cargo", "ru", 0, false);
  await page.locator("details.email summary").click();
  assert.ok(
    (await page.locator('a[href^="mailto:"]').getAttribute("href")).startsWith(
      "mailto:info@trans-logistic.kz?",
    ),
  );
  const link1 = await setLink(page);
  const token = link1.split("#")[1];
  assert.equal(
    (
      await fetchAction(
        page,
        { op: "reply", token, feedback: 2, agree: true },
        403,
      )
    ).error,
    "self",
  );
  await wait(page, "revoke", () =>
    page.getByText("Отозвать", { exact: true }).click(),
  );
  await fetchAction(page, { op: "open", token }, 404);
  const link = await setLink(page);
  const m = await open(390, 844, "kk");
  await m.route("**/api/qadam", (route) => route.abort(), { times: 1 });
  await m.goto(link, { waitUntil: "networkidle" });
  await m.getByRole("button", { name: "Қайта ашу" }).click();
  await m.locator(".option").first().waitFor();
  await shot(m, "kk-mentor");
  await scan(m, "mentor");
  await sendReply(m, 2);
  await m.locator("main .normal h1").waitFor();
  await fetchAction(m, { op: "open", token: link.split("#")[1] }, 404);
  await wait(page, "state", () =>
    page.getByText("Проверить ответ", { exact: true }).click(),
  );
  await page.locator(".comparison").waitFor();
  assert.ok((await page.locator(".comparison").innerText()).includes("500"));
  await shot(page, "answer");
  await page.locator("[aria-expanded]").nth(5).click();
  await page.pdf({
    path: resolve(out, "plan.pdf"),
    format: "A4",
    printBackground: true,
  });
  await close(m);
  pass(
    "Two independent sessions, owner guard, revoke, answer, step six and print",
  );
  await click(page, ".profile-btn");
  const r = await wait(page, "key", () =>
    page.locator("dialog .primary").click(),
  );
  assert.equal(await page.locator("dialog code").innerText(), r.code);
  await page.keyboard.press("Escape");
  await click(page, ".profile-btn");
  await page.getByText("Выйти из профиля", { exact: true }).click();
  await wait(page, "logout", () => page.locator("dialog .primary").click());
  await page.locator(".empty").waitFor();
  await close(page);
  page = await open(390, 844);
  await goto(page);
  await click(page, ".profile-btn");
  await page.locator("dialog input").fill("M".repeat(24));
  await wait(
    page,
    "login",
    () => click(page, 'dialog button[type="submit"]'),
    401,
  );
  await page.locator("dialog input").fill(r.code);
  await wait(page, "login", () => click(page, 'dialog button[type="submit"]'));
  await click(page, ".path-row");
  await page.locator(".advice").waitFor();
  await click(page, ".plan-grid .danger");
  await wait(page, "remove", () => click(page, "dialog .primary"));
  await page.locator(".empty").waitFor();
  await click(page, ".profile-btn");
  await click(page, "dialog .danger");
  await wait(page, "erase", () => click(page, "dialog .primary"));
  await fetchAction(page, { op: "login", code: r.code }, 401);
  await close(page);
  pass(
    "Anonymous key, logout, wrong credential, cross-device sign-in, route deletion, complete profile removal",
  );
  page = await open();
  await goto(page, "/demo");
  await page.locator(".demo-step").waitFor();
  await shot(page, "jury-before");
  await scan(page, "jury demo");
  await click(page, "[data-demo=mentor]");
  await page.locator("dialog .option").nth(2).click();
  await shot(page, "jury-switch", false);
  await click(page, "[data-demo=send]");
  await page.locator(".comparison").waitFor();
  await shot(page, "jury-after");
  assert.ok((await page.locator(".comparison").innerText()).includes("500"));
  const original = await fetchAction(page, { op: "state" });
  assert.equal(original.profile.loggedIn, false);
  await wait(page, "demo", () => click(page, ".demo button"));
  assert.equal(
    (await fetchAction(page, { op: "state", demo: true })).profile.entries[0]
      .feedback,
    null,
  );
  await close(page);
  pass(
    "Jury mode: one-screen role switch, different assignment, reset and isolation",
  );
  page = await open(360, 800);
  await goto(page);
  await choose(page, 0);
  await check(page);
  await choose(page, 1);
  await check(page);
  await page.context().setOffline(true);
  await click(page, "[data-save]");
  await page.locator(".offline").waitFor();
  await shot(page, "offline");
  await page.context().setOffline(false);
  await wait(page, "save", () => click(page, "[data-save]"));
  await page.locator(".plan-grid").waitFor();
  await click(page, ".safety button");
  await wait(page, "report", () => click(page, "dialog .primary"));
  await page.locator("dialog .notice").waitFor();
  await close(page);
  pass(
    "Interrupted connection, useful offline fallback, retry, anonymous problem report",
  );
  page = await open(768, 1024);
  await goto(page, "/test");
  await checkPage(page, "observer");
  await scan(page, "observer");
  await shot(page, "observer");
  await page.locator("select[name=before]").selectOption("0");
  await page.locator("select[name=after]").selectOption("1");
  for (let i = 0; i < 3; i++) {
    await page
      .locator("input[type=number]")
      .nth(i)
      .fill("" + (15 + i));
    await page.locator("select[name=outcome" + i + "]").selectOption("" + i);
  }
  for (let i = 0; i < 10; i++)
    await page
      .locator("input[name=q" + i + "][value='" + (i % 2 ? 1 : 5) + "']")
      .check();
  assert.ok(await page.locator("form button[type=submit]").isDisabled());
  if (process.env.QADAM_SURVEY_PIN)
    await page.locator("input[name=pin]").fill(process.env.QADAM_SURVEY_PIN);
  await page.locator("input[type=checkbox]").check();
  const survey = await wait(page, "survey", () =>
    click(page, "form button[type=submit]"),
  );
  assert.equal(survey.sus, 100);
  await close(page);
  pass(
    "Synthetic observer test on disposable database: explicit consent and SUS at upper bound",
  );
  page = await open(360, 800);
  const session = await page.context().newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 200,
    downloadThroughput: 100000,
    uploadThroughput: 50000,
  });
  const start = Date.now();
  await goto(page);
  await choose(page, 0);
  await check(page);
  await page.locator('[data-choice="2"]').waitFor();
  stat.throttledMs = Date.now() - start;
  await close(page);
  pass(
    "Throttled run: 360px, 200 ms latency, 0.8 Mbit/s downstream (emulated)",
  );
  assert.equal(stat.scenarios, 18);
  assert.deepEqual(stat.errors, []);
  assert.deepEqual(stat.overflow, []);
  assert.deepEqual(stat.violations, []);
  console.log(
    "QADAM_E2E_OK",
    stat.shots,
    "screenshots;",
    stat.axe.length,
    "automated access scans",
  );
} catch (e) {
  console.error(e?.message, e?.stack?.split("\n").slice(1, 3));
  if (page && !page.isClosed()) await shot(page, "failure").catch(() => {});
  process.exitCode = 1;
} finally {
  await writeFile(resolve(out, "report.json"), JSON.stringify(stat, null, 2));
  await browser.close();
}
