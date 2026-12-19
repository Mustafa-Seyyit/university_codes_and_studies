# Yapay Zekâ Kullanım Raporu

Bu rapor, FitTrack uygulamasına Adım 42 kapsamında eklenen iki ek özellik (**Görev 2 – Aktivite paylaşma** ve **Görev 3 – Kişisel rekorlar**) için hazırlanmıştır.

## Görev 2 – Aktivite Paylaşma (React Native Share API)

| Başlık | Öğrenci açıklaması |
| ----- | ----- |
| Geliştirilen özellik | React Native Share API ile aktivite özeti paylaşma ve gizlilik kontrollü GPS koordinatı dahil etme seçeneği. |
| Kullanılan yapay zekâ aracı | Antigravity (kod asistanı) |
| Kullanılan prompt | FitTrack projesinin mevcut mimarisini, JS yapısını, UI bileşenlerini (`Sayfa`, `Kart`, `Buton`), `COLORS` temasını ve `utils/calculations.js` yardımcılarını koruyarak `Share` API ile aktivite özeti paylaşma özelliği ekle; kullanıcı açıkça `Switch` ile seçmedikçe GPS koordinatlarını metne dahil etme. |
| Eklenen kütüphaneler | Yeni paket eklenmedi; React Native içindeki yerleşik `Share` ve `Switch` bileşenleri kullanıldı. |
| Değiştirilen dosyalar | Yeni dosya: `utils/shareActivity.js`; Güncellenen dosya: `app/(main)/gecmis.js`. |
| Eklenen fonksiyonların görevi | `aktivitePaylasimMetni(activity, includeGps)`: Aktivite türü, tarih, adım, süre, mesafe, hız ve kalori özetini oluşturur; `includeGps === true` ve rota mevcutsa başlangıç/bitiş koordinatları ile nokta sayısını ekler. `paylasimAc(item)`: Paylaşım modalını açar ve GPS anahtarını her açılışta `false` olarak sıfırlar. `paylas()`: `Share.share` ile sistem paylaşım menüsünü tetikler. |
| Karşılaşılan sorunlar | Paylaşım penceresi tekrar açıldığında bir önceki aktivitede açılmış olan GPS anahtarının açık kalma riski ve rotasız aktivitelerde gereksiz GPS seçeneğinin görünmesi. |
| Uygulanan çözümler | `paylasimAc` içinde her açılışta `setIncludeGps(false)` çağrıldı ve `Switch` alanı yalnızca `sharing?.route?.length > 0` koşulu sağlandığında render edildi; ayrıca `aktivitePaylasimMetni` içinde `includeGps === true` kontrolü zorunlu tutuldu. |
| Öğrencinin yaptığı değişiklikler | Paylaşım önizleme kutusu ve gizlilik uyarı metni pastel tema (`COLORS.lavender`, `COLORS.blue`, `COLORS.peach`) ile uyumlu hâle getirildi; `gecmis.js` içindeki mevcut CRUD ve rozet akışının etkilenmediği kontrol edildi. |
| Gerçek cihaz test sonuçları | Gerçek cihaz testi henüz yapılmamıştır; Android/iOS fiziksel cihazda Expo Go üzerinden sistem paylaşım menüsü ve `Switch` davranışı öğrenci tarafından test edilecektir. (Kod sözdizimi `@babel/core` ve `babel-preset-expo` ile doğrulandı.) |
| Öğrenilen kavramlar | React Native `Share.share` API kullanımı, `Switch` kontrollü bileşen state yönetimi, gizlilik odaklı varsayılan ayarlar (opt-in GPS paylaşımı) ve modal içinde dinamik metin önizleme. |

## Görev 3 – Kişisel Rekorlar Ekranı

| Başlık | Öğrenci açıklaması |
| ----- | ----- |
| Geliştirilen özellik | En uzun süreli aktivite, en uzun mesafe, en yüksek günlük adım sayısı ve en uzun ardışık aktivite serisini gösteren Kişisel Rekorlar ekranı. |
| Kullanılan yapay zekâ aracı | Antigravity (kod asistanı) |
| Kullanılan prompt | Mevcut `useActivities` Hook'unu, `utils/calculations.js` içindeki `yerelTarih`, `sureFormatla`, `sayiFormatla` fonksiyonlarını, `components/UI.js` bileşenlerini ve pastel tema paletini kullanarak TypeScript olmadan kişisel rekorları hesaplayan yardımcı modül ve `/rekorlar` ekranını oluştur; Dashboard üzerinden yönlendir ve alt sekmeleri bozma. |
| Eklenen kütüphaneler | Yeni paket eklenmedi; mevcut `@expo/vector-icons` (`Ionicons`) ve proje içi bileşenler kullanıldı. |
| Değiştirilen dosyalar | Yeni dosyalar: `utils/records.js`, `app/(main)/rekorlar.js`; Güncellenen dosyalar: `app/(main)/_layout.js`, `app/(main)/dashboard.js`. |
| Eklenen fonksiyonların görevi | `kisiselRekorlariHesapla(activities)`: Aktivite listesini tarayarak `longestDuration`, `longestDistance`, aynı `date` altında adımları toplayarak `highestDailySteps` ve `yerelTarih` ile ardışık gün serisini hesaplayan `longestStreak` (`{ days, startDate, endDate }`) değerlerini döndürür. `Rekorlar` ve `RekorKarti`: Yükleniyor/hata/boş durumlarını ve 4 pastel rekor kartını görüntüler. |
| Karşılaşılan sorunlar | Aynı gün içinde birden fazla aktivite kaydedildiğinde günlük toplam adımın tek bir aktivite yerine gün bazında toplanması gerekliliği ve ardışık gün hesaplamasında saat dilimi kayması riski. |
| Uygulanan çözümler | Adımlar `item.date` anahtarına göre toplanarak `highestDailySteps` hesaplandı; ardışık gün kontrolü `constants/badges.js` ile tutarlı biçimde yerel takvim (`new Date(y, m - 1, d)` + `yerelTarih`) üzerinden yapıldı. `_layout.js` içinde `rekorlar` rotası `href: null` ile eklenerek mevcut 5 alt sekme korundu. |
| Öğrencinin yaptığı değişiklikler | Dashboard ekranında "Cihaz Sensörleri" butonunun hemen altına `COLORS.peach` renginde "Kişisel Rekorlarım" butonu eklendi; boş aktivite durumu için bilgilendirme kartı ve 4 rekor kartı pastel renklerle (`lavender`, `blue`, `rose`, `peach`) düzenlendi. |
| Gerçek cihaz test sonuçları | Gerçek cihaz testi henüz yapılmamıştır; öğrenci tarafından fiziksel cihazda boş hesap, tek günlük ve çok günlük aktivite verileriyle test edilecektir. (Kod sözdizimi `@babel/core` ve `babel-preset-expo` ile doğrulandı.) |
| Öğrenilen kavramlar | Expo Router'da gizli sekme rotası (`href: null`) tanımlama, mevcut React Hook'larından türetilmiş saf hesaplama fonksiyonları yazma, tarih dizileri üzerinde ardışık seri (streak) algoritması geliştirme. |
