"use client";
import { useState } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { experiment, scenario, type Role } from "../logic/mission.ts";
import { Picture } from "./Picture";
import { ShareWork } from "./ShareWork";
import { update, useT } from "./app";

const sphereOf: Record<Role, string> = { cargo: "logistics_transport", studio: "it", desk: "business_finance" };

/**
 * Two linked decisions with numbers. The first choice is checked against the budget
 * and deadline; after a change of conditions the second choice must keep the agreement.
 * Variants change prices, times and volumes, so the answer cannot be memorized.
 */
export function Simulator({ role }: { role: Role }) {
  const { t, lang } = useT();
  const [variant, setVariant] = useState(0);
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [pick, setPick] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [first, setFirst] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const s = scenario(role, variant, lang);
  const right2 = s.help.indexOf("");
  const [value, setValue] = useState<number>(s.inputs.initial);
  const exp = experiment(s, value, lang);

  const reset = (v = variant) => {
    setVariant(v);
    setStage(0);
    setPick(null);
    setWrong([]);
    setFirst(null);
    setTries(0);
    setValue(scenario(role, v, lang).inputs.initial);
  };

  const check = () => {
    if (pick === null) return;
    setTries((n) => n + 1);
    const ok = stage === 0 ? pick === s.first : pick === right2;
    if (!ok) {
      setWrong((w) => [...w, pick]);
      return;
    }
    if (stage === 0) {
      setFirst(pick);
      setStage(1);
    } else {
      setStage(2);
      update((st) => ({ ...st, done: st.done.includes(role) ? st.done : [...st.done, role] }));
    }
    setPick(null);
    setWrong([]);
  };

  const options = stage === 0 ? s.options.map((o) => [o[0], o[1]] as const) : s.actions.map((a) => [a, ""] as const);
  const lastWrong = wrong.at(-1);
  const hint = lastWrong === undefined ? "" : stage === 0 ? s.hint : s.help[lastWrong] || s.more;

  return (
    <div className="stack">
      <div className="sim">
        <div className="sim-pic">
          <Picture role={role} step={stage === 0 ? 0 : 1} />
        </div>
        <div className="body stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="kicker">
              {stage < 2 ? t("Решение", "Шешім") + " " + (stage + 1) + " / 2" : t("Готово", "Дайын")}
            </span>
            <button className="link small" onClick={() => reset((variant + 1) % 3)}>
              <RotateCcw size={14} aria-hidden /> {t("Другие условия", "Басқа шарттар")}
            </button>
          </div>
          {stage === 0 && (
            <>
              <h2>{s.title}</h2>
              <p>{s.brief}</p>
            </>
          )}
          {stage === 1 && (
            <>
              <p className="chip neg">{s.shock}: {s.change}</p>
              <p style={{ color: "var(--ink)" }}>{s.problem}</p>
            </>
          )}
          {stage < 2 && (
            <>
              <div className="stack" role="radiogroup">
                {options.map(([label, meta], n) => (
                  <button
                    key={n}
                    role="radio"
                    aria-checked={pick === n}
                    className={"option" + (wrong.includes(n) ? " wrong" : "")}
                    disabled={wrong.includes(n)}
                    onClick={() => setPick(n)}
                  >
                    <span>{label}</span>
                    {meta && <small>{meta}</small>}
                    {wrong.includes(n) && <X size={18} aria-hidden />}
                  </button>
                ))}
              </div>
              {hint && <p className="card warn small" role="status">{hint}</p>}
              <button className="btn block" disabled={pick === null} onClick={check}>
                {t("Проверить решение", "Шешімді тексеру")} <ArrowRight size={18} aria-hidden />
              </button>
            </>
          )}
          {stage === 2 && (
            <div className="stack">
              <p className="card ok" role="status">
                <Check size={18} aria-hidden /> {s.proof}
              </p>
              <div className="kpis">
                {s.stats.map(([k, v]) => (
                  <div key={k}><span>{k}</span><b style={{ fontSize: "1.15rem" }}>{v}</b></div>
                ))}
              </div>
              <p className="small muted">
                {t("Попыток", "Әрекет")}: {tries}. {t("Ошибки здесь — нормальная часть пробы.", "Мұндағы қателер — сынаманың қалыпты бөлігі.")}
              </p>
              <div className="card tint stack">
                <h3>{t("Что, если изменить условие?", "Шартты өзгертсе ше?")}</h3>
                <label className="field">
                  <span>{exp.label}: {value}</span>
                  <input
                    type="range"
                    min={0}
                    max={s.inputs.max}
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    style={{ width: "100%" }}
                  />
                </label>
                <p style={{ color: "var(--ink)" }}><b>{exp.math} = {exp.total}</b></p>
                <p className="small">{exp.detail}</p>
              </div>
            </div>
          )}
        </div>
      </div>
      {stage === 2 && first !== null && (
        <ShareWork
          sphere={sphereOf[role]}
          work={{
            s: sphereOf[role],
            t: s.named + ": " + s.title,
            a: [s.options[first][0] + " · " + s.options[first][1], s.actions[right2], s.proof],
            q: s.questions[0],
            r: 1,
          }}
        />
      )}
    </div>
  );
}
