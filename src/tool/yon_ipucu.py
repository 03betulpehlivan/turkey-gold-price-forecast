"""
Yarin icin yon ipucu (YON_IPUCU_V1): gece dunya piyasasindaki ons ve dolar hareketinin gram altina henuz
yansimamis kismi ("bosluk"), o gunun kapanisinin onceki kapanistan yuksek olup olmayacagi icin bir ipucu verir.

  python -m src.tool.yon_ipucu kaydet     # hedef gunun SABAHI (09:00 Istanbul oncesi): ipucunu kaydeder
  python -m src.tool.yon_ipucu karne      # puanlanan ipuclarinin ozeti

Kaynak: on kayitli FINAL_EXAM_PHYS_V1 sinavinin (14.10.2026; 2023-2026, 874 gun) "Bosluk" modeli. Sinavin birincil
olcutu (TL hata) DAHA_KOTU cikti; ayni sinavin kayitli tahminlerinde yon isabeti %64,8 ("hep yukari" %56,1).
Bu modul o modeli DEGISTIRMEDEN, sinavin son penceresindeki katsayilarla dondurur ve ileriye donuk canli kayit
tutar. Ayrintilar ve degerlendirme plani: research/preregistration/yon_ipucu_v1.json.

Tanim (physical_eval.build_frame ile ayni):
  t  = son fiziki islem gunu (TCMB EVDS kapanisi P[t]),  t' = sonraki islem gunu (hedef)
  ons = Yahoo GC=F gunluk kapanisi, tarihi t'den KESIN once ve t'den once/esit olmayan en son gun (>= t)
  kur = Yahoo USDTRY=X gunluk cubugu, tarihi == t' (hedef gunun sabah cubugu)
  teorik = ons x kur / 31,1035;  bosluk = ln(teorik) - ln(P[t]);  skor = A + B x bosluk
  sinif = skorun sinavdaki besli dilimi (0 en dusuk, 4 en yuksek); olasilik = sinavda o dilimde yukselen gun orani
Kayit kurali: hedef gunun 09:00'undan (Istanbul) once; hedef gun is gunu; P[t] hedeften onceki islem gunune ait;
  veri bayatsa kayit yapilmaz. Ayni hedef gun icin tek kayit. Kayit dosyasi yalnizca sonuna eklenir; her satirin
  SHA-256 ozeti vardir (src/audit.py denetler). Kacan gun sonradan eklenmez.
Puanlama dosyaya YAZILMAZ: gerceklesen P[t'] her okumada fiyat dosyasindan bulunur; yukseldi = P[t'] > P[t].
Yatirim tavsiyesi degildir.
"""

from datetime import datetime, timezone
from pathlib import Path
import argparse
import csv
import hashlib
import io
import math
import sys

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
LOG = ROOT / "research" / "tool" / "yon_ipucu_log.csv"
PREREG = ROOT / "research" / "preregistration" / "yon_ipucu_v1.json"
PROTOCOL_ID = "YON_IPUCU_V1"
TZ = "Europe/Istanbul"
SON_SAAT = 9                                     # hedef gunun 09:00'u (Istanbul): fiziki piyasa acilmadan once
GRAM_ONS = 31.1035

# --- Donmus parametreler (FINAL_EXAM_PHYS_V1; sinavin son penceresi ve kayitli tahminleri) ---
A = 0.00303656                                   # son pencere (14) sabiti
B = 0.478723                                     # son pencere (14) bosluk katsayisi
SINIRLAR = (-0.014346, -0.004392, 0.001418, 0.00712)   # sinavdaki 874 Bosluk tahmininin %20/40/60/80 dilimleri
SINAV_YUKSELEN = (75, 78, 76, 116, 139)          # sinavda her dilimde yukselen gun sayisi
SINAV_GUN = (175, 175, 174, 175, 175)            # sinavda her dilimdeki gun sayisi
SINAV_IKLIM = 484 / 874                          # sinavda yukselen gun orani (karsilastirma: "iklim")
GOSTERIM = {4: "guclu_yukselis", 3: "yukselis", 2: "belirsiz", 1: "belirsiz", 0: "belirsiz"}

COLS = ["kayit_utc", "hedef_gun", "onceki_gun", "onceki_kapanis", "ons_tarih", "ons_usd", "kur_tarih", "kur",
        "teorik", "bosluk", "skor", "sinif", "olasilik", "satir_ozeti"]


class IpucuHatasi(RuntimeError):
    pass


def olasilik(sinif: int) -> float:
    return SINAV_YUKSELEN[sinif] / SINAV_GUN[sinif]


def grup_olasiligi(sinif: int) -> float:
    """Gosterim grubu (guclu_yukselis / yukselis / belirsiz) icin sinavdaki yukselen gun orani."""
    uyeler = [k for k, g in GOSTERIM.items() if g == GOSTERIM[sinif]]
    return sum(SINAV_YUKSELEN[k] for k in uyeler) / sum(SINAV_GUN[k] for k in uyeler)


def skor_sinif(bosluk: float) -> tuple:
    s = A + B * bosluk
    return s, int(np.digitize([s], SINIRLAR)[0])


def _is_gunu(gun) -> bool:
    from src.tool.service import TATILLER
    t = pd.Timestamp(gun)
    return t.weekday() < 5 and str(t.date()) not in TATILLER


def hesapla(hedef: str, onceki_gun: str, onceki_kapanis: float, ons: tuple, kur: tuple) -> dict:
    """ons, kur: (tarih 'YYYY-AA-GG', deger). Tanima uymayan (bayat/eksik) veri IpucuHatasi verir."""
    from src.tool.service import hedef_gun
    if not _is_gunu(hedef):
        raise IpucuHatasi(f"{hedef} is gunu degil")
    if hedef_gun(onceki_gun, 1) != hedef:
        raise IpucuHatasi(f"son fiziki kapanis {onceki_gun}; {hedef} oncesindeki islem gunune ait degil (bayat)")
    (ons_t, ons_v), (kur_t, kur_v) = ons, kur
    if not (onceki_gun <= ons_t < hedef):
        raise IpucuHatasi(f"ons kapanisi {ons_t}: {onceki_gun} ile {hedef} arasinda olmali (hedeften kesin once)")
    if kur_t != hedef:
        raise IpucuHatasi(f"kur cubugu {kur_t}: hedef gunun ({hedef}) cubugu olmali")
    for ad, v in (("onceki kapanis", onceki_kapanis), ("ons", ons_v), ("kur", kur_v)):
        if not (isinstance(v, (int, float)) and math.isfinite(v) and v > 0):
            raise IpucuHatasi(f"{ad} gecersiz: {v}")
    teorik = ons_v * kur_v / GRAM_ONS
    bosluk = math.log(teorik) - math.log(onceki_kapanis)
    s, k = skor_sinif(bosluk)
    return {"hedef_gun": hedef, "onceki_gun": onceki_gun, "onceki_kapanis": float(onceki_kapanis),
            "ons_tarih": ons_t, "ons_usd": float(ons_v), "kur_tarih": kur_t, "kur": float(kur_v),
            "teorik": teorik, "bosluk": bosluk, "skor": s, "sinif": k, "olasilik": olasilik(k),
            "grup": GOSTERIM[k], "grup_olasiligi": grup_olasiligi(k)}


def son_zaman(hedef: str) -> pd.Timestamp:
    return pd.Timestamp(hedef).tz_localize(TZ) + pd.Timedelta(hours=SON_SAAT)


def _ozet(row: dict) -> str:
    return hashlib.sha256("|".join(str(row[c]) for c in COLS[:-1]).encode("utf-8")).hexdigest()[:16]


def oku(path: Path = None) -> pd.DataFrame:
    p = Path(path or LOG)
    if not p.exists():
        return pd.DataFrame(columns=COLS)
    return pd.read_csv(p, dtype=str, keep_default_na=False)


def dogrula(log: pd.DataFrame) -> np.ndarray:
    return np.array([_ozet(r) == r["satir_ozeti"] for r in log.to_dict("records")], dtype=bool)


def kaydet(ip: dict, now=None, path: Path = None) -> dict:
    """ip: hesapla() ciktisi. Donus: {"eklendi": bool, "neden": str}."""
    p = Path(path or LOG)
    now = pd.Timestamp(now or datetime.now(timezone.utc))
    now = now if now.tzinfo else now.tz_localize("UTC")
    if now.tz_convert(TZ) >= son_zaman(ip["hedef_gun"]):
        return {"eklendi": False, "neden": f"gec: {ip['hedef_gun']} icin kayit {SON_SAAT:02d}:00 oncesinde yapilmaliydi"}
    if now.tz_convert(TZ).normalize().tz_localize(None) != pd.Timestamp(ip["hedef_gun"]):
        return {"eklendi": False, "neden": "kayit yalnizca hedef gunun sabahi yapilir"}
    log = oku(p)
    if len(log) and (log["hedef_gun"] == ip["hedef_gun"]).any():
        return {"eklendi": False, "neden": "bu gunun ipucu zaten kayitli"}
    r = {"kayit_utc": now.tz_convert("UTC").isoformat(timespec="seconds"), "hedef_gun": ip["hedef_gun"],
         "onceki_gun": ip["onceki_gun"], "onceki_kapanis": f"{ip['onceki_kapanis']:.4f}", "ons_tarih": ip["ons_tarih"],
         "ons_usd": f"{ip['ons_usd']:.4f}", "kur_tarih": ip["kur_tarih"], "kur": f"{ip['kur']:.6f}",
         "teorik": f"{ip['teorik']:.4f}", "bosluk": f"{ip['bosluk']:.8f}", "skor": f"{ip['skor']:.8f}",
         "sinif": str(ip["sinif"]), "olasilik": f"{ip['olasilik']:.4f}"}
    r["satir_ozeti"] = _ozet(r)
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=COLS, lineterminator="\n")
    if not p.exists():
        w.writeheader()
    w.writerow(r)
    p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "a", encoding="utf-8", newline="") as fh:
        fh.write(buf.getvalue())
    return {"eklendi": True, "neden": ""}


def karne(prices: pd.Series, path: Path = None) -> dict:
    """prices: tarih dizinli fiziki kapanis serisi. Gecerli ozetli satirlar puanlanir."""
    log = oku(path)
    if len(log) == 0:
        return {"kayit": 0, "puanlanan": 0, "bozuk": 0, "gruplar": [], "son": []}
    ok = dogrula(log)
    log = log[ok]
    fiyat = {str(pd.Timestamp(t).date()): float(v) for t, v in prices.items()}
    rows = []
    for r in log.to_dict("records"):
        g = fiyat.get(r["hedef_gun"])
        k = int(r["sinif"])
        rows.append({"hedef_gun": r["hedef_gun"], "sinif": k, "grup": GOSTERIM[k], "olasilik": olasilik(k),
                     "onceki_kapanis": float(r["onceki_kapanis"]), "gercek": g,
                     "yukseldi": None if g is None else bool(g > float(r["onceki_kapanis"]))})
    df = pd.DataFrame(rows, columns=["hedef_gun", "sinif", "grup", "olasilik", "onceki_kapanis", "gercek", "yukseldi"])
    sc = df[df["yukseldi"].notna()]
    gruplar = []
    for ad in ("guclu_yukselis", "yukselis", "belirsiz"):
        x = sc[sc["grup"] == ad]
        gruplar.append({"grup": ad, "gun": int(len(x)), "yukseldi": int(x["yukseldi"].sum()) if len(x) else 0})
    out = {"kayit": int(len(df)), "puanlanan": int(len(sc)), "bozuk": int((~ok).sum()), "gruplar": gruplar,
           "son": df.sort_values("hedef_gun").tail(15).to_dict("records")}
    if len(sc):
        y = sc["yukseldi"].astype(float).to_numpy()
        pr = sc["olasilik"].to_numpy(float)
        out["brier"] = float(np.mean((pr - y) ** 2))
        out["brier_iklim"] = float(np.mean((SINAV_IKLIM - y) ** 2))
        out["isabet"] = float(np.mean((pr > 0.5) == (y > 0.5)))
    return out


# ---------------- Ag (yalnizca canli kayit) ----------------
def yahoo_gunluk(ticker: str) -> list:
    """Son ~10 gunun Yahoo gunluk kapanislari: [(tarih, kapanis)], eskiden yeniye."""
    import yfinance as yf
    d = yf.download(ticker, period="10d", interval="1d", auto_adjust=False, progress=False, threads=False)
    if d is None or len(d) == 0:
        raise IpucuHatasi(f"{ticker}: Yahoo verisi bos")
    c = d["Close"]
    if isinstance(c, pd.DataFrame):
        c = c.iloc[:, 0]
    c = c.dropna()
    return [(str(pd.Timestamp(t).date()), float(v)) for t, v in c.items()]


def secim(ons_seri: list, kur_seri: list, hedef: str) -> tuple:
    """Tanimdaki secim: ons = hedeften KESIN once son kapanis; kur = hedef gunun cubugu (yoksa son cubuk)."""
    ons = [x for x in ons_seri if x[0] < hedef]
    kur = [x for x in kur_seri if x[0] <= hedef]
    if not ons or not kur:
        raise IpucuHatasi("Yahoo serisinde uygun gun yok")
    return ons[-1], kur[-1]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Yarin icin yon ipucu (YON_IPUCU_V1).")
    ap.add_argument("komut", choices=["kaydet", "karne"])
    args = ap.parse_args([] if argv is None else argv)
    from src.live import physical_forecast as lp
    print("=" * 70 + "\nYON IPUCU - " + args.komut.upper() + "\n" + "=" * 70)
    fiz = pd.read_csv(lp.PHYS_LIVE, usecols=["Date", "kapanis_tl_gr"], parse_dates=["Date"]).dropna()
    seri = fiz.set_index("Date")["kapanis_tl_gr"].astype(float).sort_index()
    if args.komut == "karne":
        k = karne(seri)
        print(f"  Kayit {k['kayit']}, puanlanan {k['puanlanan']}, ozeti tutmayan {k['bozuk']}")
        for g in k["gruplar"]:
            print(f"  {g['grup']}: {g['yukseldi']}/{g['gun']} gun yukseldi")
        if "brier" in k:
            print(f"  Brier {k['brier']:.4f} (iklim {k['brier_iklim']:.4f}), isabet %{100 * k['isabet']:.1f}")
        return 0
    simdi = pd.Timestamp.now(tz=TZ)
    hedef = str(simdi.date())
    if not _is_gunu(hedef):
        print(f"  {hedef} is gunu degil; kayit yok.")
        return 0
    if simdi >= son_zaman(hedef):
        print(f"  Gec: {hedef} icin kayit {SON_SAAT:02d}:00 oncesinde yapilmaliydi; kayit yok (hata sayilmaz).")
        return 0
    onceki = seri[seri.index < pd.Timestamp(hedef)]
    try:
        ons, kur = secim(yahoo_gunluk("GC=F"), yahoo_gunluk("USDTRY=X"), hedef)
        ip = hesapla(hedef, str(onceki.index[-1].date()), float(onceki.iloc[-1]), ons, kur)
    except IpucuHatasi as e:
        print(f"  Kayit yok: {e}")
        return 0
    except Exception as e:  # ag/Yahoo hatasi: gorev basarisiz sayilmaz, sonraki deneme alir
        print(f"  Kayit yok (Yahoo'ya ulasilamadi): {type(e).__name__}")
        return 0
    r = kaydet(ip)
    print(f"  {hedef}: bosluk %{100 * ip['bosluk']:+.2f}, sinif {ip['sinif']} ({ip['grup']}), "
          f"sinavda yukselen oran %{100 * ip['grup_olasiligi']:.0f} | eklendi: {r['eklendi']} {r['neden']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
