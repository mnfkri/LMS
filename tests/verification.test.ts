import test from "node:test";
import assert from "node:assert/strict";
import { sniffFileType, addMonths, addDays, REQUIRED_DOCS } from "../src/lib/verification";

test("sniffFileType recognises PDF/JPEG/PNG by magic bytes only", () => {
  assert.equal(sniffFileType(Buffer.from("%PDF-1.7 xx"))?.ext, "pdf");
  assert.equal(sniffFileType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0]))?.ext, "jpg");
  assert.equal(sniffFileType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))?.ext, "png");
  assert.equal(sniffFileType(Buffer.from("<html><script>alert(1)</script>")), null);
  assert.equal(sniffFileType(Buffer.from("MZ\x90\x00 exe")), null);
});

test("date helpers and required documents", () => {
  assert.equal(addDays(new Date("2026-01-01T00:00:00Z"), 30).toISOString(), "2026-01-31T00:00:00.000Z");
  assert.equal(addMonths(new Date("2026-01-15T00:00:00Z"), 12).getUTCFullYear(), 2027);
  assert.deepEqual([...REQUIRED_DOCS.MAHASISWA], ["TRANSKRIP_KTM", "KRS"]);
  assert.deepEqual([...REQUIRED_DOCS.DOSEN], ["SURAT_MENGAJAR"]);
});
