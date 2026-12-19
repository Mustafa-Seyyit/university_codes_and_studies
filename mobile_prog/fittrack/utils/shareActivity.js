import { sureFormatla, sayiFormatla } from './calculations';

export function aktivitePaylasimMetni(activity, includeGps = false) {
  if (!activity) return '';

  const lines = [
    `FitTrack Aktivite Özeti`,
    `Aktivite Türü: ${activity.type || 'Aktivite'}`,
    `Tarih: ${activity.date || '-'}`,
    `Adım: ${sayiFormatla(activity.steps || 0)}`,
    `Süre: ${sureFormatla(activity.duration || 0)}`,
    `Mesafe: ${Number(activity.distance || 0).toFixed(2)} km`,
    `Ortalama Hız: ${Number(activity.speed || 0).toFixed(2)} km/sa`,
    `Tahmini Kalori: ${activity.calories || 0} kcal`,
  ];

  // Gizlilik kuralı: Kullanıcı açıkça onaylamadıkça GPS koordinatları eklenmez.
  if (
    includeGps === true &&
    Array.isArray(activity?.route) &&
    activity.route.length > 0
  ) {
    const start = activity.route[0];
    const end = activity.route[activity.route.length - 1];

    lines.push(
      `Başlangıç Konumu: ${Number(start.latitude).toFixed(5)}, ${Number(start.longitude).toFixed(5)}`,
      `Bitiş Konumu: ${Number(end.latitude).toFixed(5)}, ${Number(end.longitude).toFixed(5)}`,
      `Rota Nokta Sayısı: ${activity.route.length}`
    );
  }

  return lines.join('\n');
}
