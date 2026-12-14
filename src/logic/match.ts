import { spheres, sphereById, type Pair } from "../data/spheres.ts";

export type Kind =
  | "excursion"
  | "club"
  | "volunteering"
  | "course"
  | "open_day"
  | "mentor_talk"
  | "olympiad_event";

export type Opportunity = {
  id: string;
  sphere: string;
  also?: readonly string[];
  name: Pair;
  kind: Kind;
  what: Pair;
  /** True when the source states a minimum age of 14 or older. */
  from14?: boolean;
  free: boolean | null;
  address?: string;
  phone?: string;
  email?: string;
  instagram?: string;
  website: string;
  source: string;
  checked: string;
};

export type Barrier = "start" | "fear" | "time" | "contacts";
export type Answers = {
  /** One to three sphere ids, most interesting first. */
  interests: string[];
  /** 0: grades 7–8, 1: grades 9–10, 2: grade 11. */
  grade: 0 | 1 | 2;
  /** 0: up to an hour a week, 1: 2–4 hours a week, 2: weekends only. */
  time: 0 | 1 | 2;
  barrier: Barrier;
  /** Whether the student prefers to go with friends. */
  friends: boolean;
};

/** Reason codes are translated in the UI; params stay language-neutral. */
export type Reason =
  | { code: "interest"; rank: number; sphere: string }
  | { code: "near"; sphere: string }
  | { code: "short" }
  | { code: "regular" }
  | { code: "weekend" }
  | { code: "group" }
  | { code: "contact" }
  | { code: "first_step" }
  | { code: "free" }
  | { code: "senior" }
  | { code: "age14" }
  | { code: "paid" }
  | { code: "too_long" };

const oneOff: Kind[] = ["excursion", "open_day", "olympiad_event"];
const weekly: Kind[] = ["club", "course"];
const group: Kind[] = ["excursion", "open_day", "volunteering", "club", "olympiad_event"];

export function score(o: Opportunity, a: Answers) {
  const reasons: Reason[] = [];
  let points = 0;
  const own = [o.sphere, ...(o.also ?? [])];
  const rank = a.interests.findIndex((id) => own.includes(id));
  if (rank >= 0) {
    points += [60, 45, 35][rank] ?? 30;
    // A place whose main field is the interest beats one that only touches it.
    if (o.sphere === a.interests[rank]) points += 6;
    reasons.push({ code: "interest", rank, sphere: a.interests[rank] });
  } else {
    const near = a.interests.find((id) =>
      sphereById(id)?.near.some((n) => own.includes(n)),
    );
    if (!near) return { points: 0, reasons };
    points += 15;
    reasons.push({ code: "near", sphere: near });
  }
  if (a.time === 0) {
    if (weekly.includes(o.kind)) {
      points -= 20;
      reasons.push({ code: "too_long" });
    } else if (o.kind === "mentor_talk" || oneOff.includes(o.kind)) {
      points += 10;
      reasons.push({ code: "short" });
    }
  } else if (a.time === 1 && weekly.includes(o.kind)) {
    points += 10;
    reasons.push({ code: "regular" });
  } else if (a.time === 2) {
    if (weekly.includes(o.kind)) points -= 8;
    else if (oneOff.includes(o.kind) || o.kind === "volunteering") {
      points += 6;
      reasons.push({ code: "weekend" });
    }
  }
  if (a.barrier === "fear" && group.includes(o.kind)) {
    points += 12;
    reasons.push({ code: "group" });
  } else if (a.barrier === "contacts" && (o.kind === "mentor_talk" || o.kind === "open_day")) {
    points += 12;
    reasons.push({ code: "contact" });
  } else if (a.barrier === "start" && oneOff.includes(o.kind)) {
    points += 12;
    reasons.push({ code: "first_step" });
  } else if (a.barrier === "time" && o.kind === "mentor_talk") {
    points += 12;
    reasons.push({ code: "short" });
  }
  if (a.friends && group.includes(o.kind)) points += 4;
  if (o.kind === "open_day") {
    if (a.grade === 2) {
      points += 10;
      reasons.push({ code: "senior" });
    } else if (a.grade === 0) points -= 5;
  }
  if (o.from14 && a.grade === 0) {
    points -= 15;
    reasons.push({ code: "age14" });
  }
  if (o.free === true) {
    points += 5;
    reasons.push({ code: "free" });
  } else if (o.free === false) {
    points -= 8;
    reasons.push({ code: "paid" });
  }
  if (o.phone || o.email || o.instagram) points += 4;
  return { points: Math.max(points, 1), reasons };
}

/** Ranks the catalog for the answers; unrelated places are left out. */
export function rank(list: readonly Opportunity[], a: Answers) {
  return list
    .map((o) => ({ o, ...score(o, a) }))
    .filter((r) => r.reasons.some((x) => x.code === "interest" || x.code === "near"))
    .sort((x, y) => y.points - x.points || x.o.id.localeCompare(y.o.id));
}

/** Plan steps adapt to the barrier the student named. */
export type StepCode = "trial" | "ask" | "visit" | "mentor" | "group" | "short_msg";
export function steps(barrier: Barrier): StepCode[] {
  return {
    start: ["trial", "visit", "ask"],
    fear: ["trial", "group", "ask"],
    time: ["trial", "short_msg", "visit"],
    contacts: ["ask", "mentor", "visit"],
  }[barrier] as StepCode[];
}

/** Finds spheres for a profession typed by the student, e.g. "ветеринар". */
export function findSpheres(query: string) {
  const q = query.trim().toLowerCase();
  if (q.length < 3) return [];
  const stem = q.slice(0, Math.max(3, q.length - 2));
  return spheres.filter((s) =>
    [...s.name, ...s.about, ...s.careers.flat()].some((text) =>
      text.toLowerCase().includes(stem),
    ),
  );
}

export const validAnswers = (raw: unknown): Answers | null => {
  const a = raw as Partial<Answers> | null;
  if (!a || !Array.isArray(a.interests)) return null;
  const interests = a.interests.filter((id) => typeof id === "string" && sphereById(id)).slice(0, 3);
  if (!interests.length) return null;
  const pick = <T,>(v: unknown, list: readonly T[], d: T) => (list.includes(v as T) ? (v as T) : d);
  return {
    interests,
    grade: pick(a.grade, [0, 1, 2] as const, 1),
    time: pick(a.time, [0, 1, 2] as const, 1),
    barrier: pick(a.barrier, ["start", "fear", "time", "contacts"] as const, "start"),
    friends: a.friends === true,
  };
};

/** The field to talk about: the student's own interest if the place covers it. */
export function topicFor(o: Opportunity, a: Answers | null) {
  const own = [o.sphere, ...(o.also ?? [])];
  return a?.interests.find((id) => own.includes(id)) ?? o.sphere;
}
