<div align="center">

# 🧭 Altın Pusulası

### Gram altın yarın ne olacak?

**Borsa İstanbul gram altını için her sabah, piyasa açılmadan:**
**fiyatın büyük ihtimalle hangi aralıkta olacağını ve bugün yükselip yükselmeyeceğini söyleyen sistem.**

[![Canlı site](https://img.shields.io/badge/🌐_canlı_site-açık-d9ab4f?style=for-the-badge)](https://03betulpehlivan.github.io/turkey-gold-price-forecast/)
[![Canlı sunum](https://img.shields.io/badge/🎤_canlı_sunum-12_slayt-d9ab4f?style=for-the-badge)](https://03betulpehlivan.github.io/turkey-gold-price-forecast/sunum.html)
[![Proje raporu](https://img.shields.io/badge/📄_proje_raporu-PDF-555?style=for-the-badge)](docs/Gram_Altin_Proje_Raporu.pdf)

[![tests](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/tests.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/tests.yml)
[![integrity](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/integrity.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/integrity.yml)
[![sabah-bulut](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/sabah_bulut.yml/badge.svg)](https://github.com/03betulpehlivan/turkey-gold-price-forecast/actions/workflows/sabah_bulut.yml)

<a href="https://03betulpehlivan.github.io/turkey-gold-price-forecast/"><img src="docs/figures/readme_ana.png" alt="Altın Pusulası ana sayfası" width="100%"></a>

*Selçuk Üniversitesi Bilgisayar Mühendisliği bitirme projesi · **Fatma Betül Pehlivan** · Danışman: Ali Çetinkaya*

</div>

---

## ✨ Bir bakışta

<table>
<tr>
<td align="center" width="25%"><h2>10'da 8</h2>Aralık tahmini, hiç görmediği<br><b>4 yılda</b> tuttu</td>
<td align="center" width="25%"><h2>%79</h2>"Güçlü yükseliş" dediği<br>günlerde altın <b>gerçekten yükseldi</b></td>
<td align="center" width="25%"><h2>16</h2>yöntem aynı kurallarla<br><b>yarıştırıldı</b></td>
<td align="center" width="25%"><h2>07:30</h2>her iş günü sabahı<br><b>kendiliğinden</b> çalışır</td>
</tr>
</table>

> **English:** A live forecasting system for the Turkish gram gold price. Every weekday morning it publishes 80% / 95% price ranges for 1, 3 and 5 trading days ahead and a direction call for the day. On the untouched 2023–2026 test period its 80% ranges held on 77–84% of days while being 25–29% narrower than a naive baseline; days flagged "strong rise" actually rose 79% of the time. Every forecast is recorded automatically before the outcome is known and scored in public.

---

## 🎯 İki soru, iki cevap

Yarının fiyatını kuruşu kuruşuna kimse bilemez. Bu yüzden Altın Pusulası iki **doğru** soruyu cevaplar:

| | Soru | Cevap |
| :---: | --- | --- |
| **1** | **Fiyat büyük ihtimalle hangi aralıkta olacak?** | 1, 3 ve 5 iş günü sonrası için %80 ve %95 aralıkları |
| **2** | **Bugün yükselir mi?** | Her sabah piyasa açılmadan, gece dünya piyasasına bakarak |

---

## 📏 Sonuç 1: Aralık tahmini

16 yöntem 2012–2022 verisiyle yarıştı. Kazananlar, **hiç görmedikleri 2023–2026 döneminde** yalnızca bir kez sınandı:

<img src="docs/figures/readme_aralik.png" alt="Aralık tahmini sınav sonuçları" width="100%">

| Tahmin | Kazanan | %80 aralık tuttu | %95 aralık tuttu | Basit yönteme göre |
| --- | --- | :---: | :---: | :---: |
| Yarın | ARIMA-GARCH | **%77,3** | **%94,7** | %29 daha dar |
| 3 iş günü sonra | ARIMA-GARCH + Chronos | **%84,3** | **%96,2** | %25 daha dar |
| 1 hafta sonra | ARIMA-GARCH + Chronos | **%84,0** | **%96,2** | %26 daha dar |

Daha dar aralık, daha kullanışlı bilgi demek. Farkın şans olmadığını istatistik testleri de gösteriyor (üç vadede de p < 0,01).

<details>
<summary><b>📈 2026 boyunca her gün, bir gün önceden çizilen aralık</b></summary>
<br>
<img src="docs/figures/readme_2026.png" alt="2026 boyunca aralık tahmini" width="100%">

Altın bant tahmin edilen aralık, beyaz çizgi gerçekleşen fiyat. Kırmızı noktalar fiyatın aralığın dışına çıktığı günler.
</details>

<details>
<summary><b>🏆 16 yöntem nasıl sıralandı?</b></summary>
<br>
<img src="docs/figures/readme_yarisma.png" alt="16 yöntemin yarışması" width="100%">

Basit istatistikten yapay zekâya kadar: GARCH ailesi, HAR, Markov rejim modeli, XGBoost, Amazon Chronos ve birleşimleri. Hedeften çok sapan yöntemler elendi.

<img src="docs/figures/yarisma.png" alt="Aralık genişliği karşılaştırması" width="100%">
</details>

---

## 🧭 Sonuç 2: Bugün yükselir mi?

Borsa İstanbul akşam kapanır, ama dünya piyasası gece boyunca çalışmaya devam eder:

```mermaid
flowchart LR
    A["🌙 Akşam<br/>Gram altın kapanır"] --> B["🌍 Gece<br/>Ons ve dolar değişir"]
    B --> C["☀️ Sabah 07:30<br/>ons × dolar ÷ 31,1035"]
    C --> D{"Dünkü kapanıştan<br/>yüksek mi?"}
    D -- "Belirgin yüksek" --> E["📈 Güçlü yükseliş"]
    D -- "Biraz yüksek" --> F["↗️ Yükseliş"]
    D -- "Değil" --> G["➡️ Yükseliş beklenmiyor"]
```

Bu "dünya fiyatı farkı" kuralı 2022'ye kadarki veriyle kuruldu ve 2023–2026'da önceden kaydedilmiş bir sınavda denendi:

<img src="docs/figures/readme_yon.png" alt="Yön tahmini sınav sonuçları" width="100%">

| Sinyal | Gün sayısı | Doğru çıktı |
| --- | :---: | :---: |
| 📈 Güçlü yükseliş | 175 | **%79** (altın yükseldi) |
| ↗️ Yükseliş | 175 | **%66** (altın yükseldi) |
| ➡️ Yükseliş beklenmiyor | 524 | **%56** (altın yükselmedi) |
| **Toplam** | **874** | **%62,9** · yazı-tura: %50 |

21 Aralık 2026'dan beri yön tahmini de her sabah, gün başlamadan, değiştirilemez biçimde kaydediliyor.

---

## 🔴 Canlı: gerçek hayatta

Geçmiş üzerinde iyi sonuç almak bir şey; asıl sınav gelecek. Sistem **21 Ekim 2026'dan beri** her iş günü tahminini **gerçek fiyat belli olmadan** kaydediyor ve fiyat yayımlanınca kendiliğinden puanlıyor.

<img src="docs/figures/readme_canli.png" alt="Canlı karne" width="100%">

**18 Aralık 2026 itibarıyla:**

| Vade | %80 aralık tuttu | %95 aralık tuttu |
| --- | :---: | :---: |
| Yarın | 24 / 30 | 28 / 30 |
| 3 iş günü sonra | 20 / 28 | 27 / 28 |
| 1 hafta sonra | 19 / 26 | 26 / 26 |
| **Toplam** | **63 / 84 (%75)** | **81 / 84 (%96)** |

📡 Güncel karne her sabah [sitede](https://03betulpehlivan.github.io/turkey-gold-price-forecast/) yenilenir. Bütün kayıtlar [research/tool/canli_aralik_log.csv](research/tool/canli_aralik_log.csv) dosyasında.

---

## 🔒 Hile yapılamayan düzen

Bir tahmin sisteminin en büyük riski, sonuca bakıp yöntemi değiştirmektir. Bu proje bunu kurallarla engeller:

| | Kural |
| :---: | --- |
| 🧪 | **Önce kural, sonra sınav.** Hazırlık dönemi (2012–2022): yöntemler yalnızca bu veriyle denendi ve seçildi. Sınav dönemi (2023–2026): kazananlar bu yılları hiç görmeden bir kez sınandı, sonuca göre hiçbir şey değiştirilmedi. |
| 📝 | **Ön kayıt.** Her canlı protokol, ilk tahminden önce [research/preregistration/](research/preregistration/) altına yazıldı. |
| 🔗 | **Değiştirilemez kayıtlar.** Kayıt dosyalarına yalnızca sona satır eklenir. Her satırın parmak izi var; biri değişirse denetim yakalar. |
| 🔐 | **Kilitli kod.** Canlı tahminde kullanılan kod kilitli; değişirse `integrity` denetimi her gün alarm verir. |
| 🚫 | **Veri uydurulmaz.** Kaçan bir gün sonradan eklenmez; tatil günleri için fiyat uydurulmaz. |
| ✅ | **700'den fazla otomatik test**, her kod değişikliğinde çalışır. |

---

## ⚙️ Her sabah kendiliğinden

Bilgisayarın açık olmasına gerek yok. Her şey GitHub Actions üzerinde çalışır:

```mermaid
flowchart LR
    T["⏰ 07:30<br/>tetikleyici"] --> V["🏦 TCMB EVDS<br/>gram altın, ons, dolar"]
    V --> M["🧠 Modeller<br/>aralık + yön"]
    M --> K["📝 Değiştirilemez<br/>kayıt"]
    K --> S["🌐 Site ve sunum<br/>güncellenir"]
    V --> P["✔️ Dünkü tahminler<br/>puanlanır"]
    P --> S
```

- Sabah dışarıdan bir zamanlayıcı görevi başlatır. O çalışmazsa GitHub'ın kendi zamanlayıcıları gün içinde tekrar dener.
- Günün kaydı alındıysa sonraki denemeler veri kaynağına hiç bağlanmaz.
- Gün sonunda hâlâ kayıt yoksa bekçi e-posta gönderir.

<details>
<summary><b>Bütün otomatik görevler</b></summary>
<br>

| Görev | Ne zaman | Ne yapar |
| --- | --- | --- |
| `sabah-bulut` | Hafta içi her sabah | Veriyi indirir, tahminleri kaydeder, siteyi yayımlar; son denemede bekçi |
| `integrity` | Her gün ve her değişiklikte | Kilitli kodların ve kayıtların değişmediğini denetler |
| `tests` | Kod değiştiğinde | 700'den fazla otomatik testi çalıştırır |
| `security` | Haftada bir | Python kütüphanelerini bilinen güvenlik açıklarına karşı tarar |
| Dependabot | Ayda bir | GitHub Actions sürümlerini izler |
</details>

---

## 🌐 Siteyi gez

| Sayfa | İçerik |
| --- | --- |
| [**Ana sayfa**](https://03betulpehlivan.github.io/turkey-gold-price-forecast/) | Yarının aralığı, bugünün yön tahmini, piyasa durumu göstergesi, gram hesaplayıcı, canlı karne |
| [**Canlı sunum**](https://03betulpehlivan.github.io/turkey-gold-price-forecast/sunum.html) | 12 slaytlık proje sunumu; sayılar her sabah kendiliğinden güncellenir (**F** tam ekran, **→** ilerle) |
| [**Ayrıntılı analiz**](https://03betulpehlivan.github.io/turkey-gold-price-forecast/analiz.html) | Bütün modeller, testler, kriz yılları, denenip işe yaramayanlar ve sözlük |

<details>
<summary><b>🌪️ Kriz yıllarında ne oldu?</b></summary>
<br>

Sistem fiyat sert hareket etmeye başlayınca aralığı kendiliğinden genişletiyor, ortalık sakinleşince daraltıyor. 2021 kur krizinde bile %80 aralık %80,9 tuttu. Ani şoklarda (2020 pandemisi, 2023) zorlandı ama çökmedi; %95 aralık o yıllarda da %91–92 tuttu.

<img src="docs/figures/kriz.png" alt="Kriz yıllarında aralık" width="100%">
</details>

<details>
<summary><b>🧪 Denenip işe yaramayanlar</b></summary>
<br>

Başarısızlıklar da raporlanır: tek bir fiyat tahmini ("yarın = bugün" demekten yalnızca yüzde birkaç iyi), XGBoost ile aralık tahmini, petrol ve dolar gibi dış piyasa değişkenleri, Fed karar günleri ve finans için hazırlanmış Kronos modeli. Ayrıntılar [proje raporunda](docs/Gram_Altin_Proje_Raporu.pdf).

<img src="docs/figures/sinavlar.png" alt="Bağımsız sınavlar" width="100%">
</details>

---

## 🛠️ Kendi bilgisayarında çalıştır

<details>
<summary><b>Kurulum</b> (Python 3.11 ve Git gerekir)</summary>
<br>

```powershell
git clone https://github.com/03betulpehlivan/turkey-gold-price-forecast.git
cd turkey-gold-price-forecast
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Chronos modeli isteğe bağlıdır (birkaç yüz MB indirir): `pip install -r requirements-chronos.txt`. Kurulu değilse sistem kendiliğinden ARIMA-GARCH'a döner.

Veri için ücretsiz bir TCMB EVDS anahtarı gerekir. Anahtar yalnızca ortam değişkeninde tutulur, dosyaya yazılmaz:

```powershell
setx EVDS_API_KEY "anahtarınız"
```

Kullanım:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\pano.ps1   # web arayüzü: http://127.0.0.1:8000
python -m src.tool.site                                                # sabit siteyi _site/ klasörüne üretir
python -m src.tool.yarisma --chronos                                   # model yarışması (10-15 dakika)
python -m src.tool.canli_karne karne                                   # ileriye dönük karne
python -m unittest discover -s tests                                   # bütün testler
python -m src.audit                                                    # bütünlük denetimi
```
</details>

<details>
<summary><b>Proje yapısı</b></summary>
<br>

```
src/tool/      tahmin araçları: model yarışması, canlı karne, yön tahmini, site üretici
src/web/       web arayüzü: ana sayfa (vitrin), ayrıntılı analiz, canlı sunum
src/api/       REST API (FastAPI)
src/data/      veri indirme (TCMB EVDS, Yahoo Finance, Fed takvimi)
src/models/    modeller ve sınavlar
research/      sonuç dosyaları, ön kayıtlar, değiştirilemez tahmin kayıtları
.github/       GitHub Actions: sabah görevi, testler, bütünlük ve güvenlik denetimi
tests/         otomatik testler
docs/          raporlar, sunum notları ve grafikler
```
</details>

<details>
<summary><b>Teknik özet</b></summary>
<br>

- **Veri:** TCMB EVDS (Borsa İstanbul fiziki gram altın, ons, dolar kuru), Yahoo Finance, Fed karar takvimi.
- **Modeller:** ARIMA-GARCH, GARCH-t, GJR-GARCH, EWMA, HAR, Markov rejim modeli, XGBoost, Amazon Chronos, Kronos ve birleşimleri.
- **Değerlendirme:** aralık puanı (Winkler), tutma oranı, Kupiec ve Christoffersen testleri, Diebold–Mariano testi.
- **Altyapı:** Python, FastAPI, GitHub Actions, GitHub Pages.
</details>

---

## 📚 Raporlar

- 📄 [Proje raporu](docs/Gram_Altin_Proje_Raporu.pdf): amaç, yöntem, sonuçlar ve literatür taraması
- 📖 [Literatür taraması](docs/Literatur_Taramasi_Raporu.pdf): incelenen 23 çalışma
- 📝 [Danışman raporu](docs/danisman_raporu.md): sade dille özet
- 🎤 [Sunum notları](docs/Sunum_Notlari.md) ve [yedek sunum (PDF)](docs/Sunum_Yedek.pdf)

---

<div align="center">

**MIT Lisansı** · Bu proje araştırma ve eğitim amaçlıdır. Buradaki tahminler **yatırım tavsiyesi değildir.**

</div>
