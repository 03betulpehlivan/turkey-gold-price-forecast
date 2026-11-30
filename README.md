# Gram Altın Fiyat Aralığı Tahmini

[![tests](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/tests.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/tests.yml)
[![integrity](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/integrity.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/integrity.yml)
[![sabah-bulut](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/sabah_bulut.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/sabah_bulut.yml)
[![Canlı site](https://img.shields.io/badge/canl%C4%B1%20site-GitHub%20Pages-2f6f5e)](https://03betulpehlivan.github.io/turkey-gold-price-forecast/)

Gram altının **1, 3 ve 5 işlem günü sonra hangi fiyat aralığında olacağını** tahmin eden, tahminlerini gerçek fiyat belli olmadan kaydeden ve ne kadar tuttuğunu herkese açık biçimde gösteren bir sistem.

> *English summary: A forecasting system for the Turkish gram gold price. It predicts 80% and 95% price ranges for 1, 3 and 5 trading days ahead. On unseen 2023–2026 data, its 95% ranges contained the actual price on 94.7–96.2% of days, while its 80% ranges were 25–29% narrower than a naive baseline. Since October 2026, every forecast is recorded automatically on GitHub Actions before the outcome is known, scored when the price is published, and shown on a public website.*

**Selçuk Üniversitesi Bilgisayar Mühendisliği bitirme projesi** · Fatma Betül Pehlivan
📄 Ayrıntılı rapor: [docs/danisman_raporu.md](docs/danisman_raporu.md) · 🌐 Canlı site: https://03betulpehlivan.github.io/turkey-gold-price-forecast/

---

## İçindekiler

- [Hızlı bakış](#hızlı-bakış)
- [Ne yapıyor?](#ne-yapıyor)
- [Nasıl çalışıyor?](#nasıl-çalışıyor)
- [Temel kavramlar](#temel-kavramlar)
- [Sınav sonuçları (2023–2026)](#sınav-sonuçları-20232026)
- [Canlı karne (ileriye dönük)](#canlı-karne-ileriye-dönük)
- [Bulutta otomatik çalışma](#bulutta-otomatik-çalışma)
- [Güvenilirlik ve dürüstlük önlemleri](#güvenilirlik-ve-dürüstlük-önlemleri)
- [Denenip işe yaramayanlar](#denenip-işe-yaramayanlar)
- [Web arayüzü](#web-arayüzü)
- [Sonraki aşama](#sonraki-aşama)
- [Kurulum ve kullanım](#kurulum-ve-kullanım)
- [Proje yapısı](#proje-yapısı)
- [Teknik özet](#teknik-özet)
- [Raporlar](#raporlar)

## Hızlı bakış

| | |
| --- | --- |
| **Ne tahmin ediliyor?** | Borsa İstanbul fiziki gram altın kapanış fiyatının 1, 3 ve 5 işlem günü sonraki aralığı |
| **Hangi aralıklar?** | %80 ve %95 olasılıklı fiyat aralıkları |
| **Veri** | TCMB EVDS (resmî kaynak), 2009 sonrası |
| **Kazanan modeller** | 1 gün: ARIMA-GARCH · 3 ve 5 gün: ARIMA-GARCH + Chronos |
| **Sınav sonucu** | %95 aralık sınav döneminde %94,7–96,2 tuttu; %80 aralık basit yöntemden %25–29 daha dar |
| **Canlı kayıt** | 21 Ekim 2026'dan beri her iş günü, gerçek fiyat belli olmadan, değiştirilemez biçimde |
| **Çalıştığı yer** | GitHub Actions (bilgisayar kapalıyken de çalışır) ve GitHub Pages |
| **Otomatik test** | 700'den fazla test, her kod değişikliğinde |

## Ne yapıyor?

Gerçek bir örnek:

> 20 Ekim 2026 kapanışı 6.560 TL.
> Sistem, bir sonraki işlem günü için şunu söyledi: **%80 olasılıkla 6.490 – 6.675 TL**, **%95 olasılıkla 6.414 – 6.753 TL** arasında.
> 21 Ekim kapanışı **6.575 TL** oldu; iki aralığın da içinde kaldı.

Sistem fiyatın yönünü tahmin etmez; çünkü testlerde hiçbir model "yarın altın yükselecek mi?" sorusunda yazı-turadan iyi olmadı. Bunun yerine fiyatın **ne kadar oynayacağını** tahmin eder ve bunu bir aralığa çevirir. Tıpkı hava durumunun "yarın kesin yağmur" demek yerine "%80 olasılıkla yağmur" demesi gibi.

![Canlı sitenin ana ekranı](docs/figures/site_tahmin.png)

*Canlı sitenin ana ekranı: 27 Kasım 2026 kapanışından sonraki işlem günü için %80 aralık.*

## Nasıl çalışıyor?

Her iş günü aynı döngü kendiliğinden işler:

```mermaid
flowchart LR
    A["TCMB EVDS<br/>fiziki gram altın kapanışı"] --> B["Modeller<br/>ARIMA-GARCH, Chronos"]
    B --> C["%80 ve %95 aralıklar<br/>1, 3 ve 5 gün sonrası"]
    C --> D["Değiştirilemez kayıt<br/>gerçek fiyat belli olmadan"]
    D --> E["Fiyat yayımlanınca<br/>otomatik puanlama"]
    C --> F["Herkese açık site<br/>GitHub Pages"]
    E --> F
```

Aralık şu adımlarla kurulur: model son günlerde fiyatın ne kadar oynadığını ölçer, bunu gelecek günlere taşır ve önce %80, ardından daha emin olmak için %95 aralığa genişletir.

![Adım adım: aralık nasıl kuruluyor](docs/figures/ekran_adim.png)

## Temel kavramlar

- **%80 aralık:** 10 benzer günün yaklaşık 8'inde fiyatın içinde kalması beklenen aralık. Kalan 2 günde dışarı çıkması hata değildir.
- **%95 aralık:** 100 günün yaklaşık 95'inde tutması beklenen, daha geniş aralık.
- **İyi bir aralık** söylediği kadar tutar ve olabildiğince dardır. Çok geniş bir aralık her zaman tutar ama bilgi vermez.
- **Hazırlık dönemi (2012–2022):** bütün modeller denendi, en iyisi seçildi.
- **Sınav dönemi (2023–2026):** seçilen model bu yılları hiç görmeden sınandı.
- **İşlem günü:** kapanış fiyatı oluşan gün. Hafta sonu, resmî tatiller ve arife günleri sayılmaz.

![%80 ve %95 aralık noktalarla](docs/figures/ekran_noktalar.png)

## Sınav sonuçları (2023–2026)

16 model hazırlık döneminde yarıştı. Her ufuk için en iyi model seçildi ve sınav döneminde sınandı:

| Tahmin | Kazanan model | "%95" dediği aralık tuttu | "%80" dediği aralık tuttu |
| --- | --- | --- | --- |
| 1 gün sonra | ARIMA-GARCH | **%94,7** | %77,3 |
| 3 gün sonra | ARIMA-GARCH + Chronos | **%96,2** | %84,3 |
| 5 gün sonra | ARIMA-GARCH + Chronos | **%96,2** | %84,0 |

"%80" aralık 1 günde hedefin biraz altında (biraz dar), 3 ve 5 günde biraz üstünde (biraz geniş, yani temkinli).

Bu sistemin %80 aralıkları, aynı "%80" iddiasıyla, basit bir yöntemin aralıklarından **%25 – %29 daha dar**. Basit yöntem "%80" dediği hâlde %87 – %92 tuttu; yani gereğinden genişti. Fark tesadüf değil (üç ufukta da p < 0,01).

![Aralık genişliği karşılaştırması](docs/figures/yarisma.png)

![Kim kazandı?](docs/figures/ekran_yaris.png)

**Kriz yıllarında:** sistem, fiyat sert hareket etmeye başlayınca aralığı kendiliğinden genişletiyor, ortalık sakinleşince daraltıyor. 2021 kur krizinde bile "%80" dediği aralık %80,9 tuttu. Ani şoklarda (2020 pandemi, 2023) zorlandı ama çökmedi; "%95" dediği aralık o yıllarda da %91 – %92 tuttu.

![Kriz yıllarında aralık genişliği ve tutma oranı](docs/figures/kriz.png)

## Canlı karne (ileriye dönük)

Sınav sonuçları geçmiş veriyle elde edildi. Asıl sınav geleceğin kendisi: sistem **21 Ekim 2026'dan beri** her iş günü tahminini gerçek fiyat belli olmadan kaydediyor, fiyat yayımlanınca kendiliğinden puanlıyor. Kayıtlar [research/tool/canli_aralik_log.csv](research/tool/canli_aralik_log.csv) dosyasında ve sonradan değiştirilemez.

![İleriye dönük karne](docs/figures/canli_karne.png)

**27 Kasım 2026 itibarıyla** 20 iş günü için 60 tahmin kaydedildi. Hedef günü gelmiş 51 tahminin sonucu (kalan 9 tahmin hedef günlerini bekliyor):

| Ufuk | %80 aralık tuttu | %95 aralık tuttu |
| --- | --- | --- |
| 1 gün sonra | 14 / 19 | 17 / 19 |
| 3 gün sonra | 9 / 17 | 16 / 17 |
| 5 gün sonra | 8 / 15 | 15 / 15 |
| **Toplam** | **31 / 51 (%61)** | **48 / 51 (%94)** |

**%95 aralık hedefe yakın; %80 aralık hedefin belirgin altında.** Iskalamaların çoğu iki sert harekette toplandı: 4 Kasım'da kapanış bir günde %3,3 yükseldi (6.305 TL'den 6.516 TL'ye), Kasım ortasında ise 10 Kasım'daki 6.578 TL'den 20 Kasım'daki 6.010 TL'ye indi (yaklaşık %8,6). 3 ve 5 günlük tahminler aynı günleri paylaştığı için bu ıskalamalar birlikte geldi. Örneklem henüz küçük; sağlıklı bir değerlendirme için en az 200 işlem günü hedefleniyor. Bu tablo, sistemin ani şoklara daha hızlı uyum sağlaması gerektiğini gösteriyor ve sonraki aşamanın ana konularından biri bu ([Sonraki aşama](#sonraki-aşama)).

Güncel karne her iş günü [sitede](https://03betulpehlivan.github.io/turkey-gold-price-forecast/) yenilenir.

## Bulutta otomatik çalışma

Kayıt 14 Kasım 2026'dan beri tamamen GitHub Actions üzerinde alınıyor; bilgisayarın açık olması gerekmiyor. Buluta geçişten sonra (16–27 Kasım) her iş günü kayıt alındı; önceki bilgisayar döneminde 6 iş günü kayıt alınamamıştı.

GitHub zamanlanmış görevleri saatlerce geciktirebildiği ya da atlayabildiği için görev her iş günü **11 kez** denenir. Günün kaydı alındıktan sonraki denemeler TCMB'ye hiç bağlanmaz:

```mermaid
flowchart TD
    S["Hafta içi her gün<br/>11 zamanlanmış deneme"] --> K{"Bugünün kaydı<br/>zaten var mı?"}
    K -- Evet --> SON{"Günün son<br/>denemesi mi?"}
    K -- Hayır --> V["TCMB EVDS'den fiyat<br/>en fazla 3 deneme"]
    V -- "Ulaşılamadı" --> N["Bu deneme kayıtsız biter<br/>sonraki deneme alır"]
    V -- "Veri geldi" --> R["Tahmin, kayıt ve commit"]
    R --> W["Site güncellenir"]
    N --> SON
    W --> SON
    SON -- Evet --> B["Bekçi: önceki işlem gününün<br/>kaydı yoksa e-posta gönderir"]
```

Uyarılar yalnızca gerçek bir sorun olduğunda gelir:

| Durum | Uyarı |
| --- | --- |
| TCMB o an yavaş ya da kapalı | Yok; sonraki deneme alır |
| Günün kaydı zaten alınmış | Yok; TCMB'ye bağlanılmaz |
| Gün sonunda kayıt hâlâ yok | **Var**: bekçi e-posta gönderir |
| Kayıt, gönderme ya da site adımında kod hatası | **Var**: hemen |

Depodaki bütün otomatik görevler:

| Görev | Ne zaman | Ne yapar |
| --- | --- | --- |
| `sabah-bulut` | Hafta içi, günde 11 deneme | Fiyatı indirir, tahmini kaydeder, siteyi yayımlar; son denemede bekçi |
| `integrity` | Her gün ve her değişiklikte | Kilitli kodların ve kayıtların değişmediğini denetler |
| `tests` | Kod değiştiğinde | 700'den fazla otomatik testi çalıştırır |
| `security` | Haftada bir ve bağımlılıklar değişince | Python kütüphanelerini bilinen güvenlik açıklarına karşı tarar |
| Dependabot | Ayda bir | Kullanılan GitHub Actions sürümlerini izler, güncelleme önerir |

## Güvenilirlik ve dürüstlük önlemleri

- **Model yalnızca geçmişi görür.** Her ayın başında, o güne kadarki son 3 yılın verisiyle yeniden kurulur ve o ayın günlerini tahmin eder.
- **Hazırlık ve sınav ayrı.** Model 2012–2022'de seçildi; 2023–2026 yalnızca sınav. Sınav dönemi, sonuçlara bakılmadan en son dönem olduğu için belirlendi.
- **Veri uydurulmaz.** Tatil ve arife günleri için fiyat uydurulmaz; olağanüstü günler silinmez. Kaçan bir canlı kayıt sonradan eklenmez.
- **Kayıtlar değiştirilemez.** Her kayıt satırının bir parmak izi (özet değeri) vardır; bir satır sonradan değiştirilirse denetim bunu yakalar.
- **Kilitli kod.** Canlı değerlendirmede kullanılan model kodları kilitlidir; değişirse `integrity` denetimi başarısız olur. Değişiklik gerekirse yeni bir modül yazılır.
- **Sabit sürümler.** GitHub Actions adımları belirli sürümlere sabitlenmiştir; Python kütüphaneleri canlı değerlendirme boyunca bilerek sabit tutulur.
- **Başarısızlıklar da raporlanır.** İşe yaramayan yöntemler ve canlı karnedeki ıskalamalar gizlenmez.

## Denenip işe yaramayanlar

Onları da raporluyorum: fiyatın yönünü tahmin etmek, XGBoost ile aralık tahmini, petrol ve dolar gibi dış piyasa verileri, Fed karar günleri ve finans için hazırlanmış Kronos modeli. Ayrıntılar raporda.

![Bağımsız sınavlar](docs/figures/sinavlar.png)

## Web arayüzü

Arayüz, teknik bilgisi olmayan birinin de anlayabileceği biçimde hazırlandı:

- **Tahmin:** 1, 3, 5 gün ve %80 / %95 seçimi; animasyonlu fiyat cetveli ve sade bir açıklama cümlesi.
- **Aralık ne demek?** Hava durumu benzetmesi, nokta animasyonları, "Aralık çok geniş değil mi?" sorusunun cevabı.
- **Tuttu mu?** Sınav sonuçları, son 15 günü oynatan animasyon, merkez tahminin kaç TL saptığı, bu yıl ve ileriye dönük karne.
- **Kriz yılları**, **nasıl çalışıyor** (adım adım animasyon), **model yarışması** ("Kim kazandı?" animasyonu ve tam tablo), **veri ve incelemeler**, **denenenler** ve **sözlük**.

![Tahminler tuttu mu?](docs/figures/site_tuttu.png)

![Son 15 işlem günü](docs/figures/ekran_son15.png)

## Sonraki aşama

Planlanan çalışmalar (12 ay):

| Adım | İçerik |
| --- | --- |
| Olay günleri | TCMB faiz kararı ve enflasyon açıklama günlerinden bir olay takvimi oluşturmak ve bu günlerde aralığı buna göre ayarlayan bir model geliştirmek |
| Şoka uyum | Beklenmedik büyük hareketlerden sonra aralığı hızla genişleten ve geçmiş ıskalamalara göre kendini ayarlayan bir yöntem geliştirmek |
| Karşılaştırma | Yeni yöntemleri yalnızca hazırlık döneminde seçip sınav döneminde mevcut 16 yöntemle karşılaştırmak |
| Kalıcı sunucu | Web arayüzünü kalıcı bir sunucuya taşımak |
| İleriye dönük değerlendirme | En az 200 işlem günlük canlı kayıtla tutma oranlarını istatistiksel testlerle sınamak |

## Kurulum ve kullanım

Python 3.11 ve Git gerekir.

```powershell
git clone https://github.com/03betulpehlivan/turkey-gold-price-forecast.git
cd turkey-gold-price-forecast
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Chronos modeli isteğe bağlıdır (birkaç yüz MB indirir): `pip install -r requirements-chronos.txt`. 3 ve 5 günlük kazanan yöntem Chronos'u kullanır; kurulu değilse sistem kendiliğinden ARIMA-GARCH'a döner.

Fiziki altın verisi için ücretsiz bir TCMB EVDS anahtarı gerekir. Anahtar yalnızca ortam değişkeninde tutulur, dosyalara yazılmaz:

```powershell
setx EVDS_API_KEY "anahtarınız"
```

Kullanım:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\pano.ps1   # web arayüzü: http://127.0.0.1:8000
python -m src.live.physical_forecast refresh                           # en güncel fiyatı elle indir
python -m src.tool.yarisma --chronos                                   # model yarışması (10-15 dakika)
python -m src.tool.canli_karne karne                                   # ileriye dönük karne
python -m src.report_figures                                           # rapor grafiklerini yeniden çiz
python -m src.ekran_goruntuleri                                        # arayüz görüntülerini yeniden al (pano açıkken; pip install playwright)
python -m unittest discover -s tests                                   # bütün testler (700'den fazla)
```

## Proje yapısı

```
src/tool/      tahmin araçları: model yarışması, ileriye dönük karne, bulut verisi, site, pano servisi
src/web/       web arayüzü (ana ekran ve ayrıntılı araştırma panosu)
src/api/       REST API (FastAPI)
src/db/        Microsoft SQL Server / SQLite veritabanı katmanı
src/data/      veri indirme (TCMB EVDS, Yahoo Finance, Fed takvimi)
src/models/    ilk aşamanın modelleri ve sınavları
src/analysis/  ilk aşamanın araştırma çalışmaları
research/      sonuç dosyaları, tahmin kayıtları
scripts/       bilgisayarda elle çalıştırılan araçlar (pano, yedek)
.github/       GitHub Actions: bulutta karne kaydı ve site, testler, bütünlük ve güvenlik denetimi
tests/         otomatik testler
docs/          rapor ve grafikler
```

## Teknik özet

- **Veri:** TCMB EVDS (fiziki gram altın, 1995'ten beri; çalışmada 2009 sonrası), Yahoo Finance (ons, kur, piyasa göstergeleri), Fed karar takvimi.
- **Modeller:** GARCH ailesi, ARIMA-GARCH, HAR, Markov rejim modeli, XGBoost, Amazon Chronos, Kronos ve birleşimleri.
- **Değerlendirme:** aralık puanı (Winkler), tutma oranı, Kupiec ve Christoffersen testleri, Diebold–Mariano testi.
- **Altyapı:** Python, FastAPI, GitHub Actions (her iş günü veri, tahmin kaydı ve site), GitHub Pages; isteğe bağlı Microsoft SQL Server.
- **Güvenilirlik:** her kod değişikliğinde otomatik testler; kayıtların değiştirilmediğini her gün kontrol eden bütünlük denetimi; kayıt kaçarsa e-posta gönderen bekçi.

## Raporlar

- [Proje raporu](docs/Gram_Altin_Proje_Raporu.pdf): amaç, yöntem, sonuçlar ve literatür taraması tek belgede.
- [Ayrıntılı literatür taraması](docs/Literatur_Taramasi_Raporu.pdf): incelenen 23 çalışma ve projeye yansımaları.
- [Danışman raporu](docs/danisman_raporu.md): sade dille özet.

## Lisans

MIT. Ayrıntılar `LICENSE` dosyasında.

**Bu proje araştırma ve eğitim amaçlıdır. Gösterilen aralıklar yatırım tavsiyesi değil, istatistiksel risk aralığıdır.**
