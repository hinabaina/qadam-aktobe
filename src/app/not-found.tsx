import Link from "next/link";

export default function Missing() {
  return (
    <div className="stack">
      <h1>404</h1>
      <p>Страница не найдена. Бет табылмады.</p>
      <Link href="/" className="btn">
        Qadam →
      </Link>
    </div>
  );
}
