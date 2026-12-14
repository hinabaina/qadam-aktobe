"use client";

import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  Plus,
  Shapes,
  BookOpen,
  Leaf,
  PencilRuler,
  Compass,
} from "lucide-react";
import { roleTitle, type Role } from "../logic/mission";
import { briefs } from "../app/workshop/model";
import type { Locale } from "./common";
import { Picture } from "./Picture";
import "../app/explore.css";

const interests = {
  organize: ["Организовывать", "Ұйымдастыру"],
  analyze: ["Исследовать данные", "Деректерді зерттеу"],
  create: ["Придумывать новое", "Идея ойлап табу"],
  help: ["Помогать людям", "Адамдарға көмектесу"],
  build: ["Работать руками", "Қолмен жұмыс істеу"],
  nature: ["Изучать природу", "Табиғатты зерттеу"],
} as const;
type Interest = keyof typeof interests;
type Copy = readonly [string, string];
type Workshop = "teaching" | "design" | "ecology";
const workshops = {
  teaching: { title: ["Учитель", "Мұғалім"], icon: BookOpen },
  design: { title: ["Дизайнер", "Дизайнер"], icon: PencilRuler },
  ecology: { title: ["Эколог", "Эколог"], icon: Leaf },
} as const;
const order = [
  "cargo",
  "teaching",
  "studio",
  "design",
  "desk",
  "ecology",
] as const;
function isWorkshop(id: Role | Workshop): id is Workshop {
  return id in workshops;
}
const missions: Record<Role | Workshop, { matches: Interest[]; task: Copy }> = {
  teaching: { matches: ["help", "organize"], task: briefs.teaching.task },
  design: { matches: ["create", "build"], task: briefs.design.task },
  ecology: { matches: ["nature", "analyze"], task: briefs.ecology.task },
  cargo: {
    matches: ["organize", "analyze"],
    task: [
      "Выбери маршрут доставки с учётом цены и срока.",
      "Баға мен мерзімді ескеріп, жеткізу бағытын таңда.",
    ],
  },
  studio: {
    matches: ["create", "organize"],
    task: [
      "Реши, какую задачу клиента возьмёт IT-команда.",
      "IT тобы клиенттің қай міндетін шешетінін таңда.",
    ],
  },
  desk: {
    matches: ["analyze"],
    task: [
      "Сравни риски и прими решение для клиента.",
      "Тәуекелдерді салыстырып, клиент үшін шешім қабылда.",
    ],
  },
};

export default function Explore({
  loc: { lang, t },
  go,
}: {
  loc: Locale;
  go: (destination: string) => void;
}) {
  const [selected, setSelected] = useState<Interest[]>([]);
  const keys = Object.keys(interests) as Interest[];
  const ranked = order
    .map((role) => ({
      role,
      hits: missions[role].matches.filter((key) => selected.includes(key)),
    }))
    .filter(({ hits }) => selected.length === 0 || hits.length > 0)
    .sort((a, b) => b.hits.length - a.hits.length);
  function toggle(key: Interest) {
    setSelected((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    );
  }
  return (
    <div className="explore" lang={lang}>
      <section className="ex-picker">
        <h1>{t("Что тебе интересно делать?", "Саған не істеген ұнайды?")}</h1>
        <p>
          {t(
            "Выбери занятия или сразу попробуй профессию.",
            "Ұнайтын істерді таңда немесе бірден мамандықты сынап көр.",
          )}
        </p>
        <div
          className="ex-chips"
          role="group"
          aria-label={t("Интересы", "Қызығушылықтар")}
        >
          <button
            type="button"
            aria-pressed={!selected.length}
            onClick={() => setSelected([])}
          >
            <Compass size={16} aria-hidden />
            {t("Пока не знаю", "Әлі білмеймін")}
          </button>
          {keys.map((key) => {
            const active = selected.includes(key);
            const Mark = active ? Check : Plus;
            return (
              <button
                type="button"
                key={key}
                aria-pressed={active}
                onClick={() => toggle(key)}
              >
                <Mark size={16} aria-hidden />
                {t(interests[key][0], interests[key][1])}
              </button>
            );
          })}
        </div>
      </section>
      <section className="ex-trials">
        <h2>{t("Попробуй себя в деле", "Өзіңді сынап көр")}</h2>
        <div className="ex-grid">
          {ranked.map(({ role, hits }) => {
            const field = isWorkshop(role) ? workshops[role] : null;
            const title = isWorkshop(role)
              ? t(workshops[role].title[0], workshops[role].title[1])
              : roleTitle(role, lang);
            return (
              <article className={"ex-card ex-" + role} key={role}>
                <div className="ex-art">
                  {field ? (
                    <field.icon
                      className="ex-symbol"
                      aria-hidden
                      strokeWidth={1.4}
                    />
                  ) : (
                    !isWorkshop(role) && <Picture role={role} />
                  )}
                </div>
                <div className="ex-body">
                  <h3>{title}</h3>
                  <p>{t(...missions[role].task)}</p>
                  {hits.length > 0 && (
                    <small className="ex-match">
                      <Check size={15} aria-hidden />
                      {hits
                        .map((key) => t(interests[key][0], interests[key][1]))
                        .join(" · ")}
                    </small>
                  )}
                  {isWorkshop(role) ? (
                    <a
                      className="ex-launch"
                      href={"/workshop?field=" + role}
                      aria-label={
                        t("В мастерскую", "Шеберханаға өту") + " — " + title
                      }
                    >
                      {t("В мастерскую", "Шеберханаға өту")}
                      <ArrowRight size={17} aria-hidden />
                    </a>
                  ) : (
                    <button
                      type="button"
                      data-role={role}
                      onClick={() => go(role)}
                      aria-label={
                        t("Начать пробу", "Сынаманың басына өту") +
                        " — " +
                        roleTitle(role, lang)
                      }
                    >
                      {t("Начать пробу", "Сынап көру")}
                      <ArrowRight size={17} aria-hidden />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <div className="ex-links">
        <a href="/workshop?field=custom">
          <Shapes aria-hidden />
          <span>
            <strong>{t("Своя профессия", "Өз мамандығым")}</strong>
            <span>{t("Создай свою пробу", "Өз сынамаңды құрастыр")}</span>
          </span>
          <ArrowUpRight aria-hidden />
        </a>
        <a href="/places">
          <MapPin aria-hidden />
          <span>
            <strong>
              {t("Куда пойти в Актобе", "Ақтөбеде қайда баруға болады?")}
            </strong>
            <span>
              {t(
                "Справочник проверенных организаций города",
                "Қаладағы тексерілген ұйымдардың анықтамалығы",
              )}
            </span>
          </span>
          <ArrowUpRight aria-hidden />
        </a>
      </div>
    </div>
  );
}
