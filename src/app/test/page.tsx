"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, Info, MessageCircle, Play, Square } from "lucide-react";
import { sus, susItems } from "../../logic/sus.ts";
import { waShare } from "../../logic/message.ts";
import { absolute, download, useT } from "../../ui/app";

/**
 * Observer form for user tests. Nothing leaves the device: the observer copies
 * the generated rows into docs/USER-TESTING-JOURNAL.md.
 */
type Outcome = "" | "сам" | "с подсказкой" | "нет";
type Session = {
  code: string;
  role: string;
  lang: string;
  device: string;
  before: string;
  after: string;
  tasks: { outcome: Outcome; sec: number; note: string }[];
  sus: number[];
};
const KEY = "qadam.observer.v1";
const tasks = [
  "Найди в Qadam место в Актобе по своему интересу и открой его карточку",
  "Подготовь сообщение этому месту и отметь, что отправил(а)",
  "Сделай мини-пробу и создай ссылку для наставника",
];
type Pair = [string, string];
/** What the observer reads aloud for each task and when it counts as done. */
const taskGuide: { say: Pair; done: Pair; tip: Pair }[] = [
  {
    say: [
      "«Представь, что тебе интересна какая-то профессия. Найди на этом сайте место в Актобе, куда можно с этим обратиться, и открой его страницу».",
      "«Саған бір мамандық қызық деп елестет. Осы сайттан Ақтөбеде сол бойынша жүгінуге болатын орынды тауып, оның бетін аш».",
    ],
    done: [
      "Готово, когда на экране страница конкретной организации (с контактами и кнопками «Написать»).",
      "Нақты ұйымның беті ашылғанда (байланыстары мен «Жазу» батырмалары бар) дайын.",
    ],
    tip: [
      "Обычно человек проходит 4 вопроса подбора. Если он сразу ушёл в «Возможности» — это тоже нормальный путь, просто запиши.",
      "Әдетте адам 4 таңдау сұрағынан өтеді. Бірден «Мүмкіндіктерге» өтсе — бұл да қалыпты жол, жай жазып ал.",
    ],
  },
  {
    say: [
      "«Теперь подготовь им сообщение, как будто правда хочешь написать. Отправлять по-настоящему не нужно — просто отметь на сайте, что отправил».",
      "«Енді оларға хабар дайында, шынымен жазғың келетіндей. Шын жіберудің қажеті жоқ — сайтта жібергеніңді белгіле».",
    ],
    done: [
      "Готово, когда участник нажал «Да, я отправил(а)» и появилось «Шаг сделан!».",
      "Қатысушы «Иә, жібердім» басып, «Қадам жасалды!» шыққанда дайын.",
    ],
    tip: [
      "Кнопка «Да, я отправил(а)» появляется после нажатия «Копировать», «Письмо» или «Позвонить». Если человек не нашёл её — это важная находка, запиши.",
      "«Иә, жібердім» батырмасы «Көшіру», «Хат» не «Қоңырау шалу» басылғаннан кейін шығады. Адам оны таппаса — бұл маңызды табыс, жазып ал.",
    ],
  },
  {
    say: [
      "«Попробуй профессию прямо на сайте: сделай короткую пробу и создай ссылку, чтобы показать её знакомому взрослому».",
      "«Мамандықты сайтта байқап көр: қысқа сынама жасап, таныс ересекке көрсету үшін сілтеме жаса».",
    ],
    done: [
      "Готово, когда на экране появилась ссылка для наставника (кнопки WhatsApp / Telegram / Копировать).",
      "Тәлімгерге арналған сілтеме шыққанда (WhatsApp / Telegram / Көшіру батырмалары) дайын.",
    ],
    tip: [
      "Ответы в пробе могут быть короткими, хоть по одному слову. Оцениваем не ответы, а то, нашёл ли человек путь.",
      "Сынамадағы жауаптар қысқа болуы мүмкін, бір сөзден болса да. Жауаптарды емес, адамның жолды тапқанын бағалаймыз.",
    ],
  },
];
const scale: Pair[] = [
  ["не согласен", "келіспеймін"],
  ["", ""],
  ["не знаю", "білмеймін"],
  ["", ""],
  ["согласен", "келісемін"],
];
const blank = (n = 1): Session => ({
  code: "У" + n,
  role: "",
  lang: "ru",
  device: "",
  before: "",
  after: "",
  tasks: tasks.map(() => ({ outcome: "", sec: 0, note: "" })),
  sus: Array(10).fill(0),
});
const started = (x: Session) => !!(x.role || x.before || x.after || x.tasks.some((t) => t.outcome || t.sec) || x.sus.some(Boolean));

function Say({ children }: { children: ReactNode }) {
  return (
    <p className="card tint small" style={{ color: "var(--ink)" }}>
      <MessageCircle size={16} aria-hidden style={{ verticalAlign: "-3px", marginRight: 6 }} />
      {children}
    </p>
  );
}
function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="small muted">
      <Info size={14} aria-hidden style={{ verticalAlign: "-2px", marginRight: 4 }} />
      {children}
    </p>
  );
}

export default function Observer() {
  const { t, i } = useT();
  const [s, setS] = useState<Session>(() => blank());
  const [saved, setSaved] = useState<Session[]>([]);
  const [timer, setTimer] = useState<{ task: number; start: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw))
        queueMicrotask(() => {
          setSaved(raw);
          setS((x) => (started(x) ? x : blank(raw.length + 1)));
        });
    } catch {}
  }, []);

  const score = sus(s.sus);
  const set = (patch: Partial<Session>) => setS((x) => ({ ...x, ...patch }));
  const setTask = (n: number, patch: Partial<Session["tasks"][number]>) =>
    setS((x) => ({ ...x, tasks: x.tasks.map((tk, k) => (k === n ? { ...tk, ...patch } : tk)) }));

  const rows = (list: Session[]) =>
    [
      "| Код | Роль, возраст | Язык, устройство | Задача | Справился | Время, с | Что мешало |",
      "| --- | --- | --- | --- | --- | --- | --- |",
      ...list.flatMap((x) =>
        x.tasks.map((tk, n) => `| ${x.code} | ${x.role} | ${x.lang}, ${x.device} | ${n + 1}. ${tasks[n]} | ${tk.outcome || "—"} | ${tk.sec || "—"} | ${tk.note.replace(/\|/g, "/") || "—"} |`),
      ),
      "",
      "| Код | Назвал организацию ДО | ПОСЛЕ | SUS |",
      "| --- | --- | --- | --- |",
      ...list.map((x) => `| ${x.code} | ${x.before || "—"} | ${x.after || "—"} | ${sus(x.sus) ?? "нет оценки"} |`),
    ].join("\n");

  const all = [...saved, ...(started(s) ? [s] : [])];
  const scores = saved.map((x) => sus(x.sus)).filter((x): x is number => x !== null);
  const missing = [
    !s.role.trim() && t("роль и возраст", "рөлі мен жасы"),
    !s.before.trim() && t("ответ ДО", "БҰРЫНҒЫ жауап"),
    s.tasks.some((tk) => !tk.outcome) && t("итог каждого задания", "әр тапсырманың нәтижесі"),
    !s.after.trim() && t("ответ ПОСЛЕ", "КЕЙІНГІ жауап"),
    score === null && t("все 10 ответов SUS", "SUS-тың 10 жауабы"),
  ].filter(Boolean) as string[];
  const invite = t(
    "Привет! Помоги, пожалуйста, проверить наш сайт для школьников, это 10–15 минут. Открой на телефоне, но пока ничего не нажимай — я скажу, что делать: ",
    "Сәлем! Оқушыларға арналған сайтымызды тексеруге көмектесші, 10–15 минут. Телефоныңда аш, бірақ әзірге ештеңе баспа — не істеу керегін айтамын: ",
  );

  return (
    <div className="stack-lg" style={{ maxWidth: 820 }}>
      <section className="stack">
        <p className="kicker">{t("Для ведущего теста", "Тест жүргізушісіне")}</p>
        <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2.4rem)" }}>{t("Как провести тест сайта с другом за 15 минут", "Сайтты досыңмен 15 минутта қалай тексеруге болады")}</h1>
        <p>
          {t(
            "Эту страницу заполняешь ты, ведущий. Участник (школьник 7–11 класса) проходит сайт Qadam на своём телефоне. Ты читаешь ему задания вслух, засекаешь время, смотришь, где он запнулся, и записываешь сюда. Подсказывать нельзя: мы проверяем сайт, а не человека.",
            "Бұл бетті сен, жүргізуші, толтырасың. Қатысушы (7–11 сынып оқушысы) Qadam сайтынан өз телефонында өтеді. Сен оған тапсырмаларды дауыстап оқисың, уақытты өлшейсің, қай жерде тоқтағанын көріп, осында жазасың. Көмектесуге болмайды: адамды емес, сайтты тексереміз.",
          )}
        </p>
      </section>

      <section className="card warn stack" role="note">
        <h2 className="h3">{t("Эту страницу участнику не отправляй", "Бұл бетті қатысушыға жіберме")}</h2>
        <p style={{ color: "var(--ink)" }}>
          {t("Она только для тебя. Другу отправь ссылку на сам сайт: ", "Ол тек саған арналған. Досыңа сайттың өзінің сілтемесін жібер: ")}
          <b>hinabaina.github.io/qadam-aktobe</b>
          {t(" — кнопкой «Отправить ссылку участнику в WhatsApp» ниже. Вопросы здесь ты задаёшь ему сам, вслух.", " — төмендегі «Қатысушыға WhatsApp-та сілтеме жіберу» батырмасымен. Мұндағы сұрақтарды оған өзің дауыстап қоясың.")}
        </p>
      </section>

      <section className="card dark stack">
        <h2 className="h3">{t("Порядок за 7 шагов", "7 қадамдық тәртіп")}</h2>
        <ol className="stack small" style={{ paddingLeft: 20, color: "#d6e4de" }}>
          <li>{t("Спроси согласие: «Можно я посмотрю, как ты пользуешься сайтом? Имя не записываю». Если участнику меньше 16, пусть знает и родитель.", "Келісім сұра: «Сайтты қалай қолданатыныңды көрсем бола ма? Атыңды жазбаймын». Қатысушы 16-дан кіші болса, ата-анасы да білсін.")}</li>
          <li>{t("Отправь ему ссылку на сайт (кнопка ниже). Если вы не рядом — созвонитесь по видео или голосом, и пусть он говорит вслух, что делает.", "Оған сайт сілтемесін жібер (төмендегі батырма). Қасында болмасаңдар — бейне не дыбыспен қоңырауласып, не істеп жатқанын дауыстап айтсын.")}</li>
          <li>{t("Заполни раздел 1 и задай вопрос ДО, пока участник ещё не видел сайт.", "1-бөлімді толтырып, қатысушы сайтты әлі көрмей тұрып БҰРЫНҒЫ сұрақты қой.")}</li>
          <li>{t("Раздел 2: по одному читай задания, нажимай «Старт», когда дочитал, и «Стоп», когда задание выполнено или участник сдался.", "2-бөлім: тапсырмаларды бір-бірден оқы, оқып болғанда «Бастау», орындалғанда не қатысушы берілгенде «Тоқта» бас.")}</li>
          <li>{t("После заданий задай тот же вопрос ПОСЛЕ.", "Тапсырмалардан кейін КЕЙІН сол сұрақты қой.")}</li>
          <li>{t("Раздел 3: прочитай 10 утверждений, участник отвечает цифрой от 1 до 5.", "3-бөлім: 10 тұжырымды оқы, қатысушы 1-ден 5-ке дейін санмен жауап береді.")}</li>
          <li>{t("Нажми «Сохранить участника». Форма очистится для следующего (У2, У3). Когда пройдут все трое, нажми «Копировать» внизу и отправь таблицу команде.", "«Қатысушыны сақтау» бас. Форма келесісіне (У2, У3) тазарады. Үшеуі де өткенде төмендегі «Көшіру» басып, кестені командаға жібер.")}</li>
        </ol>
        <div className="btns">
          <button className="btn sm wa" onClick={() => open(waShare(invite + absolute("/")), "_blank", "noopener")}>
            <MessageCircle size={16} aria-hidden />{t("Отправить ссылку участнику в WhatsApp", "Қатысушыға WhatsApp-та сілтеме жіберу")}
          </button>
          <button className="btn sm ghost" onClick={async () => { try { await navigator.clipboard.writeText(invite + absolute("/")); setLinkCopied(true); } catch {} }}>
            {linkCopied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}{t("Скопировать приглашение", "Шақыруды көшіру")}
          </button>
        </div>
        <p className="small" style={{ color: "#d6e4de" }}>
          {t("Важно: участник открывает сайт в первый раз и на своём телефоне. Не показывай ему, куда нажимать, даже если он долго думает. Можно сказать только: «Делай так, как сделал бы сам».", "Маңызды: қатысушы сайтты алғаш рет және өз телефонында ашады. Ұзақ ойланса да, қайда басу керегін көрсетпе. Тек «Өзің қалай істейтін болсаң, солай істе» деуге болады.")}
        </p>
      </section>

      <section className="card stack">
        <h2 className="h3">1. {t("Участник и вопрос ДО", "Қатысушы және БҰРЫНҒЫ сұрақ")}</h2>
        <div className="grid two">
          <label className="field">
            <span>{t("Номер участника вместо имени", "Аттың орнына қатысушы нөмірі")}</span>
            <small className="muted" style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>{t("Заполняется сам: У1, У2, У3. Имя не пишем: журнал публичный", "Өзі толады: У1, У2, У3. Атын жазбаймыз: журнал ашық")}</small>
            <input type="text" value={s.code} maxLength={10} onChange={(e) => set({ code: e.target.value })} placeholder="У1" />
          </label>
          <label className="field">
            <span>{t("Кто он: роль, возраст, класс", "Кім: рөлі, жасы, сыныбы")}</span>
            <small className="muted" style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>{t("Например: школьник, 15 лет, 9 класс", "Мысалы: оқушы, 15 жас, 9 сынып")}</small>
            <input type="text" value={s.role} maxLength={60} onChange={(e) => set({ role: e.target.value })} placeholder={t("школьник, 15 лет, 9 класс", "оқушы, 15 жас, 9 сынып")} />
          </label>
          <label className="field">
            <span>{t("На каком языке он проходит сайт", "Сайтты қай тілде өтеді")}</span>
            <small className="muted" style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>{t("Хотя бы один участник — на казахском (кнопка ҚАЗ вверху сайта)", "Кем дегенде бір қатысушы — қазақша (сайттың жоғарысындағы ҚАЗ батырмасы)")}</small>
            <select value={s.lang} onChange={(e) => set({ lang: e.target.value })}>
              <option value="ru">{t("русский", "орыс тілі")}</option>
              <option value="kk">{t("казахский", "қазақ тілі")}</option>
            </select>
          </label>
          <label className="field">
            <span>{t("Его телефон", "Оның телефоны")}</span>
            <small className="muted" style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>{t("Марка и модель, например: Samsung A05, Redmi 12", "Маркасы мен үлгісі, мысалы: Samsung A05, Redmi 12")}</small>
            <input type="text" value={s.device} maxLength={60} onChange={(e) => set({ device: e.target.value })} placeholder="Android, Samsung A05" />
          </label>
        </div>
        <h3>{t("Вопрос ДО (участник ещё не видел сайт)", "БҰРЫНҒЫ сұрақ (қатысушы сайтты әлі көрмеген)")}</h3>
        <Say>
          {t("Спроси: «Какая профессия тебе интересна?» Потом: «Куда конкретно в Актобе ты мог(ла) бы обратиться по этой профессии в ближайшие 7 дней?»", "Сұра: «Саған қандай мамандық қызық?» Содан кейін: «Ақтөбеде осы мамандық бойынша алдағы 7 күнде нақты қайда жүгінер едің?»")}
        </Say>
        <label className="field">
          <span>{t("Запиши ответ его словами", "Жауабын өз сөзімен жаз")}</span>
          <input type="text" value={s.before} maxLength={120} onChange={(e) => set({ before: e.target.value })} placeholder={t("например: «интересна медицина; не знаю, куда»", "мысалы: «медицина қызық; қайда екенін білмеймін»")} />
        </label>
        <Hint>
          {t("Засчитывается только конкретное название («ЗКМУ», «IT STEP», «спортшкола по плаванию»). «Какая-нибудь больница» или «не знаю» — это ответ без названия, так и запиши. Не подсказывай.", "Тек нақты атау саналады («БҚМУ», «IT STEP», «жүзу спорт мектебі»). «Бір аурухана» не «білмеймін» — атаусыз жауап, солай жаз. Көмектеспе.")}
        </Hint>
      </section>

      <section className="card stack">
        <h2 className="h3">2. {t("Три задания", "Үш тапсырма")}</h2>
        <Say>
          {t("Перед началом скажи: «Я не буду подсказывать — мне важно увидеть, где сайт непонятный. Если запутаешься, это проблема сайта, а не твоя. Говори вслух, что думаешь».", "Бастар алдында айт: «Мен көмектеспеймін — сайттың қай жері түсініксіз екенін көргім келеді. Шатассаң, бұл сенің емес, сайттың мәселесі. Не ойлайтыныңды дауыстап айт».")}
        </Say>
        <Hint>
          {t("«Сам» — справился без единой подсказки. «С подсказкой» — ты что-то подсказал. «Нет» — сдался или прошло больше 5 минут. В поле ниже запиши, где он остановился или что сказал, например: «не понял, где кнопка Отправил».", "«Өзі» — бір де көмексіз орындады. «Көмекпен» — сен бірдеңе айттың. «Жоқ» — берілді не 5 минуттан асты. Төмендегі жолға қай жерде тоқтағанын не не айтқанын жаз, мысалы: «Жібердім батырмасын таппады».")}
        </Hint>
        {tasks.map((task, n) => (
          <div key={n} className="card tint stack">
            <p style={{ color: "var(--ink)", fontWeight: 800 }}>{t("Задание", "Тапсырма")} {n + 1}. {task}</p>
            <Say>{t("Прочитай вслух: ", "Дауыстап оқы: ")}{taskGuide[n].say[i]}</Say>
            <p className="small" style={{ color: "var(--ink)" }}><b>✓ </b>{taskGuide[n].done[i]}</p>
            <Hint>{taskGuide[n].tip[i]}</Hint>
            <div className="btns">
              {timer?.task === n ? (
                <button className="btn sm accent" onClick={() => { setTask(n, { sec: Math.round((Date.now() - timer.start) / 1000) }); setTimer(null); }}>
                  <Square size={14} aria-hidden />{t("Стоп: задание закончено", "Тоқта: тапсырма бітті")}
                </button>
              ) : (
                <button className="btn sm" disabled={!!timer} onClick={() => setTimer({ task: n, start: Date.now() })}>
                  <Play size={14} aria-hidden />{s.tasks[n].sec ? t("Засечь заново", "Қайта өлшеу") : t("Старт: я дочитал задание", "Бастау: тапсырманы оқып болдым")}
                </button>
              )}
              <label className="small" style={{ fontWeight: 700 }}>
                {t("Секунды", "Секунд")}{" "}
                <input type="number" min={0} value={s.tasks[n].sec || ""} onChange={(e) => setTask(n, { sec: Number(e.target.value) })} style={{ width: 90, padding: 6 }} />
              </label>
            </div>
            {timer?.task === n && <p className="small" role="status" style={{ color: "var(--accent-ink)", fontWeight: 700 }}>{t("Идёт время… Молчи и смотри.", "Уақыт жүріп жатыр… Үндеме, қара.")}</p>}
            <div className="choices" role="radiogroup" aria-label={t("Итог задания", "Тапсырма нәтижесі")}>
              {([["сам", t("Сам, без подсказок", "Өзі, көмексіз")], ["с подсказкой", t("С подсказкой", "Көмекпен")], ["нет", t("Не справился", "Орындай алмады")]] as [Outcome, string][]).map(([o, label]) => (
                <label className="choice" key={o}>
                  <input type="radio" name={"o" + n} checked={s.tasks[n].outcome === o} onChange={() => setTask(n, { outcome: o })} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <input type="text" value={s.tasks[n].note} maxLength={160} onChange={(e) => setTask(n, { note: e.target.value })} placeholder={t("Где запнулся или что сказал (если всё гладко — «без проблем»)", "Қай жерде тоқтады не не айтты (бәрі жақсы болса — «мәселесіз»)")} aria-label={t("Что мешало", "Не кедергі болды")} />
          </div>
        ))}
        <h3>{t("Вопрос ПОСЛЕ (сайт уже закрыт)", "КЕЙІНГІ сұрақ (сайт жабылған)")}</h3>
        <Say>
          {t("Попроси закрыть сайт и спроси ещё раз: «Куда конкретно в Актобе ты мог(ла) бы обратиться по этой профессии в ближайшие 7 дней?»", "Сайтты жабуды сұрап, қайта сұра: «Ақтөбеде осы мамандық бойынша алдағы 7 күнде нақты қайда жүгінер едің?»")}
        </Say>
        <label className="field">
          <span>{t("Запиши ответ его словами", "Жауабын өз сөзімен жаз")}</span>
          <input type="text" value={s.after} maxLength={120} onChange={(e) => set({ after: e.target.value })} placeholder={t("например: «ЗКМУ, позвоню в приёмную комиссию»", "мысалы: «БҚМУ, қабылдау комиссиясына қоңырау шаламын»")} />
        </label>
        <Hint>{t("Это главная цифра проекта: сколько людей после сайта называют конкретное место. Записывай честно, даже если ответ «не помню».", "Бұл жобаның басты саны: сайттан кейін қанша адам нақты орынды атайды. «Есімде жоқ» болса да, адал жаз.")}</Hint>
      </section>

      <section className="card stack">
        <h2 className="h3">3. {t("Опросник удобства SUS (10 вопросов)", "SUS ыңғайлылық сауалнамасы (10 сұрақ)")}</h2>
        <Say>
          {t("Скажи: «Я прочитаю 10 утверждений про сайт. На каждое ответь цифрой: 1 — совсем не согласен, 5 — полностью согласен, 3 — не знаю. Отвечай быстро, по первому впечатлению».", "Айт: «Сайт туралы 10 тұжырым оқимын. Әрқайсысына санмен жауап бер: 1 — мүлдем келіспеймін, 5 — толық келісемін, 3 — білмеймін. Бірінші әсеріңмен тез жауап бер».")}
        </Say>
        <Hint>{t("Половина утверждений специально «плохие» (например, «сайт излишне сложный») — так устроен стандартный опросник. Читай их как есть, ничего не меняй. Итоговый балл от 0 до 100 посчитается сам.", "Тұжырымдардың жартысы әдейі «жаман» (мысалы, «сайт тым күрделі») — стандартты сауалнама осылай құрылған. Оларды өзгертпей оқы. 0-ден 100-ге дейінгі балл өзі есептеледі.")}</Hint>
        {susItems.map((q, n) => (
          <fieldset key={n} className="stack" style={{ borderTop: "1px solid var(--rule)", paddingTop: 10 }}>
            <legend className="small" style={{ fontWeight: 700 }}>{n + 1}. {q[i]}</legend>
            <div className="scale">
              {[1, 2, 3, 4, 5].map((v) => (
                <label className="choice" key={v}>
                  <input type="radio" name={"sus" + n} checked={s.sus[n] === v} onChange={() => set({ sus: s.sus.map((x, k) => (k === n ? v : x)) })} />
                  <span>
                    <b>{v}</b>
                  </span>
                </label>
              ))}
            </div>
            <div className="scale-legend" aria-hidden>
              <span>1 · {scale[0][i]}</span>
              <span>{scale[4][i]} · 5</span>
            </div>
          </fieldset>
        ))}
        <p style={{ color: "var(--ink)", fontWeight: 800 }}>
          SUS: {score ?? t(`отвечено ${s.sus.filter(Boolean).length} из 10`, `10-нан ${s.sus.filter(Boolean).length} жауап`)}
          {score !== null && <span className="small muted"> {t("(0–100; выше 68 — удобнее среднего сайта)", "(0–100; 68-ден жоғары — орташа сайттан ыңғайлы)")}</span>}
        </p>
      </section>

      <section className="card stack">
        <h2 className="h3">4. {t("Сохранить участника", "Қатысушыны сақтау")}</h2>
        {missing.length > 0 ? (
          <p className="card warn small" role="status">{t("Ещё не заполнено: ", "Әлі толтырылмаған: ")}{missing.join(", ")}. {t("Можно сохранить и так, но полная запись ценнее.", "Солай да сақтауға болады, бірақ толық жазба құндырақ.")}</p>
        ) : (
          <p className="card ok small" role="status">{t("Всё заполнено. Сохраняй.", "Бәрі толтырылды. Сақта.")}</p>
        )}
        <button
          className="btn accent"
          disabled={!s.code.trim() || !started(s)}
          onClick={() => {
            const next = [...saved, s];
            setSaved(next);
            try {
              localStorage.setItem(KEY, JSON.stringify(next));
            } catch {}
            setS(blank(next.length + 1));
            scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <Check size={18} aria-hidden />{t(`Сохранить ${s.code} и перейти к следующему`, `${s.code} сақтап, келесісіне өту`)}
        </button>
      </section>

      <section className="card stack">
        <h2 className="h3">{t("Итог", "Қорытынды")}: {saved.length} {t("участн. сохранено", "қатысушы сақталды")}{scores.length ? ", " + t("средний SUS", "орташа SUS") + " " + (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : ""}</h2>
        <p className="small">
          {t("Нужно минимум 3 участника. Когда закончишь, нажми «Копировать» и отправь таблицу команде (или вставь в docs/USER-TESTING-JOURNAL.md). Данные хранятся только в этом браузере — не закрывай его и не чисти историю, пока не скопируешь.", "Кемінде 3 қатысушы керек. Бітіргенде «Көшіру» басып, кестені командаға жібер (не docs/USER-TESTING-JOURNAL.md файлына қой). Деректер тек осы браузерде сақталады — көшірмейінше оны жаппа және тарихты тазалама.")}
        </p>
        <pre className="msg" style={{ overflowX: "auto", fontSize: "0.78rem" }} tabIndex={0}>{rows(all)}</pre>
        <div className="btns">
          <button className="btn sm" onClick={async () => { try { await navigator.clipboard.writeText(rows(all)); setCopied(true); } catch {} }}>
            {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}{copied ? t("Скопировано", "Көшірілді") : t("Копировать таблицу", "Кестені көшіру")}
          </button>
          <a className="btn sm wa" href={waShare(rows(saved))} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={16} aria-hidden />{t("Отправить в WhatsApp", "WhatsApp-қа жіберу")}
          </a>
          <button className="btn sm ghost" onClick={() => download("qadam-tests.md", rows(all), "text/markdown")}>{t("Скачать .md", ".md жүктеу")}</button>
          <button className="btn sm ghost" onClick={() => { if (confirm(t("Удалить всех участников из этого браузера?", "Барлық қатысушыны осы браузерден өшіру керек пе?"))) { setSaved([]); setS(blank()); try { localStorage.removeItem(KEY); } catch {} } }}>
            {t("Очистить", "Тазалау")}
          </button>
        </div>
      </section>
    </div>
  );
}
