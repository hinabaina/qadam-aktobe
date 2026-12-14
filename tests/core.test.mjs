import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  open,
  execute,
  Rule,
  assess,
  prune,
  DAY,
  schema,
} from "../src/logic/db.ts";
import { scenario, roles, experiment } from "../src/logic/mission.ts";
const action = (op, extra = {}) => ({ op, ...extra });
const save = (role = "cargo", variant = 0) => {
  const s = scenario(role, variant, "ru");
  return action("save", { role, variant, barrier: 1, a: s.first, b: s.second });
};
const scoped = (db) => (cmd, session, now) => execute(db, cmd, session, now);
test("nine unique case variants; matching RU/KK answers and numeric boundaries", () => {
  const db = open(":memory:"),
    call = scoped(db);
  for (const role of roles)
    for (let v = 0; v < 3; v++) {
      const en = scenario(role, v, "ru"),
        kk = scenario(role, v, "kk");
      assert.equal(en.first, kk.first);
      assert.equal(en.second, kk.second);
      assert.ok(kk.actions[kk.second] && en.actions[en.second]);
      assert.equal(en.stats.length, 3);
      assert.notEqual(en.title, kk.title);
      assert.throws(() => call({ ...save(role, v), a: 1 - en.first }), Rule);
      assert.equal(call(save(role, v)).result.profile.entries.length, 1);
    }
  assert.equal(scenario("cargo", 0, "ru").stats[2][1], "15:07");
  assert.equal(scenario("desk", 1, "ru").first, 1);
  assert.equal(scenario("studio", 2, "ru").first, 1);
  db.close();
});
test("account access, frozen DTO, conflicts, deletion", () => {
  const db = open(":memory:"),
    call = scoped(db);
  const guest = call(save());
  const row = guest.result.profile.entries[0];
  assert.equal(call(action("state")).result.profile.entries.length, 0);
  assert.throws(() => call(save(), guest.cookie), /conflict/);
  const other = call(save("desk"));
  assert.throws(
    () => call({ ...row, op: "remove", agree: true }, other.cookie),
    /absent/,
  );
  const user = call(action("key", { agree: true }), guest.cookie);
  const code = user.result.code;
  assert.equal(
    call(action("state"), guest.cookie).result.profile.loggedIn,
    false,
  );
  assert.ok(
    call(action("edit", { ...row, checks: 15 }), user.cookie).result.profile
      .entries[0].checks === 15,
  );
  assert.throws(() => call(action("edit", row), user.cookie), /conflict/);
  assert.throws(() => call(action("login", { code }), other.cookie), /switch/);
  call(action("logout", { agree: true }), user.cookie);
  const login = call(action("login", { code }));
  assert.equal(login.result.profile.entries[0].checks, 15);
  assert.ok(!JSON.stringify(login.result.profile).includes(code));
  call(action("erase", { agree: true }), login.cookie);
  assert.throws(() => call(action("login", { code })), /code/);
  db.close();
});
test("one-time mentor pass, no user details, revoke, expiration, response", () => {
  const db = open(":memory:"),
    call = scoped(db),
    now = Date.now();
  const u = call(save(), "", now);
  let row = u.result.profile.entries[0];
  const invite = () => {
    const x = call(action("invite", { ...row, agree: true }), u.cookie, now);
    row = x.result.profile.entries[0];
    return x.result.token;
  };
  const old = invite(),
    token = invite();
  assert.throws(() => call(action("open", { token: old })), /link/);
  assert.throws(
    () => call(action("open", { token }), "", now + 7 * DAY),
    /link/,
  );
  assert.deepEqual(
    Object.keys(call(action("open", { token })).result.invite).sort(),
    ["demo", "expires", "question", "role", "variant"],
  );
  const reply = action("reply", { token, feedback: 2, agree: true });
  assert.throws(() => call(reply, u.cookie), /self/);
  assert.throws(() => call({ ...reply, demo: true }), /self/);
  assert.ok(call(reply).result.ok);
  assert.throws(() => call(reply), /link/);
  row = call(action("state"), u.cookie).result.profile.entries[0];
  assert.equal(row.feedback, 2);
  assert.throws(
    () => call(action("edit", { ...row, question: 2 }), u.cookie),
    /locked/,
  );
  assert.equal(
    call(action("remove", { ...row, agree: true }), u.cookie).result.profile
      .entries.length,
    0,
  );
  db.close();
});
test("demo is isolated from the owner and source data", () => {
  const db = open(":memory:"),
    call = scoped(db);
  const real = call(save("studio"));
  const demo = call(action("demo", { demo: true }));
  assert.equal(
    call({ op: "state" }, demo.cookie).result.profile.entries.length,
    0,
  );
  assert.equal(
    call({ op: "state" }, real.cookie).result.profile.entries[0].role,
    "studio",
  );
  assert.throws(
    () =>
      call({ op: "report", demo: true, role: "cargo", reason: 1 }, demo.cookie),
    /invalid/,
  );
  prune(db, Date.now() + DAY * 2);
  assert.equal(
    call(action("state", { demo: true }), demo.cookie).result.profile.loggedIn,
    false,
  );
  prune(db, Date.now() + DAY * 31);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM journey").get().n, 0);
  db.close();
});
test("SUS consent, idempotent submission and range checks", () => {
  const db = open(":memory:"),
    call = scoped(db),
    answers = [5, 1, 5, 1, 5, 1, 5, 1, 5, 1];
  const survey = {
    op: "survey",
    lang: "ru",
    before: 0,
    after: 1,
    round: 1,
    key: "k".repeat(24),
    answers,
    tasks: [
      [0, 10],
      [1, 20],
      [2, 1],
    ],
  };
  assert.equal(assess(answers), 100);
  assert.equal(assess(answers.map((n) => 6 - n)), 0);
  assert.throws(() => assess([3]));
  assert.throws(() => call(survey), /invalid/);
  assert.throws(
    () => call({ ...survey, agree: true, tasks: [[2, 10]] }),
    /invalid/,
  );
  const pin = process.env.QADAM_SURVEY_PIN;
  assert.equal(call({ ...survey, agree: true, pin }).result.sus, 100);
  assert.throws(() => call({ ...survey, agree: true, pin }), /duplicate/);
  db.close();
});
test("variable rehearsal: live result, saved input, bounds, privacy and negative minute wrap", () => {
  const db = open(":memory:"),
    call = scoped(db),
    s = scenario("cargo", 0, "ru");
  assert.equal(experiment(s, 60, "ru").total, "15:55");
  assert.match(experiment(s, 60, "ru").detail, /13:05/);
  assert.match(experiment(s, 5, "kk").detail, /0 мин/);
  for (const role of roles) {
    const client = call(save(role)),
      entry = client.result.profile.entries[0],
      m = scenario(role, 0, "ru");
    assert.equal(entry.experiment, null);
    for (const value of [-1, m.inputs.max + 1, 2.8, "1", null])
      assert.throws(
        () => call({ ...entry, op: "experiment", value }, client.cookie),
        /invalid/,
      );
    const now = call(
      { ...entry, op: "experiment", value: m.inputs.max },
      client.cookie,
    ).result.profile.entries[0];
    assert.equal(now.experiment, m.inputs.max);
    assert.equal(now.rev, entry.rev + 1);
    const url = call({ ...now, op: "invite", agree: true }, client.cookie)
      .result.token;
    assert.equal(
      call({ op: "open", token: url }).result.invite.experiment,
      undefined,
    );
  }
  db.close();
});
test("second-stage hints match shuffled choices and both locales", () => {
  for (const role of roles)
    for (let variant = 0; variant < 3; variant++)
      for (const lang of ["ru", "kk"]) {
        const scene = scenario(role, variant, lang);
        assert.equal(scene.help[scene.second], "");
        assert.equal(scene.help.filter(Boolean).length, 2);
      }
});
test("checkpoint v1 upgrade retains previous routes, applies v2 only once and enforces bounds", () => {
  const temp = mkdtempSync(join(tmpdir(), "qadam_migration_"));
  const name = join(temp, "previous.sqlite");
  try {
    const legacy = new DatabaseSync(name);
    legacy.exec(schema[0]);
    legacy.exec("PRAGMA user_version=1");
    legacy
      .prepare("INSERT INTO profile VALUES(?,NULL,0,?)")
      .run("id", Date.now() + DAY);
    legacy
      .prepare(
        "INSERT INTO journey(id,profile,role,variant,created) VALUES(?,?,'cargo',0,?)",
      )
      .run("row", "id", Date.now());
    legacy.close();
    const up = open(name);
    assert.equal(up.prepare("PRAGMA user_version").get().user_version, 2);
    assert.equal(
      up.prepare("SELECT experiment FROM journey").get().experiment,
      null,
    );
    assert.throws(() => up.exec("UPDATE journey SET experiment=61"));
    up.exec("UPDATE journey SET experiment=60");
    up.close();
    const again = open(name);
    assert.equal(
      again.prepare("SELECT experiment FROM journey").get().experiment,
      60,
    );
    again.close();
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
