"use client";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Flag,
  FlaskConical,
  KeyRound,
  MapPinned,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  blank,
  roles,
  roleTitle,
  scenario,
  type Role,
  type Result,
  type Profile,
} from "../logic/mission.ts";
import {
  CopyButton,
  Icon,
  LangSelect,
  Logo,
  Modal,
  Receipt,
  message,
  rpc,
  useLang,
  type Locale,
} from "./common";
import dynamic from "next/dynamic";
import Explore from "./Explore";
import { barriers } from "./common";
import type { Act } from "./Plan";
const Picture = dynamic(() => import("./Picture").then((m) => m.Picture));
const Plan = dynamic(() => import("./Plan").then((m) => m.Plan));
const fresh = { a: -1, b: -1, variant: 0, stage: 0, wrong: false, barrier: 0 };
const emptyDrafts = { cargo: fresh, studio: fresh, desk: fresh };
function restoreDrafts(name: string) {
  try {
    const data = JSON.parse(sessionStorage.getItem(name) || "null");
    if (!data) return emptyDrafts;
    const restored = { ...emptyDrafts };
    for (const role of roles) {
      const d = data[role];
      if (
        !d ||
        ![d.a, d.b, d.variant, d.stage, d.barrier].every(Number.isInteger) ||
        d.a < -1 ||
        d.b < -1 ||
        d.a > 1 ||
        d.b > 2 ||
        d.variant < 0 ||
        d.variant > 2 ||
        d.stage < 0 ||
        d.stage > 2 ||
        d.barrier < 0 ||
        d.barrier > 2 ||
        typeof d.wrong !== "boolean"
      )
        continue;
      const s = scenario(role, d.variant, "ru");
      if ((d.stage > 0 && d.a !== s.first) || (d.stage > 1 && d.b !== s.second))
        continue;
      restored[role] = d;
    }
    return restored;
  } catch {
    return emptyDrafts;
  }
}
type Draft = typeof fresh;
type Popup = "" | "profile" | "report" | "delete" | "erase" | "logout";
const locations = [
  "explore",
  "cargo",
  "studio",
  "desk",
  "paths",
  "about",
  "plan-cargo",
  "plan-studio",
  "plan-desk",
];
const isRole = (s: string): s is Role => roles.some((r) => r === s);
function readHash() {
  const value = window.location.hash.slice(1);
  return locations.includes(value) ? value : "explore";
}
export default function Qadam({ demo = false }: { demo?: boolean }) {
  const loc = useLang();
  const { lang, t } = loc;
  const [section, set] = useState(demo ? "plan-cargo" : "explore"),
    [modal, open] = useState<Popup>(""),
    [profile, profileSet] = useState<Profile>(blank(demo));
  const [waiting, wait] = useState(false),
    [loaded, ready] = useState(false),
    [error, fail] = useState("");
  const [secret, key] = useState(""),
    [loginKey, enter] = useState(""),
    [notice, notify] = useState("");
  const [reportRole, setReportRole] = useState<Role>("cargo"),
    [reason, setReason] = useState(0);
  const [drafts, update] = useState<Record<Role, Draft>>({
    cargo: fresh,
    studio: fresh,
    desk: fresh,
  });
  const role: Role = isRole(section)
    ? section
    : (roles.find((role) => section === "plan-" + role) ?? "cargo");
  const stored = profile.entries.find((r) => r.role === role);
  const draft = drafts[role];
  const storeKey = demo ? "qadam.practice.demo" : "qadam.practice";
  function change(u: Partial<Draft>) {
    const next = { ...drafts, [role]: { ...drafts[role], ...u } };
    update(next);
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(next));
    } catch {}
  }
  function clearDrafts() {
    update(emptyDrafts);
    try {
      sessionStorage.removeItem(storeKey);
    } catch {}
  }

  const s = scenario(role, draft.variant, lang);
  const busy = useRef(false);
  const base = demo ? "/demo" : "/";
  function go(dest: string) {
    if (readHash() !== dest)
      window.history.pushState(null, "", base + "#" + dest);
    set(dest);
    fail("");
    notify("");
    open("");
    window.scrollTo(0, 0);
    document.getElementById("main")?.focus({ preventScroll: true });
  }
  function popup(which: Popup) {
    key("");
    enter("");
    notify("");
    open(which);
    fail("");
  }
  useEffect(() => {
    let live = true;
    const nav = () => {
      set(readHash());
      open("");
      fail("");
      notify("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", nav);
    async function start() {
      update(restoreDrafts(storeKey));
      set(readHash());
      let res = await rpc({ op: "state", demo });
      if (!live) return;
      if (demo && res.profile && !res.profile.loggedIn) {
        res = await rpc({ op: "demo", demo });
        if (!live) return;
      }
      if (res.profile) profileSet(res.profile);
      if (res.error) fail(res.error);
      set(
        demo &&
          !location.hash &&
          res.profile?.entries.some((r) => r.role === "cargo")
          ? "plan-cargo"
          : readHash(),
      );
      ready(true);
    }
    start();
    return () => {
      live = false;
      window.removeEventListener("hashchange", nav);
    };
  }, [demo, storeKey]);
  const act: Act = async (op, extra = {}) => {
    if (busy.current) return;
    busy.current = true;
    wait(true);
    notify("");
    fail("");
    const res: Result = await rpc({ ...extra, op, demo });
    wait(false);
    busy.current = false;
    if (res.error) {
      fail(res.error);
      return;
    }
    if (res.profile) profileSet(res.profile);
    return res;
  };
  function alert() {
    return error ? (
      <div role="alert" className="alert">
        {message(error, lang)}
        {["conflict", "login", "network", "server"].includes(error) && (
          <button className="small" onClick={() => location.reload()}>
            {t("Обновить", "Жаңарту")}
          </button>
        )}
      </div>
    ) : notice ? (
      <p role="status" className="notice">
        {notice}
      </p>
    ) : null;
  }
  async function complete() {
    const res = await act("save", {
      role,
      a: draft.a,
      b: draft.b,
      variant: draft.variant,
      barrier: draft.barrier,
    });
    if (res) {
      change(fresh);
      go("plan-" + role);
    }
  }
  async function confirm() {
    if (!["erase", "logout", "delete"].includes(modal)) return;
    const values =
      modal === "delete" ? { id: stored?.id, rev: stored?.rev } : {};
    const res = await act(modal === "delete" ? "remove" : modal, {
      ...values,
      agree: true,
    });
    if (!res) return;
    popup("");
    clearDrafts();
    go("paths");
  }
  const studying = draft.stage !== 2;
  const chosen = draft.stage === 0 ? draft.a : draft.b;
  const actionLabel = t("Проверить решение", "Жауапты тексеру");
  const next = () => {
    const correct = draft.stage === 0 ? s.first : s.second;
    if (chosen !== correct) {
      change({ wrong: true });
      return;
    }
    change({ wrong: false, stage: draft.stage + 1 });
    requestAnimationFrame(() => {
      document.getElementById("step")?.focus({ preventScroll: true });
      if (innerWidth < 850)
        document
          .querySelector(draft.stage === 1 ? ".duo" : ".work")
          ?.scrollIntoView({ block: "start" });
    });
  };
  const navItems = [
    ["explore", t("Пробы", "Сынамалар")],
    ["paths", t("Мой маршрут", "Бағытым")],
    ["about", t("О проекте", "Жоба туралы")],
  ];
  const links = profile.entries;
  const active = isRole(section)
    ? "explore"
    : section.startsWith("plan-")
      ? "paths"
      : section;
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        {t("К содержанию", "Мазмұнға өту")}
      </a>
      {demo && (
        <div className="demo">
          <span>
            <FlaskConical size={17} />
            {t(
              "Режим жюри · учебная работа. Письма отключены.",
              "Қазылар режимі · оқу жұмысы. Хат жіберілмейді.",
            )}
          </span>
          <button
            disabled={waiting}
            onClick={async () => {
              if (await act("demo")) {
                clearDrafts();
                go("plan-cargo");
              }
            }}
          >
            {t("Сбросить", "Қайта бастау")}
          </button>
          <a href="/">{t("Выйти", "Шығу")}</a>
        </div>
      )}
      <header className="site">
        <div className="wrap top">
          <Logo href={base} />
          <nav>
            {navItems.map(([dest, label]) => (
              <button
                key={dest}
                onClick={() => go(dest)}
                aria-current={dest === active ? "page" : undefined}
              >
                {label}
                {dest === "paths" && links.length > 0 && (
                  <span className="count">{links.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="row tools">
            <LangSelect loc={loc} />
            <button
              disabled={!loaded || waiting}
              className="profile-btn"
              onClick={() => popup("profile")}
            >
              <CircleUserRound size={21} />
              <span>{t("Профиль", "Профиль")}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="wrap" tabIndex={-1}>
        {!modal && alert()}
        {section === "explore" && <Explore loc={loc} go={go} />}
        {isRole(section) && (
          <>
            <div className="trial-heading">
              <button className="link" onClick={() => go("explore")}>
                <ArrowLeft size={16} /> {t("Все направления", "Барлық бағыттар")}
              </button>
              <h1>{roleTitle(role, lang)}</h1>
            </div>
            <div
              role="group"
              className="roles"
              aria-label={t("Выбор профессии", "Кәсіп таңдау")}
            >
              {roles.map((r, i) => (
                <button
                  key={r}
                  className={r}
                  data-role={r}
                  aria-pressed={r === role}
                  onClick={() => go(r)}
                >
                  <span className="digit">0{i + 1}</span>
                  <Icon role={r} size={22} />
                  <span className="label-full">{roleTitle(r, lang)}</span>
                  <span className="label-tiny">
                    {r === "studio"
                      ? t("IT-бизнес", "IT бизнес")
                      : r === "desk"
                        ? t("Брокер", "Брокер")
                        : roleTitle(r, lang)}
                  </span>
                  {links.some((row) => row.role === r) && (
                    <Check size={17} aria-label={t("Пройдено", "Аяқталды")} />
                  )}
                </button>
              ))}
            </div>
            {stored ? (
              <div className="saved duo">
                <Receipt
                  scene={scenario(role, stored.variant, lang)}
                  loc={loc}
                />
                <section className="normal stack">
                  <h2>{t("Проба пройдена", "Сынама аяқталды")}</h2>
                  <p>
                    {t(
                      "Твой вопрос и план уже в маршруте. Можно продолжить с этого места или попробовать другую роль.",
                      "Сұрағың мен жоспарың сақталды. Осы жерден жалғастыр немесе басқа рөлді таңда.",
                    )}
                  </p>
                  <button
                    className="btn primary"
                    onClick={() => go("plan-" + role)}
                  >
                    {t("К моему маршруту", "Бағытыма өту")}
                    <ArrowRight size={18} />
                  </button>
                  <button className="link" onClick={() => popup("delete")}>
                    {t(
                      "Удалить результат и пройти заново",
                      "Нәтижені өшіріп, қайта бастау",
                    )}
                  </button>
                </section>
              </div>
            ) : studying ? (
              <div className={"work " + role}>
                <section className="artboard" key={role + draft.stage}>
                  <div className="artcap row space">
                    <span className="mono">
                      {t("Вариант", "Нұсқа")} / 0{draft.variant + 1}
                    </span>
                    <span className="eyebrow">
                      <Clock3 size={16} />
                      {t("3 мин", "3 минут")}
                    </span>
                  </div>
                  <Picture role={role} step={draft.stage} />
                  <div
                    className={"art-info " + (draft.stage === 1 ? "shift" : "")}
                    aria-live="polite"
                  >
                    <div className="row">
                      <span className="pulse" />
                      {draft.stage === 1 ? s.shock : s.live}
                    </div>
                    <b>
                      {draft.stage === 1
                        ? s.change
                        : chosen >= 0
                          ? s.options[chosen][2]
                          : "—"}
                    </b>
                  </div>
                </section>
                <section className="exercise" aria-live="polite">
                  <div className="row space">
                    <span className="eyebrow">
                      <span className={"progress s" + draft.stage} />
                      {draft.stage === 0
                        ? t("Решение", "Шешім")
                        : t("Новый поворот", "Жаңа жағдай")}{" "}
                      {draft.stage + 1}/2
                    </span>
                    <button
                      className="link"
                      onClick={() =>
                        change({ ...fresh, variant: (draft.variant + 1) % 3 })
                      }
                    >
                      <RefreshCw size={15} />
                      {t("Другие условия", "Шартты өзгерту")}
                    </button>
                  </div>
                  <h2 tabIndex={-1} id="step">
                    {draft.stage === 0 ? s.title : s.shock + ": " + s.change}
                  </h2>
                  <p className="brief">
                    {draft.stage === 0 ? s.brief : s.problem}
                  </p>
                  <div
                    className="options"
                    role="group"
                    aria-label={t("Варианты", "Нұсқалар")}
                  >
                    {(draft.stage === 0
                      ? s.options
                      : s.actions.map((x) => [x])
                    ).map(([name, desc], n) => (
                      <button
                        className="option"
                        key={n}
                        aria-pressed={chosen === n}
                        data-choice={n}
                        onClick={() =>
                          change(
                            draft.stage === 0
                              ? { a: n, wrong: false }
                              : { b: n, wrong: false },
                          )
                        }
                      >
                        <span className="dot" />
                        <strong>{name}</strong>
                        {desc && <span className="desc">{desc}</span>}
                      </button>
                    ))}
                  </div>
                  {draft.wrong && (
                    <p role="alert" className="feedback">
                      {draft.stage === 0 ? s.hint : s.help[draft.b] || s.more}
                    </p>
                  )}
                  <div className="row submit">
                    {draft.stage === 1 && (
                      <button
                        className="btn outline"
                        aria-label={t("Назад", "Артқа")}
                        onClick={() => change({ stage: 0, wrong: false })}
                      >
                        <ArrowLeft size={18} />
                      </button>
                    )}
                    <button
                      className="btn primary grow"
                      data-check="answer"
                      disabled={chosen < 0 || draft.wrong}
                      onClick={next}
                    >
                      {actionLabel}
                      <ArrowRight size={19} />
                    </button>
                  </div>
                </section>
              </div>
            ) : (
              <div className="duo">
                <Receipt scene={s} loc={loc} />
                <section className="normal stack">
                  <span className="eyebrow">
                    <BadgeCheck size={18} />
                    {t("Оба решения верны", "Екі шешім де дұрыс")}
                  </span>
                  <h2 tabIndex={-1} id="step">
                    {t(
                      "Что мешает сделать первый шаг?",
                      "Алғашқы қадамға не кедергі?",
                    )}
                  </h2>
                  <p>
                    {t(
                      "От этого зависит план на неделю. В конце у тебя будет вопрос для специалиста из Актобе.",
                      "Апталық жоспар осыған байланысты. Соңында ақтөбелік маманға арналған сұрағың болады.",
                    )}
                  </p>
                  {barriers(loc).map((b, i) => (
                    <button
                      className="option"
                      key={i}
                      onClick={() => change({ barrier: i })}
                      aria-pressed={draft.barrier === i}
                    >
                      <span className="dot" />
                      {b}
                    </button>
                  ))}
                  {(error === "network" || error === "server") && (
                    <section className="offline stack">
                      <p role="status">
                        {t(
                          "Ответы останутся в этой вкладке. Когда сеть вернётся, повтори сохранение. Пока можно обсудить работу со взрослым.",
                          "Жауаптар осы бетте қалады. Байланыс оралғанда қайта сақта. Әзірге жұмысты ересекпен талқылай аласың.",
                        )}
                      </p>
                      <h3>{s.org.name}</h3>
                      <p>{s.questions[0]}</p>
                    </section>
                  )}
                  <button
                    className="btn primary"
                    disabled={waiting || !loaded}
                    data-save="route"
                    onClick={complete}
                  >
                    {waiting
                      ? t("Сохранение…", "Сақталуда…")
                      : t("Сохранить маршрут", "Бағытты сақтау")}
                    <ArrowRight size={18} />
                  </button>
                  <small>
                    {t(
                      "Без регистрации. На сервере останутся только номера решений и шаги. В этом браузере появится ключ сессии.",
                      "Тіркелудің қажеті жоқ. Серверде шешім нөмірлері мен қадамдар ғана сақталады. Браузерде сеанс кілті қалады.",
                    )}
                  </small>
                </section>
              </div>
            )}
            <div className="meta row space">
              <span>
                <ShieldCheck size={16} />
                {t(
                  "Все вводные учебные. Без денег и личных данных.",
                  "Мәліметтер оқу үшін берілген. Ақша мен жеке дерек қажет емес.",
                )}
              </span>
              <button className="link" onClick={() => go("about")}>
                {t("Как это работает", "Бұл қалай жұмыс істейді")}
                <ArrowUpRight size={16} />
              </button>
            </div>
          </>
        )}
        {section === "paths" && (
          <>
            <div className="page-title">
              <span className="eyebrow">
                <Flag size={18} />
                {t("Сохранённые пробы", "Сақталған сынамалар")}
              </span>
              <h1>{t("Мой маршрут", "Менің бағытым")}</h1>
              <p>
                {t(
                  "На каждую профессию свой план. Шаги можно делать в удобном темпе.",
                  "Әр кәсіптің өз жоспары бар. Қадамдарды өзіңе ыңғайлы уақытта орында.",
                )}
              </p>
            </div>
            {!loaded ? (
              <p role="status">{t("Загрузка…", "Жүктелуде…")}</p>
            ) : links.length === 0 ? (
              <div className="empty normal">
                <h2>
                  {t(
                    "Пока нет завершённых проб",
                    "Аяқталған сынама әзірге жоқ",
                  )}
                </h2>
                <p>
                  {t(
                    "Реши две задачи и сохрани первый маршрут. Это займёт несколько минут.",
                    "Екі тапсырманы орындап, алғашқы бағытыңды сақта. Оған бірнеше минут жетеді.",
                  )}
                </p>
                <button className="btn primary" onClick={() => go("explore")}>
                  {t("Выбрать пробу", "Сынама таңдау")}
                  <ArrowRight size={18} />
                </button>
              </div>
            ) : (
              links.map((r) => (
                <button
                  className={"path-row " + r.role}
                  key={r.id}
                  onClick={() => go("plan-" + r.role)}
                >
                  <span className="glyph">
                    <Icon role={r.role} size={27} />
                  </span>
                  <strong>{roleTitle(r.role, lang)}</strong>
                  <span>
                    {r.feedback !== null
                      ? t("Есть совет", "Кеңес келді")
                      : t("Шаги", "Қадамдар") +
                        ": " +
                        r.checks.toString(2).replaceAll("0", "").length +
                        "/7"}
                  </span>
                  <ChevronRight />
                </button>
              ))
            )}
            {links.length > 0 && (
              <p className="small">
                {t(
                  "Доступ к своему маршруту на другом устройстве можно настроить в профиле.",
                  "Басқа құрылғыдан кіруді профильде реттей аласың.",
                )}
              </p>
            )}
          </>
        )}
        {section.startsWith("plan-") &&
          (stored ? (
            <Plan
              key={stored.id}
              {...{ loc, act, demo, waiting }}
              row={stored}
              back={() => go("paths")}
              remove={() => popup("delete")}
              report={() => {
                setReportRole(stored.role);
                popup("report");
              }}
            />
          ) : (
            <div className="normal solo">
              {loaded ? (
                <>
                  <h2>{t("Маршрут не найден", "Бағыт табылмады")}</h2>
                  <p>
                    {t(
                      "Открой профиль с ключом или пройди новую пробу.",
                      "Профильге кілтпен кір немесе жаңа сынаманы баста.",
                    )}
                  </p>
                  <button className="btn primary" onClick={() => go(role)}>
                    {t("К пробе", "Сынамаға өту")}
                  </button>
                </>
              ) : (
                <p role="status">{t("Загружаем…", "Жүктелуде…")}</p>
              )}
            </div>
          ))}
        {section === "about" && <About loc={loc} go={go} demo={demo} />}
      </main>
      <footer className="wrap">
        <span>Qadam · {t("Актобе", "Ақтөбе")}</span>
        <div className="row wrapline">
          {!demo && (
            <>
              <button
                className="link"
                onClick={() => {
                  setReportRole(role);
                  popup("report");
                }}
              >
                {t("Сообщить о проблеме", "Мәселені хабарлау")}
              </button>
              <a href="/demo">{t("Демо для жюри", "Қазыларға демо")}</a>
            </>
          )}
          <a href="/test">{t("Для наблюдателя", "Бақылаушыға")}</a>
        </div>
      </footer>
      {modal && (
        <Modal
          loc={loc}
          close={() => popup("")}
          title={
            modal === "profile"
              ? t("Личный профиль", "Жеке профиль")
              : modal === "report"
                ? t("Сообщить о проблеме", "Мәселені хабарлау")
                : modal === "logout"
                  ? t("Выйти из профиля?", "Профильден шығу керек пе?")
                  : t("Удалить данные?", "Деректерді өшіру керек пе?")
          }
        >
          {alert()}
          {modal === "profile" && (
            <div className="stack">
              {demo ? (
                <p>
                  {t(
                    "Демо-профиль отделён от обычного. Для работы с собственным профилем выйди из демо.",
                    "Демо профиль жеке профильден бөлек. Өз профиліңе өту үшін демодан шық.",
                  )}
                </p>
              ) : (
                <>
                  <p>
                    {t(
                      "Имя, телефон и школа не нужны. Твой профиль работает в этом браузере 30 дней после входа. Для другого устройства создай личный ключ.",
                      "Аты-жөніңді, телефон нөміріңді, мектебіңді сұрамаймыз. Профиль кіргеннен кейін 30 күн жұмыс істейді. Басқа құрылғы үшін жеке кілт жаса.",
                    )}
                  </p>
                  {secret ? (
                    <>
                      <p className="notice">
                        {t(
                          "Сохрани этот ключ сейчас. Мы не сможем его показать снова. Не отправляй его наставнику.",
                          "Кілтті қазір сақта. Оны қайта көрсете алмаймыз. Тәлімгерге жіберме.",
                        )}
                      </p>
                      <code>{secret}</code>
                      <CopyButton value={secret} loc={loc} />
                    </>
                  ) : (
                    <button
                      className="btn primary"
                      disabled={waiting}
                      onClick={async () => {
                        const res = await act("key", { agree: true });
                        if (res?.code) key(res.code);
                      }}
                    >
                      <KeyRound size={17} />
                      {profile.keyed
                        ? t(
                            "Заменить ключ и выйти на других устройствах",
                            "Кілтті ауыстырып, басқа құрылғылардан шығу",
                          )
                        : t(
                            "Создать ключ без регистрации",
                            "Тіркелмей кілт жасау",
                          )}
                    </button>
                  )}
                  {!profile.keyed && (
                    <form
                      className="stack"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const r = await act("login", {
                          code: loginKey.trim(),
                          agree: true,
                        });
                        if (r) {
                          clearDrafts();
                          popup("");
                          go("paths");
                        }
                      }}
                    >
                      <label className="column">
                        {t(
                          "Есть ключ? Войди на этом устройстве.",
                          "Кілтің бар ма? Осы құрылғыдан кір.",
                        )}
                        <input
                          type="password"
                          autoComplete="off"
                          minLength={24}
                          maxLength={24}
                          required
                          value={loginKey}
                          onChange={(e) => enter(e.target.value)}
                        />
                      </label>
                      {!!links.length && (
                        <label className="check">
                          <input type="checkbox" required />
                          {t(
                            "Я понимаю, что потеряю доступ к текущему гостевому маршруту. Сначала можно создать ему ключ.",
                            "Қазіргі қонақ бағытыма кіре алмайтынымды түсіндім. Оған алдымен кілт жасауға болады.",
                          )}
                        </label>
                      )}
                      <button
                        type="submit"
                        disabled={waiting || loginKey.length !== 24}
                        className="btn outline"
                      >
                        {t("Войти по ключу", "Кілтпен кіру")}
                      </button>
                    </form>
                  )}
                  {profile.keyed && (
                    <button
                      disabled={waiting}
                      className="link"
                      onClick={() => popup("logout")}
                    >
                      {t("Выйти из профиля", "Профильден шығу")}
                    </button>
                  )}
                  {profile.loggedIn && (
                    <button
                      disabled={waiting}
                      className="link danger"
                      onClick={() => popup("erase")}
                    >
                      <Trash2 size={16} />
                      {t(
                        "Удалить профиль и все маршруты",
                        "Профиль мен барлық бағыттарды өшіру",
                      )}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          {modal === "report" && (
            <div className="stack">
              <p>
                {t(
                  "Если тебя просят прислать личные данные, деньги или прийти одному, прекрати общение и покажи ответ взрослому. Здесь можно анонимно отметить проблему для команды. Это не экстренная помощь.",
                  "Жеке дерегіңді, ақша сұраса немесе жалғыз шақырса, сөйлесуді тоқтатып, жауабын ересекке көрсет. Мәселені командаға жасырын хабарлауға болады. Бұл шұғыл көмек қызметі емес.",
                )}
              </p>
              <label className="column">
                {t("Проба", "Сынама")}
                <select
                  value={reportRole}
                  onChange={(e) => setReportRole(e.target.value as Role)}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {roleTitle(r, lang)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="column">
                {t("Причина", "Себеп")}
                <select
                  value={reason}
                  onChange={(e) => setReason(+e.target.value)}
                >
                  {[
                    t("Контакт не работает", "Байланыс істемейді"),
                    t("Небезопасный ответ", "Қауіпті жауап"),
                    t("Ошибка в задаче", "Тапсырмада қате"),
                  ].map((v, i) => (
                    <option key={i} value={i}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="btn primary"
                disabled={waiting || Boolean(notice)}
                onClick={async () => {
                  if (await act("report", { role: reportRole, reason }))
                    notify(
                      t(
                        "Сигнал записан без имени.",
                        "Хабарлама аты-жөнсіз сақталды.",
                      ),
                    );
                }}
              >
                {t("Сообщить", "Хабарлау")}
              </button>
            </div>
          )}
          {["delete", "erase", "logout"].includes(modal) && (
            <div className="stack">
              <p>
                {modal === "logout"
                  ? t(
                      "Для повторного входа понадобится личный ключ. Убедись, что он сохранён.",
                      "Қайта кіру үшін жеке кілт керек. Оның сақталғанын тексер.",
                    )
                  : t(
                      "Работы, шаги и ссылки будут удалены без возможности восстановления.",
                      "Жұмыстар, қадамдар мен сілтемелер өшіріледі. Оларды қайтару мүмкін емес.",
                    )}
              </p>
              <button
                className="btn primary"
                disabled={waiting}
                onClick={confirm}
              >
                {modal === "logout"
                  ? t("Выйти", "Шығу")
                  : t("Удалить", "Өшіру")}
              </button>
              <button className="btn outline" onClick={() => popup("")}>
                {t("Отмена", "Бас тарту")}
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
function About({
  loc,
  go,
  demo,
}: {
  loc: Locale;
  go: (dest: string) => void;
  demo: boolean;
}) {
  const { t } = loc;
  return (
    <div className="narrow">
      <div className="page-title">
        <span className="eyebrow">
          <BookOpen size={18} /> QADAM / {t("Актобе", "Ақтөбе")}
        </span>
        <h1>{t("Зачем нужна проба?", "Сынама не үшін керек?")}</h1>
        <p>
          {t(
            "Двое из трёх собеседников не назвали конкретную организацию, к которой могли бы обратиться на этой неделе. Мы проверяем, помогает ли маленькая работа начать такой разговор.",
            "Сұхбаттағы үш адамның екеуі осы аптада хабарласатын нақты ұйымды атай алмады. Қысқа тапсырма әңгіме бастауға көмектесе ме, соны тексеріп жатырмыз.",
          )}
        </p>
      </div>
      <section className="normal stack">
        <h2>{t("Какие профессии можно попробовать?", "Қандай кәсіпті байқап көруге болады?")}</h2>
        <p>
          {t(
            "У каждого направления несколько учебных условий. Решение превращается в карточку, которую можно показать местному специалисту. Если он даст совет по ссылке, в маршруте появится новая задача.",
            "Әр бағытта бірнеше оқу мысалы бар. Шешім жергілікті маманға көрсетуге болатын карточкаға айналады. Маман сілтемемен кеңес берсе, жоспарда жаңа тапсырма шығады.",
          )}
        </p>
        <p>
          {t(
            "Цель первого теста: после пробы все трое смогут без подсказки назвать хотя бы одну организацию в Актобе. Повторного замера ещё нет. Три беседы не представляют всех школьников. Где учиться и жить, решаешь ты.",
            "Алғашқы сынақтың мақсаты: тапсырмадан соң үшеуі де еш көмексіз Ақтөбедегі кем дегенде бір ұйымды атай алсын. Қайталап өлшеген жоқпыз. Үш адам барлық оқушының пікірін білдірмейді. Қайда оқып, қайда тұратыныңды өзің шешесің.",
          )}
        </p>
        <h2>{t("Как защитить себя", "Өзіңді қалай қорғайсың")}</h2>
        <p>
          {t(
            "Мы не просим имя, школу, геолокацию или телефон. Письмо отправляй со взрослым через его почту. Не встречайся с незнакомыми людьми один на один. Если что-то насторожило, остановись и обратись ко взрослому.",
            "Атыңды, мектебіңді, тұрған жеріңді немесе телефон нөміріңді сұрамаймыз. Хатты ересек адаммен бірге оның поштасынан жібер. Бейтаныс адаммен жалғыз кездеспе. Күмәнді жағдай болса, тоқтап, ересекке айт.",
          )}
        </p>
        <p>
          {t(
            "Задания придуманы для практики. Организации не подтверждали участие. Сервис не оформляет стажировки, не предлагает финансовые услуги и не связывается ни с кем автоматически.",
            "Тапсырмалар жаттығуға арналған. Ұйымдар қатысатынын растаған жоқ. Қызмет тағылымдама ұйымдастырмайды, қаржы қызметін ұсынбайды және ешкімге өздігінен хабарласпайды.",
          )}
        </p>
        <button className="btn primary" onClick={() => go("explore")}>
          {t("Выбрать профессию", "Кәсіп таңдау")}
          <ArrowRight size={17} />
        </button>
        {!demo && (
          <a href="/demo">
            {t("Посмотреть демо для жюри", "Қазыларға арналған демоны көру")}
          </a>
        )}
      </section>
    </div>
  );
}
