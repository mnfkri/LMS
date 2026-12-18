import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeSiteContent, DEFAULT_SITE_CONTENT, LIMITS } from "../src/lib/site-content";

test("defaults carry the source site's counts", () => {
  const c = sanitizeSiteContent(null);
  assert.equal(c.testimonials.length, 5);
  assert.equal(c.faqs.length, 6);
  assert.equal(c.clients.length, 8);
  assert.equal(c.careerPaths.length, 5);
});

test("sanitize drops incomplete rows, clamps rating and lengths, keeps explicit empty lists", () => {
  const c = sanitizeSiteContent({
    testimonials: [{ name: "A", content: "ok", rating: 99 }, { name: "", content: "x" }, { name: "B", content: "" }],
    faqs: [{ q: "q", a: "a".repeat(5000) }],
    clients: [],
    careerPaths: [{ title: "T", id: "<script>", courseSlug: "a b/../c", steps: Array(30).fill("s") }],
  });
  assert.equal(c.testimonials.length, 1);
  assert.equal(c.testimonials[0].rating, 5);
  assert.equal(c.faqs[0].a.length, 1200);
  assert.deepEqual(c.clients, []);
  assert.equal(c.careerPaths[0].id, "script");
  assert.equal(c.careerPaths[0].courseSlug, "abc");
  assert.equal(c.careerPaths[0].steps.length, LIMITS.listItems);
});

test("missing section falls back to default, junk input is safe", () => {
  assert.deepEqual(sanitizeSiteContent({ faqs: "x" }).faqs, DEFAULT_SITE_CONTENT.faqs);
  assert.doesNotThrow(() => sanitizeSiteContent([1, 2, 3]));
});
