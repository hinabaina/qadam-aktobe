import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { mkdirSync } from "node:fs";
import {
  roles,
  scenario,
  blank,
  type Result,
  type Journey,
  type Profile,
  type Role,
} from "./mission.ts";

export const DAY = 86400000;
export const digest = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");
const token = () => randomBytes(18).toString("base64url");
const validToken = (x: unknown): x is string =>
  typeof x === "string" && /^[a-zA-Z0-9_-]{24}$/.test(x);
export const schema = [
  `CREATE TABLE profile(
 id TEXT PRIMARY KEY, recovery TEXT UNIQUE, demo INTEGER NOT NULL CHECK (demo IN (0,1)), expires INTEGER NOT NULL
 ) STRICT;
 CREATE TABLE session(hash TEXT PRIMARY KEY, profile TEXT NOT NULL REFERENCES profile ON DELETE CASCADE, expires INTEGER NOT NULL) STRICT;
 CREATE INDEX sessionByUser ON session(profile);
 CREATE TABLE journey(
 id TEXT PRIMARY KEY, profile TEXT NOT NULL REFERENCES profile ON DELETE CASCADE, role TEXT NOT NULL CHECK (role in ('cargo','studio','desk')),
 variant INTEGER NOT NULL CHECK(variant BETWEEN 0 AND 2), created INTEGER NOT NULL,
 question INTEGER NOT NULL DEFAULT 0 CHECK(question BETWEEN 0 AND 2), barrier INTEGER NOT NULL DEFAULT 0 CHECK(barrier BETWEEN 0 AND 2),
 checks INTEGER NOT NULL DEFAULT 1 CHECK(checks BETWEEN 1 AND 127), rev INTEGER NOT NULL DEFAULT 1,
 feedback INTEGER CHECK(feedback BETWEEN 0 AND 2), invitation TEXT UNIQUE, invited INTEGER, UNIQUE(profile,role)
 ) STRICT;
 CREATE TABLE report(role TEXT NOT NULL, reason INTEGER NOT NULL CHECK(reason BETWEEN 0 AND 2), count INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(role,reason)) STRICT;
 CREATE TABLE survey(
 key TEXT PRIMARY KEY, round INTEGER NOT NULL, lang TEXT NOT NULL, before INTEGER NOT NULL, after INTEGER NOT NULL,
 tasks TEXT NOT NULL, score REAL NOT NULL CHECK(score BETWEEN 0 AND 100), expires INTEGER NOT NULL
 ) STRICT;`,
  `ALTER TABLE journey ADD COLUMN experiment INTEGER CHECK (experiment >= 0 AND experiment <= CASE role WHEN 'cargo' THEN 60 WHEN 'studio' THEN 100 ELSE 500 END);`,
];

export function open(file = process.env.QADAM_DB || "./data/qadam.sqlite") {
  if (file !== ":memory:")
    mkdirSync(dirname(resolve(file)), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(
    "PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4500; PRAGMA journal_mode=WAL;",
  );
  db.exec("BEGIN IMMEDIATE");
  try {
    const version = Number(
      db.prepare("PRAGMA user_version").get()?.user_version,
    );
    if (version > schema.length)
      throw Error("Database version is newer than application");
    for (let n = version; n < schema.length; n++) {
      db.exec(schema[n]);
      db.exec("PRAGMA user_version=" + (n + 1));
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return db;
}
export function prune(db: DatabaseSync, now = Date.now()) {
  db.prepare("DELETE FROM session WHERE expires<=?").run(now);
  db.prepare("DELETE FROM profile WHERE expires<=?").run(now);
  db.prepare(
    "UPDATE journey SET invitation=NULL,invited=NULL,rev=rev+1 WHERE invited<=? AND invitation IS NOT NULL",
  ).run(now);
  db.prepare("DELETE FROM survey WHERE expires<=?").run(now);
}
export class Rule extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
function must(value: unknown, why = "invalid", status = 400): asserts value {
  if (!value) throw new Rule(why, status);
}
export function integer(v: unknown, max: number, min = 0): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}
function roleCheck(x: unknown): x is Role {
  return typeof x === "string" && roles.some((r) => x === r);
}
export function assess(answers: unknown) {
  must(
    Array.isArray(answers) &&
      answers.length === 10 &&
      answers.every((n) => integer(n, 5, 1)),
  );
  return (
    answers.reduce((sum, n, i) => sum + (i % 2 === 0 ? n - 1 : 5 - n), 0) * 2.5
  );
}
export type ResponseData = { result: Result; cookie?: string; maxAge?: number };
type Command = Record<string, unknown>;
type Row = {
  id: string;
  recovery: string | null;
  demo: number;
  expires: number;
};
const columns =
  "id,role,variant,created,question,barrier,checks,feedback,invited,rev,experiment";

export function execute(
  db: DatabaseSync,
  cmd: Command,
  session: string = "",
  now = Date.now(),
): ResponseData {
  db.exec("BEGIN IMMEDIATE");
  try {
    const response = dispatch(db, cmd, session, now);
    db.exec("COMMIT");
    return response;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
function dispatch(
  db: DatabaseSync,
  c: Command,
  session: string,
  now: number,
): ResponseData {
  must(c && typeof c === "object" && typeof c.op === "string");
  const { op } = c;
  const demo = c.demo === true;
  const life = demo ? DAY : 30 * DAY;
  const idHash = digest(session);
  let owner = db
    .prepare(
      "SELECT p.* FROM profile p JOIN session s ON s.profile=p.id WHERE s.hash=? AND p.expires>? AND s.expires>? AND p.demo=?",
    )
    .get(idHash, now, now, Number(demo)) as Row | undefined;
  const out: ResponseData = { result: {} };
  function finish(more: Result = {}) {
    let profile: Profile = blank(demo);
    if (owner) {
      const entries = db
        .prepare(
          "SELECT " +
            columns +
            " FROM journey WHERE profile=? ORDER BY created DESC",
        )
        .all(owner.id) as Journey[];
      profile = {
        loggedIn: true,
        keyed: Boolean(owner.recovery),
        demo,
        entries,
      };
    }
    out.result = { profile, ...more };
    return out;
  }
  function setSession(user: Row) {
    const secret = token();
    db.prepare("DELETE FROM session WHERE hash=?").run(idHash);
    db.prepare("UPDATE profile SET expires=? WHERE id=?").run(
      now + life,
      user.id,
    );
    db.prepare("INSERT INTO session VALUES(?,?,?)").run(
      digest(secret),
      user.id,
      now + life,
    );
    out.cookie = secret;
    out.maxAge = life / 1000;
    owner = user;
  }
  function ensure() {
    if (!owner) {
      const id = token();
      const user = {
        id,
        recovery: null,
        demo: Number(demo),
        expires: now + life,
      };
      db.prepare("INSERT INTO profile VALUES(?,NULL,?,?)").run(
        id,
        user.demo,
        user.expires,
      );
      setSession(user);
      return user;
    }
    return owner;
  }
  if (op === "state") return finish();
  if (op === "open" || op === "reply") {
    must(validToken(c.token), "link", 404);
    const row = db
      .prepare(
        "SELECT j.role,j.variant,j.question,j.invited,j.profile,p.demo FROM journey j JOIN profile p ON p.id=j.profile WHERE j.invitation=? AND j.invited>? AND j.feedback IS NULL AND p.expires>?",
      )
      .get(digest(c.token), now, now);
    must(row, "link", 404);
    if (op === "open")
      return {
        result: {
          invite: {
            role: row.role as Role,
            variant: Number(row.variant),
            question: Number(row.question),
            demo: Boolean(row.demo),
            expires: Number(row.invited),
          },
        },
      };
    must(c.agree === true && integer(c.feedback, 2));
    must(row.demo === 1 || row.profile !== owner?.id, "self", 403);
    if (row.demo === 0) must(!demo, "self", 403);
    db.prepare(
      "UPDATE journey SET feedback=?,invitation=NULL,invited=NULL,rev=rev+1 WHERE invitation=?",
    ).run(c.feedback, digest(c.token));
    return { result: { ok: true } };
  }
  if (op === "report") {
    must(roleCheck(c.role) && integer(c.reason, 2) && !demo);
    db.prepare(
      "INSERT INTO report VALUES(?,?,1) ON CONFLICT(role,reason) DO UPDATE SET count=count+1",
    ).run(c.role, c.reason);
    return { result: { ok: true } };
  }
  if (op === "survey") {
    must(
      !demo &&
        c.agree === true &&
        (c.lang === "ru" || c.lang === "kk") &&
        integer(c.round, 2, 1) &&
        integer(c.before, 1) &&
        integer(c.after, 1) &&
        validToken(c.key),
    );
    if (process.env.QADAM_SURVEY_PIN)
      must(c.pin === process.env.QADAM_SURVEY_PIN, "pin", 403);
    must(
      Array.isArray(c.tasks) &&
        c.tasks.length === 3 &&
        c.tasks.every(
          (pair) =>
            Array.isArray(pair) &&
            pair.length === 2 &&
            integer(pair[0], 2) &&
            integer(pair[1], 3600, 1),
        ),
    );
    const score = assess(c.answers);
    const ok = db
      .prepare("INSERT OR IGNORE INTO survey VALUES(?,?,?,?,?,?,?,?)")
      .run(
        digest(c.key),
        c.round,
        c.lang,
        c.before,
        c.after,
        JSON.stringify(c.tasks),
        score,
        now + 90 * DAY,
      );
    must(ok.changes, "duplicate", 409);
    return { result: { sus: score } };
  }
  if (op === "login") {
    must(!demo && validToken(c.code), "code", 401);
    const user = db
      .prepare(
        "SELECT * FROM profile WHERE recovery=? AND demo=0 AND expires>?",
      )
      .get(digest(c.code), now) as Row | undefined;
    must(user, "code", 401);
    must(
      !owner ||
        owner.id === user.id ||
        owner.recovery !== null ||
        c.agree === true,
      "switch",
      409,
    );
    setSession(user);
    return finish();
  }
  if (op === "save") {
    must(roleCheck(c.role) && integer(c.variant, 2) && integer(c.barrier, 2));
    const m = scenario(c.role, c.variant, "ru");
    must(c.a === m.first && c.b === m.second, "solve");
    const user = ensure();
    const existing = db
      .prepare("SELECT id FROM journey WHERE role=? AND profile=?")
      .get(c.role, user.id);
    must(!existing, "conflict", 409);
    db.prepare(
      "INSERT INTO journey (id,profile,role,variant,created,barrier) VALUES (?,?,?,?,?,?)",
    ).run(token(), user.id, c.role, c.variant, now, c.barrier);
    return finish();
  }
  if (op === "key") {
    must(!demo && c.agree === true);
    const user = ensure();
    const code = token();
    user.recovery = digest(code);
    db.prepare("UPDATE profile SET recovery=? WHERE id=?").run(
      user.recovery,
      user.id,
    );
    if (!out.cookie) setSession(user);
    db.prepare("DELETE FROM session WHERE profile=? AND hash<>?").run(
      user.id,
      digest(out.cookie!),
    );
    return finish({ code });
  }
  if (op === "demo") {
    must(demo);
    if (owner) db.prepare("DELETE FROM profile WHERE id=?").run(owner.id);
    owner = undefined;
    const u = ensure();
    db.prepare(
      "INSERT INTO journey(id,profile,role,variant,created) VALUES(?,?,'cargo',0,?)",
    ).run(token(), u.id, now);
    return finish();
  }
  must(owner, "login", 401);
  if (op === "logout" || op === "erase") {
    must(c.agree === true);
    if (op === "erase")
      db.prepare("DELETE FROM profile WHERE id=?").run(owner.id);
    else {
      must(owner.recovery, "noKey");
      db.prepare("DELETE FROM session WHERE hash=?").run(idHash);
    }
    owner = undefined;
    out.cookie = "";
    out.maxAge = 0;
    return finish();
  }
  must(validToken(c.id));
  const row = db
    .prepare("SELECT " + columns + " FROM journey WHERE id=? AND profile=?")
    .get(c.id, owner.id) as Journey | undefined;
  must(row, "absent", 404);
  must(row.rev === c.rev, "conflict", 409);
  const update = (set: string, ...params: (string | number)[]) =>
    db
      .prepare(
        "UPDATE journey SET rev=rev+1," + set + " WHERE id=? AND profile=?",
      )
      .run(...params, row.id, owner!.id);
  if (op === "remove") {
    must(c.agree === true);
    db.prepare("DELETE FROM journey WHERE id=?").run(row.id);
    return finish();
  }
  if (op === "invite") {
    must(c.agree === true && row.feedback === null);
    const secret = token();
    update(
      "invitation=?,invited=?",
      digest(secret),
      Math.min(owner.expires, now + 7 * DAY),
    );
    return finish({ token: secret });
  }
  if (op === "revoke") {
    must(row.feedback === null);
    update("invitation=NULL,invited=NULL");
    return finish();
  }
  if (op === "experiment") {
    const max = scenario(row.role, row.variant, "ru").inputs.max;
    must(integer(c.value, max));
    update("experiment=?", c.value);
    return finish();
  }
  if (op === "edit") {
    must(
      integer(c.question, 2) &&
        integer(c.barrier, 2) &&
        integer(c.checks, 127, 1) &&
        c.checks % 2 === 1,
    );
    if (row.question !== c.question) {
      must(row.feedback === null, "locked", 409);
      update(
        "invitation=NULL,invited=NULL,question=?,barrier=?,checks=?",
        c.question,
        c.barrier,
        c.checks,
      );
    } else update("barrier=?,checks=?", c.barrier, c.checks);
    return finish();
  }
  throw new Rule("invalid");
}
