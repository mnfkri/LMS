import { test } from "node:test";
import assert from "node:assert/strict";
import { computeCourseProgression } from "../src/lib/progression";
import { toVideoEmbedUrl, toPptEmbedUrl, toExcelEmbedUrl, safeHttpsUrl } from "../src/lib/embeds";
import { parsePricingTiers, formatRupiah, slugify } from "../src/lib/format";
import { generateCertificateNo } from "../src/lib/certificate-no";

const mods = [
  { id: "m1", order: 1, title: "M1", lessons: [{ id: "a", order: 1, title: "A" }, { id: "b", order: 2, title: "B" }] },
  { id: "m2", order: 2, title: "M2", lessons: [{ id: "c", order: 1, title: "C" }] },
];

test("progression: only the first lesson is open initially", () => {
  const p = computeCourseProgression(mods, new Set());
  assert.deepEqual(p.unlockedLessonIds, ["a"]);
  assert.equal(p.finalQuizUnlocked, false);
});

test("progression: completing a lesson unlocks the next, across modules", () => {
  const p = computeCourseProgression(mods, new Set(["a", "b"]));
  assert.deepEqual(p.unlockedLessonIds, ["a", "b", "c"]);
  assert.equal(p.overallProgressPct, 67);
});

test("progression: 100% unlocks final quiz; staff bypass unlocks everything", () => {
  assert.equal(computeCourseProgression(mods, new Set(["a", "b", "c"])).finalQuizUnlocked, true);
  const staff = computeCourseProgression(mods, new Set(), undefined, true);
  assert.equal(staff.unlockedLessonIds.length, 3);
});

test("embeds: known hosts convert, unknown hosts and non-https are rejected", () => {
  assert.equal(
    toVideoEmbedUrl("https://youtu.be/dQw4w9WgXcQ"),
    "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1"
  );
  assert.equal(toVideoEmbedUrl("https://evil.example.com/page"), null);
  assert.equal(toVideoEmbedUrl("http://youtu.be/dQw4w9WgXcQ"), null);
  assert.equal(toPptEmbedUrl("javascript:alert(1)"), null);
  assert.equal(toExcelEmbedUrl("https://evil.example.com/x"), null);
  assert.match(toPptEmbedUrl("https://cdn.example.com/a.pptx") ?? "", /view\.officeapps\.live\.com/);
  assert.equal(safeHttpsUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpsUrl("https://example.com/a"), "https://example.com/a");
});

test("pricing tiers: invalid JSON/prices are sanitized", () => {
  const t = parsePricingTiers('[{"key":"a","label":"A","price":-5},{"key":"b","price":"x"},{"label":"no key","price":1}]', 100);
  assert.equal(t.length, 1);
  assert.equal(t[0].price, 0);
  assert.equal(parsePricingTiers("not json", 250)[0].price, 250);
});

test("format helpers", () => {
  assert.equal(formatRupiah(0), "Gratis");
  assert.equal(slugify("Analisis Fundamental 101!"), "analisis-fundamental-101");
});

test("certificate numbers are unique-looking and not sequential", () => {
  const set = new Set(Array.from({ length: 500 }, generateCertificateNo));
  assert.equal(set.size, 500);
  for (const n of set) assert.match(n, /^ABS-\d{4}-[A-HJ-NP-Z2-9]{8}$/);
});
