"use client";
import { useEffect, useState, useRef } from "react";
import { CheckCircle2, ShieldCheck, ArrowRight } from "lucide-react";
import { scenario, type Invite } from "../logic/mission.ts";
import { Logo, LangSelect, useLang, message, rpc, Receipt } from "./common";
export default function Mentor({ token }: { token: string }) {
  const loc = useLang(),
    { t, lang } = loc;
  const [info, show] = useState<Invite>();
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const [sent, done] = useState(false);
  const ref = useRef("");
  const [advice, pick] = useState(-1);
  const [agreed, agree] = useState(false);
  const [busy, wait] = useState(false);
  useEffect(() => {
    let live = true;
    ref.current = token || window.location.hash.slice(1);
    rpc({ op: "open", token: ref.current }).then((res) => {
      if (live) {
        if (res.error) fail(res.error);
        else show(res.invite);
      }
    });
    return () => {
      live = false;
    };
  }, [token, attempt]);
  const s = info ? scenario(info.role, info.variant, lang) : null;
  const send = async () => {
    wait(true);
    const res = await rpc({
      op: "reply",
      token: ref.current,
      feedback: advice,
      agree: agreed,
      demo: info?.demo,
    });
    wait(false);
    if (res.error) fail(res.error);
    else {
      fail("");
      done(true);
    }
  };
  return (
    <>
      <header>
        <div className="wrap top">
          <Logo />
          <LangSelect loc={loc} />
        </div>
      </header>
      <main className="wrap narrow">
        {info?.demo && (
          <div className="demo">
            {t(
              "Учебный режим для жюри. Это не ответ организации.",
              "Қазыларға арналған демо. Бұл ұйымның жауабы емес.",
            )}
          </div>
        )}
        {sent ? (
          <section className="normal">
            <CheckCircle2 size={38} />
            <h1>{t("Спасибо за совет!", "Кеңесіңізге рақмет!")}</h1>
            <p>
              {t(
                "Ученик увидит следующий шаг, когда обновит маршрут. Ссылка больше не действует.",
                "Оқушы бағытын жаңартқанда келесі қадамды көреді. Сілтеме енді жарамсыз.",
              )}
            </p>
          </section>
        ) : (
          <>
            {info && s ? (
              <>
                <div className="page-title">
                  <p className="eyebrow">
                    <ShieldCheck size={18} />
                    {t("Разбор работы · Актобе", "Жұмысты талдау · Ақтөбе")}
                  </p>
                  <h1>
                    {t("Какой шаг вы посоветуете?", "Қандай қадам ұсынасыз?")}
                  </h1>
                  <p>
                    {t(
                      "Школьник просит короткий совет. Здесь нет чата, регистрации или запроса личных данных.",
                      "Оқушыға қысқа кеңес керек. Мұнда чат, тіркелу не жеке деректерді сұрау жоқ.",
                    )}
                  </p>
                </div>
                <Receipt scene={s} loc={loc} />
                <section className="normal stack">
                  <h2>{s.questions[info.question]}</h2>
                  <p>
                    {t(
                      "Можно обсудить вопрос лично при взрослом или просто выбрать один вариант для самостоятельной практики.",
                      "Сұрақты ересек адамның қатысуымен талқылауға немесе өз бетімен орындалатын бір тапсырманы таңдауға болады.",
                    )}
                  </p>
                  {s.advice.map((a, i) => (
                    <button
                      key={i}
                      className="option"
                      aria-pressed={advice === i}
                      onClick={() => pick(i)}
                    >
                      <span className="dot" />
                      <span>{a}</span>
                    </button>
                  ))}
                  {advice >= 0 && (
                    <p className="notice">{s.practice[advice]}</p>
                  )}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => agree(e.target.checked)}
                    />
                    {t(
                      "Я согласен передать выбранный совет без имени. Ответить можно один раз.",
                      "Таңдалған кеңесті аты-жөнсіз жіберуге келісемін. Бір рет қана жауап беруге болады.",
                    )}
                  </label>
                  <button
                    className="btn primary"
                    disabled={!agreed || busy || advice === -1}
                    onClick={send}
                  >
                    {t("Передать совет", "Кеңес жіберу")}{" "}
                    <ArrowRight size={18} />
                  </button>
                </section>
              </>
            ) : (
              !error && (
                <p role="status">
                  {t("Открываем работу…", "Жұмысты ашып жатырмыз…")}
                </p>
              )
            )}
            {error && (
              <div className="alert" role="alert">
                {message(error, lang)}
                {!info && ["network", "server", "slow"].includes(error) && (
                  <button className="btn" onClick={() => {
                    fail("");
                    retry((value) => value + 1);
                  }}>
                    {t("Открыть ещё раз", "Қайта ашу")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
