"""
src/tool/site.py testleri: herkese acik sabit site (GitHub Pages). Gecici klasorlerde calisir.
"""
from pathlib import Path
from unittest import mock
import hashlib
import json
import re
import shutil
import sys
import tempfile
import unittest

import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from src.tool import site  # noqa: E402

JS = (PROJECT_ROOT / "src" / "web" / "ana.js").read_text(encoding="utf-8")
HTML = (PROJECT_ROOT / "src" / "web" / "index.html").read_text(encoding="utf-8")
VJS = (PROJECT_ROOT / "src" / "web" / "vitrin.js").read_text(encoding="utf-8")
VHTML = (PROJECT_ROOT / "src" / "web" / "vitrin.html").read_text(encoding="utf-8")
SJS = (PROJECT_ROOT / "src" / "web" / "sunum.js").read_text(encoding="utf-8")
SHTML = (PROJECT_ROOT / "src" / "web" / "sunum.html").read_text(encoding="utf-8")
SURUM = re.compile(r"\?v=[0-9a-f]{10}")


class Yanit:
    def __init__(self, kod, veri):
        self.status_code, self._v, self.text = kod, veri, json.dumps(veri)

    def json(self):
        return self._v


class SahteIstemci:
    def __init__(self, bozuk=None):
        self.bozuk = bozuk

    def get(self, url):
        u = url.rsplit("/", 1)[1]
        if u == self.bozuk:
            return Yanit(500, {"detail": "veri yok"})
        return Yanit(200, {"uc": u, "bilgi_gunu": "2026-11-13", "son_kapanis": 6537.4})


class TestSite(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="site_"))
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.out = self.tmp / "_site"

    def test_every_page_endpoint_is_published(self):
        """ana.js ve vitrin.js'nin istedigi her uc sitede olmali; sitede kullanilmayan uc da olmamali."""
        analiz = set(re.findall(r'"/api/tahmin/([\w-]+)"', JS))
        vitrin = set(re.findall(r'"api/tahmin/([\w-]+)\.json"', VJS))
        sunum = set(re.findall(r'"api/tahmin/([\w-]+)\.json"', SJS))
        self.assertEqual(analiz | vitrin, set(site.UCLAR))
        self.assertLessEqual(sunum, set(site.UCLAR))
        self.assertNotRegex(site.betik(JS), r'["\'`]/api/')

    def test_build_writes_relative_static_site(self):
        d = site.uret(self.out, SahteIstemci())
        self.assertEqual(d["bilgi_gunu"], "2026-11-13")
        html = (self.out / "analiz.html").read_text(encoding="utf-8")            # ayrintili analiz sayfasi
        self.assertRegex(html, r'href="static/ana\.css\?v=[0-9a-f]{10}"')
        self.assertRegex(html, r'src="static/ana\.js\?v=[0-9a-f]{10}"')
        self.assertNotIn('"/static/', html)
        self.assertNotIn('href="/detay"', html)                                     # sunucu gerektiren baglantilar yok
        self.assertNotIn('href="/docs"', html)
        self.assertIn("Gram_Altin_Proje_Raporu.pdf", html)
        self.assertIn('href="index.html"', html)                                    # ana sayfaya donus
        js = (self.out / "static" / "ana.js").read_text(encoding="utf-8") + \
            (self.out / "static" / "vitrin.js").read_text(encoding="utf-8")
        for u in site.UCLAR:
            self.assertIn(f'"api/tahmin/{u}.json"', js)
            self.assertEqual(json.loads((self.out / "api" / "tahmin" / f"{u}.json").read_text(encoding="utf-8"))["uc"], u)
        self.assertTrue((self.out / ".nojekyll").exists())
        self.assertEqual((self.out / "static" / "ana.css").read_bytes(), (PROJECT_ROOT / "src" / "web" / "ana.css").read_bytes())

    def test_home_page_is_simple_showcase(self):
        """Ana sayfa (index.html) sade vitrindir; ayrintili sayfaya baglanir, yalnizca yayimlanan JSON'lari okur."""
        site.uret(self.out, SahteIstemci())
        html = (self.out / "index.html").read_text(encoding="utf-8")
        self.assertEqual(SURUM.sub("", html), VHTML)                                # surum ozeti disinda kaynakla ayni
        self.assertRegex(html, r'href="static/vitrin\.css\?v=[0-9a-f]{10}"')
        self.assertRegex(html, r'src="static/vitrin\.js\?v=[0-9a-f]{10}"')
        self.assertIn('href="analiz.html"', html)
        self.assertIn("yatırım tavsiyesi değildir", html)
        self.assertNotRegex(html, r'(href|src)="/')                                 # mutlak yol yok (alt klasorde yayin)
        js = (self.out / "static" / "vitrin.js").read_text(encoding="utf-8")
        istenen = set(re.findall(r'"api/tahmin/([\w-]+)\.json"', js))
        self.assertTrue(istenen and istenen <= set(site.UCLAR))
        for u in istenen:
            self.assertTrue((self.out / "api" / "tahmin" / f"{u}.json").exists())
        self.assertTrue((self.out / "static" / "vitrin.css").exists())

    def test_presentation_page_published(self):
        """Sunum (sunum.html) ayni JSON dosyalarini goreli yolla okur; her sabah siteyle birlikte guncellenir."""
        site.uret(self.out, SahteIstemci())
        html = (self.out / "sunum.html").read_text(encoding="utf-8")
        self.assertEqual(SURUM.sub("", html), SHTML)
        self.assertRegex(html, r'src="static/sunum\.js\?v=')
        self.assertRegex(html, r'href="static/sunum\.css\?v=')
        self.assertRegex(html, r'href="static/vitrin\.css\?v=')                           # renkler ve cam kartlar ortak
        self.assertNotRegex(html, r'(href|src)="/')
        self.assertEqual(len(re.findall(r'<section class="slayt', html)), 12)
        js = (self.out / "static" / "sunum.js").read_text(encoding="utf-8")
        self.assertEqual(js, SJS)
        istenen = set(re.findall(r'"api/tahmin/([\w-]+)\.json"', js))
        self.assertTrue(istenen and istenen <= set(site.UCLAR))
        for u in istenen:
            self.assertTrue((self.out / "api" / "tahmin" / f"{u}.json").exists())
        self.assertTrue((self.out / "static" / "sunum.css").exists())
        with self.assertRaises(site.SiteHatasi):
            site.vitrin_betik('fetch("/api/tahmin/ufuklar")', "sunum.js")

    def test_static_links_change_with_content(self):
        """Tasarim ya da betik degisince adresi de degisir: tarayici eski tasarimi yeni sayfayla kullanamaz."""
        site.uret(self.out, SahteIstemci())
        for ad in ("index.html", "analiz.html", "sunum.html"):
            html = (self.out / ad).read_text(encoding="utf-8")
            baglar = re.findall(r'(?:href|src)="(static/[^"?]+)(?:\?v=([0-9a-f]{10}))?"', html)
            self.assertGreaterEqual(len(baglar), 2)
            for dosya, surum in baglar:
                self.assertEqual(surum, hashlib.sha256((self.out / dosya).read_bytes()).hexdigest()[:10], (ad, dosya))
        ornek = '<link rel="stylesheet" href="static/vitrin.css">'
        once = site.surumle(ornek, self.out)
        self.assertEqual(once, site.surumle(ornek, self.out))                       # icerik ayniysa adres ayni
        with open(self.out / "static" / "vitrin.css", "a", encoding="utf-8") as f:
            f.write("/* degisti */")
        self.assertNotEqual(once, site.surumle(ornek, self.out))
        with self.assertRaises(site.SiteHatasi):                                    # olmayan dosyaya baglanti: site uretilmez
            site.surumle('<script src="static/yok.js"></script>', self.out)

    def test_showcase_unknown_endpoint_refused(self):
        with self.assertRaises(site.SiteHatasi):
            site.vitrin_betik('fetch("api/tahmin/yeni-uc.json")')
        with self.assertRaises(site.SiteHatasi):
            site.vitrin_betik('fetch("api/tahmin/ufuklar.json"); fetch("/api/tahmin/ufuklar")')

    def test_source_files_unchanged(self):
        site.uret(self.out, SahteIstemci())
        self.assertEqual((PROJECT_ROOT / "src" / "web" / "ana.js").read_text(encoding="utf-8"), JS)
        self.assertEqual((PROJECT_ROOT / "src" / "web" / "index.html").read_text(encoding="utf-8"), HTML)
        self.assertEqual((PROJECT_ROOT / "src" / "web" / "vitrin.js").read_text(encoding="utf-8"), VJS)
        self.assertEqual((PROJECT_ROOT / "src" / "web" / "vitrin.html").read_text(encoding="utf-8"), VHTML)
        self.assertEqual((PROJECT_ROOT / "src" / "web" / "sunum.js").read_text(encoding="utf-8"), SJS)

    def test_failed_endpoint_keeps_previous_site(self):
        site.uret(self.out, SahteIstemci())
        once = {p: p.read_bytes() for p in self.out.rglob("*") if p.is_file()}
        with self.assertRaises(site.SiteHatasi):
            site.uret(self.out, SahteIstemci(bozuk="canli-karne"))
        self.assertEqual({p: p.read_bytes() for p in self.out.rglob("*") if p.is_file()}, once)   # yarim site yok

    def test_unconverted_api_call_refused(self):
        with self.assertRaises(site.SiteHatasi):
            site.betik('al("/api/tahmin/yeni-uc")')

    def test_real_api_end_to_end(self):
        """Gercek API (src/api/app.py) sentetik fiyatlarla: bes ucun hepsi uretilir."""
        from fastapi.testclient import TestClient
        from src.api import app as api
        from src.tool import service as ts
        csvp = self.tmp / "p.csv"
        d = pd.bdate_range("2018-07-02", "2026-11-13")
        rng = np.random.default_rng(3)
        pd.DataFrame({"Date": d.strftime("%Y-%m-%d"),
                      "kapanis_tl_gr": 6500 * np.exp(np.cumsum(rng.normal(0, 0.01, len(d))) - 0.5)}).to_csv(csvp, index=False)
        from src.tool import yon_ipucu as yi
        onbellek = (ts._ufuklar, ts._bu_yil_yarisma, ts._canli_karne, ts._yon_ipucu)
        for f in onbellek:
            f.cache_clear()
        with mock.patch.object(ts.k, "PATHS", [csvp]), mock.patch.object(ts.yr, "chronos_var", return_value=False), \
                mock.patch.object(yi, "LOG", self.tmp / "yon_yok.csv"):
            r = site.uret(self.out, TestClient(api.app, base_url="http://127.0.0.1"))
        for f in onbellek:
            f.cache_clear()
        self.assertEqual(r["bilgi_gunu"], "2026-11-13")
        u = json.loads((self.out / "api" / "tahmin" / "ufuklar.json").read_text(encoding="utf-8"))
        self.assertEqual([x["ufuk_gun"] for x in u["ufuklar"]], [1, 3, 5])
        # ana sayfanin (vitrin.js) kullandigi alanlar gercek API ciktisinda var
        for x in u["ufuklar"]:
            for k in ("aralik80", "hedef_gun_yaklasik", "gunluk_sigma_pct"):
                self.assertIn(k, x)
        y = json.loads((self.out / "api" / "tahmin" / "bu-yil-yarisma.json").read_text(encoding="utf-8"))
        for k in ("yil", "gun", "aralik80_tuttu", "aralik80_pct", "gunler"):
            self.assertIn(k, y)
        self.assertTrue({"tarih", "gercek", "lo80", "hi80"} <= set(y["gunler"][0]))
        c = json.loads((self.out / "api" / "tahmin" / "canli-karne.json").read_text(encoding="utf-8"))
        self.assertIn("ufuklar", c)
        # sunumun (sunum.js) kullandigi alanlar
        self.assertTrue({"kayit", "baslangic"} <= set(c))
        for x in c["ufuklar"]:
            self.assertTrue({"ufuk_gun", "puanlanan", "tuttu80"} <= set(x))
        ya = json.loads((self.out / "api" / "tahmin" / "yarisma.json").read_text(encoding="utf-8"))
        self.assertIn("model_sayisi", ya)
        for x in ya["ufuklar"]:
            self.assertTrue({"kazanan", "modeller", "final", "sabit", "anlamlilik"} <= set(x))
            self.assertTrue({"nokta_hata", "rw_hata", "tutma80", "genislik80", "gun"} <= set(x["final"]))
            self.assertIn("genislik80", x["sabit"]["final"])
            self.assertTrue({"iyilesme_pct", "p_degeri"} <= set(x["anlamlilik"]["final"]))
            self.assertTrue({"model", "puan", "uygun"} <= set(x["modeller"][0]))
        self.assertIn("bilgi_gunu", u)
        self.assertIn("son_kapanis", u)
        # yon ipucu: kayit yokken bos "son", sinav ozeti ve bes sinif yine yayimlanir
        yon = json.loads((self.out / "api" / "tahmin" / "yon-ipucu.json").read_text(encoding="utf-8"))
        self.assertIsNone(yon["son"])
        self.assertEqual([x["sinif"] for x in yon["siniflar"]], [0, 1, 2, 3, 4])
        for x in yon["siniflar"]:
            self.assertTrue({"gun", "yukseldi", "bosluk_alt_pct", "bosluk_ust_pct"} <= set(x))
        self.assertTrue({"isabet_pct", "hep_yukari_pct", "gruplar", "iklim"} <= set(yon["sinav"]))
        self.assertEqual(set(yon["sinav"]["gruplar"]), {"guclu_yukselis", "yukselis", "belirsiz"})
        self.assertEqual(yon["canli"]["puanlanan"], 0)


if __name__ == "__main__":
    unittest.main()
