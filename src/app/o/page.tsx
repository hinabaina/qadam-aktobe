"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AtSign, CalendarPlus, Check, Copy, ExternalLink, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { oppById } from "../../data/opportunities.ts";
import { sphereById } from "../../data/spheres.ts";
import { isMobile, mailLink, reminder, requestText, telLink, waLink, type Goal, type When } from "../../logic/message.ts";
import { addItem, setStatus } from "../../logic/plan.ts";
import { newId } from "../../logic/share.ts";
import { topicFor } from "../../logic/match.ts";
import { Back, SphereIcon, download, update, useApp, useT } from "../../ui/app";
import { goalFor, goals, kinds } from "../../ui/labels.ts";

export default function Page() {
  return (
    <Suspense>
      <Opp />
    </Suspense>
  );
}

function Opp() {
  const { t, i, lang } = useT();
  const app = useApp();
  const id = useSearchParams().get("id") ?? "";
  const o = oppById(id);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [when, setWhen] = useState<When>(0);
  const [adult, setAdult] = useState(true);
  const [withQ, setWithQ] = useState(true);
  const [edited, setEdited] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!o)
    return (
      <div className="stack">
        <h1>{t("Место не найдено", "Орын табылмады")}</h1>
        <Link className="btn" href="/explore">{t("Ко всем местам", "Барлық орындарға")}</Link>
      </div>
    );

  const s = sphereById(topicFor(o, app.answers))!;
  const g = goal ?? goalFor[o.kind];
  const draft = app.drafts[s.id];
  const trialQ = draft && draft.a.every((x) => x.trim()) ? s.brief.question[i] : "";
  const text =
    edited ??
    requestText({
      lang,
      grade: app.answers?.grade ?? 1,
      sphere: s.name[i],
      goal: g,
      when,
      adult,
      question: withQ ? trialQ : "",
    });
  const subject = t("Вопрос школьника о профессии", "Оқушының мамандық туралы сұрағы");
  const already = app.items.some((x) => x.opp === o.id);

  const markSent = () => {
    const prev = app.items.find((x) => x.opp === o.id);
    // Writing again to the same place restarts the wait instead of adding a second item.
    update((st) => (prev ? setStatus(st, prev.id, "sent") : addItem(st, { id: newId(), kind: "request", opp: o.id, sphere: s.id, goal: g })));
    setSaved(true);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setOpened(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="stack-lg" style={{ maxWidth: 760 }}>
      <div className="stack">
        <Back href="/explore">{t("Возможности", "Мүмкіндіктер")}</Back>
        <div className="chips">
          <span className="chip">{kinds[o.kind][i]}</span>
          <span className="chip"><SphereIcon name={s.icon} size={14} />{s.name[i]}</span>
          {o.free === true && <span className="chip okc">{t("Бесплатно", "Тегін")}</span>}
          {o.free === false && <span className="chip neg">{t("Платно", "Ақылы")}</span>}
        </div>
        <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2.4rem)" }}>{o.name[i]}</h1>
        <p>{o.what[i]}</p>
      </div>

      <section className="card stack">
        <h2 className="h3">{t("Контакты", "Байланыс")}</h2>
        {o.via && (
          <p className="small card tint" style={{ color: "var(--ink)" }}>
            {t("Телефон и Instagram ниже принадлежат организации:", "Төмендегі телефон мен Instagram мына ұйымға тиесілі:")} <b>{o.via[i]}</b>. {t("Попроси соединить или передать вопрос.", "Қосуды не сұрағыңды жеткізуді өтін.")}
          </p>
        )}
        {o.address && <p className="contact"><MapPin size={18} aria-hidden />{t("Актобе", "Ақтөбе")}, {o.address}</p>}
        {o.phone && <a className="contact" href={telLink(o.phone)}><Phone size={18} aria-hidden />{o.phone}</a>}
        {o.email && <a className="contact" href={"mailto:" + o.email}><Mail size={18} aria-hidden />{o.email}</a>}
        {o.instagram && (
          <a className="contact" href={"https://instagram.com/" + o.instagram} target="_blank" rel="noopener noreferrer">
            <AtSign size={18} aria-hidden />instagram.com/{o.instagram}
          </a>
        )}
        <a className="contact" href={o.website} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden />{t("Сайт", "Сайт")}</a>
        <p className="small muted">
          {t("Источник проверен", "Дереккөз тексерілді")} {o.checked.split("-").reverse().join(".")}:{" "}
          <a href={o.source} target="_blank" rel="noopener noreferrer">{t("открыть страницу", "бетті ашу")}</a>.{" "}
          {t("Организация не партнёр Qadam и не обещала принять школьника.", "Ұйым Qadam серіктесі емес және оқушыны қабылдауға уәде бермеген.")}
        </p>
      </section>

      <section className="card stack" aria-labelledby="act">
        <p className="kicker">{t("Реальный шаг", "Нақты қадам")}</p>
        <h2 id="act">{t("Напиши им: текст готов", "Оларға жаз: мәтін дайын")}</h2>
        {already && !saved && (
          <p className="card ok small">{t("Ты уже писал(а) сюда. Статус ответа смотри в плане.", "Сен бұл жерге жазғансың. Жауап күйін жоспардан қара.")}</p>
        )}
        <fieldset className="stack">
          <legend>{t("Что хочешь?", "Не қалайсың?")}</legend>
          <div className="choices" style={{ flexDirection: "column", alignItems: "stretch" }}>
            {(Object.keys(goals) as Goal[]).map((k) => (
              <label className="choice" key={k}>
                <input type="radio" name="goal" checked={g === k} onChange={() => { setGoal(k); setEdited(null); }} />
                <span>{goals[k][i]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="stack">
          <legend>{t("Когда удобно?", "Қашан ыңғайлы?")}</legend>
          <div className="choices">
            {[t("Будни после уроков", "Жұмыс күндері сабақтан кейін"), t("Выходные", "Демалыс күндері"), t("По договорённости", "Келісім бойынша")].map((label, n) => (
              <label className="choice" key={n}>
                <input type="radio" name="when" checked={when === n} onChange={() => { setWhen(n as When); setEdited(null); }} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); setEdited(null); }} />
          {t("Приду со взрослым (рекомендуем для встреч)", "Ересекпен бірге келемін (кездесуге ұсынамыз)")}
        </label>
        {trialQ && (
          <label className="check">
            <input type="checkbox" checked={withQ} onChange={(e) => { setWithQ(e.target.checked); setEdited(null); }} />
            {t("Добавить вопрос из моей мини-пробы", "Шағын сынамамдағы сұрақты қосу")}
          </label>
        )}
        <label className="field">
          <span>{t("Сообщение (можно поправить)", "Хабар (түзетуге болады)")}</span>
          <textarea value={text} rows={8} onChange={(e) => setEdited(e.target.value)} />
        </label>
        <p className="small muted">
          {t("Не добавляй фамилию, адрес и номер школы. Имя и телефон взрослого — только если вы решите сами.", "Тегіңді, мекенжайыңды және мектеп нөмірін қоспа. Ересектің аты мен телефоны тек өздерің шешсеңдер ғана.")}
        </p>
        <div className="btns">
          {o.phone && isMobile(o.phone) && (
            <a className="btn wa" href={waLink(o.phone, text)} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}>
              <MessageCircle size={18} aria-hidden />WhatsApp
            </a>
          )}
          {o.email && (
            <a className="btn" href={mailLink(o.email, subject, text)} onClick={() => setOpened(true)}>
              <Mail size={18} aria-hidden />{t("Письмо", "Хат")}
            </a>
          )}
          {o.phone && (
            <a className="btn ghost" href={telLink(o.phone)} onClick={() => setOpened(true)}>
              <Phone size={18} aria-hidden />{t("Позвонить", "Қоңырау шалу")}
            </a>
          )}
          <button className="btn ghost" onClick={copy}>
            {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
            {copied ? t("Скопировано", "Көшірілді") : t("Копировать", "Көшіру")}
          </button>
          {o.instagram && (
            <a className="btn ghost" href={"https://instagram.com/" + o.instagram} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}>
              <AtSign size={18} aria-hidden />Instagram
            </a>
          )}
        </div>
        {o.phone && !isMobile(o.phone) && (
          <p className="small muted">{t("Это городской номер: WhatsApp на нём обычно нет. Позвони и прочитай текст или отправь письмо.", "Бұл қалалық нөмір: онда әдетте WhatsApp болмайды. Қоңырау шалып, мәтінді оқы немесе хат жібер.")}</p>
        )}

        {opened && !saved && (
          <div className="card tint stack">
            <p style={{ color: "var(--ink)" }}>{t("Отправил(а) или позвонил(а)? Отметь, и Qadam напомнит проверить ответ.", "Жібердің бе не қоңырау шалдың ба? Белгіле, Qadam жауапты тексеруді еске салады.")}</p>
            <button className="btn accent" onClick={markSent}>
              <Check size={18} aria-hidden />{t("Да, я отправил(а)", "Иә, жібердім")}
            </button>
          </div>
        )}
        {saved && (
          <div className="card ok stack" role="status">
            <h3>{t("Шаг сделан! Он в твоём плане.", "Қадам жасалды! Ол жоспарыңда.")}</h3>
            <p>{t("Через 3 дня проверь ответ. Если не ответят, позвони или выбери другое место.", "3 күннен кейін жауапты тексер. Жауап болмаса, қоңырау шал немесе басқа орынды таңда.")}</p>
            <div className="btns">
              <button
                className="btn"
                onClick={() =>
                  download(
                    "qadam-reminder.ics",
                    reminder(t("Qadam: проверить ответ — ", "Qadam: жауапты тексеру — ") + o.name[i], text, new Date(), 3),
                  )
                }
              >
                <CalendarPlus size={18} aria-hidden />{t("Напоминание в календарь", "Күнтізбеге еске салғыш")}
              </button>
              <Link className="btn ghost" href="/plan">{t("Открыть план", "Жоспарды ашу")}</Link>
            </div>
          </div>
        )}
      </section>

      <section className="card warn stack">
        <h3><ShieldCheck size={18} aria-hidden /> {t("Правила безопасности", "Қауіпсіздік ережелері")}</h3>
        <ul className="stack small" style={{ paddingLeft: 18 }}>
          <li>{t("На встречу иди со взрослым и только в офис или публичное место.", "Кездесуге ересекпен бірге және тек кеңсеге не қоғамдық орынға бар.")}</li>
          <li>{t("Не плати деньги, не присылай документы и фото, не сообщай адрес.", "Ақша төлеме, құжат пен фото жіберме, мекенжайыңды айтпа.")}</li>
          <li>{t("Трудовой договор с 14 лет возможен только с согласия родителя. Экскурсия или учебная задача — безопаснее.", "14 жастан еңбек шарты тек ата-ананың келісімімен мүмкін. Экскурсия не оқу тапсырмасы қауіпсіздеу.")}</li>
          <li>{t("Если ответ странный или неприятный, покажи его взрослому и не продолжай.", "Жауап оғаш не жағымсыз болса, оны ересекке көрсет және жалғастырма.")}</li>
        </ul>
      </section>
    </div>
  );
}
