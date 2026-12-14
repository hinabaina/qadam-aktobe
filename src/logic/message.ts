import type { Lang } from "./mission.ts";

export type Goal = "visit" | "talk" | "open_day" | "join";
export type When = 0 | 1 | 2;

const grades: Record<Lang, string[]> = {
  ru: ["7–8 классе", "9–10 классе", "11 классе"],
  kk: ["7–8 сыныпта", "9–10 сыныпта", "11 сыныпта"],
};
const goals: Record<Lang, Record<Goal, string>> = {
  ru: {
    visit: "Хочу прийти на короткую экскурсию или пробный день и посмотреть, как устроена работа.",
    talk: "Хочу задать специалисту пару вопросов о профессии: 10–15 минут по телефону или лично.",
    open_day: "Хочу узнать, когда ближайший день открытых дверей или экскурсия для школьников.",
    join: "Хочу записаться в кружок, секцию или волонтёрскую группу.",
  },
  kk: {
    visit: "Жұмыстың қалай ұйымдастырылғанын көру үшін қысқа экскурсияға немесе сынақ күніне келгім келеді.",
    talk: "Маманнан мамандық туралы бірнеше сұрақ қойғым келеді: телефонмен не жеке, 10–15 минут.",
    open_day: "Мектеп оқушыларына арналған ашық есік күні не экскурсия қашан болатынын білгім келеді.",
    join: "Үйірмеге, секцияға не еріктілер тобына жазылғым келеді.",
  },
};
const whens: Record<Lang, string[]> = {
  ru: ["в будни после уроков", "в выходные", "в любой день по договорённости"],
  kk: ["жұмыс күндері сабақтан кейін", "демалыс күндері", "келісім бойынша кез келген күні"],
};

export function requestText(o: {
  lang: Lang;
  grade: 0 | 1 | 2;
  sphere: string;
  goal: Goal;
  when: When;
  adult: boolean;
  question?: string;
}) {
  const ru = o.lang === "ru";
  const lines = [
    ru ? "Здравствуйте!" : "Сәлеметсіз бе!",
    ru
      ? `Я учусь в ${grades.ru[o.grade]} в Актобе и интересуюсь направлением «${o.sphere}».`
      : `Мен Ақтөбеде ${grades.kk[o.grade]} оқимын, «${o.sphere}» бағытына қызығамын.`,
    goals[o.lang][o.goal],
    ru ? `Мне удобно ${whens.ru[o.when]}.` : `Маған ${whens.kk[o.when]} ыңғайлы.`,
  ];
  if (o.adult) lines.push(ru ? "Приду вместе с родителем или учителем." : "Ата-анаммен не мұғаліммен бірге келемін.");
  if (o.question?.trim()) lines.push((ru ? "Мой вопрос: " : "Сұрағым: ") + o.question.trim());
  lines.push(
    ru
      ? "Подскажите, пожалуйста, возможно ли это и к кому обратиться. Спасибо!"
      : "Бұл мүмкін бе және кімге жүгінуге болады, айтып жібересіз бе? Рахмет!",
  );
  return lines.join("\n");
}

export const digits = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? "7" + d : d.length === 11 && d[0] === "8" ? "7" + d.slice(1) : d;
};

/** Kazakhstan mobile operator codes (700–709, 747, 750–751, 760–764, 771, 775–778); city codes like 7132 are landlines. */
export const isMobile = (phone: string) => {
  const d = digits(phone);
  return d.length === 11 && d[0] === "7" && /^(70\d|747|75[01]|76[0-4]|771|77[5-8])$/.test(d.slice(1, 4));
};

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${digits(phone)}?text=${encodeURIComponent(text)}`;
export const telLink = (phone: string) => `tel:+${digits(phone)}`;
export const mailLink = (email: string, subject: string, text: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
export const tgShare = (url: string, text: string) =>
  `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
export const waShare = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Calendar reminder at 16:00 Aktobe time (UTC+5), `days` days from `from`. */
export function reminder(title: string, details: string, from: Date, days: number) {
  const day = new Date(from.getTime() + days * 86400000);
  const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 11, 0));
  const end = new Date(start.getTime() + 15 * 60000);
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Qadam//Aktobe//RU",
    "BEGIN:VEVENT",
    `UID:${stamp(start)}-${Math.random().toString(36).slice(2)}@qadam`,
    `DTSTAMP:${stamp(from)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(details)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT0M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
