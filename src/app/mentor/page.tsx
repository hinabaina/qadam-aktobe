"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, Send } from "lucide-react";
import { customBrief, sphereById } from "../../data/spheres.ts";
import { tgShare, waShare } from "../../logic/message.ts";
import { decodeWork, encode, hashParam, personalData, type Reply, type Work } from "../../logic/share.ts";
import { absolute, useT } from "../../ui/app";
import { advice } from "../../ui/labels.ts";

export default function Mentor() {
  const { t, i } = useT();
  const [work, setWork] = useState<Work | null | undefined>(undefined);
  const [k, setK] = useState<number | null>(null);
  const [c, setC] = useState("");
  const [w, setW] = useState("");
  const [m, setM] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const read = () => {
      const raw = hashParam(location.hash, "w");
      setWork(raw ? decodeWork(raw) : null);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  if (work === undefined) return <p>…</p>;
  if (!work)
    return (
      <div className="stack" style={{ maxWidth: 640 }}>
        <h1>{t("Ссылка не открылась", "Сілтеме ашылмады")}</h1>
        <p>{t("Возможно, она скопирована не полностью. Попросите школьника прислать её ещё раз.", "Мүмкін, ол толық көшірілмеген. Оқушыдан қайта жіберуін сұраңыз.")}</p>
        <Link className="btn" href="/">{t("Что такое Qadam", "Qadam деген не")}</Link>
      </div>
    );

  const sphere = sphereById(work.s);
  const simLabels: [string, string][] = [
    ["Первое решение", "Бірінші шешім"],
    ["Действие после изменения условий", "Шарт өзгергеннен кейінгі әрекет"],
    ["Итог", "Қорытынды"],
  ];
  const prompts = work.r ? simLabels : (sphere?.brief ?? customBrief).prompts;
  const risky = personalData(c + " " + w);
  const reply = () => {
    const r: Reply = { v: 1, id: work.id, k: k!, m, c: c.trim() || undefined, w: w.trim() || undefined };
    setLink(absolute("/plan/") + "#r=" + encode(r) + "&s=" + work.s);
  };
  const msg = t("Посмотрел(а) твою пробу. Открой ссылку, там мой совет:", "Сынамаңды қарадым. Сілтемені аш, онда менің кеңесім:");

  return (
    <div className="stack-lg" style={{ maxWidth: 720 }}>
      <section className="stack">
        <p className="kicker">{t("Для наставника · 2 минуты", "Тәлімгерге · 2 минут")}</p>
        <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2.4rem)" }}>{t("Школьник из Актобе просит совет", "Ақтөбелік оқушы кеңес сұрайды")}</h1>
        <p>
          {t(
            "Это мини-проба профессии. Регистрация не нужна, имя школьника не передаётся. Выберите один совет: он изменит следующий шаг в плане ученика.",
            "Бұл мамандықтың шағын сынамасы. Тіркелу қажет емес, оқушының аты берілмейді. Бір кеңес таңдаңыз: ол оқушы жоспарындағы келесі қадамды өзгертеді.",
          )}
        </p>
      </section>
      <section className="card stack">
        <div className="chips">
          <span className="chip">{sphere ? sphere.name[i] : work.p || t("Своя профессия", "Өз мамандығы")}</span>
          {work.l !== (i ? "kk" : "ru") && <span className="chip">{work.l === "kk" ? "Қазақша" : "Русский"}</span>}
        </div>
        <h2>{work.t}</h2>
        {work.a.map((ans, n) => (
          <div key={n}>
            <p className="small" style={{ fontWeight: 800 }}>{prompts[n]?.[work.l === "kk" ? 1 : 0] ?? n + 1}</p>
            <p style={{ color: "var(--ink)", whiteSpace: "pre-wrap" }}>{ans || "—"}</p>
          </div>
        ))}
        <p className="card tint small" style={{ color: "var(--ink)" }}>
          <b>{t("Вопрос школьника", "Оқушының сұрағы")}:</b> {work.q}
        </p>
      </section>

      {!link ? (
        <section className="card stack">
          <fieldset className="stack">
            <legend>{t("Ваш совет", "Сіздің кеңесіңіз")}</legend>
            <div className="choices" style={{ flexDirection: "column", alignItems: "stretch" }}>
              {advice.map((a, n) => (
                <label className="choice" key={n}>
                  <input type="radio" name="advice" checked={k === n} onChange={() => setK(n)} />
                  <span>{a[i]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field">
            <span>{t("Комментарий (по желанию, до 280 знаков)", "Түсініктеме (қаласаңыз, 280 таңбаға дейін)")}</span>
            <textarea value={c} maxLength={280} rows={3} onChange={(e) => setC(e.target.value)} />
          </label>
          <label className="field">
            <span>{t("Кто вы по профессии (без имени)", "Мамандығыңыз (атыңызсыз)")}</span>
            <input type="text" value={w} maxLength={80} onChange={(e) => setW(e.target.value)} placeholder={t("например: инженер, учитель химии", "мысалы: инженер, химия мұғалімі")} />
          </label>
          <label className="check">
            <input type="checkbox" checked={m} onChange={(e) => setM(e.target.checked)} />
            {t("Готов(а) к короткой встрече или показу работы в присутствии взрослого", "Ересектің қатысуымен қысқа кездесуге не жұмысты көрсетуге дайынмын")}
          </label>
          {risky && <p className="card warn small" role="alert">{t("Не указывайте телефон и почту в ссылке: договоритесь о встрече через родителя или учителя.", "Сілтемеде телефон мен поштаны көрсетпеңіз: кездесу туралы ата-ана не мұғалім арқылы келісіңіз.")}</p>}
          <button className="btn accent" disabled={k === null || risky} onClick={reply}>
            <Send size={18} aria-hidden />{t("Подготовить ответ", "Жауап дайындау")}
          </button>
        </section>
      ) : (
        <section className="card ok stack" role="status">
          <h3>{t("Спасибо! Отправьте ответ школьнику", "Рахмет! Жауапты оқушыға жіберіңіз")}</h3>
          <p>{t("Ответ живёт внутри ссылки и нигде не хранится. Отправьте её тем же способом, каким получили задание.", "Жауап сілтеменің ішінде, еш жерде сақталмайды. Оны тапсырманы алған жолмен жіберіңіз.")}</p>
          <div className="btns">
            <a className="btn wa" href={waShare(msg + "\n" + link)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a className="btn" href={tgShare(link, msg)} target="_blank" rel="noopener noreferrer">Telegram</a>
            <button
              className="btn ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(msg + "\n" + link);
                  setCopied(true);
                } catch {}
              }}
            >
              {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
              {copied ? t("Скопировано", "Көшірілді") : t("Копировать", "Көшіру")}
            </button>
          </div>
          <p className="small muted" style={{ wordBreak: "break-all" }}>{link}</p>
        </section>
      )}
      <p className="small muted">
        {t(
          "Если в работе что-то тревожное или неуместное, не отвечайте и сообщите родителям или учителю школьника.",
          "Жұмыста алаңдататын не орынсыз нәрсе болса, жауап бермеңіз және оқушының ата-анасына не мұғаліміне хабарлаңыз.",
        )}
      </p>
    </div>
  );
}
