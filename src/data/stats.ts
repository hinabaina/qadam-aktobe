import type { Pair, Sector } from "./spheres.ts";

/**
 * Average monthly nominal wage per employee, tenge, Q3 2026 (July–September),
 * Bureau of National Statistics of Kazakhstan, published 09.12.2026.
 * Excludes small businesses. Education is seasonally low in Q3 (summer holidays).
 */
export const wageSource = {
  period: ["III квартал 2026, опубликовано 09.12.2026", "2026 жылғы III тоқсан, 09.12.2026 жарияланды"] as Pair,
  page: "https://stat.gov.kz/ru/industries/labor-and-income/stat-wags/publications/522881/",
  tables: "https://stat.gov.kz/api/iblock/element/522767/file/ru/",
};

export type Cities = { aktobe: number; astana: number; almaty: number; kz: number };

export const wageOverall: Cities = { aktobe: 442010, astana: 605243, almaty: 578275, kz: 463834 };

export const wages: Record<Sector, { name: Pair; w: Cities }> = {
  education: { name: ["Образование", "Білім беру"], w: { aktobe: 321910, astana: 440211, almaty: 367606, kz: 306979 } },
  health: { name: ["Здравоохранение и соцуслуги", "Денсаулық сақтау және әлеуметтік қызмет"], w: { aktobe: 326313, astana: 436381, almaty: 379110, kz: 345170 } },
  ict: { name: ["Информация и связь", "Ақпарат және байланыс"], w: { aktobe: 425447, astana: 927300, almaty: 962433, kz: 844985 } },
  mining: { name: ["Горнодобывающая промышленность", "Тау-кен өнеркәсібі"], w: { aktobe: 748820, astana: 1109441, almaty: 740157, kz: 995297 } },
  manufacturing: { name: ["Обрабатывающая промышленность", "Өңдеу өнеркәсібі"], w: { aktobe: 572221, astana: 676253, almaty: 581213, kz: 599500 } },
  construction: { name: ["Строительство", "Құрылыс"], w: { aktobe: 625489, astana: 648552, almaty: 672988, kz: 597396 } },
  transport: { name: ["Транспорт и складирование", "Көлік және қоймалау"], w: { aktobe: 645650, astana: 801040, almaty: 696321, kz: 651051 } },
  finance: { name: ["Финансы и страхование", "Қаржы және сақтандыру"], w: { aktobe: 615919, astana: 1163909, almaty: 1152047, kz: 974773 } },
  agriculture: { name: ["Сельское хозяйство", "Ауыл шаруашылығы"], w: { aktobe: 339180, astana: 391793, almaty: 451756, kz: 403738 } },
  public_admin: { name: ["Госуправление", "Мемлекеттік басқару"], w: { aktobe: 363692, astana: 569470, almaty: 408778, kz: 377231 } },
  professional: { name: ["Профессиональная и научная деятельность", "Кәсіби және ғылыми қызмет"], w: { aktobe: 558749, astana: 948164, almaty: 759476, kz: 681133 } },
  arts: { name: ["Искусство, развлечения, отдых", "Өнер, ойын-сауық, демалыс"], w: { aktobe: 243335, astana: 514605, almaty: 443833, kz: 322271 } },
  trade: { name: ["Торговля", "Сауда"], w: { aktobe: 343899, astana: 505665, almaty: 583577, kz: 461019 } },
  hospitality: { name: ["Гостиницы и общепит", "Қонақүй және қоғамдық тамақтану"], w: { aktobe: 277631, astana: 436469, almaty: 354866, kz: 389411 } },
};

/** Median asking rent for a one-room flat, November 2026, NUR.KZ citing Krisha.kz (30.11.2026). */
export const rent = {
  aktobe: 135000,
  astana: 230000,
  almaty: 220000,
  period: ["ноябрь 2026, медиана объявлений", "2026 жылғы қараша, хабарландырулар медианасы"] as Pair,
  source: "https://www.nur.kz/nurfin/economy/2462515-arenda-kvartir-podeshevela-v-kazahstane/",
};

export const facts = [
  {
    value: "−3 502",
    text: [
      "сальдо миграции Актюбинской области за январь–сентябрь 2026 (год назад −2 716)",
      "Ақтөбе облысының 2026 жылғы қаңтар–қыркүйектегі көші-қон сальдосы (бір жыл бұрын −2 716)",
    ] as Pair,
    source: "https://stat.gov.kz/ru/region/aktobe/",
  },
  {
    value: "6,6%",
    text: [
      "молодёжи 15–34 лет в области не работают и не учатся (2025; по Казахстану 6,0%)",
      "облыстағы 15–34 жастағы жастар жұмыс істемейді және оқымайды (2025; ҚР бойынша 6,0%)",
    ] as Pair,
    source: "https://stat.gov.kz/api/iblock/element/5834/file/ru/",
  },
  {
    value: "606 037",
    text: ["жителей в городе Актобе на 1 октября 2026", "2026 жылғы 1 қазандағы Ақтөбе қаласының тұрғындары"] as Pair,
    source: "https://stat.gov.kz/api/iblock/element/341323/file/ru/",
  },
];

export const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₸";

/** What remains after renting a one-room flat; a rough, honest comparison, not a forecast. */
export function afterRent(sector: Sector) {
  const w = wages[sector].w;
  return {
    aktobe: w.aktobe - rent.aktobe,
    astana: w.astana - rent.astana,
    almaty: w.almaty - rent.almaty,
  };
}
