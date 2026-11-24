🇬🇧

# My E-Commerce Store

My E-Commerce Store is a mobile shopping app built with Expo and React Native. It uses the DummyJSON product catalog to let users search for products, view product details and discounts, and manage a shopping cart. The shopping flow ends with a review of the cart total.

## 1. Getting Started

### 1.1 Requirements

- Node.js 22.13 or later in the 22.x series
- npm
- An internet connection on the device to load product data and images

The project uses Expo SDK 58, React Native 0.88.1, and React 19.3.0.

### 1.2 Install Dependencies

For a fresh copy of the project, run the following command from the project root. It installs the dependencies specified in `package-lock.json`.

```bash
npm ci
```

### 1.3 Run the App

Start the Expo development server from the project root.

```bash
npm start
```

To launch the app directly on an emulator or simulator, use the command for your platform.

| Target                 | Command           |
| ---------------------- | ----------------- |
| Android emulator       | `npm run android` |
| iOS Simulator on macOS | `npm run ios`     |

## 2. Product Catalog

### 2.1 Browse Products

The **Products** screen loads the first 20 products from DummyJSON. Each card displays the product thumbnail, name, price in dollars, and rating. Tapping a card opens the product detail screen.

The **My Cart** button shows the total number of units in the cart. For example, adding three units of the same product changes the label to **My Cart (3)**.

### 2.2 Search the Catalog

As the user types in the search field, the app sends the current search term to DummyJSON. This allows users to find products beyond the first 20 shown on the home screen.

Changing the search term cancels the previous request. Clearing the field loads the first 20 products again.

### 2.3 Loading, Empty Results, and Errors

| State          | Screen behavior                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------- |
| Loading        | A loading indicator appears while the app waits for a response.                                           |
| No matches     | The app displays a message indicating that no products were found.                                        |
| Request failed | The app shows the error and a **Try Again** button that repeats the request with the current search term. |

## 3. Product Details and Pricing

### 3.1 Product Detail Screen

When a user selects a product, the app fetches its details by ID. The screen displays the product image, name, description, category, and rating. The original price appears with a strikethrough, followed by the discount percentage and the discounted price.

Tapping **Add to Cart** adds one unit of the selected product and opens **My Cart**.

### 3.2 Price Calculations

| Displayed value                       | Calculation                                            |
| ------------------------------------- | ------------------------------------------------------ |
| Discounted price on the detail screen | `price × (1 − discountPercentage / 100)`               |
| Cart total                            | Sum of `price × quantity` for all products in the cart |

For example, a product with a list price of **$50.00** and a **20%** discount shows a discounted price of **$40.00** on the detail screen. The cart uses the original unit price of **$50.00**, so adding two units brings the cart total to **$100.00**.

## 4. Shopping Cart

### 4.1 Quantities and Removal

- **Add a product.** Adding the same product again increases the quantity on its existing line. The app identifies products by ID.
- **Change the quantity.** The **+** and **−** buttons adjust the quantity one unit at a time. When the quantity is one, tapping **−** leaves it at one.
- **Remove a product.** **Remove Item** removes all units of the selected product in one action.

The app recalculates the total quantity and total price after each change.

### 4.2 Navigation and Cart Lifetime

**Continue Shopping** returns the user to the catalog and preserves the cart contents. Removing the last product displays an empty-cart message and a **Back to Shopping** button.

The app stores the cart in memory. Its contents remain available when navigating between screens and are cleared when the app restarts.

## 5. Code Structure and Data Flow

### 5.1 Navigation

The entry point in `package.json` is `expo-router/entry`. Expo Router loads the screens from `app/`. The root layout places the catalog, product detail, and cart screens in a navigation stack. `SepetProvider` wraps the stack so all three screens share the same cart.

### 5.2 Product Data

The catalog and detail screens fetch product data directly from DummyJSON.

| Operation                | API endpoint                       |
| ------------------------ | ---------------------------------- |
| Load the initial catalog | `/products?limit=20`               |
| Search for products      | `/products/search?q=<search-term>` |
| Load one product by ID   | `/products/{id}`                   |

### 5.3 Source Files

| File                      | Responsibility                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `app/_layout.js`          | Configures navigation and provides shared cart state to all screens.                                                |
| `app/index.js`            | Loads the catalog, sends search requests, and handles loading, errors, and empty results.                           |
| `components/UrunKarti.js` | Renders the thumbnail, name, price, and rating on each product card.                                                |
| `app/urun/[id].js`        | Reads the ID from the route, fetches product details, calculates the discounted price, and handles **Add to Cart**. |
| `context/SepetContext.js` | Manages cart items and quantities, calculates totals, and exposes these values and operations through `useSepet()`. |
| `app/sepet.js`            | Displays cart items, quantity controls, the total price, and the empty-cart view.                                   |

🇹🇷

# E-Ticaret Mağazam

E-Ticaret Mağazam, DummyJSON ürün kataloğunu kullanan bir Expo ve React Native mobil uygulamasıdır. Kullanıcı ürün arayabilir, bir ürünün açıklamasını ve indirimli fiyatını inceleyebilir, ardından ürünü sepete ekleyip adetleri değiştirebilir. Alışveriş akışı sepet toplamının görüntülenmesiyle sona erer. Sepet uygulama açıkken bellekte tutulur ve uygulama yeniden başlatıldığında boş açılır.

## Kurulum ve çalıştırma

Proje Expo SDK 58, React Native 0.88.1 ve React 19.3.0 kullanır. Node.js 22 serisinde 22.13 veya üzeri bir sürüm ve npm ile çalıştırılabilir. Ürünleri ve görselleri yüklemek için cihazın internete erişmesi gerekir.

Bu kopyada bağımlılıklar kurulu. Geliştirme sunucusunu proje kökünde şu komutla başlatın.

```bash
npm start
```

Temiz bir kopyada önce `npm ci` ile kilit dosyasındaki bağımlılıkları kurun. Geliştirme sunucusunu doğrudan Android emülatörü için başlatmak üzere `npm run android`, macOS üzerinde iOS simülatörü için `npm run ios` komutunu kullanabilirsiniz.

## Katalog ve arama

**Ürünler** ekranı açıldığında uygulama DummyJSON’dan ilk 20 ürünü ister. Her kartta ürünün küçük görseli, adı, dolar cinsinden fiyatı ve puanı yer alır. Sağ üstteki **Sepetim** düğmesi sepetteki toplam adedi gösterir. Örneğin aynı üründen üç tane eklendiğinde düğmede **Sepetim (3)** yazar.

**Ürün ara...** alanına yazdıkça uygulama arama metnini DummyJSON’a gönderir. Böylece ilk 20 ürünün dışındaki eşleşmeler de bulunabilir. Metin değiştiğinde önceki istek iptal edilir. Alan temizlendiğinde ilk 20 ürün yeniden yüklenir. İstek sürerken yükleme göstergesi, eşleşme yoksa “Gösterilecek ürün bulunamadı.” mesajı görünür. Liste yüklenemezse **Tekrar Dene** düğmesi güncel aramayı tekrar gönderir.

## Ürün detayı ve fiyatlandırma

Bir karta dokunulduğunda uygulama, ürünün kimliğiyle güncel detaylarını ister. Ekranda ürünün görseli, açıklaması, kategorisi ve puanı görünür. Liste fiyatının üzeri çizilidir. Hemen altında indirim yüzdesi ve indirimli fiyat yer alır. **Sepete Ekle** düğmesi üründen bir adet ekler ve **Sepetim** ekranını açar.

| Gösterilen değer          | Hesaplama                                                     |
| ------------------------- | ------------------------------------------------------------- |
| Detaydaki indirimli fiyat | `price × (1 − discountPercentage / 100)`                      |
| Sepet toplamı             | Her ürün için `price × adet` hesaplanır ve sonuçlar toplanır. |

Örneğin liste fiyatı 50 dolar, indirimi %20 olan bir ürünün detayında **$40.00** görünür. Sepet birim fiyatı olarak **$50.00** kullanıldığı için bu üründen iki adet eklendiğinde toplam **$100.00** olur.

## Sepet işlemleri

- Aynı ürün tekrar eklendiğinde mevcut satırın adedi bir artar. Ürünler kimliklerine göre eşleştirilir.
- **+** ve **−** düğmeleri adedi birer birer değiştirir. Adet 1 iken **−** düğmesine basılırsa ürün sepette kalır. **Ürünü Sil** seçilen ürünün tüm adetlerini tek seferde kaldırır.
- Her değişiklikte toplam adet ve tutar yeniden hesaplanır. **Alışverişe Devam Et** kataloğu açar ve sepetteki ürünleri korur. Son ürün silindiğinde “Sepetiniz boş.” mesajı ve **Alışverişe Dön** düğmesi görünür.

## Kod ve veri akışı

Uygulamanın giriş noktası `package.json` içindeki `expo-router/entry` değeridir. Expo Router ekranları `app/` klasöründen yükler. Katalog ve detay ekranları ürün verisini doğrudan DummyJSON’dan alır. Sepet işlemleri ise cihazdaki ortak React durumunu günceller.

| Dosya                     | Görevi                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `app/_layout.js`          | Üç ekranı bir gezinme yığınında tanımlar. `SepetProvider` tüm ekranları sarar ve ekran geçişlerinde sepeti korur.                     |
| `app/index.js`            | Liste için `/products?limit=20`, arama için `/products/search?q=…` isteğini gönderir. Yükleme, hata ve boş sonuç durumlarını yönetir. |
| `components/UrunKarti.js` | Listedeki tek bir ürünün görselini, adını, fiyatını ve puanını gösterir.                                                              |
| `app/urun/[id].js`        | Rotadan aldığı kimlikle `/products/{id}` isteğini gönderir, indirimi hesaplar ve seçilen ürünü sepete aktarır.                        |
| `context/SepetContext.js` | Ürün ekleme, silme, adet değiştirme ve toplam hesaplama işlemlerini tanımlar. Ekranlar bu verilere `useSepet()` ile erişir.           |
| `app/sepet.js`            | Sepet satırlarını, adet kontrollerini ve toplam tutarı gösterir.                                                                      |
