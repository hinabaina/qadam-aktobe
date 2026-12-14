import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope/wght.css";
import "./style.css";
import { Shell } from "../ui/app";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "Qadam · Возможности Актобе для школьников",
  description:
    "Подбор местных возможностей по интересам, мини-пробы профессий и готовая заявка в организацию Актобе. Ақтөбедегі оқушыларға арналған мүмкіндіктер.",
  manifest: base + "/manifest.webmanifest",
  icons: { icon: base + "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#133532", width: "device-width", initialScale: 1 };

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

const sw = `if("serviceWorker" in navigator&&location.protocol==="https:")addEventListener("load",()=>navigator.serviceWorker.register("${base}/sw.js").catch(()=>{}))`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <meta httpEquiv="Content-Security-Policy" content={csp} />
        <meta name="referrer" content="no-referrer" />
      </head>
      <body>
        <Shell>{children}</Shell>
        <script dangerouslySetInnerHTML={{ __html: sw }} />
      </body>
    </html>
  );
}
