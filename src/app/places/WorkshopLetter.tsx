import { useState } from "react";
import {
  briefs,
  isField,
  restore,
  type Entry,
  type Field,
} from "../workshop/model";
import { CopyButton, type Locale } from "../../ui/common";
import { places } from "./directory";
import styles from "./places.module.css";

function readFinishedWork() {
  const raw = localStorage.getItem("qadam.workshop.v1");
  if (!raw) return null;
  const saved = JSON.parse(raw);
  if (!isField(saved?.field) || saved.ready !== true) return null;
  const source = saved.entries?.[saved.field];
  if (
    !Array.isArray(source?.answers) ||
    source.answers.length !== briefs[saved.field as Field].prompts.length ||
    !source.answers.every((answer: unknown) => typeof answer === "string") ||
    typeof source.question !== "string" ||
    typeof source.profession !== "string"
  )
    return null;
  const draft = restore(raw, null);
  const entry = draft.entries[draft.field];
  return draft.ready && entry ? { field: draft.field, entry } : null;
}

export default function WorkshopLetter({ loc }: { loc: Locale }) {
  const { t, lang } = loc;
  const i = lang === "ru" ? 0 : 1;
  const [work, setWork] = useState<{ field: Field; entry: Entry } | null>(null);
  const [error, setError] = useState(false);
  const [recipient, setRecipient] = useState("");
  const place = places.find((p) => p.url === recipient);
  function importWork() {
    let finished = null;
    try {
      finished = readFinishedWork();
    } catch {
      /* Storage can be unavailable or malformed. */
    }
    setWork(finished);
    setError(!finished);
  }
  let letter = "";
  let subject = "";
  if (work && place) {
    const { entry, field } = work;
    const brief = briefs[field];
    subject =
      brief.artifact[i] +
      " · " +
      (field === "custom" ? entry.profession.trim() : brief.name[i]);
    letter = [
      t("Получатель", "Алушы") + " · " + place.name[i],
      t(
        "Здравствуйте! Я учусь в школе. Можно ли попросить специалиста посмотреть мою работу и ответить на вопрос?",
        "Сәлеметсіз бе! Мен мектепте оқимын. Мамандарыңыздың бірі жұмысымды қарап, сұрағыма жауап бере ала ма?",
      ),
      subject,
      ...brief.prompts.map(
        (prompt, j) => prompt[i] + "\n" + entry.answers[j].trim(),
      ),
      t("Вопрос специалисту", "Маманға сұрақ") +
        "\n" +
        (entry.question.trim() || brief.question[i]),
      t("Спасибо!", "Рақмет!"),
    ].join("\n\n");
  }
  // Encoding through TextEncoder also handles a lone surrogate at a storage length boundary.
  const encodeMail = (s: string) =>
    encodeURIComponent(new TextDecoder().decode(new TextEncoder().encode(s)));
  return (
    <section className={styles.handoff}>
      <a href="/workshop">
        ← {t("Вернуться в мастерскую", "Шеберханаға оралу")}
      </a>
      <h2>{t("Письмо с твоей работой", "Жұмысың туралы хат")}</h2>
      {!work && (
        <>
          <p>
            {t(
              "Загрузи готовую работу из мастерской в этом браузере, затем выбери организацию для письма.",
              "Осы браузердегі шеберханадан дайын жұмысыңды жүктеп, хат жазатын ұйымды таңда.",
            )}
          </p>
          <button className="btn outline" onClick={importWork}>
            {t("Загрузить готовую работу", "Дайын жұмысты жүктеу")}
          </button>
        </>
      )}
      {error && (
        <p role="status">
          {t(
            "Загрузить работу не удалось. Открой мастерскую в этом браузере и нажми «Собрать работу».",
            "Жұмысты жүктеу мүмкін болмады. Осы браузерде шеберхананы ашып, «Жұмысты құрастыру» түймесін бас.",
          )}
        </p>
      )}
      {work && (
        <label>
          {t("Организация для письма", "Хат алатын ұйым")}
          <select
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          >
            <option value="">{t("Выбери организацию", "Ұйымды таңда")}</option>
            {places.map((p) => (
              <option key={p.url} value={p.url}>
                {p.name[i]}
              </option>
            ))}
          </select>
        </label>
      )}
      {work && place && (
        <>
          <h3>{t("Предпросмотр письма", "Хатты алдын ала қарау")}</h3>
          <p className={styles.letter}>{letter}</p>
          <p>
            {place.contact} ·{" "}
            <a href={place.url}>
              {t("Официальные контакты", "Ресми байланыс деректері")} ↗
            </a>
          </p>
          <div className={styles.actions}>
            <CopyButton loc={loc} value={letter} />
            {place.contact.includes("@") && (
              <a
                className="btn outline"
                href={`mailto:${place.contact}?subject=${encodeMail(subject)}&body=${encodeMail(letter.replace(/\n/g, "\r\n"))}`}
              >
                {t("Открыть черновик в почте", "Хат жобасын поштада ашу")}
              </a>
            )}
          </div>
        </>
      )}
    </section>
  );
}
