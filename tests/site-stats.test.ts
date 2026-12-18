import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeSiteStats, computeAlumni, DEFAULT_SITE_STATS, formatPercent } from "../src/lib/site-stats";

test("defaults match the published figures", () => {
  const s = sanitizeSiteStats(null);
  assert.equal(s.passRate, 98.4);
  assert.equal(s.alumniBaseline, 15200);
  assert.deepEqual(s.programRates.map((r) => r.rate), [97.8, 98.5, 99.5]);
});

test("sanitize rejects out-of-range and junk values", () => {
  const s = sanitizeSiteStats({ passRate: 140, alumniBaseline: -5, alumniSince: "nope", programRates: [{ code: "X", rate: 250 }, { rate: 5 }] });
  assert.equal(s.passRate, DEFAULT_SITE_STATS.passRate);
  assert.equal(s.alumniBaseline, DEFAULT_SITE_STATS.alumniBaseline);
  assert.equal(s.alumniSince, DEFAULT_SITE_STATS.alumniSince);
  assert.deepEqual(s.programRates, [{ code: "X", name: "X", rate: 0 }]);
});

test("alumni = baseline + certificates since reference date", () => {
  assert.equal(computeAlumni(15200, 37), 15237);
  assert.equal(computeAlumni(15200, -3), 15200);
  assert.equal(formatPercent(98.4), "98,4%");
});
