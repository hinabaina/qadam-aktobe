import type { Metadata } from "next";
import "@fontsource-variable/manrope/wght.css";
import "./style.css";
export const metadata: Metadata = {
  title: "Qadam · Профпробы в Актобе",
  description:
    "Три короткие смены, вопрос местному специалисту и личный маршрут на неделю. Ақтөбедегі кәсіби сынамалар.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
