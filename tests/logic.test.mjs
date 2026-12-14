import test from "node:test";
import assert from "node:assert/strict";
import { rank, score, steps, findSpheres, validAnswers, topicFor } from "../src/logic/match.ts";
import { isMobile, requestText, reminder, waLink } from "../src/logic/message.ts";
import { encode, decodeWork, decodeReply, hashParam, personalData } from "../src/logic/share.ts";
import { load, addItem, applyReply, setStatus, summary, empty } from "../src/logic/plan.ts";
import { sus } from "../src/logic/sus.ts";
import { opportunities } from "../src/data/opportunities.ts";
import { spheres } from "../src/data/spheres.ts";
import { wages } from "../src/data/stats.ts";
import { scenario, roles } from "../src/logic/mission.ts";

const base = { interests: ["medicine"], grade: 1, time: 1, barrier: "start", friends: false };

test("ranking puts the main interest first and explains why", () => {
  const r = rank(opportunities, base);
  assert.ok(r.length > 0);
  const top = r[0];
  assert.ok(top.o.sphere === "medicine" || top.o.also?.includes("medicine"));
  assert.ok(top.reasons.some((x) => x.code === "interest" && x.rank === 0));
});

test("unrelated places are left out; neighbouring spheres get a lower score", () => {
  const r = rank(opportunities, { ...base, interests: ["agro_food"] });
  for (const x of r) {
    const own = [x.o.sphere, ...(x.o.also ?? [])];
    const direct = own.includes("agro_food");
    assert.ok(direct || x.reasons.some((y) => y.code === "near"));
  }
  const direct = r.find((x) => x.o.sphere === "agro_food");
  const near = r.find((x) => x.reasons.some((y) => y.code === "near"));
  assert.ok(direct && near && direct.points > near.points);
});

test("time and barrier change the order: weekly clubs drop for an hour a week", () => {
  const club = opportunities.find((o) => o.kind === "club" && o.sphere === "sports");
  const a = { ...base, interests: ["sports"] };
  const busy = score(club, { ...a, time: 0 }).points;
  const free = score(club, { ...a, time: 1 }).points;
  assert.ok(free > busy);
  assert.ok(score(club, { ...a, time: 0 }).reasons.some((r) => r.code === "too_long"));
  const fear = score(club, { ...a, barrier: "fear" });
  assert.ok(fear.reasons.some((r) => r.code === "group"));
});

test("plan steps depend on the barrier", () => {
  assert.notDeepEqual(steps("contacts"), steps("fear"));
  assert.equal(steps("contacts")[0], "ask");
});

test("typed professions map to spheres", () => {
  assert.ok(findSpheres("ветеринар").some((s) => s.id === "agro_food"));
  assert.ok(findSpheres("юрист").some((s) => s.id === "public_service_law"));
  assert.deepEqual(findSpheres("ab"), []);
});

test("answers are validated", () => {
  assert.equal(validAnswers({ interests: ["nope"] }), null);
  assert.deepEqual(validAnswers({ interests: ["it", "x", "media", "sports", "medicine"], grade: 9 }).interests, ["it", "media", "sports"]);
});

test("only Kazakhstan mobile numbers get a WhatsApp button", () => {
  assert.equal(isMobile("+7 708 484 69 21"), true);
  assert.equal(isMobile("8 777 123 45 67"), true);
  assert.equal(isMobile("+7 (7132) 54-48-15"), false);
  assert.equal(isMobile("+7 (7132) 74-75-30"), false);
  assert.match(waLink("+7 708 484 69 21", "Сәлем"), /^https:\/\/wa\.me\/77084846921\?text=/);
});

test("request text exists in both languages and has no personal data", () => {
  for (const lang of ["ru", "kk"]) {
    const t = requestText({ lang, grade: 0, sphere: "IT", goal: "visit", when: 1, adult: true, question: "Q?" });
    assert.ok(t.includes("Q?"));
    assert.equal(personalData(t), false);
  }
  assert.ok(requestText({ lang: "kk", grade: 2, sphere: "IT", goal: "talk", when: 0, adult: false }).startsWith("Сәлеметсіз бе!"));
});

test("calendar reminder is a valid event at 16:00 Aktobe time", () => {
  const ics = reminder("A; b", "line\nnext", new Date("2026-12-14T10:00:00Z"), 3);
  assert.match(ics, /DTSTART:20261217T110000Z/);
  assert.ok(ics.includes("SUMMARY:A\\; b"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR") && ics.endsWith("END:VCALENDAR"));
});

test("work and reply survive the link round trip, including Kazakh letters", () => {
  const w = { v: 1, s: "it", t: "Тест", a: ["әғқңөұүһі", "b", "c"], q: "Сұрақ?", l: "kk", id: "abc123" };
  assert.deepEqual(decodeWork(encode(w)), { ...w, p: undefined });
  const r = { v: 1, id: "abc123", k: 2, m: true, c: "ok" };
  assert.deepEqual(decodeReply(encode(r)), { ...r, w: undefined });
  assert.equal(hashParam("#r=" + encode(r) + "&s=it", "s"), "it");
});

test("broken or hostile links are rejected or clipped", () => {
  assert.equal(decodeWork("%%%"), null);
  assert.equal(decodeReply(encode({ v: 1, id: "x", k: 99, m: false })), null);
  const long = decodeWork(encode({ v: 1, s: "it", t: "x".repeat(999), a: ["y".repeat(5000), "", ""], q: "", l: "ru", id: "1" }));
  assert.equal(long.t.length, 120);
  assert.equal(long.a[0].length, 400);
});

test("personal data detector catches phones and emails", () => {
  assert.ok(personalData("мой номер 8 777 123 45 67"));
  assert.ok(personalData("pishi a.b@mail.ru"));
  assert.equal(personalData("15 минут, 3 шага, 2026 год"), false);
});

test("plan: send, reply from mentor, status and summary", () => {
  let s = addItem(empty(), { id: "w1", kind: "mentor", sphere: "it", work: { v: 1, s: "it", t: "T", a: ["a", "b", "c"], q: "q", l: "ru", id: "w1" } }, 0);
  s = addItem(s, { id: "o1", kind: "request", opp: "zkmu", sphere: "medicine", goal: "talk" }, 0);
  assert.equal(s.items[0].due, 3 * 86400000);
  s = applyReply(s, { v: 1, id: "w1", k: 2, m: true });
  assert.equal(s.items.find((i) => i.id === "w1").status, "agreed");
  s = setStatus(s, "o1", "done");
  assert.deepEqual(summary(s), { sent: 2, contacts: 2, orgs: 1, trials: 0 });
  const unknown = applyReply(empty(), { v: 1, id: "zz", k: 0, m: false }, "media");
  assert.equal(unknown.items[0].sphere, "media");
});

test("saved state survives reload and damaged storage resets safely", () => {
  const s = addItem({ ...empty(), lang: "kk" }, { id: "o1", kind: "request", opp: "zkmu", sphere: "medicine" });
  const back = load(JSON.stringify(s));
  assert.equal(back.lang, "kk");
  assert.equal(back.items.length, 1);
  assert.deepEqual(load("{broken"), empty());
  assert.equal(load(JSON.stringify({ items: [{ id: 1 }] })).items.length, 0);
});

test("SUS formula matches the standard scoring", () => {
  assert.equal(sus([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
  assert.equal(sus([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50);
  assert.equal(sus([4, 2, 4, 2, 4, 2, 4, 2, 4, 2]), 75);
  assert.equal(sus([1, 2, 3]), null);
});

test("catalog integrity: every place has a known sphere, a source and both languages", () => {
  const ids = new Set(spheres.map((s) => s.id));
  const seen = new Set();
  for (const o of opportunities) {
    assert.ok(!seen.has(o.id), o.id);
    seen.add(o.id);
    assert.ok(ids.has(o.sphere), o.id);
    (o.also ?? []).forEach((a) => assert.ok(ids.has(a), o.id + " " + a));
    assert.match(o.source, /^https?:\/\//);
    assert.ok(o.name[0] && o.name[1] && o.what[0] && o.what[1], o.id);
    assert.ok(o.phone || o.email || o.instagram || o.website, o.id);
  }
  for (const s of spheres) {
    assert.ok(wages[s.sector], s.id);
    assert.ok(opportunities.some((o) => o.sphere === s.id || o.also?.includes(s.id)), "no place for " + s.id);
  }
});

test("simulators: every variant has exactly one right answer per step in both languages", () => {
  for (const role of roles)
    for (const v of [0, 1, 2])
      for (const lang of ["ru", "kk"]) {
        const s = scenario(role, v, lang);
        assert.ok(s.first >= 0 && s.first < s.options.length);
        assert.equal(s.help.filter((h) => h === "").length, 1, role + v + lang);
      }
});

test("a place whose main field is the interest ranks above one that only touches it", () => {
  for (const barrier of ["start", "time", "contacts"]) {
    const r = rank(opportunities, { ...base, barrier });
    assert.equal(r[0].o.sphere, "medicine", barrier + ": " + r[0].o.id);
  }
});

test("fear of failing moves group formats without grades to the top", () => {
  const r = rank(opportunities, { ...base, barrier: "fear" });
  assert.ok(r[0].reasons.some((x) => x.code === "group"), r[0].o.id);
});

test("the message names the student's interest, not the place's main field", () => {
  const ems = opportunities.find((o) => o.id === "emergency-department");
  assert.equal(topicFor(ems, base), "medicine");
  assert.equal(topicFor(ems, null), "public_service_law");
});

test("number lists are not mistaken for phones; real phones and IIN are", () => {
  for (const ok of ["200 300 400 5 10", "Расходы 1500 2500 3500 4500", "14.12.2026 в 15:00", "0 1 2 3 4 5 6 7 8 9"])
    assert.equal(personalData(ok), false, ok);
  for (const bad of ["+7 (701) 234-56-78", "87012345678", "7012345678", "ИИН 090101500123", "a.b@mail.kz", "2 87012345678"])
    assert.equal(personalData(bad), true, bad);
});

test("the same reply opened twice does not duplicate the plan item", () => {
  const r = { v: 1, id: "q1", k: 1, m: false };
  const once = applyReply(empty(), r, "it");
  const twice = applyReply(once, { ...r, m: true }, "it");
  assert.equal(twice.items.length, 1);
  assert.equal(twice.items[0].status, "agreed");
});

test("typed professions find the right field, including Kazakh and the input hint examples", () => {
  const ids = (q) => findSpheres(q).map((s) => s.id);
  assert.deepEqual(ids("актёр"), ["culture_arts"]);
  assert.deepEqual(ids("логист"), ["logistics_transport"]);
  for (const [q, id] of [["пилот", "logistics_transport"], ["ұшқыш", "logistics_transport"], ["программист", "it"], ["медсестра", "medicine"], ["водитель", "logistics_transport"], ["повар", "agro_food"], ["заңгер", "public_service_law"], ["ветеринаром", "agro_food"]])
    assert.ok(ids(q).includes(id), q + " -> " + ids(q));
});

test("simulator work keeps its marker through the link", () => {
  const w = { v: 1, s: "it", t: "T", a: ["a", "b", "c"], q: "q", l: "ru", id: "x1", r: 1 };
  assert.equal(decodeWork(encode(w)).r, 1);
  assert.equal(decodeWork(encode({ ...w, r: undefined })).r, undefined);
});
