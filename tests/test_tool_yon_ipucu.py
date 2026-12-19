"""
src/tool/yon_ipucu.py testleri (YON_IPUCU_V1). Sentetik veri; ag ve anahtar gerektirmez.
"""
from pathlib import Path
import json
import math
import shutil
import sys
import tempfile
import unittest

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from src.tool import yon_ipucu as yi  # noqa: E402

# 2026-12-21 Pazartesi hedef; onceki islem gunu 2026-12-18 Cuma
HEDEF, ONCEKI = "2026-12-21", "2026-12-18"


def ipucu(bosluk_pct=0.0, **kw):
    p = 6000.0
    teorik = p * math.exp(bosluk_pct / 100)
    ons = 4000.0
    kur = teorik * yi.GRAM_ONS / ons
    arg = dict(hedef=HEDEF, onceki_gun=ONCEKI, onceki_kapanis=p, ons=("2026-12-18", ons), kur=(HEDEF, kur))
    arg.update(kw)
    return yi.hesapla(**arg)


class TestKural(unittest.TestCase):
    def test_frozen_parameters_match_exam_counts(self):
        self.assertEqual(sum(yi.SINAV_GUN), 874)
        self.assertEqual(sum(yi.SINAV_YUKSELEN), 484)
        self.assertAlmostEqual(yi.SINAV_IKLIM, 484 / 874)
        self.assertEqual(list(yi.SINIRLAR), sorted(yi.SINIRLAR))
        self.assertAlmostEqual(yi.olasilik(4), 139 / 175)
        self.assertAlmostEqual(yi.grup_olasiligi(0), (75 + 78 + 76) / 524)

    def test_prereg_matches_code_when_present(self):
        """On kayit varsa koddaki donmus sayilar on kayittakiyle ayni olmali."""
        if not yi.PREREG.exists():
            self.skipTest("on kayit henuz yok")
        p = json.loads(yi.PREREG.read_text(encoding="utf-8"))["kural"]
        self.assertEqual(p["A"], yi.A)
        self.assertEqual(p["B"], yi.B)
        self.assertEqual(p["sinirlar"], list(yi.SINIRLAR))
        self.assertEqual(p["sinav_yukselen"], list(yi.SINAV_YUKSELEN))
        self.assertEqual(p["sinav_gun"], list(yi.SINAV_GUN))
        self.assertEqual(p["son_saat_istanbul"], yi.SON_SAAT)

    def test_gap_and_class(self):
        self.assertAlmostEqual(ipucu(0.0)["bosluk"], 0.0, places=12)
        self.assertEqual(ipucu(0.0)["sinif"], 3)                       # skor = A ~ +%0,30 -> 4. dilim
        self.assertEqual(ipucu(1.5)["sinif"], 4)
        self.assertEqual(ipucu(1.5)["grup"], "guclu_yukselis")
        self.assertEqual(ipucu(-5.0)["sinif"], 0)
        self.assertEqual(ipucu(-5.0)["grup"], "belirsiz")
        r = ipucu(1.0)
        self.assertAlmostEqual(r["skor"], yi.A + yi.B * r["bosluk"])
        self.assertAlmostEqual(r["teorik"], r["ons_usd"] * r["kur"] / yi.GRAM_ONS)

    def test_class_boundaries_monotonic(self):
        siniflar = [yi.skor_sinif(g / 1000)[1] for g in range(-80, 40)]
        self.assertEqual(siniflar, sorted(siniflar))
        self.assertEqual(set(siniflar), {0, 1, 2, 3, 4})

    def test_stale_or_wrong_data_refused(self):
        with self.assertRaises(yi.IpucuHatasi):
            ipucu(kur=("2026-12-18", 50.0))                            # kur hedef gunun cubugu degil
        with self.assertRaises(yi.IpucuHatasi):
            ipucu(ons=(HEDEF, 4000.0))                                  # ons hedef gunun kendisi (sizinti)
        with self.assertRaises(yi.IpucuHatasi):
            ipucu(ons=("2026-12-17", 4000.0))                           # ons onceki fiziki gunden eski
        with self.assertRaises(yi.IpucuHatasi):
            ipucu(onceki_gun="2026-12-17")                              # 18 Aralik kapanisi eksik (bayat)
        with self.assertRaises(yi.IpucuHatasi):
            ipucu(hedef="2026-12-19", kur=("2026-12-19", 50.0))         # cumartesi
        with self.assertRaises(yi.IpucuHatasi):
            ipucu(onceki_kapanis=float("nan"))

    def test_selection_rule(self):
        ons = [("2026-12-17", 1.0), ("2026-12-18", 2.0), ("2026-12-21", 3.0)]
        kur = [("2026-12-18", 10.0), ("2026-12-21", 11.0), ("2026-12-22", 12.0)]
        self.assertEqual(yi.secim(ons, kur, HEDEF), (("2026-12-18", 2.0), ("2026-12-21", 11.0)))


class TestKayit(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="yon_"))
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.log = self.tmp / "log.csv"

    def test_record_before_deadline_once(self):
        sabah = pd.Timestamp("2026-12-21 08:30", tz=yi.TZ)
        r = yi.kaydet(ipucu(1.2), now=sabah, path=self.log)
        self.assertTrue(r["eklendi"])
        r2 = yi.kaydet(ipucu(-3.0), now=sabah + pd.Timedelta(minutes=5), path=self.log)
        self.assertFalse(r2["eklendi"])
        log = yi.oku(self.log)
        self.assertEqual(len(log), 1)
        self.assertTrue(yi.dogrula(log).all())
        self.assertEqual(log["sinif"].iloc[0], "4")

    def test_late_or_wrong_day_refused(self):
        self.assertIn("gec", yi.kaydet(ipucu(), now=pd.Timestamp("2026-12-21 09:00", tz=yi.TZ), path=self.log)["neden"])
        self.assertFalse(yi.kaydet(ipucu(), now=pd.Timestamp("2026-12-20 22:00", tz=yi.TZ), path=self.log)["eklendi"])
        self.assertFalse(self.log.exists())

    def test_tampered_row_detected_and_not_scored(self):
        yi.kaydet(ipucu(1.2), now=pd.Timestamp("2026-12-21 08:00", tz=yi.TZ), path=self.log)
        txt = self.log.read_text(encoding="utf-8").replace(",4,", ",3,")
        self.log.write_text(txt, encoding="utf-8")
        self.assertFalse(yi.dogrula(yi.oku(self.log)).any())
        k = yi.karne(pd.Series({pd.Timestamp(HEDEF): 6100.0}), path=self.log)
        self.assertEqual((k["bozuk"], k["puanlanan"]), (1, 0))

    def test_scoring(self):
        yi.kaydet(ipucu(1.2), now=pd.Timestamp("2026-12-21 08:00", tz=yi.TZ), path=self.log)
        hedef2 = "2026-12-22"
        ip2 = ipucu(-4.0, hedef=hedef2, onceki_gun=HEDEF, kur=(hedef2, 50.0), ons=(HEDEF, 4000.0))
        yi.kaydet(ip2, now=pd.Timestamp("2026-12-22 07:00", tz=yi.TZ), path=self.log)
        fiyat = pd.Series({pd.Timestamp(HEDEF): 6100.0})               # 22 Aralik henuz yok
        k = yi.karne(fiyat, path=self.log)
        self.assertEqual((k["kayit"], k["puanlanan"]), (2, 1))
        g = {x["grup"]: x for x in k["gruplar"]}
        self.assertEqual((g["guclu_yukselis"]["gun"], g["guclu_yukselis"]["yukseldi"]), (1, 1))
        self.assertAlmostEqual(k["brier"], (yi.olasilik(4) - 1) ** 2)
        self.assertAlmostEqual(k["brier_iklim"], (yi.SINAV_IKLIM - 1) ** 2)


class TestDenetim(unittest.TestCase):
    """src/audit.check_yon_ipucu: git'siz gecici kokte (gecmis denetimi bos kalir)."""

    def setUp(self):
        from src import audit
        self.audit = audit
        self.root = Path(tempfile.mkdtemp(prefix="yon_denetim_"))
        self.addCleanup(shutil.rmtree, self.root, ignore_errors=True)
        kod = self.root / audit.YON_KOD
        kod.parent.mkdir(parents=True)
        shutil.copyfile(PROJECT_ROOT / audit.YON_KOD, kod)
        pre = self.root / "research" / "preregistration"
        pre.mkdir(parents=True)
        import hashlib
        md5 = hashlib.md5(kod.read_bytes().replace(b"\r\n", b"\n")).hexdigest()
        (pre / "yon_ipucu_v1.json").write_text(json.dumps({"code_md5": md5}), encoding="utf-8")
        self.log = self.root / self.audit.YON

    def durumlar(self):
        return [d for d, _, _ in self.audit.check_yon_ipucu(self.root)]

    def test_clean(self):
        yi.kaydet(ipucu(1.2), now=pd.Timestamp("2026-12-21 08:00", tz=yi.TZ), path=self.log)
        self.assertEqual(set(self.durumlar()), {self.audit.OK})

    def test_code_change_fails(self):
        kod = self.root / self.audit.YON_KOD
        kod.write_text(kod.read_text(encoding="utf-8") + "\n# degisiklik\n", encoding="utf-8")
        self.assertIn(self.audit.FAIL, self.durumlar())

    def test_tampered_log_fails(self):
        yi.kaydet(ipucu(1.2), now=pd.Timestamp("2026-12-21 08:00", tz=yi.TZ), path=self.log)
        self.log.write_text(self.log.read_text(encoding="utf-8").replace(",4,", ",3,"), encoding="utf-8")
        self.assertIn(self.audit.FAIL, self.durumlar())


class TestServis(unittest.TestCase):
    """src/tool/service.yon_ipucu: sitenin kullandigi ozet (sentetik fiyat ve kayit)."""

    def setUp(self):
        from unittest import mock
        from src.tool import service as ts
        self.ts = ts
        self.tmp = Path(tempfile.mkdtemp(prefix="yon_servis_"))
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.log = self.tmp / "log.csv"
        fiyat = self.tmp / "p.csv"
        pd.DataFrame({"Date": ["2026-12-17", "2026-12-18", "2026-12-21"],
                      "kapanis_tl_gr": [5990.0, 6000.0, 6100.0]}).to_csv(fiyat, index=False)
        ts._yon_ipucu.cache_clear()
        self.addCleanup(ts._yon_ipucu.cache_clear)
        for m in (mock.patch.object(ts.k, "PATHS", [fiyat]), mock.patch.object(yi, "LOG", self.log)):
            m.start()
            self.addCleanup(m.stop)

    def test_empty_log(self):
        d = self.ts.yon_ipucu()
        self.assertIsNone(d["son"])
        self.assertEqual(d["canli"]["kayit"], 0)
        self.assertEqual(d["sinav"]["gruplar"]["guclu_yukselis"], {"gun": 175, "yukseldi": 139})
        self.assertEqual(sum(g["gun"] for g in d["sinav"]["gruplar"].values()), 874)

    def test_class_bounds_match_rule(self):
        """Sitede gosterilen bosluk sinirlari kilitli kuralin siniflariyla ayni."""
        for x in self.ts.yon_ipucu()["siniflar"]:
            alt, ust = x["bosluk_alt_pct"], x["bosluk_ust_pct"]
            orta = (alt + 0.01 if ust is None else ust - 0.01) if alt is None or ust is None else (alt + ust) / 2
            self.assertEqual(yi.skor_sinif(orta / 100)[1], x["sinif"])
            self.assertEqual((x["gun"], x["yukseldi"]), (yi.SINAV_GUN[x["sinif"]], yi.SINAV_YUKSELEN[x["sinif"]]))

    def test_last_record_scored(self):
        yi.kaydet(ipucu(1.2), now=pd.Timestamp("2026-12-21 08:00", tz=yi.TZ), path=self.log)
        d = self.ts.yon_ipucu()
        s = d["son"]
        self.assertEqual((s["hedef_gun"], s["sinif"], s["grup"]), (HEDEF, 4, "guclu_yukselis"))
        self.assertAlmostEqual(s["bosluk_pct"], 1.2, places=6)
        self.assertEqual((s["gercek"], s["yukseldi"]), (6100.0, True))
        self.assertEqual(d["canli"]["puanlanan"], 1)


class TestBulut(unittest.TestCase):
    def test_workflow_records_hint_before_heavy_steps_and_commits_only_logs(self):
        w = (PROJECT_ROOT / ".github" / "workflows" / "sabah_bulut.yml").read_text(encoding="utf-8")
        self.assertIn("run: python -m src.tool.yon_ipucu kaydet", w)
        self.assertLess(w.index("python -m src.tool.bulut_veri"), w.index("src.tool.yon_ipucu kaydet"))
        self.assertLess(w.index("src.tool.yon_ipucu kaydet"), w.index("- name: Chronos modeli"))
        self.assertIn("g=research/tool/yon_ipucu_log.csv", w)
        self.assertEqual(set(__import__("re").findall(r'git add -- "\$(\w)"', w)), {"f", "g"})
        self.assertIn('saat=$(TZ=Europe/Istanbul date +%-H)', w)


if __name__ == "__main__":
    unittest.main()
