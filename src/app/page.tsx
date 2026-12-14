"use client";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Smartphone, WifiOff } from "lucide-react";
import { spheres } from "../data/spheres.ts";
import { opportunities } from "../data/opportunities.ts";
import { SphereIcon, useApp, useT } from "../ui/app";

export default function Home() {
  const { t, i } = useT();
  const { answers, items } = useApp();
  return (
    <div className="stack-lg">
      <section className="hero stack">
        <p className="kicker">{t("Актобе · для 7–11 классов", "Ақтөбе · 7–11 сыныптарға")}</p>
        <h1>
          {t("Найди, где в Актобе попробовать своё дело", "Ақтөбеде өз ісіңді қай жерде байқап көруге болатынын тап")}
          <span>.</span>
        </h1>
        <p className="lead">
          {t(
            "Ответь на 4 вопроса, и Qadam подберёт местные места: вопрос специалисту, кружки, волонтёрство, дни открытых дверей. Потом поможет написать им и не забыть про ответ.",
            "4 сұраққа жауап бер, Qadam жергілікті орындарды таңдайды: маманға сұрақ, үйірме, еріктілік, ашық есік күндері. Содан кейін оларға жазуға және жауапты ұмытпауға көмектеседі.",
          )}
        </p>
        <div className="btns">
          <Link className="btn accent" href="/start">
            {answers ? t("Изменить ответы", "Жауаптарды өзгерту") : t("Подобрать за 1 минуту", "1 минутта таңдау")}
            <ArrowRight size={18} aria-hidden />
          </Link>
          {answers && (
            <Link className="btn" href="/explore">
              {t("Мои варианты", "Менің нұсқаларым")}
            </Link>
          )}
          {items.length > 0 && (
            <Link className="btn ghost" href="/plan">
              {t("Мой план", "Жоспарым")} · {items.length}
            </Link>
          )}
        </div>
        <div className="chips">
          <span className="chip"><ShieldCheck size={14} aria-hidden />{t("Без регистрации и имени", "Тіркелусіз, атыңсыз")}</span>
          <span className="chip"><Smartphone size={14} aria-hidden />{t("Работает на простом телефоне", "Қарапайым телефонда жұмыс істейді")}</span>
          <span className="chip"><WifiOff size={14} aria-hidden />{t("Открывается без интернета после первого входа", "Алғашқы кіруден кейін интернетсіз ашылады")}</span>
        </div>
      </section>

      <section className="card tint stack">
        <h2>{t("Как это работает", "Бұл қалай жұмыс істейді")}</h2>
        <ol className="steps3">
          <li>
            <div>
              <h3>{t("Подбор", "Таңдау")}</h3>
              <p>{t("Интересы, класс, свободное время и что мешает начать. Объясняем, почему место подходит.", "Қызығушылық, сынып, бос уақыт және бастауға не кедергі. Орынның неге сәйкес келетінін түсіндіреміз.")}</p>
            </div>
          </li>
          <li>
            <div>
              <h3>{t("Мини-проба", "Шағын сынама")}</h3>
              <p>{t("15 минут дома: настоящая задача профессии. Результат можно показать специалисту.", "Үйде 15 минут: мамандықтың нақты міндеті. Нәтижені маманға көрсетуге болады.")}</p>
            </div>
          </li>
          <li>
            <div>
              <h3>{t("Реальный шаг", "Нақты қадам")}</h3>
              <p>{t("Готовое сообщение: письмо, звонок или WhatsApp. Напоминание проверить ответ через 3 дня.", "Дайын хабар: хат, қоңырау не WhatsApp. 3 күннен кейін жауапты тексеру туралы еске салғыш.")}</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="stack">
        <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <h2>{t("16 направлений", "16 бағыт")}</h2>
          <Link href="/explore" className="small" style={{ fontWeight: 700 }}>
            {t("Все места", "Барлық орындар")} ({opportunities.length}) →
          </Link>
        </div>
        <div className="grid four">
          {spheres.map((s) => (
            <Link key={s.id} className="tile" href={"/explore?s=" + s.id}>
              <span className="ic"><SphereIcon name={s.icon} /></span>
              <span>
                {s.name[i]}
                <small>{s.about[i]}</small>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid two">
        <Link href="/try" className="card stack" style={{ textDecoration: "none" }}>
          <p className="kicker">{t("Пробы", "Сынамалар")}</p>
          <h3>{t("Попробуй профессию прямо сейчас", "Мамандықты қазір байқап көр")}</h3>
          <p>{t("3 интерактивных симулятора с расчётами и 16 домашних мини-проб. Своя профессия тоже подойдёт.", "Есептеулері бар 3 интерактивті симулятор және 16 үй сынамасы. Өз мамандығың да болады.")}</p>
        </Link>
        <Link href="/paths" className="card stack" style={{ textDecoration: "none" }}>
          <p className="kicker">{t("Деньги и выбор", "Ақша және таңдау")}</p>
          <h3>{t("Зарплаты: Актобе, Астана, Алматы", "Жалақы: Ақтөбе, Астана, Алматы")}</h3>
          <p>{t("Официальная статистика по отраслям и аренда. Честное сравнение без давления: уехать тоже нормально.", "Салалар бойынша ресми статистика және жалға алу. Қысымсыз әділ салыстыру: кету де қалыпты.")}</p>
        </Link>
      </section>

      <section className="card dark stack">
        <h2>{t("Безопасность прежде всего", "Ең алдымен қауіпсіздік")}</h2>
        <p>
          {t(
            "Qadam не спрашивает имя, телефон, школу и геолокацию. На встречи с организациями ходи со взрослым и только в публичные места. Это не вакансии: мы проверили контакты по открытым источникам, но никто не обещал принять школьника.",
            "Qadam атыңды, телефоныңды, мектебіңді және геолокацияңды сұрамайды. Ұйымдармен кездесуге ересекпен бірге және тек қоғамдық орындарға бар. Бұл бос жұмыс орындары емес: байланыстарды ашық дереккөздерден тексердік, бірақ ешкім оқушыны қабылдауға уәде бермеген.",
          )}
        </p>
        <Link href="/about" className="link" style={{ color: "#fff" }}>
          {t("Как мы обращаемся с данными", "Деректермен қалай жұмыс істейміз")}
        </Link>
      </section>
    </div>
  );
}
