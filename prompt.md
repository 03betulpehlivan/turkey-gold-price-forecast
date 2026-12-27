# Gram Altın Fiyatı İçin Olasılıksal Aralık Tahmin Sistemi (Altın Pusulası) — Kurulum ve çalıştırma

## Görev

Aşağıdaki teslim sürümünü yeni bir klasöre indir. Gerekli yazılımların sürümlerini kontrol et. Bağımlılıkları projeye özel bir sanal ortamda kur, siteyi örnek veriyle üret, yerelde aç ve PDF kullanım kılavuzundaki örneği doğrula.

Eksik bir bilgi varsa sor. Mevcut dosyaların üzerine yazmadan, sistem ayarlarını değiştirmeden veya yönetici izni gerektiren bir işlem yapmadan önce onay iste. Bir adım başarısız olursa hatayı gizli bilgileri çıkartarak bildir.

Kurulum yalnızca proje klasörünün içinde yapılır. Yönetici izni, veritabanı, API anahtarı veya sistem ayarı değişikliği **gerekmez**.

## 1. Proje ve çalışma ortamı

- **Projenin amacı:** Borsa İstanbul gram altın fiyatının 1, 3 ve 5 iş günü sonra büyük ihtimalle hangi aralıkta olacağını tahmin eden, tahminlerini fiyat belli olmadan kaydeden ve sonuçlarını bir web sitesinde gösteren sistem.
- **Teslim sürümü:** https://github.com/03betulpehlivan/turkey-gold-price-forecast (herkese açık depo, `bmu-final` etiketi).
- **Canlı site (kurulum gerektirmez):** https://03betulpehlivan.github.io/turkey-gold-price-forecast/
- **İşletim sistemi ve terminal:** Windows 11, PowerShell. Aşağıdaki komutlar bu ortamda boş bir klasörde denenmiştir.
- **Gereksinimler:**
  - Python **3.11** (denenen sürüm: 3.11.9). Bağımlılıklar bu sürüme göre sabitlendiği için 3.12 veya daha yenisini kullanma.
  - Git (denenen sürüm: 2.54)
  - Kütüphaneleri indirmek için internet bağlantısı
  - Bağımlılıklar `requirements.txt` dosyasındadır ve sürümleri sabittir (pandas 3.0.6, numpy 2.4.6, scikit-learn 1.9.1, xgboost 3.2.0, arch 8.0.0, fastapi 0.142.4 ve diğerleri). Elle sürüm seçme.
  - Özel donanım veya ekran kartı gerekmez.
- **Ek dosyalar:** Örnek veri depoda hazırdır: `ornek_veri/physical_gold_daily.csv`. İçinde 2 Temmuz 2018 – 25 Aralık 2026 arasındaki 2.108 iş gününün gram altın kapanışları vardır (kaynak: TCMB EVDS, Borsa İstanbul Kıymetli Madenler Piyasası).

## 2. İndirme ve kurulum

```powershell
git clone --branch bmu-final https://github.com/03betulpehlivan/turkey-gold-price-forecast.git
cd turkey-gold-price-forecast
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
New-Item -ItemType Directory -Force data\processed\live | Out-Null
Copy-Item ornek_veri\physical_gold_daily.csv data\processed\live\
```

- Kurulum birkaç dakika sürer. "detached HEAD" ve "A new release of pip is available" bildirimleri hata değildir; pip'i güncelleme.
- Bütün Python komutları sanal ortamın Python'u ile (`.\.venv\Scripts\python.exe`) çalıştırılır. Ortamı ayrıca etkinleştirmek gerekmez; PowerShell çalıştırma izni ayarını değiştirme.
- Git yoksa şu arşivi indirip aç ve o klasörde `py -3.11 -m venv .venv` satırından devam et: https://github.com/03betulpehlivan/turkey-gold-price-forecast/archive/refs/tags/bmu-final.zip
- `py` komutu bulunamazsa Python 3.11'in tam yolunu kullan (örneğin `C:\Users\<kullanıcı>\AppData\Local\Programs\Python\Python311\python.exe -m venv .venv`).
- `requirements-chronos.txt` dosyasını **kurma**. Yapay zekâ modeli Chronos isteğe bağlıdır ve büyük dosyalar indirir. Kurulu değilse 3 ve 5 günlük tahminlerde ARIMA-GARCH kullanılır; 1 günlük tahmin değişmez.

**İsteğe bağlı: otomatik testler** (yaklaşık 5 dakika; veri veya anahtar gerekmez)

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests
```

Çıktının sonunda `Ran 729 tests` ve `OK` görünmelidir. Aradaki `RuntimeWarning` satırları beklenen uyarılardır.

## 3. Çalıştırma

Siteyi üret:

```powershell
.\.venv\Scripts\python.exe -m src.tool.site
```

Birkaç saniye sonra çıktı şöyle biter (başta görünen `StarletteDeprecationWarning` hata değildir):

```text
Uretildi: ...\_site | bilgi gunu 2026-12-25 | son kapanis 6050.0
```

Siteyi yerelde aç:

```powershell
.\.venv\Scripts\python.exe -m http.server 8000 --bind 127.0.0.1 --directory _site
```

Sunucu çalıştığı sürece bu terminal meşgul kalır. Tarayıcıda şu adresleri aç:

- http://127.0.0.1:8000/ : ana sayfa. İlk ekranda son kapanış (6.050 TL) ve 28 Aralık 2026 için beklenen fiyat aralığı görünür.
- http://127.0.0.1:8000/analiz.html : ayrıntılı analiz sayfası.

8000 numaralı kapı (port) doluysa komutta ve adreste başka bir sayı kullan, örneğin 8010.

## 4. Yazılı kullanım kılavuzundaki örneği doğrulama

- **Kılavuz:** `Kullanim_Kilavuzu.pdf`, "Senaryo 1: 10 gram altınım 28 Aralık'ta ne eder?"
- **Örnek girdi:** `ornek_veri/physical_gold_daily.csv` (2. adımda kopyalandı) ve hesaplayıcıya yazılan **10** gram.
- **İşlem:**
  1. http://127.0.0.1:8000/ adresini aç ve ilk ekrandaki aralığı oku.
  2. Üst menüden **Hesapla**'ya bas.
  3. **Altınım var** seçiliyken miktar kutusuna **10** yaz; **%80 emin** seçili kalsın.
- **Beklenen çıktı:**

| Ekrandaki yer | Beklenen değer |
| --- | --- |
| Son kapanış fiyatı (25 Aralık 2026) | 6.050 TL |
| 28 Aralık 2026 için beklenen aralık | 5.980 – 6.150 TL |
| 10 gramın son fiyata göre değeri | 60.500 TL |
| 10 gramın 28 Aralık'taki tahmini değeri | 59.860 – 61.440 TL |

3 ve 5 günlük aralıklar canlı siteden biraz farklı çıkar, çünkü canlı sitede bu günler için Chronos modeli de kullanılır. Canlı site her iş günü yeni fiyatla yenilendiği için oradaki sayılar da zamanla değişir; yukarıdaki değerler örnek veri içindir.

Gerçek çıktıyı beklenen sonuçla karşılaştır. Uygulamanın nerede çalıştığını (yerel adres) ve hangi adımları doğruladığını kısaca bildir. Elle yapılması gereken bir işlem varsa (tarayıcıda sayfayı açmak, miktarı yazmak) bunu kullanıcıya açıkla.

**İsteğe bağlı: güncel fiyatla çalıştırma.** Örnek veri yerine en yeni fiyatları indirmek için https://evds3.tcmb.gov.tr adresinden alınan ücretsiz bir TCMB EVDS anahtarı gerekir. Anahtarı kullanıcıdan iste; dosyaya yazma, ekrana yazdırma, kalıcı olarak kaydetme. Yalnızca açık olan terminalde tanımla:

```powershell
$env:EVDS_API_KEY = "<anahtarınız>"
.\.venv\Scripts\python.exe -m src.tool.bulut_veri
.\.venv\Scripts\python.exe -m src.tool.site
Remove-Item Env:EVDS_API_KEY
```

## 5. Durdurma

- Sunucunun çalıştığı terminalde **Ctrl+C** tuşlarına bas. Veri kaybı olmaz; sunucu yalnızca hazır dosyaları gösterir.
- Kurulumu tamamen kaldırmak için proje klasörünü silmek yeterlidir. Sistemde başka bir değişiklik yapılmamıştır.
