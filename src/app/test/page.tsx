"use client";
import { useEffect, useState } from "react";
import { Check, Copy, Play, Square } from "lucide-react";
import { sus, susItems } from "../../logic/sus.ts";
import { download, useT } from "../../ui/app";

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

export default function Observer() {
  const { t, i } = useT();
  const [s, setS] = useState<Session>(() => blank());
  const [saved, setSaved] = useState<Session[]>([]);
  const [timer, setTimer] = useState<{ task: number; start: number } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw))
        queueMicrotask(() => {
          setSaved(raw);
          setS((x) => (x.role || x.before ? x : blank(raw.length + 1)));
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

  const all = [...saved, ...(s.code ? [s] : [])];
  const scores = saved.map((x) => sus(x.sus)).filter((x): x is number => x !== null);

  return (
    <div className="stack-lg" style={{ maxWidth: 820 }}>
      <section className="stack">
        <p className="kicker">{t("Для наблюдателя", "Бақылаушыға")}</p>
        <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2.4rem)" }}>{t("Журнал теста с пользователем", "Пайдаланушымен тест журналы")}</h1>
        <p>
          {t(
            "Откройте эту страницу на своём устройстве, а Qadam дайте участнику на его телефоне. Имена, школы и телефоны не записывайте: только код вроде У1. Данные остаются в этом браузере.",
            "Бұл бетті өз құрылғыңызда ашыңыз, ал Qadam-ды қатысушыға өз телефонында беріңіз. Аттарды, мектептерді, телефондарды жазбаңыз: тек У1 сияқты код. Деректер осы браузерде қалады.",
          )}
        </p>
      </section>

      <section className="card stack">
        <h2 className="h3">1. {t("Участник", "Қатысушы")}</h2>
        <div className="grid two">
          <label className="field"><span>{t("Номер участника вместо имени", "Аттың орнына қатысушы нөмірі")}</span><small className="muted" style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>{t("У1, У2, У3… Имя не пишем: журнал публичный", "У1, У2, У3… Атын жазбаймыз: журнал ашық")}</small><input type="text" value={s.code} maxLength={10} onChange={(e) => set({ code: e.target.value })} placeholder="У1" /></label>
          <label className="field"><span>{t("Роль и возраст", "Рөлі мен жасы")}</span><input type="text" value={s.role} maxLength={60} onChange={(e) => set({ role: e.target.value })} placeholder={t("школьник, 15 лет, 9 класс", "оқушы, 15 жас, 9 сынып")} /></label>
          <label className="field"><span>{t("Язык интерфейса", "Интерфейс тілі")}</span>
            <select value={s.lang} onChange={(e) => set({ lang: e.target.value })}><option value="ru">ru</option><option value="kk">kk</option></select>
          </label>
          <label className="field"><span>{t("Устройство", "Құрылғы")}</span><input type="text" value={s.device} maxLength={60} onChange={(e) => set({ device: e.target.value })} placeholder="Android, Samsung A05" /></label>
        </div>
        <label className="field">
          <span>{t("ДО показа: «Куда конкретно в Актобе ты мог(ла) бы обратиться по этой профессии в ближайшие 7 дней?» Запишите название или «не знаю».", "Көрсетпес БҰРЫН: «Ақтөбеде осы мамандық бойынша алдағы 7 күнде нақты қайда жүгінер едің?» Атауын не «білмеймін» деп жазыңыз.")}</span>
          <input type="text" value={s.before} maxLength={120} onChange={(e) => set({ before: e.target.value })} />
        </label>
      </section>

      <section className="card stack">
        <h2 className="h3">2. {t("Задания (без подсказок)", "Тапсырмалар (көмексіз)")}</h2>
        {tasks.map((task, n) => (
          <div key={n} className="card tint stack">
            <p style={{ color: "var(--ink)", fontWeight: 700 }}>{n + 1}. {task}</p>
            <div className="btns">
              {timer?.task === n ? (
                <button className="btn sm accent" onClick={() => { setTask(n, { sec: Math.round((Date.now() - timer.start) / 1000) }); setTimer(null); }}>
                  <Square size={14} aria-hidden />{t("Стоп", "Тоқта")}
                </button>
              ) : (
                <button className="btn sm" disabled={!!timer} onClick={() => setTimer({ task: n, start: Date.now() })}>
                  <Play size={14} aria-hidden />{t("Старт", "Бастау")}
                </button>
              )}
              <label className="small" style={{ fontWeight: 700 }}>
                {t("Секунды", "Секунд")}{" "}
                <input type="number" min={0} value={s.tasks[n].sec || ""} onChange={(e) => setTask(n, { sec: Number(e.target.value) })} style={{ width: 90, padding: 6 }} />
              </label>
            </div>
            <div className="choices">
              {(["сам", "с подсказкой", "нет"] as Outcome[]).map((o) => (
                <label className="choice" key={o}>
                  <input type="radio" name={"o" + n} checked={s.tasks[n].outcome === o} onChange={() => setTask(n, { outcome: o })} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
            <input type="text" value={s.tasks[n].note} maxLength={160} onChange={(e) => setTask(n, { note: e.target.value })} placeholder={t("Что мешало, где запнулся", "Не кедергі болды, қай жерде тоқтады")} aria-label={t("Что мешало", "Не кедергі болды")} />
          </div>
        ))}
        <label className="field">
          <span>{t("ПОСЛЕ: тот же вопрос про организацию в Актобе", "КЕЙІН: Ақтөбедегі ұйым туралы сол сұрақ")}</span>
          <input type="text" value={s.after} maxLength={120} onChange={(e) => set({ after: e.target.value })} />
        </label>
      </section>

      <section className="card stack">
        <h2 className="h3">3. SUS: {t("участник отвечает от 1 (не согласен) до 5 (согласен)", "қатысушы 1-ден (келіспеймін) 5-ке (келісемін) дейін жауап береді")}</h2>
        {susItems.map((q, n) => (
          <fieldset key={n} className="stack">
            <legend className="small">{n + 1}. {q[i]}</legend>
            <div className="choices">
              {[1, 2, 3, 4, 5].map((v) => (
                <label className="choice" key={v}>
                  <input type="radio" name={"sus" + n} checked={s.sus[n] === v} onChange={() => set({ sus: s.sus.map((x, k) => (k === n ? v : x)) })} />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <p style={{ color: "var(--ink)", fontWeight: 800 }}>SUS: {score ?? t("ответьте на все 10", "10-ына да жауап беріңіз")}</p>
      </section>

      <section className="btns">
        <button
          className="btn accent"
          disabled={!s.code.trim()}
          onClick={() => {
            const next = [...saved, s];
            setSaved(next);
            try {
              localStorage.setItem(KEY, JSON.stringify(next));
            } catch {}
            setS(blank(next.length + 1));
          }}
        >
          <Check size={18} aria-hidden />{t("Сохранить участника", "Қатысушыны сақтау")}
        </button>
      </section>

      <section className="card stack">
        <h3>{t("Итог", "Қорытынды")}: {saved.length} {t("участн.", "қатысушы")}{scores.length ? ", SUS " + (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : ""}</h3>
        <p className="small">{t("Скопируйте таблицы в docs/USER-TESTING-JOURNAL.md.", "Кестелерді docs/USER-TESTING-JOURNAL.md файлына көшіріңіз.")}</p>
        <pre className="msg" style={{ overflowX: "auto", fontSize: "0.78rem" }}>{rows(all)}</pre>
        <div className="btns">
          <button className="btn sm" onClick={async () => { try { await navigator.clipboard.writeText(rows(all)); setCopied(true); } catch {} }}>
            {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}{t("Копировать", "Көшіру")}
          </button>
          <button className="btn sm ghost" onClick={() => download("qadam-tests.md", rows(all), "text/markdown")}>{t("Скачать .md", ".md жүктеу")}</button>
          <button className="btn sm ghost" onClick={() => { if (confirm(t("Удалить всех участников из этого браузера?", "Барлық қатысушыны осы браузерден өшіру керек пе?"))) { setSaved([]); try { localStorage.removeItem(KEY); } catch {} } }}>
            {t("Очистить", "Тазалау")}
          </button>
        </div>
      </section>
    </div>
  );
}
