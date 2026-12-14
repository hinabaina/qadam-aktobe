import { NextRequest, NextResponse } from "next/server";
import { execute, open, prune, Rule } from "../../../logic/db.ts";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
let db: ReturnType<typeof open> | undefined;
let minute = -1,
  count = 0,
  sensitive = 0,
  lastClean = 0;
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    const expected = process.env.QADAM_ORIGIN || request.nextUrl.origin;
    const allowed = process.env.QADAM_ORIGIN
      ? origin === expected
      : origin && new URL(origin).host === request.headers.get("host");
    if (
      !allowed ||
      request.headers.get("x-qadam") !== "1" ||
      request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      return json({ error: "origin" }, 403);
    if (+(request.headers.get("content-length") || 0) > 2048)
      return json({ error: "large" }, 413);
    const stream = request.body?.getReader();
    if (!stream) return json({ error: "invalid" }, 400);
    const bytes = new Uint8Array(2048);
    let read = 0;
    while (true) {
      const { value, done } = await stream.read();
      if (done) break;
      if (read + value.length > bytes.length) {
        await stream.cancel();
        return json({ error: "large" }, 413);
      }
      bytes.set(value, read);
      read += value.length;
    }
    const cmd = JSON.parse(new TextDecoder().decode(bytes.subarray(0, read)));
    const now = Date.now();
    const min = Math.floor(now / 60000);
    if (minute !== min) {
      minute = min;
      count = 0;
      sensitive = 0;
    }
    if (
      ++count > 1800 ||
      (["login", "invite", "report", "survey", "key", "reply", "demo"].includes(
        cmd?.op,
      ) &&
        ++sensitive > 160)
    )
      return json({ error: "slow" }, 429);
    if (!db) db = open();
    if (now - lastClean > 3600000) {
      prune(db, now);
      lastClean = now;
    }
    const cookie = cmd?.demo === true ? "qd_demo" : "qd_session";
    const response = execute(
      db,
      cmd,
      request.cookies.get(cookie)?.value || "",
      now,
    );
    const res = json(response.result);
    if (response.cookie !== undefined)
      res.cookies.set(cookie, response.cookie, {
        httpOnly: true,
        sameSite: "lax",
        secure: Boolean(
          process.env.QADAM_SECURE === "1" || origin?.startsWith("https://"),
        ),
        path: "/",
        maxAge: response.maxAge,
      });
    return res;
  } catch (e) {
    if (e instanceof Rule) return json({ error: e.message }, e.status);
    if (e instanceof SyntaxError) return json({ error: "invalid" }, 400);
    return json({ error: "server" }, 503);
  }
}
