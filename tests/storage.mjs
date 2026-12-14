import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

const holder = createServer();
holder.listen(0, "127.0.0.1");
await once(holder, "listening");
const port = holder.address().port;
await new Promise((resolve) => holder.close(resolve));
const origin = "http://127.0.0.1:" + port;
const temp = await mkdtemp(join(tmpdir(), "qadam_restart_"));
const pathname = fileURLToPath(
  new URL("../node_modules/next/dist/bin/next", import.meta.url),
);
let instance;
async function start() {
  instance = spawn(
    process.execPath,
    [pathname, "start", "-p", String(port), "-H", "127.0.0.1"],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        QADAM_DB: join(temp, "storage.sqlite"),
        QADAM_ORIGIN: origin,
        QADAM_SECURE: "",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  );
  for (let i = 0; i < 80; i++) {
    if (instance.exitCode !== null) throw Error("Server exited early");
    try {
      if ((await fetch(origin)).ok) return;
    } catch {}
    await delay(125);
  }
  throw Error("Timed out: local Next.js");
}
async function stop() {
  if (!instance || instance.exitCode !== null) return;
  const done = once(instance, "exit");
  instance.kill("SIGTERM");
  await done;
}
async function submit(body, headers = {}, status = 200) {
  const response = await fetch(origin + "/api/qadam", {
    method: "POST",
    headers: {
      "x-qadam": "1",
      "content-type": "application/json",
      origin,
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  assert.equal(response.status, status, String(body));
  return {
    json: await response.json(),
    cookie: response.headers.get("set-cookie"),
  };
}
try {
  await start();
  await submit({ op: "state" }, { origin: "https://not-qadam.invalid" }, 403);
  await submit({ op: "state" }, { "sec-fetch-site": "cross-site" }, 403);
  await submit("{bad", {}, 400);
  await submit({ op: "state", value: "x".repeat(2600) }, {}, 413);
  const a = await submit({
    op: "save",
    role: "cargo",
    a: 0,
    b: 1,
    variant: 0,
    barrier: 0,
  });
  assert.match(a.cookie, /HttpOnly/i);
  assert.match(a.cookie, /SameSite=lax/i);
  const cookie = a.cookie.split(";")[0];
  const j = a.json.profile.entries[0];
  const link = await submit(
    { op: "invite", id: j.id, rev: j.rev, agree: true },
    { cookie },
  );
  const token = link.json.token;
  await stop();
  await start();
  const after = await submit({ op: "state" }, { cookie });
  assert.equal(after.json.profile.entries[0].id, j.id);
  const feedback = await Promise.all(
    [1, 2].map((n) =>
      fetch(origin + "/api/qadam", {
        method: "POST",
        headers: { "x-qadam": "1", "content-type": "application/json", origin },
        body: JSON.stringify({ op: "reply", token, agree: true, feedback: n }),
      }),
    ),
  );
  assert.deepEqual(feedback.map((r) => r.status).sort(), [200, 404]);
  const winner = (await submit({ op: "state" }, { cookie })).json.profile
    .entries[0].feedback;
  assert.ok(winner === 1 || winner === 2);
  console.log("RESTART_AND_RACE_PASS");
} finally {
  await stop();
  await rm(temp, { recursive: true, force: true });
}
