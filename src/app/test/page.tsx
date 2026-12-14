"use client";
import { useState } from "react";
import { LangSelect, Logo, message, rpc, useLang } from "../../ui/common";
import { assessLocal } from "../../logic/survey";
export default function Test() {
  const loc = useLang(),
    { t, lang } = loc;
  const questions = [
    t(
      "Я хотел бы часто пользоваться Qadam.",
      "Qadam қызметін жиі қолданғым келеді.",
    ),
    t(
      "Сервис кажется неоправданно сложным.",
      "Қызмет маған тым күрделі көрінді.",
    ),
    t("Сервисом легко пользоваться.", "Қызметті қолдану оңай."),
    t(
      "Мне понадобилась бы помощь технического специалиста.",
      "Маған техникалық маманның көмегі қажет болар еді.",
    ),
    t(
      "Разные части сервиса хорошо сочетаются.",
      "Қызметтің түрлі бөліктері жақсы үйлескен.",
    ),
    t(
      "В сервисе слишком много несогласованности.",
      "Қызметте сәйкессіздік тым көп.",
    ),
    t(
      "Большинство людей быстро научатся им пользоваться.",
      "Адамдардың көбі оны тез үйренеді деп ойлаймын.",
    ),
    t("Сервис громоздкий и неудобный.", "Қызметті қолдану қолайсыз әрі ауыр."),
    t(
      "Я чувствовал себя уверенно при работе с сервисом.",
      "Қызметті қолданғанда өзімді сенімді сезіндім.",
    ),
    t(
      "Перед началом пришлось многому научиться.",
      "Бастамас бұрын көп нәрсені үйренуге тура келді.",
    ),
  ];
  const tasks = [
    t(
      "Выбрать профессию и пройти учебную смену.",
      "Кәсіп таңдап, оқу ауысымын орындау.",
    ),
    t(
      "Найти организацию, проверить источник и подготовить вопрос.",
      "Ұйым тауып, дереккөзді тексеріп, сұрақ дайындау.",
    ),
    t(
      "Показать работу по ссылке и найти следующий шаг после совета.",
      "Жұмысты сілтемемен көрсетіп, кеңестен кейінгі қадамды табу.",
    ),
  ];
  const [answers, setAnswers] = useState<number[]>(Array(10).fill(0)),
    [agreed, setAgreed] = useState(false),
    [busy, setBusy] = useState(false),
    [err, fail] = useState(""),
    [done, finish] = useState<number | null>(null);
  const [key, setKey] = useState("");
  const [pending, clock] = useState<number[]>([0, 0, 0]),
    [times, record] = useState<number[]>([0, 0, 0]);
  const ready = answers.every((n) => n > 0);
  const pair = (name: string, title: string) => (
    <label className="column">
      {title}
      <select name={name} required defaultValue="">
        <option value="" disabled>
          {t("Выбрать", "Таңдау")}
        </option>
        <option value="1">
          {t(
            "Назвал проверяемую организацию",
            "Тексеруге болатын ұйымды атады",
          )}
        </option>
        <option value="0">{t("Не назвал", "Атай алмады")}</option>
      </select>
    </label>
  );
  return (
    <>
      <header>
        <div className="wrap top">
          <Logo />
          <LangSelect loc={loc} />
        </div>
      </header>
      <main className="wrap narrow">
        <div className="page-title">
          <span className="eyebrow">
            {t("Добровольный тест", "Ерікті сынақ")}
          </span>
          <h1>{t("Лист наблюдателя", "Бақылау парағы")}</h1>
          <p>
            {t(
              "Одна запись на человека. Нужны согласие и реальный тест. Не вводи имя, школу и контакты. Фиксируй возрастную группу, роль и замечания отдельно в обезличенном журнале.",
              "Бір адамға бір жазба. Нақты сынақ пен келісім қажет. Аты-жөн, мектеп, байланыс жазба. Жас тобын, рөлін және пікірін аты-жөнсіз бөлек журналда белгіле.",
            )}
          </p>
        </div>
        {done !== null ? (
          <div className="normal stack">
            <h2>
              {t("Сохранено", "Сақталды")} · SUS {done}/100
            </h2>
            <p>
              {t(
                "Баллы анкеты не являются оценкой жюри. Для следующего участника используй чистый профиль браузера.",
                "Сауалнама ұпайы қазылардың бағасы емес. Келесі қатысушыға таза браузер профилін қолдан.",
              )}
            </p>
            <a href="/test">{t("Новая запись", "Жаңа жазба")}</a>
          </div>
        ) : (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              if (!ready || !agreed || busy) return;
              const id =
                key ||
                btoa(
                  String.fromCharCode(
                    ...crypto.getRandomValues(new Uint8Array(18)),
                  ),
                )
                  .replaceAll("+", "-")
                  .replaceAll("/", "_");
              setKey(id);
              setBusy(true);
              fail("");
              const res = await rpc({
                op: "survey",
                lang,
                answers,
                key: id,
                pin: form.get("pin"),
                round: +String(form.get("round")),
                before: +String(form.get("before")),
                after: +String(form.get("after")),
                tasks: tasks.map((_, i) => [
                  +String(form.get("outcome" + i)),
                  times[i],
                ]),
                agree: true,
              });
              setBusy(false);
              if (res.error) fail(res.error);
              else finish(res.sus ?? null);
            }}
          >
            <section className="normal stack">
              <h2>{t("До показа", "Көрсетуден бұрын")}</h2>
              <label className="column">
                {t("Раунд", "Кезең")}
                <select name="round">
                  <option>1</option>
                  <option>2</option>
                </select>
              </label>
              <p>
                {t(
                  "Куда конкретно в Актобе ты мог бы обратиться по этой профессии в ближайшие семь дней? Не подсказывай названия. После теста задай тот же вопрос с закрытым сайтом.",
                  "Алдағы жеті күнде осы мамандық бойынша Ақтөбеде нақты қайда хабарласа аласың? Атауын айтпа. Сынақтан кейін сайтты жауып, осы сұрақты қайта қой.",
                )}
              </p>
              {pair("before", t("До пробы", "Сынамаға дейін"))}
            </section>
            {tasks.map((task, i) => (
              <section className="normal stack" key={i}>
                <span className="eyebrow">
                  {t("Задание", "Тапсырма")} 0{i + 1}
                </span>
                <h2>{task}</h2>
                <div className="row wrapline">
                  <button
                    className="btn outline"
                    type="button"
                    onClick={() => {
                      if (pending[i])
                        record(
                          times.map((v, k) =>
                            i === k
                              ? Math.max(
                                  1,
                                  Math.round((Date.now() - pending[i]) / 1000),
                                )
                              : v,
                          ),
                        );
                      clock(
                        pending.map((v, k) =>
                          i === k ? (v ? 0 : Date.now()) : v,
                        ),
                      );
                    }}
                  >
                    {pending[i]
                      ? t("Остановить таймер", "Таймерді тоқтату")
                      : t("Начать отсчёт", "Уақытты бастау")}
                  </button>
                  <label className="column">
                    {t("Секунды", "Секунд")}
                    <input
                      type="number"
                      value={times[i] || ""}
                      onChange={(e) =>
                        record(
                          times.map((v, k) => (i === k ? +e.target.value : v)),
                        )
                      }
                      required
                      min="1"
                      max="3600"
                    />
                  </label>
                </div>
                <label className="column">
                  {t("Результат", "Нәтиже")}
                  <select required name={"outcome" + i} defaultValue="">
                    <option disabled value="">
                      {t("Выбрать", "Таңдау")}
                    </option>
                    <option value="2">
                      {t("Самостоятельно", "Өз бетінше")}
                    </option>
                    <option value="1">{t("С подсказкой", "Көмекпен")}</option>
                    <option value="0">
                      {t("Не справился", "Орындай алмады")}
                    </option>
                  </select>
                </label>
              </section>
            ))}
            <section className="normal stack">
              <h2>{t("После показа", "Көрсеткеннен кейін")}</h2>
              {pair("after", t("Без подсказки", "Көмексіз"))}
            </section>
            <section className="normal stack">
              <h2>{t("Удобство · SUS", "Қолайлылық · SUS")}</h2>
              <p>
                {t(
                  "Заполняет участник. 1 — совсем не согласен, 5 — полностью согласен.",
                  "Қатысушы толтырады. 1 — мүлде келіспеймін, 5 — толық келісемін.",
                )}
              </p>
              {questions.map((q, i) => (
                <fieldset key={i}>
                  <legend>
                    {i + 1}. {q}
                  </legend>
                  <div className="scale">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <label key={n}>
                        <input
                          type="radio"
                          name={"q" + i}
                          value={n}
                          required
                          checked={answers[i] === n}
                          onChange={() =>
                            setAnswers(answers.map((v, k) => (i === k ? n : v)))
                          }
                        />
                        {n}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {ready && (
                <p role="status" className="notice">
                  {t("Локальный результат", "Жергілікті нәтиже")}:{" "}
                  {assessLocal(answers)}/100
                </p>
              )}
              <label className="column">
                {t(
                  "PIN наблюдателя, если настроен",
                  "Бақылаушы PIN коды, орнатылса",
                )}
                <input
                  type="password"
                  name="pin"
                  autoComplete="off"
                  maxLength={80}
                />
              </label>
              <label className="check">
                <input
                  required
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                {t(
                  "Получены необходимые согласия на анонимную запись языка, раунда, замеров, успеха, времени и итогового SUS на сервере до 90 дней. Это не демонстрация.",
                  "Серверде тіл, кезең, өлшемдер, нәтиже, уақыт және қорытынды SUS ұпайын 90 күнге дейін аты-жөнсіз сақтауға қажетті келісім алынды. Бұл демо емес.",
                )}
              </label>
              {err && (
                <p className="alert" role="alert">
                  {message(err, lang)}
                </p>
              )}
              <button
                className="btn primary"
                type="submit"
                disabled={!ready || !agreed || busy || pending.some(Boolean)}
              >
                {t("Записать результат", "Нәтижені сақтау")}
              </button>
            </section>
          </form>
        )}
      </main>
    </>
  );
}
