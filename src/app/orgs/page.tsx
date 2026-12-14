"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { spheres } from "../../data/spheres.ts";
import { useT } from "../../ui/app";
import { kinds } from "../../ui/labels.ts";
import type { Kind } from "../../logic/match.ts";

const REPO = "https://github.com/hinabaina/qadam-aktobe";

export default function Orgs() {
  const { t, i } = useT();
  const [f, setF] = useState({ name: "", sphere: "it", kind: "excursion" as Kind, contact: "", when: "", age: "" });
  const [copied, setCopied] = useState(false);
  const card = [
    "Qadam · новая возможность",
    "Организация: " + f.name,
    "Направление: " + spheres.find((s) => s.id === f.sphere)?.name[0],
    "Формат: " + kinds[f.kind][0],
    "Когда: " + f.when,
    "Возраст: " + f.age,
    "Публичный контакт организации: " + f.contact,
  ].join("\n");

  return (
    <div className="stack-lg" style={{ maxWidth: 820 }}>
      <section className="stack">
        <p className="kicker">{t("Для организаций Актобе", "Ақтөбе ұйымдарына")}</p>
        <h1 style={{ fontSize: "clamp(1.7rem, 5vw, 2.6rem)" }}>{t("Покажите школьникам свою профессию за час", "Оқушыларға мамандығыңызды бір сағатта көрсетіңіз")}</h1>
        <p>
          {t(
            "Школьникам 14–17 лет почти нечего попробовать: программы стажировок рассчитаны на выпускников и взрослых. Qadam приводит к вам подготовленного школьника: он уже сделал мини-пробу и пишет с конкретным вопросом.",
            "14–17 жастағы оқушылар байқап көретін нәрсе аз: тағылымдама бағдарламалары түлектер мен ересектерге арналған. Qadam сізге дайын оқушыны әкеледі: ол шағын сынама жасап, нақты сұрақпен жазады.",
          )}
        </p>
      </section>
      <section className="grid two">
        <div className="card stack">
          <h2 className="h3">{t("Безопасные форматы без трудового договора", "Еңбек шартынсыз қауіпсіз форматтар")}</h2>
          <ul className="stack small" style={{ paddingLeft: 18 }}>
            <li>{t("Ответ на вопрос школьника: 10–15 минут, по телефону или письмом", "Оқушы сұрағына жауап: 10–15 минут, телефонмен не хатпен")}</li>
            <li>{t("Экскурсия для группы с учителем", "Мұғаліммен бірге топқа экскурсия")}</li>
            <li>{t("День открытых дверей", "Ашық есік күні")}</li>
            <li>{t("Учебная задача: школьник решает дома, вы даёте совет по ссылке Qadam", "Оқу тапсырмасы: оқушы үйде шешеді, сіз Qadam сілтемесі арқылы кеңес бересіз")}</li>
          </ul>
        </div>
        <div className="card warn stack">
          <h2 className="h3">{t("Правила", "Ережелер")}</h2>
          <ul className="stack small" style={{ paddingLeft: 18 }}>
            <li>{t("Встречи только в рабочем или публичном месте и при взрослом", "Кездесу тек жұмыс не қоғамдық орында және ересектің қатысуымен")}</li>
            <li>{t("Никаких платежей, документов и личных контактов ребёнка", "Ешқандай төлем, құжат және баланың жеке байланысы жоқ")}</li>
            <li>{t("Работа с 14 лет — только по Трудовому кодексу РК и с согласия родителя; нормы сверяйте на adilet.zan.kz", "14 жастан жұмыс — тек ҚР Еңбек кодексі бойынша және ата-ана келісімімен; нормаларды adilet.zan.kz сайтынан тексеріңіз")}</li>
          </ul>
        </div>
      </section>
      <section className="card stack">
        <h2>{t("Добавить вашу возможность", "Мүмкіндігіңізді қосу")}</h2>
        <p className="small">{t("Заполните карточку и отправьте её команде через раздел Issues репозитория. Мы проверяем контакт по официальной странице и только потом публикуем.", "Карточканы толтырып, оны репозиторийдің Issues бөлімі арқылы командаға жіберіңіз. Байланысты ресми бет бойынша тексеріп, содан кейін ғана жариялаймыз.")}</p>
        <div className="grid two">
          <label className="field"><span>{t("Организация", "Ұйым")}</span><input type="text" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label className="field"><span>{t("Направление", "Бағыт")}</span>
            <select value={f.sphere} onChange={(e) => setF({ ...f, sphere: e.target.value })}>{spheres.map((s) => <option key={s.id} value={s.id}>{s.name[i]}</option>)}</select>
          </label>
          <label className="field"><span>{t("Формат", "Формат")}</span>
            <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Kind })}>{(Object.keys(kinds) as Kind[]).map((k) => <option key={k} value={k}>{kinds[k][i]}</option>)}</select>
          </label>
          <label className="field"><span>{t("Когда", "Қашан")}</span><input type="text" value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })} placeholder={t("каждую субботу в 11:00", "әр сенбі 11:00")} /></label>
          <label className="field"><span>{t("Возраст", "Жасы")}</span><input type="text" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} placeholder={t("с 14 лет", "14 жастан")} /></label>
          <label className="field"><span>{t("Публичный контакт", "Ашық байланыс")}</span><input type="text" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} placeholder={t("рабочий телефон или почта", "жұмыс телефоны не поштасы")} /></label>
        </div>
        <pre className="msg">{card}</pre>
        <div className="btns">
          <button className="btn" disabled={!f.name || !f.contact} onClick={async () => { try { await navigator.clipboard.writeText(card); setCopied(true); } catch {} }}>
            {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{t("Копировать карточку", "Карточканы көшіру")}
          </button>
          <a className="btn ghost" href={REPO + "/issues/new?title=" + encodeURIComponent("Новая возможность: " + f.name) + "&body=" + encodeURIComponent(card)} target="_blank" rel="noopener noreferrer">
            {t("Отправить через GitHub", "GitHub арқылы жіберу")}
          </a>
        </div>
      </section>
    </div>
  );
}
