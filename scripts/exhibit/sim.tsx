"use client";
import { useEffect, useState } from "react";
import { experiment, roles, scenario, type Role } from "../../logic/mission";
import { LangSelect, Logo, useLang } from "../../ui/common";
import "../exhibition.css";

export default function Simulation() {
  const loc = useLang();
  const {lang,t} = loc;
  const [role, setRole] = useState<Role | null>(null);
  const [stage, setStage] = useState(0);
  const [feedback, setFeedback] = useState<number | null>(null);
  const [value, setValue] = useState<number | null>(null);
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get("role");
    setRole(roles.find(r => r === requested) ?? "cargo");
  }, []);
  if (!role) return <main aria-busy="true">Qadam</main>;
  const s = scenario(role, 0, lang);
  const result = experiment(s, value ?? s.inputs.initial, lang);
  function choose(i:number) {
    if (i !== (stage === 0 ? s.first : s.second)) {
      setFeedback(i);
      return;
    }
    setFeedback(null);
    setStage(stage + 1);
  }
  return <div className="exhibition"><header><Logo/><LangSelect loc={loc}/></header>
    <main className="simulation">
      <p>{s.named}</p><h1>{s.title}</h1>
      {stage < 2 ? <section key={stage}>
        <p>{stage === 0 ? s.brief : s.problem}</p>
        {(stage === 0 ? s.options.map(row => row.join(" · ")) : s.actions).map((option,i) =>
          <button key={i} onClick={() => choose(i)}>{option}</button>)}
        <p role="status">{feedback !== null && (stage === 0 ? s.hint : s.help[feedback])}</p>
      </section> : <section>
        <p>{s.proof}</p>
        <label>{result.label} · {value ?? s.inputs.initial}
          <input type="range" min="0" max={s.inputs.max} value={value ?? s.inputs.initial}
            onChange={e => setValue(Number(e.target.value))}/>
        </label>
        <p aria-live="polite">{result.math} = {result.total}. {result.detail}</p>
        <label>{t("Работа и вопрос для специалиста", "Маманға арналған жұмыс пен сұрақ")}
          <textarea readOnly rows={6} onFocus={e => e.target.select()}
            value={[s.proof,result.math + " = " + result.total,s.questions[0]].join("\n\n")}/>
        </label>
        <a href="../places/">{t("Найти специалиста в Актобе", "Ақтөбеден маман табу")} →</a>
      </section>}
    </main></div>;
}
