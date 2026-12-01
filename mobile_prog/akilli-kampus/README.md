# Akıllı Kampüs

**Bireysel mobil uygulama projesi · Sürüm 2.0.0**

Akıllı Kampüs, kampüs içinde karşılaşılan bakım, temizlik ve donanım sorunlarını fotoğraf ve konumla kaydetmek için geliştirilmiş bir Android ve iOS uygulamasıdır. Kayıtlar cihazda tutulur. Kullanıcı bir bildirimi düzenleyebilir, çözüm durumunu takip edebilir ve gerektiğinde cihazın paylaşım menüsüyle ilgili kişiye iletebilir.

## Kurulum ve çalıştırma

Projeyi çalıştırmak için Node.js 22.13+, 24.3+ veya 26+ ile npm gerekir. Telefonda Expo SDK 58 uyumlu Expo Go kullanılır. [Expo Go](https://expo.dev/go)

Proje klasöründe çalıştırın.

```bash
npm ci
npm start
```

Bilgisayar ve telefon aynı ağa bağlıyken terminaldeki QR kodu Android'de Expo Go, iOS'ta Kamera uygulamasıyla okutun. Ağ doğrudan bağlantıyı engellerse `npm start -- --tunnel` komutunu kullanın.

## Uygulama akışı

1. **Özet → Yeni bildirim** yolunu izleyin. Kamera veya galeriden bir ila dört fotoğraf ekleyin.
2. Başlık ve açıklamayı yazın, kategori ve önceliği seçin. Metin bir kategoriyle eşleşirse formda öneri çıkar.
3. Konumu GPS ile alın, haritadan işaretleyin veya koordinatları yazın. İsteğe bağlı adres alanına bina adı, kat veya giriş gibi ayrıntılar ekleyebilirsiniz. Aynı kategoride 150 metre yakınlıkta açık kayıt varsa formda görünür.
4. Bildirimi kaydedin. Detay ekranından kaydı düzenleyebilir, durumunu değiştirebilir, haritada açabilir, metin olarak paylaşabilir veya silebilirsiniz.

**Bildirimler** sekmesi arama, filtreleme ve sıralama için kullanılır. **Harita** konumlu kayıtları, **İstatistik** kategori ve durum dağılımlarını gösterir. Kayıt, arama ve istatistik çevrimdışı kullanılabilir. Harita katmanlarının ve otomatik adres bilgisinin gelmesi cihazın bağlantısına ve kullanılan sağlayıcıya bağlıdır.

Önceki kayıtları aktarmak için yeni sürümü aynı uygulama veri alanında açın. Yeniden kurulum veya Expo Go proje kimliğinin değişmesi farklı bir veri alanı oluşturabilir.

## Kontrol komutları

```bash
npm test
npm run lint
npx expo-doctor
npm run check:bundles
```

Paketleme komutu Android ve iOS JavaScript çıktılarını `dist/` dizinine yazar. Expo Go dışında alınan Android derlemelerinde harita kurulumu için `ANDROID_MAPS_API_KEY` ortam değişkeni kullanılır. [Expo harita yapılandırması](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/)

- [Teknik rapor](docs/TEKNIK_RAPOR.md)
- [Test sonuçları ve cihaz test planı](docs/TEST_RAPORU.md)
