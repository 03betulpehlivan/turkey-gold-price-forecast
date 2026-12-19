// Altin Pusulasi ana sayfasi (vitrin). Veriler sabit sitedeki JSON dosyalarindan okunur (src/tool/site.py uretir).
// Ayrintili analiz sayfasi (analiz.html) ayri; bu dosya yalnizca gosterim yapar, model hesabi yapmaz.
"use strict";

const UCLAR = ["api/tahmin/ufuklar.json", "api/tahmin/bu-yil-yarisma.json", "api/tahmin/canli-karne.json"];

// Piyasa durumu esikleri: gunluk oynaklik tahmini (%). 2006-2017 gunlerinin ucte biri / ucte ikisi (EWMA);
// 2018 ve sonrasi bu esiklerin belirlenmesinde kullanilmadi.
const ESIK_SAKIN = 0.91;
const ESIK_HAREKETLI = 1.19;
const VADE_AD = { 1: "yarın", 3: "3 iş günü sonra", 5: "1 hafta sonra" };
const HAREKET_AZ = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const tl = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const yuzde = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const $ = (id) => document.getElementById(id);
const asagi10 = (x) => Math.floor(x / 10) * 10;
const yukari10 = (x) => Math.ceil(x / 10) * 10;
const yaz = (id, m) => { const el = $(id); if (el) el.textContent = m; };

function tarih(s, secenek) {
  const [y, a, g] = s.split("-").map(Number);
  return new Date(y, a - 1, g).toLocaleDateString("tr-TR", secenek || { day: "numeric", month: "long" });
}

// Sayi animasyonu: ogedeki eski degerden yenisine akarak gecer.
function say(el, hedef, bicim = (v) => tl.format(v), sure = 900) {
  if (!el) return;
  const bas = Number(el.dataset.v || hedef * 0.985);
  el.dataset.v = hedef;
  if (HAREKET_AZ) { el.textContent = bicim(hedef); return; }
  const t0 = performance.now();
  const kare = (t) => {
    const p = Math.min(1, (t - t0) / sure);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = bicim(bas + (hedef - bas) * e);
    if (p < 1) requestAnimationFrame(kare);
  };
  requestAnimationFrame(kare);
}

// ---------- Kahraman: vade secici, aralik, cetvel ----------
function kahraman(u, gunler) {
  const son = u.son_kapanis;
  const ufuk = Object.fromEntries(u.ufuklar.map((x) => [x.ufuk_gun, x]));
  const enGenis = Math.max(...u.ufuklar.map((x) => Math.max(x.aralik80[1] - son, son - x.aralik80[0])));
  const olcek = { min: son - enGenis * 1.35, max: son + enGenis * 1.35 };

  yaz("guncelleme", `${tarih(u.bilgi_gunu)} kapanışına göre`);
  cetvelKur(son, olcek);

  const kaydirac = document.querySelector(".vade-kaydirac");
  const dugmeler = [...document.querySelectorAll(".vade button")];
  const sec = (h) => {
    const x = ufuk[h];
    if (!x) return;
    dugmeler.forEach((b) => b.classList.toggle("secili", Number(b.dataset.ufuk) === h));
    const b = dugmeler.find((d) => Number(d.dataset.ufuk) === h);
    kaydirac.style.left = `${b.offsetLeft}px`;
    kaydirac.style.width = `${b.offsetWidth}px`;
    const baslik = $("vade-baslik");
    baslik.classList.add("degisiyor");
    setTimeout(() => { baslik.textContent = VADE_AD[h]; baslik.classList.remove("degisiyor"); }, 220);
    say($("ana-lo"), asagi10(x.aralik80[0]), (v) => tl.format(Math.round(v / 10) * 10));
    say($("ana-hi"), yukari10(x.aralik80[1]), (v) => tl.format(Math.round(v / 10) * 10));
    yaz("ana-alt", `${tarih(x.hedef_gun_yaklasik, { weekday: "long", day: "numeric", month: "long" })} için beklenen aralık. ` +
      "Geçmişte 10 benzer günün 8'inde fiyat bu aralıkta kaldı.");
    cetvelGuncelle(x.aralik80, olcek);
  };
  dugmeler.forEach((b) => b.addEventListener("click", () => sec(Number(b.dataset.ufuk))));
  window.addEventListener("resize", () => {
    const b = dugmeler.find((d) => d.classList.contains("secili"));
    if (b) { kaydirac.style.left = `${b.offsetLeft}px`; kaydirac.style.width = `${b.offsetWidth}px`; }
  });
  sec(1);

  say($("son-fiyat"), son);
  const once = gunler.filter((g) => g.tarih < u.bilgi_gunu).pop();
  const dg = $("degisim");
  if (once) {
    const fark = son - once.gercek;
    const isaret = fark > 0 ? "▲ +" : fark < 0 ? "▼ −" : "";
    dg.textContent = `${isaret}${tl.format(Math.abs(fark))} TL (%${yuzde.format(Math.abs((100 * fark) / once.gercek))}) önceki güne göre`;
    dg.className = "degisim " + (fark > 0 ? "art" : fark < 0 ? "azal" : "");
  }
  kivilcim(gunler.slice(-30).map((g) => g.gercek));

  const s = ufuk[1].gunluk_sigma_pct;
  const durum = s < ESIK_SAKIN ? "sakin" : s <= ESIK_HAREKETLI ? "normal" : "hareketli";
  yaz("durum-ad", { sakin: "Sakin", normal: "Normal", hareketli: "Hareketli" }[durum]);
  const tipik = Math.round((son * s * 0.8) / 100 / 5) * 5;          // ortalama mutlak gunluk hareket ~ 0,8 x sigma
  yaz("durum-alt", `Bir günde ortalama ${tl.format(tipik)} TL civarında oynama bekleniyor.`);
  // ibre: sakin [-90,-30], normal [-30,30], hareketli [30,90] derece
  const parca = (v, a, b, d1, d2) => d1 + ((Math.min(Math.max(v, a), b) - a) * (d2 - d1)) / (b - a);
  const aci = s < ESIK_SAKIN ? parca(s, 0.45, ESIK_SAKIN, -84, -30) : s <= ESIK_HAREKETLI
    ? parca(s, ESIK_SAKIN, ESIK_HAREKETLI, -30, 30) : parca(s, ESIK_HAREKETLI, 2.0, 30, 84);
  document.querySelector(`.g-${durum}`).classList.add("aktif");
  setTimeout(() => { $("ibre").style.transform = `rotate(${aci}deg)`; }, 350);

  return { son, yarin: ufuk[1], hafta: ufuk[5] };
}

let cetvelOge = {};
function cetvelKur(son, o) {
  const el = $("cetvel");
  el.innerHTML = "";
  const x = (v) => `${(100 * (v - o.min)) / (o.max - o.min)}%`;
  const yeni = (sinif, stil) => {
    const d = document.createElement("div");
    d.className = sinif;
    Object.assign(d.style, stil);
    el.appendChild(d);
    return d;
  };
  yeni("cetvel-ray", {});
  const bant = yeni("cetvel-bant", { left: x(son), width: "0%" });
  const s = yeni("cetvel-son", { left: x(son) });
  const et = document.createElement("span");
  et.textContent = `son kapanış ${tl.format(son)}`;
  s.appendChild(et);
  cetvelOge = { bant, lo: yeni("cetvel-uc", { left: x(son) }), hi: yeni("cetvel-uc", { left: x(son) }), x, o };
}
function cetvelGuncelle(ar, o) {
  const { bant, lo, hi, x } = cetvelOge;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bant.style.left = x(ar[0]);
    bant.style.width = `${(100 * (ar[1] - ar[0])) / (o.max - o.min)}%`;
    lo.style.left = x(ar[0]); hi.style.left = x(ar[1]);
    lo.textContent = tl.format(asagi10(ar[0])); hi.textContent = tl.format(yukari10(ar[1]));
  }));
}

const SVG = "http://www.w3.org/2000/svg";
function svgEl(ad, ozellik) {
  const e = document.createElementNS(SVG, ad);
  for (const [k, v] of Object.entries(ozellik || {})) e.setAttribute(k, v);
  return e;
}

function kivilcim(seri) {
  const svg = $("kivilcim");
  if (!svg || seri.length < 2) return;
  const W = 120, H = 44, lo = Math.min(...seri), hi = Math.max(...seri);
  const X = (i) => (i * W) / (seri.length - 1);
  const Y = (v) => 4 + ((hi - v) * (H - 8)) / Math.max(1, hi - lo);
  const yol = seri.map((v, i) => `${X(i)},${Y(v)}`).join(" ");
  const tanim = svgEl("defs");
  const gr = svgEl("linearGradient", { id: "kv-dolgu", x1: 0, y1: 0, x2: 0, y2: 1 });
  gr.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#d9ab4f", "stop-opacity": .45 }));
  gr.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#d9ab4f", "stop-opacity": 0 }));
  tanim.appendChild(gr);
  svg.appendChild(tanim);
  svg.appendChild(svgEl("polygon", { points: `0,${H} ${yol} ${W},${H}`, fill: "url(#kv-dolgu)" }));
  svg.appendChild(svgEl("polyline", { points: yol, fill: "none", stroke: "#f2d48a", "stroke-width": 1.8, "stroke-linejoin": "round" }));
  svg.appendChild(svgEl("circle", { cx: W, cy: Y(seri[seri.length - 1]), r: 3, fill: "#fff" }));
}

function serit(gunler) {
  const el = $("serit");
  const son = gunler.slice(-16);
  const parca = [];
  for (let i = 1; i < son.length; i++) {
    const d = son[i], f = d.gercek - son[i - 1].gercek, o = (100 * f) / son[i - 1].gercek;
    const yon = f > 0 ? `<span class="art">▲ %${yuzde.format(o)}</span>` : f < 0 ? `<span class="azal">▼ %${yuzde.format(-o)}</span>` : `<span class="sabit">— %0,0</span>`;
    parca.push(`<span>${tarih(d.tarih, { day: "numeric", month: "short" })}<b>${tl.format(d.gercek)} TL</b>${yon}</span>`);
  }
  el.innerHTML = parca.concat(parca).join("");          // kesintisiz kayma icin iki kez
}

// ---------- Grafik ----------
function grafik(gunlerTum, ay) {
  const kap = $("cizim");
  const ipucu = $("ipucu");
  const son = gunlerTum[gunlerTum.length - 1].tarih;
  const [y, a, g] = son.split("-").map(Number);
  const bas = new Date(y, a - 1 - ay, g).toISOString().slice(0, 10);
  const gunler = ay >= 12 ? gunlerTum : gunlerTum.filter((d) => d.tarih >= bas);
  const W = kap.clientWidth || 800, H = kap.clientHeight || 380;
  const sol = 56, sag = 14, ust = 14, alt = 30;
  const lo = Math.min(...gunler.map((d) => Math.min(d.lo80, d.gercek)));
  const hi = Math.max(...gunler.map((d) => Math.max(d.hi80, d.gercek)));
  const pay = (hi - lo) * 0.06;
  const ymin = lo - pay, ymax = hi + pay;
  const X = (i) => sol + (i * (W - sol - sag)) / Math.max(1, gunler.length - 1);
  const Y = (v) => ust + ((ymax - v) * (H - ust - alt)) / (ymax - ymin);

  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Gerçek fiyat ve bir gün önceden tahmin edilen aralık" });
  const tanim = svgEl("defs");
  const gr = svgEl("linearGradient", { id: "bant-dolgu", x1: 0, y1: 0, x2: 0, y2: 1 });
  gr.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#f2d48a", "stop-opacity": .30 }));
  gr.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#b8862e", "stop-opacity": .14 }));
  tanim.appendChild(gr);
  svg.appendChild(tanim);

  const eksen = svgEl("g", { class: "eksen" });
  const adim = Math.pow(10, Math.floor(Math.log10((ymax - ymin) / 4)));
  const aralik = [1, 2, 2.5, 5, 10].map((k) => k * adim).find((k) => (ymax - ymin) / k <= 6);
  for (let v = Math.ceil(ymin / aralik) * aralik; v <= ymax; v += aralik) {
    eksen.appendChild(svgEl("line", { x1: sol, x2: W - sag, y1: Y(v), y2: Y(v) }));
    const t = svgEl("text", { x: sol - 10, y: Y(v) + 4, "text-anchor": "end" });
    t.textContent = tl.format(v);
    eksen.appendChild(t);
  }
  const ayAdim = Math.max(1, Math.round(gunler.length / 6));
  gunler.forEach((d, i) => {
    if (i % ayAdim !== 0) return;
    const t = svgEl("text", { x: X(i), y: H - 8, "text-anchor": "middle" });
    t.textContent = tarih(d.tarih, { day: "numeric", month: "short" });
    eksen.appendChild(t);
  });
  svg.appendChild(eksen);

  const ustYol = gunler.map((d, i) => `${X(i)},${Y(d.hi80)}`);
  const altYol = gunler.map((d, i) => `${X(i)},${Y(d.lo80)}`).reverse();
  svg.appendChild(svgEl("polygon", { points: ustYol.concat(altYol).join(" "), fill: "url(#bant-dolgu)", stroke: "rgba(242,212,138,.45)", "stroke-width": 1 }));
  const cizgi = svgEl("polyline", { class: "gercek-cizgi", points: gunler.map((d, i) => `${X(i)},${Y(d.gercek)}`).join(" "),
    fill: "none", stroke: "#fff3d4", "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" });
  svg.appendChild(cizgi);
  gunler.forEach((d, i) => {
    if (d.gercek < d.lo80 || d.gercek > d.hi80) {
      svg.appendChild(svgEl("circle", { cx: X(i), cy: Y(d.gercek), r: 4, fill: "#ef7d63", stroke: "#0b0c10", "stroke-width": 1.5 }));
    }
  });
  const imlec = svgEl("line", { y1: ust, y2: H - alt, stroke: "rgba(255,255,255,.35)", "stroke-dasharray": "3 4", visibility: "hidden" });
  const isaret = svgEl("circle", { r: 6, fill: "#f2d48a", stroke: "#0b0c10", "stroke-width": 2.5, visibility: "hidden" });
  svg.appendChild(imlec);
  svg.appendChild(isaret);

  const goster = (istemciX) => {
    const r = svg.getBoundingClientRect();
    const px = ((istemciX - r.left) * W) / r.width;
    const i = Math.min(gunler.length - 1, Math.max(0, Math.round(((px - sol) * (gunler.length - 1)) / (W - sol - sag))));
    const d = gunler[i];
    imlec.setAttribute("x1", X(i)); imlec.setAttribute("x2", X(i)); imlec.setAttribute("visibility", "visible");
    isaret.setAttribute("cx", X(i)); isaret.setAttribute("cy", Y(d.gercek)); isaret.setAttribute("visibility", "visible");
    const tuttu = d.gercek >= d.lo80 && d.gercek <= d.hi80;
    ipucu.innerHTML = "";
    const satir = (m, sinif) => { const p = document.createElement("div"); p.textContent = m; if (sinif) p.className = sinif; ipucu.appendChild(p); };
    satir(tarih(d.tarih, { day: "numeric", month: "long", weekday: "long" }));
    satir(`Gerçek fiyat: ${tl.format(d.gercek)} TL`);
    satir(`Tahmin: ${tl.format(d.lo80)} – ${tl.format(d.hi80)} TL`);
    satir(tuttu ? "Tuttu" : "Aralığın dışında", tuttu ? "ok" : "no");
    ipucu.hidden = false;
    ipucu.style.left = `${Math.min(Math.max((X(i) * r.width) / W + 22, 110), r.width - 90)}px`;
    ipucu.style.top = `${(Y(d.gercek) * r.height) / H + 22}px`;
  };
  const gizle = () => { ipucu.hidden = true; imlec.setAttribute("visibility", "hidden"); isaret.setAttribute("visibility", "hidden"); };
  svg.addEventListener("mousemove", (e) => goster(e.clientX));
  svg.addEventListener("touchmove", (e) => goster(e.touches[0].clientX), { passive: true });
  svg.addEventListener("mouseleave", gizle);
  svg.addEventListener("touchend", gizle);

  kap.innerHTML = "";
  kap.appendChild(svg);
  if (!HAREKET_AZ) {
    const uzunluk = Math.ceil(cizgi.getTotalLength()) + 1;          // cizgi soldan saga cizilerek gelir
    cizgi.style.strokeDasharray = uzunluk;
    cizgi.style.strokeDashoffset = uzunluk;
    cizgi.getBoundingClientRect();
    cizgi.style.transition = "stroke-dashoffset 1.6s cubic-bezier(.4,0,.2,1)";
    requestAnimationFrame(() => { cizgi.style.strokeDashoffset = 0; });
  }
}

// ---------- Hesaplayici ----------
function hesaplayici(k) {
  const giris = $("gram"), kaydir = $("gram-kaydir"), hata = $("gram-hata");
  const cipler = [...document.querySelectorAll(".cipler button")];
  const yari = Math.max(k.hafta.aralik80[1] - k.son, k.son - k.hafta.aralik80[0]) * 1.3;
  const bant = (id, ar) => {
    const el = $(id);
    const sol = 50 + (50 * (ar[0] - k.son)) / yari, sag = 50 + (50 * (ar[1] - k.son)) / yari;
    el.style.left = `${sol}%`; el.style.width = `${sag - sol}%`;
  };
  const guncelle = (kaynak) => {
    const x = Number(String(giris.value).replace(",", "."));
    if (giris.value === "" || !Number.isFinite(x) || x < 0) { hata.hidden = false; return; }
    hata.hidden = true;
    if (kaynak !== kaydir) kaydir.value = Math.min(250, Math.max(1, x));
    kaydir.style.setProperty("--dolu", `${(100 * (kaydir.value - 1)) / 249}%`);
    cipler.forEach((c) => c.classList.toggle("secili", Number(c.dataset.g) === x));
    say($("h-bugun"), x * k.son, (v) => `${tl.format(v)} TL`, 500);
    yaz("h-yarin", `${tl.format(asagi10(x * k.yarin.aralik80[0]))} – ${tl.format(yukari10(x * k.yarin.aralik80[1]))} TL`);
    yaz("h-hafta", `${tl.format(asagi10(x * k.hafta.aralik80[0]))} – ${tl.format(yukari10(x * k.hafta.aralik80[1]))} TL`);
  };
  giris.addEventListener("input", () => guncelle(giris));
  kaydir.addEventListener("input", () => { giris.value = kaydir.value; guncelle(kaydir); });
  cipler.forEach((c) => c.addEventListener("click", () => { giris.value = c.dataset.g; guncelle(c); }));
  guncelle();
  bant("hb-yarin", k.yarin.aralik80);
  bant("hb-hafta", k.hafta.aralik80);
}

// ---------- Karne ----------
function karne(yil, canli) {
  const p = canli.ufuklar.reduce((t, u) => t + u.puanlanan, 0);
  const t = canli.ufuklar.reduce((s, u) => s + u.tuttu80, 0);
  const yilSayi = $("s-yil"), canliSayi = $("s-canli");
  yilSayi.dataset.v = 0;
  canliSayi.dataset.v = 0;
  yaz("s-yil-alt", `${yil.yil}'da ${yil.gun} iş gününün ${yil.aralik80_tuttu}'ında fiyat, modelin bir gün önceden çizdiği aralıkta kaldı.`);
  yaz("s-canli-alt", `Canlı kayıt: ${tarih(canli.baslangic)}'den beri gerçek fiyattan önce kaydedilen ve sonucu belli olan ${p} tahminin ${t}'i tuttu.`);
  $("halka-yil").dataset.oran = yil.aralik80_pct / 100;
  $("halka-canli").dataset.oran = p ? t / p : 0;

  const kutu = $("noktalar"), bilgi = $("nokta-bilgi");
  kutu.innerHTML = "";
  yil.gunler.slice(-30).forEach((d, i) => {
    const s = document.createElement("span");
    const tuttu = d.gercek >= d.lo80 && d.gercek <= d.hi80;
    s.className = tuttu ? "tut" : "tutmadi";
    s.style.transitionDelay = `${i * 25}ms`;
    const metin = `${tarih(d.tarih, { day: "numeric", month: "long", weekday: "long" })}: gerçek ${tl.format(d.gercek)} TL, ` +
      `tahmin ${tl.format(d.lo80)} – ${tl.format(d.hi80)} TL · ${tuttu ? "tuttu" : "aralığın dışında"}`;
    s.title = metin;
    s.addEventListener("mouseenter", () => { bilgi.textContent = metin; });
    kutu.appendChild(s);
  });

  let oynadi = false;
  return () => {
    if (oynadi) return;
    oynadi = true;
    say(yilSayi, yil.aralik80_pct, (v) => `%${Math.round(v)}`, 1400);
    say(canliSayi, t, (v) => `${Math.round(v)} / ${p}`, 1400);
    document.querySelectorAll(".h-dolu").forEach((c) => { c.style.strokeDashoffset = 314.16 * (1 - Number(c.dataset.oran || 0)); });
    kutu.classList.add("gorundu");
  };
}

// ---------- Etkilesim: belirme ve parilti ----------
function belirme(karneOyna) {
  const ogeler = document.querySelectorAll(".beli");
  if (!("IntersectionObserver" in window) || HAREKET_AZ) {
    ogeler.forEach((o) => o.classList.add("gorundu"));
    karneOyna();
    return;
  }
  const g = new IntersectionObserver((kayitlar) => {
    kayitlar.forEach((k) => {
      if (!k.isIntersecting) return;
      k.target.classList.add("gorundu");
      if (k.target.closest("#karne")) karneOyna();
      g.unobserve(k.target);
    });
  }, { threshold: 0.12 });
  ogeler.forEach((o, i) => { o.style.transitionDelay = `${(i % 3) * 90}ms`; g.observe(o); });
}

document.addEventListener("pointermove", (e) => {
  const kart = e.target.closest && e.target.closest(".parilti");
  if (!kart) return;
  const r = kart.getBoundingClientRect();
  kart.style.setProperty("--mx", `${e.clientX - r.left}px`);
  kart.style.setProperty("--my", `${e.clientY - r.top}px`);
});

async function basla() {
  try {
    const [u, yil, canli] = await Promise.all(UCLAR.map((url) => fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    })));
    const gunler = yil.gunler.filter((d) => d.gercek != null && d.lo80 != null);
    serit(gunler);
    const k = kahraman(u, gunler);
    let ay = 3;
    grafik(gunler, ay);
    document.querySelectorAll(".secici button").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll(".secici button").forEach((x) => x.classList.toggle("secili", x === b));
      ay = Number(b.dataset.ay);
      grafik(gunler, ay);
    }));
    let zaman;
    window.addEventListener("resize", () => { clearTimeout(zaman); zaman = setTimeout(() => grafik(gunler, ay), 150); });
    hesaplayici(k);
    belirme(karne(yil, canli));
  } catch (e) {
    yaz("ana-lo", "Veri şu an");
    yaz("ana-hi", "yüklenemedi");
    yaz("ana-alt", "Lütfen birazdan yeniden deneyin.");
    document.querySelectorAll(".beli").forEach((o) => o.classList.add("gorundu"));
    console.error(e);
  }
}

basla();
