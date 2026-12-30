// Altin Pusulasi canli sunumu. Slaytlar sitedeki JSON dosyalarindan beslenir; site her sabah yeniden uretildigi icin
// sunumdaki sayilar da (canli karne, bugunun yon tahmini) kendiliginden guncellenir. Model hesabi yapilmaz.
"use strict";

const UCLAR = ["api/tahmin/ufuklar.json", "api/tahmin/bu-yil-yarisma.json", "api/tahmin/canli-karne.json", "api/tahmin/yarisma.json"];
const YON_UCU = "api/tahmin/yon-ipucu.json";
// "?pdf": yedek PDF icin animasyonsuz, her sey son haliyle (slaytlarin ekran goruntusu alinir)
const PDF = new URLSearchParams(location.search).has("pdf");
if (PDF) document.body.classList.add("durgun");
const HAREKET_AZ = PDF || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const tl = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const yuzde = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const $ = (id) => document.getElementById(id);
const yaz = (id, m) => { const el = $(id); if (el) el.textContent = m; };
const SVG = "http://www.w3.org/2000/svg";
const svgEl = (ad, oz) => { const e = document.createElementNS(SVG, ad); for (const [k, v] of Object.entries(oz || {})) e.setAttribute(k, v); return e; };

const AD = { "Sabit aralik": "Sabit aralık (basit)", "Gecmis benzer": "Geçmiş benzer günler", "EWMA": "EWMA", "GARCH-t": "GARCH-t",
  "GJR-t": "GJR-GARCH", "EWMA+ACI": "EWMA + ayar", "GARCH-t+ACI": "GARCH-t + ayar", "XGBoost-kantil": "XGBoost (makine öğr.)",
  "ARIMA-GARCH": "ARIMA-GARCH", "HAR": "HAR", "Rejim (Markov)": "Rejim (Markov)", "Birlesim": "Birleşim (3 model)",
  "HAR-X": "HAR-X (dış piyasa)", "GARCH-t+olay": "GARCH-t + Fed günleri", "Chronos": "Chronos (yapay zekâ)", "Birlesim-2": "ARIMA-GARCH+Chronos" };
const ad = (m) => AD[m] || m;

function tarih(s, secenek) {
  const [y, a, g] = s.split("-").map(Number);
  return new Date(y, a - 1, g).toLocaleDateString("tr-TR", secenek || { day: "numeric", month: "long" });
}
function ekInde(n) {
  const birler = ["", "inde", "sinde", "ünde", "ünde", "inde", "sında", "sinde", "inde", "unda"];
  const onlar = ["", "unda", "sinde", "unda", "ında", "sinde", "ında", "inde", "inde", "ında"];
  const ek = n === 0 ? "ında" : n % 10 ? birler[n % 10] : n % 100 ? onlar[(n % 100) / 10] : n % 1000 ? "ünde" : "inde";
  return `${n}'${ek}`;
}
// Sayi sifirdan hedefe akar (slayta her giriste yeniden).
function say(el, hedef, bicim, sure = 1400, gecikme = 0) {
  if (!el) return;
  if (HAREKET_AZ) { el.textContent = bicim(hedef); return; }
  el.textContent = bicim(0);
  setTimeout(() => {
    const t0 = performance.now();
    const kare = (t) => {
      const p = Math.min(1, (t - t0) / sure), e = 1 - Math.pow(1 - p, 3);
      el.textContent = bicim(hedef * e);
      if (p < 1) requestAnimationFrame(kare);
    };
    requestAnimationFrame(kare);
  }, gecikme);
}
const pctYaz = (v) => `%${Math.round(v)}`;

// ---------- Sahne: olcek ve gezinme ----------
const slaytlar = [...document.querySelectorAll(".slayt")];
const girisler = {};          // slayt adi -> slayta her girildiginde calisan islev
let simdiki = -1;

// Dik tutulan telefonda sahne kucultulmez; slaytlar ekran genisligine gore dizilir (sunum.css sonundaki telefon bolumu).
const TELEFON = window.matchMedia("(max-width: 600px) and (orientation: portrait)");
const telefonda = () => !PDF && TELEFON.matches;

function olcekle() {
  if (telefonda()) { $("sahne").style.transform = "none"; return; }
  const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
  $("sahne").style.transform = `scale(${s}) translate(-50%, -50%)`;
}

function git(i) {
  i = Math.max(0, Math.min(slaytlar.length - 1, i));
  if (i === simdiki) return;
  slaytlar.forEach((s, j) => { s.classList.toggle("aktif", j === i); s.classList.toggle("once", j < i); });
  slaytlar[i].scrollTop = 0;
  simdiki = i;
  yaz("sayac", `${i + 1} / ${slaytlar.length}`);
  $("ilerleme").style.width = `${(100 * (i + 1)) / slaytlar.length}%`;
  history.replaceState(null, "", `#${i + 1}`);
  const f = girisler[slaytlar[i].dataset.ad];
  if (f) f();
}

document.addEventListener("keydown", (e) => {
  if (["ArrowRight", "PageDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); git(simdiki + 1); }
  else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); git(simdiki - 1); }
  else if (e.key === "Home") git(0);
  else if (e.key === "End") git(slaytlar.length - 1);
  else if (e.key === "f" || e.key === "F") {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
  }
});
document.addEventListener("click", (e) => {
  if (e.target.closest("button, a")) return;
  git(simdiki + (e.clientX > window.innerWidth / 3 ? 1 : -1));
});
window.addEventListener("resize", olcekle);
TELEFON.addEventListener("change", () => {                          // telefon cevrilince grafikler yeni olcuyle cizilir
  olcekle();
  const f = simdiki >= 0 && girisler[slaytlar[simdiki].dataset.ad];
  if (f) f();
});
let dokunus = null;                                                // telefonda parmakla yana kaydirma
document.addEventListener("touchstart", (e) => { dokunus = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
document.addEventListener("touchend", (e) => {
  if (!dokunus || !telefonda()) return;
  const dx = e.changedTouches[0].clientX - dokunus.clientX, dy = e.changedTouches[0].clientY - dokunus.clientY;
  dokunus = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) git(simdiki + (dx < 0 ? 1 : -1));
}, { passive: true });

// Ogeleri sirayla belirt: .belir sinifi ve --s sira numarasi
function sirala() {
  slaytlar.forEach((s) => {
    [...s.children].forEach((c, i) => { c.classList.add("belir"); c.style.setProperty("--s", i); });
  });
}

function seciciKur(kutu, sec) {
  const isik = kutu.querySelector(".secici-isik");
  const dugmeler = [...kutu.querySelectorAll("button")];
  const kaydir = (b) => { isik.style.left = `${b.offsetLeft}px`; isik.style.width = `${b.offsetWidth}px`; };
  dugmeler.forEach((b) => b.addEventListener("click", () => {
    dugmeler.forEach((x) => x.classList.toggle("secili", x === b));
    kaydir(b); sec(b);
  }));
  const ilk = dugmeler.find((b) => b.classList.contains("secili"));
  return () => { kaydir(ilk && ilk.classList.contains("secili") ? ilk : dugmeler.find((b) => b.classList.contains("secili"))); };
}

// Bir SVG'ye fiyat cizgisi (ve istenirse tahmin bandi) cizer; cizgi soldan saga akar.
function fiyatCiz(svg, gunler, W, H, bant) {
  svg.innerHTML = "";
  const dar = telefonda();
  if (dar) { W = svg.clientWidth; H = svg.clientHeight; }           // telefonda cizim, kutunun gercek olcusunde
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const sol = dar ? 46 : 90, sag = dar ? 6 : 16, ust = dar ? 10 : 16, alt = dar ? 28 : 40;
  const lo = Math.min(...gunler.map((d) => (bant ? Math.min(d.lo80, d.gercek) : d.gercek)));
  const hi = Math.max(...gunler.map((d) => (bant ? Math.max(d.hi80, d.gercek) : d.gercek)));
  const pay = (hi - lo) * 0.06, ymin = lo - pay, ymax = hi + pay;
  const X = (i) => sol + (i * (W - sol - sag)) / (gunler.length - 1);
  const Y = (v) => ust + ((ymax - v) * (H - ust - alt)) / (ymax - ymin);
  const adim = [100, 200, 250, 500, 1000].find((k) => (ymax - ymin) / k <= 6);
  for (let v = Math.ceil(ymin / adim) * adim; v <= ymax; v += adim) {
    svg.appendChild(svgEl("line", { x1: sol, x2: W - sag, y1: Y(v), y2: Y(v), class: "eksen-cizgi" }));
    const t = svgEl("text", { x: sol - (dar ? 9 : 14), y: Y(v) + (dar ? 4 : 7), "text-anchor": "end", class: "eksen-yazi" }); t.textContent = tl.format(v); svg.appendChild(t);
  }
  let ay = "", sira = 0;
  gunler.forEach((d, i) => {
    const a = d.tarih.slice(0, 7);
    if (a !== ay && i < gunler.length - 8) {
      ay = a;
      if (dar && sira++ % 2) return;                                // telefonda iki ayda bir etiket
      const t = svgEl("text", { x: X(i), y: H - 8, class: "eksen-yazi" }); t.textContent = tarih(d.tarih, { month: "short" }); svg.appendChild(t);
    }
  });
  if (bant) {
    const gr = svgEl("linearGradient", { id: "s-bant", x1: 0, y1: 0, x2: 0, y2: 1 });
    gr.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#f2d48a", "stop-opacity": .34 }));
    gr.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#b8862e", "stop-opacity": .14 }));
    const tanim = svgEl("defs"); tanim.appendChild(gr); svg.appendChild(tanim);
    const yol = gunler.map((d, i) => `${X(i)},${Y(d.hi80)}`).concat(gunler.map((d, i) => `${X(i)},${Y(d.lo80)}`).reverse());
    svg.appendChild(svgEl("polygon", { points: yol.join(" "), fill: "url(#s-bant)", stroke: "rgba(242,212,138,.5)", "stroke-width": 1 }));
  }
  const cizgi = svgEl("polyline", { class: "cizgi-yol", points: gunler.map((d, i) => `${X(i)},${Y(d.gercek)}`).join(" ") });
  svg.appendChild(cizgi);
  if (bant) {
    gunler.forEach((d, i) => {
      if (d.gercek < d.lo80 || d.gercek > d.hi80) svg.appendChild(svgEl("circle", { cx: X(i), cy: Y(d.gercek), r: dar ? 3 : 5, fill: "#ef7d63", stroke: "#0b0c10", "stroke-width": 2 }));
    });
  }
  if (!HAREKET_AZ) {
    const u = Math.ceil(cizgi.getTotalLength()) + 1;
    cizgi.style.strokeDasharray = u; cizgi.style.strokeDashoffset = u;
    cizgi.getBoundingClientRect();
    cizgi.style.transition = "stroke-dashoffset 2.2s cubic-bezier(.4,0,.2,1) .3s";
    requestAnimationFrame(() => { cizgi.style.strokeDashoffset = 0; });
  }
  return { X, Y };
}

// ---------- Slaytlar ----------
function kur(u, yil, canli, yar, yon) {
  const gunler = yil.gunler.filter((d) => d.gercek != null && d.lo80 != null);

  // 1. Kapak
  yaz("k-tarih", tarih(u.bilgi_gunu));
  yaz("k-fiyat", tl.format(u.son_kapanis));

  // 2. Soru: 2026 fiyat yolu
  const enDusuk = gunler.reduce((a, b) => (b.gercek < a.gercek ? b : a));
  const enYuksek = gunler.reduce((a, b) => (b.gercek > a.gercek ? b : a));
  const hareket = gunler.slice(1).reduce((t, d, i) => t + Math.abs(d.gercek - gunler[i].gercek), 0) / (gunler.length - 1);
  yaz("s2-min-t", tarih(enDusuk.tarih)); yaz("s2-max-t", tarih(enYuksek.tarih));
  girisler.soru = () => {
    fiyatCiz($("s2-cizim"), gunler, 1000, 420, false);
    say($("s2-min"), enDusuk.gercek, (v) => `${tl.format(v)} TL`, 1200, 300);
    say($("s2-max"), enYuksek.gercek, (v) => `${tl.format(v)} TL`, 1200, 450);
    say($("s2-oyna"), hareket, (v) => `±${tl.format(v)} TL`, 1200, 600);
  };

  // 3. Nokta tahmini "yarin = bugun"den ne kadar iyi
  const bir = yar.ufuklar.find((x) => x.ufuk_gun === 1);
  const iyi = 100 * (1 - bir.final.nokta_hata / bir.final.rw_hata);
  girisler.bilinemez = () => say($("s3-nokta"), iyi, (v) => `%${yuzde.format(v)}`, 1200, 500);

  // 4. Kurallar
  girisler.kurallar = () => say($("s4-kayit"), canli.kayit, (v) => tl.format(v), 1200, 1200);

  // 5. Yarisma
  yaz("s5-sayi", String(yar.model_sayisi));
  const liste = $("s5-liste");
  const yarismaCiz = (h) => {
    const x = yar.ufuklar.find((y) => y.ufuk_gun === h);
    const temel = x.modeller.find((m) => m.model === "Sabit aralik");
    // Kurala uyanlar puan sirasiyla once, elenenler (tutma orani hedeften cok sapan) sonra
    const satirlar = x.modeller.map((m) => ({ ...m, iyi: temel ? (100 * (temel.puan - m.puan)) / temel.puan : 0 }))
      .sort((p, q) => (p.uygun === q.uygun ? p.puan - q.puan : p.uygun ? -1 : 1));
    const enIyi = Math.max(...satirlar.map((m) => m.iyi), 1);
    liste.innerHTML = "";
    satirlar.forEach((m, i) => {
      const d = document.createElement("div");
      d.className = "model" + (m.model === x.kazanan ? " kazanan" : !m.uygun ? " elendi" : "") + (m.model === "Sabit aralik" ? " temel" : "");
      const sira = document.createElement("span"); sira.className = "sira"; sira.textContent = i + 1;
      const isim = document.createElement("span"); isim.className = "ad"; isim.textContent = ad(m.model);
      const ray = document.createElement("div"); ray.className = "ray"; const dolu = document.createElement("i"); ray.appendChild(dolu);
      const deger = document.createElement("span"); deger.className = "deger";
      deger.textContent = m.model === "Sabit aralik" ? "temel" : `${m.iyi >= 0 ? "+" : "−"}%${yuzde.format(Math.abs(m.iyi))}`;
      d.append(sira, isim, ray, deger);
      liste.appendChild(d);
      setTimeout(() => { dolu.style.width = `${Math.max(2, (100 * Math.max(0, m.iyi)) / enIyi)}%`; }, 250 + i * 45);
    });
  };
  let vade = 1;
  const isikYerlestir = seciciKur($("s5-secici"), (b) => { vade = Number(b.dataset.u); yarismaCiz(vade); });
  girisler.yarisma = () => { isikYerlestir(); yarismaCiz(vade); };

  // 6. Aralik sonucu (2023-2026 sinavi)
  const sutunlar = $("s6-sutunlar");
  const VADE = { 1: "Yarın", 3: "3 iş günü sonra", 5: "1 hafta sonra" };
  yar.ufuklar.forEach((x) => {
    const f = x.final, s = x.sabit.final, a = x.anlamlilik.final;
    const dar = 100 * (1 - f.genislik80 / s.genislik80);
    const k = document.createElement("div");
    k.className = "kart cam ufuk-kart";
    k.innerHTML = `<div class="halka-sar"><svg viewBox="0 0 120 120" class="buyuk-halka"><circle cx="60" cy="60" r="52" class="bh-zemin"/><circle cx="60" cy="60" r="52" class="bh-dolu"/></svg>
      <div class="halka-ici"><b></b><span>tuttu</span></div></div><h3></h3><p class="satir"></p><p class="satir"></p><span class="rozet"></span>`;
    k.querySelector("h3").textContent = VADE[x.ufuk_gun];
    const [s1, s2] = k.querySelectorAll(".satir");
    s1.innerHTML = `Basit yönteme göre <b></b> daha dar aralık`; s1.querySelector("b").textContent = `%${Math.round(dar)}`;
    s2.textContent = `${f.gun} iş günü · ${ad(x.kazanan)}`;
    k.querySelector(".rozet").textContent = `Puan %${yuzde.format(a.iyilesme_pct)} daha iyi · p ${a.p_degeri < 0.001 ? "< 0,001" : "= " + a.p_degeri.toFixed(3).replace(".", ",")}`;
    k.dataset.oran = f.tutma80 / 100;
    sutunlar.appendChild(k);
  });
  girisler.aralik = () => {
    [...sutunlar.children].forEach((k, i) => {
      const c = k.querySelector(".bh-dolu"), o = Number(k.dataset.oran);
      c.style.transition = "none"; c.style.strokeDashoffset = 326.73; c.getBoundingClientRect();
      c.style.transition = ""; setTimeout(() => { c.style.strokeDashoffset = 326.73 * (1 - o); }, 300 + i * 200);
      say(k.querySelector(".halka-ici b"), 100 * o, pctYaz, 1500, 300 + i * 200);
    });
  };

  // 7. 2026 grafigi
  yaz("s7-alt", `${yil.yil}'da ${yil.gun} iş gününün ${ekInde(yil.aralik80_tuttu)} gerçek fiyat, bir gün önceden çizilen aralığın içinde kaldı. Kırmızı noktalar: dışında kalan günler.`);
  girisler.grafik = () => {
    fiyatCiz($("s7-cizim"), gunler, 1400, 470, true);
    say($("s7-pct"), yil.aralik80_pct, pctYaz, 1500, 400);
  };

  // 8. Canli karne
  const puan = canli.ufuklar.reduce((t, x) => t + x.puanlanan, 0);
  const tuttu = canli.ufuklar.reduce((t, x) => t + x.tuttu80, 0);
  yaz("s8-baslik", `${puan} tahminin ${tuttu}'i tuttu`);
  yaz("s8-alt", `${tarih(canli.baslangic)}'den beri her iş günü sabah, gerçek fiyat belli olmadan kaydedildi. Toplam ${canli.kayit} kayıt; sonradan düzeltme ya da silme yok.`);
  const ufukKutu = $("s8-ufuklar");
  canli.ufuklar.forEach((x) => {
    const r = document.createElement("div");
    r.className = "kart cam ufuk-satir";
    const b = document.createElement("b"); b.textContent = VADE[x.ufuk_gun];
    const n = document.createElement("div"); n.className = "noktalar-k";
    for (let i = 0; i < x.puanlanan; i++) {
      const s = document.createElement("span"); s.className = i < x.tuttu80 ? "e" : "h"; s.style.transitionDelay = `${300 + i * 25}ms`; n.appendChild(s);
    }
    const o = document.createElement("span"); o.className = "oran"; o.textContent = `${x.tuttu80} / ${x.puanlanan}`;
    r.append(b, n, o);
    ufukKutu.appendChild(r);
  });
  girisler.canli = () => {
    const c = $("s8-halka"), o = puan ? tuttu / puan : 0;
    c.style.transition = "none"; c.style.strokeDashoffset = 326.73; c.getBoundingClientRect();
    c.style.transition = ""; setTimeout(() => { c.style.strokeDashoffset = 326.73 * (1 - o); }, 300);
    say($("s8-pct"), 100 * o, pctYaz, 1500, 300);
  };

  // 10. Yon sinavi ve 11. bugun
  yonKur(yon, u);

  // 12. Kapanis
  const sinav1 = bir.final.tutma80;
  yaz("s12-canli", `${tuttu} / ${puan}`);
  girisler.kapanis = () => say($("s12-aralik"), sinav1, pctYaz, 1300, 300);
}

const GRUP = {
  guclu_yukselis: { karar: "Güçlü yükseliş bekleniyor", sutun: "Güçlü yükseliş", yukari: true, renk: "#6fe0a2" },
  yukselis: { karar: "Yükseliş bekleniyor", sutun: "Yükseliş", yukari: true, renk: "#8fdcae" },
  belirsiz: { karar: "Yükseliş beklenmiyor", sutun: "Yükseliş beklenmiyor", yukari: false, renk: "#ef8f78" },
};
const dogruOran = (ad, g) => (GRUP[ad].yukari ? g.yukseldi : g.gun - g.yukseldi) / g.gun;

function istanbulGunu() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function yonKur(yon, u) {
  const sinav = yon && yon.sinav;
  // 10. Sinav: uc sinyalin dogru cikma orani
  if (sinav) {
    const sira = ["belirsiz", "yukselis", "guclu_yukselis"];
    const kutu = $("s10-sutunlar");
    const cubuk = sira.map((ad) => {
      const g = sinav.gruplar[ad], o = dogruOran(ad, g);
      const s = document.createElement("div"); s.className = "s-sutun"; s.style.setProperty("--r", GRUP[ad].renk);
      const b = document.createElement("b"); const i = document.createElement("i"); const e = document.createElement("em");
      e.textContent = `"${GRUP[ad].sutun}"\n${g.gun} gün`; e.style.whiteSpace = "pre-line";
      s.append(b, i, e); kutu.appendChild(s);
      return [b, i, o];
    });
    const toplam = sira.reduce((t, ad) => t + sinav.gruplar[ad].gun, 0);
    const dogru = sira.reduce((t, ad) => t + Math.round(dogruOran(ad, sinav.gruplar[ad]) * sinav.gruplar[ad].gun), 0);
    const gg = sinav.gruplar.guclu_yukselis;
    yaz("s10-genel-alt", `${toplam} iş günü · yazı-tura %50`);
    yaz("s10-guclu-alt", `${gg.gun} günün ${ekInde(gg.yukseldi)} altın gerçekten yükseldi`);
    yaz("s12-guclu", `%${Math.round((100 * gg.yukseldi) / gg.gun)}`);
    yaz("s12-yon", `%${Math.round((100 * dogru) / toplam)}`);
    girisler.yonsinav = () => {
      cubuk.forEach(([b, i, o], j) => {
        const s = i.parentNode;
        s.style.setProperty("--o", 0);
        setTimeout(() => { s.style.setProperty("--o", o); }, 300 + j * 200);
        say(b, 100 * o, pctYaz, 1300, 300 + j * 200);
      });
      say($("s10-genel"), (100 * dogru) / toplam, (v) => `%${yuzde.format(v)}`, 1500, 400);
      say($("s10-guclu"), (100 * gg.yukseldi) / gg.gun, pctYaz, 1500, 600);
    };
  }

  // 11. Bugun: yon tahmini + yarinin araligi + canli yon karnesi
  const bir = u.ufuklar.find((x) => x.ufuk_gun === 1);
  yaz("s11-lo", tl.format(Math.floor(bir.aralik80[0] / 10) * 10));
  yaz("s11-hi", tl.format(Math.ceil(bir.aralik80[1] / 10) * 10));
  yaz("s11-aralik-etiket", `${tarih(bir.hedef_gun_yaklasik, { weekday: "long", day: "numeric", month: "long" })} büyük ihtimalle`);
  const bugun = istanbulGunu();
  const son = yon && yon.son;
  const kart = $("s11-kart");
  yaz("s11-baslik", `Bugün · ${tarih(bugun, { weekday: "long", day: "numeric", month: "long" })}`);
  if (son) {
    const g = GRUP[son.grup] || GRUP.belirsiz;
    const o = sinav ? dogruOran(son.grup, sinav.gruplar[son.grup]) : null;
    kart.dataset.grup = son.grup;
    yaz("s11-etiket", son.hedef_gun === bugun ? "Bugünün yön tahmini" : `Son yön tahmini · ${tarih(son.hedef_gun, { weekday: "long", day: "numeric", month: "long" })}`);
    yaz("s11-karar", g.karar);
    if (o != null) yaz("s11-yuzde", `Bu sinyal geçmişte 10 günün ${ekInde(Math.round(10 * o))} doğru çıktı`);
    if (son.gercek != null) {
      const fark = son.gercek - son.onceki_kapanis;
      yaz("s11-sonuc", `${g.yukari === son.yukseldi ? "✓ Doğru çıktı: " : ""}gün ${tl.format(son.gercek)} TL ile kapandı (${fark > 0 ? "▲ +" : fark < 0 ? "▼ −" : ""}${tl.format(Math.abs(fark))} TL)`);
    }
  } else {
    yaz("s11-karar", "İlk tahmin yakında");
    yaz("s11-yuzde", "Her iş günü sabah 07:30 civarında");
  }
  const c = yon && yon.canli;
  const canliYeter = !!c && c.puanlanan >= 30;   // az gunle oran yaniltir (ana sayfadaki CANLI_ESIK ile ayni)
  const kutu = $("s11-noktalar");
  kutu.hidden = !canliYeter;
  (canliYeter ? c.son || [] : []).slice().sort((a, b) => (a.hedef_gun < b.hedef_gun ? -1 : 1)).forEach((r) => {
    const s = document.createElement("span");
    const dogru = r.yukseldi == null ? null : GRUP[r.grup].yukari === r.yukseldi;
    s.className = dogru == null ? "b" : dogru ? "e" : "h";
    s.textContent = dogru == null ? "" : dogru ? "✓" : "✗";
    s.title = `${tarih(r.hedef_gun)}: ${GRUP[r.grup].karar}`;
    kutu.appendChild(s);
  });
  yaz("s11-karne", canliYeter
    ? `21 Aralık'tan beri ${c.puanlanan} günün ${ekInde(Math.round(c.isabet * c.puanlanan))} yön doğru (%${Math.round(100 * c.isabet)})`
    : "Canlı yön kaydı 21 Aralık'ta başladı. 30 iş günü dolunca oranı burada yayımlanacak.");
}

async function basla() {
  olcekle();
  sirala();
  const yonSoz = fetch(YON_UCU).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  try {
    const [u, yil, canli, yar] = await Promise.all(UCLAR.map((url) => fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    })));
    kur(u, yil, canli, yar, await yonSoz);
  } catch (e) {
    console.error(e);
  }
  const bas = Number((location.hash || "#1").slice(1)) || 1;
  git(bas - 1);
}

basla();
