import { validAnswers, type Answers } from "./match.ts";
import type { Goal } from "./message.ts";
import type { Lang } from "./mission.ts";
import { decodeReply, decodeWork, encode, type Reply, type Work } from "./share.ts";

export type Status = "sent" | "answered" | "agreed" | "done" | "no_answer";
export const statuses: Status[] = ["sent", "answered", "agreed", "done", "no_answer"];

export type Item = {
  id: string;
  created: number;
  kind: "request" | "mentor";
  /** Opportunity id for requests to organizations. */
  opp?: string;
  sphere: string;
  goal?: Goal;
  status: Status;
  /** When to check for an answer. */
  due: number;
  work?: Work;
  reply?: Reply;
};

export type State = {
  v: 1;
  lang: Lang;
  answers: Answers | null;
  items: Item[];
  /** Trial answers keyed by sphere id or "custom". */
  drafts: Record<string, { a: string[]; p?: string }>;
  /** Finished trials: sphere ids and simulator roles. */
  done: string[];
};

export const empty = (): State => ({ v: 1, lang: "ru", answers: null, items: [], drafts: {}, done: [] });
export const DAY = 86400000;

/** Restores saved state, dropping anything malformed instead of failing. */
export function load(raw: string | null): State {
  let d: Partial<State> | null = null;
  try {
    d = JSON.parse(raw ?? "null");
  } catch {}
  const s = empty();
  if (!d || typeof d !== "object") return s;
  s.lang = d.lang === "kk" ? "kk" : "ru";
  s.answers = validAnswers(d.answers);
  if (Array.isArray(d.items))
    s.items = d.items
      .filter(
        (i): i is Item =>
          !!i &&
          typeof i.id === "string" &&
          (i.kind === "request" || i.kind === "mentor") &&
          statuses.includes(i.status) &&
          typeof i.sphere === "string",
      )
      .map((i) => ({
        ...i,
        created: Number(i.created) || Date.now(),
        due: Number(i.due) || Date.now(),
        work: i.work ? (decodeWork(encode(i.work)) ?? undefined) : undefined,
        reply: i.reply ? (decodeReply(encode(i.reply)) ?? undefined) : undefined,
      }))
      .slice(0, 50);
  if (d.drafts && typeof d.drafts === "object")
    for (const [k, v] of Object.entries(d.drafts).slice(0, 40))
      if (v && Array.isArray(v.a))
        s.drafts[k.slice(0, 40)] = {
          a: [0, 1, 2].map((i) => String(v.a[i] ?? "").slice(0, 400)),
          p: typeof v.p === "string" ? v.p.slice(0, 80) : undefined,
        };
  if (Array.isArray(d.done)) s.done = d.done.filter((x) => typeof x === "string").slice(0, 40);
  return s;
}

export function addItem(s: State, item: Omit<Item, "created" | "due" | "status">, now = Date.now()): State {
  const fresh: Item = { ...item, created: now, due: now + 3 * DAY, status: "sent" };
  return { ...s, items: [fresh, ...s.items.filter((i) => i.id !== item.id)] };
}

export function setStatus(s: State, id: string, status: Status, now = Date.now()): State {
  return {
    ...s,
    items: s.items.map((i) =>
      i.id === id ? { ...i, status, due: status === "sent" ? now + 3 * DAY : i.due } : i,
    ),
  };
}

/** Applies a mentor reply opened from a link. Unknown ids become a new item. */
export function applyReply(s: State, r: Reply, sphere = "custom", now = Date.now()): State {
  const known = s.items.find((i) => i.kind === "mentor" && (i.work?.id === r.id || i.id === "r" + r.id));
  if (known)
    return {
      ...s,
      items: s.items.map((i) =>
        i === known ? { ...i, reply: r, status: r.m ? "agreed" : "answered" } : i,
      ),
    };
  const item: Item = {
    id: "r" + r.id,
    created: now,
    kind: "mentor",
    sphere,
    status: r.m ? "agreed" : "answered",
    due: now,
    reply: r,
  };
  return { ...s, items: [item, ...s.items] };
}

/** Counts for the plan header: real contacts are answered, agreed or done items. */
export function summary(s: State) {
  const contacts = s.items.filter((i) => ["answered", "agreed", "done"].includes(i.status)).length;
  const orgs = new Set(s.items.filter((i) => i.opp).map((i) => i.opp)).size;
  return { sent: s.items.length, contacts, orgs, trials: s.done.length };
}
