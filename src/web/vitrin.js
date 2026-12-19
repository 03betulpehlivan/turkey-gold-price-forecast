// Altin Pusulasi ana sayfasi (vitrin). Veriler sabit sitedeki JSON dosyalarindan okunur (src/tool/site.py uretir).
// Ayrintili analiz sayfasi (analiz.html) ayri; bu dosya yalnizca gosterim yapar, model hesabi yapmaz.
"use strict";

const UCLAR = ["api/tahmin/ufuklar.json", "api/tahmin/bu-yil-yarisma.json", "api/tahmin/canli-karne.json"];
const YON_UCU = "api/tahmin/yon-ipucu.json";          // yoksa sayfa yon kartini "bekliyor" gosterir

// Piyasa durumu esikleri: gunluk oynaklik tahmini (%). 2006-2017 gunlerinin ucte biri / ucte ikisi (EWMA);
// 2018 ve sonrasi bu esiklerin belirlenmesinde kullanilmadi.
const ESIK_SAKIN = 0.91;
const ESIK_HAREKETLI = 1.19;
const VADE_AD = { 1: "yarın", 3: "3 iş günü sonra", 5: "1 hafta sonra" };
const HAREKET_AZ = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const tl = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const yuzde = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ondalik = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const ikiHane = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const kesir = (x) => ikiHane.format(x);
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
    const yon = f > 0 ? `<i class="art">▲ %${yuzde.format(o)}</i>` : f < 0 ? `<i class="azal">▼ %${yuzde.format(-o)}</i>` : `<i class="sabit">— %0,0</i>`;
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
// Has (saf altin) miktarlari yaklasiktir: ceyrek 1,754 g, yarim 3,508 g, tam 7,016 g, cumhuriyet 7,216 g; hepsi 22 ayar (0,916).
const TURLER = [
  { ad: "Gram altın", alt: "24 ayar", birim: "gram", has: 1, cip: [1, 5, 10, 20, 50, 100], ilk: 10, ust: 250 },
  { ad: "Çeyrek", alt: "22 ayar", birim: "adet", has: 1.754 * 0.916, cip: [1, 2, 4, 10, 20], ilk: 1, ust: 50 },
  { ad: "Yarım", alt: "22 ayar", birim: "adet", has: 3.508 * 0.916, cip: [1, 2, 4, 10], ilk: 1, ust: 50 },
  { ad: "Tam", alt: "22 ayar", birim: "adet", has: 7.016 * 0.916, cip: [1, 2, 5, 10], ilk: 1, ust: 50 },
  { ad: "Cumhuriyet", alt: "22 ayar", birim: "adet", has: 7.216 * 0.916, cip: [1, 2, 5, 10], ilk: 1, ust: 50 },
  { ad: "Bilezik", alt: "22 ayar", birim: "gram", has: 0.916, cip: [5, 10, 20, 30, 50], ilk: 20, ust: 250 },
  { ad: "Takı", alt: "14 ayar", birim: "gram", has: 0.585, cip: [2, 5, 10, 20], ilk: 5, ust: 250 },
];
let turSec = () => {};

function hesaplayici(k) {
  const giris = $("gram"), kaydir = $("gram-kaydir"), hata = $("gram-hata");
  const turKutu = $("turler"), cipKutu = $("cipler");
  let tur = TURLER[0];
  const yari = Math.max(k.hafta.aralik80[1] - k.son, k.son - k.hafta.aralik80[0]) * 1.3;
  const bant = (id, ar) => {
    const el = $(id);
    const sol = 50 + (50 * (ar[0] - k.son)) / yari, sag = 50 + (50 * (ar[1] - k.son)) / yari;
    el.style.left = `${sol}%`; el.style.width = `${sag - sol}%`;
  };
  const sayiOku = () => Number(String(giris.value).trim().replace(/\./g, "").replace(",", "."));
  const guncelle = (kaynak) => {
    const x = sayiOku();
    if (giris.value.trim() === "" || !Number.isFinite(x) || x < 0) { hata.hidden = false; return; }
    hata.hidden = true;
    if (kaynak !== kaydir) kaydir.value = Math.min(tur.ust, Math.max(1, x));
    kaydir.style.setProperty("--dolu", `${(100 * (kaydir.value - 1)) / (tur.ust - 1)}%`);
    [...cipKutu.children].forEach((c) => c.classList.toggle("secili", Number(c.dataset.g) === x));
    const has = x * tur.has;
    say($("h-bugun"), has * k.son, (v) => `${tl.format(v)} TL`, 500);
    yaz("h-yarin", `${tl.format(asagi10(has * k.yarin.aralik80[0]))} – ${tl.format(yukari10(has * k.yarin.aralik80[1]))} TL`);
    yaz("h-hafta", `${tl.format(asagi10(has * k.hafta.aralik80[0]))} – ${tl.format(yukari10(has * k.hafta.aralik80[1]))} TL`);
    yaz("has-not", tur.has === 1 ? "Gram altın neredeyse saf altındır."
      : `${ondalik.format(x)} ${tur.birim} ${tur.ad.toLocaleLowerCase("tr-TR")} ≈ ${kesir(has)} gram saf altın (yaklaşık, işçilik hariç).`);
  };
  const degerYaz = (v, kaynak) => { giris.value = ondalik.format(Math.max(0, Math.round(v * 100) / 100)); guncelle(kaynak); };

  TURLER.forEach((t, i) => {
    const b = document.createElement("button");
    b.type = "button";
    const ad = document.createElement("span"); ad.textContent = t.ad;
    const alt = document.createElement("small"); alt.textContent = t.alt;
    b.append(ad, alt);
    b.addEventListener("click", () => turSec(i));
    turKutu.appendChild(b);
  });
  turSec = (i) => {
    tur = TURLER[i];
    [...turKutu.children].forEach((b, j) => b.classList.toggle("secili", i === j));
    yaz("birim-ad", tur.birim);
    kaydir.max = tur.ust;
    cipKutu.innerHTML = "";
    tur.cip.forEach((g) => {
      const c = document.createElement("button");
      c.type = "button"; c.dataset.g = g; c.textContent = `${g} ${tur.birim}`;
      c.addEventListener("click", () => degerYaz(g, c));
      cipKutu.appendChild(c);
    });
    degerYaz(tur.ilk);
  };
  giris.addEventListener("input", () => guncelle(giris));
  giris.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); degerYaz((sayiOku() || 0) + (e.key === "ArrowUp" ? 1 : -1)); }
  });
  kaydir.addEventListener("input", () => { giris.value = kaydir.value; guncelle(kaydir); });
  // Basili tutunca hizlanarak artar/azalir.
  const basiliTut = (dugme, adim) => {
    let zaman, hiz;
    const bir = () => degerYaz((sayiOku() || 0) + adim);
    const dur = () => { clearTimeout(zaman); clearInterval(hiz); };
    dugme.addEventListener("pointerdown", (e) => { e.preventDefault(); bir(); zaman = setTimeout(() => { hiz = setInterval(bir, 70); }, 420); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((o) => dugme.addEventListener(o, dur));
    dugme.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bir(); } });
  };
  basiliTut($("azalt"), -1);
  basiliTut($("arttir"), 1);
  turSec(0);
  bant("hb-yarin", k.yarin.aralik80);
  bant("hb-hafta", k.hafta.aralik80);
}

// ---------- Fiyat nasil olusur: ons x dolar simulatoru ----------
function simulator(son, yon) {
  const ons = $("sim-ons"), dolar = $("sim-dolar");
  const isaretli = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}%${ondalik.format(Math.abs(v))}`;
  const doldur = (el) => {
    const v = Number(el.value), uc = 50 + (50 * v) / 10;
    el.style.setProperty("--bas", `${Math.min(50, uc)}%`);
    el.style.setProperty("--son", `${Math.max(50, uc)}%`);
  };
  const cubuk = (id, tutar) => {
    const el = $(id), w = Math.min(50, (50 * Math.abs(tutar)) / (son * 0.11));
    el.style.left = `${tutar >= 0 ? 50 : 50 - w}%`;
    el.style.width = `${w}%`;
    el.style.background = tutar >= 0 ? "var(--yesil)" : "var(--kirmizi)";
  };
  const hesapla = () => {
    const o = Number(ons.value) / 100, d = Number(dolar.value) / 100;
    doldur(ons); doldur(dolar);
    yaz("sim-ons-yazi", isaretli(100 * o));
    yaz("sim-dolar-yazi", isaretli(100 * d));
    const onsEtki = son * o, dolarEtki = son * (1 + o) * d, yeni = son + onsEtki + dolarEtki;
    say($("sim-gram"), yeni, (v) => tl.format(v), 350);
    const fark = yeni - son, el = $("sim-fark");
    el.textContent = Math.abs(fark) < 0.5 ? `Son kapanışla aynı (${tl.format(son)} TL)`
      : `${fark > 0 ? "▲ +" : "▼ −"}${tl.format(Math.abs(fark))} TL (%${yuzde.format(Math.abs((100 * fark) / son))}) son kapanışa göre`;
    el.className = "degisim " + (fark > 0.5 ? "art" : fark < -0.5 ? "azal" : "");
    cubuk("katki-ons", onsEtki); cubuk("katki-dolar", dolarEtki);
    yaz("katki-ons-tl", `${onsEtki >= 0 ? "+" : "−"}${tl.format(Math.abs(onsEtki))} TL`);
    yaz("katki-dolar-tl", `${dolarEtki >= 0 ? "+" : "−"}${tl.format(Math.abs(dolarEtki))} TL`);
    document.querySelectorAll("#senaryolar button").forEach((b) => b.classList.toggle("secili",
      Number(b.dataset.o) === Number(ons.value) && Number(b.dataset.d) === Number(dolar.value)));
  };
  [ons, dolar].forEach((el) => el.addEventListener("input", hesapla));
  document.querySelectorAll("#senaryolar button").forEach((b) => b.addEventListener("click", () => {
    ons.value = b.dataset.o; dolar.value = b.dataset.d; hesapla();
  }));
  if (yon && yon.son) {
    yaz("f-ons-deger", `bu sabah ${tl.format(yon.son.ons_usd)} $`);
    yaz("f-dolar-deger", `bu sabah ${kesir(yon.son.kur)} TL`);
  }
  hesapla();

  // Ons ve dolar, gram altindaki degisimin ne kadarini aciklar: 2015-2022 kapanis-kapanis getirileri,
  // gunluk / 5 is gunu / 21 is gunu, ortusmeyen pencereler, korelasyonun karesi (R kare).
  seciciKur($("aciklanan-secici"), (b) => {
    const r = Number(b.dataset.r);
    $("aciklanan-dolu").style.width = `${r}%`;
    yaz("aciklanan-yazi", `%${r}`);
  });
}

// ---------- Rehber: urunlerdeki saf altin ----------
function ayarListe(son) {
  const kutu = $("ayar-liste");
  const satirlar = TURLER.map((t, i) => ({ i, ad: t.ad, alt: i === 0 ? "1 gram · 24 ayar" : t.birim === "adet" ? `1 adet · ${t.alt}` : `10 gram · ${t.alt}`,
    has: i === 0 ? 1 : t.birim === "adet" ? t.has : 10 * t.has }));
  const enCok = Math.max(...satirlar.map((r) => r.has));
  kutu.innerHTML = "";
  satirlar.forEach((r) => {
    const d = document.createElement("div");
    d.className = "ayar-satir";
    d.tabIndex = 0;
    d.setAttribute("role", "button");
    d.title = "Hesaplayıcıda aç";
    const ad = document.createElement("span"); ad.textContent = r.ad;
    const alt = document.createElement("small"); alt.textContent = r.alt; ad.appendChild(alt);
    const deger = document.createElement("b"); deger.textContent = `${kesir(r.has)} g · ${tl.format(r.has * son)} TL`;
    const ray = document.createElement("div"); ray.className = "ayar-ray";
    const dolu = document.createElement("i"); dolu.dataset.w = `${(100 * r.has) / enCok}%`; ray.appendChild(dolu);
    d.append(ad, deger, ray);
    const git = () => { turSec(r.i); $("hesap").scrollIntoView({ behavior: HAREKET_AZ ? "auto" : "smooth" }); };
    d.addEventListener("click", git);
    d.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); git(); } });
    kutu.appendChild(d);
  });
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

// ---------- Yon ipucu ----------
// Gosterim gruplari kilitli YON_IPUCU_V1 kodundan gelir (4: guclu_yukselis, 3: yukselis, 0-2: belirsiz);
// burada yalnizca sade etiketler var. Oranlar 2023-2026 sinavindaki gercek sayimlardir (JSON'da).
const GRUP = {
  guclu_yukselis: { etiket: "Güçlü yükseliş sinyali", kisa: "güçlü yükseliş sinyali",
    aciklama: "Gece dünyada olanlar gram altını yukarı itiyor." },
  yukselis: { etiket: "Yükseliş sinyali", kisa: "yükseliş sinyali",
    aciklama: "Gece dünyada olanlar gram altını biraz yukarı itiyor." },
  belirsiz: { etiket: "Yükseliş sinyali yok", kisa: "yükseliş sinyali yok",
    aciklama: "Gece dünyada gram altını yukarı itecek bir şey olmadı; düşme ihtimali biraz daha yüksek." },
};
const SUTUN_AD = ["Çok zayıf", "Zayıf", "Nötr", "Güçlü", "Çok güçlü"];

function istanbulBugun() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

// Turkce sayi eki (bulunma): 6'sinda, 8'inde, 139'unda, 40'inda, 100'unde ...
function ekInde(n) {
  const birler = ["", "inde", "sinde", "ünde", "ünde", "inde", "sında", "sinde", "inde", "unda"];
  const onlar = ["", "unda", "sinde", "unda", "ında", "sinde", "ında", "inde", "inde", "ında"];
  const ek = n === 0 ? "ında" : n % 10 ? birler[n % 10] : n % 100 ? onlar[(n % 100) / 10] : n % 1000 ? "ünde" : "inde";
  return `${n}'${ek}`;
}

function yonKart(d) {
  const kart = $("yon-kart"), ozet = $("yon-ozet");
  const sinav = d && d.sinav;
  const son = d && d.son;
  const bugun = istanbulBugun();
  const onlu = (oran) => Math.round(10 * oran);
  const noktalar = (yukari) => {
    const kutu = $("yon-on");
    kutu.innerHTML = "";
    for (let i = 0; i < 10; i++) {
      const s = document.createElement("span");
      s.className = i < yukari ? "evet" : "hayir";
      s.style.transitionDelay = `${i * 60}ms`;
      kutu.appendChild(s);
    }
  };

  ozet.hidden = false;
  if (!son) {
    kart.dataset.grup = "bekliyor";
    ozet.dataset.grup = "bekliyor";
    yaz("yon-ozet-yazi", "Yön ipucu her iş günü sabah yayımlanır");
    yaz("yon-tarih", "Henüz ipucu yok");
    yaz("yon-etiket", "İlk ipucu yakında");
    yaz("yon-aciklama", "Yön ipucu her iş günü sabah 07:30 civarında, piyasa açılmadan önce yayımlanır.");
    const iklim = onlu(sinav ? sinav.iklim : 0.55);
    noktalar(iklim);
    yaz("yon-on-yazi", `Ortalama bir günde: 10 günün yaklaşık ${ekInde(iklim)} gram altın yükseldi.`);
    yaz("yon-neden", "Sabah, gece dünyada ons ve dolarda olanlara göre hesaplanan değeri dünkü kapanışla karşılaştırırız.");
  } else {
    const g = GRUP[son.grup] || GRUP.belirsiz;
    const sg = sinav && sinav.gruplar[son.grup];
    const oran = sg ? sg.yukseldi / sg.gun : son.grup_yukselme_olasiligi;
    const bugunMu = son.hedef_gun === bugun;
    const gun = tarih(son.hedef_gun, { weekday: "long", day: "numeric", month: "long" });
    kart.dataset.grup = son.grup;
    ozet.dataset.grup = son.grup;
    yaz("yon-ozet-yazi", `${bugunMu ? "Bugün için" : "Son"} yön ipucu: ${g.kisa}`);
    yaz("yon-tarih", bugunMu ? `Bugün · ${gun}` : `Son ipucu · ${gun}`);
    yaz("yon-etiket", g.etiket);
    yaz("yon-aciklama", g.aciklama);
    noktalar(onlu(oran));
    yaz("yon-on-yazi", son.grup === "belirsiz"
      ? `Geçmişte böyle sabahların 10'unun yaklaşık ${ekInde(10 - onlu(oran))} gram altın gün sonunda yükselmedi.`
      : `Geçmişte böyle sabahların 10'unun yaklaşık ${ekInde(onlu(oran))} gram altın gün sonunda yükseldi.`);
    const neden = $("yon-neden");
    neden.innerHTML = "";
    const parca = (m, kalin) => { const e = document.createElement(kalin ? "b" : "span"); e.textContent = m; neden.appendChild(e); };
    const b = son.bosluk_pct;
    parca(`${tarih(son.onceki_gun, { day: "numeric", month: "long" })} kapanışı `); parca(`${tl.format(son.onceki_kapanis)} TL`, true);
    parca(". Gece ons "); parca(`${tl.format(son.ons_usd)} $`, true); parca(", dolar "); parca(`${kesir(son.kur)} TL`, true);
    parca(" olunca hesaplanan değer "); parca(`${tl.format(son.teorik)} TL`, true);
    parca(Math.abs(b) < 0.05 ? ": neredeyse aynı." : `: dünkü kapanıştan %${yuzde.format(Math.abs(b))} ${b > 0 ? "yüksek" : "düşük"}.`);
    parca(" Gram altın çoğu gün bu farkı kapatmaya doğru gider.");
    const sonuc = $("yon-sonuc");
    if (son.gercek != null) {
      const fark = son.gercek - son.onceki_kapanis;
      const dogru = (son.grup === "belirsiz") !== son.yukseldi;
      sonuc.hidden = false;
      sonuc.className = "yon-sonuc " + (dogru ? "ok" : "no");
      sonuc.textContent = `Sonuç: gün ${tl.format(son.gercek)} TL ile kapandı (${fark >= 0 ? "+" : "−"}${tl.format(Math.abs(fark))} TL). ` +
        (dogru ? "İpucu doğru çıktı." : "Bu sefer ipucu tutmadı.");
    }
  }

  if (sinav) {
    yaz("yon-sinav", `%${yuzde.format(sinav.isabet_pct)}`);
    yaz("yon-hep", `%${yuzde.format(sinav.hep_yukari_pct)}`);
  }
  const c = d && d.canli;
  if (c && c.puanlanan) {
    yaz("yon-canli", `%${Math.round(100 * c.isabet)}`);
    yaz("yon-canli-alt", `canlı kayıtta doğru (${c.puanlanan} gün)`);
  } else {
    yaz("yon-canli", "Yeni");
    yaz("yon-canli-alt", "canlı kayıt 21 Aralık'ta başlıyor");
  }

  // 2023-2026 sinavi: bes sinifin gun sonunda yukselme orani
  const kutu = $("sutunlar"), bilgi = $("sutun-bilgi");
  const siniflar = (d && d.siniflar) || [];
  if (!siniflar.length) { kutu.closest(".yon-gecmis").hidden = true; return () => { $("yon-on").classList.add("gorundu"); }; }
  const iklim = sinav ? sinav.iklim : 0.554;
  kutu.style.setProperty("--iklim", `${186 * iklim}px`);
  kutu.dataset.iklimYazi = `ortalama %${Math.round(100 * iklim)}`;
  kutu.innerHTML = "";
  const yuzdeYaz = (v) => `%${yuzde.format(Math.abs(v))} ${v < 0 ? "düşük" : "yüksek"}`;
  const metin = (x) => {
    const a = x.bosluk_alt_pct, u = x.bosluk_ust_pct;
    const aralik = a == null ? `${yuzdeYaz(u)} ya da daha aşağı` : u == null ? `${yuzdeYaz(a)} ya da daha yukarı`
      : `${yuzdeYaz(a)} ile ${yuzdeYaz(u)} arası`;
    return `${SUTUN_AD[x.sinif]} sinyal (hesaplanan değer dünkü kapanışa göre ${aralik}): ` +
      `${x.gun} günün ${ekInde(x.yukseldi)} gram altın yükseldi (%${Math.round((100 * x.yukseldi) / x.gun)}).`;
  };
  const cubuklar = siniflar.map((x) => {
    const b = document.createElement("button");
    b.type = "button";
    const buMu = son && son.sinif === x.sinif;
    b.className = "sutun" + (x.sinif >= 3 ? " yuksek" : "") + (buMu ? " bugun" : "");
    const oranYazi = document.createElement("b"); oranYazi.textContent = `%${Math.round((100 * x.yukseldi) / x.gun)}`;
    const cubuk = document.createElement("i");
    const ad = document.createElement("em"); ad.textContent = buMu ? (son.hedef_gun === bugun ? "bugün" : "son ipucu") : SUTUN_AD[x.sinif];
    b.append(oranYazi, cubuk, ad);
    const goster = () => { bilgi.textContent = metin(x); kutu.querySelectorAll(".sutun").forEach((s) => s.classList.toggle("secili", s === b)); };
    b.addEventListener("mouseenter", goster);
    b.addEventListener("focus", goster);
    b.addEventListener("click", goster);
    b.setAttribute("aria-label", metin(x));
    kutu.appendChild(b);
    return [cubuk, (100 * x.yukseldi) / x.gun];
  });
  let oynadi = false;
  return () => {
    if (oynadi) return;
    oynadi = true;
    $("yon-on").classList.add("gorundu");
    kutu.classList.add("gorundu");
    cubuklar.forEach(([i, p], j) => setTimeout(() => { i.style.height = `${p}%`; }, j * 90));
  };
}

// ---------- Ust menu ve seciciler: kayan isik ----------
function seciciKur(kutu, sec) {
  const isik = kutu.querySelector(".secici-isik");
  const dugmeler = [...kutu.querySelectorAll("button")];
  const kaydir = (b) => { if (isik && b) { isik.style.left = `${b.offsetLeft}px`; isik.style.width = `${b.offsetWidth}px`; } };
  dugmeler.forEach((b) => b.addEventListener("click", () => {
    dugmeler.forEach((x) => x.classList.toggle("secili", x === b));
    kaydir(b);
    sec(b);
  }));
  const ilk = dugmeler.find((b) => b.classList.contains("secili")) || dugmeler[0];
  requestAnimationFrame(() => kaydir(ilk));
  window.addEventListener("resize", () => kaydir(dugmeler.find((b) => b.classList.contains("secili"))));
  sec(ilk);
}

function menu() {
  const nav = $("menu"), isik = nav.querySelector(".menu-isik");
  const baglar = [...nav.querySelectorAll('a[href^="#"]')];
  const bolumler = baglar.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  let aktif = null;
  const yak = (a) => {
    if (!a || a.offsetParent === null) { isik.style.opacity = 0; return; }
    isik.style.opacity = 1;
    isik.style.left = `${a.offsetLeft}px`;
    isik.style.width = `${a.offsetWidth}px`;
  };
  const isaretle = () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let sec = bolumler[0];
    bolumler.forEach((b) => { if (b.offsetTop <= y) sec = b; });
    const a = baglar.find((x) => x.getAttribute("href") === `#${sec.id}`);
    if (a !== aktif) {
      baglar.forEach((x) => x.classList.toggle("aktif", x === a));
      aktif = a;
    }
    yak(aktif);
  };
  baglar.forEach((a) => {
    a.addEventListener("mouseenter", () => yak(a));
    a.addEventListener("mouseleave", () => yak(aktif));
  });
  window.addEventListener("scroll", isaretle, { passive: true });
  window.addEventListener("resize", isaretle);
  isaretle();
}

// ---------- Etkilesim: belirme ve parilti ----------
function belirme(karneOyna, yonOyna) {
  const ogeler = document.querySelectorAll(".beli");
  const ayarOyna = () => document.querySelectorAll(".ayar-ray i").forEach((i, j) => setTimeout(() => { i.style.width = i.dataset.w; }, j * 70));
  if (!("IntersectionObserver" in window) || HAREKET_AZ) {
    ogeler.forEach((o) => o.classList.add("gorundu"));
    karneOyna(); yonOyna(); ayarOyna();
    return;
  }
  const g = new IntersectionObserver((kayitlar) => {
    kayitlar.forEach((k) => {
      if (!k.isIntersecting) return;
      k.target.classList.add("gorundu");
      if (k.target.closest("#karne")) karneOyna();
      if (k.target.closest("#yon")) yonOyna();
      if (k.target.classList.contains("ayar-kart")) ayarOyna();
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
  menu();
  // Yon ipucu ayri okunur: dosya yoksa ya da bozuksa sayfanin geri kalani yine calisir.
  const yonSoz = fetch(YON_UCU).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  try {
    const [u, yil, canli] = await Promise.all(UCLAR.map((url) => fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    })));
    const gunler = yil.gunler.filter((d) => d.gercek != null && d.lo80 != null);
    serit(gunler);
    const k = kahraman(u, gunler);
    let ay = 3;
    seciciKur(document.querySelector("#grafik .secici"), (b) => { ay = Number(b.dataset.ay); grafik(gunler, ay); });
    let zaman;
    window.addEventListener("resize", () => { clearTimeout(zaman); zaman = setTimeout(() => grafik(gunler, ay), 150); });
    hesaplayici(k);
    ayarListe(k.son);
    const yon = await yonSoz;
    simulator(k.son, yon);
    belirme(karne(yil, canli), yonKart(yon));
  } catch (e) {
    yaz("ana-lo", "Veri şu an");
    yaz("ana-hi", "yüklenemedi");
    yaz("ana-alt", "Lütfen birazdan yeniden deneyin.");
    document.querySelectorAll(".beli").forEach((o) => o.classList.add("gorundu"));
    console.error(e);
  }
}

basla();
