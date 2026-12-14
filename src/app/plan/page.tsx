"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarPlus, Printer, Trash, Undo2 } from "lucide-react";
import { oppById } from "../../data/opportunities.ts";
import { customBrief, sphereById } from "../../data/spheres.ts";
import { steps } from "../../logic/match.ts";
import { reminder } from "../../logic/message.ts";
import { applyReply, empty, setStatus, statuses, summary, type Item } from "../../logic/plan.ts";
import { decodeReply, hashParam } from "../../logic/share.ts";
import { download, update, useApp, useT } from "../../ui/app";
import { advice, statusText, stepText } from "../../ui/labels.ts";

export default function Plan() {
  const { t, i } = useT();
  const app = useApp();
  const [got, setGot] = useState(false);
  const [bad, setBad] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    const take = () => {
      const raw = hashParam(location.hash, "r");
      if (!raw) return;
      const r = decodeReply(raw);
      const s = hashParam(location.hash, "s") ?? "custom";
      queueMicrotask(() => {
        if (r) {
          update((st) => applyReply(st, r, sphereById(s) ? s : "custom"));
          setGot(true);
          setBad(false);
        } else setBad(true);
      });
      history.replaceState(null, "", location.pathname);
    };
    take();
    addEventListener("hashchange", take);
    return () => removeEventListener("hashchange", take);
  }, []);

  const sum = summary(app);
  const due = app.items.filter((x) => x.status === "sent" && x.due <= now);

  return (
    <div className="stack-lg" style={{ maxWidth: 820 }}>
      <section className="stack">
        <p className="kicker">{t("Мой план", "Жоспарым")}</p>
        <h1 style={{ fontSize: "clamp(1.7rem, 5vw, 2.6rem)" }}>{t("Мои шаги в Актобе", "Ақтөбедегі қадамдарым")}</h1>
        <Profile />
        <Experience />
        {got && <p className="card ok" role="status">{t("Совет наставника получен и добавлен в план.", "Тәлімгер кеңесі алынып, жоспарға қосылды.")}</p>}
        {bad && <p className="card warn" role="alert">{t("Ответная ссылка повреждена. Попроси наставника отправить её ещё раз.", "Жауап сілтемесі бүлінген. Тәлімгерден қайта жіберуін сұра.")}</p>}
        <div className="kpis">
          <div><b>{sum.sent}</b><span>{t("обращений", "өтініш")}</span></div>
          <div><b>{sum.contacts}</b><span>{t("ответов и встреч", "жауап пен кездесу")}</span></div>
          <div><b>{sum.trials}</b><span>{t("проб сделано", "сынама жасалды")}</span></div>
        </div>
      </section>

      {due.length > 0 && (
        <section className="card warn stack" role="status">
          <h2 className="h3">{t("Пора проверить ответ", "Жауапты тексеретін уақыт")}</h2>
          <p>{t("Прошло 3 дня. Если ответа нет, позвони или выбери другое место: это нормально.", "3 күн өтті. Жауап болмаса, қоңырау шал не басқа орынды таңда: бұл қалыпты.")}</p>
        </section>
      )}

      {app.answers && (
        <section className="card dark stack">
          <h2 className="h3">{t("Следующие шаги", "Келесі қадамдар")}</h2>
          <ol className="steps3">
            {steps(app.answers.barrier).map((c) => (
              <li key={c}><p style={{ color: "#fff" }}>{stepText[c][i]}</p></li>
            ))}
          </ol>
        </section>
      )}

      <section className="stack">
        <h2>{t("Обращения и наставники", "Өтініштер мен тәлімгерлер")}</h2>
        {!app.items.length && (
          <div className="card stack">
            <p>{t("Пока пусто. Выбери место и отправь готовое сообщение или покажи пробу наставнику.", "Әзірге бос. Орын таңдап, дайын хабар жібер немесе сынаманы тәлімгерге көрсет.")}</p>
            <div className="btns">
              <Link className="btn" href={app.answers ? "/explore" : "/start"}>{t("Найти место", "Орын табу")}</Link>
              <Link className="btn ghost" href="/try">{t("Сделать пробу", "Сынама жасау")}</Link>
            </div>
          </div>
        )}
        {app.items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </section>

      <section className="btns noprint">
        <button className="btn ghost" onClick={() => print()}>
          <Printer size={18} aria-hidden />{t("Печать / PDF", "Басып шығару / PDF")}
        </button>
        {!confirm ? (
          <button className="btn ghost" onClick={() => setConfirm(true)}>
            <Trash size={18} aria-hidden />{t("Удалить все мои данные", "Барлық деректерімді өшіру")}
          </button>
        ) : (
          <button className="btn accent" onClick={() => { update((s) => ({ ...empty(), lang: s.lang })); setConfirm(false); }}>
            {t("Точно удалить с этого телефона", "Осы телефоннан біржола өшіру")}
          </button>
        )}
      </section>
      <p className="small muted">{t("Данные хранятся только в этом браузере. Мы их не видим и никуда не отправляем.", "Деректер тек осы браузерде сақталады. Біз оларды көрмейміз және ешқайда жібермейміз.")}</p>
    </div>
  );
}

const months = [
  ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"],
];
/** Day and month in Aktobe time (UTC+5) without relying on the browser's locale data. */
function dayMonth(ms: number, i: number) {
  const d = new Date(ms + 5 * 3600000);
  return i ? `${months[1][d.getUTCMonth()]} ${d.getUTCDate()}` : `${d.getUTCDate()} ${months[0][d.getUTCMonth()]}`;
}

/** The saved answers, shown as a profile. No name or account: everything stays on this phone. */
function Profile() {
  const { t, i } = useT();
  const { answers } = useApp();
  if (!answers)
    return (
      <div className="card tint row" style={{ flexWrap: "wrap", justifyContent: "space-between" }}>
        <p style={{ color: "var(--ink)" }}>{t("Профиль ещё не заполнен: ответь на 4 вопроса, и Qadam запомнит твои интересы.", "Профиль әлі толтырылмаған: 4 сұраққа жауап бер, Qadam қызығушылықтарыңды есте сақтайды.")}</p>
        <Link className="btn sm accent" href="/start">{t("Заполнить", "Толтыру")}</Link>
      </div>
    );
  const grade = [t("7–8 класс", "7–8 сынып"), t("9–10 класс", "9–10 сынып"), t("11 класс", "11 сынып")][answers.grade];
  const time = [t("до часа в неделю", "аптасына бір сағатқа дейін"), t("2–4 часа в неделю", "аптасына 2–4 сағат"), t("только выходные", "тек демалыс күндері")][answers.time];
  const barrier = {
    start: t("не знаю, с чего начать", "неден бастарымды білмеймін"),
    fear: t("боюсь, что не получится", "қолымнан келмей ме деп қорқамын"),
    time: t("не хватает времени", "уақыт жетпейді"),
    contacts: t("нет знакомых в сфере", "салада таныстарым жоқ"),
  }[answers.barrier];
  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <h2 className="h3">{t("Мой профиль", "Менің профилім")}</h2>
        <Link className="btn sm ghost" href="/start">{t("Изменить", "Өзгерту")}</Link>
      </div>
      <div className="chips">
        {answers.interests.map((id, n) => (
          <span key={id} className="chip okc">{n + 1}. {sphereById(id)?.name[i]}</span>
        ))}
      </div>
      <p className="small">{grade} · {time} · {barrier}{answers.friends ? " · " + t("с другом", "досыммен") : ""}</p>
      <p className="small muted">{t("Сохранено на этом телефоне без имени и регистрации: так безопаснее для школьников.", "Осы телефонда атсыз және тіркелусіз сақталды: оқушылар үшін осылай қауіпсіздеу.")}</p>
    </div>
  );
}

const simNames: Record<string, [string, string]> = {
  cargo: ["Симулятор логиста: груз и склад", "Логист симуляторы: жүк және қойма"],
  studio: ["Симулятор IT-предпринимателя: заказы кофейни", "IT кәсіпкер симуляторы: кофехана тапсырыстары"],
  desk: ["Симулятор брокера: лимит клиента", "Брокер симуляторы: клиент шегі"],
};

/**
 * Finished trials as a small portfolio. A teacher told us students "have knowledge but no
 * experience, nobody takes them because they are kids": this list is something concrete to show.
 */
function Experience() {
  const { t, i } = useT();
  const { done, drafts } = useApp();
  if (!done.length) return null;
  return (
    <div className="card stack">
      <h2 className="h3">{t("Мой опыт: пройденные пробы", "Менің тәжірибем: өткен сынамалар")}</h2>
      <p className="small">{t("Это можно показать организации или учителю как первый опыт: распечатай план или перескажи, что сделал.", "Мұны ұйымға не мұғалімге алғашқы тәжірибе ретінде көрсетуге болады: жоспарды басып шығар не не істегеніңді айтып бер.")}</p>
      <ul className="stack" style={{ listStyle: "none", padding: 0 }}>
        {done.map((id) => {
          if (simNames[id]) return <li key={id} className="small" style={{ color: "var(--ink)", fontWeight: 700 }}>✓ {simNames[id][i]}</li>;
          const sphere = sphereById(id);
          const brief = sphere?.brief ?? customBrief;
          const d = drafts[id];
          return (
            <li key={id} className="card tint stack">
              <p className="small" style={{ color: "var(--ink)", fontWeight: 800 }}>✓ {brief.artifact[i]} · {sphere ? sphere.name[i] : d?.p || t("своя профессия", "өз мамандығым")}</p>
              {d?.a.map((ans, n) => ans.trim() && <p key={n} className="small"><b>{brief.prompts[n][i]}</b> {ans}</p>)}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ItemCard({ item }: { item: Item }) {
  const { t, i } = useT();
  const o = item.opp ? oppById(item.opp) : null;
  const s = sphereById(item.sphere);
  const title = o ? o.name[i] : item.work ? item.work.t : t("Совет наставника", "Тәлімгер кеңесі");
  const date = dayMonth(item.due, i);
  const r = item.reply;
  const next = r
    ? [
        { text: t("Сделай вторую пробу посложнее", "Күрделірек екінші сынама жаса"), href: "/try?s=" + (s ? item.sphere : "custom") },
        { text: t("Исправь ошибку и отправь пробу снова", "Қатені түзетіп, сынаманы қайта жібер"), href: "/try?s=" + (s ? item.sphere : "custom") },
        { text: t("Договорись о визите через родителя или учителя", "Кездесуге ата-ана не мұғалім арқылы келіс"), href: s ? "/explore?s=" + item.sphere : "/explore" },
        { text: t("Прочитай о профессии и запиши 3 вопроса", "Мамандық туралы оқып, 3 сұрақ жаз"), href: "/paths" },
        { text: t("Посмотри соседнее направление", "Көрші бағытты қара"), href: s ? "/explore?s=" + s.near[0] : "/explore" },
      ][r.k]
    : null;
  return (
    <article className="card item">
      <header>
        <div>
          <p className="kicker">{item.kind === "mentor" ? t("Наставник", "Тәлімгер") : t("Организация", "Ұйым")}{s ? " · " + s.name[i] : ""}</p>
          <h3>{title}</h3>
        </div>
        <span className={"badge " + item.status}>{statusText[item.status][i]}</span>
      </header>
      {item.status === "sent" && <p className="small">{t("Проверить ответ:", "Жауапты тексеру:")} {date}</p>}
      {r && (
        <div className="card tint stack">
          <p style={{ color: "var(--ink)" }}>
            <b>{t("Совет", "Кеңес")}{r.w ? " (" + r.w + ")" : ""}:</b> {advice[r.k][i]}
          </p>
          {r.c && <p className="small" style={{ whiteSpace: "pre-wrap" }}>«{r.c}»</p>}
          {r.m && <p className="small okc chip">{t("Наставник готов к встрече при взрослом", "Тәлімгер ересектің қатысуымен кездесуге дайын")}</p>}
          {next && (
            <p className="small">
              {t("Твой следующий шаг", "Келесі қадамың")}: <Link href={next.href}>{next.text}</Link>
            </p>
          )}
        </div>
      )}
      <div className="row noprint" style={{ flexWrap: "wrap", gap: 8 }}>
        <label className="small" style={{ fontWeight: 700 }}>
          {t("Статус", "Күйі")}{" "}
          <select value={item.status} onChange={(e) => update((st) => setStatus(st, item.id, e.target.value as Item["status"]))} style={{ width: "auto", padding: "6px 8px" }}>
            {statuses.map((x) => (
              <option key={x} value={x}>{statusText[x][i]}</option>
            ))}
          </select>
        </label>
        {item.status === "sent" && (
          <button className="btn sm ghost" onClick={() => download("qadam-reminder.ics", reminder("Qadam: " + title, t("Проверить ответ", "Жауапты тексеру"), new Date(), 3))}>
            <CalendarPlus size={16} aria-hidden />{t("Напомнить", "Еске салу")}
          </button>
        )}
        {o && (
          <Link className="btn sm ghost" href={"/o?id=" + o.id}>
            <Undo2 size={16} aria-hidden />{t("Написать снова", "Қайта жазу")}
          </Link>
        )}
      </div>
    </article>
  );
}
