// Altin Pusulasi ana sayfasi (vitrin). Veriler sabit sitedeki JSON dosyalarindan okunur (src/tool/site.py uretir).
// Ayrintili analiz sayfasi (analiz.html) ayri; bu dosya yalnizca gosterim yapar, model hesabi yapmaz.
"use strict";

const UCLAR = ["api/tahmin/ufuklar.json", "api/tahmin/bu-yil-yarisma.json", "api/tahmin/canli-karne.json"];
const YON_UCU = "api/tahmin/yon-ipucu.json";          // yoksa sayfa yon kartini "bekliyor" gosterir
const YARIS_UCU = "api/tahmin/yarisma.json";          // yoksa model yarismasi gizlenir, sayfanin geri kalani calisir

// Piyasa durumu esikleri: gunluk oynaklik tahmini (%). 2006-2017 gunlerinin ucte biri / ucte ikisi (EWMA);
// 2018 ve sonrasi bu esiklerin belirlenmesinde kullanilmadi.
const ESIK_SAKIN = 0.91;
const ESIK_HAREKETLI = 1.19;
const HAREKET_AZ = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const tl = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const yuzde = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ondalik = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const $ = (id) => document.getElementById(id);
const asagi10 = (x) => Math.floor(x / 10) * 10;
const yukari10 = (x) => Math.ceil(x / 10) * 10;
const yaz = (id, m) => { const el = $(id); if (el) el.textContent = m; };
function oge(ad, sinif, icerik) {
  const e = document.createElement(ad);
  if (sinif) e.className = sinif;
  if (icerik != null) e.append(...(Array.isArray(icerik) ? icerik.filter((x) => x != null) : [icerik]));
  return e;
}

function tarih(s, secenek) {
  const [y, a, g] = s.split("-").map(Number);
  return new Date(y, a - 1, g).toLocaleDateString("tr-TR", secenek || { day: "numeric", month: "long" });
}

// Ilk hedef gunun adi: hedef bugunse "bugün", yarinsa "yarın", birkac gun sonraysa gun adi (cuma kapanisindan sonra
// hafta sonu "pazartesi"). Hedef gecmisse (site guncellenmediyse) tarih yazilir.
function gunAdi(hedef) {
  const gunSayi = (s) => Date.parse(`${s}T00:00:00Z`) / 864e5;
  const f = gunSayi(hedef) - gunSayi(istanbulSimdi().gun);
  return f === 0 ? "bugün" : f === 1 ? "yarın" : f > 1 && f < 7 ? tarih(hedef, { weekday: "long" }).toLocaleLowerCase("tr") : tarih(hedef);
}
const vadeAd = (x) => (x.ufuk_gun === 1 ? gunAdi(x.hedef_gun_yaklasik) : `${x.ufuk_gun} iş günü sonra`);
const buyukHarf = (s) => s.charAt(0).toLocaleUpperCase("tr") + s.slice(1);

// Turkce sayi eki (bulunma): 6'sinda, 8'inde, 139'unda, 40'inda, 100'unde ...
function ekInde(n) {
  const birler = ["", "inde", "sinde", "ünde", "ünde", "inde", "sında", "sinde", "inde", "unda"];
  const onlar = ["", "unda", "sinde", "unda", "ında", "sinde", "ında", "inde", "inde", "ında"];
  const ek = n === 0 ? "ında" : n % 10 ? birler[n % 10] : n % 100 ? onlar[(n % 100) / 10] : n % 1000 ? "ünde" : "inde";
  return `${n}'${ek}`;
}

// Turkce iyelik eki: 28'i, 24'ü, 76'sı, 30'u, 190'ı ...
function ekI(n) {
  const birler = ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"];
  const onlar = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"];
  const ek = n === 0 ? "ı" : n % 10 ? birler[n % 10] : n % 100 ? onlar[(n % 100) / 10] : n % 1000 ? "ü" : "i";
  return `${n}'${ek}`;
}

// Ay adina gelen ek: "29 Ocak'ta", "22 Aralık'ta", "3 Nisan'da", "5 Ekim'de".
const ayda = (s) => `${tarih(s)}'${["ta", "ta", "ta", "da", "ta", "da", "da", "ta", "de", "de", "da", "ta"][Number(s.slice(5, 7)) - 1]}`;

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

const SVG = "http://www.w3.org/2000/svg";
function svgEl(ad, ozellik) {
  const e = document.createElementNS(SVG, ad);
  for (const [k, v] of Object.entries(ozellik || {})) e.setAttribute(k, v);
  return e;
}

// ---------- Kahraman: vade secici, aralik, cetvel ----------
function kahraman(u, gunler) {
  const son = u.son_kapanis;
  const ufuk = Object.fromEntries(u.ufuklar.map((x) => [x.ufuk_gun, x]));
  const enGenis = Math.max(...u.ufuklar.map((x) => Math.max(x.aralik80[1] - son, son - x.aralik80[0])));
  const olcek = { min: son - enGenis * 1.35, max: son + enGenis * 1.35 };

  yaz("guncelleme", `${tarih(u.bilgi_gunu)} kapanış fiyatına göre`);
  cetvelKur(son, olcek);

  const kaydirac = document.querySelector(".vade-kaydirac");
  const dugmeler = [...document.querySelectorAll(".vade button")];
  dugmeler.forEach((b) => {
    const x = ufuk[b.dataset.ufuk];
    if (x) b.replaceChildren(buyukHarf(vadeAd(x)), oge("small", "", tarih(x.hedef_gun_yaklasik)));
  });
  yaz("durum-gun", buyukHarf(vadeAd(ufuk[1])));
  const sec = (h) => {
    const x = ufuk[h];
    if (!x) return;
    dugmeler.forEach((b) => b.classList.toggle("secili", Number(b.dataset.ufuk) === h));
    const b = dugmeler.find((d) => Number(d.dataset.ufuk) === h);
    kaydirac.style.left = `${b.offsetLeft}px`;
    kaydirac.style.width = `${b.offsetWidth}px`;
    const baslik = $("vade-baslik");
    baslik.classList.add("degisiyor");
    setTimeout(() => { baslik.textContent = vadeAd(x); baslik.classList.remove("degisiyor"); }, 220);
    say($("ana-lo"), asagi10(x.aralik80[0]), (v) => tl.format(Math.round(v / 10) * 10));
    say($("ana-hi"), yukari10(x.aralik80[1]), (v) => tl.format(Math.round(v / 10) * 10));
    yaz("ana-alt", `${tarih(x.hedef_gun_yaklasik, { weekday: "long", day: "numeric", month: "long" })} günü fiyatın bu iki sayı arasında kapanmasını bekliyoruz. ` +
      "Geçmişte böyle 10 tahminin yaklaşık 8'i doğru çıktı.");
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
    const ne = `${tl.format(Math.abs(fark))} TL (%${yuzde.format(Math.abs((100 * fark) / once.gercek))})`;
    dg.textContent = fark ? `${fark > 0 ? "▲" : "▼"} Bir önceki güne göre ${ne} ${fark > 0 ? "yükseldi" : "ucuzladı"}` : "Bir önceki günle aynı";
    dg.className = "degisim " + (fark > 0 ? "art" : fark < 0 ? "azal" : "");
  }
  kivilcim(gunler.slice(-30).map((g) => g.gercek));
  piyasaDurumu(son, ufuk[1].gunluk_sigma_pct, buyukHarf(vadeAd(ufuk[1])));
  return { son, gun: u.bilgi_gunu, ufuklar: u.ufuklar };
}

// ---------- Piyasa durumu: yarin icin oynaklik tahmini, ibre ve dalga ----------
const DURUM = {
  sakin: { ad: "Sakin", alt: "sakin", genlik: 4, boy: 80, sure: 5, titre: 0.8, titreSure: 4 },
  normal: { ad: "Normal", alt: "olağan", genlik: 9, boy: 48, sure: 2.6, titre: 1.6, titreSure: 2.2 },
  hareketli: { ad: "Hareketli", alt: "hareketli", genlik: 15, boy: 30, sure: 1.2, titre: 3, titreSure: 0.9 },
};

function piyasaDurumu(son, s, gun) {
  const durum = s < ESIK_SAKIN ? "sakin" : s <= ESIK_HAREKETLI ? "normal" : "hareketli";
  const d = DURUM[durum];
  const kart = $("fiyat-kart");
  kart.dataset.durum = durum;
  yaz("durum-ad", d.ad);
  const tipik = Math.round((son * s * 0.8) / 100 / 5) * 5;          // ortalama mutlak gunluk hareket ~ 0,8 x sigma
  yaz("durum-alt", `${gun} ${d.alt} bir gün bekliyoruz. Fiyat böyle günlerde ortalama bu kadar artar ya da azalır.`);
  const tlEl = $("durum-tl");
  tlEl.dataset.v = 0;
  setTimeout(() => say(tlEl, tipik, (v) => tl.format(Math.round(v)), 1600), 400);

  // olcek cizgileri
  const cizgi = $("g-cizgiler");
  for (let a = 0; a <= 180; a += 10) {
    const r = (a * Math.PI) / 180, uzun = a % 30 === 0, r1 = uzun ? 58 : 62, r2 = 68;
    cizgi.appendChild(svgEl("line", { x1: 100 - r1 * Math.cos(r), y1: 105 - r1 * Math.sin(r), x2: 100 - r2 * Math.cos(r), y2: 105 - r2 * Math.sin(r), class: uzun ? "uzun" : "" }));
  }
  // ibre: sakin [-84,-30], normal [-30,30], hareketli [30,84] derece. Once tum kadranı tarar, sonra yerine oturur.
  const parca = (v, a, b, d1, d2) => d1 + ((Math.min(Math.max(v, a), b) - a) * (d2 - d1)) / (b - a);
  const aci = s < ESIK_SAKIN ? parca(s, 0.45, ESIK_SAKIN, -84, -30) : s <= ESIK_HAREKETLI
    ? parca(s, ESIK_SAKIN, ESIK_HAREKETLI, -30, 30) : parca(s, ESIK_HAREKETLI, 2.0, 30, 84);
  const ibre = $("ibre");
  const titrek = ibre.querySelector(".ibre-titrek");
  titrek.style.setProperty("--titre", `${d.titre}deg`);
  titrek.style.setProperty("--titre-sure", `${d.titreSure}s`);
  if (HAREKET_AZ) {
    ibre.style.transform = `rotate(${aci}deg)`;
  } else {
    setTimeout(() => { ibre.style.transition = "transform .9s cubic-bezier(.4,0,.2,1)"; ibre.style.transform = "rotate(84deg)"; }, 300);
    setTimeout(() => { ibre.style.transition = ""; ibre.style.transform = `rotate(${aci}deg)`; }, 1250);
  }
  setTimeout(() => document.querySelector(`.g-${durum}`).classList.add("aktif"), HAREKET_AZ ? 0 : 1600);

  // dalga: sakin gunde yavas ve alcak, hareketli gunde hizli ve yuksek
  const { genlik: A, boy: L } = d, orta = 22;
  let yol = `M0 ${orta}`;
  for (let x = 0; x < 240 + L; x += L) yol += ` Q${x + L / 4} ${orta - A} ${x + L / 2} ${orta} T${x + L} ${orta}`;
  const dalga = $("dalga-yol");
  dalga.setAttribute("d", yol);
  dalga.style.setProperty("--dalga-boy", `${-L}px`);
  dalga.style.setProperty("--dalga-sure", `${d.sure}s`);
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
  cetvelOge = { bant, lo: yeni("cetvel-uc", { left: x(son) }), hi: yeni("cetvel-uc", { left: x(son) }), x, o, son };
}
function cetvelGuncelle(ar, o) {
  const { bant, lo, hi, x, son } = cetvelOge;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bant.style.left = x(ar[0]);
    bant.style.width = `${(100 * (ar[1] - ar[0])) / (o.max - o.min)}%`;
    lo.style.left = x(ar[0]); hi.style.left = x(ar[1]);
    const uc = (v, yuvarla) => { const y = (100 * (v - son)) / son; return [tl.format(yuvarla(v)), oge("small", "", `${y < 0 ? "−" : "+"}%${yuzde.format(Math.abs(y))}`)]; };
    lo.replaceChildren(...uc(ar[0], asagi10)); hi.replaceChildren(...uc(ar[1], yukari10));
  }));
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
  const dar = W < 480;                                              // telefon: daha az tarih, daha genis cizim alani
  const sol = dar ? 46 : 56, sag = dar ? 8 : 14, ust = 14, alt = 30;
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
  const ayAdim = Math.max(1, dar ? Math.ceil(gunler.length / 4) : Math.round(gunler.length / 6));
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
    satir(`Verdiğimiz aralık: ${tl.format(d.lo80)} – ${tl.format(d.hi80)} TL`);
    satir(`O günkü fiyat: ${tl.format(d.gercek)} TL`);
    satir(tuttu ? "Tahmin tuttu" : "Fiyat aralığın dışına çıktı", tuttu ? "ok" : "no");
    ipucu.hidden = false;
    const yarim = ipucu.offsetWidth / 2 + 6, kart = ipucu.parentNode.clientWidth;
    ipucu.style.left = dar ? `${Math.min(Math.max((X(i) * r.width) / W + 14, yarim), kart - yarim)}px`
      : `${Math.min(Math.max((X(i) * r.width) / W + 22, 110), r.width - 90)}px`;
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

// ---------- Donem ozeti (grafigin altindaki kutular) ----------
function donemOzeti(gunler) {
  const kutu = $("ozet-kutular");
  const son = gunler[gunler.length - 1];
  const fark = (g) => {
    const o = (100 * (son.gercek - g.gercek)) / g.gercek;
    return { m: o ? `%${yuzde.format(Math.abs(o))} ${o > 0 ? "yükseldi" : "ucuzladı"}` : "Değişmedi", s: o > 0 ? "art" : o < 0 ? "azal" : "" };
  };
  const once = (n) => gunler[Math.max(0, gunler.length - 1 - n)];
  const buyuk = gunler.reduce((a, b) => (b.gercek > a.gercek ? b : a));
  const kucukGun = gunler.reduce((a, b) => (b.gercek < a.gercek ? b : a));
  const gecis = (ne, g) => `${ne} 1 gram ${tl.format(g.gercek)} TL idi, şimdi ${tl.format(son.gercek)} TL.`;
  const kutular = [
    ["Altın son 1 haftada", fark(once(5)), gecis("1 hafta önce", once(5))],
    ["Altın son 1 ayda", fark(once(21)), gecis("1 ay önce", once(21))],
    ["Altın yılın başından beri", fark(gunler[0]), gecis("Yılın ilk iş gününde", gunler[0])],
    ["Bu yılın en yüksek fiyatı", { m: `${tl.format(buyuk.gercek)} TL`, s: "" }, `1 gram altın ${ayda(buyuk.tarih)} bu fiyata çıktı.`],
    ["Bu yılın en düşük fiyatı", { m: `${tl.format(kucukGun.gercek)} TL`, s: "" }, `1 gram altın ${ayda(kucukGun.tarih)} bu fiyata indi.`],
  ];
  kutu.innerHTML = "";
  kutular.forEach(([ad, d, alt]) => kutu.appendChild(oge("div", "kart cam ozet-kutu", [oge("small", "", ad), oge("b", d.s, d.m), oge("span", "", alt)])));
}

// ---------- Araligin genisligi: ilk hedef gun, sistemin ve en basit yontemin ortalamasi (yari genislik, %) ----------
function genislikler(u, y) {
  const x = u.ufuklar.find((v) => v.ufuk_gun === 1), m = y && Array.isArray(y.ufuklar) && y.ufuklar.find((v) => v.ufuk_gun === 1);
  if (!x || !m) { $("genis-kart").hidden = true; return null; }
  const lo = asagi10(x.aralik80[0]), hi = yukari10(x.aralik80[1]), ad = buyukHarf(vadeAd(x));
  const simdi = (50 * (hi - lo)) / u.son_kapanis;
  yaz("genis-yazi", `${ad} için verdiğimiz aralık ${tl.format(lo)} – ${tl.format(hi)} TL. Yani ortasından iki yana ${tl.format((hi - lo) / 2)} TL, fiyatın yaklaşık %${yuzde.format(simdi)} kadarı. Aralığı her gün yeniden hesaplıyoruz: piyasa sakinse daralıyor, hareketliyse genişliyor.`);
  const satirlar = [[`${ad} için`, "", simdi, "yarin"], ["Sistemimizin ortalaması", "2023–2026", m.final.genislik80 / 2, ""], ["En basit yöntemin ortalaması", "2023–2026", m.sabit.final.genislik80 / 2, "basit"]];
  const enCok = Math.max(...satirlar.map((r) => r[2])) * 1.25;
  const cub = satirlar.map(([isim, alt, v, s]) => {
    const c = oge("i", "");
    $("genisler").appendChild(oge("div", `gs ${s}`, [oge("span", "gs-ad", [isim, alt ? oge("small", "", alt) : null]), oge("div", "gs-ray", [c]), oge("b", "", `±%${yuzde.format(v)}`)]));
    return [c, (100 * v) / enCok];
  });
  return () => cub.forEach(([c, w], i) => setTimeout(() => { c.style.width = `${w}%`; }, i * 140));
}

// ---------- Hesaplayici: gram ya da TL; 1, 3 ve 5 is gunu; %80 / %95 ----------
const KIP = {
  gram: { baslik: "Altınınız şimdi ne eder, sonra ne olur?", ad: "Kaç gram altınınız var?", birim: "gram", ilk: 10, min: 1, max: 250, adim: 1, kay: 1,
    cip: [[1, "1 g"], [5, "5 g"], [10, "10 g"], [20, "20 g"], [50, "50 g"], [100, "100 g"]] },
  tl: { baslik: "Paranızla ne kadar altın alırsınız?", ad: "Kaç TL'niz var?", birim: "TL", ilk: 50000, min: 1000, max: 1000000, adim: 1000, kay: 1000,
    cip: [[10000, "10 bin"], [25000, "25 bin"], [50000, "50 bin"], [100000, "100 bin"], [250000, "250 bin"], [500000, "500 bin"]] },
};

function hesaplayici(k) {
  const giris = $("gram"), kaydir = $("gram-kaydir"), hata = $("gram-hata"), cipKutu = $("cipler");
  const maliyet = $("maliyet"), kutu = $("h-vadeler");
  let kip = "gram", ih = 80;
  const enGenis = Math.max(...k.ufuklar.map((x) => Math.max(x.aralik95[1] - k.son, k.son - x.aralik95[0]))) * 1.06;
  const oku = (el) => {
    const m = String(el.value).trim();
    return m === "" ? NaN : Number(m.replace(/\./g, "").replace(",", "."));
  };

  kutu.innerHTML = "";
  const satirlar = k.ufuklar.map((x) => {
    const sayi = oge("p", "sonuc-sayi", " "), fark = oge("p", "sonuc-alt", " "), bant = oge("span", "");
    kutu.appendChild(oge("div", "sonuc-satir", [
      oge("div", "sonuc-ust", [oge("p", "kart-etiket", buyukHarf(vadeAd(x))),
        oge("small", "", tarih(x.hedef_gun_yaklasik, { day: "numeric", month: "long", weekday: "long" }))]),
      sayi, oge("div", "sonuc-bant", [bant]), fark]));
    return { x, sayi, fark, bant };
  });

  const guncelle = (kaynak) => {
    const K = KIP[kip], v = oku(giris);
    if (!Number.isFinite(v) || v < 0) { hata.hidden = false; return; }
    hata.hidden = true;
    if (kaynak !== kaydir) kaydir.value = Math.min(K.max, Math.max(K.min, v));
    kaydir.style.setProperty("--dolu", `${(100 * (kaydir.value - K.min)) / (K.max - K.min)}%`);
    cipKutu.querySelectorAll("button").forEach((c) => c.classList.toggle("secili", Number(c.dataset.g) === v));
    const gram = kip === "gram" ? v : v / k.son, bugun = gram * k.son;
    if (kip === "gram") {
      say($("h-bugun"), bugun, (y) => `${tl.format(y)} TL`, 500);
      yaz("h-bugun-alt", `1 gram: ${tl.format(k.son)} TL · ${tarih(k.gun)} kapanışı`);
    } else {
      say($("h-bugun"), gram, (y) => `${ondalik.format(y)} gram altın`, 500);
      yaz("h-bugun-alt", `1 gram: ${tl.format(k.son)} TL · ${tarih(k.gun)} kapanışı`);
    }
    satirlar.forEach(({ x, sayi, fark, bant }) => {
      const ar = ih === 95 ? x.aralik95 : x.aralik80;
      const lo = asagi10(gram * ar[0]), hi = yukari10(gram * ar[1]);
      sayi.textContent = `${tl.format(lo)} – ${tl.format(hi)} TL`;
      const a = Math.round(lo - bugun), u = Math.round(hi - bugun);          // gosterilen sinirlarla ayni fark
      const im = (y) => `${y > 0 ? "+" : y < 0 ? "−" : ""}${tl.format(Math.abs(y))} TL`;
      if (a < 0 && u > 0) fark.replaceChildren("Son fiyata göre ", oge("b", "azal", `${tl.format(-a)} TL azalabilir`), " ya da ", oge("b", "art", `${tl.format(u)} TL artabilir`), ".");
      else fark.replaceChildren("Son fiyata göre fark: ", oge("b", a < 0 ? "azal" : "art", im(a)), " ile ", oge("b", u < 0 ? "azal" : "art", im(u)), " arası");
      const sol = 50 + (50 * (ar[0] - k.son)) / enGenis, sag = 50 + (50 * (ar[1] - k.son)) / enGenis;
      bant.style.left = `${sol}%`;
      bant.style.width = `${sag - sol}%`;
    });
    yaz("h-not", (ih === 95 ? "%95 emin: Geçmişte böyle 100 tahminin yaklaşık 95'i doğru çıktı. Daha emin olmak için aralık genişler."
      : "%80 emin: Geçmişte böyle 10 tahminin yaklaşık 8'i doğru çıktı.") + " Hesap Borsa İstanbul fiyatıyla yapılır; kuyumcudaki fiyat biraz farklı olabilir.");
    const kz = $("kar-zarar"), m = oku(maliyet);
    if (kip === "gram" && Number.isFinite(m) && m > 0) {
      const f = gram * (k.son - m), o = (100 * (k.son - m)) / m;
      kz.className = f > 0 ? "art" : f < 0 ? "azal" : "";
      kz.textContent = `${f > 0 ? "Kâr" : f < 0 ? "Zarar" : "Başa baş"}: ${tl.format(Math.abs(f))} TL (%${yuzde.format(Math.abs(o))})`;
    } else kz.textContent = "";
  };
  // Hedef fiyat: o gunku kapanis icin verilen araliklarin neresine dusuyor (yeni bir model hesabi yok).
  const hedef = $("hedef"), hedefKutu = $("hedef-sonuc");
  const hedefBak = () => {
    const h = oku(hedef);
    hedefKutu.replaceChildren();
    if (!Number.isFinite(h) || h <= 0) return;
    k.ufuklar.forEach((x) => {
      const ic = (ar) => h >= ar[0] && h <= ar[1];
      const [sinif, ad] = ic(x.aralik80) ? ["tut", "Beklenen aralıkta"] : ic(x.aralik95) ? ["az", "Düşük ihtimal"] : ["yok", "Çok düşük ihtimal"];
      hedefKutu.appendChild(oge("div", "", [oge("span", "", buyukHarf(vadeAd(x))), oge("b", `gt-s ${sinif}`, ad)]));
    });
    const o = (100 * (h - k.son)) / k.son;
    hedefKutu.appendChild(oge("p", "", `Son fiyattan %${yuzde.format(Math.abs(o))} ${o >= 0 ? "yüksek" : "düşük"}. Sonuç, o günkü kapanış içindir.`));
  };
  hedef.addEventListener("input", hedefBak);
  const degerYaz = (v, kaynak) => { giris.value = ondalik.format(Math.max(0, Math.round(v * 100) / 100)); guncelle(kaynak); };
  const kipSec = (yeni) => {
    const K = KIP[yeni];
    kip = yeni;
    yaz("hesap-baslik", K.baslik);
    yaz("alan-ad", K.ad);
    yaz("birim-ad", K.birim);
    yaz("h-bugun-ad", yeni === "gram" ? "Son fiyata göre değeri" : "Son fiyatla alabileceğiniz");
    $("maliyet-kutu").hidden = yeni !== "gram";
    giris.classList.toggle("uzun", yeni === "tl");
    kaydir.min = K.min; kaydir.max = K.max; kaydir.step = K.kay;
    cipKutu.replaceChildren(...K.cip.map(([g, ad]) => {
      const c = oge("button", "", ad);
      c.type = "button"; c.dataset.g = g;
      c.addEventListener("click", () => degerYaz(g, c));
      return c;
    }));
    $("h-bugun").dataset.v = 0;
    degerYaz(K.ilk);
  };

  giris.addEventListener("input", () => guncelle(giris));
  giris.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); degerYaz((oku(giris) || 0) + (e.key === "ArrowUp" ? 1 : -1) * KIP[kip].adim); }
  });
  kaydir.addEventListener("input", () => { giris.value = ondalik.format(Number(kaydir.value)); guncelle(kaydir); });
  maliyet.addEventListener("input", () => guncelle(maliyet));
  // Basili tutunca hizlanarak artar/azalir.
  const basiliTut = (dugme, yon) => {
    let zaman, hiz;
    const bir = () => degerYaz((oku(giris) || 0) + yon * KIP[kip].adim);
    const dur = () => { clearTimeout(zaman); clearInterval(hiz); };
    dugme.addEventListener("pointerdown", (e) => { e.preventDefault(); bir(); zaman = setTimeout(() => { hiz = setInterval(bir, 70); }, 420); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((o) => dugme.addEventListener(o, dur));
    dugme.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bir(); } });
  };
  basiliTut($("azalt"), -1);
  basiliTut($("arttir"), 1);
  seciciKur($("hesap-kip"), (b) => kipSec(b.dataset.kip));
  seciciKur($("hesap-ihtimal"), (b) => { ih = Number(b.dataset.ih); guncelle(); });
}

// ---------- Karne: halkalar, yil takvimi, aylar, canli kayit ----------
// Bir gunun sonucu: tut = %80 aralikta, az = yalnizca %95 aralikta, yok = %95 araligin da disinda.
const sonucu = (d) => (d.gercek >= d.lo80 && d.gercek <= d.hi80 ? "tut" : d.gercek >= d.lo95 && d.gercek <= d.hi95 ? "az" : "yok");
const SONUC_AD = { tut: "Tahmin tuttu.", az: "Az farkla kaçtı.", yok: "Tahmin tutmadı." };

function takvim(gunler, yil) {
  const kutu = $("takvim"), bilgi = $("nokta-bilgi");
  const nesne = (s) => { const [y, a, g] = s.split("-").map(Number); return new Date(Date.UTC(y, a - 1, g)); };
  const ilk = nesne(gunler[0].tarih);
  ilk.setUTCDate(ilk.getUTCDate() - ((ilk.getUTCDay() + 6) % 7));
  const hafta = (t) => Math.floor((nesne(t) - ilk) / 604800000);
  const sonHafta = hafta(gunler[gunler.length - 1].tarih);
  yaz("takvim-baslik", `${yil} yılının her günü, tek bakışta`);
  kutu.innerHTML = "";
  kutu.style.setProperty("--hafta", sonHafta + 1);
  // Her ogenin iki yeri var: genis ekranda tek uzun serit (--r, --c), telefonda 14 haftalik satirlar (--dr, --dc). Secim CSS'te.
  const DILIM = 14;
  const yerlestir = (e, satir, h, en = 1) => {
    const d = Math.floor(h / DILIM), k = h % DILIM;
    e.style.setProperty("--r", satir);
    e.style.setProperty("--c", en > 1 ? `${h + 2} / span ${en}` : h + 2);
    e.style.setProperty("--dr", d * 6 + satir);
    e.style.setProperty("--dc", en > 1 ? `${k + 2} / span ${Math.min(en, DILIM - k)}` : k + 2);
    kutu.appendChild(e);
  };
  for (let d = 0; d * DILIM <= sonHafta; d++) {
    ["Pzt", "Sal", "Çar", "Per", "Cum"].forEach((g, i) => {
      const e = oge("span", d ? "tk-gun tk-ek" : "tk-gun", g);
      e.style.setProperty("--r", i + 2); e.style.setProperty("--c", 1);
      e.style.setProperty("--dr", d * 6 + i + 2); e.style.setProperty("--dc", 1);
      kutu.appendChild(e);
    });
  }
  let ay = "", sonSutun = -9;
  const goster = (d, e) => {
    bilgi.replaceChildren(oge("b", "", tarih(d.tarih, { day: "numeric", month: "long", weekday: "long" })),
      `: Verilen aralık ${tl.format(d.lo80)} – ${tl.format(d.hi80)} TL idi, fiyat ${tl.format(d.gercek)} TL oldu. `,
      oge("b", `yz-${sonucu(d)}`, SONUC_AD[sonucu(d)]));
    kutu.querySelectorAll(".secili").forEach((x) => x.classList.remove("secili"));
    if (e) e.classList.add("secili");
  };
  let sonEl = null;
  gunler.forEach((d) => {
    const h = hafta(d.tarih);
    if (d.tarih.slice(0, 7) !== ay) {
      ay = d.tarih.slice(0, 7);
      if (h - sonSutun >= 3) {
        const e = oge("span", "tk-ay", tarih(d.tarih, { month: "short" }));
        yerlestir(e, 1, h, 4);
        sonSutun = h;
      }
    }
    const e = oge("i", `tk-${sonucu(d)}`);
    e.style.transitionDelay = `${h * 16}ms`;
    e.addEventListener("pointerenter", () => goster(d, e));
    e.addEventListener("click", () => goster(d, e));
    e.goster = () => goster(d, e);
    yerlestir(e, nesne(d.tarih).getUTCDay() + 1, h);
    sonEl = e;
  });
  goster(gunler[gunler.length - 1], sonEl);
  kutu.addEventListener("touchmove", (o) => {                       // parmagi karelerin uzerinde gezdirince gunler okunur
    const e = document.elementFromPoint(o.touches[0].clientX, o.touches[0].clientY);
    if (e && e.goster) e.goster();
  }, { passive: true });

  const genis = gunler.filter((d) => sonucu(d) !== "yok").length;
  const son30 = gunler.slice(-30).filter((d) => sonucu(d) === "tut").length;
  $("takvim-ozet").replaceChildren(...[
    [`${gunler.length} günün ${ekInde(gunler.filter((d) => sonucu(d) === "tut").length)}`, "tahmin tuttu (bu yılın bütün iş günleri)"],
    [`30 günün ${ekInde(son30)}`, "tahmin tuttu (son 30 iş günü)"],
    [`${gunler.length} günün ${ekInde(genis)}`, "daha geniş olan %95 aralığımız tuttu"],
  ].map(([b, m]) => oge("div", "", [oge("b", "", b), oge("span", "", m)])));
  return () => kutu.classList.add("gorundu");
}

function aylar(gunler) {
  const kutu = $("aylar"), m = new Map();
  gunler.forEach((d) => {
    const a = d.tarih.slice(0, 7), x = m.get(a) || { gun: 0, tut: 0, ilk: d.tarih };
    x.gun += 1; x.tut += sonucu(d) === "tut" ? 1 : 0;
    m.set(a, x);
  });
  const sonAy = [...m.values()].pop();
  $("ay-alt").replaceChildren(oge("span", "yalniz-genis", "Sütunların üstünde"), oge("span", "yalniz-dar", "Çubukların yanında"), ` o ayın sonucu yazar. Örneğin ${tarih(sonAy.ilk, { month: "long" })} ayındaki ${sonAy.gun} iş gününün ${ekInde(sonAy.tut)} tahmin tuttu. Kesikli çizgi hedefimiz.`);
  kutu.innerHTML = "";
  const sut = [...m.values()].map((x) => {
    const dolu = oge("i", ""), o = x.tut / x.gun;
    const k = oge("div", "ay", [oge("b", "", `${x.tut}/${x.gun}`), oge("div", "ay-ray", [dolu]), oge("span", "", tarih(x.ilk, { month: "short" }))]);
    k.title = `${tarih(x.ilk, { month: "long" })}: ${x.gun} iş gününün ${ekInde(x.tut)} tuttu`;
    kutu.appendChild(k);
    return [dolu, o];
  });
  return () => sut.forEach(([d, o], i) => setTimeout(() => { d.style.setProperty("--dolu", `${100 * o}%`); }, i * 60));
}

// Test ve gercek tahmin kartlari ayni bicimde: vade adi, sonuc, hedefi (10'da 8) gosteren cubuk.
function cubuklar(id, satirlar) {
  const cub = satirlar.map(([gun, yazi, oran]) => {
    const d = oge("i", "");
    $(id).appendChild(oge("div", "vade-satir", [
      oge("div", "vade-ust", [oge("span", "", `${gun} iş günü sonrası`), oge("b", "", yazi)]), oge("div", "vade-ray", [d])]));
    return [d, oran];
  });
  return () => cub.forEach(([d, o], i) => setTimeout(() => { d.style.width = `${100 * o}%`; }, i * 150));
}

function karne(yil, canli, gunler, y) {
  const p = canli.ufuklar.reduce((t, u) => t + u.puanlanan, 0);
  const t = canli.ufuklar.reduce((s, u) => s + u.tuttu80, 0);
  const canliSayi = $("s-canli");
  canliSayi.dataset.v = 0;
  yaz("canli-bas", tarih(canli.baslangic));
  yaz("s-canli-alt", "Bu tahminleri fiyat belli olmadan önce kaydettik ve sonradan hiç değiştirmedik.");
  $("halka-canli").dataset.oran = p ? t / p : 0;
  const sinav = y && Array.isArray(y.ufuklar) ? y.ufuklar.map((u) => [u.ufuk_gun, `%${ekI(Math.round(u.final.tutma80))} tuttu`, u.final.tutma80 / 100]) : [];
  if (sinav.length) {
    const ort = sinav.reduce((s, x) => s + x[2], 0) / sinav.length;
    yaz("s-sinav", `10 tahminin ${ekI(Math.round(10 * ort))} tuttu`);
    $("halka-sinav").dataset.oran = ort;
  }
  const oynat = { takvim: takvim(gunler, yil.yil), ay: aylar(gunler), sinav: cubuklar("v-sinav", sinav),
    canli: cubuklar("v-canli", canli.ufuklar.filter((u) => u.puanlanan).map((u) => [u.ufuk_gun, `${u.puanlanan} tahminin ${ekI(u.tuttu80)} tuttu`, u.tuttu80 / u.puanlanan])) };
  oynat.stat = () => {
    say(canliSayi, t, (v) => `${p} tahminin ${ekI(Math.round(v))} tuttu`, 1400);
    document.querySelectorAll(".h-dolu").forEach((c) => { c.style.strokeDashoffset = 314.16 * (1 - Number(c.dataset.oran || 0)); });
    oynat.sinav();
    oynat.canli();
  };
  return [[".istatistik", oynat.stat], [".takvim-kart", oynat.takvim], [".ay-kart", oynat.ay]];
}

// Uzun listeler kisa acilir; dugmeye basinca hepsi gorunur.
function dahaDugmesi(id, liste) {
  $(id).addEventListener("click", () => { $(liste).classList.remove("kisa"); $(id).hidden = true; });
}

// ---------- Model yarismasi ve son 15 gun tablosu ----------
const MODEL = {
  "ARIMA-GARCH": ["ARIMA-GARCH", "İstatistik", "Fiyatın son günlerdeki oynaklığına ve bir önceki günün değişimine bakar, önümüzdeki günlerin aralığını hesaplar."],
  "Birlesim-2": ["ARIMA-GARCH + Chronos", "Birleşim", "Klasik istatistik modeli ile Amazon'un yapay zekâ modelinin ortalaması."],
  "Chronos": ["Chronos", "Yapay zekâ", "Amazon'un çok sayıda zaman serisiyle eğittiği hazır yapay zekâ modeli."],
  "GARCH-t": ["GARCH-t", "İstatistik", "Oynaklığı her gün günceller; büyük sıçramalara da yer bırakır."],
  "GARCH-t+olay": ["GARCH-t + Fed günleri", "İstatistik", "GARCH-t'nin, ABD Merkez Bankası'nın karar günlerinde aralığı genişleten hâli."],
  "GARCH-t+ACI": ["GARCH-t + otomatik ayar", "İstatistik", "GARCH-t; aralık ıskaladıkça genişler, fazla tuttukça daralır."],
  "GJR-t": ["GJR-GARCH", "İstatistik", "GARCH'ın, fiyat düşüşlerine ayrı tepki veren türü."],
  "Birlesim": ["Üçlü birleşim", "Birleşim", "GARCH-t, EWMA ve geçmiş benzer günlerin ortalaması."],
  "HAR": ["HAR", "İstatistik", "Son günün, son haftanın ve son ayın oynaklığını birlikte kullanır."],
  "HAR-X": ["HAR + dış piyasalar", "İstatistik", "HAR'a petrol, dolar endeksi ve korku endeksi (VIX) gibi dış verileri ekler."],
  "Rejim (Markov)": ["Markov rejim", "İstatistik", "Piyasayı sakin ve çalkantılı olarak iki duruma ayırır."],
  "EWMA": ["EWMA", "İstatistik", "Yakın günlere daha çok ağırlık veren oynaklık ortalaması."],
  "EWMA+ACI": ["EWMA + otomatik ayar", "İstatistik", "EWMA; aralık ıskaladıkça genişler, fazla tuttukça daralır."],
  "XGBoost-kantil": ["XGBoost", "Makine öğrenmesi", "Aralığın sınırlarını doğrudan veriden öğrenen makine öğrenmesi modeli."],
  "Gecmis benzer": ["Geçmiş benzer günler", "Basit", "Son 3 yılda gerçekten yaşanmış değişimleri olduğu gibi kullanır."],
  "Sabit aralik": ["Sabit aralık", "En basit yöntem", "Son 3 yılın ortalama hareketi. Bütün modeller bu basit yöntemle karşılaştırıldı."],
};
const modelBilgi = (m) => MODEL[m] || [m, "", ""];

function yarisma(y) {
  if (!y || !Array.isArray(y.ufuklar) || !y.ufuklar.length) { $("modeller").querySelector(".sampiyon").hidden = true; document.querySelector(".yaris-kart").hidden = true; $("my-secici").hidden = true; return null; }
  yaz("my-sayi", y.model_sayisi);
  const ufuk = Object.fromEntries(y.ufuklar.map((u) => [u.ufuk_gun, u]));
  const kutu = $("yaris"), bilgi = $("yaris-bilgi");
  let gorundu = false, cubuk = [];
  const kos = () => cubuk.forEach(([c, w], i) => setTimeout(() => { c.style.width = `${w}%`; }, i * 45));
  const sec = (h) => {
    const u = ufuk[h];
    if (!u) return;
    const temel = u.modeller.find((m) => m.model === "Sabit aralik");
    const kaz = modelBilgi(u.kazanan), f = u.final, a = u.anlamlilik.final;
    yaz("sm-ust", `${h} iş günü sonrası için kazanan model`);
    yaz("sm-ad", kaz[0]);
    yaz("sm-ne", kaz[2]);
    yaz("sm-tuttu", `%${Math.round(f.tutma80)}`);
    yaz("sm-tuttu-alt", `2023–2026 arasındaki ${tl.format(f.gun)} iş gününün bu kadarında fiyat, verdiği aralıkta kaldı.`);
    yaz("sm-dar", `%${Math.round(100 * (1 - f.genislik80 / u.sabit.final.genislik80))}`);
    yaz("sm-dar-alt", "Aralığı en basit yöntemden bu kadar daha dar. Yani fiyatı daha net söylüyor.");
    yaz("sm-iyi", `%${Math.round(a.iyilesme_pct)}`);
    yaz("sm-iyi-alt", `Puanı en basit yöntemden bu kadar daha iyi. ${a.p_degeri < 0.05 ? "Bu kadar fark tesadüfen zor çıkar." : "Ama fark tesadüf olabilir."}`);

    const iyi = (m) => 100 * (1 - m.puan / temel.puan);
    const sirali = u.modeller.filter((m) => m.uygun).sort((p, q) => p.puan - q.puan)
      .concat(u.modeller.filter((m) => !m.uygun).sort((p, q) => p.puan - q.puan));
    const enIyi = Math.max(...sirali.filter((m) => m.uygun).map(iyi));
    kutu.innerHTML = "";
    cubuk = [];
    sirali.forEach((m, i) => {
      const [ad, tur, ne] = modelBilgi(m.model), kazandi = m.model === u.kazanan;
      const neden = m.uygun ? "" : Math.abs(m.tutma80 - 80) > y.hedef_sapma["80"] ? (m.tutma80 > 80 ? "elendi: çok geniş" : "elendi: çok dar") : "elendi: %95’i tutmadı";
      const c = oge("i", "");
      const b = oge("button", "ys" + (kazandi ? " kazanan" : "") + (m.uygun ? "" : " elendi"), [
        oge("span", "ys-no", m.uygun ? String(i + 1) : "–"),
        oge("span", "ys-ad", [oge("b", "", ad), oge("small", "", tur)]),
        oge("span", "ys-ray", [c]),
        oge("span", "ys-deger", m.uygun ? `%${yuzde.format(iyi(m))} daha iyi` : m.model === "Sabit aralik" ? "en basit yöntem" : neden),
      ]);
      b.type = "button";
      const anlat = () => {
        kutu.querySelectorAll(".secili").forEach((x) => x.classList.remove("secili"));
        b.classList.add("secili");
        bilgi.replaceChildren(oge("b", "", `${ad}: `), `${ne} Yarışmada tahminlerinin %${ekI(Math.round(m.tutma80))} tuttu; hedef %80 idi.` +
          (m.uygun || m.model === "Sabit aralik" ? "" : " Hedefi tutturamadığı için elendi."));
      };
      b.addEventListener("click", anlat);
      b.addEventListener("focus", anlat);
      b.addEventListener("mouseenter", anlat);
      kutu.appendChild(b);
      cubuk.push([c, m.uygun ? Math.max(3, (100 * iyi(m)) / enIyi) : 0]);
      if (kazandi) anlat();
    });
    if (gorundu) requestAnimationFrame(kos);
  };
  seciciKur($("my-secici"), (b) => sec(Number(b.dataset.u)));
  return () => { gorundu = true; kos(); };
}

function gunTablosu(yil, gunler) {
  const son = gunler.slice(-15).reverse();
  const tut = son.filter((d) => sonucu(d) === "tut").length;
  yaz("gt-alt", `Son ${son.length} iş gününün ${ekInde(tut)} fiyat, bir gün sonrası için verilen aralıkta kaldı.`);
  $("gt").replaceChildren(...son.map((d) => {
    const s = sonucu(d);
    return oge("tr", "", [oge("td", "", tarih(d.tarih)), oge("td", "", `${tl.format(d.lo80)} – ${tl.format(d.hi80)}`),
      oge("td", "gt-95", `${tl.format(d.lo95)} – ${tl.format(d.hi95)}`), oge("td", "gt-g", tl.format(d.gercek)),
      oge("td", "", [oge("span", `gt-s ${s}`, s === "tut" ? "✓ tuttu" : s === "az" ? "az farkla kaçtı" : "tutmadı")])]);
  }));
}

// ---------- Yon tahmini ----------
// Gruplar kilitli YON_IPUCU_V1 kodundan gelir (4: guclu_yukselis, 3: yukselis, 0-2: belirsiz). Her grubun dogru cikma
// orani 2023-2026 sinavindaki gercek sayimlardan (JSON) hesaplanir: yukselis gruplarinda "yukseldi", belirsizde "yukselmedi".
const GRUP = {
  guclu_yukselis: { etiket: "Güçlü yükseliş bekleniyor", sutun: "Güçlü yükseliş", yukari: true, renk: "#6fe0a2",
    neden: "Böyle günlerde gram altın genellikle gün içinde yükselip bu farkı kapatır." },
  yukselis: { etiket: "Yükseliş bekleniyor", sutun: "Yükseliş", yukari: true, renk: "#8fdcae",
    neden: "Geçmişte böyle günlerin çoğunda gram altın yükseldi." },
  belirsiz: { etiket: "Yükseliş beklenmiyor", sutun: "Yükseliş beklenmiyor", yukari: false, renk: "#ef8f78",
    neden: "Geçmişte böyle günlerin çoğunda gram altın yükselmedi." },
};
const SIRA = ["guclu_yukselis", "yukselis", "belirsiz"];
const CANLI_ESIK = 30;          // canli yon orani, en az bu kadar puanlanmis gun birikince gosterilir (az gunle oran yaniltir)

function istanbulSimdi() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit",
    day: "2-digit", hour: "2-digit", hour12: false, weekday: "short" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { gun: `${p.year}-${p.month}-${p.day}`, saat: Number(p.hour) % 24, haftaSonu: p.weekday === "Sat" || p.weekday === "Sun" };
}

// Siradaki tahmin ne zaman: is gunu 09:00'dan once ise bugun, degilse sonraki hafta ici gun (07:30 civari).
function siradaki(simdi, bugunKayitVar) {
  if (!simdi.haftaSonu && simdi.saat < 9 && !bugunKayitVar) return "bugün sabah 07:30 civarında";
  const [y, a, g] = simdi.gun.split("-").map(Number);
  const d = new Date(y, a - 1, g);
  do d.setDate(d.getDate() + 1); while (d.getDay() === 0 || d.getDay() === 6);
  const ad = d.toLocaleDateString("tr-TR", { weekday: "long" });
  return `${ad} sabah 07:30 civarında`;
}

function dogruOrani(gr) {
  return gr ? (GRUP[gr.ad].yukari ? gr.yukseldi : gr.gun - gr.yukseldi) / gr.gun : null;
}

// On dilimli halka: "10 gunun kacinda dogru cikti".
function dilimler(n) {
  const svg = $("yon-dilimler"), R = 52, bosluk = 0.12;
  svg.replaceChildren();
  return Array.from({ length: 10 }, (_, i) => {
    const a1 = (i * Math.PI) / 5 - Math.PI / 2 + bosluk / 2, a2 = ((i + 1) * Math.PI) / 5 - Math.PI / 2 - bosluk / 2;
    const yol = svgEl("path", { d: `M${60 + R * Math.cos(a1)} ${60 + R * Math.sin(a1)} A${R} ${R} 0 0 1 ${60 + R * Math.cos(a2)} ${60 + R * Math.sin(a2)}`, class: "yd" });
    svg.appendChild(yol);
    return i < n ? yol : null;
  }).filter(Boolean);
}

function yonKart(d) {
  const kart = $("yon-kart"), ozet = $("yon-ozet");
  const sinav = d && d.sinav;
  const son = d && d.son;
  const simdi = istanbulSimdi();
  const bugunMu = !!son && son.hedef_gun === simdi.gun;
  const sg = (ad) => (sinav && sinav.gruplar && sinav.gruplar[ad] ? { ad, ...sinav.gruplar[ad] } : null);
  let yanan = dilimler(0);

  ozet.hidden = false;
  if (!son) {
    kart.dataset.grup = "bekliyor";
    ozet.dataset.grup = "bekliyor";
    yaz("yon-ozet-ust", "Yön tahmini");
    yaz("yon-ozet-yazi", `İlk tahmin ${siradaki(simdi, false)}`);
    yaz("yon-tarih", "Yön tahmini");
    yaz("yon-etiket", "İlk tahmin yakında");
    yaz("yon-aciklama", `Gram altının bugün yükselip yükselmeyeceği her iş günü sabah piyasa açılmadan önce burada. İlk tahmin ${siradaki(simdi, false)}.`);
  } else {
    const g = GRUP[son.grup] || GRUP.belirsiz;
    const oran = dogruOrani(sg(son.grup)) ?? (g.yukari ? son.grup_yukselme_olasiligi : 1 - son.grup_yukselme_olasiligi);
    const onda = Math.round(10 * oran);
    const gun = tarih(son.hedef_gun, { weekday: "long", day: "numeric", month: "long" });
    kart.dataset.grup = son.grup;
    ozet.dataset.grup = son.grup;
    yaz("yon-ozet-ust", `${bugunMu ? "Bugün" : tarih(son.hedef_gun)} için yön tahminimiz`);
    yaz("yon-ozet-yazi", g.etiket);
    yaz("yon-ozet-yuzde", "Nedenini görün");
    yaz("yon-tarih", bugunMu ? `Bugün için tahminimiz (${gun})` : `Son tahminimiz (${gun})`);
    yaz("yon-etiket", g.etiket);
    yaz("yon-yuzde-ust", "10 tahminin");
    yaz("yon-yuzde", ekI(onda));
    yaz("yon-yuzde-alt", "doğru çıktı");
    yaz("yon-aciklama", g.yukari
      ? `${bugunMu ? "Bugün" : `${tarih(son.hedef_gun)} günü`} gram altının bir önceki günden daha yüksek fiyatla kapanmasını ${bugunMu ? "bekliyoruz" : "bekledik"}.`
      : `${bugunMu ? "Bugün" : `${tarih(son.hedef_gun)} günü`} gram altının yükselmesini ${bugunMu ? "beklemiyoruz" : "beklemedik"}. Fiyatın aynı kalması ya da düşmesi daha olası${bugunMu ? "" : "ydı"}.`);
    const gr = sg(son.grup);
    $("yon-dayanak").hidden = !gr;
    if (gr) yaz("yon-dayanak", `Bu tahmin ne kadar güvenilir? Sistem geçmişte 10 kez “${g.sutun.toLocaleLowerCase("tr")}” dediğinde yaklaşık ${ekInde(onda)} haklı çıktı.`);
    yanan = dilimler(onda);
    if (son.teorik && son.onceki_kapanis) {
      const fark = Math.round(son.teorik) - Math.round(son.onceki_kapanis);
      $("yon-hesap").hidden = false;
      yaz("t-kapanis-ad", `${tarih(son.onceki_gun)} akşamı borsada`);
      yaz("t-dunya-ad", `${tarih(son.hedef_gun)} sabahı dünya fiyatına göre`);
      yaz("t-kapanis", `${tl.format(son.onceki_kapanis)} TL`);
      yaz("t-dunya", `${tl.format(son.teorik)} TL`);
      yaz("t-fark", fark ? `${tl.format(Math.abs(fark))} TL ${fark > 0 ? "pahalı" : "ucuz"}` : "aynı");
      $("t-fark").classList.add(fark > 0 ? "art" : "azal");
      yaz("t-formul", `Nasıl hesapladık? 1 ons altın ${tl.format(son.ons_usd)} dolar, 1 dolar ${ondalik.format(son.kur)} TL. İkisini çarpıp 31,1'e böldük, çünkü 1 ons 31,1 gramdır.`);
      yaz("yon-neden", `${tarih(son.hedef_gun)} sabahı 1 gram altın, dünya fiyatına göre ${tl.format(son.teorik)} TL ediyordu. Bu, borsadaki son fiyat${fark ? `tan ${tl.format(Math.abs(fark))} TL daha ${fark > 0 ? "pahalı" : "ucuz"}` : "la aynı"}. ${g.neden}`);
    }
    const sonuc = $("yon-sonuc");
    if (son.gercek != null) {
      const fark = son.gercek - son.onceki_kapanis;
      const dogru = g.yukari === son.yukseldi;
      sonuc.hidden = false;
      sonuc.className = "yon-sonuc" + (dogru ? " ok" : "");
      sonuc.textContent = `${dogru ? "✓ Tahminimiz doğru çıktı." : "✗ Bu kez tahminimiz tutmadı."} Gram altın o gün ${fark ? `${tl.format(Math.abs(fark))} TL ${fark > 0 ? "yükseldi" : "ucuzladı"} ve` : "değişmedi,"} ${tl.format(son.gercek)} TL oldu.`;
    }
    if (!bugunMu) {
      const sr = $("yon-sonraki");
      sr.hidden = false;
      sr.textContent = `Yeni tahminimiz ${siradaki(simdi, false).toLocaleLowerCase("tr")} burada olacak.`;
    }
  }

  // 2023-2026: her sinyal 10 gunun kacinda dogru cikti
  const gruplar = SIRA.map(sg).filter(Boolean);
  const kutu = $("sinyaller");
  kutu.innerHTML = "";
  if (gruplar.length === 3) {
    yaz("yon-toplam", tl.format(gruplar.reduce((t, x) => t + x.gun, 0)));
    gruplar.forEach((x) => {
      const g = GRUP[x.ad], o = dogruOrani(x), onda = Math.round(10 * o), buMu = son && son.grup === x.ad;
      const satir = oge("div", "sinyal" + (buMu ? " bugun" : ""), [
        oge("div", "sinyal-ust", [oge("b", "", `“${g.sutun}” dediğinde `), buMu ? oge("em", "", bugunMu ? "bugün" : "son tahmin") : null, oge("span", "", `10 günün ${ekInde(onda)} haklı çıktı`)]),
        oge("div", "pipler", Array.from({ length: 10 }, (_, i) => { const p = oge("i", i < onda ? "dolu" : ""); p.style.transitionDelay = `${i * 60}ms`; return p; })),
        oge("small", "", `Sistem ${x.gun} gün böyle dedi. Bu günlerin ${ekInde(Math.round(o * x.gun))} altın gerçekten ${g.yukari ? "yükseldi" : "yükselmedi"}.`),
      ]);
      satir.style.setProperty("--s-renk", g.renk);
      kutu.appendChild(satir);
    });
  } else {
    kutu.closest(".yon-gecmis").hidden = true;
  }
  const c = d && d.canli;
  yaz("yon-canli-not", c && c.puanlanan >= CANLI_ESIK
    ? `Canlı kayıt: 21 Aralık 2026'dan beri ${c.puanlanan} günün ${ekInde(Math.round(c.isabet * c.puanlanan))} yön doğru çıktı.`
    : `21 Aralık 2026'dan beri her sabahki tahminimizi de kaydediyoruz. ${CANLI_ESIK} iş günü dolunca sonucunu burada paylaşacağız.`);

  return [["#yon", () => {
    yanan.forEach((y, i) => setTimeout(() => y.classList.add("dolu"), 200 + i * 90));
    kutu.classList.add("gorundu");
  }]];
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
      if (a && nav.scrollWidth > nav.clientWidth) {                 // telefon: menu yana kayar, bulunulan bolum gorunur kalir
        nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: HAREKET_AZ ? "auto" : "smooth" });
      }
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
function belirme(oyunlar) {
  // oyunlar: [secici, islev] ciftleri; islev, o secicinin icindeki ilk oge gorununce bir kez calisir.
  const kalan = oyunlar.filter(([, f]) => f);
  const oynat = (hedef) => {
    for (let i = kalan.length - 1; i >= 0; i--) {
      if (!hedef || hedef.closest(kalan[i][0]) || hedef.querySelector(kalan[i][0])) kalan.splice(i, 1)[0][1]();
    }
  };
  const ogeler = document.querySelectorAll(".beli");
  if (!("IntersectionObserver" in window) || HAREKET_AZ) {
    ogeler.forEach((o) => o.classList.add("gorundu"));
    oynat(null);
    return;
  }
  const g = new IntersectionObserver((kayitlar) => {
    kayitlar.forEach((k) => {
      if (!k.isIntersecting) return;
      k.target.classList.add("gorundu");
      oynat(k.target);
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
  // Yon tahmini ayri okunur: dosya yoksa ya da bozuksa sayfanin geri kalani yine calisir.
  const istege = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const yonSoz = istege(YON_UCU), yarisSoz = istege(YARIS_UCU);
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
    let zaman, en = window.innerWidth;                              // telefonda adres cubugu gizlenince de resize gelir: yalnizca genislik onemli
    window.addEventListener("resize", () => {
      if (window.innerWidth === en) return;
      en = window.innerWidth;
      clearTimeout(zaman); zaman = setTimeout(() => grafik(gunler, ay), 150);
    });
    hesaplayici(k);
    donemOzeti(gunler);
    gunTablosu(yil, gunler);
    dahaDugmesi("yaris-daha", "yaris");
    dahaDugmesi("gt-daha", "gt");
    const y = await yarisSoz;
    belirme([...karne(yil, canli, gunler, y), ["#genis-kart", genislikler(u, y)], ...yonKart(await yonSoz), [".yaris-kart", yarisma(y)]]);
  } catch (e) {
    yaz("ana-lo", "Veri şu an");
    yaz("ana-hi", "yüklenemedi");
    yaz("ana-alt", "Lütfen birazdan yeniden deneyin.");
    document.querySelectorAll(".beli").forEach((o) => o.classList.add("gorundu"));
    console.error(e);
  }
}

basla();
