# Sunum notları: Altın Pusulası (15 dakika, 12 slayt)

**Sunumu açmak:** https://03betulpehlivan.github.io/turkey-gold-price-forecast/sunum.html

- **F** tuşu tam ekran yapar.
- **→ / boşluk / tıklama** sonraki slayta geçer, **←** bir önceki slayta döner.
- Sayılar her sabah kendiliğinden güncellenir. Sunum sabahı ayrıca bir şey yapmana gerek yok.
- İnternet yoksa yedek olarak `docs/Sunum_Yedek.pdf` dosyasını aç.

Süreler yaklaşıktır. Toplam yaklaşık 14 dakika sürer; geriye 1 dakika pay kalır.

---

### 1. Kapak (30 sn)
"Herkesin merak ettiği bir soruyla başlıyorum: gram altın yarın ne olacak?"

Sağ alttaki canlı rozeti göster: "Buradaki fiyat bu sabahki gerçek veri. Sunum boyunca gördüğünüz sayılar, sistemin her sabah kendi ürettiği sayılar."

### 2. Problem (1 dk)
Grafik: 2026 yılında her iş günü gram altının kapanış fiyatı.

"Bu yıl altın en düşük ve en yüksek değeri arasında çok büyük bir yol aldı. Bir günde ortalama ± şu kadar TL oynuyor. Elinde altın olan ya da almak isteyen herkes için yarının ne getireceği önemli."

### 3. Gerçekçi hedef (1 dk)
"Önce dürüst bir gözlem: yarının fiyatını kuruşu kuruşuna bilmek mümkün değil. En iyi modelimizin tek fiyat tahmini, 'yarın bugünle aynı olur' demekten yalnızca yüzde birkaç daha iyi."

"Bu yüzden iki doğru soru sorduk: fiyat büyük ihtimalle hangi aralıkta olacak, ve bugün yükselir mi?"

### 4. Önce kural, sonra sınav (1 dk 15 sn)
"Projenin en önemli kuralı şu: yöntemleri yalnızca 2012–2022 verisiyle tasarladık ve seçtik. 2023–2026 dönemini hiç görmeden kenara ayırdık. Kazanan yöntemi bu 4 yılda yalnızca bir kez sınadık ve sonuca bakıp hiçbir şeyi değiştirmedik."

"21 Ekim'den beri ise sistem her sabah tahminini, gerçek fiyat belli olmadan kaydediyor. Kayıtlar yalnızca sona eklenir; silinemez ve düzeltilemez. Veriler TCMB EVDS'den otomatik çekiliyor."

### 5. 16 yöntem yarıştı (1 dk 30 sn)
"Basit istatistikten yapay zekâya kadar 16 yöntemi aynı kurallarla yarıştırdık. Çubuklar, en basit yönteme (geçmişteki sabit aralığa) göre ne kadar iyi olduklarını gösteriyor."

Yarın / 3 gün / 5 gün düğmelerine tıklayarak göster:
- "Yarın için ARIMA-GARCH kazandı."
- "3 ve 5 gün için ARIMA-GARCH ile yapay zekâ modeli Chronos'un birleşimi kazandı."

"Soluk yazılanlar elendi. Aralıkları ya çok dar ya çok geniş kaldı, yani 10 günde 8 tutma hedefinden çok saptılar."

### 6. Sonuç 1: aralık tahmini (1 dk 30 sn)
"Kazanan modeller hiç görmedikleri 4 yılda gerçek fiyatı 10 günün yaklaşık 8'inde tahmin edilen aralığın içinde yakaladı. Hedefimiz de buydu."

"Üstelik aralıkları basit yöntemden yüzde 25–30 daha dar. Daha dar aralık, daha kullanışlı bilgi demek. Bu farkın şans olmadığını istatistik testi de gösteriyor: p değeri çok küçük."

### 7. 2026 grafiği (1 dk)
"Altın bant, her gün bir gün önceden çizilen aralık; beyaz çizgi gerçekleşen fiyat. Kırmızı noktalar fiyatın aralığın dışına çıktığı günler. Gördüğünüz gibi ani sıçrama günleri dışında fiyat bandın içinde kalıyor."

### 8. Canlı karne (1 dk)
"Bu artık geçmiş değil, gerçek hayat. 21 Ekim'den beri her sabah yapılan tahminler kayıtlı. Yeşil noktalar tutan, kırmızılar tutmayan tahminler. Bu karne de sınavdaki gibi 10 günde yaklaşık 8 tutuyor."

### 9. Yön tahmini nasıl çalışıyor? (1 dk 15 sn)
"İkinci soruya geçelim: bugün yükselir mi?"

Akışı soldan sağa anlat:
- "Borsa İstanbul akşam kapanıyor."
- "Gece dünyada ons altın ve dolar kuru değişmeye devam ediyor."
- "Sabah 07:30'da bu gece fiyatlarıyla gram altının olması gereken değeri hesaplıyoruz: ons × dolar ÷ 31,1035."
- "Bu değer dünkü kapanıştan yüksekse gram altın gün içinde genellikle yukarı yetişiyor."

### 10. Yön sınavı (1 dk 15 sn)
"Bu kuralı da 2022'ye kadarki veriyle kurduk ve 2023–2026'da bir kez sınadık."

"Kesikli çizgi yazı-tura, yani yüzde 50. 'Güçlü yükseliş' dediğimiz günlerin yaklaşık 10'da 8'inde altın gerçekten yükseldi. Genel olarak yön yüzde 63 doğru bilindi."

### 11. Canlı: bugün (1 dk 30 sn) ★ en etkili an
"Şimdi bu sabahki gerçek tahmine bakalım." Slaytı oku:
- Bugünün yön tahmini ve bu sinyalin geçmişteki doğruluk oranı,
- yarın için büyük ihtimalle fiyat aralığı,
- canlı yön karnesindeki ✓ ve ✗ noktaları.

"Bu tahmin bu sabah, gün başlamadan, değiştirilemez biçimde kaydedildi. Akşam sonucu siteden hep birlikte görebiliriz."

### 12. Özet (45 sn)
Üç satırı tek tek oku:
1. Aralık tahmini, hiç görmediği 4 yılda yaklaşık 10 günün 8'inde tuttu.
2. Yön tahmini, yazı-turadan belirgin şekilde iyi.
3. Her şey her gün otomatik ve herkese açık.

"Site adresi ekranda; isteyen telefonundan şimdi bakabilir. Teşekkür ederim, sorularınızı alabilirim."

---

## Olası jüri soruları

**"Yüzde 63 az değil mi?"**
"Altın fiyatı için yazı-tura yüzde 50'dir. Güçlü sinyal günlerinde oran yüzde 79'a çıkıyor. Bu sonuç, hiç görülmemiş 4 yıllık veride ve önceden yazılmış kuralla elde edildi."

**"Bunu bilen herkes zengin olmaz mı?"**
"Sabah gördüğümüz fark, gece dünya piyasasında zaten olmuş bir hareket. Kuyumcu fiyatları da buna göre güncelleniyor. Biz bunu bir al-sat sistemi olarak değil, fiyatın nereye gittiğini anlatan bir gösterge olarak sunuyoruz. Yatırım tavsiyesi değildir."

**"Neden yapay zekâ kazanmadı?"**
"Yarın için klasik ARIMA-GARCH daha iyiydi. 3 ve 5 gün için en iyi sonucu yapay zekâ modeli Chronos ile ARIMA-GARCH'ın birleşimi verdi. Seçimi biz yapmadık, aynı kurallarla yapılan yarışma yaptı."

**"Sonuçları sonradan düzeltmediğinizi nereden bileceğiz?"**
"Kurallar sınavdan önce yazılıp kaydedildi. Canlı kayıtlar yalnızca sona eklenen dosyalarda ve GitHub geçmişinde tarihli olarak duruyor. Herkes kontrol edebilir."

**"Hangi veriler kullanıldı?"**
"TCMB EVDS'den Borsa İstanbul gram altın kapanışları, dünya ons fiyatı ve dolar kuru. Hepsi her iş günü otomatik çekiliyor."
