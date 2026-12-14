"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { sphereById, spheres } from "../../data/spheres.ts";
import { findSpheres, type Answers, type Barrier } from "../../logic/match.ts";
import { SphereIcon, update, useApp, useT } from "../../ui/app";

export default function Page() {
  // Rendered only in the browser (search params), so saved answers are read before the form state is created.
  return (
    <Suspense>
      <Start />
    </Suspense>
  );
}

function Start() {
  const { t, i } = useT();
  const saved = useApp().answers;
  const router = useRouter();
  const pre = useSearchParams().get("s");
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>(
    saved ?? { interests: pre && sphereById(pre) ? [pre] : [], grade: 1, time: 1, barrier: "start", friends: false },
  );
  const [query, setQuery] = useState("");
  const found = findSpheres(query);

  const toggle = (id: string) =>
    setA((x) => ({
      ...x,
      interests: x.interests.includes(id)
        ? x.interests.filter((y) => y !== id)
        : x.interests.length < 3
          ? [...x.interests, id]
          : x.interests,
    }));

  const finish = () => {
    update((s) => ({ ...s, answers: a }));
    router.push("/explore");
  };

  const steps = [
    t("Что тебе интересно?", "Саған не қызық?"),
    t("В каком ты классе?", "Нешінші сыныпта оқисың?"),
    t("Сколько времени есть?", "Қанша уақытың бар?"),
    t("Что мешает начать?", "Бастауға не кедергі?"),
  ];

  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <p className="kicker">
        {t("Вопрос", "Сұрақ")} {step + 1} / 4
      </p>
      <div className="progress" aria-hidden>
        <i style={{ width: ((step + 1) / 4) * 100 + "%" }} />
      </div>
      <h1 style={{ fontSize: "clamp(1.6rem, 5vw, 2.4rem)" }}>{steps[step]}</h1>

      {step === 0 && (
        <fieldset className="stack">
          <legend className="muted small">
            {t("Выбери до трёх направлений: первое считается главным.", "Үш бағытқа дейін таңда: біріншісі басты болып саналады.")}
          </legend>
          <label className="field">
            <span className="small">{t("Не нашёл своё? Напиши профессию", "Өзіңдікін таппадың ба? Мамандықты жаз")}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("например: ветеринар, пилот, юрист", "мысалы: ветеринар, ұшқыш, заңгер")}
              autoComplete="off"
            />
          </label>
          {query.trim().length >= 3 && (
            <p className="small" role="status">
              {found.length
                ? t("Подходит: ", "Сәйкес: ") + found.map((s) => s.name[i]).join(", ")
                : t("Не нашли точное совпадение. Выбери ближайшее направление или сделай пробу «Своя профессия».", "Дәл сәйкестік жоқ. Ең жақын бағытты таңда немесе «Өз мамандығым» сынамасын жаса.")}
            </p>
          )}
          <div className="choices">
            {(found.length ? [...found, ...spheres.filter((s) => !found.includes(s))] : spheres).map((s) => {
              const n = a.interests.indexOf(s.id);
              return (
                <label className="choice" key={s.id}>
                  <input
                    type="checkbox"
                    checked={n >= 0}
                    disabled={n < 0 && a.interests.length >= 3}
                    onChange={() => toggle(s.id)}
                  />
                  <span>
                    {n >= 0 ? <b className="num">{n + 1}</b> : <SphereIcon name={s.icon} size={18} />}
                    {s.name[i]}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {step === 1 && (
        <Choice
          name="grade"
          value={a.grade}
          onChange={(v) => setA({ ...a, grade: v as Answers["grade"] })}
          options={[
            [0, t("7–8 класс", "7–8 сынып")],
            [1, t("9–10 класс", "9–10 сынып")],
            [2, t("11 класс", "11 сынып")],
          ]}
          note={t("Возраст и школа не нужны: класс влияет только на подбор форматов.", "Жасың мен мектебің керек емес: сынып тек формат таңдауына әсер етеді.")}
        />
      )}

      {step === 2 && (
        <div className="stack">
          <Choice
            name="time"
            value={a.time}
            onChange={(v) => setA({ ...a, time: v as Answers["time"] })}
            options={[
              [0, t("До часа в неделю", "Аптасына бір сағатқа дейін")],
              [1, t("2–4 часа в неделю", "Аптасына 2–4 сағат")],
              [2, t("Только выходные", "Тек демалыс күндері")],
            ]}
          />
          <label className="check">
            <input type="checkbox" checked={a.friends} onChange={(e) => setA({ ...a, friends: e.target.checked })} />
            {t("Хочу ходить вместе с другом или подругой", "Досыммен бірге барғым келеді")}
          </label>
        </div>
      )}

      {step === 3 && (
        <Choice
          name="barrier"
          value={a.barrier}
          onChange={(v) => setA({ ...a, barrier: v as Barrier })}
          options={[
            ["start", t("Не знаю, с чего начать", "Неден бастарымды білмеймін")],
            ["fear", t("Боюсь, что не получится", "Қолымнан келмей ме деп қорқамын")],
            ["time", t("Не хватает времени", "Уақыт жетпейді")],
            ["contacts", t("Нет знакомых в этой сфере", "Бұл салада таныстарым жоқ")],
          ]}
          note={t("От ответа зависит порядок шагов в твоём плане.", "Жауабыңа қарай жоспарыңдағы қадамдар реті өзгереді.")}
        />
      )}

      <div className="btns" style={{ paddingTop: 8 }}>
        {step > 0 && (
          <button className="btn ghost" onClick={() => setStep(step - 1)}>
            <ArrowLeft size={18} aria-hidden />
            {t("Назад", "Артқа")}
          </button>
        )}
        {step < 3 ? (
          <button className="btn" disabled={step === 0 && !a.interests.length} onClick={() => setStep(step + 1)}>
            {t("Дальше", "Әрі қарай")}
            <ArrowRight size={18} aria-hidden />
          </button>
        ) : (
          <button className="btn accent" onClick={finish}>
            {t("Показать варианты", "Нұсқаларды көрсету")}
            <ArrowRight size={18} aria-hidden />
          </button>
        )}
      </div>
      {step === 0 && !a.interests.length && (
        <p className="small muted">{t("Выбери хотя бы одно направление.", "Кем дегенде бір бағыт таңда.")}</p>
      )}
    </div>
  );
}

function Choice<T extends string | number>({
  name,
  value,
  onChange,
  options,
  note,
}: {
  name: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
  note?: string;
}) {
  return (
    <fieldset className="stack">
      {note && <legend className="muted small">{note}</legend>}
      <div className="choices" style={{ flexDirection: "column", alignItems: "stretch" }}>
        {options.map(([v, label]) => (
          <label className="choice" key={String(v)}>
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
