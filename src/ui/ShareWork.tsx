"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Copy, Send, Users } from "lucide-react";
import { tgShare, waShare } from "../logic/message.ts";
import { addItem } from "../logic/plan.ts";
import { encode, newId, type Work } from "../logic/share.ts";
import { absolute, update, useT } from "./app";

/** After a trial: send the work to a familiar adult from the profession, or to an organization. */
export function ShareWork({ work, sphere }: { work: Omit<Work, "id" | "v" | "l">; sphere: string }) {
  const { t, lang } = useT();
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const create = () => {
    const full: Work = { v: 1, l: lang, id: newId(), ...work };
    const url = absolute("/mentor/") + "#w=" + encode(full);
    update((s) => addItem(s, { id: full.id, kind: "mentor", sphere, work: full }));
    setLink(url);
  };
  const intro = t(
    "Здравствуйте! Я школьник(ца) из Актобе, пробую профессию. Посмотрите, пожалуйста, мою мини-пробу и выберите один совет. Это 2 минуты, регистрация не нужна:",
    "Сәлеметсіз бе! Мен ақтөбелік оқушымын, мамандықты байқап көріп жүрмін. Шағын сынамамды қарап, бір кеңес таңдап беріңізші. 2 минут, тіркелу қажет емес:",
  );

  return (
    <div className="card stack">
      <h3><Users size={18} aria-hidden /> {t("Покажи специалисту", "Маманға көрсет")}</h3>
      <p className="small">
        {t(
          "Отправь ссылку знакомому взрослому из этой профессии: родственнику, учителю, специалисту из списка. Он увидит только твою работу, выберет совет и пришлёт тебе ответную ссылку. Твоё имя не передаётся.",
          "Сілтемені осы мамандықтағы таныс ересекке жібер: туысқа, мұғалімге, тізімдегі маманға. Ол тек жұмысыңды көреді, кеңес таңдап, саған жауап сілтемесін жібереді. Атың берілмейді.",
        )}
      </p>
      {!link ? (
        <button className="btn" onClick={create}>
          <Send size={18} aria-hidden />{t("Создать ссылку для наставника", "Тәлімгерге сілтеме жасау")}
        </button>
      ) : (
        <div className="stack">
          <div className="btns">
            <a className="btn wa" href={waShare(intro + "\n" + link)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a className="btn" href={tgShare(link, intro)} target="_blank" rel="noopener noreferrer">Telegram</a>
            <button
              className="btn ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(intro + "\n" + link);
                  setCopied(true);
                } catch {}
              }}
            >
              {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
              {copied ? t("Скопировано", "Көшірілді") : t("Копировать", "Көшіру")}
            </button>
          </div>
          <p className="small muted" style={{ wordBreak: "break-all" }}>{link}</p>
          <p className="small">
            {t("Ссылка добавлена в", "Сілтеме мына жерге қосылды:")} <Link href="/plan">{t("мой план", "жоспарым")}</Link>.{" "}
            {t("Когда наставник пришлёт ответную ссылку, открой её в этом же браузере (Chrome или Safari), а не внутри мессенджера: план хранится здесь.", "Тәлімгер жауап сілтемесін жібергенде, оны мессенджердің ішінде емес, осы браузерде (Chrome не Safari) аш: жоспар осында сақталады.")}
          </p>
        </div>
      )}
      <Link className="btn ghost" href={sphere === "custom" ? "/explore" : "/explore?s=" + sphere}>
        {t("Или напиши в организацию Актобе", "Немесе Ақтөбедегі ұйымға жаз")}
      </Link>
    </div>
  );
}
