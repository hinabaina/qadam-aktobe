"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowUpRight,
  Banknote,
  Check,
  Copy,
  MonitorCog,
  Truck,
  X,
} from "lucide-react";
import {
  langFn,
  type Lang,
  type Result,
  type Role,
  type Scene,
} from "../logic/mission.ts";
export async function rpc(cmd: Record<string, unknown>): Promise<Result> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12500);
  try {
    const res = await fetch("/api/qadam", {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: { "content-type": "application/json", "x-qadam": "1" },
      body: JSON.stringify(cmd),
      signal: controller.signal,
    });
    const body = await res.json();
    return res.ok ? body : { error: body.error || "server" };
  } catch {
    return { error: "network" };
  } finally {
    window.clearTimeout(timer);
  }
}
export const message = (s: string, l: Lang) => {
  const t = langFn(l);
  const data: Record<string, string> = {
    conflict: t(
      "Маршрут уже изменился. Обнови страницу, чтобы увидеть новую версию.",
      "Бағыт өзгерді. Соңғы нұсқаны көру үшін бетті жаңарт.",
    ),
    code: t(
      "Ключ не подошёл или срок профиля истёк.",
      "Кілт сәйкес емес немесе профильдің мерзімі өткен.",
    ),
    slow: t(
      "Слишком много запросов. Повтори через минуту.",
      "Сұрау тым көп. Бір минуттан кейін қайтала.",
    ),
    link: t(
      "Ссылка уже использована, отозвана или устарела. Попросите новую.",
      "Сілтеме қолданылған, жойылған немесе мерзімі өткен. Жаңасын сұраңыз.",
    ),
    self: t(
      "Пусть другой человек откроет ссылку на своём устройстве. Для самостоятельной проверки есть деморежим.",
      "Сілтемені басқа адам өз құрылғысында ашсын. Өзің қарап шығу үшін демо режимі бар.",
    ),
    network: t(
      "Связь прервалась. Проверь интернет и повтори попытку.",
      "Байланыс үзілді. Интернетті тексеріп, қайтала.",
    ),
    pin: t(
      "Для записи нужен верный PIN наблюдателя.",
      "Сақтау үшін бақылаушының дұрыс PIN коды қажет.",
    ),
    duplicate: t("Анкета уже записана.", "Сауалнама сақталған."),
    login: t(
      "Сессия истекла. Обнови страницу или войди по ключу.",
      "Сеанс аяқталды. Бетті жаңарт немесе кілтпен кір.",
    ),
  };
  return (
    data[s] ||
    t(
      "Не удалось сохранить. Проверь данные и попробуй снова.",
      "Сақтау мүмкін болмады. Деректерді тексеріп, қайтала.",
    )
  );
};
function getLang(): Lang {
  try {
    return localStorage.getItem("qadam.locale") === "kk" ? "kk" : "ru";
  } catch {
    return "ru";
  }
}
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  return () => window.removeEventListener("storage", fn);
}
export function useLang() {
  const pref = useSyncExternalStore(subscribe, getLang, () => "ru" as const);
  const [session, choose] = useState<Lang | null>(null);
  const lang = session ?? pref;
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const set = (s: Lang) => {
    choose(s);
    try {
      localStorage.setItem("qadam.locale", s);
    } catch {}
  };
  return { lang, t: langFn(lang), set };
}
export type Locale = ReturnType<typeof useLang>;
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <a className="logo" href={href} aria-label="Qadam">
      <svg width="35" height="35" aria-hidden viewBox="0 0 40 40">
        <rect width="40" height="40" rx="10" fill="#143735" />
        <path d="M6 31V21h9V12h9V5h10v11h-9v9h-9v6Z" fill="#bce967" />
        <circle cx="30" cy="30" r="4.5" fill="#ff7240" />
      </svg>
      Qadam
    </a>
  );
}
export function LangSelect({ loc }: { loc: Locale }) {
  return (
    <div className="locales" role="group" aria-label={loc.t("Язык", "Тіл")}>
      {(["ru", "kk"] as const).map((k) => (
        <button
          lang={k}
          key={k}
          onClick={() => loc.set(k)}
          aria-pressed={loc.lang === k}
        >
          {k === "ru" ? "РУС" : "ҚАЗ"}
        </button>
      ))}
    </div>
  );
}
export function Icon({ role, size = 20 }: { role: Role; size?: number }) {
  const Type =
    role === "cargo" ? Truck : role === "studio" ? MonitorCog : Banknote;
  return <Type size={size} aria-hidden />;
}
export function Modal({
  title,
  loc,
  close,
  children,
}: {
  title: string;
  loc: Locale;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog aria-labelledby="modal-title" ref={ref} onCancel={close}>
      <div className="row space heading">
        <h2 id="modal-title">{title}</h2>
        <button
          className="icon-btn"
          aria-label={loc.t("Закрыть", "Жабу")}
          onClick={close}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function CopyButton({
  value,
  loc,
  label,
}: {
  value: string;
  loc: Locale;
  label?: string;
}) {
  const [changed, switchTo] = useState("");
  const [manual, nonsecure] = useState(false);
  const { t } = loc;
  return (
    <>
      <button
        className="btn outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            switchTo(value);
            setTimeout(() => switchTo(""), 2000);
          } catch {
            nonsecure(true);
          }
        }}
      >
        {changed === value ? (
          <>
            <Check size={17} />
            {t("Скопировано", "Көшірілді")}
          </>
        ) : (
          <>
            <Copy size={17} />
            {label || t("Копировать", "Көшіру")}
          </>
        )}
      </button>
      {manual && (
        <label className="column manual">
          {t("Выдели и скопируй вручную", "Белгілеп, өзің көшір")}
          <textarea
            readOnly
            value={value}
            rows={3}
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
      )}
    </>
  );
}
export function Source({ scene, loc }: { scene: Scene; loc: Locale }) {
  const { t } = loc;
  return (
    <div className="row compact wrapline">
      <a href={scene.org.url} target="_blank" rel="nofollow noreferrer">
        {t("Проверить источник", "Дереккөзді тексеру")}
        <ArrowUpRight size={15} />
      </a>
      {scene.org.proof && (
        <a href={scene.org.proof} target="_blank" rel="nofollow noreferrer">
          {t("Общая почта", "Ортақ пошта")}
          <ArrowUpRight size={15} />
        </a>
      )}
    </div>
  );
}
export function Receipt({ scene, loc }: { scene: Scene; loc: Locale }) {
  return (
    <section className={"receipt " + scene.role}>
      <div className="row space">
        <span className="eyebrow">
          <Icon role={scene.role} size={18} />
          {scene.named}
        </span>
        <span className="stamp">{loc.t("Учебная проба", "Оқу сынамасы")}</span>
      </div>
      <h2>{scene.title}</h2>
      <div className="values">
        {scene.stats.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <p>{scene.proof}</p>
    </section>
  );
}

export const barriers = ({ t }: Locale) => [
  t("Не знаю, кому написать", "Кімге жазарымды білмеймін"),
  t("Боюсь ошибиться", "Қателесуден қорқамын"),
  t("Мало времени", "Уақыт аз"),
];
