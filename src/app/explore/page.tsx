"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { opportunities } from "../../data/opportunities.ts";
import { sphereById, spheres } from "../../data/spheres.ts";
import { rank, steps, type Kind, type Opportunity, type Reason } from "../../logic/match.ts";
import { SphereIcon, useApp, useT } from "../../ui/app";
import { kinds, negative, reason, stepText } from "../../ui/labels.ts";

export default function Page() {
  return (
    <Suspense>
      <Keyed />
    </Suspense>
  );
}

/** Recreates the list when the link changes the field, e.g. from the header or the back button. */
function Keyed() {
  return <Explore key={useSearchParams().get("s") ?? ""} />;
}

function Explore() {
  const { t, i } = useT();
  const { answers } = useApp();
  const params = useSearchParams();
  const [sphere, setSphere] = useState<string>(params.get("s") ?? "");
  const [kind, setKind] = useState<Kind | "">("");
  const [q, setQ] = useState("");
  // A school curator asked for "places in Aktobe where you can really come": keep only places with an address.
  const [visit, setVisit] = useState(false);

  const list = useMemo(() => {
    let rows: { o: Opportunity; points: number; reasons: Reason[] }[];
    if (answers && !sphere) rows = rank(opportunities, answers);
    else
      rows = opportunities
        .filter((o) => !sphere || o.sphere === sphere || o.also?.includes(sphere))
        .map((o) => ({ o, points: 0, reasons: [] as Reason[] }));
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter(
      ({ o }) =>
        (!kind || o.kind === kind) &&
        (!visit || !!o.address) &&
        words.every((w) => [...o.name, ...o.what, sphereById(o.sphere)?.name[i] ?? ""].join(" ").toLowerCase().includes(w)),
    );
  }, [answers, sphere, kind, q, i, visit]);

  const usedKinds = [...new Set(opportunities.map((o) => o.kind))];
  const focus = sphere ? sphereById(sphere) : null;

  return (
    <div className="stack-lg">
      <section className="stack">
        <p className="kicker">{t("Возможности Актобе", "Ақтөбе мүмкіндіктері")}</p>
        <h1 style={{ fontSize: "clamp(1.7rem, 5vw, 2.6rem)" }}>
          {focus ? focus.name[i] : answers ? t("Подобрано для тебя", "Саған таңдалды") : t("Все места", "Барлық орындар")}
        </h1>
        {!answers && (
          <div className="card tint row" style={{ flexWrap: "wrap", justifyContent: "space-between" }}>
            <p>{t("Ответь на 4 вопроса, и список выстроится под тебя с объяснением.", "4 сұраққа жауап бер, тізім саған сай түсіндірмесімен реттеледі.")}</p>
            <Link className="btn sm accent" href="/start">{t("Подобрать", "Таңдау")}</Link>
          </div>
        )}
        {answers && !sphere && (
          <div className="card dark stack">
            <h2 className="h3">{t("Твой план из трёх шагов", "Үш қадамдық жоспарың")}</h2>
            <ol className="steps3">
              {steps(answers.barrier).map((c) => (
                <li key={c}>
                  <p style={{ color: "#fff" }}>{stepText[c][i]}</p>
                </li>
              ))}
            </ol>
            <div className="btns">
              <Link className="btn sm accent" href={"/try?s=" + answers.interests[0]}>
                <Sparkles size={16} aria-hidden />
                {t("Начать с мини-пробы", "Шағын сынамадан бастау")}
              </Link>
              <Link className="btn sm ghost" href="/start">{t("Изменить ответы", "Жауаптарды өзгерту")}</Link>
            </div>
          </div>
        )}
      </section>

      <section className="stack">
        <div className="filters" role="group" aria-label={t("Направление", "Бағыт")}>
          <label className="choice">
            <input type="radio" name="sphere" checked={!sphere} onChange={() => setSphere("")} />
            <span>{answers ? t("Для меня", "Мен үшін") : t("Все", "Барлығы")}</span>
          </label>
          {spheres.map((s) => (
            <label className="choice" key={s.id}>
              <input type="radio" name="sphere" checked={sphere === s.id} onChange={() => setSphere(s.id)} />
              <span><SphereIcon name={s.icon} size={16} />{s.name[i]}</span>
            </label>
          ))}
        </div>
        <div className="filters" role="group" aria-label={t("Формат", "Формат")}>
          <label className="choice">
            <input type="radio" name="kind" checked={!kind} onChange={() => setKind("")} />
            <span>{t("Любой формат", "Кез келген формат")}</span>
          </label>
          {usedKinds.map((k) => (
            <label className="choice" key={k}>
              <input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />
              <span>{kinds[k][i]}</span>
            </label>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={visit} onChange={(e) => setVisit(e.target.checked)} />
          {t("Только места, куда можно прийти лично (есть адрес)", "Тек жеке баруға болатын орындар (мекенжайы бар)")}
        </label>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Поиск: театр, футбол, медицина…", "Іздеу: театр, футбол, медицина…")}
          aria-label={t("Поиск", "Іздеу")}
        />
        <p className="small muted" role="status">
          {t("Найдено", "Табылды")}: {list.length}
        </p>
        <div className="grid two">
          {list.map(({ o, reasons }, n) => (
            <OppCard key={o.id} o={o} reasons={reasons} top={!!answers && !sphere && n < 3} />
          ))}
        </div>
        {!list.length && (
          <div className="card stack">
            <p>{t("По этим условиям мест пока нет. Сними фильтр или сделай пробу и покажи её знакомому взрослому из профессии.", "Бұл шарттар бойынша әзірге орын жоқ. Сүзгіні алып таста немесе сынама жасап, оны осы саладағы таныс ересекке көрсет.")}</p>
            <div className="btns">
              <Link className="btn sm" href={"/try" + (sphere ? "?s=" + sphere : "")}>{t("К пробам", "Сынамаларға")}</Link>
              <Link className="btn sm ghost" href="/orgs">{t("Предложить место", "Орын ұсыну")}</Link>
            </div>
          </div>
        )}
      </section>
      <p className="small muted">
        {t(
          "Контакты взяты с официальных страниц организаций и проверены 13–14 декабря 2026. Это не партнёры Qadam: перед визитом уточни детали вместе со взрослым.",
          "Байланыстар ұйымдардың ресми беттерінен алынып, 2026 жылғы 13–14 желтоқсанда тексерілді. Бұлар Qadam серіктестері емес: барар алдында ересекпен бірге нақтыла.",
        )}
      </p>
    </div>
  );
}

function OppCard({ o, reasons, top }: { o: Opportunity; reasons: Reason[]; top: boolean }) {
  const { t, i } = useT();
  const s = sphereById(o.sphere);
  return (
    <article className="card opp">
      <div className="chips">
        {top && <span className="chip okc">{t("Лучше всего подходит", "Ең сәйкес")}</span>}
        <span className="chip">{kinds[o.kind][i]}</span>
        {s && <span className="chip"><SphereIcon name={s.icon} size={14} />{s.name[i]}</span>}
      </div>
      <h3>
        <Link href={"/o?id=" + o.id}>{o.name[i]}</Link>
      </h3>
      <p className="small">{o.what[i]}</p>
      {reasons.length > 0 && (
        <ul className="chips" aria-label={t("Почему подходит", "Неліктен сәйкес")}>
          {reasons.slice(0, 4).map((r, n) => (
            <li key={n} className={"chip " + (negative(r) ? "neg" : "okc")}>
              {reason(r, i)}
            </li>
          ))}
        </ul>
      )}
      <span className="small" style={{ fontWeight: 800 }}>
        {t("Сделать шаг", "Қадам жасау")} <ArrowRight size={14} aria-hidden />
      </span>
    </article>
  );
}
