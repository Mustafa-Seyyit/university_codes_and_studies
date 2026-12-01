# Akıllı Kampüs Test Raporu

**Sürüm 2.0.0 · 1 Aralık 2026**

## Doğrulama yöntemi

Otomatik testler geçici bir SQLite veritabanı ve örnek bildirim kayıtlarıyla çalıştırıldı. Dosya kaynaklı hataları denemek için geçici fotoğraf dosyaları kullanıldı. GPS işlemlerinin süre aşımı ve abonelik temizliği örnek olaylarla sınandı.

## Sonuçlar

| Kontrol | Sonuç |
| --- | --- |
| Temiz kurulum | `npm ci` kilit dosyasına göre bağımlılıkları kurdu. |
| Otomatik testler | `npm test` ile 29 testin tamamı geçti. |
| Kod denetimi | `npm run lint` hata ve uyarı vermedi. |
| Expo yapılandırması | `npx expo-doctor` ile 20 kontrolün tamamı geçti. |
| Bağımlılık denetimi | `npm audit` çalıştırıldığında bilinen açık bildirilmedi. |
| Paketleme ve yerel sunucu | Android ve iOS JavaScript paketleri üretildi. Metro, iki platform için de Expo Go başlangıç manifestini ve uygulama ikonunu sundu. |

## Sınanan başlıca senaryolar

| Alan | Senaryo |
| --- | --- |
| Kayıt ve düzenleme | Boş veya geçersiz alanların reddedilmesi, düzenleme sonrasında ilk kayıt tarihinin korunması ve yeni verilerin aramaya yansıması |
| Kalıcılık ve eski veriler | Veritabanı yeniden açıldığında kayda ve fotoğraf yoluna erişim, önceki verilerin aktarımı, bozuk içerik ve çakışan kimlikler |
| Eşzamanlı işlemler | Aynı zaman damgasıyla başlatılan 45 kaydın tamamının yazılması ve üç sıralama düzeninde sayfaların eksiksiz dönmesi |
| Hata ve silme | Fotoğraf yazımının yarıda kalması, SQL hatasında işlemin geri alınması, ortak fotoğraf referansları ve bekleyen dosya temizliği |
| Arama ve durum takibi | Türkçe arama, kategori ve durum filtreleri, tekrar gönderilen bir durum değişikliğinde geçmişin doğru kalması |
| Konum ve paylaşım | GPS zaman aşımı, konum sınırları, yakındaki kayıt hesabı, adres biçimleme ve geçerli harita bağlantısı üretimi |

## Fiziksel cihazda yapılacak kontroller

Fiziksel Android ve iOS testleri henüz yapılmadı. Aşağıdaki adımlar cihaz üzerinde doğrulanacak.

1. Expo Go ile açılış, sekmeler arasında geçiş, açık ve karanlık tema, büyük yazı ve ekran okuyucu.
2. Kamera ve çoklu galeri seçimi, izin reddi, işlemin iptali ve kayıt sonrası titreşim.
3. Gerçek GPS ile konum alma, konum servisi kapalıyken hata mesajı, haritadan seçim ve elle koordinat girişi.
4. Kayıt oluşturma, uygulamayı kapatıp yeniden açma ve fotoğrafların görüntülenmesi. Önceki sürümün veri alanı varsa aktarımın kontrolü.
5. Liste filtreleri, sayfalama, düzenleme sonrası durum geçmişi ve grafiklerin güncellenmesi.
6. Harita işaretçileri, harici harita bağlantısı, paylaşım menüsü ve onayla silme.
