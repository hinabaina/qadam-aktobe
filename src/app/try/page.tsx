"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Check, CircleCheck, Clock, Gauge } from "lucide-react";
import { customBrief, sphereById, spheres, type Brief } from "../../data/spheres.ts";
import type { Role } from "../../logic/mission.ts";
import { personalData } from "../../logic/share.ts";
import { ShareWork } from "../../ui/ShareWork";
import { Simulator } from "../../ui/Simulator";
import { Back, SphereIcon, update, useApp, useT } from "../../ui/app";

const sims: { role: Role; sphere: string; name: [string, string] }[] = [
  { role: "cargo", sphere: "logistics_transport", name: ["Логист: успеет ли груз на склад?", "Логист: жүк қоймаға үлгере ме?"] },
  { role: "studio", sphere: "it", name: ["IT-предприниматель: где теряются заказы кофейни?", "IT кәсіпкер: кофеханада тапсырыс қайда жоғалады?"] },
  { role: "desk", sphere: "business_finance", name: ["Брокер: уложиться в лимит клиента", "Брокер: клиент шегінен аспау"] },
];

export default function Page() {
  return (
    <Suspense>
      <Try />
    </Suspense>
  );
}

function Try() {
  const params = useSearchParams();
  const sim = params.get("sim") as Role | null;
  const s = params.get("s");
  if (sim && sims.some((x) => x.role === sim)) return <SimView role={sim} />;
  if (s === "custom" || (s && sphereById(s))) return <BriefView id={s} />;
  return <List />;
}

function List() {
  const { t, i } = useT();
  const { done, answers } = useApp();
  const mine = answers?.interests ?? [];
  const ordered = [...spheres].sort((a, b) => {
    const x = mine.indexOf(a.id), y = mine.indexOf(b.id);
    return (x < 0 ? 9 : x) - (y < 0 ? 9 : y);
  });
  return (
    <div className="stack-lg">
      <section className="stack">
        <p className="kicker">{t("Пробы профессий", "Мамандық сынамалары")}</p>
        <h1 style={{ fontSize: "clamp(1.7rem, 5vw, 2.6rem)" }}>{t("Попробуй, прежде чем идти к людям", "Адамдарға барар алдында байқап көр")}</h1>
        <p>{t("Без оценок и регистрации. Результат можно показать специалисту: так первый разговор начинается не с «я не знаю», а с конкретной работы.", "Бағасыз және тіркелусіз. Нәтижені маманға көрсетуге болады: алғашқы әңгіме «білмеймін» дегеннен емес, нақты жұмыстан басталады.")}</p>
      </section>
      <section className="stack">
        <h2><Gauge size={22} aria-hidden /> {t("Симуляторы с расчётами", "Есептеулері бар симуляторлар")}</h2>
        <div className="grid three">
          {sims.map((x) => (
            <Link key={x.role} className="tile" href={"/try?sim=" + x.role}>
              <span className="ic"><SphereIcon name={sphereById(x.sphere)!.icon} /></span>
              <span>
                {x.name[i]}
                <small>
                  <Clock size={12} aria-hidden /> 3 {t("мин", "мин")} · {t("3 набора условий", "3 шарт жиыны")}
                  {done.includes(x.role) && " · ✓"}
                </small>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="stack">
        <h2>{t("Мини-пробы дома, 15 минут", "Үйдегі шағын сынамалар, 15 минут")}</h2>
        <div className="grid two">
          {ordered.map((s) => (
            <Link key={s.id} className="tile" href={"/try?s=" + s.id}>
              <span className="ic"><SphereIcon name={s.icon} /></span>
              <span>
                {s.brief.artifact[i]}
                <small>
                  {s.name[i]}
                  {mine.includes(s.id) && " · " + t("твой интерес", "қызығушылығың")}
                  {done.includes(s.id) && " · ✓"}
                </small>
              </span>
            </Link>
          ))}
          <Link className="tile" href="/try?s=custom">
            <span className="ic">＋</span>
            <span>
              {t("Своя профессия", "Өз мамандығым")}
              <small>{t("Если твоей нет в списке", "Тізімде сенікі болмаса")}</small>
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}

function SimView({ role }: { role: Role }) {
  const { t, i } = useT();
  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <Back href="/try">{t("Все пробы", "Барлық сынамалар")}</Back>
      <h1 style={{ fontSize: "clamp(1.4rem, 4.5vw, 2rem)" }}>{sims.find((x) => x.role === role)!.name[i]}</h1>
      <p className="small muted">
        {t("Все числа учебные: это не данные компаний и не вакансия.", "Барлық сандар оқу мақсатында: бұл компания деректері емес және бос жұмыс орны емес.")}
      </p>
      <Simulator role={role} />
    </div>
  );
}

function BriefView({ id }: { id: string }) {
  const { t, i } = useT();
  const app = useApp();
  const sphere = id === "custom" ? null : sphereById(id)!;
  const brief: Brief = sphere?.brief ?? customBrief;
  const saved = app.drafts[id];
  const [a, setA] = useState<string[]>(saved?.a ?? ["", "", ""]);
  const [p, setP] = useState(saved?.p ?? "");
  const [finished, setFinished] = useState(app.done.includes(id) && !!saved);
  const ready = a.every((x) => x.trim().length >= 2) && (sphere || p.trim().length >= 2);
  const left = [
    ...(!sphere && p.trim().length < 2 ? [t("профессия", "мамандық")] : []),
    ...a.flatMap((x, n) => (x.trim().length < 2 ? [t("ответ ", "жауап ") + (n + 1)] : [])),
  ];
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // After "Готово" the next step (link for a mentor) must be on screen, not below it.
    if (finished) done.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [finished]);
  const risky = personalData(a.join(" ") + " " + p);
  const sim = sims.find((x) => x.sphere === id);

  const save = (next: string[], prof = p) =>
    update((s) => ({ ...s, drafts: { ...s.drafts, [id]: { a: next, p: prof || undefined } } }));

  return (
    <div className="stack-lg" style={{ maxWidth: 760 }}>
      <div className="stack">
        <Back href="/try">{t("Все пробы", "Барлық сынамалар")}</Back>
        <p className="kicker">{sphere ? sphere.name[i] : t("Своя профессия", "Өз мамандығым")}</p>
        <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2.4rem)" }}>{brief.artifact[i]}</h1>
        <p className="card tint" style={{ color: "var(--ink)" }}>{brief.task[i]}</p>
        {sim && (
          <p className="small">
            {t("Есть и симулятор с расчётами:", "Есептеулері бар симулятор да бар:")} <Link href={"/try?sim=" + sim.role}>{sim.name[i]}</Link>
          </p>
        )}
      </div>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          save(a);
          update((s) => ({ ...s, done: s.done.includes(id) ? s.done : [...s.done, id] }));
          setFinished(true);
        }}
      >
        {!sphere && (
          <label className="field">
            <span>{t("Какая профессия?", "Қандай мамандық?")}</span>
            <input
              type="text"
              value={p}
              maxLength={80}
              onChange={(e) => {
                setP(e.target.value);
                save(a, e.target.value);
              }}
              placeholder={t("например: ветеринар", "мысалы: ветеринар")}
            />
          </label>
        )}
        {brief.prompts.map((q, n) => (
          <label className="field" key={n}>
            <span>{n + 1}. {q[i]}</span>
            <textarea
              value={a[n]}
              maxLength={400}
              rows={3}
              onChange={(e) => {
                const next = a.map((x, k) => (k === n ? e.target.value : x));
                setA(next);
                save(next);
                setFinished(false);
              }}
            />
          </label>
        ))}
        {risky && (
          <p className="card warn small" role="alert">
            {t("Похоже, в ответе есть телефон или почта. Убери личные данные: работу увидит другой человек.", "Жауапта телефон не пошта бар сияқты. Жеке деректерді алып таста: жұмысты басқа адам көреді.")}
          </p>
        )}
        <p className="small muted">{t("Ответы сохраняются на этом телефоне, можно вернуться позже.", "Жауаптар осы телефонда сақталады, кейін қайта оралуға болады.")}</p>
        {!finished && !ready && (
          <p className="small" role="status" style={{ fontWeight: 700 }}>
            {t("Чтобы нажать «Готово», напиши хотя бы пару слов: ", "«Дайын» басу үшін кемінде бірнеше сөз жаз: ")}{left.join(", ")}.
          </p>
        )}
        {!finished && (
          <button className="btn block" disabled={!ready || risky}>
            <Check size={18} aria-hidden />{t("Готово", "Дайын")}
          </button>
        )}
      </form>
      {finished && (
        <div className="stack" ref={done} style={{ scrollMarginTop: 70 }}>
          <div className="card ok stack" role="status">
            <h3><CircleCheck size={20} aria-hidden /> {t("Проба сделана! Остался один шаг", "Сынама жасалды! Бір қадам қалды")}</h3>
            <p>{t("Вопрос, который стоит задать специалисту:", "Маманға қоюға тұрарлық сұрақ:")} <b>{brief.question[i]}</b></p>
            <p style={{ color: "var(--ink)", fontWeight: 700 }}>{t("↓ Нажми «Создать ссылку для наставника» и отправь её знакомому взрослому.", "↓ «Тәлімгерге сілтеме жасау» батырмасын басып, таныс ересекке жібер.")}</p>
          </div>
          <ShareWork
            sphere={sphere?.id ?? "custom"}
            work={{ s: sphere?.id ?? "custom", p: sphere ? undefined : p.trim(), t: brief.artifact[i], a: a.map((x) => x.trim()), q: brief.question[i] }}
          />
        </div>
      )}
    </div>
  );
}
