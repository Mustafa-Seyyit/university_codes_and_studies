# FitTrack

Mobil Programlama dersi Hafta 11 laboratuvar çalışması için geliştirdiğim yürüyüş, koşu ve bisiklet takip uygulaması. React Native, Expo Router ve JavaScript ile yazdım; kullanıcı girişi ve veri saklama tarafında Firebase kullandım.

Kaynak kod: [fittrack klasörü](https://github.com/Mustafa-Seyyit/university_codes_and_studies/tree/main/mobile_prog/fittrack)

Bu sayfada uygulamanın ekranlarını, GPS ve sensör akışını, veri yapısını, karşılaştığım sorunları ve projeyi çalıştırma adımlarını topladım.

## Ekranlar ve gezinme

Uygulamada toplam 10 ekran bulunuyor. İki tanesi oturum açma akışında yer alıyor (`app/(auth)/`), sekiz tanesi giriş yapıldıktan sonra açılan ana grupta (`app/(main)/`). Alt sekme çubuğunda beş ekran doğrudan görünüyor: `dashboard`, `aktivite`, `gecmis`, `rozetler` ve `profil`. Diğer üç ekran (`istatistik`, `sensorler`, `rekorlar`) alt çubukta `href: null` ile gizli duruyor ve Dashboard üzerinden geçiş yapılıyor.

- `app/(auth)/giris.js`: E-posta ve şifre ile giriş (`signInWithEmailAndPassword`), şifre sıfırlama e-postası gönderme (`sendPasswordResetEmail`) ve kayıt ekranına geçiş.
- `app/(auth)/kayit.js`: Ad, e-posta, şifre ve şifre tekrarı doğrulaması yapıyor (şifre en az 6 karakter). Hesap açtıktan sonra `displayName` bilgisini güncelliyor ve `users/{uid}` belgesini `setDoc(..., { merge: true })` ile ilk ayarlarıyla (`dailyGoal: 8000`, `reminderEnabled: false`, `reminderHour: 18`, `reminderMinute: 0`, `createdAt: serverTimestamp()`) oluşturuyor.
- `app/(main)/dashboard.js`: Bugünkü aktivitelerin özetini, `HedefGostergesi` halkasını, mesafe, kalori, aktif süre (`Math.floor(totals.duration / 60)` dk) ve rozet sayısını gösteriyor. Kazanılan ilk 3 rozeti listeliyor ve `aktivite`, `rozetler`, `gecmis`, `istatistik`, `sensorler`, `rekorlar` ekranlarına giden butonları barındırıyor.
- `app/(main)/aktivite.js`: `Yürüyüş`, `Koşu` veya `Bisiklet` türünü seçtiriyor. Canlı takip (`useWorkout`) ya da manuel kayıt modunda çalışıyor, `RotaHaritasi` bileşenini çiziyor. Kayıttan önce süre (`1..86400` sn), adım (`0..200000` tamsayı) ve mesafe (`0..1000` km; bisiklette `distance > 0`) sınırlarını kontrol ediyor. Kayıt `aktiviteEkle` ile yapılıyor, ardından `basarilariKontrolEt` ve `Haptics` titreşimi çalışıyor.
- `app/(main)/gecmis.js`: Tür filtresi (`Tümü`, `Yürüyüş`, `Koşu`, `Bisiklet`) içeriyor. Kartlarda adım ve mesafe kaynağını gösteriyor, GPS rotasını açıp kapatabiliyor. Düzenleme modalı GPS ile ölçülen mesafeyi koruyor; düzenlemeden sonra yeni rozet kazanılırsa `Alert` gösteriyor ama bildirim göndermiyor. Silme onayı ve paylaşım modalı da burada.
- `app/(main)/istatistik.js`: `Günlük` (1), `Haftalık` (7) ve `Aylık` (30 gün) dönemlerinde toplam ve günlük ortalama adımı, `react-native-svg` çubuk grafiğini (son gün `COLORS.accent` renginde), aktif süreyi (`Math.round(totals.duration / 60)` dk) ve aktivite türü dağılımını gösteriyor.
- `app/(main)/sensorler.js`: `Accelerometer` (`g`) ile `Gyroscope` (`rad/s`) arasında geçiş yapıyor. `setUpdateInterval(200)` ile 200 ms aralıkla son `40` ölçümü (`LIMIT = 40`) tutuyor, 3 ekseni SVG çizgisiyle (X düz, Y kesikli `'5 2'`, Z noktalı `'2 3'`) ve vektör büyüklüğünü `Math.hypot` ile hesaplayıp ekrana basıyor. Ekrandan çıkınca (`useFocusEffect`) veya uygulama arka plana geçince (`AppState` `'background'`) ölçümü durduruyor.
- `app/(main)/rozetler.js`: 6 rozeti 2 sütunlu düzende gösteriyor. Üstteki özet kartında genel ilerleme çubuğu bulunuyor. Her rozet kartında ikon, ad, açıklama, kazanılmış veya kilitli durumu ve varsa `tr-TR` biçiminde `earnedAt` tarihi yer alıyor.
- `app/(main)/profil.js`: Baş harfli avatar, ad güncelleme (`profilKaydet` ve `updateProfile`), günlük hedef alanı (`1..100000`, hazır seçimler: `5000`, `8000`, `10000`), günlük hatırlatıcı `Switch` anahtarı ve saat/dakika girişi (`0..23`, `0..59`) bulunuyor. Ayrıca 5 saniyelik test bildirimi butonu var. Çıkışta önce `hatirlaticiIptal`, sonra `signOut` çalışıyor.
- `app/(main)/rekorlar.js`: 4 kişisel rekor kartını listeliyor; henüz kayıt yoksa bilgilendirme kartı çıkıyor.

## Aktivite kaydı, GPS ve hesaplamalar

Canlı takip mantığını `hooks/useWorkout.js` içinde topladım. Hook `ready`, `running`, `paused`, `finished` ve `manual` durumları arasında geçiyor; kronometre her 500 ms'de bir güncelleniyor.

Konum takibine başlamadan önce `Location.requestForegroundPermissionsAsync()` ve `hasServicesEnabledAsync()` çağrıları yapılıyor. Ardından `watchPositionAsync` yüksek doğrulukla (`Location.Accuracy.High`), `distanceInterval: 5` m ve `timeInterval: 2000` ms ayarlarıyla açılıyor.

Ham GPS verisi olduğu gibi mesafeye eklenmiyor; şu filtrelerden geçiyor:

- `accuracy == null || accuracy > 25` m olan noktalar atılıyor.
- Zaman farkı `dt <= 0` ise nokta yok sayılıyor.
- `meters < 3` m altındaki küçük oynamalar eklenmiyor.
- Anlık hız (`meters / dt > maxSpeed`) türüne göre sınırı aşarsa nokta atılıyor: Yürüyüş `5` m/s, Koşu `12` m/s, Bisiklet `25` m/s.

Duraklatma sırasında yanlış bir düz çizgi çekilmemesi için `pause()` içinde `lastPoint = null` yapılıyor ve devam eden her `start()` çağrısında `segment` değeri 1 artırılıyor. `aktivite.js` sekme değişiminde (`useFocusEffect`), `useWorkout.js` ise uygulama arka plana gittiğinde (`AppState` `'background'`) takibi otomatik duraklatıyor. `components/RotaHaritasi.js` noktaları `segment` değerine göre gruplayıp her parça için ayrı `Polyline` çiziyor.

Uzun aktivitelerde rota dizisi büyüdüğü için `t.route.length > 3000` olduğunda çift indeksli noktalarla birlikte son nokta tutulup dizi inceltiliyor. Firestore'a `timestamp` yazılmıyor; her noktada sadece `{ latitude, longitude, segment }` saklanıyor.

Adım sayarda bisiklet için ayrı kural var: `Bisiklet` seçiliyse Pedometer açılmıyor (`stepSource: 'none'`, `steps: 0`). Yürüyüş ve koşuda Pedometer desteklenmiyorsa veya izin verilmezse `stepSource: 'manual'` oluyor ve kullanıcı elle adım girebiliyor.

Hesaplamalar `utils/calculations.js` dosyasında duruyor. İki nokta arası mesafe Haversine formülüyle (`R = 6371000` m) bulunuyor; adımdan tahmini mesafe `steps * 0.70 / 1000` km olarak hesaplanıyor. Ortalama hız `km / (seconds / 3600)` km/sa, kalori ise `Math.round(seconds / 60 * katsayi)` şeklinde çıkıyor (kcal/dk katsayıları: Yürüyüş `4`, Koşu `9`, Bisiklet `6`).

`distanceSource` alanı ise `app/(main)/aktivite.js` içinde belirleniyor. Manuel mod dışında GPS verisi varsa ve `distance > 0` ise `gps` yazılıyor. Değilse ve kullanıcı elle mesafe girdiyse `manual` oluyor. Hiçbiri yoksa bisiklet dışındaki aktivitelerde `step_estimate`, bisiklette ise `manual` değeri atanıyor.

## Rozetler ve bildirimler

Rozet kuralları `constants/badges.js` içinde tanımlı. Uygulamada 6 rozet var:

- `first_activity` (İlk Adım): `activities.length > 0`
- `daily_goal` (Hedef Avcısı): bir günde `day.steps >= day.goal` (`goalAtSave || 8000`)
- `distance_5km` (Kaşif): toplam mesafe `>= 5` km
- `streak_3` (İstikrar): `>= 3` ardışık gün
- `streak_7` (Aktif Hafta): `>= 7` ardışık gün
- `marathon` (Maraton Yolcusu): toplam mesafe `>= 42.195` km

Aynı rozetin ikinci kez yazılmasını önlemek için `services/firestoreService.js` içindeki `rozetKaydet` fonksiyonu `runTransaction` ve sabit `badge.id` kullanıyor. Kazanılan rozetler sonradan silinmiyor.

Bildirim işlemleri `services/notificationService.js` üzerinden yürüyor. Android tarafında kanal ID `'fittrack'`, kanal adı `'FitTrack Bildirimleri'`, önem seviyesi `HIGH`. Günlük hatırlatma `DAILY`, profildeki 5 saniyelik test bildirimi `TIME_INTERVAL` tetikleyicisiyle kuruluyor. Hedef ve rozet bildirimleri (`anlikBildirim`), `app/(main)/aktivite.js` içindeki `basarilariKontrolEt` tarafından yalnızca `reminderEnabled` açıksa tetikleniyor (hedef bildirimi ayrıca aktivite tarihinin bugün olmasını arıyor).

Hedef bildiriminin aynı gün içinde tekrar gitmemesi için cihazda `AsyncStorage` üzerinde `fittrack_goal_${uid}_${activityDate}` anahtarı tutuluyor. `context/AuthContext.js`, oturum açıldığında veya geri yüklendiğinde `profiliGetir` ile kullanıcının tercihini okuyup yerel hatırlatıcıyı kuruyor ya da iptal ediyor; bu işlem sırasında `cancelled` bayrağı ve `auth.currentUser?.uid` kontrolü yapılıyor.

## Ek özellikler

Adım 42'de uygulamaya aktivite paylaşma ve kişisel rekorlar ekranını ekledim.

Aktivite paylaşma özelliği `utils/shareActivity.js` ve `app/(main)/gecmis.js` dosyalarında bulunuyor. React Native'in `Share` API'si ve bir `Switch` kullanıyor. `aktivitePaylasimMetni(activity, includeGps = false)` fonksiyonu paylaşılacak metni oluşturuyor. Gizlilik için GPS bilgisi varsayılan olarak kapalı geliyor; paylaşım modalı her açıldığında `setIncludeGps(false)` ile sıfırlanıyor ve `Switch` yalnızca `route.length > 0` ise görünüyor. Açılırsa metne başlangıç ve bitiş koordinatları (5 ondalık basamak) ile rota nokta sayısı ekleniyor.

Kişisel rekorlar `utils/records.js` ve `app/(main)/rekorlar.js` üzerinden çalışıyor; geçiş butonu `dashboard.js`, gizli rota tanımı ise `app/(main)/_layout.js` içinde. `kisiselRekorlariHesapla` dört değer çıkarıyor: `longestDuration`, `longestDistance`, `highestDailySteps` ve `longestStreak`. Günlük adım rekoru tek aktiviteye bakmak yerine aynı `date` değerine sahip kayıtları topluyor. Ardışık gün hesabında tarihler `/^\d{4}-\d{2}-\d{2}$/` düzenli ifadesiyle doğrulanıyor ve saat dilimi kaymasını önlemek için yerel tarih üzerinden karşılaştırılıyor.

## Veri modeli ve güvenlik kuralları

Cloud Firestore tarafında her kullanıcının verisi kendi `uid` yolu altında duruyor.

- `users/{uid}`: `name`, `email`, `dailyGoal`, `reminderEnabled`, `reminderHour`, `reminderMinute`, `createdAt`.
- `users/{uid}/activities/{activityId}`: `type`, `steps`, `stepSource` (`none` / `sensor` / `manual`), `duration`, `distance`, `distanceSource` (`gps` / `manual` / `step_estimate`), `calories`, `speed`, `date` (`YYYY-MM-DD`), `goalAtSave`, `route` (`[{ latitude, longitude, segment }]`), `createdAt`.
- `users/{uid}/achievements/{badgeId}`: `name`, `earnedAt`.

`firestore.rules` içinde `isOwner(uid)` koşulu `request.auth != null && request.auth.uid == uid` şeklinde tanımlı. `users/{uid}` için `read`, `create`, `update` açık (`delete` kapalı). `activities/{activityId}` için `read`, `create`, `update`, `delete` açık. `achievements/{badgeId}` için `read` ve `create` açık (`update` ve `delete` kapalı). Bunlar dışındaki tüm yollar kapalı.

Burada önemli bir sınır var: kurallar yalnızca sahiplik kontrolü yapıyor. Alan tipleri, şema, sayısal aralıklar, `route` dizisinin boyutu veya bir rozetin gerçekten hak edilip edilmediği Firestore kurallarında doğrulanmıyor; bu kontroller sadece istemci kodunda duruyor.

## Klasör yapısı

`fittrack/` dizininin ana yapısı şöyle:

```text
fittrack/
  app/
    (auth)/
    (main)/
  assets/
  components/
  config/
  constants/
  context/
  docs/
  hooks/
  services/
  utils/
  app.json
  firestore.rules
  package.json
  README.md
```

## Kullanılan teknolojiler

`package.json` içinde doğrudan kullandığım paketler: `react` (`19.3.0`), `react-native` (`0.88.2`), `expo-router` (`~58.1.0`), `firebase` (`^13.5.1`), `@react-native-async-storage/async-storage` (`2.2.0`), `expo-location` (`~58.0.24`), `expo-sensors` (`~58.0.5`), `expo-notifications` (`~58.1.11`), `expo-haptics` (`~58.0.8`), `react-native-maps` (`1.29.11`), `react-native-svg` (`15.16.0`), `expo-font` (`~58.0.12`), `@expo-google-fonts/marck-script` (`^0.4.1`), `@expo-google-fonts/andika` (`^0.4.1`) ve `@expo/vector-icons` (`^15.0.2`).

Temel altyapı paketleri olarak da aynı listede `expo` (`~58.1.3`), `expo-constants` (`~58.0.16`), `expo-linking` (`~58.0.17`), `expo-status-bar` (`~58.0.6`), `react-dom` (`19.3.0`), `react-native-safe-area-context` (`~5.11.1`) ve `react-native-screens` (`~4.31.0`) bulunuyor.

## Karşılaşılan sorunlar ve kısıtlar

Geliştirme sırasında ortaya çıkan başlıca durumlar ve aldığım önlemler:

- Paylaşım modalında bir önceki aktiviteden GPS `Switch` durumunun açık kalması ve rotasız aktivitede anahtarın görünmesi riski vardı. `paylasimAc` içinde her seferinde sıfırlayıp anahtarı koşullu çizerek çözdüm.
- Kişisel rekorlarda günlük adım tek kayıttan alınsaydı aynı günkü iki aktivite birleşmeyecekti, ardışık gün hesabında da UTC dönüşümü kayma yaratabilirdi. Günlük adımları `date` anahtarıyla topladım, ardışık günleri yerel `Date` ve `yerelTarih` ile hesapladım.
- Aynı rozetin yarış durumunda iki kez yazılma ihtimalini `runTransaction` ve sabit `badge.id` ile kapattım.
- Aktivite kaydedildikten sonra rozet veya bildirim tarafındaki bir hatanın kaydı bozmaması için o adımı ayrı `try/catch` bloğuna aldım.
- GPS gürültüsü, ani sıçrama ve duraklama anında biriken hatalı mesafeyi 25 m doğruluk eşiği, 3 m alt sınır, türe göre hız limitleri, `pause()` sıfırlaması ve `segment` ayrımıyla azalttım.
- Rota dizisinin Firestore belgesini büyütmesini 3000 nokta üstünde inceltme yaparak ve `timestamp` alanını saklamayarak sınırladım.

Dürüst olmak gerekirse uygulamada kalan bazı kısıtlar da var. `package.json` içinde `web` script'i dursa da web desteği yok; `react-native-maps` ve `firebase/auth` içindeki `getReactNativePersistence` yalnız `react-native` hedefinde çalışıyor. Pedometer bulunmadığında ya da izin verilmediğinde uygulama manuel adım girişine düşüyor (Android Expo Go'da sistem adım sayarı sınırlı olabilir). Günlük hedef bildirimi `AsyncStorage` ile cihaz bazında tekilleştirildiği için başka bir cihazda yeniden tetiklenebilir. Aynı gün içinde hedef değiştirilirse `constants/badges.js` sıralamasız `getDocs` sorgusundan gelen ilk `goalAtSave` değerini esas alıyor. Güvenlik tarafında ise `firestore.rules` içinde alan veya rozet doğrulaması yok. Küçük tutarsızlıklar olarak Dashboard aktif süreyi `Math.floor`, İstatistik ekranı ise `Math.round` ile dakikaya yuvarlıyor; `app/(main)/_layout.js` içindeki `icons` nesnesinde `sensorler` ve `istatistik` tanımlı olmadığı için `'pulse-outline'` yedek ikonunu kullanıyorlar (sekme çubuğunda gizli olduklarından bu normalde görünmüyor).

## Nasıl çalıştırılır

Uygulama tarayıcıda değil, telefondaki Expo Go uygulaması üzerinden çalışıyor. Kurulum için `fittrack` klasöründe şu adımları izle:

1. Bağımlılıkları kur: `npm install`
2. Kurulumu kontrol et: `npx expo-doctor`
3. Geliştirme sunucusunu başlat: `npx expo start --go --clear`
4. Açılan QR kodu telefondaki Expo Go ile okut.

Firebase bağlantısı için kendi ortamını kurman gerekiyor. Firebase Console üzerinde yeni bir proje ve Web App aç, Authentication altında Email/Password yöntemini etkinleştir ve Cloud Firestore veritabanını oluştur. Projenin kendi yapılandırma bilgilerini `config/firebase.js` dosyasına gir (gerçek anahtarları depoya ekleme). Son olarak `fittrack/firestore.rules` dosyasındaki kuralları Firebase Console üzerinden yayınla.

## Ekran görüntüleri

Aşağıdaki görsel dosyaları bu sayfa ile aynı klasöre (`docs/mobile_prog/`) eklenecek.

![1](1.png)

![2](2.png)

![3](3.png)

![4](4.png)

![5](5.png)

![6](6.png)

![7](7.png)

![8](8.png)

## Yapay zekâ kullanımı

Bu uygulamanın kodunu geliştirirken yapay zekâ asistanından yararlandım. Hangi aşamalarda nasıl kullandığımı ve doğrulama sürecini `docs/AI_KULLANIM_RAPORU.md` dosyasında ayrıntılı olarak yazdım.
