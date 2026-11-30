# Market Temizleme

TikTok ve YouTube canlı yayınları için dikey (9:16) izleyici etkileşim oyunu. Sahne, Three.js (WebGL) ile geniş ve gerçekçi bir 3D süpermarket olarak çizilir; kütüphane CDN’den değil, sunucu üzerinden yerel olarak (`/vendor/three`) yüklenir. İzleyiciler beğeni, yorum ve hediyelerle marketi temizler veya kaos çıkarır. Yayıncı yalnızca telefon tarayıcısından oyunu açıp ekran paylaşır.

## Yerelde çalıştırma

```bash
cp .env.example .env
npm install
npm start
```

Tarayıcıda `http://localhost:3000` adresini açın. Telefondan denemek için bilgisayarınız ve telefonunuz aynı ağdaysa `http://BILGISAYAR-IP:3000` kullanın, ardından sayfayı tam ekran yapıp ekran paylaşımıyla yayına verin.

Sağ üstteki ⚙ simgesinden:

- **TikTok:** `@kullaniciadi` yazıp Bağlan
- **YouTube:** canlı yayın linki veya video ID + API anahtarı yazıp Bağlan
- **Oto-Demo:** yayın yokken oyunun nasıl durduğunu görmek için
- Ses ve elle test butonları

Aynı gün yalnızca bir platform bağlanır; ertesi gün ayarlardan diğerine geçmeniz yeterlidir.

## Render.com ücretsiz kurulum

1. Bu klasörü GitHub’a yükleyin (veya [render.yaml](./render.yaml) ile bir Web Service oluşturun).
2. [Render Dashboard](https://dashboard.render.com) > **New** > **Web Service** > deposunu seçin.
3. Runtime: **Node**, Build: `npm install`, Start: `npm start`, Plan: **Free**.
4. Environment: isteğe bağlı `YOUTUBE_API_KEY` ekleyin (YouTube kullanacaksanız). TikTok için anahtar gerekmez.
5. Deploy bittikten sonra size verilen `https://....onrender.com` adresini telefonda açın.

Ücretsiz planda servis bir süre işlemeyince uykuya geçebilir; yayından 1 dakika önce adresi açmanız yeterlidir. YouTube API anahtarını ayarlarda da girebilirsiniz; sunucu ortam değişkeni varsa o da kullanılır.

## YouTube API anahtarı

[Google Cloud Console](https://console.cloud.google.com/) içinde yeni bir proje açın, **YouTube Data API v3**’ü etkinleştirin ve bir API anahtarı oluşturun. Anahtarı `.env` dosyasına, Render ortam değişkenine veya oyunun ayar penceresine yapıştırın.

## Notlar

- TikTok hesabının yayın anında canlı olması gerekir.
- YouTube için yayın URL’si veya 11 karakterlik video ID’si yeterlidir; sohbetin açık olduğundan emin olun.
- Büyük hediyeler (varsayılan: 10+ elmas veya 5 USD+ Super Chat) kaos olayı tetikler; küçük hediyeler süper vakumla temizler.
