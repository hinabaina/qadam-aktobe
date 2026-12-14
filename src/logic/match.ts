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
  /** Whose phone or account it is, when not the place itself (e.g. the culture department). */
  via?: Pair;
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
    if (!reasons.some((r) => r.code === "short")) reasons.push({ code: "short" });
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

/** Extra words a student may type, in Russian and Kazakh, per sphere. */
const keywords: Record<string, string> = {
  it: "программист разработчик айти it кодер код сайт игры геймдев робототехника робот нейросети ии кибербезопасность бағдарламашы әзірлеуші ойын",
  engineering: "инженер нефтяник нефть газовик газ завод энергетик механик электрик сварщик металлург горняк шахтёр шахтер технолог мұнайшы мұнай электрші",
  medicine: "врач доктор медсестра медбрат хирург стоматолог фармацевт провизор педиатр медик лаборант психиатр дәрігер мейіргер мейірбике тіс",
  education: "учитель педагог преподаватель воспитатель вожатый репетитор логопед мұғалім тәрбиеші оқытушы",
  science_ecology: "учёный ученый эколог биолог химик физик астроном геолог синоптик метеоролог ғалым зерттеуші",
  creative_design: "дизайнер архитектор художник иллюстратор аниматор фотограф 3d ux ui сәулетші суретші",
  media: "журналист блогер видеограф монтажёр монтажер оператор smm редактор копирайтер ведущий радио телевидение тілші жүргізуші",
  culture_arts: "актёр актер режиссёр режиссер музыкант певец певица танцор хореограф музей библиотекарь театр кино әнші биші актриса",
  business_finance: "бизнес предприниматель бухгалтер экономист финансист банкир брокер менеджер маркетолог продажи аудитор кәсіпкер есепші қаржыгер",
  logistics_transport: "логист водитель пилот лётчик летчик машинист диспетчер стюардесса стюард курьер авиация поезд железная ұшқыш жүргізуші",
  public_service_law: "юрист адвокат прокурор судья полицейский полиция следователь нотариус госслужащий спасатель пожарный военный дипломат заңгер құтқарушы",
  sports: "тренер спортсмен футболист боксёр боксер борец фитнес инструктор шахматист жаттықтырушы спортшы",
  agro_food: "ветеринар агроном фермер повар кондитер пекарь зоотехник пищевой малшы аспаз ветеринария",
  volunteering_social: "волонтёр волонтер соцработник социальный ерікті нко помощь",
  construction_city: "строитель прораб сметчик урбанист дорожник сантехник монтажник проектировщик құрылысшы",
  tourism_service: "гид экскурсовод официант бариста администратор отель гостиница туризм турагент организатор ивент стилист парикмахер визажист повар даяшы",
};

const words = (text: string) => text.toLowerCase().split(/[^a-zа-яёәғқңөұүһі0-9]+/).filter((w) => w.length >= 2);

/** Finds spheres for a profession typed by the student, e.g. "ветеринар" or "ұшқыш". Matches word starts. */
export function findSpheres(query: string) {
  const q = words(query)[0] ?? "";
  if (q.length < 3) return [];
  // Allow simple word endings: "ветеринаром" still finds "ветеринар".
  const stem = q.length >= 7 ? q.slice(0, q.length - 2) : q;
  return spheres.filter((s) =>
    words([...s.name, ...s.careers.flat(), keywords[s.id] ?? ""].join(" ")).some(
      (w) => w.startsWith(stem) || (w.length >= 5 && q.startsWith(w)),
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
