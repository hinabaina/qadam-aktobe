"use client";
import Link from "next/link";
import { useState } from "react";
import { education, opportunities } from "../../data/opportunities.ts";
import { spheres, sphereById } from "../../data/spheres.ts";
import { afterRent, money, rent, wageOverall, wageSource, wages } from "../../data/stats.ts";
import { SphereIcon, useApp, useT } from "../../ui/app";

export default function Paths() {
  const { t, i } = useT();
  const { answers } = useApp();
  const [id, setId] = useState(answers?.interests[0] ?? "it");
  const s = sphereById(id)!;
  const w = wages[s.sector];
  const left = afterRent(s.sector);
  const max = Math.max(w.w.aktobe, w.w.astana, w.w.almaty);
  const local = opportunities.filter((o) => o.sphere === id || o.also?.includes(id));
  const study = education.filter((e) => (e.spheres as readonly string[]).includes(id));
  const cities = [
    { key: "aktobe", name: t("Актюбинская обл.", "Ақтөбе обл."), wage: w.w.aktobe, rent: rent.aktobe, left: left.aktobe },
    { key: "astana", name: t("Астана", "Астана"), wage: w.w.astana, rent: rent.astana, left: left.astana },
    { key: "almaty", name: t("Алматы", "Алматы"), wage: w.w.almaty, rent: rent.almaty, left: left.almaty },
  ];

  return (
    <div className="stack-lg" style={{ maxWidth: 860 }}>
      <section className="stack">
        <p className="kicker">{t("Деньги и выбор", "Ақша және таңдау")}</p>
        <h1 style={{ fontSize: "clamp(1.7rem, 5vw, 2.6rem)" }}>{t("Остаться или уехать: посчитай честно", "Қалу ма, кету ме: әділ есепте")}</h1>
        <p>
          {t(
            "Уехать — нормальный выбор. Здесь видно, сколько в среднем платят в отрасли в Актюбинской области и в больших городах и сколько остаётся после аренды однокомнатной квартиры. Решать тебе.",
            "Кету — қалыпты таңдау. Мұнда Ақтөбе облысында және үлкен қалаларда салада орташа қанша төлейтіні және бір бөлмелі пәтерді жалдағаннан кейін қанша қалатыны көрінеді. Шешім сенікі.",
          )}
        </p>
      </section>

      <label className="field">
        <span>{t("Направление", "Бағыт")}</span>
        <select value={id} onChange={(e) => setId(e.target.value)}>
          {spheres.map((x) => (
            <option key={x.id} value={x.id}>{x.name[i]}</option>
          ))}
        </select>
      </label>

      <section className="card stack">
        <h2><SphereIcon name={s.icon} size={22} /> {s.name[i]}</h2>
        <p className="small">{t("Отрасль в статистике:", "Статистикадағы сала:")} <b>{w.name[i]}</b></p>
        <div className="scroll" tabIndex={0} role="region" aria-label={t("Таблица зарплат", "Жалақы кестесі")}>
          <table className="table">
            <thead>
              <tr>
                <th>{t("Где", "Қайда")}</th>
                <th className="num">{t("Средняя зарплата", "Орташа жалақы")}</th>
                <th className="num">{t("Аренда 1-комн.", "1 бөлмелі жалдау")}</th>
                <th className="num">{t("Остаётся", "Қалады")}</th>
              </tr>
            </thead>
            <tbody>
              {cities.map((c) => (
                <tr key={c.key}>
                  <td>
                    <b>{c.name}</b>
                    <div className={"bar" + (c.key === "aktobe" ? "" : " alt")}><i style={{ width: (c.wage / max) * 100 + "%" }} /></div>
                  </td>
                  <td className="num">{money(c.wage)}</td>
                  <td className="num">−{money(c.rent)}</td>
                  <td className="num"><b>{money(c.left)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          {t(
            "Это средние зарплаты всех работников отрасли, включая опытных; на старте обычно меньше. Без учёта малых предприятий. Если жить с семьёй в Актобе, аренды нет совсем.",
            "Бұл саладағы барлық қызметкерлердің, оның ішінде тәжірибелілердің орташа жалақысы; бастапқыда әдетте аз. Шағын кәсіпорындарды есептемегенде. Ақтөбеде отбасыңмен тұрсаң, жалдау ақысы мүлдем жоқ.",
          )}
        </p>
      </section>

      <section className="grid two">
        <div className="card stack">
          <h3>{t("Профессии направления", "Бағыттағы мамандықтар")}</h3>
          <ul className="stack" style={{ paddingLeft: 18 }}>
            {s.careers.map((c) => <li key={c[0]}>{c[i]}</li>)}
          </ul>
          <Link className="btn sm ghost" href={"/try?s=" + id}>{t("Попробовать", "Байқап көру")}</Link>
        </div>
        <div className="card stack">
          <h3>{t("Где учиться и спросить в Актобе", "Ақтөбеде қайда оқуға және сұрауға болады")}</h3>
          <ul className="stack small" style={{ paddingLeft: 18 }}>
            {study.map((e) => (
              <li key={e.url}><a href={e.url} target="_blank" rel="noopener noreferrer">{e.name[i]}</a></li>
            ))}
            {local.slice(0, 4).map((o) => (
              <li key={o.id}><Link href={"/o?id=" + o.id}>{o.name[i]}</Link></li>
            ))}
            {!study.length && !local.length && <li>{t("Пока нет проверенных мест", "Әзірге тексерілген орын жоқ")}</li>}
          </ul>
        </div>
      </section>

      <section className="card tint stack">
        <h3>{t("Все отрасли, в среднем", "Барлық салалар, орташа")}</h3>
        <p>
          {t("Актюбинская область", "Ақтөбе облысы")} {money(wageOverall.aktobe)} · {t("Астана", "Астана")} {money(wageOverall.astana)} · {t("Алматы", "Алматы")} {money(wageOverall.almaty)} · {t("Казахстан", "Қазақстан")} {money(wageOverall.kz)}
        </p>
        <p className="small">
          {t("Зарплаты", "Жалақы")}: {t("Бюро национальной статистики", "Ұлттық статистика бюросы")}, {wageSource.period[i]} (<a href={wageSource.page} target="_blank" rel="noopener noreferrer">{t("публикация", "жарияланым")}</a>, <a href={wageSource.tables} target="_blank" rel="noopener noreferrer">{t("таблицы", "кестелер")}</a>).{" "}
          {t("Аренда", "Жалдау")}: Krisha.kz {t("в изложении", "дерегі бойынша,")} NUR.KZ, {rent.period[i]} (<a href={rent.source} target="_blank" rel="noopener noreferrer">{t("статья", "мақала")}</a>).{" "}
          {t("Зарплата в образовании в III квартале занижена из-за летних отпусков.", "Білім берудегі жалақы III тоқсанда жазғы демалысқа байланысты төмен.")}
        </p>
      </section>
    </div>
  );
}
