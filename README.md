# Zeyd Süper Market (Market Temizleme)

TikTok ve YouTube canlı yayınları için dikey (9:16) izleyici etkileşim oyunu. Sahne, Three.js (WebGL) ile parlak, gerçekçi bir 3D süpermarket olarak çizilir; kütüphane CDN’den değil, sunucu üzerinden yerel olarak (`/vendor/three`) yüklenir. İzleyiciler beğeni, yorum ve hediyelerle marketi temizler veya kaos çıkarır. Yayıncı yalnızca telefon tarayıcısından oyunu açıp ekran paylaşır.

Telefonda ses için bir kez **🔇 Sesi Aç** düğmesine dokunun (veya ekranın herhangi bir yerine).

## Yerelde çalıştırma

```bash
cp .env.example .env
npm install
npm start
```

Tarayıcıda `http://localhost:3000` adresini açın. Telefondan denemek için `http://BILGISAYAR-IP:3000` kullanın, ardından sayfayı tam ekran yapıp ekran paylaşımıyla yayına verin.

Sağ üstteki ⚙ simgesinden TikTok veya YouTube bağlanır; Oto-Demo ile yayın olmadan önizleme yapılır.

## Render.com ücretsiz kurulum

1. Bu klasörü GitHub’a yükleyin (veya [render.yaml](./render.yaml) ile bir Web Service oluşturun).
2. [Render Dashboard](https://dashboard.render.com) > **New** > **Web Service**.
3. Runtime: **Node**, Build: `npm install`, Start: `npm start`, Plan: **Free**.
4. İsteğe bağlı `YOUTUBE_API_KEY` ekleyin.
5. Deploy sonrası `https://....onrender.com` adresini telefonda açın.
