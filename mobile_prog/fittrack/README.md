# FitTrack — Mobil Fiziksel Aktivite Takip Uygulaması

FitTrack, kullanıcıların günlük yürüyüş, koşu ve bisiklet aktivitelerini takip edebildiği; adım, süre, GPS rotası, tahmini kalori, cihaz sensörleri, rozetler ve yerel bildirimlerle desteklenen React Native (Expo Router) ve Firebase tabanlı bir mobil aktivite takip uygulamasıdır.

## Uygulamanın Amacı

Kullanıcıların fiziksel aktivitelerini kolayca kaydetmesini, günlük adım hedeflerine göre ilerlemelerini takip etmesini, GPS ile rota ve mesafe ölçümü yapmasını, geçmiş kayıtlarını yönetmesini ve başarı rozetleri ile motivasyon kazanmasını sağlamaktır.

## Modüller ve Özellikler

- **Kimlik Doğrulama (`app/(auth)/`):** E-posta ve şifre ile kayıt olma (`kayit.js`) ve giriş yapma (`giris.js`), AsyncStorage ile kalıcı oturum yönetimi (`AuthContext.js`).
- **Ana Sayfa / Dashboard (`app/(main)/dashboard.js`):** Günlük adım hedefi göstergesi, günlük mesafe, kalori, aktif süre ve rozet özeti, hızlı gezinme butonları.
- **Canlı Aktivite Takibi (`app/(main)/aktivite.js` & `hooks/useWorkout.js`):** Kronometre, GPS rota ve mesafe takibi (`expo-location`), Pedometer adım sayımı (`expo-sensors`) ve manuel aktivite kaydı.
- **Aktivite Geçmişi (`app/(main)/gecmis.js`):** Aktivite türüne göre filtreleme, GPS rota haritası görüntüleme (`RotaHaritasi.js`), kayıt düzenleme/silme (CRUD) ve rozet tetikleme.
- **Ayrıntılı İstatistikler (`app/(main)/istatistik.js`):** Günlük, haftalık ve aylık adım grafikleri (`react-native-svg`) ve aktivite türü dağılımı.
- **Başarı Rozetleri (`app/(main)/rozetler.js` & `constants/badges.js`):** İlk Adım, Hedef Avcısı, Kaşif, İstikrar, Aktif Hafta ve Maraton Yolcusu rozetlerinin otomatik kazanılması ve Firestore'da saklanması.
- **Cihaz Sensörleri (`app/(main)/sensorler.js`):** Accelerometer ve Gyroscope sensör verilerinin canlı incelenmesi.
- **Profil ve Bildirimler (`app/(main)/profil.js` & `services/notificationService.js`):** Günlük adım hedefi güncelleme ve yerel hatırlatma bildirimleri (`expo-notifications`).

## Kullanılan Teknolojiler

- **Çatı & Yönlendirme:** React Native (`0.88.2`), Expo (`~58.1.3`), Expo Router (`~58.1.0`), React (`19.3.0`)
- **Backend & Depolama:** Firebase Authentication, Cloud Firestore (`firebase ^13.5.1`), `@react-native-async-storage/async-storage`
- **Cihaz Donanımı & Harita:** `expo-location`, `expo-sensors`, `expo-notifications`, `expo-haptics`, `react-native-maps`, `react-native-svg`
- **Arayüz & Tipografi:** `@expo-google-fonts/marck-script`, `@expo-google-fonts/andika`, `@expo/vector-icons` (Ionicons), pastel renk teması (`constants/theme.js`)

## Güncel Klasör Yapısı

```text
fittrack/
├── app/
│   ├── _layout.js
│   ├── index.js
│   ├── (auth)/
│   │   ├── _layout.js
│   │   ├── giris.js
│   │   └── kayit.js
│   └── (main)/
│       ├── _layout.js
│       ├── aktivite.js
│       ├── dashboard.js
│       ├── gecmis.js
│       ├── istatistik.js
│       ├── profil.js
│       ├── rekorlar.js
│       ├── rozetler.js
│       └── sensorler.js
├── assets/
├── components/
│   ├── HedefGostergesi.js
│   ├── RotaHaritasi.js
│   └── UI.js
├── config/
│   └── firebase.js
├── constants/
│   ├── badges.js
│   └── theme.js
├── context/
│   └── AuthContext.js
├── docs/
│   └── AI_KULLANIM_RAPORU.md
├── hooks/
│   ├── useFitTrack.js
│   └── useWorkout.js
├── services/
│   ├── firestoreService.js
│   └── notificationService.js
├── utils/
│   ├── calculations.js
│   ├── records.js
│   └── shareActivity.js
├── .gitignore
├── app.json
├── firestore.rules
├── package.json
└── README.md
```

## Kurulum ve Çalıştırma Komutları

Proje bağımlılıklarını yüklemek, Expo yapılandırmasını kontrol etmek ve geliştirme sunucusunu başlatmak için:

```bash
npm install
npx expo-doctor
npx expo start --go --clear
```

## Firebase Bağlantı Adımları

1. [Firebase Console](https://console.firebase.google.com/) üzerinden yeni bir proje oluşturun.
2. Proje içinde bir **Web App** ekleyin ve verilen `firebaseConfig` bilgilerini kopyalayın.
3. `config/firebase.js` dosyasındaki placeholder değerlerini (`KENDI_API_KEY_DEGERINIZ`, `KENDI_PROJECT_ID_DEGERINIZ` vb.) kendi proje bilgilerinizle güncelleyin.
4. **Authentication > Sign-in method** bölümünden **Email/Password** sağlayıcısını etkinleştirin.
5. **Cloud Firestore** veritabanını oluşturun ve aşağıdaki güvenlik kurallarını yayınlayın.

## Firestore Güvenlik Kuralları (`firestore.rules`)

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function isOwner(uid) {
      return request.auth != null
        && request.auth.uid == uid;
    }

    function isStr(v, maxLen) {
      return v is string
        && v.size() > 0
        && v.size() <= maxLen;
    }

    function isNum(v, minVal, maxVal) {
      return v is number
        && v >= minVal
        && v <= maxVal;
    }

    // Değiştirilemeyen alan: kayıt varsa aynı kalmalı
    function same(data, existing, key) {
      return !(key in existing)
        || (key in data && data[key] == existing[key]);
    }

    // ---------- Kullanıcı profili ----------
    function validUser(data) {
      return data.keys().hasAll([
          'name', 'email', 'dailyGoal',
          'reminderEnabled', 'reminderHour', 'reminderMinute'
        ])
        && data.keys().hasOnly([
          'name', 'email', 'dailyGoal',
          'reminderEnabled', 'reminderHour', 'reminderMinute',
          'createdAt'
        ])
        && isStr(data.name, 80)
        && isStr(data.email, 160)
        && isNum(data.dailyGoal, 1, 100000)
        && data.reminderEnabled is bool
        && isNum(data.reminderHour, 0, 23)
        && isNum(data.reminderMinute, 0, 59)
        && (!('createdAt' in data) || data.createdAt is timestamp);
    }

    // ---------- Aktivite ----------
    function validActivity(data) {
      return data.keys().hasAll([
          'type', 'steps', 'duration', 'distance',
          'calories', 'speed', 'date', 'createdAt'
        ])
        && data.keys().hasOnly([
          'type', 'steps', 'stepSource', 'duration',
          'distance', 'distanceSource', 'calories', 'speed',
          'date', 'goalAtSave', 'route', 'createdAt'
        ])
        && data.type in ['Yürüyüş', 'Koşu', 'Bisiklet']
        && isNum(data.steps, 0, 1000000)
        && isNum(data.duration, 0, 259200)
        && isNum(data.distance, 0, 5000)
        && isNum(data.calories, 0, 100000)
        && isNum(data.speed, 0, 500)
        && isStr(data.date, 10)
        && data.createdAt is timestamp
        && (!('stepSource' in data)
            || data.stepSource in ['sensor', 'manual', 'none'])
        && (!('distanceSource' in data)
            || data.distanceSource in ['gps', 'manual', 'step_estimate'])
        && (!('goalAtSave' in data)
            || isNum(data.goalAtSave, 1, 100000))
        && (!('route' in data)
            || (data.route is list && data.route.size() <= 20000));
    }

    // ---------- Rozet ----------
    function validAchievement(data) {
      return data.keys().hasAll(['name', 'earnedAt'])
        && data.keys().hasOnly(['name', 'earnedAt'])
        && isStr(data.name, 100)
        && data.earnedAt is timestamp;
    }

    match /users/{uid} {
      allow read: if isOwner(uid);
      allow create: if isOwner(uid)
        && validUser(request.resource.data);
      allow update: if isOwner(uid)
        && validUser(request.resource.data)
        && same(request.resource.data, resource.data, 'createdAt');
      allow delete: if false;

      match /activities/{activityId} {
        allow read, delete: if isOwner(uid);
        allow create: if isOwner(uid)
          && validActivity(request.resource.data);
        allow update: if isOwner(uid)
          && validActivity(request.resource.data)
          && same(request.resource.data, resource.data, 'type')
          && same(request.resource.data, resource.data, 'date')
          && same(request.resource.data, resource.data, 'createdAt');
      }

      match /achievements/{badgeId} {
        allow read: if isOwner(uid);
        allow create: if isOwner(uid)
          && validAchievement(request.resource.data);
        allow update, delete: if false;
      }
    }

    // Tanımlı yollar dışındaki her şeyi kapat
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## Güvenlik ve Gizlilik Notları

- `config/firebase.js` deposunda yalnızca placeholder değerleri tutulmaktadır; gerçek servis hesapları, `.env` dosyaları, `google-services.json`, `GoogleService-Info.plist` ve `*serviceAccount*.json` dosyaları `.gitignore` ile sürüm kontrolü dışında bırakılmıştır.
- Aktivite paylaşımında GPS koordinatları varsayılan olarak metne eklenmez; yalnızca kullanıcının açık onayı (`Switch`) ile dahil edilir.
