import test from "node:test";
import assert from "node:assert/strict";
import { eligibleTiers, activeVerification, tierRequirement } from "../src/lib/eligibility";

const tiers = [
  { key: "mahasiswa", label: "Mahasiswa", price: 1, note: "" },
  { key: "dosen", label: "Dosen", price: 2, note: "" },
  { key: "pelatihanOnly", label: "Pelatihan", price: 3, note: "" },
  { key: "reguler", label: "Reguler", price: 4, note: "" },
];
const future = new Date(Date.now() + 86400000);
const past = new Date(Date.now() - 86400000);

test("anonymous / unverified users only get public tiers", () => {
  assert.deepEqual(eligibleTiers(tiers, null).map((t) => t.key), ["pelatihanOnly", "reguler"]);
  assert.deepEqual(eligibleTiers(tiers, { verifiedType: null, verifiedUntil: null }).map((t) => t.key), ["pelatihanOnly", "reguler"]);
});

test("verified mahasiswa gets own promo tier only", () => {
  const u = { verifiedType: "MAHASISWA", verifiedUntil: future };
  assert.deepEqual(eligibleTiers(tiers, u).map((t) => t.key), ["mahasiswa", "pelatihanOnly", "reguler"]);
});

test("verified dosen gets dosen tier only", () => {
  const u = { verifiedType: "DOSEN", verifiedUntil: future };
  assert.deepEqual(eligibleTiers(tiers, u).map((t) => t.key), ["dosen", "pelatihanOnly", "reguler"]);
});

test("expired or expiry-less verification grants nothing", () => {
  assert.equal(activeVerification({ verifiedType: "DOSEN", verifiedUntil: past }), null);
  assert.equal(activeVerification({ verifiedType: "DOSEN", verifiedUntil: null }), null);
});

test("explicit requires overrides key", () => {
  assert.equal(tierRequirement({ key: "x", requires: "DOSEN" }), "DOSEN");
  assert.equal(tierRequirement({ key: "reguler" }), null);
});
