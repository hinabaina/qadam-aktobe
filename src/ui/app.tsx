"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  Briefcase, Building, Compass, Drama, Factory, GraduationCap, Heart, House, Laptop, Leaf,
  ListChecks, Map, Mic, Palette, Scale, Sparkles, Stethoscope, Trophy, Truck, Wheat,
} from "lucide-react";
import { empty, load, type State } from "../logic/plan.ts";
import type { Lang } from "../logic/mission.ts";

const KEY = "qadam.v3";
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

let cache: { raw: string | null; state: State } | null = null;
const listeners = new Set<() => void>();
function read(): State {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage blocked by browser settings: keep working in memory for this visit.
    return cache?.state ?? server;
  }
  if (!cache || cache.raw !== raw) cache = { raw, state: load(raw) };
  return cache.state;
}
const server = empty();
function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    removeEventListener("storage", onStorage);
  };
}

/** Saves state on this device only. Private mode or a full disk keeps working in memory. */
export function update(fn: (s: State) => State) {
  const next = fn(read());
  const raw = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, raw);
    cache = { raw, state: next };
  } catch {
    // Storage full or blocked: keep the new state in memory so the page still works.
    cache = { raw: cache?.raw ?? null, state: next };
  }
  listeners.forEach((l) => l());
}

const noop = () => () => {};
/** False during the first (static HTML) render, true once the browser state is readable. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function useApp() {
  return useSyncExternalStore(subscribe, read, () => server);
}

export function useT() {
  const { lang } = useApp();
  useEffect(() => {
    document.documentElement.lang = lang === "kk" ? "kk" : "ru";
  }, [lang]);
  return { lang, t: (ru: string, kk: string) => (lang === "ru" ? ru : kk), i: lang === "ru" ? 0 : 1 } as const;
}

export function download(name: string, text: string, type = "text/calendar") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const absolute = (path: string) => location.origin + BASE + path;

const icons: Record<string, typeof Laptop> = {
  laptop: Laptop, factory: Factory, stethoscope: Stethoscope, graduation: GraduationCap,
  leaf: Leaf, palette: Palette, mic: Mic, theater: Drama, briefcase: Briefcase, truck: Truck,
  scale: Scale, trophy: Trophy, wheat: Wheat, heart: Heart, building: Building, map: Map,
};
export function SphereIcon({ name, size = 20 }: { name: string; size?: number }) {
  const I = icons[name] ?? Sparkles;
  return <I size={size} aria-hidden />;
}

export function LangToggle() {
  const { lang } = useApp();
  const set = (l: Lang) => update((s) => ({ ...s, lang: l }));
  return (
    <div className="lang" role="group" aria-label="Язык / Тіл">
      <button aria-pressed={lang === "ru"} onClick={() => set("ru")}>РУС</button>
      <button aria-pressed={lang === "kk"} onClick={() => set("kk")}>ҚАЗ</button>
    </div>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Qadam">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#133532" />
        <path d="M8 22h6v-6h6v-6h6" stroke="#c1ef77" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Qadam</span>
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const path = usePathname();
  const { items } = useApp();
  const nav = [
    { href: "/", label: t("Главная", "Басты"), icon: House },
    { href: "/explore", label: t("Возможности", "Мүмкіндіктер"), icon: Compass },
    { href: "/try", label: t("Пробы", "Сынамалар"), icon: Sparkles },
    { href: "/plan", label: t("Мой план", "Жоспарым"), icon: ListChecks },
  ];
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <a className="skip" href="#main">{t("К содержанию", "Мазмұнға өту")}</a>
      <header className="top">
        <div className="wrap row">
          <Logo />
          <nav className="desk" aria-label={t("Разделы", "Бөлімдер")}>
            {nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
            <Link href="/paths" aria-current={active("/paths") ? "page" : undefined}>
              {t("Зарплаты", "Жалақы")}
            </Link>
          </nav>
          <LangToggle />
        </div>
      </header>
      <main id="main" className="wrap">{children}</main>
      <footer className="foot wrap">
        <div>
          <strong>Qadam · Ақтөбе</strong>
          <p>{t("Без регистрации. Ответы хранятся только на этом устройстве.", "Тіркелусіз. Жауаптар тек осы құрылғыда сақталады.")}</p>
        </div>
        <nav aria-label={t("Ещё", "Тағы")}>
          <Link href="/paths">{t("Зарплаты: остаться или уехать", "Жалақы: қалу ма, кету ме")}</Link>
          <Link href="/orgs">{t("Для организаций", "Ұйымдарға")}</Link>
          <Link href="/about">{t("О проекте и данных", "Жоба және деректер туралы")}</Link>
          <Link href="/test">{t("Для наблюдателя теста", "Тест бақылаушысына")}</Link>
        </nav>
      </footer>
      <nav className="tabs" aria-label={t("Навигация", "Навигация")}>
        {nav.map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}>
            <n.icon size={20} aria-hidden />
            <span>{n.label}</span>
            {n.href === "/plan" && items.length > 0 && <b className="dot">{items.length}</b>}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function Back({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="back">
      ← {children}
    </Link>
  );
}
