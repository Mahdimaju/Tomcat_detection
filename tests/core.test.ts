import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CENTER, PUSKESMAS_BANJARMASIN } from "../lib/banjarmasin.ts";
import {
  computeZoneSummaries,
  fuzzCoordinates,
  haversineDistanceKm,
  inferKecamatan,
  isInBanjarmasin,
  sortNearestPuskesmas,
} from "../lib/geo.ts";
import {
  checkRateLimit,
  createAdminSessionToken,
  resetRateLimitsForTests,
  stripJpegExif,
  verifyAdminSessionToken,
} from "../lib/security.ts";
import { escapeCsvCell, reportsToGeoJson } from "../lib/export-utils.ts";
import type { PublicReport } from "../lib/types.ts";

test("18 Puskesmas Banjarmasin dataset lengkap dan valid", () => {
  assert.equal(PUSKESMAS_BANJARMASIN.length, 18);
  for (const p of PUSKESMAS_BANJARMASIN) {
    assert.ok(isInBanjarmasin(p.lat, p.lng), `${p.name} harus dalam wilayah Banjarmasin`);
  }
});

test("fuzzCoordinates menggeser titik dalam radius 50-100m", () => {
  for (let i = 0; i < 30; i++) {
    const fuzzed = fuzzCoordinates(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng, 50, 100);
    const meters =
      haversineDistanceKm(
        DEFAULT_CENTER.lat,
        DEFAULT_CENTER.lng,
        fuzzed.lat,
        fuzzed.lng
      ) * 1000;
    assert.ok(meters >= 40 && meters <= 115, `Jarak fuzz di luar rentang: ${meters}m`);
  }
});

test("sortNearestPuskesmas mengurutkan jarak menaik dari Siring", () => {
  const nearest = sortNearestPuskesmas(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng, 5);
  assert.equal(nearest.length, 5);
  for (let i = 1; i < nearest.length; i++) {
    assert.ok((nearest[i - 1].distance_km ?? 0) <= (nearest[i].distance_km ?? 0));
  }
  assert.equal(inferKecamatan(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng), "Banjarmasin Tengah");
});

test("rate limiter membatasi 3 laporan per jam", () => {
  resetRateLimitsForTests();
  assert.equal(checkRateLimit("reports", "u1", 3, 3_600_000).allowed, true);
  assert.equal(checkRateLimit("reports", "u1", 3, 3_600_000).allowed, true);
  assert.equal(checkRateLimit("reports", "u1", 3, 3_600_000).allowed, true);
  assert.equal(checkRateLimit("reports", "u1", 3, 3_600_000).allowed, false);
});

test("stripJpegExif menghapus segmen APP1 EXIF dari buffer JPEG", () => {
  const soi = Buffer.from([0xff, 0xd8]);
  const app1Payload = Buffer.from("Exif\0\0GPSDATA");
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(app1Payload.length + 2, 0);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), app1Len, app1Payload]);
  const sosAndEoi = Buffer.from([0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9]);
  const cleaned = stripJpegExif(Buffer.concat([soi, app1, sosAndEoi]));
  assert.equal(cleaned.includes(Buffer.from("GPSDATA")), false);
  assert.equal(cleaned[0], 0xff);
  assert.equal(cleaned[1], 0xd8);
});

test("admin token HMAC valid dan menolak manipulasi", () => {
  const token = createAdminSessionToken();
  assert.equal(verifyAdminSessionToken(token), true);
  assert.equal(verifyAdminSessionToken(`${token}x`), false);
});

test("computeZoneSummaries dan escapeCsvCell mencegah formula injection", () => {
  const sample: PublicReport[] = [
    {
      id: "1",
      lat: -3.3186,
      lng: 114.5944,
      kecamatan: "Banjarmasin Tengah",
      kelurahan: "Siring",
      category: "skin_contact",
      place_type: "public_space",
      description: "Test",
      photo_url: null,
      ai_is_tomcat: true,
      ai_confidence: 0.9,
      status: "verified",
      created_at: new Date().toISOString(),
      verified_at: new Date().toISOString(),
    },
  ];
  const zones = computeZoneSummaries(sample);
  const tengah = zones.find((z) => z.kecamatan === "Banjarmasin Tengah");
  const utara = zones.find((z) => z.kecamatan === "Banjarmasin Utara");
  assert.equal(tengah?.level, "rawan");
  assert.equal(utara?.level, "aman");
  assert.equal(escapeCsvCell("=CMD()"), "'=CMD()");
  const geo = reportsToGeoJson(sample);
  assert.equal(geo.type, "FeatureCollection");
  assert.deepEqual(geo.features[0]?.geometry.coordinates, [114.5944, -3.3186]);
});
