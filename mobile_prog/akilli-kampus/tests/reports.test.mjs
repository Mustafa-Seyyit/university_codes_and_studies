import assert from 'node:assert/strict';
import test from 'node:test';
import { readLegacy } from '../src/data/legacy.mjs';
import { isMediaPath, oldMediaPath } from '../src/data/media-paths.mjs';
import {
  defaultReport, distanceMeters, mapUrl, normalize, parseCoordinateText, regionFor, searchBounds, searchTerms,
  shareText, suggestCategory, toCoordinates, validateReport,
} from '../src/domain/reports.mjs';

const campus = { latitude: 41.2, longitude: 32.65, accuracy: 12 };
const complete = { ...defaultReport, title: '  Işık arızası ', description: ' Lambalar sönük.', coordinates: campus };

test('normalizes Turkish and ASCII spelling consistently and limits search terms', () => {
  assert.equal(normalize('IŞIK / İNTERNET, ÇÖP!'), 'isik internet cop');
  assert.equal(normalize('ışık, internet, cop'), 'isik internet cop');
  assert.deepEqual(searchTerms('Kaldırım  \t  ÇUKUR'), ['kaldirim', 'cukur']);
  assert.equal(searchTerms('a b c d e f g h i j').length, 8);
});

test('suggests categories for Turkish text, and abstains on ties or scattered fragments', () => {
  assert.equal(suggestCategory('Kütüphanede Wi-Fi bağlantısı', ''), 'internet');
  assert.equal(suggestCategory('Aydınlatması çalışmıyor', 'Koridor karanlık.'), 'electrical');
  assert.equal(suggestCategory('Çöp kutuları', 'Temizlenmesi gerekiyor.'), 'cleaning');
  assert.equal(suggestCategory('Priz ve modem', ''), null);
  assert.equal(suggestCategory('Sıradan bir not', 'Masaj'), null);
});

test('validates and trims new report metadata, photos, and boundary coordinates', () => {
  const { clean, errors } = validateReport(complete, 4);
  assert.deepEqual(errors, {});
  assert.equal(clean.title, 'Işık arızası');
  assert.deepEqual(clean.coordinates, campus);
  assert.deepEqual(Object.keys(validateReport({
    ...defaultReport, title: ' ', description: 'x'.repeat(2001), category: 'invalid',
    priority: '3', address: 'a'.repeat(251), coordinates: { latitude: 91, longitude: 0 },
  }, 5).errors), ['title', 'description', 'category', 'priority', 'address', 'coordinates', 'photos']);
  assert.ok(validateReport(complete, 0).errors.photos);
  assert.deepEqual(toCoordinates({ latitude: -90, longitude: 180, accuracy: -1 }),
    { latitude: -90, longitude: 180, accuracy: null });
  assert.equal(toCoordinates({ latitude: '41', longitude: 32 }), null);
  assert.equal(toCoordinates({ latitude: 41, longitude: Infinity }), null);
});

test('lets migrated reports keep absent data without permitting removal of complete evidence', () => {
  const original = { ...complete, title: 'x'.repeat(130), description: '', coordinates: null, photos: [] };
  assert.deepEqual(validateReport(original, 0, { original }).errors, {});
  assert.ok(validateReport({ ...original, coordinates: { latitude: 91, longitude: 0 } }, 0, { original }).errors.coordinates);
  const current = { ...complete, photos: ['bildirimler/123.jpg'] };
  assert.ok(validateReport({ ...current, coordinates: null }, 0, { original: current }).errors.photos);
  assert.ok(validateReport({ ...current, coordinates: null }, 1, { original: current }).errors.coordinates);
});

test('parses Turkish decimal commas, negative coordinates and rejects non-decimal formats', () => {
  assert.equal(parseCoordinateText(' -32,65 '), -32.65);
  assert.equal(parseCoordinateText('41.200'), 41.2);
  assert.equal(parseCoordinateText('0'), 0);
  ['Infinity', '0x1', 'a', ' ', '23,4.5', '1e2'].forEach(value => assert.ok(Number.isNaN(parseCoordinateText(value))));
});

test('calculates distances and correctly handles polar and antimeridian search bounds', () => {
  assert.equal(distanceMeters(campus, campus), 0);
  assert.ok(distanceMeters(campus, { ...campus, latitude: 41.201 }) > 110);
  const from = { latitude: 0, longitude: 179.9998 };
  const to = { latitude: 0, longitude: -179.9998 };
  assert.ok(distanceMeters(from, to) < 50);
  const bounds = searchBounds(from, 150);
  assert.ok(bounds.west > bounds.east);
  assert.ok(to.longitude <= bounds.east);
  assert.deepEqual({ ...searchBounds({ latitude: 90, longitude: 150 }, 150), south: 0 },
    { south: 0, north: 90, west: -180, east: 180 });
});

test('frames empty and single-point maps and chooses the shorter interval across the antimeridian', () => {
  assert.equal(regionFor([]), null);
  const local = regionFor([campus, { latitude: null, longitude: 0 }]);
  assert.ok(Math.abs(local.longitude - campus.longitude) < 1e-10);
  assert.equal(local.latitudeDelta, 0.007);
  const broad = regionFor([{ latitude: 40, longitude: 179 }, { latitude: 42, longitude: -179 }]);
  assert.equal(Math.abs(broad.longitude), 180);
  assert.equal(broad.latitude, 41);
  assert.ok(broad.longitudeDelta < 3);
});

test('produces encoded Google Maps links and a localized, complete sharing message', () => {
  const report = {
    ...complete, title: 'Lamba arızası', description: 'Kuzey giriş karanlık.', category: 'electrical',
    status: 'resolved', priority: 3, address: 'Kütüphane', createdAt: Date.UTC(2026, 10, 30, 11),
  };
  const target = new URL(mapUrl(report.coordinates));
  assert.equal(target.origin, 'https://www.google.com');
  assert.equal(target.searchParams.get('query'), '41.2,32.65');
  const message = shareText(report);
  for (const value of ['Lamba arızası', 'Elektrik', 'Çözüldü', 'Yüksek', 'Kuzey giriş', 'Kütüphane', target.href]) {
    assert.ok(message.includes(value), value);
  }
  assert.equal(mapUrl({ latitude: 1, longitude: 181 }), null);
  assert.doesNotMatch(shareText({ ...report, coordinates: null }), /https:/);
});

test('legacy photo paths remap into the current sandbox and reject arbitrary or encoded paths', () => {
  assert.equal(oldMediaPath('file:///old/Documents/bildirimler/179606.jpg'), 'bildirimler/179606.jpg');
  assert.equal(oldMediaPath('file:///old/%40anonymous/app/bildirimler/179606.jpg'), 'bildirimler/179606.jpg');
  for (const invalid of ['https://example.com/bildirimler/a.jpg', 'file:///other/a.jpg',
    'file:///old/bildirimler/../a.jpg', 'file:///old/bildirimler/%2e%2e.jpg',
    'file:///old/bildirimler/a.jpg?x', 'file:///old/bildirimler/a.jpg\n']) {
    assert.equal(oldMediaPath(invalid), null);
  }
  assert.equal(isMediaPath('media-v2/53dbdcc7-bf55-475b-b85b-754f614752e3.jpg'), true);
  assert.equal(isMediaPath('media-v2/../arbitrary.jpg'), false);
});

test('legacy parser preserves canonical IDs, resolves collisions, and quarantines unreadable rows', () => {
  const row = { id: '123', baslik: '  İnternet kesintisi ', aciklama: 'Ağ yok.', kategori: 'İnternet',
    durum: 'İşlemde', tarih: '2026-11-30T10:30:00Z', konum: campus, fotograf: 'file:///old/bildirimler/123.jpg',
    adres: 'Adres bilgisi alınamadı.' };
  const batch = readLegacy(JSON.stringify([row, row, { ...row, id: 'legacy-1' }, null]));
  assert.deepEqual(batch.reports.map(item => item.id), ['123', 'legacy-1_', 'legacy-1']);
  assert.deepEqual(batch.reports[0].photos, ['bildirimler/123.jpg']);
  assert.equal(batch.reports[0].status, 'in_progress');
  assert.equal(batch.reports[0].createdAt, 1796034600000);
  assert.equal(batch.reports[0].address, '');
  assert.equal(batch.skipped, 1);
  assert.equal(batch.quarantine, '[null]');
  assert.equal(readLegacy('{broken').quarantine, '{broken');
  assert.equal(readLegacy('[]').skipped, 0);
});

test('legacy parser keeps usable records and archives unsupported original fields', () => {
  const original = {
    id: '125', baslik: 'İnternet kesintisi', aciklama: 'Ağ yok.', kategori: 'Yeni kategori',
    durum: 'Beklemede', tarih: 'unknown', konum: null, fotograf: 'file:///other/photo.jpg',
  };
  const result = readLegacy(JSON.stringify([original]));
  assert.equal(result.reports[0].id, original.id);
  assert.equal(result.reports[0].category, 'other');
  assert.equal(result.reports[0].coordinates, null);
  assert.deepEqual(result.reports[0].photos, []);
  assert.deepEqual(JSON.parse(result.quarantine), [original]);
});
