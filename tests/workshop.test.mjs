import test from "node:test";
import assert from "node:assert/strict";
import { restore, fields, briefs } from "../src/app/workshop/model.ts";
test("field links open their brief while retaining other work", () => {
  const raw = JSON.stringify({
    field: "custom",
    ready: true,
    entries: { custom: { profession: "Editor", answers: ["a", "b", "c"] } },
  });
  assert.equal(restore(raw, null).ready, true);
  const next = restore(raw, "design");
  assert.equal(next.field, "design");
  assert.equal(next.ready, false);
  assert.equal(next.entries.custom.profession, "Editor");
});
test("damaged and incomplete drafts reopen in the editor", () => {
  assert.equal(restore("{", "invalid").field, "teaching");
  for (const answers of [[], [" ", "b", "c"], [{}, 2, null]]) {
    assert.equal(
      restore(
        JSON.stringify({
          field: "design",
          ready: true,
          entries: { design: { answers } },
        }),
        null,
      ).ready,
      false,
    );
  }
});
test("each field has bilingual artifact prompts and a mentor question", () => {
  for (const field of fields) {
    const b = briefs[field];
    assert.equal(b.prompts.length, 3);
    for (const pair of [b.artifact, b.task, b.question, b.mentor, ...b.prompts])
      assert.ok(pair.length === 2 && pair.every((s) => s.trim()));
  }
});
