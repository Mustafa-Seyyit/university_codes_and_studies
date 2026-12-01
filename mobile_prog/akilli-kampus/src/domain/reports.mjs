export const categories = [
  { id: 'infrastructure', label: 'Altyapı', icon: 'construction', color: '#98601B' },
  { id: 'electrical', label: 'Elektrik', icon: 'bolt', color: '#A14618' },
  { id: 'internet', label: 'İnternet', icon: 'wifi', color: '#3766A4' },
  { id: 'cleaning', label: 'Temizlik', icon: 'cleaning-services', color: '#087965' },
  { id: 'equipment', label: 'Donanım', icon: 'build', color: '#7455A3' },
  { id: 'other', label: 'Diğer', icon: 'more-horiz', color: '#5D6863' },
];
export const statuses = [
  { id: 'pending', label: 'Beklemede', color: '#A97122' },
  { id: 'in_progress', label: 'İşlemde', color: '#4877B9' },
  { id: 'resolved', label: 'Çözüldü', color: '#3D8B68' },
];
export const priorities = [
  { id: 1, label: 'Düşük' },
  { id: 2, label: 'Normal' },
  { id: 3, label: 'Yüksek' },
];

export const MAX_TITLE = 100;
export const MAX_DESCRIPTION = 2000;
export const MAX_ADDRESS = 250;
export const MAX_PHOTOS = 4;
export const NEARBY_DISTANCE = 150;
export const defaultReport = {
  title: '', description: '', category: 'infrastructure', priority: 2,
  address: '', coordinates: null,
};

export const categoryFor = id => categories.find(category => category.id === id) ?? categories.at(-1);
export const statusFor = id => statuses.find(status => status.id === id) ?? statuses[0];
export const priorityFor = id => priorities.find(priority => priority.id === id) ?? priorities[1];
export const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);

export function normalize(value) {
  return value.toLocaleLowerCase('tr-TR').normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/ı/g, 'i')
    .replace(/[^\p{L}\p{N}]/gu, ' ').trim().replace(/ +/g, ' ');
}

export const searchTerms = value => normalize(value.slice(0, 120)).split(' ').filter(Boolean).slice(0, 8);

const keywords = {
  infrastructure: ['kaldirim', 'cukur', 'asfalt', 'yol', 'merdiven', 'boru', 'su sizinti', 'asansor', 'cesme'],
  electrical: ['elektrik', 'priz', 'aydinlatma', 'lamba', 'isik', 'ampul', 'sigorta', 'kablo'],
  internet: ['internet', 'wifi', 'wi fi', 'eduroam', 'ag baglanti', 'modem'],
  cleaning: ['temizlik', 'cop', 'kirli', 'hijyen', 'atik', 'koku', 'temizlen'],
  equipment: ['donanim', 'projektor', 'projeksiyon', 'bilgisayar', 'klavye', 'akilli tahta', 'sira', 'sandalye', 'masa'],
};

export function suggestCategory(title, description) {
  const titleText = searchableWords(title);
  const descriptionText = searchableWords(description);
  const scored = Object.entries(keywords).map(([category, words]) => ({
    category,
    score: words.reduce((score, word) => score +
      (titleText.has(word) ? 2 : Number(descriptionText.has(word))), 0),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].score > scored[1].score ? scored[0].category : null;
}

function searchableWords(value) {
  const words = normalize(value).split(' ');
  const result = new Set(words);
  // Common inflections after Turkish normalization. Keep short stems out of stemming.
  const inflection = /(?:larin|lerin|lari|leri|lar|ler|nin|nun|nda|nde|si|su|ni|nu|in|un|da|de|a|e|i|u)$/;
  words.forEach((word, index) => {
    const stem = word.replace(inflection, '');
    if (stem.length >= 4) result.add(stem);
    if (index === 0) return;
    const previous = words[index - 1];
    result.add(previous + ' ' + word);
    if (stem.length >= 4) result.add(previous + ' ' + stem);
  });
  return result;
}

export function validCoordinates(coordinates) {
  return Number.isFinite(coordinates?.latitude) && Math.abs(coordinates.latitude) <= 90 &&
    Number.isFinite(coordinates?.longitude) && Math.abs(coordinates.longitude) <= 180;
}

export function toCoordinates(coordinates) {
  if (!validCoordinates(coordinates)) return null;
  return {
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    accuracy: Number.isFinite(coordinates.accuracy) && coordinates.accuracy >= 0 ? coordinates.accuracy : null,
  };
}

export function parseCoordinateText(value) {
  const text = value.trim();
  return /^[-+]?\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

export function validateReport(report, photoCount, { original } = {}) {
  const clean = {
    title: typeof report.title === 'string' ? report.title.trim() : '',
    description: typeof report.description === 'string' ? report.description.trim() : '',
    category: report.category,
    priority: report.priority,
    address: typeof report.address === 'string' ? report.address.trim() : '',
    coordinates: toCoordinates(report.coordinates),
  };
  const errors = {};
  if ((!clean.title || clean.title.length > MAX_TITLE) && clean.title !== original?.title) {
    errors.title = '1–100 karakterlik bir başlık girin.';
  }
  if ((!clean.description || clean.description.length > MAX_DESCRIPTION) && clean.description !== original?.description) {
    errors.description = '1–2.000 karakterlik bir açıklama girin.';
  }
  if (!categories.some(item => item.id === clean.category)) errors.category = 'Bir kategori seçin.';
  if (!priorities.some(item => item.id === clean.priority)) errors.priority = 'Bir öncelik seçin.';
  if (clean.address.length > MAX_ADDRESS && clean.address !== original?.address?.trim()) {
    errors.address = 'Adres en fazla 250 karakter olabilir.';
  }
  if (!clean.coordinates && (!original || original.coordinates || report.coordinates)) {
    errors.coordinates = 'Geçerli bir konum ekleyin.';
  }
  const minimum = original && !original.photos.length ? 0 : 1;
  if (!Number.isInteger(photoCount) || photoCount > MAX_PHOTOS || photoCount < minimum) {
    errors.photos = '1–4 fotoğraf ekleyin.';
  }
  return { clean, errors };
}

const radians = value => value * Math.PI / 180;
const EARTH_RADIUS = 6_371_008.8;
const wrapLongitude = value => ((value + 180) % 360 + 360) % 360 - 180;

export function distanceMeters(from, to) {
  const lat = radians(to.latitude - from.latitude);
  const lon = radians(to.longitude - from.longitude);
  const square = Math.sin(lat / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(lon / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(square)));
}

export function searchBounds({ latitude, longitude }, meters) {
  const latitudeGap = meters / EARTH_RADIUS * 180 / Math.PI;
  const south = Math.max(-90, latitude - latitudeGap);
  const north = Math.min(90, latitude + latitudeGap);
  const longitudeGap = meters / EARTH_RADIUS * 180 / Math.PI /
    Math.cos(radians(Math.max(Math.abs(south), Math.abs(north))));
  const full = south === -90 || north === 90 || longitudeGap >= 180;
  return { south, north, west: full ? -180 : wrapLongitude(longitude - longitudeGap),
    east: full ? 180 : wrapLongitude(longitude + longitudeGap) };
}

export function regionFor(locations) {
  const coordinates = locations.filter(validCoordinates);
  if (!coordinates.length) return null;

  let south = 90;
  let north = -90;
  const longitudes = coordinates.map(point => {
    south = Math.min(south, point.latitude);
    north = Math.max(north, point.latitude);
    return wrapLongitude(point.longitude);
  }).sort((a, b) => a - b);

  let largestGap = 0;
  let start = longitudes[0];
  for (let index = 0; index < longitudes.length; index += 1) {
    const next = longitudes[index + 1] ?? longitudes[0] + 360;
    const gap = next - longitudes[index];
    if (gap > largestGap) {
      largestGap = gap;
      start = next;
    }
  }
  const span = 360 - largestGap;
  return {
    latitude: (south + north) / 2,
    longitude: wrapLongitude(start + span / 2),
    latitudeDelta: Math.min(170, Math.max(0.007, (north - south) * 1.35)),
    longitudeDelta: Math.min(359, Math.max(0.007, span * 1.35)),
  };
}

export function mapUrl(coordinates) {
  if (!validCoordinates(coordinates)) return null;
  const query = encodeURIComponent(coordinates.latitude + ',' + coordinates.longitude);
  return 'https://www.google.com/maps/search/?api=1&query=' + query;
}

const dateFormatter = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = date => Number.isFinite(date) && date > 0 ? dateFormatter.format(date) : 'Tarih bilinmiyor';

export function shareText(report) {
  return [
    'Akıllı Kampüs · ' + report.title,
    [categoryFor(report.category).label, statusFor(report.status).label, priorityFor(report.priority).label + ' öncelik'].join(' · '),
    report.description,
    formatDate(report.createdAt),
    report.address,
    mapUrl(report.coordinates),
  ].filter(Boolean).join('\n\n');
}
