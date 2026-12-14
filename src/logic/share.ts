/**
 * Work cards and mentor replies travel inside the link after "#".
 * The part after "#" is never sent to the web server, so nothing is stored
 * anywhere except the two devices that open the link.
 */

export type Work = {
  v: 1;
  /** Sphere id, or "custom" for a profession typed by the student. */
  s: string;
  /** Profession name when s === "custom". */
  p?: string;
  /** Title of the work (artifact) in the student's language. */
  t: string;
  /** Three answers. */
  a: string[];
  /** Question to the specialist. */
  q: string;
  l: "ru" | "kk";
  /** Random id that links the reply to the right plan item. */
  id: string;
  /** Set when the work comes from a simulator: answers are decisions, not trial prompts. */
  r?: 1;
};

export type Reply = {
  v: 1;
  id: string;
  /** Index of the structured advice the mentor picked. */
  k: number;
  /** Optional short comment, max 280 characters. */
  c?: string;
  /** Mentor agreed to a short meeting or visit. */
  m: boolean;
  /** Whom the student talked to, e.g. "инженер АЗФ"; no personal names required. */
  w?: string;
};

const LIMIT = 400;
const clip = (s: unknown, n = LIMIT) => (typeof s === "string" ? s.slice(0, n) : "");

export function encode(data: Work | Reply): string {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function raw(text: string): unknown {
  try {
    const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function decodeWork(text: string): Work | null {
  const d = raw(text) as Partial<Work> | null;
  if (!d || d.v !== 1 || typeof d.s !== "string" || typeof d.id !== "string") return null;
  if (!Array.isArray(d.a) || d.a.length !== 3) return null;
  return {
    v: 1,
    s: clip(d.s, 40),
    p: d.p ? clip(d.p, 80) : undefined,
    t: clip(d.t, 120),
    a: d.a.map((x) => clip(x)),
    q: clip(d.q),
    l: d.l === "kk" ? "kk" : "ru",
    id: clip(d.id, 24),
    ...(d.r === 1 ? { r: 1 as const } : {}),
  };
}

export function decodeReply(text: string): Reply | null {
  const d = raw(text) as Partial<Reply> | null;
  if (!d || d.v !== 1 || typeof d.id !== "string" || typeof d.k !== "number") return null;
  if (!Number.isInteger(d.k) || d.k < 0 || d.k > 5) return null;
  return {
    v: 1,
    id: clip(d.id, 24),
    k: d.k,
    c: d.c ? clip(d.c, 280) : undefined,
    m: d.m === true,
    w: d.w ? clip(d.w, 80) : undefined,
  };
}

/** Finds a hash parameter like "#w=..." without touching the query string. */
export function hashParam(hash: string, key: string) {
  const m = new RegExp("[#&]" + key + "=([A-Za-z0-9_-]+)").exec(hash);
  return m ? m[1] : null;
}

/** Simple check for phone numbers, emails and long digit runs in free text. */
export function personalData(text: string) {
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text) || /(^|\D)\d{12}(\D|$)/.test(text)) return true;
  // A Kazakhstan phone: 10–11 digits starting with 7 or 8, possibly split by spaces, brackets or dashes.
  for (const run of [...(text.match(/\+?\d[\d\s()-]*\d/g) ?? []), ...(text.match(/\d{10,11}/g) ?? [])]) {
    const d = run.replace(/\D/g, "");
    if ((d.length === 11 && /^[78]7/.test(d)) || (d.length === 10 && d[0] === "7")) return true;
  }
  return false;
}

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");
