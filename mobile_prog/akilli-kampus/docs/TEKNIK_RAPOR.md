# Akıllı Kampüs Teknik Raporu

**Bireysel mobil uygulama projesi · Sürüm 2.0.0 · 1 Aralık 2026**

## Projenin amacı

Bir kampüs sorununu sonradan incelemek için ne olduğunun ve nerede görüldüğünün bilinmesi gerekir. Akıllı Kampüs bu bilgileri fotoğraf, açıklama ve konumla birlikte tek kayıtta toplar. Örneğin bir koridordaki aydınlatma arızası fotoğraflanabilir, bina ve kat bilgisi eklenebilir, ardından kaydın durumu güncellenebilir.

Uygulama Android ve iOS için JavaScript, React Native ve Expo ile hazırlanmıştır. Kayıtlar cihazda tutulur. Kullanıcı paylaşımı seçtiğinde başlık, açıklama, durum ve varsa konum bağlantısı sistem paylaşım menüsüne aktarılır.

## Temel işlevler

- Bir bildirimde kamera veya galeriden eklenen bir ila dört fotoğraf, başlık, açıklama, kategori, öncelik ve konum bulunur.
- Konum GPS ile, haritada bir nokta seçerek veya koordinatları yazarak girilir. Otomatik adres bilgisi alınamazsa koordinat kaydedilebilir.
- Bildirimler düzenlenebilir ve **Beklemede**, **İşlemde** veya **Çözüldü** olarak işaretlenebilir. Değişiklikler zaman damgasıyla durum geçmişine eklenir.
- Listede Türkçe karakterleri destekleyen arama, kategori ve durum filtreleri, tarih ve öncelik sıralaması bulunur. Harita konuma sahip kayıtları kategoriye göre renklendirir. İstatistik ekranı durum ve kategori dağılımlarıyla çözülme oranını gösterir.
- Kategori önerisi başlık ve açıklamadaki anahtar sözcüklerden üretilir. Başlıktaki eşleşmeler daha yüksek puan alır. Öneri, kullanıcı seçtiğinde uygulanır. Yakındaki kayıt uyarısı ise Haversine formülüyle aynı kategorideki ve 150 metre içindeki açık bildirimleri bulur.

## Uygulama yapısı

| Dizin | Sorumluluk |
| --- | --- |
| `app/` | Expo Router sayfaları, sekmeler ve bildirim detayına geçiş |
| `src/ui/` | Bildirim formu, ortak bileşenler, tema ve ekranların veri yükleme akışı |
| `src/domain/` | Alan doğrulama, Türkçe arama, kategori önerisi ve koordinat hesapları |
| `src/data/` | SQLite şeması, kayıt işlemleri ve önceki veri biçiminden aktarım |
| `src/native/` | Kamera, galeri, GPS, görsel işleme ve cihaz dosyalarına erişim |

## Teknik kararlar

**Veri tutarlılığı.** Bildirimler SQLite'ta satır bazında saklanır. Yazma işlemleri sıraya alınır. Durum değişikliği ve geçmiş kaydı aynı işlem içinde kaydedilir. Bildirim kimlikleri UUID ile oluşturulur.

**Arama ve listeleme.** Türkçe metin, sorgu öncesinde ortak bir yazım biçimine dönüştürülür. Böylece `ışık` ve `isik` gibi yazımlar aynı kaydı bulabilir. Liste bir seferde en fazla 20 kayıt getirir ve sonraki sayfayı son sıralama anahtarından alır. İstatistik sayımları SQL ile yapılır. Harita sorgusu işaretçileri oluşturmak için gereken alanları getirir.

**Fotoğraf saklama.** Uygulama görselleri JPEG olarak, en uzun kenar 1.600 pikseli geçmeyecek şekilde işler. Dosya boyutu sınırı 30 MB'dir. Piksel boyutu bilinen görsellerde sınır 50 megapikseldir. Veritabanında fotoğrafların göreli yolları bulunur. Silinen veya değiştirilen bir dosyanın başka bir kayıtta kullanılıp kullanılmadığı kontrol edilir. Yarıda kalan dosya temizliği yeniden denenebilir.

**Önceki kayıtların aktarımı.** Aynı uygulama veri alanında bulunan `kampus_bildirimleri` anahtarı ilk açılışta SQLite'a aktarılır. Eski anahtar, aktarım işlemi başarıyla tamamlandıktan ve kaynak içerik doğrulandıktan sonra temizlenir. Kısmen veya tamamen okunamayan özgün veriler `legacy_quarantine` girdisinde tutulur. Önceden kaydedilmiş fotoğraflar mevcut dosyalarına göreli yoldan bağlanır.

**Güvenlik ve izinler.** SQL sorgularına kullanıcı verileri parametre olarak iletilir. Dosya okuma ve silme, uygulamanın fotoğraf klasörlerindeki geçerli yollarla sınırlandırılır. Konum izni uygulama açıkken istenir. SQLite dosyası işletim sisteminin uygulamaya ayırdığı veri alanında saklanır.

## Kullanım kapsamı

Bildirimlerin kaydı, düzenlenmesi ve filtrelenmesi cihaz üzerinde çalışır. Harita katmanları ve otomatik adres çözümleme cihazdaki servis sağlayıcısına bağlıdır. Kurumsal iş atama veya cihazlar arasında ortak kayıt kullanımı için bir sunucu gerekir.

Kurulum adımları, otomatik test sonuçları ve fiziksel cihaz test planı ilgili belgelerde yer alır. [Kurulum kılavuzu](../README.md) · [Test raporu](TEST_RAPORU.md)
