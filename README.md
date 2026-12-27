<div align="center">

# Altın Pusulası

**Gram Altın Fiyatı İçin Olasılıksal Aralık Tahmin Sistemi**

Borsa İstanbul gram altın kapanış fiyatının önümüzdeki 1, 3 ve 5 iş gününde<br>
büyük ihtimalle hangi iki değer arasında olacağını tahmin eden, her iş günü kendiliğinden çalışan sistem.

[![Canlı site](https://img.shields.io/badge/Canlı_site-aç-d9ab4f?style=for-the-badge)](https://03betulpehlivan.github.io/turkey-gold-price-forecast/)
[![Kullanım kılavuzu](https://img.shields.io/badge/Kullanım_kılavuzu-PDF-2f6f5e?style=for-the-badge)](docs/Kullanim_Kilavuzu.pdf)
[![Proje raporu](https://img.shields.io/badge/Proje_raporu-PDF-555?style=for-the-badge)](docs/Gram_Altin_Proje_Raporu.pdf)
[![Sunum](https://img.shields.io/badge/Sunum-PDF-555?style=for-the-badge)](docs/Gram_Altin_Sunum.pdf)

[![tests](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/tests.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/tests.yml)
[![integrity](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/integrity.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/integrity.yml)
[![sabah-bulut](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/sabah_bulut.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/sabah_bulut.yml)

<a href="https://03betulpehlivan.github.io/turkey-gold-price-forecast/"><img src="docs/figures/site_ilk.jpg" alt="Altın Pusulası ana sayfası" width="100%"></a>

Selçuk Üniversitesi · Teknoloji Fakültesi · Bilgisayar Mühendisliği<br>
Bilgisayar Mühendisliği Uygulamaları dersi projesi<br>
**Fatma Betül Pehlivan** · Danışman: Dr. Öğr. Üyesi Ali Çetinkaya

</div>

---

## Bir bakışta

<table>
<tr>
<td align="center" width="25%"><h3>10 günün 8'i</h3>2023–2026 döneminde %80 aralık, günlerin <b>%77–84'ünde</b> tuttu</td>
<td align="center" width="25%"><h3>99'da 96</h3>Fiyat belli olmadan kaydedilen <b>canlı tahminlerin</b> %95 aralığı tuttu</td>
<td align="center" width="25%"><h3>%25–29 daha dar</h3>En basit yönteme göre <b>daha net</b> bir fiyat aralığı</td>
<td align="center" width="25%"><h3>16 yöntem</h3>Aynı verilerle ve aynı kurallarla <b>yarıştırıldı</b></td>
</tr>
</table>

<sub>Bu sayfadaki bütün sonuçlar 25 Aralık 2026 kapanışına göredir. Güncel sayılar her iş günü <a href="https://03betulpehlivan.github.io/turkey-gold-price-forecast/">sitede</a> yenilenir.</sub>

<details>
<summary><b>Summary in English</b></summary>
<br>

Altın Pusulası ("Gold Compass") is a live probabilistic forecasting system for the Turkish gram gold price. Every business day it publishes 80% and 95% price ranges for 1, 3 and 5 trading days ahead. Sixteen methods were compared on 2012–2022 data; the winners (ARIMA-GARCH for one day, ARIMA-GARCH combined with Amazon Chronos for three and five days) were then evaluated on 2023–2026, a period not used for model selection. There, the 80% ranges held on 77–84% of days and the 95% ranges on 95–96%, while being 25–29% narrower than a fixed-width baseline (Diebold–Mariano p < 0.01). Since 21 October 2026 every forecast is recorded before the outcome is known; as of 25 December, 96 of 99 scored forecasts fell inside their 95% range and 76 inside their 80% range. A morning direction signal is also published, but it is at an early stage and is still being monitored. This is a student project, not investment advice.
</details>

## Konu başlıkları

- [Proje ne yapıyor?](#proje-ne-yapıyor)
- [Sitede neler var?](#sitede-neler-var)
- [Sistem nasıl çalışıyor?](#sistem-nasıl-çalışıyor)
- [Yarışan yöntemler](#yarışan-yöntemler)
- [Sonuçlar](#sonuçlar)
- [Yön tahmini](#yön-tahmini)
- [Sonuçlara neden güvenilebilir?](#sonuçlara-neden-güvenilebilir)
- [Kurulum](#kurulum)
- [Proje yapısı ve teknolojiler](#proje-yapısı-ve-teknolojiler)
- [Belgeler](#belgeler)
- [Sınırlar](#sınırlar)

---

## Proje ne yapıyor?

Yarının altın fiyatını kuruşu kuruşuna bilmek mümkün değildir. Projenin ilk aşamasında doğrusal model, XGBoost ve LSTM ile tek bir fiyat tahmin edilmeye çalışıldı; hiçbiri "yarın fiyat bugünkü gibi olur" demekten belirgin biçimde iyi çıkmadı.

Buna karşılık fiyatın **ne kadar oynayacağı** tahmin edilebiliyor. Altın sakin günlerde az, hareketli günlerde çok oynar ve bu dönemler birbirini izler. Altın Pusulası bu özellikten yararlanır ve tek bir fiyat yerine **bir aralık** verir:

> 25 Aralık 2026 Cuma günü 1 gram altın **6.050 TL**'den kapandı. Sistem, 28 Aralık Pazartesi kapanışının **5.980 ile 6.150 TL** arasında olmasını bekliyor. Bu bir %80 aralıktır: böyle 10 tahminin yaklaşık 8'inin tutması beklenir.

| Terim | Anlamı |
| --- | --- |
| **%80 aralık** | Böyle 10 tahminin yaklaşık 8'inde fiyatın içinde kalması beklenen aralık |
| **%95 aralık** | Daha geniş ve daha temkinli aralık; 100 tahminin yaklaşık 95'inin tutması beklenir |
| **Tuttu** | Gerçek kapanış fiyatı, verilen aralığın içinde kaldı |
| **İş günü** | Hafta sonu, resmî tatil ve arife günleri sayılmaz |

---

## Sitede neler var?

**Adres:** https://03betulpehlivan.github.io/turkey-gold-price-forecast/

Site telefonda ve bilgisayarda açılır; üyelik ya da kurulum gerekmez. Bütün bölümler [kullanım kılavuzunda](docs/Kullanim_Kilavuzu.pdf) ekran görüntüleri ve örneklerle anlatılmıştır.

| Bölüm | Hangi soruyu cevaplar? |
| --- | --- |
| **Bugün** | Gram altın 1, 3 ya da 5 iş günü sonra büyük ihtimalle hangi aralıkta kapanır? |
| **Yükselir mi?** | Dünya piyasasının gece hareketine göre altın bugün yükselir mi? |
| **Grafik** | Geçmişte gerçek fiyat, verilen aralığın içinde kaldı mı? |
| **Hesapla** | Elimdeki altın ya da param bugün ne eder, birkaç gün sonra ne kadar edebilir? |
| **Karne** | Tahminlerin kaçı tuttu? |
| **Modeller** | Hangi yöntemler denendi, hangisi neden kazandı? |
| **[Ayrıntılı analiz](https://03betulpehlivan.github.io/turkey-gold-price-forecast/analiz.html)** | Kriz yılları, istatistik testleri, işe yaramayan denemeler ve sözlük |

**Grafik.** Sarı alan sistemin verdiği aralığı, beyaz çizgi gerçek fiyatı gösterir.

<img src="docs/figures/site_grafik.jpg" alt="Verilen aralık ve gerçek fiyat, son 3 ay" width="100%">

<details>
<summary><b>Hesaplayıcı: 10 gram altın ne eder?</b></summary>
<br>
<img src="docs/figures/site_hesap.jpg" alt="Hesaplayıcı bölümü" width="100%">
</details>

<details>
<summary><b>Yıl takvimi: 2026'nın her günü</b></summary>
<br>

Her kare bir iş günüdür. 2026'daki 243 iş gününün 190'ında fiyat %80 aralığın, 232'sinde %95 aralığın içinde kaldı. Bu hesap geriye dönük yapılmıştır; model her gün için yalnızca o güne kadarki fiyatları görmüştür.

<img src="docs/figures/site_takvim.jpg" alt="2026 yılının her günü" width="100%">
</details>

---

## Sistem nasıl çalışıyor?

```mermaid
flowchart LR
    V["Veri<br/>TCMB EVDS<br/>günlük kapanış fiyatı"] --> G["Günlük değişim<br/>fiyat yüzde kaç oynadı?"]
    G --> M["Model<br/>son 750 iş gününden<br/>öğrenir"]
    M --> A["Aralık<br/>%80 ve %95 sınırları"]
    A --> K["Kayıt<br/>fiyat belli olmadan"]
    K --> S["Site<br/>yayımlanır"]
    K --> P["Karne<br/>fiyat açıklanınca<br/>puanlanır"]
    P --> S
```

1. **Veriyi alır.** Her iş günü Türkiye Cumhuriyet Merkez Bankası'nın EVDS sisteminden gram altının Borsa İstanbul kapanış fiyatı indirilir.
2. **Değişime bakar.** Fiyatın kendisi yerine bir günde yüzde kaç değiştiği hesaplanır.
3. **Modeli kurar.** Model yaklaşık son 3 yılın değişimlerinden öğrenir ve her ayın başında yeni verilerle baştan kurulur.
4. **Aralığı hesaplar.** Son günler sakinse aralık daralır, hareketliyse genişler. Elle müdahale edilmez.
5. **Kaydeder ve puanlar.** Tahmin, gerçek fiyat belli olmadan kaydedilir. Fiyat yayımlanınca tutup tutmadığı karneye işlenir.

<details>
<summary><b>Bütün bunlar her gün kendiliğinden nasıl oluyor?</b></summary>
<br>

Sistem GitHub Actions üzerinde, yani bulutta çalışır; kişisel bir bilgisayarın açık olması gerekmez.

| Görev | Ne zaman çalışır? | Ne yapar? |
| --- | --- | --- |
| `sabah-bulut` | İş günleri 07.30 civarında; gerekirse gün içinde yeniden dener | Veriyi indirir, tahminleri kaydeder, eskileri puanlar, siteyi yayımlar |
| `integrity` | Her gün ve her değişiklikte | Kilitli kodların ve tahmin kayıtlarının değişmediğini denetler |
| `tests` | Kod değiştiğinde | 729 otomatik testi çalıştırır |
| `security` | Haftada bir | Kullanılan kütüphaneleri bilinen güvenlik açıklarına karşı tarar |

Günün kaydı alındıysa sonraki denemeler veri kaynağına yeniden bağlanmaz. Gün sonunda kayıt hâlâ yoksa sistem uyarı verir.
</details>

---

## Yarışan yöntemler

En basit hesaptan yapay zekâya kadar 16 yöntem aynı verilerle ve aynı kurallarla yarıştırıldı.

| Grup | Yöntemler |
| --- | --- |
| **Basit yöntemler** | Sabit aralık, geçmiş benzer günler, EWMA, EWMA + otomatik ayar |
| **Klasik istatistik** | ARIMA-GARCH, GARCH-t, GARCH-t + otomatik ayar, GARCH-t + Fed günleri, GJR-GARCH, HAR, HAR-X (dış piyasa verili), Markov rejim modeli |
| **Yapay zekâ** | XGBoost, Amazon Chronos |
| **Birleşimler** | ARIMA-GARCH + Chronos, üçlü birleşim |

**Kazanan nasıl belirlendi?** Her tahmine bir puan verildi. Aralık ne kadar darsa puan o kadar düşük olur; fiyat aralığın dışına çıkarsa ceza eklenir. Puanı en düşük olan kazanır (Winkler aralık puanı). Böylece bir yöntem yalnızca çok geniş aralık vererek öne geçemez. Söylediği kadar tutmayan yöntemler elendi.

| Tahmin | Kazanan yöntem |
| --- | --- |
| 1 iş günü sonra | **ARIMA-GARCH** |
| 3 iş günü sonra | **ARIMA-GARCH + Chronos** |
| 5 iş günü sonra | **ARIMA-GARCH + Chronos** |

<img src="docs/figures/site_model.jpg" alt="Model yarışmasının kazananı ve puanlama kuralı" width="100%">

---

## Sonuçlar

### Hangi yıllar ne için kullanıldı?

| Dönem | Yıllar | Ne için kullanıldı? |
| --- | --- | --- |
| İlk eğitim | 2009–2011 | Modeller ilk kez bu verilerle kuruldu |
| **Hazırlık dönemi** | 2012–2022 | 16 yöntem yarıştı; kazananlar yalnızca bu yıllara göre seçildi |
| **Sınav dönemi** | 2 Ocak 2023 – 20 Ekim 2026 | Kazananlar, seçimde kullanılmayan bu yıllarda sınandı |
| **Canlı kayıt** | 21 Ekim 2026'dan beri | Tahminler gerçek fiyat belli olmadan kaydediliyor |

### Sınav döneminin sonucu

| Tahmin | %80 aralık tuttu | %95 aralık tuttu | Basit yönteme göre genişlik | Puan iyileşmesi | p değeri |
| --- | :---: | :---: | :---: | :---: | :---: |
| 1 iş günü sonra | %77,3 | %94,7 | **%29 daha dar** | %12,9 | 0,0005 |
| 3 iş günü sonra | %84,3 | %96,2 | **%25 daha dar** | %13,2 | < 0,0001 |
| 5 iş günü sonra | %84,0 | %96,2 | **%26 daha dar** | %10,0 | 0,0018 |

- **Basit yöntem**, hep aynı genişlikte aralık veren yöntemdir. "%80" dediği hâlde %87–92 tutar, yani gereğinden geniştir.
- **p değeri**, farkın şans eseri çıkma ihtimalini ölçer (Diebold–Mariano testi). 0,05'ten küçük olması, farkın büyük ihtimalle şans olmadığını gösterir.
- 6.050 TL'lik bir fiyatta ertesi gün için verilen %80 aralığın ortalama genişliği bu sistemde 233 TL, basit yöntemde 328 TL'dir.

<img src="docs/figures/yarisma.png" alt="Basit yöntem ile bu sistemin aralık genişlikleri" width="100%">

### Canlı kayıt

21 Ekim 2026'dan beri verilen ve 25 Aralık 2026 kapanışına kadar sonucu belli olan tahminler:

| Tahmin | Sonuçlanan | %80 aralık tuttu | %95 aralık tuttu |
| --- | :---: | :---: | :---: |
| 1 iş günü sonra | 35 | 28 | 33 |
| 3 iş günü sonra | 33 | 24 | 32 |
| 5 iş günü sonra | 31 | 24 | 31 |
| **Toplam** | **99** | **76 (%77)** | **96 (%97)** |

Kayıtların tamamı herkese açıktır: [canli_aralik_log.csv](research/tool/canli_aralik_log.csv)

<img src="docs/figures/site_karne.jpg" alt="Sitedeki karne bölümü" width="100%">

<details>
<summary><b>Kriz yıllarında ne oldu?</b></summary>
<br>

Fiyat sert hareket etmeye başlayınca sistem aralığı kendiliğinden genişletti, ortalık sakinleşince daralttı. 2021 kur krizinde %80 aralık %80,9 tuttu. 2020 ve 2023'teki ani hareketlerde %80 aralık hedefin altında kaldı; daha geniş olan %95 aralık o yıllarda da %91–92 tuttu.

<img src="docs/figures/kriz.png" alt="Yıllara göre aralık genişliği ve tutma oranı" width="100%">
</details>

---

## Yön tahmini

Aralık tahmininden ayrı olarak, site her iş günü sabahı "altın bugün yükselir mi?" sorusuna da cevap verir. Borsa İstanbul akşam kapanır, ama ons altın ve dolar gece boyunca alınıp satılmaya devam eder. Gram altın bu gece hareketini çoğu zaman ertesi gün yansıtır.

```mermaid
flowchart LR
    A["Akşam<br/>gram altın kapanır"] --> B["Gece<br/>ons ve dolar değişir"]
    B --> C["Sabah<br/>ons × dolar ÷ 31,1035"]
    C --> D{"Dünkü kapanışa<br/>göre nerede?"}
    D -- "Belirgin yüksek" --> E["Güçlü yükseliş"]
    D -- "Yakın ya da biraz yüksek" --> F["Yükseliş"]
    D -- "Daha düşük" --> G["Yükseliş beklenmiyor"]
```

2023–2026 arasındaki 874 iş gününde sinyallerin doğru çıkma oranı:

| Sinyal | Gün sayısı | Doğru çıktı |
| --- | :---: | :---: |
| Güçlü yükseliş | 175 | **139 gün (%79)** |
| Yükseliş | 175 | **116 gün (%66)** |
| Yükseliş beklenmiyor | 524 | **295 gün (%56)** |

> **Bu sonuç nasıl okunmalı?** Sinyal sınırları bu dönemin verisiyle belirlendiği için tablo tek başına kanıt sayılmaz. Sınırlar 19 Aralık 2026'da donduruldu, canlı kayıt 21 Aralık'ta başladı. Yön tahmini erken aşamadadır ve canlı kayıtla izlenmektedir: [yon_ipucu_log.csv](research/tool/yon_ipucu_log.csv)

---

## Sonuçlara neden güvenilebilir?

Bir tahmin sisteminde en büyük risk, sonuca bakıp yöntemi ya da kayıtları sonradan değiştirmektir. Bu projede bunu önleyen kurallar vardır:

| Kural | Nasıl uygulanıyor? |
| --- | --- |
| **Gelecek veri kullanılmaz** | Her tahminde model yalnızca o güne kadarki fiyatları görür |
| **Seçim ve sınav ayrıdır** | Kazananlar 2012–2022'ye göre seçildi, 2023–2026'da sınandı |
| **Kurallar önceden yazılır** | Canlı kayıtların kuralları [research/preregistration/](research/preregistration/) klasöründe tarihli olarak durur |
| **Kayıtlar değiştirilemez** | Kayıt dosyalarına yalnızca satır eklenir. Her satırın bir parmak izi (SHA-256) vardır; sonradan değişirse denetim bunu yakalar |
| **Kaçan gün tamamlanmaz** | Kaydı zamanında alınamayan gün sonradan eklenmez |
| **Denetim her gün çalışır** | `integrity` görevi kodları ve kayıtları her gün kontrol eder |

---

## Kurulum

Siteyi kullanmak için kurulum gerekmez. Projeyi kendi bilgisayarınızda çalıştırmak isterseniz Windows 11, **Python 3.11** ve **Git** yeterlidir. Projeyle birlikte hazır örnek veri gelir; bu yüzden **API anahtarı gerekmez**.

Komutları PowerShell'de sırayla çalıştırın:

```powershell
# 1. Projeyi indirin
git clone https://github.com/03betulpehlivan/turkey-gold-price-forecast.git
cd turkey-gold-price-forecast

# 2. Kütüphaneleri projeye özel bir ortama kurun
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 3. Hazır örnek veriyi yerine kopyalayın (25 Aralık 2026'ya kadar)
New-Item -ItemType Directory -Force data\processed\live | Out-Null
Copy-Item ornek_veri\physical_gold_daily.csv data\processed\live\

# 4. Siteyi üretin ve bilgisayarınızda açın
.\.venv\Scripts\python.exe -m src.tool.site
.\.venv\Scripts\python.exe -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Ardından tarayıcıda http://127.0.0.1:8000/ adresine gidin. Durdurmak için **Ctrl+C** tuşlarına basın.

Beklenen çıktılar ve denenmiş bir örnek [prompt.md](prompt.md) dosyasındadır. Örnek veriyle 1 günlük tahminler belgelerdekiyle aynı çıkar. 3 ve 5 günlük aralıklar biraz farklı olur, çünkü canlı sitede bu günler için ek olarak Chronos modeli kullanılır.

<details>
<summary><b>Güncel veriyle çalıştırma</b></summary>
<br>

Güncel fiyatlar için [TCMB EVDS](https://evds3.tcmb.gov.tr/) sitesinden ücretsiz bir anahtar alınır. Anahtar yalnızca ortam değişkeninde tutulur, hiçbir dosyaya yazılmaz:

```powershell
setx EVDS_API_KEY "anahtarınız"
```

Chronos modeli isteğe bağlıdır ve birkaç yüz MB indirir. Kurulu değilse sistem kendiliğinden ARIMA-GARCH kullanır:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-chronos.txt
```
</details>

<details>
<summary><b>Diğer komutlar</b></summary>
<br>

Bütün komutlar proje klasöründe çalıştırılır.

| Komut | Ne yapar? |
| --- | --- |
| `.\.venv\Scripts\python.exe -m unittest discover -s tests` | 729 otomatik testi çalıştırır (birkaç dakika) |
| `.\.venv\Scripts\python.exe -m src.audit` | Kodların ve kayıtların değişmediğini denetler |
| `.\.venv\Scripts\python.exe -m src.tool.yarisma --chronos` | Model yarışmasını yeniden yapar (Chronos kurulu olmalıdır) |
| `.\.venv\Scripts\python.exe -m src.report_figures` | Bu sayfadaki beyaz zeminli grafikleri kayıtlı sonuçlardan yeniden çizer |
| `powershell -ExecutionPolicy Bypass -File scripts\pano.ps1` | Veritabanını günceller, web arayüzünü ve REST API'yi açar |
</details>

---

## Proje yapısı ve teknolojiler

```text
src/tool/            Aralık tahmini, model yarışması, karne, yön tahmini, site üretici
src/web/             Web sitesi: ana sayfa ve ayrıntılı analiz
src/api/             REST API (FastAPI)
src/data/            Veri indirme ve hazırlama
src/models/          İlk aşamanın modelleri ve sınavları
src/live/            Kuralları kilitli canlı tahmin kodları
src/audit.py         Bütünlük denetimi
research/            Sonuç dosyaları, önceden yazılmış kurallar, tahmin kayıtları
tests/               Otomatik testler
ornek_veri/          Anahtarsız kurulum için hazır örnek veri
docs/                Rapor, kılavuz, sunum ve görseller
.github/workflows/   Her gün kendiliğinden çalışan görevler
prompt.md            Adım adım kurulum ve doğrulama
```

| Alan | Kullanılanlar |
| --- | --- |
| **Dil** | Python 3.11, JavaScript, HTML, CSS |
| **Veri** | TCMB EVDS (gram altın), Yahoo Finance (ons altın, dolar kuru, dış piyasalar), Fed toplantı takvimi |
| **Modelleme** | arch, statsmodels, SciPy, scikit-learn, XGBoost, Chronos (PyTorch) |
| **Değerlendirme** | Winkler aralık puanı, Kupiec ve Christoffersen testleri, Diebold–Mariano testi |
| **Sunucu ve veritabanı** | FastAPI, SQLAlchemy, SQL Server / SQLite |
| **Yayın ve otomasyon** | GitHub Actions, GitHub Pages |

---

## Belgeler

| Belge | İçeriği |
| --- | --- |
| [Kullanım kılavuzu](docs/Kullanim_Kilavuzu.pdf) | Sitenin ekran görüntüleriyle adım adım anlatımı ve dört örnek senaryo (19 sayfa) |
| [Proje raporu](docs/Gram_Altin_Proje_Raporu.pdf) | Kaynak araştırması, yöntem, bulgular, tartışma ve ekler (53 sayfa) |
| [Sunum](docs/Gram_Altin_Sunum.pdf) | Projenin 17 slaytlık özeti |
| [prompt.md](prompt.md) | Projeyi sıfırdan kurma, çalıştırma ve sonucu doğrulama adımları |
| [Literatür taraması](docs/Literatur_Taramasi_Raporu.pdf) | Altın fiyatı tahmini üzerine yapılmış çalışmaların ayrı incelemesi (Kasım 2026) |

<details>
<summary><b>Araştırma aşamasının grafikleri ve işe yaramayan denemeler</b></summary>
<br>

Projede yalnızca iyi sonuçlar değil, işe yaramayan denemeler de raporlanmıştır. Tek fiyat tahmini, XGBoost ile aralık tahmini, dış piyasa verileri, Fed toplantı günleri ve Kronos modeli kazanan yöntemlerden daha iyi sonuç vermedi. Ayrıntılar [proje raporundadır](docs/Gram_Altin_Proje_Raporu.pdf).

**Çok yüksek görünen başarılar neden yanıltıcı olabilir?** Fiyatın kendisi tahmin edilince "yarın = bugün" demek bile %99,9'luk bir uyum gösterir. Doğru ölçüldüğünde modellerin bu basit tahmini geçemediği görülür.

<img src="docs/figures/sizinti.png" alt="Aynı modellerin iki farklı ölçümle sonucu" width="100%">

**Tek fiyat tahmininin önceden kayıtlı sınavları.** Üç sınavın hiçbirinde "yarın = bugün" tahmininden belirgin biçimde iyi sonuç alınmadı. Bu yüzden proje aralık tahminine yöneldi.

<img src="docs/figures/sinavlar.png" alt="Önceden kayıtlı üç sınavın sonuçları" width="100%">

**Fiyatın ne kadar oynayacağı tahmin edilebiliyor.** GARCH modeli 11 yılın 10'unda, oynaklığı sabit varsayan yöntemi geçti.

<img src="docs/figures/oynaklik.png" alt="Oynaklık modellerinin yıllara göre sonucu" width="100%">

**Yurt içi fiyat ile dünya fiyatı arasındaki fark.** 2022'ye kadar bu fark sıfıra yakın seyretti.

<img src="docs/figures/prim.png" alt="Fiziki altın priminin yıllara göre değeri" width="100%">

**Kaç tahmin yeterli?** 120 tahminlik bir kaydın hangi büyüklükteki farkı ne kadar güvenle gösterebileceği.

<img src="docs/figures/guc.png" alt="Güç analizi" width="100%">
</details>

---

## Sınırlar

- Fiyat, Borsa İstanbul'un günlük kapanış fiyatıdır. Kuyumcu fiyatları alış satış farkı yüzünden biraz farklı olabilir.
- Site anlık fiyat göstermez. Merkez Bankası kapanış fiyatını yayımladıktan sonra, iş günlerinde yenilenir.
- %80 aralık 10 günün yaklaşık 2'sinde tutmaz. Beklenmedik haberler fiyatı aralığın dışına çıkarabilir.
- Canlı kayıt iki aylıktır ve yeni tahminlerle büyümektedir. Kesin yargı için daha uzun süre gerekir.

---

<div align="center">

[MIT Lisansı](LICENSE) ile paylaşılmıştır.

**Bu bir öğrenci projesidir. Buradaki tahminler yatırım tavsiyesi değildir.**

</div>
