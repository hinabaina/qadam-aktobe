"use client";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  ChevronDown,
  ClipboardCheck,
  Flag,
  Link2,
  Mail,
  Printer,
  QrCode,
  RefreshCw,
  Share2,
  ShieldCheck,
  Trash2,
  Unlink,
} from "lucide-react";
import {
  scenario,
  experiment,
  type Scene,
  type Journey,
  type Result,
} from "../logic/mission.ts";
import { barriers, CopyButton, Receipt, Source, Modal, type Locale } from "./common";
export type Act = (
  op: string,
  fields?: Record<string, unknown>,
) => Promise<Result | undefined>;
type Props = {
  row: Journey;
  loc: Locale;
  act: Act;
  demo: boolean;
  waiting: boolean;
  remove: () => void;
  back: () => void;
  report: () => void;
};
const date = (time: number, loc: Locale) => {
  const values = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "2-digit",
    timeZone: "Asia/Almaty",
  }).formatToParts(time);
  const month = Number(values.find((v) => v.type === "month")?.value) || 1;
  const day = values.find((v) => v.type === "day")?.value;
  const names =
    loc.lang === "ru"
      ? [
          "янв.",
          "февр.",
          "мар.",
          "апр.",
          "мая",
          "июня",
          "июля",
          "авг.",
          "сент.",
          "окт.",
          "нояб.",
          "дек.",
        ]
      : [
          "қаң.",
          "ақп.",
          "нау.",
          "сәу.",
          "мам.",
          "мау.",
          "шіл.",
          "там.",
          "қыр.",
          "қаз.",
          "қар.",
          "жел.",
        ];
  return day + " " + names[month - 1];
};
type LinkData = { url: string; path: string; size: number; expiry: number };
function getDays(row: Journey, loc: Locale) {
  const { t, lang } = loc;
  const s = scenario(row.role, row.variant, lang);
  const { barrier: b, feedback: f, checks } = row;
  return [
    [t("Решить задачу", "Тапсырманы орындау"), s.proof],
    [
      [
        t("Найти местный контакт", "Жергілікті байланыс табу"),
        t("Проверить ответ с учителем", "Мұғаліммен бірге тексеру"),
        t("Выделить пять минут", "Бес минут бөлу"),
      ][b],
      [
        t(
          "Вместе со взрослым сверь название и канал связи у источника.",
          "Ересекпен бірге ұйымның атауы мен байланысын дереккөзден тексер.",
        ),
        t(
          "Покажи учебный расчёт взрослому. Попроси проверить один момент, который вызывает сомнения.",
          "Оқу есебін ересекке көрсет. Сенімсіз тұсыңды тексеруін сұра.",
        ),
        t(
          "Назначь короткий перерыв и открой страницу организации вместе со взрослым.",
          "Үзіліс уақытын таңдап, ересекпен бірге ұйымның бетін аш.",
        ),
      ][b],
    ],
    [
      [
        t("Выбрать вопрос", "Сұрақ таңдау"),
        t("Проговорить вопрос", "Сұрақты айтып көру"),
        t("Сократить письмо", "Хатты қысқарту"),
      ][b],
      [
        t(
          "Выбери один из трёх вопросов, который тебе по-настоящему интересен.",
          "Үш сұрақтың ішінен өзіңе қызықты біреуін таңда.",
        ),
        t(
          "Прочитай вопрос вслух знакомому взрослому. Попроси задать встречный вопрос.",
          "Сұрақты таныс ересек адамға дауыстап оқы. Қарсы сұрақ қоюын өтін.",
        ),
        t(
          "Скопируй текст в почту взрослого. Оставь только пример и один вопрос.",
          "Мәтінді ересек адамның поштасына көшір. Мысал мен бір сұрақты ғана қалдыр.",
        ),
      ][b],
    ],
    [
      t("Обратиться к специалисту", "Маманға хабарласу"),
      t(
        "Покажи работу местному специалисту при взрослом или отправь письмо вместе. Отметь шаг только после реального обращения.",
        "Жұмысты ересек адамның жанында жергілікті маманға көрсет немесе хатты бірге жібер. Тек шынымен хабарласқаннан кейін белгіле.",
      ),
    ],
    [
      f !== null
        ? t("Разобрать совет", "Кеңесті талдау")
        : t("Проверить результат", "Нәтижені тексеру"),
      f !== null
        ? s.advice[f]
        : checks & 8
          ? t(
              "Обнови маршрут. Если ответа пока нет, обсуди задачу со знакомым взрослым в Актобе. Не рассылай одинаковые письма.",
              "Бағытты жаңарт. Әлі жауап келмесе, тапсырманы Ақтөбедегі таныс ересек адаммен талқыла. Бір хатты қайта-қайта жіберме.",
            )
          : t(
              "Обсуди работу с местным учителем, если пока не готов писать организации.",
              "Ұйымға жазуға дайын болмасаң, жұмысты жергілікті мұғаліммен талқыла.",
            ),
    ],
    [
      t("Попробовать ещё раз", "Қайта байқап көру"),
      f !== null ? s.practice[f] : s.secondary,
    ],
    [
      t("Назвать место без подсказки", "Көмексіз ұйымды атау"),
      t(
        "Закрой страницу. Куда конкретно в Актобе ты обратился бы в ближайшие семь дней? Сравни с тем, что знал в начале.",
        "Бетті жап. Алдағы жеті күнде Ақтөбедегі нақты қай ұйымға хабарласар едің? Алғашқы жауабыңмен салыстыр.",
      ),
    ],
  ];
}
export function Plan({
  row,
  loc,
  act,
  demo,
  waiting,
  remove,
  back,
  report,
}: Props) {
  const { lang, t } = loc;
  const [pass, showPass] = useState<LinkData>();
  const [failure, fail] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const [preview, rolePlay] = useState(false);
  const [sample, selectAdvice] = useState(-1);
  const [pendingDemo, demoWait] = useState(false);
  const [confirm, switchOn] = useState(false);
  const [ack, setAck] = useState(false);
  const [checked, signal] = useState(false);
  const [expanded, expand] = useState(1);
  const [expected, optimistic] = useState<number | null>(null);
  const s = scenario(row.role, row.variant, lang);
  const route = getDays(row, loc);
  const done = row.checks.toString(2).replaceAll("0", "").length;
  const scope = { id: row.id, rev: row.rev };
  const update = (changes: Partial<Journey>) =>
    act("edit", {
      ...scope,
      barrier: row.barrier,
      checks: row.checks,
      question: row.question,
      ...changes,
    });
  const headlines = {
    cargo: [
      t("Опоздание на склад", "Қоймаға кешігу"),
      t("Цена или срок", "Баға әлде мерзім"),
      t("Практика дома", "Үйдегі тәжірибе"),
    ],
    studio: [
      t("Нужен ли продукт", "Өнімнің қажеттілігі"),
      t("Быстрая проверка идеи", "Идеяны жылдам тексеру"),
      t("Контроль заказов", "Тапсырысты бақылау"),
    ],
    desk: [
      t("Проверка заявки", "Өтінімді тексеру"),
      t("Математика", "Математика"),
      t("Поиск ошибок", "Қате іздеу"),
    ],
  }[row.role];
  const question = s.questions[row.question];
  const title = t(
    "Вопрос о профессии в Актобе",
    "Ақтөбедегі мамандық туралы сұрақ",
  );
  const text = [
    t(
      "Здравствуйте! Помогаю школьнику из Актобе попробовать профессию. Можете передать вопрос специалисту в Актобе?",
      "Сәлеметсіз бе! Ақтөбелік оқушыға мамандықты байқап көруге көмектесіп жүрмін. Сұрақты Ақтөбедегі маманға жолдай аласыз ба?",
    ),
    s.proof,
    question,
    t(
      "Будем благодарны за короткий пример без личных данных и сведений о клиентах.",
      "Жеке дерек пен клиенттер туралы ақпаратсыз қысқа мысал келтірсеңіз, ризамыз.",
    ),
  ].join("\n\n");
  const email =
    "mailto:" +
    s.org.mail +
    "?subject=" +
    encodeURIComponent(title) +
    "&body=" +
    encodeURIComponent(text);
  const active = pass && pass.expiry === row.invited && row.feedback === null;
  async function invite() {
    const res = await act("invite", { ...scope, agree: true });
    if (!res?.token) return;
    const url = window.location.origin + "/m#" + res.token;
    const expiry = res.profile?.entries.find((r) => r.id === row.id)?.invited;
    if (!expiry) return;
    setAck(false);
    switchOn(false);
    fail(false);
    setShareFailed(false);
    signal(false);
    try {
      const { create } = await import("qrcode");
      const qr = create(url, { errorCorrectionLevel: "M" });
      const size = qr.modules.size;
      let path = "";
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++)
          if (qr.modules.get(y, x))
            path += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z";
      showPass({ url, path, size: size + 8, expiry });
    } catch {
      showPass({ url, path: "", size: 0, expiry });
      fail(true);
    }
  }
  async function simulatedAdvice() {
    if (!demo || sample < 0 || pendingDemo) return;
    demoWait(true);
    const res = await act("invite", { ...scope, agree: true });
    if (res?.token) {
      const saved = await act("reply", {
        token: res.token,
        feedback: sample,
        agree: true,
      });
      if (saved) {
        await act("state");
        showPass(undefined);
        switchOn(false);
        window.scrollTo(0, 0);
      }
    }
    demoWait(false);
    rolePlay(false);
  }
  return (
    <div className="detail">
      <article className="print-sheet">
        <strong>
          QADAM · {t("АКТОБЕ", "АҚТӨБЕ")} / {date(row.created, loc)} ·{" "}
          {demo
            ? t("ДЕМО ДЛЯ ЖЮРИ", "ҚАЗЫЛАРҒА ДЕМО")
            : t("УЧЕБНАЯ ПРОБА", "ОҚУ СЫНАМАСЫ")}
        </strong>
        <h1>{s.named}</h1>
        <p>{s.proof}</p>
        <h3>
          {s.org.name} · {s.org.mail}
        </h3>
        <p>{question}</p>
        <small>
          {t(
            "Участие организации не подтверждено. Канал проверь вместе со взрослым. Не сообщай личные данные.",
            "Ұйымның қатысуы расталмаған. Байланысты ересекпен бірге тексер. Жеке дерек берме.",
          )}
        </small>
        {row.feedback !== null && (
          <p>
            <b>
              {demo
                ? t("Пример совета: ", "Кеңес үлгісі: ")
                : t(
                    "Совет без проверки личности: ",
                    "Кім екені тексерілмеген адамның кеңесі: ",
                  )}
            </b>
            {s.advice[row.feedback]}
          </p>
        )}
        <h2>
          {t("Моя неделя", "Менің аптам")} · {done}/7
        </h2>
        {route.map(([heading, detail], i) => (
          <div key={i}>
            <b>
              {row.checks & (1 << i) ? "[x]" : "[ ]"}{" "}
              {date(row.created + i * 86400000, loc)}
            </b>
            <span>
              <b>{heading}</b>
              <br />
              {detail}
            </span>
          </div>
        ))}
        {row.experiment !== null && (
          <p>
            <b>{t("Мой расчёт", "Менің есебім")}: </b>
            {experiment(s, row.experiment, lang).math} ={" "}
            {experiment(s, row.experiment, lang).total}.{" "}
            {experiment(s, row.experiment, lang).detail}
          </p>
        )}
        <small>
          {t(
            "Отметки в плане не подтверждают отправку письма или ответ. Договорись о встрече только через взрослого, в группе и в публичном месте.",
            "Жоспар белгісі хаттың жіберілгенін не жауапты растамайды. Кездесу тек ересек адам арқылы, топпен және қоғамдық орында өтсін.",
          )}
        </small>
      </article>
      {preview && demo && (
        <Modal
          loc={loc}
          close={() => rolePlay(false)}
          title={t(
            "Демо: ты в роли наставника",
            "Демо: сен тәлімгер рөліндесің",
          )}
        >
          <div className="stack">
            <p>
              {t(
                "Это учебная смена роли. Никакая организация не отвечает. Выбери совет и посмотри, как изменится шестой шаг.",
                "Бұл рөлді ауыстыруға арналған демо. Ешбір ұйым жауап беріп жатқан жоқ. Кеңес таңдап, алтыншы қадамның өзгерісін көр.",
              )}
            </p>
            <h3>{question}</h3>
            {s.advice.map((a, i) => (
              <button
                key={i}
                className="option"
                aria-pressed={sample === i}
                onClick={() => selectAdvice(i)}
              >
                <span className="dot" />
                {a}
              </button>
            ))}
            {sample >= 0 && <p className="notice">{s.practice[sample]}</p>}
            <button
              className="btn primary"
              data-demo="send"
              disabled={pendingDemo || sample < 0}
              onClick={simulatedAdvice}
            >
              {t("Вернуться к роли ученика", "Оқушы рөліне оралу")}
              <ArrowRight size={17} />
            </button>
          </div>
        </Modal>
      )}
      <div className="row space actions">
        <button className="link" onClick={back}>
          <ArrowLeft size={16} />
          {t("Все пробы", "Барлық сынама")}
        </button>
        <button className="link" onClick={() => window.print()}>
          <Printer size={16} />
          {t("Печать / PDF", "Басып шығару / PDF")}
        </button>
      </div>
      <div className="page-title row space wrapline">
        <div>
          <span className="eyebrow">
            <BookmarkCheck size={16} />
            {t("Сохранено", "Сақталды")} · {date(row.created, loc)}
          </span>
          <h1>
            {s.named}
            <i>.</i>
          </h1>
        </div>
        <div className="row wrapline">
          {row.feedback === null && (
            <button
              className="btn primary"
              onClick={() => {
                if (!active && row.invited === null) switchOn(true);
                document
                  .getElementById("share")
                  ?.scrollIntoView({ block: "start" });
              }}
            >
              <QrCode size={17} />
              {t("Попросить совет наставника", "Тәлімгерден кеңес сұрау")}
            </button>
          )}
          <button
            className="btn outline"
            disabled={waiting}
            onClick={async () => {
              if (await act("state")) signal(true);
            }}
          >
            <RefreshCw size={16} />
            {t("Проверить ответ", "Жауапты тексеру")}
          </button>
        </div>
      </div>
      {demo && row.feedback === null && (
        <section className="demo-step">
          <div>
            <h3>{t("Шаг 6 до совета", "Кеңеске дейінгі 6-қадам")}</h3>
            <p>{s.secondary}</p>
          </div>
          <button
            className="btn primary"
            data-demo="mentor"
            disabled={waiting}
            onClick={() => rolePlay(true)}
          >
            {t("Демо: стать наставником", "Демо: тәлімгер болу")}{" "}
            <ArrowRight size={17} />
          </button>
        </section>
      )}
      {checked && row.feedback === null && (
        <p role="status" className="notice">
          {t(
            "Ответа по ссылке пока нет. Если уже обсуждали работу лично, отметь это в плане.",
            "Сілтеме арқылы жауап әлі жоқ. Жұмысты бетпе-бет талқыласаң, жоспарда белгіле.",
          )}
        </p>
      )}
      {row.feedback !== null && (
        <div className="advice stack" role="status">
          <span className="eyebrow">
            <ClipboardCheck size={17} />
            {demo
              ? t("Учебный совет", "Оқу кеңесі")
              : t(
                  "Совет по ссылке · личность не проверялась",
                  "Сілтемеден кеңес · адамның кім екені тексерілмеді",
                )}
          </span>
          <h2>{s.advice[row.feedback]}</h2>
          <div className="comparison">
            <div>
              <b>{t("Шаг 6 до совета", "Кеңеске дейінгі 6-қадам")}</b>
              <p>{s.secondary}</p>
            </div>
            <div>
              <b>{t("Теперь", "Енді")}</b>
              <p>{s.practice[row.feedback]}</p>
            </div>
          </div>
        </div>
      )}
      <div className="plan-grid">
        <div className="stack">
          <Receipt scene={s} loc={loc} />
          <section className="normal stack">
            <span className="eyebrow">
              {t("Местная организация", "Жергілікті ұйым")}
            </span>
            <h2>{s.org.name}</h2>
            <p>
              {s.org.mail} ·{" "}
              {row.role === "studio"
                ? t("филиал в Актобе", "Ақтөбедегі филиал")
                : t("общая почта", "ортақ пошта")}
            </p>
            <Source scene={s} loc={loc} />
            <small>
              {t(
                "Контакты сверены 13.12.2026. Это возможный адресат, не партнёр. Ответ не гарантирован.",
                "Байланыстар 13.12.2026 тексерілді. Бұл серіктес емес, ықтимал адресат. Жауапқа кепілдік жоқ.",
              )}
            </small>
            <label className="column">
              {t("Вопрос специалисту", "Маманға сұрақ")}
              <select
                value={row.question}
                disabled={waiting || row.feedback !== null}
                onChange={async (e) => {
                  if (await update({ question: +e.target.value }))
                    showPass(undefined);
                }}
              >
                {headlines.map((q, i) => (
                  <option key={i} value={i}>
                    {q}
                  </option>
                ))}
              </select>
            </label>
            <p className="quote">{question}</p>
            {row.invited !== null && (
              <small>
                {t(
                  "Изменение вопроса отключит прежнюю ссылку.",
                  "Сұрақ өзгерсе, бұрынғы сілтеме жарамсыз болады.",
                )}
              </small>
            )}
            {row.feedback === null && (
              <>
                <h3 id="share">
                  <QrCode size={20} />
                  {t("Разбор по ссылке", "Сілтемемен талдау")}
                </h3>
                <p>
                  {t(
                    "Покажи работу знакомому специалисту в Актобе вместе со взрослым. Он выберет один совет, и твой шестой шаг изменится. Чата и имён нет.",
                    "Жұмысыңды ересек адаммен бірге Ақтөбедегі таныс маманға көрсет. Ол бір кеңес таңдағанда, алтыншы қадамың өзгереді. Чат пен аты-жөн жоқ.",
                  )}
                </p>
                {active && (
                  <div className="pass stack">
                    <p>
                      {t(
                        "Рядом со взрослым покажи QR-код наставнику. Если он далеко, передай ссылку через взрослого. Затем вернись в план и нажми «Проверить ответ».",
                        "Ересек адаммен бірге тәлімгерге QR-кодты көрсет. Ол алыста болса, сілтемені ересек адам арқылы жібер. Содан кейін жоспарға оралып, «Жауапты тексеру» түймесін бас.",
                      )}
                    </p>
                    {!demo && typeof navigator.share === "function" && (
                      <button
                        className="btn primary"
                        onClick={async () => {
                          setShareFailed(false);
                          try {
                            await navigator.share({
                              title,
                              text: t(
                                "Посмотрите мою учебную работу и выберите один совет по ссылке.",
                                "Сілтемеден оқу жұмысымды қарап, бір кеңес таңдаңыз.",
                              ),
                              url: pass.url,
                            });
                          } catch (error) {
                            if (!(error instanceof Error && error.name === "AbortError"))
                              setShareFailed(true);
                          }
                        }}
                      >
                        <Share2 size={17} />
                        {t("Поделиться ссылкой", "Сілтемемен бөлісу")}
                      </button>
                    )}
                    {shareFailed && (
                      <small role="status">
                        {t(
                          "Не удалось поделиться. Скопируй ссылку ниже.",
                          "Бөлісу мүмкін болмады. Төмендегі сілтемені көшір.",
                        )}
                      </small>
                    )}
                    {pass.path && (
                      <svg
                        role="img"
                        aria-label={t("Код для разбора", "Талдау коды")}
                        className="qr"
                        viewBox={"0 0 " + pass.size + " " + pass.size}
                        shapeRendering="crispEdges"
                      >
                        <rect
                          width={pass.size}
                          height={pass.size}
                          fill="white"
                        />
                        <path d={pass.path} fill="#142f32" />
                      </svg>
                    )}
                    {failure && (
                      <small>
                        {t(
                          "QR недоступен. Используй ссылку.",
                          "QR қолжетімсіз. Сілтемені қолдан.",
                        )}
                      </small>
                    )}
                    <a
                      className="long"
                      target="_blank"
                      rel="noreferrer"
                      href={pass.url}
                    >
                      {pass.url}
                    </a>
                    <CopyButton
                      loc={loc}
                      value={pass.url}
                      label={t("Копировать ссылку", "Сілтемені көшіру")}
                    />
                    {demo && (
                      <a
                        className="btn primary"
                        href={pass.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t(
                          "Ответить в роли наставника",
                          "Тәлімгер ретінде жауап беру",
                        )}
                        <ArrowRight size={17} />
                      </a>
                    )}
                    {/^https?:\/\/(127\.|localhost|\[::1\])/.test(pass.url) && (
                      <small>
                        {t(
                          "Локальный запуск: ссылка работает только на этом компьютере. Для другого устройства нужен доступный адрес сайта.",
                          "Жергілікті іске қосу: сілтеме тек осы компьютерде істейді. Басқа құрылғы үшін сайттың қолжетімді мекенжайы қажет.",
                        )}
                      </small>
                    )}
                  </div>
                )}
                {row.invited !== null && (
                  <small>
                    {t("Действует до ", "Жарамды күні: ")}
                    {date(row.invited, loc)}.{" "}
                    {t(
                      "После ухода со страницы секретную ссылку можно только заменить новой.",
                      "Беттен шыққан соң құпия сілтемені тек жаңасымен ауыстыруға болады.",
                    )}
                  </small>
                )}
                {confirm ? (
                  <>
                    <label className="check">
                      <input
                        data-accept="invite"
                        type="checkbox"
                        checked={ack}
                        onChange={(e) => setAck(e.target.checked)}
                      />
                      {t(
                        "Согласен открыть обезличенную работу и вопрос по секретной ссылке. Передам её только через взрослого. Один ответ, до семи дней.",
                        "Құпия сілтемемен аты-жөнсіз жұмыс пен сұрақты көрсетуге келісемін. Тек ересек адам арқылы беремін. Бір жауапқа, жеті күнге дейін.",
                      )}
                    </label>
                    <div className="row wrapline">
                      <button
                        className="btn primary"
                        onClick={invite}
                        data-create="invite"
                        disabled={!ack || waiting}
                      >
                        {t("Создать ссылку", "Сілтеме жасау")}
                      </button>
                      <button
                        className="btn outline"
                        onClick={() => switchOn(false)}
                      >
                        {t("Отмена", "Бас тарту")}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="row wrapline">
                    <button
                      className={
                        "btn " + (row.invited !== null ? "outline" : "primary")
                      }
                      data-invite="show"
                      disabled={waiting}
                      onClick={() => switchOn(true)}
                    >
                      <Link2 size={17} />
                      {row.invited !== null
                        ? t("Заменить ссылку", "Сілтемені ауыстыру")
                        : t("Попросить совет", "Кеңес сұрау")}
                    </button>
                    {row.invited !== null && (
                      <button
                        className="btn outline"
                        disabled={waiting}
                        onClick={async () => {
                          if (await act("revoke", scope)) showPass(undefined);
                        }}
                      >
                        <Unlink size={17} />
                        {t("Отозвать", "Жою")}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
            <details className="email">
              <summary>
                <Mail size={18} />
                {t(
                  "Подготовить письмо со взрослым",
                  "Ересекпен бірге хат дайындау",
                )}
                <ChevronDown size={16} />
              </summary>
              <div className="stack">
                <p className="multiline">{text}</p>
                <small>
                  {t(
                    "В почтовой программе проверь текст со взрослым и используй его адрес. Ссылка не добавляется автоматически. Открытие почты не означает отправку.",
                    "Поштада мәтінді ересек адаммен тексеріп, оның мекенжайын пайдалан. Сілтеме автоматты түрде қосылмайды. Поштаны ашу хатты жіберу емес.",
                  )}
                </small>
                {!demo ? (
                  <div className="row wrapline">
                    <CopyButton loc={loc} value={text} />
                    <a className="btn primary" href={email}>
                      {t("Открыть почту", "Поштаны ашу")}
                    </a>
                  </div>
                ) : (
                  <small>
                    {t("Демо: отправка отключена.", "Демо: жіберу өшірілген.")}
                  </small>
                )}
              </div>
            </details>
          </section>
        </div>
        <aside className="stack">
          <div className="normal stack">
            <div className="row space">
              <h2>{t("План на неделю", "Апта жоспары")}</h2>
              <span className="pill">{done} / 7</span>
            </div>
            <div className="meter" aria-hidden>
              {route.map((_, i) => (
                <b key={i} data-done={!!(row.checks & (1 << i))} />
              ))}
            </div>
            <label className="column">
              {t("Что мешает начать", "Не кедергі болып тұр")}
              <select
                value={row.barrier}
                disabled={waiting}
                onChange={(e) => update({ barrier: +e.target.value })}
              >
                {barriers(loc).map((b, i) => (
                  <option key={i} value={i}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <div>
              {route.map(([heading, detail], i) => (
                <div key={i} className="task">
                  <div className="row">
                    <input
                      type="checkbox"
                      data-day={i + 1}
                      checked={!!((expected ?? row.checks) & (1 << i))}
                      disabled={i === 0 || waiting}
                      aria-label={heading}
                      onChange={async () => {
                        const checked = !!(row.checks & (1 << i));
                        const n = row.checks ^ (1 << i);
                        optimistic(n);
                        if (await update({ checks: n }))
                          expand(checked ? i : Math.min(6, i + 1));
                        optimistic(null);
                      }}
                    />
                    <button
                      className="row grow"
                      aria-expanded={expanded === i}
                      onClick={() => expand(expanded === i ? -1 : i)}
                    >
                      <div className="grow">
                        <span>
                          {i + 1} / {date(row.created + i * 86400000, loc)}
                        </span>
                        <strong>{heading}</strong>
                      </div>
                      <ChevronDown size={17} />
                    </button>
                  </div>
                  <p className={expanded === i ? "visible" : "hidden"}>
                    {detail}
                  </p>
                </div>
              ))}
            </div>
            <small>
              {t(
                "Кроме первого шага, отметки ставишь ты. Они не подтверждают обращение или ответ.",
                "Алғашқы қадамнан басқасын өзің белгілейсің. Белгілер байланыс пен жауапты растамайды.",
              )}
            </small>
            {done === 7 && (
              <div className="notice">
                <Flag size={17} />
                {t(
                  "План пройден. Сохрани работу в PDF и выбери другую профессию.",
                  "Жоспар орындалды. Жұмысты PDF етіп сақтап, басқа кәсіп таңда.",
                )}
              </div>
            )}
          </div>
          <Variation
            loc={loc}
            act={act}
            row={row}
            waiting={waiting}
            scene={s}
          />
          <section className="safety stack">
            <h3>
              <ShieldCheck size={20} />
              {t("Только со взрослым", "Тек ересекпен бірге")}
            </h3>
            <p>
              {t(
                "Не сообщай адрес, телефон, школу, коды и номера карт. Если просят деньги или зовут без взрослых, остановись и покажи сообщение взрослому.",
                "Мекенжайыңды, телефон, мектеп, код пен карта нөмірін айтпа. Ақша сұраса немесе ересексіз шақырса, тоқтап, хабарламаны ересекке көрсет.",
              )}
            </p>
            {!demo && (
              <button className="link" onClick={report}>
                {t("Сообщить о проблеме", "Мәселені хабарлау")}
              </button>
            )}
          </section>
          <button className="link danger" onClick={remove} disabled={waiting}>
            <Trash2 size={16} />
            {t("Удалить этот маршрут", "Бағытты өшіру")}
          </button>
        </aside>
      </div>
    </div>
  );
}

function Variation({
  loc,
  act,
  row,
  scene,
  waiting,
}: {
  loc: Locale;
  act: Act;
  row: Journey;
  scene: Scene;
  waiting: boolean;
}) {
  const { t, lang } = loc;
  const [draft, edit] = useState<number | "">(
    row.experiment ?? scene.inputs.initial,
  );
  const base = experiment(scene, scene.inputs.initial, lang);
  const valid =
    typeof draft === "number" &&
    Number.isInteger(draft) &&
    draft >= 0 &&
    draft <= scene.inputs.max;
  const trial = experiment(scene, typeof draft === "number" ? draft : 0, lang);
  const save = async () => {
    if (valid)
      await act("experiment", { id: row.id, rev: row.rev, value: draft });
  };
  return (
    <section id="lab" className="normal stack lab">
      <h3>{t("Что, если изменить условие?", "Шартты өзгертсең ше?")}</h3>
      <small>
        {t(
          "Для себя. Этот пересчёт не попадёт в работу для наставника.",
          "Жеке есеп. Тәлімгерге жіберілетін жұмыс өзгермейді.",
        )}
      </small>
      <label className="row space">
        {base.label}
        <input
          aria-label={base.label}
          data-lab="input"
          type="number"
          value={draft}
          min={0}
          max={scene.inputs.max}
          step={1}
          onChange={(e) =>
            edit(e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      </label>
      <input
        type="range"
        aria-label={t("Изменить значение", "Мәнін өзгерту")}
        min={0}
        max={scene.inputs.max}
        value={valid ? draft : 0}
        onChange={(e) => edit(+e.target.value)}
      />
      <div className="trial" aria-live="polite">
        {valid ? (
          <>
            <strong>
              {trial.math} = {trial.total}
            </strong>
            <p>{trial.detail}</p>
          </>
        ) : (
          <p role="alert">
            {t(
              "Введи целое число от 0 до ",
              "0-ден мына санға дейінгі бүтін мәнді енгіз: ",
            )}
            {scene.inputs.max}
          </p>
        )}
      </div>
      <div className="row wrapline">
        <button
          data-lab="save"
          className="btn outline"
          disabled={waiting || !valid || row.experiment === draft}
          onClick={save}
        >
          {row.experiment === draft
            ? t("Сохранено", "Сақталды")
            : t("Сохранить расчёт", "Есепті сақтау")}
        </button>
        <button className="link" onClick={() => edit(scene.inputs.initial)}>
          {t("К исходным", "Бастапқы шарт")}
        </button>
      </div>
    </section>
  );
}
