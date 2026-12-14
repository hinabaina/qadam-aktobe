"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { Logo, LangSelect, useLang } from "../../ui/common";
import {
  briefs,
  fields,
  restore,
  empty,
  formatWork,WORKSHOP_STORAGE_KEY as key,type Draft,
  type Entry,
  type Field,
} from "./model";
import styles from "./workshop.module.css";


const subscribe = () => () => {};
export default function Workshop() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? (
    <Studio />
  ) : (
    <main aria-busy="true">Qadam · Мастерская / Шеберхана</main>
  );
}
function Studio() {
  const loc = useLang(),
    { t } = loc;
  const [draft, updateDraft] = useState(() => {
    let raw = null;
    try {
      raw = localStorage.getItem(key);
    } catch {}
    return restore(raw, new URLSearchParams(location.search).get("field"));
  });
  const [storageOk, setStorageOk] = useState(true);
  const [message, setMessage] = useState<"copied" | "manual" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const focusTitle = () => requestAnimationFrame(() => title.current?.focus());
  const { field, entries, ready } = draft,
    entry = entries[field] ?? empty(),
    brief = briefs[field];
  const tr = (pair: [string, string]) => t(...pair);
  const profession =
    field === "custom" ? entry.profession.trim() : tr(brief.name);
  const question = entry.question.trim() || tr(brief.question);
  const text=formatWork(draft,loc.lang);
 function setDraft(next:Draft){
 updateDraft(next);
    try {
      if (Object.keys(next.entries).length)
        localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      setStorageOk(true);
    } catch {
      setStorageOk(false);
    }
  }
  function edit(patch: Partial<Entry>) {
    setDraft({
      ...draft,
      entries: { ...entries, [field]: { ...entry, ...patch } },
    });
  }
  function select(next: Field) {
    setDraft({ ...draft, field: next });
    setConfirm(false);
  }
  function showReady(value: boolean) {
    setDraft({ ...draft, ready: value });
    setMessage(null);
    setConfirm(false);
    focusTitle();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("copied");
    } catch {
      setMessage("manual");
    }
  }
  async function share() {
    try {
      await navigator.share({ text });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        setMessage("manual");
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "qadam-workshop.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  return (
    <main className={styles.shell}>
      <header className={styles.bar}>
        <Logo />
        <LangSelect loc={loc} />
      </header>
      <section className={styles.hero}>
        <span>{t("Профпроба · Актобе", "Кәсіби сынама · Ақтөбе")}</span>
        <h1 tabIndex={-1} ref={title}>
          {ready
            ? t("Работа для наставника", "Тәлімгерге арналған жұмыс")
            : t("Мастерская профессий", "Мамандықтар шеберханасы")}
        </h1>
        <p>
          {ready
            ? tr(brief.mentor)
            : t(
                "Выбери профессию, реши небольшую задачу и покажи результат местному специалисту.",
                "Мамандық таңда, шағын тапсырманы орындап, нәтижесін жергілікті маманға көрсет.",
              )}
        </p>
      </section>
      {!ready ? (
        <form
          className={styles.panel}
          onSubmit={(e) => {
            e.preventDefault();
            showReady(true);
          }}
        >
          <fieldset>
            <legend>{t("Выбери направление", "Бағытты таңда")}</legend>
            <div className={styles.grid}>
              {fields.map((f) => (
                <label className={styles.option} key={f}>
                  <input
                    type="radio"
                    name="field"
                    checked={field === f}
                    onChange={() => select(f)}
                  />
                  {tr(briefs[f].name)}
                </label>
              ))}
            </div>
          </fieldset>
          {field === "custom" && (
            <label>
              {t("Название профессии", "Мамандық атауы")}
              <input
                required
                pattern=".*\S.*"
                maxLength={80}
                value={entry.profession}
                onChange={(e) => edit({ profession: e.target.value })}
              />
            </label>
          )}
          <div className={styles.brief}>
            <h2>{tr(brief.artifact)}</h2>
            <p>{tr(brief.task)}</p>
          </div>
          <p>
            {t(
              "Опиши ситуацию без имён, адресов и контактов.",
              "Жағдайды аты-жөн, мекенжай және байланыс деректерін көрсетпей сипатта.",
            )}
          </p>
          {brief.prompts.map((p, i) => (
            <label key={i}>
              {tr(p)}
              <textarea
                required
                maxLength={1200}
                rows={3}
                value={entry.answers[i]}
                onChange={(e) => {
                  const value = e.target.value;
                  e.target.setCustomValidity(
                    value && !value.trim()
                      ? t("Добавь ответ.", "Жауап жаз.")
                      : "",
                  );
                  edit({
                    answers: entry.answers.map((a, j) => (i === j ? value : a)),
                  });
                }}
                ref={(el) => {
                  if (el)
                    el.setCustomValidity(
                      el.value && !el.value.trim()
                        ? t("Добавь ответ.", "Жауап жаз.")
                        : "",
                    );
                }}
              />
            </label>
          ))}
          <label>
            {t("Вопрос специалисту", "Маманға сұрақ")}
            <textarea
              rows={3}
              maxLength={320}
              value={entry.question}
              placeholder={tr(brief.question)}
              onChange={(e) => edit({ question: e.target.value })}
            />
            <small>
              {t(
                "Оставь поле пустым, чтобы использовать предложенный вопрос.",
                "Ұсынылған сұрақты қолдану үшін өрісті бос қалдыр.",
              )}
            </small>
          </label>
          <button className={styles.primary}>
            {t("Собрать работу", "Жұмысты құрастыру")} →
          </button>
        </form>
      ) : (
        <>
          <article className={styles.sheet}>
            <small>Qadam · {profession}</small>
            <h2>{tr(brief.artifact)}</h2>
            {brief.prompts.map((p, i) => (
              <section key={i}>
                <h3>{tr(p)}</h3>
                <p>{entry.answers[i].trim()}</p>
              </section>
            ))}
            <section className={styles.brief}>
              <h3>{t("Вопрос специалисту", "Маманға сұрақ")}</h3>
              <p>{question}</p>
            </section>
          </article>
          <section className={styles.panel}>
            <h2>{t("Передай работу", "Жұмысты бөліс")}</h2>
            <a href="/places?from=workshop">
              {t("Найти местную организацию", "Жергілікті ұйымды табу")} →
            </a>
            <div className={styles.actions}>
              {typeof navigator.share === "function" && (
                <button onClick={share}>{t("Поделиться", "Бөлісу")}</button>
              )}
              <button onClick={copy}>{t("Скопировать", "Көшіру")}</button>
              <button onClick={download}>
                {t("Скачать .txt", ".txt жүктеу")}
              </button>
              <button onClick={() => window.print()}>
                {t("Печать", "Басып шығару")}
              </button>
            </div>
            {message && (
              <p role="status">
                {message === "copied"
                  ? t("Работа скопирована.", "Жұмыс көшірілді.")
                  : t(
                      "Выдели текст ниже и скопируй его.",
                      "Төмендегі мәтінді белгілеп, көшір.",
                    )}
              </p>
            )}
            {message === "manual" && (
              <textarea
                aria-label={t("Текст работы", "Жұмыс мәтіні")}
                readOnly
                value={text}
                rows={8}
                onFocus={(e) => e.target.select()}
              />
            )}
            <button onClick={() => showReady(false)}>
              ← {t("Редактировать", "Өңдеу")}
            </button>
          </section>
        </>
      )}
      <footer className={styles.footer}><a href="/#explore">← {t("К выбору профессий","Мамандық таңдауға оралу")}</a>
        <small>
          {storageOk
            ? t(
                "Черновики хранятся только в этом браузере.",
                "Жобалар тек осы браузерде сақталады.",
              )
            : t(
                "Браузер не сохраняет черновик. Скопируй готовую работу.",
                "Браузер жобаны сақтай алмайды. Дайын жұмысты көшіріп ал.",
              )}
        </small>
        {Object.keys(entries).length > 0 &&
          (confirm ? (
            <div>
              <p>
                {t(
                  "Удалить все черновики мастерской с устройства?",
                  "Шеберхананың барлық жобасын құрылғыдан өшіресің бе?",
                )}
              </p>
              <button
                onClick={() => {
                  setDraft(restore(null, field));
                  setConfirm(false);
                  setMessage(null);
                  focusTitle();
                }}
              >
                {t("Удалить", "Өшіру")}
              </button>
              <button onClick={() => setConfirm(false)}>
                {t("Отмена", "Бас тарту")}
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirm(true)}>
              {t("Удалить черновики", "Жобаларды өшіру")}
            </button>
          ))}
      </footer>
    </main>
  );
}
