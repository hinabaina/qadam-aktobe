"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { CopyButton, LangSelect, Logo, useLang } from "../../ui/common";
import { findPlaces, places } from "./directory";
import WorkshopLetter from "./WorkshopLetter";
import styles from "./places.module.css";

export default function Places() {
  const loc = useLang();
  const { t } = loc;
  const i = loc.lang === "ru" ? 0 : 1;
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("");
  const results = findPlaces(query, sector);
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Logo />
        <LangSelect loc={loc} />
      </header>
      <main>
        <h1>{t("Организации Актобе", "Ақтөбе ұйымдары")}</h1>
        <p className={styles.intro}>
          {t(
            "Выбери профессию и подготовь вопрос специалисту. В каждой карточке есть черновик обращения и официальные контакты.",
            "Мамандықты таңдап, маманға сұрақ дайында. Әр ұйымның карточкасында хат үлгісі мен ресми байланыс деректері бар.",
          )}
        </p>
        <WorkshopLetter loc={loc} />
        <div className={styles.filters}>
          <label>
            {t("Поиск", "Іздеу")}
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                "Название или профессия",
                "Ұйым атауы немесе мамандық",
              )}
            />
          </label>
          <label>
            {t("Сфера", "Сала")}
            <select value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="">{t("Все сферы", "Барлық сала")}</option>
              {Array.from(
                new Map(places.map((p) => [p.sector[0], p.sector[i]])),
              ).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p role="status">
          {t("Найдено организаций", "Табылған ұйымдар саны")} · {results.length}
        </p>
        <div className={styles.grid}>
          {results.map((p) => {
            const draft =
              t(
                "Здравствуйте! Я учусь в школе и знакомлюсь с профессиями.",
                "Сәлеметсіз бе! Мен мектепте оқимын, түрлі мамандықтармен танысып жүрмін.",
              ) +
              " " +
              p.question[i] +
              " " +
              t("Спасибо!", "Рақмет!");
            return (
              <article className={styles.card} key={p.url}>
                <span className={styles.sector}>{p.sector[i]}</span>
                <h2>{p.name[i]}</h2>
                <p>
                  {t("Профессия", "Мамандық")} · <strong>{p.role[i]}</strong>
                </p>
                <div>
                  <p>{p.contact}</p>
                  <a href={p.url}>
                    {t("Официальные контакты", "Ресми байланыс деректері")}{" "}
                    <ArrowUpRight size={16} aria-hidden />
                  </a>
                </div>
                <details>
                  <summary>{t("Черновик обращения", "Хат үлгісі")}</summary>
                  <p>{draft}</p>
                  <CopyButton loc={loc} value={draft} />
                </details>
              </article>
            );
          })}
        </div>
        {!results.length && (
          <button
            className="btn outline"
            onClick={() => {
              setSector("");
              setQuery("");
            }}
          >
            {t("Сбросить поиск и фильтр", "Іздеу мен сүзгіні тазарту")}
          </button>
        )}
      </main>
    </div>
  );
}
