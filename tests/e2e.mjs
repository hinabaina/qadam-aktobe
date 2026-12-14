// End-to-end check of the built site in a real Chromium.
// Usage: npm run build && npm run preview (second terminal), then
//   CHROMIUM="/path/to/chrome" BASE=http://127.0.0.1:4010 node tests/e2e.mjs
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { scenario } from "../src/logic/mission.ts";

const BASE = process.env.BASE ?? "http://127.0.0.1:4010";
const OUT = process.env.OUT ?? "test-results";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const errors = [];
const results = [];
async function step(name, fn) {
  const t0 = Date.now();
  await fn();
  results.push(`ok  ${name} (${Date.now() - t0} ms)`);
}
async function phone() {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return { ctx, page };
}

const student = await phone();
const p = student.page;

await step("quiz → ranked list with reasons", async () => {
  await p.goto(BASE + "/");
  await p.getByRole("link", { name: /Подобрать за 1 минуту/ }).click();
  await p.locator("label.choice", { hasText: "Медицина и здоровье" }).click();
  await p.getByRole("button", { name: /Дальше/ }).click();
  await p.getByRole("button", { name: /Дальше/ }).click();
  await p.getByRole("button", { name: /Дальше/ }).click();
  await p.locator("label.choice", { hasText: "Нет знакомых в этой сфере" }).click();
  await p.getByRole("button", { name: /Показать варианты/ }).click();
  await p.getByRole("heading", { name: "Подобрано для тебя" }).waitFor();
  const first = p.locator("article.opp").first();
  await first.getByText("Лучше всего подходит").waitFor();
  await first.getByText(/Твой главный интерес: Медицина/).waitFor();
  await p.screenshot({ path: OUT + "/e2e-explore.png", fullPage: true });
  await p.goto(BASE + "/start/");
  assert.equal(await p.getByRole("checkbox", { name: /^(\d )?Медицина и здоровье$/ }).isChecked(), true, "quiz restores saved answers after reload");
  await p.goto(BASE + "/explore/");
});

await step("organization card → message → marked as sent → plan", async () => {
  await p.locator("article.opp h3 a").first().click();
  await p.getByRole("heading", { name: /Напиши им/ }).waitFor();
  const text = await p.locator("textarea").inputValue();
  assert.match(text, /Медицина и здоровье/);
  assert.match(text, /Приду вместе с родителем/);
  assert.equal(await p.getByRole("link", { name: "WhatsApp" }).count(), 0, "landline must not offer WhatsApp");
  await p.getByRole("button", { name: /Копировать/ }).click();
  await p.getByRole("button", { name: /Да, я отправил/ }).click();
  await p.getByText("Шаг сделан!").waitFor();
  await p.getByRole("link", { name: "Открыть план" }).click();
  await p.locator(".badge", { hasText: "Отправлено, ждём ответа" }).first().waitFor();
  const before = await p.locator("article.item").count();
  await p.goBack();
  await p.getByRole("button", { name: /Копировать/ }).click();
  await p.getByRole("button", { name: /Да, я отправил/ }).click();
  await p.goto(BASE + "/plan/");
  assert.equal(await p.locator("article.item").count(), before, "writing again must not duplicate the plan item");
});

let mentorLink = "";
await step("home trial → link for mentor", async () => {
  await p.goto(BASE + "/try/?s=medicine");
  const boxes = p.locator("textarea");
  await boxes.nth(0).fill("Промыть водой, прижать чистой салфеткой, позвать взрослого");
  await boxes.nth(1).fill("Нельзя дуть на рану и мазать зелёнкой внутрь");
  await boxes.nth(2).fill("Сайт Красного Полумесяца, 14.12.2026");
  await p.getByRole("button", { name: "Готово" }).click();
  await p.getByText("Проба сделана!").waitFor();
  await p.getByRole("button", { name: /Создать ссылку для наставника/ }).click();
  mentorLink = await p.locator("p", { hasText: "/mentor/#w=" }).innerText();
  assert.match(mentorLink, /\/mentor\/#w=[A-Za-z0-9_-]+$/);
});

await step("personal data in a trial is blocked", async () => {
  await p.goto(BASE + "/try/?s=media");
  const boxes = p.locator("textarea");
  await boxes.nth(0).fill("звоните 8 777 123 45 67");
  await boxes.nth(1).fill("x2");
  await boxes.nth(2).fill("x3");
  await p.getByText(/в ответе есть телефон или почта/).waitFor();
  assert.equal(await p.getByRole("button", { name: "Готово" }).isDisabled(), true);
});

let replyLink = "";
await step("mentor on another device picks advice", async () => {
  const mentor = await phone();
  const m = mentor.page;
  await m.goto(mentorLink);
  await m.getByText("Школьник из Актобе просит совет").waitFor();
  await m.getByText("Нельзя дуть на рану").waitFor();
  await m.locator("label.choice", { hasText: "Приходи посмотреть, как это устроено на работе" }).click();
  await m.getByLabel(/Кто вы по профессии/).fill("медсестра");
  await m.getByRole("checkbox").check();
  await m.getByRole("button", { name: /Подготовить ответ/ }).click();
  replyLink = await m.locator("p", { hasText: "/plan/#r=" }).innerText();
  assert.equal(await m.evaluate(() => localStorage.getItem("qadam.v3")), null, "mentor device stores nothing");
  await m.screenshot({ path: OUT + "/e2e-mentor.png", fullPage: true });
  await mentor.ctx.close();
});

await step("student opens the reply → plan item and next step change", async () => {
  await p.goto(replyLink);
  await p.getByText("Совет наставника получен").waitFor();
  const card = p.locator("article.item", { hasText: "Памятка первой помощи" });
  await card.locator(".badge", { hasText: "Договорились о встрече" }).waitFor();
  await card.getByText("(медсестра)").waitFor();
  await card.getByText(/Договорись о визите через родителя/).waitFor();
  assert.equal(new URL(p.url()).hash, "", "reply removed from the address bar");
  await p.reload();
  await p.locator("article.item", { hasText: "Памятка первой помощи" }).locator(".badge", { hasText: "Договорились о встрече" }).waitFor();
  await p.screenshot({ path: OUT + "/e2e-plan.png", fullPage: true });
});

await step("simulator: wrong answer explains, right answers finish, both steps", async () => {
  const s = scenario("cargo", 0, "ru");
  await p.goto(BASE + "/try/?sim=cargo");
  const options = p.locator(".option");
  await options.nth(1 - s.first).click();
  await p.getByRole("button", { name: /Проверить решение/ }).click();
  await p.locator(".card.warn[role=status]").waitFor();
  await options.nth(s.first).click();
  await p.getByRole("button", { name: /Проверить решение/ }).click();
  await p.getByText("Решение 2 / 2").waitFor();
  await options.nth(s.help.indexOf("")).click();
  await p.getByRole("button", { name: /Проверить решение/ }).click();
  await p.getByText("Что, если изменить условие?").waitFor();
  await p.getByRole("button", { name: /Создать ссылку для наставника/ }).click();
  const link = await p.locator("p", { hasText: "/mentor/#w=" }).innerText();
  await p.goto(link);
  await p.getByText("Действие после изменения условий").waitFor();
});

await step("Kazakh interface switch persists", async () => {
  await p.goto(BASE + "/");
  await p.getByRole("button", { name: "ҚАЗ" }).click();
  await p.getByRole("heading", { level: 1, name: /Ақтөбеде/ }).waitFor();
  assert.equal(await p.evaluate(() => document.documentElement.lang), "kk");
  await p.goto(BASE + "/paths/");
  await p.getByRole("heading", { level: 1, name: /Қалу ма, кету ме/ }).waitFor();
  await p.getByRole("button", { name: "РУС" }).click();
});

await step("delete all data", async () => {
  await p.goto(BASE + "/plan/");
  await p.getByRole("button", { name: /Удалить все мои данные/ }).click();
  await p.getByRole("button", { name: /Точно удалить/ }).click();
  await p.getByText("Пока пусто").waitFor();
});
await student.ctx.close();

await step("site works when the browser blocks storage", async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 } });
  await ctx.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/start/");
  await page.locator("label.choice", { hasText: "Спорт" }).first().click();
  await page.getByRole("button", { name: /Дальше/ }).waitFor();
  await page.goto(BASE + "/");
  await page.getByRole("link", { name: /Подобрать за 1 минуту/ }).waitFor();
  await ctx.close();
});

if (BASE.startsWith("https://"))
  await step("offline after the first visit: every page opens", async () => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 760 } });
    const page = await ctx.newPage();
    await page.goto(BASE + "/");
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      for (let i = 0; i < 100 && !(await caches.keys()).length; i++) await new Promise((r) => setTimeout(r, 100));
      return reg.active?.state;
    });
    await page.waitForTimeout(4000);
    await ctx.setOffline(true);
    await page.goto(BASE + "/paths/");
    await page.getByRole("heading", { level: 1, name: /Остаться или уехать/ }).waitFor();
    await page.goto(BASE + "/o/?id=zkmu");
    await page.getByRole("heading", { name: /Напиши им/ }).waitFor();
    await ctx.close();
  });

await step("no horizontal overflow at 320 px on every page", async () => {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  for (const path of ["/", "/start/", "/explore/", "/o/?id=itstep-aktobe", "/try/", "/try/?sim=desk", "/try/?s=custom", "/paths/", "/plan/", "/orgs/", "/about/", "/test/", "/mentor/"]) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 1, path + " overflows by " + over + " px");
  }
  await ctx.close();
});

await step("slow 3G-like network: first visit weight and time", async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 200, downloadThroughput: (800 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 });
  let bytes = 0;
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  const t0 = Date.now();
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.getByRole("link", { name: /Подобрать за 1 минуту/ }).waitFor();
  const ms = Date.now() - t0;
  results.push(`    first visit: ${(bytes / 1024).toFixed(0)} KB transferred, ${ms} ms at 0.8 Mbit/s, 200 ms latency`);
  await ctx.close();
});

await browser.close();
console.log(results.join("\n"));
assert.deepEqual(errors, [], "console errors: " + errors.join("; "));
console.log("ALL E2E CHECKS PASSED");
