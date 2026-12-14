"use client";
import Explore from "../ui/Explore";
import { LangSelect, Logo, useLang } from "../ui/common";
import "./exhibition.css";

export default function Exhibition() {
  const loc = useLang();
  const repo = "https://github.com/hinabaina/qadam-aktobe";
  return <div className="exhibition">
    <header><Logo/><LangSelect loc={loc}/></header>
    <main><Explore loc={loc} go={role => location.assign("sim/?role=" + encodeURIComponent(role))}/></main>
    <footer>
      <a href="Qadam-final-ru.pdf">{loc.t("Презентация (PDF, русский)", "Таныстырылым (PDF, орысша)")}</a>
      <a href={repo}>GitHub</a>
      <a href={repo + "/blob/HEAD/docs/DEPLOY.md"}>{loc.t("Запуск полной версии", "Толық нұсқаны іске қосу")}</a>
    </footer>
  </div>;
}
