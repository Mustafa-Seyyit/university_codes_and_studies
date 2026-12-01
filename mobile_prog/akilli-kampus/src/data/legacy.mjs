import { categories, normalize, statuses, toCoordinates, validId } from '../domain/reports.mjs';
import { oldMediaPath } from './media-paths.mjs';

export const LEGACY_KEY = 'kampus_bildirimleri';
const legacyText = value => typeof value === 'string' ? value : '';

export function readLegacy(raw) {
  if (raw === null) return { reports: [], skipped: 0 };
  let rows;
  try {
    rows = JSON.parse(raw);
  } catch {
    return { reports: [], skipped: 1, quarantine: raw };
  }
  if (!Array.isArray(rows)) return { reports: [], skipped: 1, quarantine: raw };

  const reports = [];
  const reserved = new Set(rows.map(row => row?.id).filter(validId));
  const used = new Set();
  const quarantined = [];
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row) ||
        (!legacyText(row.baslik).trim() && !legacyText(row.aciklama).trim())) {
      quarantined.push(row);
      return;
    }
    let id = row.id;
    if (!validId(id) || used.has(id)) {
      id = 'legacy-' + index;
      while (reserved.has(id) || used.has(id)) id += '_';
    }
    used.add(id);
    const category = categories.find(item => normalize(item.label) === normalize(legacyText(row.kategori)));
    const status = statuses.find(item => normalize(item.label) === normalize(legacyText(row.durum)));
    const photo = oldMediaPath(row.fotograf);
    const timestamp = Date.parse(legacyText(row.tarih));
    const coordinates = toCoordinates(row.konum);
    if (!validId(row.id) || !legacyText(row.baslik).trim() || !legacyText(row.aciklama).trim() ||
        !category || !status || !photo || !coordinates || !Number.isFinite(timestamp) ||
        (row.adres != null && typeof row.adres !== 'string')) {
      quarantined.push(row);
    }
    reports.push({
      id, title: legacyText(row.baslik).trim() || 'Başlıksız bildirim',
      description: legacyText(row.aciklama).trim(),
      category: category?.id ?? 'other', status: status?.id ?? 'pending', priority: 2,
      address: /^Adres (bilgisi alınamadı|bulunamadı)\.?$/.test(legacyText(row.adres)) ? '' : legacyText(row.adres),
      coordinates, photos: photo ? [photo] : [],
      createdAt: Number.isFinite(timestamp) ? timestamp : 0,
    });
  });
  return {
    reports,
    skipped: quarantined.length,
    quarantine: quarantined.length ? JSON.stringify(quarantined) : undefined,
  };
}
