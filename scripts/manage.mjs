import { open, prune } from "../src/logic/db.ts";
const db = open();
prune(db);
if (process.argv[2] === "report") {
  const rows = db
    .prepare("SELECT round,lang,before,after,tasks,score FROM survey")
    .all();
  console.log(
    "Анонимные записи наблюдателя, не проверены. Для выводов сверить с журналом наблюдателя.",
  );
  console.table(rows);
  console.table(
    db
      .prepare(
        "SELECT round,count(*) total,sum(before) named_before,sum(after) named_after,round(avg(score),1) mean_SUS FROM survey GROUP BY round",
      )
      .all(),
  );
  console.table(db.prepare("SELECT role,reason,count FROM report").all());
  console.log("Жалобы: 0 = контакт, 1 = небезопасный ответ, 2 = ошибка.");
} else
  console.log(
    "Qadam SQLite OK · schema",
    db.prepare("PRAGMA user_version").get().user_version,
  );
db.close();
