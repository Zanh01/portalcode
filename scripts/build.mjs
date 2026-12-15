// Sinh toàn bộ site tĩnh vào dist/. Chạy: npm run build  (thêm --og để sinh ảnh chia sẻ cho mọi trang)
import { mkdirSync, writeFileSync, readFileSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, loadData, fold, assignWardSlugs, WARD_TYPE, escapeHtml as e } from './lib.mjs';
import { TILE_LAYOUT, REGIONS } from './map-layout.mjs';

const SITE = 'https://mabuuchinh.org';
const GA_ID = 'G-P36BLQYBHS';
const DIST = join(ROOT, 'dist');
const WITH_OG = process.argv.includes('--og') || process.env.BUILD_OG === '1';
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const data = loadData();
const provinces = data.provinces;
const wards = assignWardSlugs(data.wards);
const provBySlug = Object.fromEntries(provinces.map((p) => [p.slug, p]));
for (const p of provinces) p.wards = [];
for (const w of wards) { w.p = provBySlug[w.province]; w.p.wards.push(w); }

// ---- Tỉnh cũ (trước 01/07/2025) theo Nghị quyết 202/2025/QH15 ----
// Chỉ thông tin cấp tỉnh: tỉnh cũ nhập hẳn vào tỉnh mới nào. KHÔNG suy ra xã/phường nào thuộc tỉnh cũ.
const OLD = JSON.parse(readFileSync(join(ROOT, 'data', 'old-provinces.json'), 'utf8'));
const oldProvinces = OLD.old;
for (const p of provinces) p.formerly = [];
for (const o of oldProvinces) {
  o.to = provBySlug[o.into];
  if (!o.to) throw new Error(`old-provinces.json: không có tỉnh mới "${o.into}" (${o.name})`);
  if (provBySlug[o.slug]) throw new Error(`old-provinces.json: slug "${o.slug}" trùng tỉnh mới`);
  o.to.formerly.push(o);
}
const OLD_SOURCE = 'Nghị quyết 202/2025/QH15 của Quốc hội';
const oldPath = (o) => `/${o.slug}/`;
const joinVi = (arr) => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} và ${arr[arr.length - 1]}`);

// ---- Tên tiếng Anh / không dấu ----
const EN_PROVINCE = { 'ha-noi': 'Hanoi', 'ho-chi-minh': 'Ho Chi Minh City', hue: 'Hue City', 'da-nang': 'Da Nang', 'hai-phong': 'Hai Phong', 'can-tho': 'Can Tho' };
const ascii = (s) => [...s.normalize('NFC')].map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).join('').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const provEn = (p) => EN_PROVINCE[p.slug] || ascii(p.name);
const provEnState = (p) => (p.slug === 'ho-chi-minh' ? 'Ho Chi Minh' : p.slug === 'ha-noi' ? 'Ha Noi' : ascii(p.name));
const wardEn = (w) => `${ascii(w.name)} ${WARD_TYPE[w.type].en}`;
const provLabel = (p) => (p.kind === 'thanh-pho' ? 'TP. ' : 'Tỉnh ') + p.name;
const provFull = (p) => (p.kind === 'thanh-pho' ? 'Thành phố ' : 'Tỉnh ') + p.name;
const provMid = (p) => (p.kind === 'thanh-pho' ? 'thành phố ' : 'tỉnh ') + p.name; // giữa câu
const wardLabel = (w) => `${WARD_TYPE[w.type].vi} ${w.name}`;
const wardPath = (w) => `/${w.p.slug}/${w.slug}/`;
const provPath = (p) => `/${p.slug}/`;
const provPathEn = (p) => `/en/${p.slug}/`;
const wardPathEn = (w) => `/en/${w.p.slug}/${w.slug}/`;
const provEnFull = (p) => (p.kind === 'tinh' ? `${provEn(p)} Province` : provEn(p));
const enCityOf = (w) => (w.p.kind === 'thanh-pho' ? provEn(w.p) : ascii(w.name));
const nf = (n) => n.toLocaleString('vi-VN');

// ---- Vùng theo chữ số đầu ----
for (const p of provinces) {
  const cnt = {};
  for (const w of p.wards) { const d = w.code[0]; cnt[d] = (cnt[d] || 0) + 1; }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0];
  p.region = REGIONS.find((r) => r.match.includes(top));
  const codes = p.wards.map((w) => w.code).filter((c) => c.length === 5).sort();
  p.minCode = codes[0]; p.maxCode = codes[codes.length - 1];
  p.prefixes = [...new Set(codes.map((c) => c.slice(0, 2)))].sort();
  p.counts = { xa: 0, phuong: 0, 'dac-khu': 0 };
  for (const w of p.wards) p.counts[w.type]++;
}

// ---- Assets (đính kèm hash để trình duyệt cache lâu) ----
const asset = (name) => {
  const src = readFileSync(join(ROOT, 'src', name));
  const h = createHash('sha1').update(src).digest('hex').slice(0, 8);
  return { name, src, url: `/assets/${name}?v=${h}`, hash: h };
};
const CSS = asset('styles.css');
const JS = asset('app.js');
const BATCH_JS = asset('batch.js');

// ---- Ghi file ----
let pageCount = 0;
const sitemap = [];
function write(path, content) {
  const file = join(DIST, path.endsWith('/') ? path + 'index.html' : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}
function page(path, html, { priority = 0.5, sitemapInclude = true } = {}) {
  write(path, html);
  pageCount++;
  if (sitemapInclude) sitemap.push({ loc: SITE + path, priority });
}

// ---- Icon & SVG nhỏ ----
const LOGO = `<svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true"><defs><mask id="perf"><rect width="48" height="48" fill="#fff"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${4 + i * 8}" cy="0" r="2.6"/><circle cx="${4 + i * 8}" cy="48" r="2.6"/><circle cx="0" cy="${4 + i * 8}" r="2.6"/><circle cx="48" cy="${4 + i * 8}" r="2.6"/>`).join('')}</mask></defs><rect width="48" height="48" rx="3" fill="#c8372d" mask="url(#perf)"/><rect x="7" y="7" width="34" height="34" rx="2" fill="none" stroke="#fff" stroke-width="2"/><text x="24" y="30" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="13" fill="#fff">VN</text></svg>`;
const I = {
  search: '<svg class="s-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  searchSm: '<svg class="s-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  theme: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  sheet: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>',
  globe: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  map: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>',
  phone: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>',
};
const POSTMARK = `<svg class="postmark" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" opacity=".55"><circle cx="100" cy="100" r="80"/><circle cx="100" cy="100" r="62"/><path d="M-20 70q30-14 60 0t60 0 60 0 60 0M-20 100q30-14 60 0t60 0 60 0 60 0M-20 130q30-14 60 0t60 0 60 0 60 0" stroke-width="2.5" opacity=".7"/></g><defs><path id="pmc" d="M100 100m-71 0a71 71 0 1 1 142 0a71 71 0 1 1-142 0"/></defs><text font-family="IBM Plex Mono, monospace" font-size="13" font-weight="700" fill="currentColor" opacity=".7" letter-spacing="3"><textPath href="#pmc">MÃ BƯU CHÍNH · VIỆT NAM · 2025 · </textPath></text><text x="100" y="108" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="26" font-weight="700" fill="currentColor" opacity=".8">34</text></svg>`;

// ---- Bản đồ ô ----
function tileMap({ current = null, lang = 'vi' } = {}) {
  const W = 68, H = 34, G = 4;
  const cols = 4, rows = 18;
  const tiles = provinces.map((p) => {
    const [c, r, label] = TILE_LAYOUT[p.slug];
    const x = c * (W + G), y = r * (H + G);
    const cls = current ? (p.slug === current ? 'current' : 'dim') : '';
    const href = lang === 'en' ? provPathEn(p) : provPath(p);
    const title = lang === 'en' ? `${provEn(p)} — ${p.wards.length} wards/communes` : `${provLabel(p)} — ${p.wards.length} xã/phường`;
    return `<a href="${href}" class="${cls}" aria-label="${e(title)}"><title>${e(title)}</title><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="7" fill="var(--${p.region.id})"/><text x="${x + W / 2}" y="${y + H / 2 + 4}" text-anchor="middle">${e(lang === 'en' ? ascii(label) : label)}</text></a>`;
  }).join('');
  const vw = cols * (W + G) - G, vh = rows * (H + G) - G;
  return `<svg class="tilemap" viewBox="0 0 ${vw} ${vh}" role="img" aria-label="${lang === 'en' ? 'Map of 34 provinces and cities of Vietnam' : 'Bản đồ 34 tỉnh, thành phố Việt Nam'}">${tiles}</svg>
  <div class="legend">${REGIONS.map((r) => `<span><i style="background:var(--${r.id})"></i>${r.digits} · ${lang === 'en' ? r.en : r.vi}</span>`).join('')}</div>`;
}

function provinceListByRegion(lang = 'vi') {
  return REGIONS.map((r) => {
    const list = provinces.filter((p) => p.region === r);
    if (!list.length) return '';
    return `<div class="region"><h3><span class="dot" style="background:var(--${r.id})"></span>${lang === 'en' ? r.en : r.vi} <span class="muted small">· ${lang === 'en' ? 'codes start with' : 'mã bắt đầu bằng'} ${r.digits}</span></h3>
<ul class="prov-list">${list.map((p) => `<li><a href="${lang === 'en' ? provPathEn(p) : provPath(p)}">${e(lang === 'en' ? provEn(p) : provLabel(p))} <span>${p.wards.length}</span></a></li>`).join('')}</ul></div>`;
  }).join('');
}

// ---- Thẻ kết quả tĩnh ----
function wardCard(w) {
  return `<li class="card"><div class="c-top"><button type="button" class="copy-code" data-copy="${w.code}" aria-label="Sao chép mã ${w.code}">${w.code}<svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button><span class="tag t-${w.type}">${WARD_TYPE[w.type].vi}</span></div><a class="c-name" href="${wardPath(w)}">${e(wardLabel(w))}</a><span class="c-prov">${e(provLabel(w.p))}</span></li>`;
}

function wardCardEn(w) {
  return `<li class="card"><div class="c-top"><button type="button" class="copy-code" data-copy="${w.code}" aria-label="Copy code ${w.code}">${w.code}<svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button><span class="tag t-${w.type}">${WARD_TYPE[w.type].en}</span></div><a class="c-name" href="${wardPathEn(w)}" title="${e(wardLabel(w))}">${e(wardEn(w))}</a><span class="c-prov">${e(provEn(w.p))}</span></li>`;
}

// ---- Layout ----
function layout({ lang = 'vi', path, title, description, body, jsonld = [], og = '/og/default.png', headerSearch = true, current = '', scripts = [], noindex = false, alt = null }) {
  const url = SITE + path;
  const isEn = lang === 'en';
  // alt: đường dẫn trang tương ứng ở ngôn ngữ kia (nếu có) → hreflang + nút đổi ngôn ngữ
  const viPath = alt ? (isEn ? alt : path) : null;
  const alternate = alt ? [{ lang: 'vi', path: viPath }, { lang: 'en', path: isEn ? path : alt }, { lang: 'x-default', path: viPath }] : null;
  const switchHref = alt || (isEn ? '/' : '/en/');
  const nav = isEn
    ? `<a href="/en/" ${current === 'en' ? 'aria-current="page"' : ''}>Search</a><a class="hide-sm" href="/en/#provinces">Provinces</a><a class="hide-sm" href="/en/#how-to">Address format</a><a href="${switchHref}" hreflang="vi" lang="vi">Tiếng Việt</a>`
    : `<a class="hide-sm" href="/#tinh-thanh" ${current === 'provinces' ? 'aria-current="page"' : ''}>Tỉnh thành</a><a class="hide-sm" href="/chuyen-doi-hang-loat/" ${current === 'batch' ? 'aria-current="page"' : ''}>Chuyển đổi Excel</a><a class="hide-sm" href="/huong-dan-dien-form-quoc-te/" ${current === 'guide' ? 'aria-current="page"' : ''}>Form quốc tế</a><a href="${switchHref}" hreflang="en" lang="en">EN</a>`;
  const searchBox = headerSearch
    ? `<div class="top-search search">${I.searchSm}<label class="sr-only" for="hs">${isEn ? 'Search postal code' : 'Tìm mã bưu chính'}</label><input id="hs" class="field" type="search" data-combobox autocomplete="off" spellcheck="false" placeholder="${isEn ? 'Search ward, province or code…' : 'Tìm xã, phường, mã…'}"></div>`
    : '';
  const ld = jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${url}">
${alternate ? alternate.map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${SITE + a.path}">`).join('\n') : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${isEn ? 'Vietnam Postal Code' : 'Mã Bưu Chính Việt Nam'}">
<meta property="og:locale" content="${isEn ? 'en_US' : 'vi_VN'}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE + og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${e(title)}">
<meta name="twitter:description" content="${e(description)}">
<meta name="twitter:image" content="${SITE + og}">
<meta name="theme-color" content="#f7f2e8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14171e" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icons/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@600;700&display=swap&text=0123456789VN%2F%C2%B7-%20M%C3%83B%C6%AFUCH%C3%8D%C3%8AI%E1%BB%86TAK%C4%90">
<link rel="stylesheet" href="${CSS.url}">
<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');</script>
${ld}
</head>
<body>
<a class="sr-only" href="#main">${isEn ? 'Skip to content' : 'Bỏ qua, tới nội dung'}</a>
<header class="top"><div class="wrap">
<a class="brand" href="${isEn ? '/en/' : '/'}">${LOGO}<span>${isEn ? 'Vietnam Postal Code' : 'Mã Bưu Chính'}<small>${isEn ? 'ZIP codes · 34 provinces' : 'Zip code 34 tỉnh thành'}</small></span></a>
${searchBox}
<nav class="nav" aria-label="${isEn ? 'Main' : 'Chính'}">${nav}<button class="icon-btn" type="button" data-theme-toggle aria-label="${isEn ? 'Toggle dark mode' : 'Bật/tắt giao diện tối'}">${I.theme}</button></nav>
</div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
<div>
<p style="margin:0 0 6px"><b style="color:var(--ink)">${isEn ? 'Vietnam Postal Code' : 'Mã Bưu Chính Việt Nam'}</b> · ${isEn ? 'Data per Decision 2334/QĐ-BKHCN (24 Aug 2025).' : 'Dữ liệu theo Quyết định 2334/QĐ-BKHCN ngày 24/08/2025.'}</p>
<p style="margin:0">${isEn ? 'An independent lookup tool, not affiliated with VNPost. Always verify important shipments.' : 'Công cụ tra cứu độc lập, không phải trang của VNPost. Với bưu gửi quan trọng, hãy kiểm tra lại với bưu cục.'} © 2025</p>
</div>
<nav aria-label="Footer">${isEn ? `<a href="/en/">Home</a><a href="/en/#provinces">34 provinces</a><a href="/en/#how-to">Address format</a><a href="${switchHref}" hreflang="vi" lang="vi">Tiếng Việt</a>` : `<a href="/">Trang chủ</a><a href="/#tinh-thanh">34 tỉnh thành</a><a href="/#tinh-cu">Tỉnh cũ</a><a href="/chuyen-doi-hang-loat/">Chuyển đổi Excel</a><a href="/huong-dan-dien-form-quoc-te/">Điền form quốc tế</a><a href="${switchHref}" hreflang="en" lang="en">English</a>`}</nav>
</div></footer>
<script src="${JS.url}" defer></script>
${scripts.map((s) => `<script src="${s}" defer></script>`).join('\n')}
</body>
</html>
`;
}

const crumbsLd = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: SITE + it.path })),
});
const crumbsHtml = (items) => `<nav aria-label="Breadcrumb"><ol class="crumbs">${items.map((it, i) => `<li>${i === items.length - 1 ? `<span aria-current="page">${e(it.name)}</span>` : `<a href="${it.path}">${e(it.name)}</a>`}</li>`).join('')}</ol></nav>`;

// ---- Trang chủ (vi + en) ----
const FEATURED = [['ho-chi-minh', 'Bến Thành'], ['ha-noi', 'Hoàn Kiếm'], ['da-nang', 'Hải Châu'], ['an-giang', 'Phú Quốc'],
  ['ho-chi-minh', 'Sài Gòn'], ['ha-noi', 'Ba Đình'], ['can-tho', 'Ninh Kiều'], ['quang-ninh', 'Hạ Long'],
  ['khanh-hoa', 'Nha Trang'], ['lam-dong', 'Xuân Hương - Đà Lạt'], ['hai-phong', 'Hồng Bàng'], ['hue', 'Thuận Hóa']];
function homePage(lang) {
  const isEn = lang === 'en';
  const options = provinces.map((p) => `<option value="${p.slug}">${e(isEn ? provEn(p) : provLabel(p))}</option>`).join('');
  const examples = isEn
    ? ['Ben Thanh', 'Hoan Kiem', '71009', 'Phu Quoc', 'hai chau da nang']
    : ['Bến Thành', 'hoan kiem', '71009', 'Phú Quốc', 'phuong hai chau'];
  const body = `
<section class="hero"><div class="wrap">
${POSTMARK}
<span class="hero-eyebrow">${isEn ? 'Updated · Decision 2334/QĐ-BKHCN · 2025' : 'Cập nhật theo QĐ 2334/QĐ-BKHCN · 24/08/2025'}</span>
<h1>${isEn ? 'Vietnam <em>postal code</em> lookup for all 3,321 wards' : 'Tra cứu <em>mã bưu chính</em> 3.321 xã, phường mới'}</h1>
<p class="lead">${isEn ? 'Find the 5-digit ZIP code for any ward, commune or special zone across Vietnam’s 34 provinces and cities after the 2025 merger. Click a code to copy.' : 'Mã ZIP 5 số cho mọi xã, phường, đặc khu của 34 tỉnh thành sau sáp nhập. Gõ có dấu hay không dấu đều được — bấm vào mã để sao chép.'}</p>
<div class="search" role="search">
${I.search}
<label class="sr-only" for="q">${isEn ? 'Search by ward, province or postal code' : 'Tìm theo xã, phường, tỉnh hoặc mã bưu chính'}</label>
<input id="q" class="field" type="search" data-live-search autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="${isEn ? 'e.g. Ben Thanh, Hoan Kiem, 71009…' : 'Ví dụ: Bến Thành, hoan kiem, 71009…'}" aria-describedby="resultsMeta">
<span class="kbd-hint" aria-hidden="true"><kbd>/</kbd></span>
<button type="button" class="clear-btn" aria-label="${isEn ? 'Clear' : 'Xoá'}">×</button>
</div>
<div class="hero-tools">
<label class="sr-only" for="provinceSelect">${isEn ? 'Province' : 'Tỉnh/thành'}</label>
<select id="provinceSelect" class="chip"><option value="">${isEn ? 'All provinces' : 'Tất cả tỉnh/thành'}</option>${options}</select>
<button type="button" class="chip" data-locate="locResult">${I.pin}${isEn ? 'My postal code' : 'Mã bưu chính của tôi'}</button>
<span class="examples">${isEn ? 'Try:' : 'Thử:'} ${examples.map((x) => `<button type="button" data-example="${e(x)}">${e(x)}</button>`).join('')}</span>
</div>
<p id="locResult" class="notice" hidden style="max-width:760px;margin-top:12px" aria-live="polite"></p>
<p class="small muted geo-note" style="margin-top:6px;max-width:760px">${isEn ? '“My postal code” sends your approximate coordinates to OpenStreetMap Nominatim to find your ward. Nothing is stored.' : '“Mã bưu chính của tôi” gửi toạ độ gần đúng của bạn tới OpenStreetMap (Nominatim) để xác định xã/phường. Không lưu lại.'}</p>
</div></section>

<section class="wrap" aria-label="${isEn ? 'Results' : 'Kết quả'}">
<div class="results-meta"><span id="resultsMeta" aria-live="polite"></span><span class="small hide-sm">${isEn ? '<kbd>↓</kbd> to browse · <kbd>Enter</kbd> to open' : '<kbd>↓</kbd> duyệt kết quả · <kbd>Enter</kbd> mở trang'}</span></div>
<ul class="cards" id="results" data-featured="${FEATURED.map(([p, n]) => { const w = wards.find((x) => x.province === p && x.name === n); return w ? `${p}/${w.slug}` : ''; }).filter(Boolean).join('|')}"></ul>
<div class="more-row" id="moreRow" hidden><button type="button" class="btn">${isEn ? 'Show more' : 'Xem thêm'}</button></div>
<noscript><p class="notice">${isEn ? 'Search needs JavaScript. Browse by province below.' : 'Ô tìm kiếm cần JavaScript. Bạn vẫn có thể duyệt theo tỉnh ở bên dưới.'}</p></noscript>
</section>

<section class="wrap section" id="${isEn ? 'provinces' : 'tinh-thanh'}">
<h2>${isEn ? 'Browse 34 provinces & cities' : 'Mã bưu chính 34 tỉnh, thành phố'}</h2>
<div class="grid-2"><div>${tileMap({ lang })}</div><div>${provinceListByRegion(lang)}</div></div>
</section>
${isEn ? '' : `
<section class="wrap section" id="tinh-cu">
<h2>Tỉnh cũ nay thuộc tỉnh, thành nào?</h2>
<p class="muted">29 tỉnh đã hợp nhất vào tỉnh, thành khác từ 01/07/2025 (${OLD_SOURCE}). Mã bưu chính tra theo tên xã, phường mới của tỉnh, thành hiện nay.</p>
<ul class="prov-list">${oldProvinces.map((o) => `<li><a href="${oldPath(o)}">${e(o.name)} <span>→ ${e(o.to.name)}</span></a></li>`).join('')}</ul>
</section>`}

${isEn ? enGuideSection() : `
<section class="wrap section">
<h2>Công cụ hữu ích</h2>
<div class="features">
<a class="feature" href="/chuyen-doi-hang-loat/"><span class="f-ic">${I.sheet}</span><b>Thêm mã bưu chính cho file Excel</b><p>Dán danh sách hoặc tải file địa chỉ lên, nhận lại file có cột mã bưu chính. Xử lý ngay trên máy bạn.</p></a>
<a class="feature" href="/huong-dan-dien-form-quoc-te/"><span class="f-ic">${I.globe}</span><b>Điền địa chỉ trên form quốc tế</b><p>ZIP, State, City điền thế nào trên PayPal, Amazon, Apple ID khi không còn cấp quận/huyện.</p></a>
<a class="feature" href="/#tinh-thanh"><span class="f-ic">${I.map}</span><b>Duyệt theo bản đồ</b><p>Chạm vào tỉnh trên bản đồ để xem toàn bộ xã, phường và đầu mã bưu chính.</p></a>
<div class="feature"><span class="f-ic">${I.phone}</span><b>Dùng như ứng dụng, cả khi offline</b><p>Thêm trang vào màn hình chính điện thoại — dữ liệu được lưu sẵn, tra cứu không cần mạng.</p></div>
</div>
</section>
<section class="wrap section prose">
<h2>Mã bưu chính là gì?</h2>
<p>Mã bưu chính (zip code, postal code) là dãy <b>5 chữ số</b> do Bộ Khoa học và Công nghệ quy định, giúp bưu cục xác định nhanh nơi nhận thư và bưu kiện. Ngày 24/8/2025, Bộ ban hành <b>Quyết định 2334/QĐ-BKHCN</b> sửa đổi mã bưu chính quốc gia cho các xã, phường và đặc khu sau khi sắp xếp lại còn 34 tỉnh, thành phố và bỏ cấp huyện.</p>
<p>Sau sáp nhập, một tỉnh mới có thể có <b>nhiều đầu mã</b> khác nhau (ví dụ TP. Hồ Chí Minh có các đầu 71, 72, 73, 75, 78) vì vẫn giữ mã theo khu vực cũ. Vì vậy hãy tra đúng tên xã/phường mới thay vì đoán theo tỉnh.</p>
</section>
<section class="wrap section">
<h2>Câu hỏi thường gặp</h2>
${faq([
  ['Mã bưu chính Việt Nam có mấy số?', 'Mã bưu chính Việt Nam gồm 5 chữ số. Nếu bạn thấy mã 6 số, đó thường là mã cũ (trước năm 2018) và không còn dùng.'],
  ['Sau sáp nhập tỉnh, mã bưu chính có thay đổi không?', 'Có. Quyết định 2334/QĐ-BKHCN (24/08/2025) cập nhật mã cho 3.321 xã, phường, đặc khu mới. Hãy tra theo tên đơn vị mới.'],
  ['Điền mã bưu chính nào khi mua hàng quốc tế?', 'Điền mã 5 số của xã/phường nơi bạn nhận hàng. Xem thêm <a href="/huong-dan-dien-form-quoc-te/">hướng dẫn điền form quốc tế</a>.'],
  ['Dùng mã chung của tỉnh có được không?', 'Không nên. Một tỉnh có thể có nhiều đầu mã, dùng sai mã có thể làm bưu kiện bị chuyển chậm. Hãy dùng mã đúng của xã/phường.'],
])}
</section>`}
`;
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'WebSite', name: isEn ? 'Vietnam Postal Code' : 'Mã Bưu Chính Việt Nam', url: SITE + (isEn ? '/en/' : '/'), inLanguage: lang,
    potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE}${isEn ? '/en/' : '/'}?q={search_term_string}` }, 'query-input': 'required name=search_term_string' },
  }];
  return layout({
    lang, path: isEn ? '/en/' : '/', headerSearch: false, current: isEn ? 'en' : 'home', jsonld,
    title: isEn ? 'Vietnam Postal Code (ZIP Code) Lookup 2025 — 34 Provinces' : 'Tra Cứu Mã Bưu Chính Việt Nam 2025 — Zip Code 34 Tỉnh Thành Mới',
    description: isEn ? 'Look up the 5-digit Vietnam postal code (ZIP code) for all 3,321 wards and communes of the 34 provinces after the 2025 merger. How to fill Vietnamese addresses on international forms.' : 'Tra cứu mã bưu chính, zip code 5 số của 3.321 xã, phường, đặc khu thuộc 34 tỉnh thành mới theo Quyết định 2334/QĐ-BKHCN. Gõ không dấu, bấm để sao chép.',
    alt: isEn ? '/' : '/en/',
    body,
  });
}

function faq(list) {
  return list.map(([q, a]) => `<details class="faq"><summary>${q}</summary><div>${a}</div></details>`).join('');
}

function formTable(rows, lang = 'vi') {
  return `<table class="form-table"><tbody>${rows.map(([k, v, note]) => `<tr><th scope="row">${k}</th><td>${v ? `<span>${e(v)}</span><button type="button" class="mini-copy" data-copy="${e(v)}">${lang === 'en' ? 'Copy' : 'Copy'}</button>` : '<span class="muted">—</span>'}${note ? `<div class="small muted" style="font-weight:400">${note}</div>` : ''}</td></tr>`).join('')}</tbody></table>`;
}

function enGuideSection() {
  const w = wards.find((x) => x.p.slug === 'ho-chi-minh' && x.name === 'Bến Thành');
  return `<section class="wrap section prose" id="how-to">
<h2>How to write a Vietnamese address on international forms</h2>
<p>Since July 2025 Vietnam has <b>two administrative levels</b>: 34 provinces/cities and 3,321 wards (<i>phường</i>), communes (<i>xã</i>) and special zones (<i>đặc khu</i>). Districts no longer exist, so leave any “District” field empty or repeat the ward name.</p>
<div class="panel" style="margin:16px 0">${formTable([
  ['Address line 1', '123 Le Loi Street', 'House number and street'],
  ['Address line 2', wardEn(w), 'Ward / commune'],
  ['City', 'Ho Chi Minh City', 'For centrally-run cities use the city name; for provinces use the ward/commune name'],
  ['State / Province / Region', 'Ho Chi Minh', null],
  ['ZIP / Postal code', w.code, '5 digits'],
  ['Country', 'Vietnam', null],
], 'en')}</div>
<ul>
<li>Vietnamese postal codes have <b>5 digits</b>. Old 6-digit codes are obsolete.</li>
<li>Diacritics are optional on international forms: “Ben Thanh” works as well as “Bến Thành”.</li>
<li>Each ward page on this site shows a ready-to-copy version of these fields.</li>
</ul>
</section>`;
}

// ---- Trang tỉnh ----
function provincePage(p) {
  const sorted = [...p.wards].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const groups = new Map();
  for (const w of sorted) {
    const c = w.name[0].toLocaleUpperCase('vi');
    const k = c === 'Đ' ? 'Đ' : ascii(c).toUpperCase();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(w);
  }
  const keys = [...groups.keys()];
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: provLabel(p), path: provPath(p) }];
  const typeSummary = [['phuong', 'phường'], ['xa', 'xã'], ['dac-khu', 'đặc khu']].filter(([k]) => p.counts[k]).map(([k, l]) => `${p.counts[k]} ${l}`).join(', ');
  const body = `<div class="wrap">
${crumbsHtml(crumbs)}
<div class="prov-layout">
<div class="prov-main">
<h1>Mã bưu chính ${e(provFull(p))}</h1>
<section class="panel quick-answer" aria-label="Trả lời nhanh">
<p style="margin:0 0 10px"><b>${e(provFull(p))} không có một mã bưu chính (zip code) chung cho cả ${p.kind === 'thanh-pho' ? 'thành phố' : 'tỉnh'}.</b> Mỗi xã, phường có mã 5 số riêng; ở ${e(p.name)}, mã bắt đầu bằng <b class="code">${p.prefixes.join(', ')}</b>. Gõ tên xã/phường của bạn để lấy mã:</p>
<div class="filter-local search">${I.searchSm}<label class="sr-only" for="lf">Lọc trong ${e(provLabel(p))}</label><input id="lf" class="field" type="search" data-local-filter="wardGroups" data-count="lfCount" autocomplete="off" placeholder="Gõ tên xã, phường ở ${e(p.name)}…"><button type="button" class="clear-btn" aria-label="Xoá" onclick="var i=this.previousElementSibling;i.value='';i.dispatchEvent(new Event('input'))">×</button></div>
<p class="small muted" id="lfCount" aria-live="polite" style="margin:6px 0 0"></p>
</section>
<p class="lead muted">${e(provFull(p))} có <b>${p.wards.length}</b> đơn vị hành chính cấp xã (${typeSummary}), mã bưu chính từ <b class="code">${p.minCode}</b> đến <b class="code">${p.maxCode}</b>. Bấm vào mã để sao chép.</p>
${p.formerly.length ? `<p class="notice">Từ 01/07/2025, ${e(provMid(p))} gồm cả địa bàn ${joinVi(p.formerly.map((o) => `<a href="${oldPath(o)}">tỉnh ${e(o.name)}</a>`))} trước đây (${OLD_SOURCE}). Địa chỉ ở các tỉnh cũ này nay ghi <b>${e(provMid(p))}</b> và tên xã/phường mới.</p>` : ''}
<div class="stats">
<div class="stat"><b>${p.wards.length}</b><span>xã, phường, đặc khu</span></div>
<div class="stat"><b>${p.prefixes.join(' · ')}</b><span>đầu mã bưu chính</span></div>
<div class="stat"><b>${p.counts.phuong}</b><span>phường</span></div>
<div class="stat"><b>${p.counts.xa}</b><span>xã</span></div>
</div>
<nav class="letters" aria-label="Theo chữ cái">${keys.map((k) => `<a href="#chu-${encodeURIComponent(k)}">${k}</a>`).join('')}</nav>
<div id="wardGroups">
${keys.map((k) => `<h2 class="letter-h" id="chu-${e(k)}">${k}</h2><ul class="cards">${groups.get(k).map(wardCard).join('')}</ul>`).join('\n')}
</div>
</div>
<aside class="prov-aside" aria-label="Bản đồ">${tileMap({ current: p.slug })}</aside>
</div>
<h2>Tỉnh, thành phố khác</h2>
<ul class="prov-list">${provinces.filter((x) => x !== p).map((x) => `<li><a href="${provPath(x)}">${e(provLabel(x))} <span>${x.wards.length}</span></a></li>`).join('')}</ul>
</div>`;
  return layout({
    path: provPath(p), alt: provPathEn(p), current: 'provinces', body,
    og: WITH_OG ? `/og/${p.slug}.png` : '/og/default.png',
    title: p.formerly.length
      ? `Mã bưu chính ${p.name} mới sau sáp nhập (gồm ${p.formerly.map((o) => o.name).join(', ')} cũ)`
      : `Mã bưu chính ${p.name} mới nhất: ${p.wards.length} xã, phường sau sáp nhập`,
    description: `Tra mã bưu chính (zip code) 5 số của ${p.wards.length} xã, phường ${provMid(p)} theo QĐ 2334/QĐ-BKHCN, từ ${p.minCode} đến ${p.maxCode}.${p.formerly.length ? ` Từ 01/07/2025 ${provMid(p)} gồm cả tỉnh ${joinVi(p.formerly.map((o) => o.name))} cũ.` : ''} Lọc theo tên, bấm để sao chép.`,
    jsonld: [crumbsLd(crumbs), {
      '@context': 'https://schema.org', '@type': 'AdministrativeArea', name: provFull(p), alternateName: provEn(p),
      containedInPlace: { '@type': 'Country', name: 'Việt Nam' }, url: SITE + provPath(p),
    }],
  });
}

// ---- Trang tỉnh cũ (chỉ thông tin cấp tỉnh có văn bản; không liệt kê xã theo tỉnh cũ) ----
function oldProvincePage(o) {
  const to = o.to;
  const toKind = to.kind === 'thanh-pho' ? 'thành phố' : 'tỉnh';
  const members = [`${toKind} ${to.name}`, ...to.formerly.map((x) => `tỉnh ${x.name}`)];
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: 'Tỉnh cũ', path: '/#tinh-cu' }, { name: `Tỉnh ${o.name} (cũ)`, path: oldPath(o) }];
  const qa = [
    [`Tỉnh ${e(o.name)} nay thuộc ${toKind} nào?`, `Từ 01/07/2025, tỉnh ${e(o.name)} thuộc <a href="${provPath(to)}">${e(provMid(to))}</a>, theo ${OLD_SOURCE}.`],
    [`Mã bưu chính ${e(o.name)} là bao nhiêu?`, `Không còn mã bưu chính chung cho tỉnh ${e(o.name)}. Mã bưu chính hiện hành có 5 số và gắn với từng <b>xã, phường mới</b> của ${e(provMid(to))}. Hãy tra theo tên xã/phường mới bằng ô tìm kiếm ở trên hoặc trong <a href="${provPath(to)}">danh sách ${to.wards.length} xã, phường</a>. Mã 6 số trước đây không còn dùng.`],
    [`Ghi địa chỉ có cần ghi “${e(o.name)}” không?`, `Không. Ghi tên xã/phường mới và “${e(provMid(to))}”. Không ghi tỉnh cũ và không ghi quận/huyện, vì từ 01/07/2025 không còn cấp huyện.`],
    [`${e(provMid(to))} hiện gồm những tỉnh cũ nào?`, `${e(provMid(to))} được hình thành từ ${e(joinVi(members))} trước đây.`],
    ['Tôi không biết tên xã/phường mới của mình?', `Trang này không xác định xã/phường mới nào nằm trên địa bàn tỉnh ${e(o.name)} cũ. Bạn hãy hỏi UBND xã/phường nơi cư trú, xem thông báo trên Cổng thông tin điện tử của ${e(provMid(to))}, hoặc thử gõ tên cũ quen thuộc (thị trấn, phường cũ) vào ô tìm kiếm, vì nhiều xã/phường mới giữ lại tên cũ.`],
  ];
  const body = `<div class="wrap">
${crumbsHtml(crumbs)}
<div class="prose" style="max-width:780px">
<h1>Tỉnh ${e(o.name)} nay thuộc ${e(provMid(to))}</h1>
<p class="lead muted">Từ <b>01/07/2025</b>, toàn bộ tỉnh ${e(o.name)} được hợp nhất vào <b>${e(provMid(to))}</b> theo ${OLD_SOURCE}. Tên tỉnh ${e(o.name)} không còn dùng trong địa chỉ; mã bưu chính tra theo <b>tên xã, phường mới</b> của ${e(provMid(to))}.</p>
<div class="stats">
<div class="stat"><b>Tỉnh ${e(o.name)}</b><span>trước 01/07/2025</span></div>
<div class="stat"><b>${e(provFull(to))}</b><span>từ 01/07/2025</span></div>
<div class="stat"><b>${to.wards.length}</b><span>xã, phường mới của ${e(to.name)}</span></div>
</div>
<form class="panel" action="/" method="get" style="margin:20px 0">
<label for="oq"><b>Tra mã bưu chính theo tên xã, phường mới</b></label>
<div class="search" style="margin-top:10px">${I.searchSm}<input id="oq" class="field" type="search" name="q" autocomplete="off" spellcheck="false" placeholder="Ví dụ: tên xã, phường mới ở ${e(to.name)}…"><input type="hidden" name="tinh" value="${to.slug}"></div>
<p class="small muted" style="margin:8px 0 0">Kết quả chỉ trong ${e(provMid(to))}. <a href="${provPath(to)}">Hoặc xem toàn bộ ${to.wards.length} xã, phường →</a></p>
</form>
<section class="panel">
<h2 style="margin-top:0">Cách ghi địa chỉ từ 01/07/2025</h2>
<div class="envelope">Số nhà, tên đường / thôn, ấp<br><i>Tên xã/phường mới</i>, ${e(provMid(to))}<br>Mã bưu chính: <span class="z">5 số của xã/phường mới</span><br>Việt Nam</div>
<p class="small muted" style="margin:12px 0 0">Không ghi “tỉnh ${e(o.name)}”, không ghi huyện. Mã bưu chính 6 số cũ không còn dùng.</p>
</section>
<p class="notice" style="margin-top:20px"><b>Lưu ý:</b> thông tin tỉnh cũ – tỉnh mới lấy theo ${OLD_SOURCE}; mã bưu chính theo Quyết định 2334/QĐ-BKHCN. Trang này không chỉ ra xã/phường mới nào thuộc địa bàn tỉnh ${e(o.name)} cũ. Đây là công cụ tra cứu độc lập — với hồ sơ hành chính hoặc bưu gửi quan trọng, hãy đối chiếu với UBND xã/phường hoặc bưu cục.</p>
<h2>Câu hỏi thường gặp</h2>
${faq(qa)}
</div>
<h2>Các tỉnh cũ khác</h2>
<ul class="prov-list">${oldProvinces.filter((x) => x !== o).map((x) => `<li><a href="${oldPath(x)}">${e(x.name)} <span>→ ${e(x.to.name)}</span></a></li>`).join('')}</ul>
</div>`;
  return layout({
    path: oldPath(o), current: 'provinces', body,
    og: WITH_OG || existsSync(join(DIST, 'og', `${to.slug}.png`)) ? `/og/${to.slug}.png` : '/og/default.png',
    title: `${o.name} nay thuộc ${toKind} nào? Tra mã bưu chính sau sáp nhập (${to.name})`,
    description: `Từ 01/07/2025, tỉnh ${o.name} hợp nhất vào ${provMid(to)} (NQ 202/2025/QH15). Cách ghi địa chỉ mới và tra mã bưu chính 5 số theo tên xã, phường mới.`,
    jsonld: [crumbsLd(crumbs)],
  });
}

// ---- Trang xã/phường ----
function wardPage(w) {
  const p = w.p;
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: provLabel(p), path: provPath(p) }, { name: wardLabel(w), path: wardPath(w) }];
  const num = (c) => parseInt(c, 10);
  const nearby = p.wards.filter((x) => x !== w).sort((a, b) => Math.abs(num(a.code) - num(w.code)) - Math.abs(num(b.code) - num(w.code))).slice(0, 8);
  const odd = w.code.length !== 5;
  const enCity = enCityOf(w);
  const body = `<div class="wrap">
${crumbsHtml(crumbs)}
<div class="ward-head">
<div>
<h1>Mã bưu chính ${e(wardLabel(w))}, ${e(provLabel(p))}</h1>
<p class="lead muted">Mã bưu chính (zip code) của <b>${e(wardLabel(w))}</b>, ${e(provFull(p))} là <b class="code" style="color:var(--red-ink)">${w.code}</b>, theo Quyết định 2334/QĐ-BKHCN ngày 24/08/2025.</p>
${odd ? `<p class="notice">⚠ Mã này có ${w.code.length} chữ số, khác chuẩn 5 số. Đây là mã theo danh mục đang lưu hành; hãy hỏi lại bưu cục trước khi gửi bưu phẩm quan trọng.</p>` : ''}
</div>
<div class="stamp"><div class="stamp-inner">
<div class="s-label">Mã bưu chính · Zip code</div>
<div class="s-code">${w.code}</div>
<div class="actions"><button type="button" class="btn btn-primary" data-copy="${w.code}">${I.copy}Sao chép mã</button><button type="button" class="btn" data-share="Mã bưu chính ${e(wardLabel(w))}: ${w.code}">${I.share}Chia sẻ</button></div>
</div></div>
</div>

<div class="two-col" style="margin-top:28px">
<section class="panel">
<h2 style="margin-top:0">Cách ghi địa chỉ trên bì thư</h2>
<div class="envelope">Người nhận: Nguyễn Văn A<br>Số nhà, tên đường / thôn, ấp<br>${e(wardLabel(w))}, ${e(provFull(p))}<br>Mã bưu chính: <span class="z">${w.code}</span><br>Việt Nam</div>
<p class="small muted" style="margin:12px 0 0">Từ 01/07/2025 không còn cấp quận/huyện — chỉ ghi xã/phường và tỉnh/thành.</p>
<button type="button" class="mini-copy" style="margin:10px 0 0" data-copy="${e(`${wardLabel(w)}, ${provFull(p)} ${w.code}, Việt Nam`)}">Sao chép dòng địa chỉ</button>
</section>
<section class="panel">
<h2 style="margin-top:0">Điền form quốc tế <span class="muted small" lang="en">(English)</span></h2>
${formTable([
  ['Address line 2', wardEn(w)],
  ['City', enCity],
  ['State / Province', provEnState(p)],
  ['ZIP / Postal code', w.code],
  ['Country', 'Vietnam'],
])}
<p class="small muted" style="margin:10px 0 0">Address line 1 là số nhà + tên đường. <a href="/huong-dan-dien-form-quoc-te/">Xem hướng dẫn chi tiết</a>.</p>
</section>
</div>

<h2>Mã bưu chính gần ${e(wardLabel(w))}</h2>
<ul class="cards">${nearby.map(wardCard).join('')}</ul>
<p style="margin-top:16px"><a class="btn" href="${provPath(p)}">Xem tất cả ${p.wards.length} xã, phường của ${e(provLabel(p))} →</a></p>

<h2>Câu hỏi thường gặp</h2>
${faq([
  [`Mã bưu chính ${e(wardLabel(w))} là bao nhiêu?`, `Mã bưu chính của ${e(wardLabel(w))}, ${e(provFull(p))} là <b class="code">${w.code}</b>.`],
  [`Zip code của ${e(wardLabel(w))} khi đăng ký tài khoản quốc tế?`, `Điền <b class="code">${w.code}</b> vào ô ZIP/Postal code, “${e(wardEn(w))}” vào Address line 2 và “${e(provEnState(p))}” vào State/Province.`],
  [`${e(provFull(p))} có bao nhiêu xã, phường?`, `${e(provFull(p))} có ${p.wards.length} đơn vị hành chính cấp xã. <a href="${provPath(p)}">Xem danh sách đầy đủ</a>.`],
])}
</div>`;
  return layout({
    path: wardPath(w), alt: wardPathEn(w), body,
    og: WITH_OG ? `/og/${p.slug}/${w.slug}.png` : (existsSync(join(DIST, 'og', `${p.slug}.png`)) ? `/og/${p.slug}.png` : '/og/default.png'),
    title: `Mã bưu chính ${wardLabel(w)}, ${provLabel(p)}: ${w.code} — Zip code 2025`,
    description: `Mã bưu chính (zip code) ${wardLabel(w)}, ${provFull(p)} là ${w.code} theo QĐ 2334/QĐ-BKHCN. Cách ghi địa chỉ, điền form quốc tế và mã các xã, phường lân cận.`,
    jsonld: [crumbsLd(crumbs), {
      '@context': 'https://schema.org', '@type': 'Place', name: `${wardLabel(w)}, ${provFull(p)}`, url: SITE + wardPath(w),
      address: { '@type': 'PostalAddress', addressLocality: wardLabel(w), addressRegion: provFull(p), postalCode: w.code, addressCountry: 'VN' },
      containedInPlace: { '@type': 'AdministrativeArea', name: provFull(p), url: SITE + provPath(p) },
    }],
  });
}

// ---- Trang tiếng Anh: tỉnh + xã/phường (cùng dữ liệu chính thức, không thêm dữ liệu mới) ----
function provincePageEn(p) {
  const sorted = [...p.wards].sort((a, b) => ascii(a.name).localeCompare(ascii(b.name), 'en'));
  const groups = new Map();
  for (const w of sorted) {
    const k = ascii(w.name[0]).toUpperCase();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(w);
  }
  const keys = [...groups.keys()];
  const crumbs = [{ name: 'Home', path: '/en/' }, { name: provEn(p), path: provPathEn(p) }];
  const typeSummary = [['phuong', 'ward'], ['xa', 'commune'], ['dac-khu', 'special zone']].filter(([k]) => p.counts[k]).map(([k, l]) => `${p.counts[k]} ${l}${p.counts[k] > 1 ? 's' : ''}`).join(', ');
  const isCity = p.kind === 'thanh-pho';
  const body = `<div class="wrap">
${crumbsHtml(crumbs)}
<div class="prov-layout">
<div class="prov-main">
<h1>${e(provEnFull(p))} postal codes (ZIP codes)</h1>
<section class="panel quick-answer" aria-label="Quick answer">
<p style="margin:0 0 10px"><b>${e(provEnFull(p))} has no single postal code (ZIP code) for the whole ${isCity ? 'city' : 'province'}.</b> Each ward or commune has its own 5-digit code; in ${e(p.name)} codes start with <b class="code">${p.prefixes.join(', ')}</b>. Type your ward or commune name to find its code:</p>
<div class="filter-local search">${I.searchSm}<label class="sr-only" for="lf">Filter in ${e(provEn(p))}</label><input id="lf" class="field" type="search" data-local-filter="wardGroups" data-count="lfCount" autocomplete="off" placeholder="Filter ${p.wards.length} wards in ${e(provEn(p))}…"><button type="button" class="clear-btn" aria-label="Clear" onclick="var i=this.previousElementSibling;i.value='';i.dispatchEvent(new Event('input'))">×</button></div>
<p class="small muted" id="lfCount" aria-live="polite"></p>
</section>
<p class="lead muted">${e(provEnFull(p))}, Vietnam has <b>${p.wards.length}</b> wards, communes and special zones (${typeSummary}). Their 5-digit postal codes run from <b class="code">${p.minCode}</b> to <b class="code">${p.maxCode}</b>. There is no single ZIP code for the whole ${isCity ? 'city' : 'province'}: use the code of your ward or commune. Click a code to copy.</p>
${p.formerly.length ? `<p class="notice">Since 1 July 2025, ${e(provEnFull(p))} also covers the former ${p.formerly.map((o) => e(ascii(o.name))).join(', ')} province${p.formerly.length > 1 ? 's' : ''} (Resolution 202/2025/QH15). Addresses there now use <b>${e(provEnState(p))}</b> and the new ward or commune name.</p>` : ''}
<section class="panel" style="margin:16px 0">
<h2 style="margin-top:0">Filling in an international form</h2>
${formTable([
  ['Address line 1', null, 'House number and street name'],
  ['Address line 2', null, 'Your ward or commune, e.g. ' + e(wardEn(sorted[0]))],
  ['City', isCity ? provEn(p) : null, isCity ? null : 'Your ward or commune name (no district)'],
  ['State / Province', provEnState(p), null],
  ['ZIP / Postal code', null, 'The 5-digit code of your ward or commune, listed below'],
  ['Country', 'Vietnam', null],
], 'en')}
<p class="small muted" style="margin:10px 0 0">Open your ward below for a fully filled-in version. <a href="/en/#how-to">More on Vietnamese address format</a>.</p>
</section>
<div class="stats">
<div class="stat"><b>${p.wards.length}</b><span>wards, communes, special zones</span></div>
<div class="stat"><b>${p.prefixes.join(' · ')}</b><span>code prefixes</span></div>
<div class="stat"><b>${p.counts.phuong}</b><span>wards</span></div>
<div class="stat"><b>${p.counts.xa}</b><span>communes</span></div>
</div>
<nav class="letters" aria-label="By letter">${keys.map((k) => `<a href="#letter-${k}">${k}</a>`).join('')}</nav>
<div id="wardGroups">
${keys.map((k) => `<h2 class="letter-h" id="letter-${k}">${k}</h2><ul class="cards">${groups.get(k).map(wardCardEn).join('')}</ul>`).join('\n')}
</div>
</div>
<aside class="prov-aside" aria-label="Map">${tileMap({ current: p.slug, lang: 'en' })}</aside>
</div>
<h2>Other provinces and cities</h2>
<ul class="prov-list">${provinces.filter((x) => x !== p).map((x) => `<li><a href="${provPathEn(x)}">${e(provEn(x))} <span>${x.wards.length}</span></a></li>`).join('')}</ul>
</div>`;
  return layout({
    lang: 'en', path: provPathEn(p), alt: provPath(p), body,
    og: WITH_OG ? `/og/${p.slug}.png` : '/og/default.png',
    title: `${provEn(p)} ZIP Code & Postal Codes — ${p.wards.length} Wards, Vietnam 2025`,
    description: `5-digit postal codes (ZIP codes) for all ${p.wards.length} wards and communes of ${provEnFull(p)}, Vietnam (${p.minCode}–${p.maxCode}), per Decision 2334/QĐ-BKHCN. How to fill in the State, City and ZIP fields.`,
    jsonld: [crumbsLd(crumbs), {
      '@context': 'https://schema.org', '@type': 'AdministrativeArea', name: provEnFull(p), alternateName: provFull(p),
      containedInPlace: { '@type': 'Country', name: 'Vietnam' }, url: SITE + provPathEn(p), inLanguage: 'en',
    }],
  });
}

function wardPageEn(w) {
  const p = w.p;
  const crumbs = [{ name: 'Home', path: '/en/' }, { name: provEn(p), path: provPathEn(p) }, { name: wardEn(w), path: wardPathEn(w) }];
  const num = (c) => parseInt(c, 10);
  const nearby = p.wards.filter((x) => x !== w).sort((a, b) => Math.abs(num(a.code) - num(w.code)) - Math.abs(num(b.code) - num(w.code))).slice(0, 8);
  const odd = w.code.length !== 5;
  const enCity = enCityOf(w);
  const oneLine = `${wardEn(w)}, ${p.kind === 'thanh-pho' ? provEn(p) : provEnState(p)} ${w.code}, Vietnam`;
  const body = `<div class="wrap">
${crumbsHtml(crumbs)}
<div class="ward-head">
<div>
<h1>${e(wardEn(w))}, ${e(provEn(p))} ZIP code: ${w.code}</h1>
<p class="lead muted">The postal code (ZIP code) of <b>${e(wardEn(w))}</b> (<span lang="vi">${e(wardLabel(w))}</span>), ${e(provEnFull(p))}, Vietnam is <b class="code" style="color:var(--red-ink)">${w.code}</b>, per Decision 2334/QĐ-BKHCN of 24 August 2025.</p>
${odd ? `<p class="notice">⚠ This code has ${w.code.length} digits instead of the standard 5. It is the code in the current official list; check with the post office before sending anything important.</p>` : ''}
</div>
<div class="stamp"><div class="stamp-inner">
<div class="s-label">ZIP · Postal code</div>
<div class="s-code">${w.code}</div>
<div class="actions"><button type="button" class="btn btn-primary" data-copy="${w.code}">${I.copy}Copy code</button><button type="button" class="btn" data-share="${e(wardEn(w))}, ${e(provEn(p))} postal code: ${w.code}">${I.share}Share</button></div>
</div></div>
</div>

<div class="two-col" style="margin-top:28px">
<section class="panel">
<h2 style="margin-top:0">Filling in an international form</h2>
${formTable([
  ['Address line 1', null, 'House number and street name'],
  ['Address line 2', wardEn(w), null],
  ['City', enCity, null],
  ['State / Province', provEnState(p), null],
  ['ZIP / Postal code', w.code, null],
  ['Country', 'Vietnam', null],
], 'en')}
<p class="small muted" style="margin:10px 0 0">Leave any “District” field empty: Vietnam abolished districts on 1 July 2025.</p>
<button type="button" class="mini-copy" style="margin:10px 0 0" data-copy="${e(oneLine)}">Copy as one line</button>
</section>
<section class="panel">
<h2 style="margin-top:0">On an envelope <span class="muted small">(Vietnamese format)</span></h2>
<div class="envelope" lang="vi">Recipient name<br>House number, street<br>${e(wardLabel(w))}, ${e(provFull(p))}<br>Mã bưu chính: <span class="z">${w.code}</span><br>VIETNAM</div>
<p class="small muted" style="margin:12px 0 0">Diacritics are optional: “${e(wardEn(w))}, ${e(provEnState(p))}” is understood as well.</p>
</section>
</div>

<h2>Postal codes near ${e(wardEn(w))}</h2>
<ul class="cards">${nearby.map(wardCardEn).join('')}</ul>
<p style="margin-top:16px"><a class="btn" href="${provPathEn(p)}">All ${p.wards.length} wards and communes of ${e(provEn(p))} →</a></p>

<h2>FAQ</h2>
${faq([
  [`What is the ZIP code of ${e(wardEn(w))}?`, `The postal code of ${e(wardEn(w))}, ${e(provEnFull(p))}, Vietnam is <b class="code">${w.code}</b>.`],
  [`What do I enter as State and City?`, `State/Province: “${e(provEnState(p))}”. City: “${e(enCity)}”. Address line 2: “${e(wardEn(w))}”.`],
  ['Which district is it in?', 'None. Since 1 July 2025 Vietnam has only provinces/cities and wards/communes, so leave the District field empty.'],
  [`How many wards does ${e(provEn(p))} have?`, `${e(provEnFull(p))} has ${p.wards.length} wards, communes and special zones. <a href="${provPathEn(p)}">See the full list</a>.`],
])}
</div>`;
  return layout({
    lang: 'en', path: wardPathEn(w), alt: wardPath(w), body,
    og: WITH_OG ? `/og/${p.slug}/${w.slug}.png` : (existsSync(join(DIST, 'og', `${p.slug}.png`)) ? `/og/${p.slug}.png` : '/og/default.png'),
    title: `${wardEn(w)}, ${provEn(p)} ZIP Code: ${w.code} — Vietnam Postal Code`,
    description: `The ZIP code (postal code) of ${wardEn(w)}, ${provEnFull(p)}, Vietnam is ${w.code} (Decision 2334/QĐ-BKHCN). Ready-to-copy address fields for international forms.`,
    jsonld: [crumbsLd(crumbs), {
      '@context': 'https://schema.org', '@type': 'Place', name: `${wardEn(w)}, ${provEnFull(p)}`, url: SITE + wardPathEn(w),
      address: { '@type': 'PostalAddress', addressLocality: wardEn(w), addressRegion: provEnState(p), postalCode: w.code, addressCountry: 'VN' },
      containedInPlace: { '@type': 'AdministrativeArea', name: provEnFull(p), url: SITE + provPathEn(p) },
    }],
  });
}

// ---- Hướng dẫn điền form quốc tế ----
function guidePage() {
  const w1 = wards.find((x) => x.p.slug === 'ho-chi-minh' && x.name === 'Bến Thành');
  const w2 = wards.find((x) => x.p.slug === 'an-giang' && x.name === 'An Phú');
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: 'Hướng dẫn điền form quốc tế', path: '/huong-dan-dien-form-quoc-te/' }];
  const body = `<div class="wrap prose" style="max-width:820px">
${crumbsHtml(crumbs)}
<h1>Cách điền địa chỉ Việt Nam trên form quốc tế (sau sáp nhập 2025)</h1>
<p class="lead muted">ZIP code, State, City, Address line… điền thế nào trên PayPal, Amazon, Apple ID, eBay, Shopee quốc tế khi Việt Nam không còn cấp quận/huyện.</p>
<h2>Nguyên tắc chung</h2>
<ul>
<li><b>ZIP / Postal code:</b> mã bưu chính 5 số của xã/phường nơi nhận. <a href="/">Tra mã tại đây</a>.</li>
<li><b>Address line 1:</b> số nhà, tên đường (hoặc thôn, ấp, tổ dân phố).</li>
<li><b>Address line 2:</b> tên xã/phường kèm “Ward” (phường), “Commune” (xã) hoặc “Special Zone” (đặc khu).</li>
<li><b>City:</b> với 6 thành phố trực thuộc trung ương (Hà Nội, TP.HCM, Hải Phòng, Đà Nẵng, Cần Thơ, Huế) ghi tên thành phố; với tỉnh, ghi tên xã/phường.</li>
<li><b>State / Province / Region:</b> tên tỉnh, thành phố.</li>
<li><b>District / County:</b> nếu bắt buộc, ghi lại tên xã/phường. Từ 01/07/2025 không còn cấp huyện.</li>
<li>Viết <b>không dấu</b> nếu form không nhận tiếng Việt: “Ben Thanh” thay cho “Bến Thành”.</li>
</ul>
<h2>Ví dụ 1: Thành phố trực thuộc trung ương</h2>
<div class="panel">${formTable([
  ['Address line 1', '123 Le Loi Street'],
  ['Address line 2', wardEn(w1)],
  ['City', 'Ho Chi Minh City'],
  ['State / Province', 'Ho Chi Minh'],
  ['ZIP / Postal code', w1.code],
  ['Country', 'Vietnam'],
])}</div>
<h2>Ví dụ 2: Tỉnh</h2>
<div class="panel">${formTable([
  ['Address line 1', 'Ap Phu Hiep'],
  ['Address line 2', wardEn(w2)],
  ['City', ascii(w2.name)],
  ['State / Province', ascii(w2.p.name)],
  ['ZIP / Postal code', w2.code],
  ['Country', 'Vietnam'],
])}</div>
<h2>Một số trang phổ biến</h2>
<ul>
<li><b>PayPal:</b> ô “City” và “State” bắt buộc — làm như ví dụ trên. ZIP 5 số.</li>
<li><b>Apple ID / App Store:</b> chọn quốc gia Việt Nam; ô “Thành phố” ghi tỉnh/thành, “Mã bưu chính” 5 số.</li>
<li><b>Amazon:</b> “State/Province/Region” ghi tỉnh/thành; “Zip Code” 5 số; số điện thoại có mã +84.</li>
<li><b>Google, Facebook, Airbnb:</b> chỉ cần mã 5 số và tên tỉnh/thành đúng.</li>
</ul>
<p class="notice">Mỗi <a href="/#tinh-thanh">trang xã/phường</a> trên trang này đều có sẵn bảng “Điền form quốc tế” — bấm Copy từng ô để dán.</p>
${faq([
  ['Form bắt chọn State nhưng không có tỉnh mới?', 'Một số trang chưa cập nhật danh sách 34 tỉnh. Hãy chọn tỉnh cũ gần nhất nơi bạn ở (trước sáp nhập) — mã ZIP 5 số mới là thông tin quan trọng nhất để giao hàng.'],
  ['ZIP code Việt Nam có phải là 700000?', 'Không. 700000 là mã 6 số cũ của TP.HCM, đã ngừng dùng từ năm 2018. Mã hiện hành có 5 số và khác nhau cho từng xã/phường.'],
])}
</div>`;
  return layout({
    path: '/huong-dan-dien-form-quoc-te/', current: 'guide', body,
    title: 'Cách điền địa chỉ, zip code Việt Nam trên form quốc tế (2025)',
    description: 'Hướng dẫn điền Address, City, State, ZIP code Việt Nam trên PayPal, Amazon, Apple ID sau sáp nhập 2025, khi không còn cấp quận/huyện. Có ví dụ cụ thể.',
    jsonld: [crumbsLd(crumbs)],
  });
}

// ---- Chuyển đổi hàng loạt ----
function batchPage() {
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: 'Chuyển đổi Excel hàng loạt', path: '/chuyen-doi-hang-loat/' }];
  const body = `<div class="wrap">
${crumbsHtml(crumbs)}
<h1>Thêm mã bưu chính cho danh sách địa chỉ</h1>
<p class="lead muted" style="max-width:760px">Tải lên file Excel/CSV hoặc dán danh sách địa chỉ. Công cụ tự nhận xã/phường và tỉnh/thành mới, rồi thêm cột mã bưu chính. <b>Dữ liệu được xử lý ngay trên trình duyệt, không gửi lên máy chủ.</b></p>
<div class="tabs" role="tablist">
<button type="button" class="chip" role="tab" aria-selected="true" aria-controls="tabFile" id="tFile">Tải file Excel / CSV</button>
<button type="button" class="chip" role="tab" aria-selected="false" aria-controls="tabPaste" id="tPaste">Dán danh sách</button>
</div>
<div id="tabFile" role="tabpanel" aria-labelledby="tFile">
<label class="drop" id="drop"><input type="file" id="file" accept=".xlsx,.xls,.csv,.ods,.txt" hidden>
<b>Kéo thả file vào đây</b> hoặc <span style="color:var(--blue);text-decoration:underline">chọn file</span><br><span class="small muted">.xlsx, .xls, .csv, .ods — mỗi dòng một địa chỉ</span></label>
</div>
<div id="tabPaste" role="tabpanel" aria-labelledby="tPaste" hidden>
<label class="sr-only" for="paste">Danh sách địa chỉ</label>
<textarea id="paste" class="ta" placeholder="Mỗi dòng một địa chỉ, ví dụ:&#10;12 Lê Lợi, P. Bến Thành, TP. Hồ Chí Minh&#10;Ấp Phú Hiệp, xã An Phú, An Giang&#10;Số 5 Tràng Tiền, Phường Hoàn Kiếm, Hà Nội"></textarea>
<div class="row-flex" style="margin-top:10px"><button type="button" class="btn btn-primary" id="runPaste">Tìm mã bưu chính</button></div>
</div>
<div id="colPick" class="row-flex" hidden style="margin-top:16px"><label for="col"><b>Cột chứa địa chỉ:</b></label><select id="col" class="chip"></select><span class="small muted" id="sheetInfo"></span></div>
<div id="out" hidden style="margin-top:20px">
<div class="stats" id="sum"></div>
<div class="row-flex" style="margin-bottom:12px"><button type="button" class="btn btn-primary" id="dlXlsx">Tải về Excel (.xlsx)</button><button type="button" class="btn" id="dlCsv">Tải về CSV</button><span class="small muted">Các cột mới được tô vàng.</span></div>
<div class="table-wrap"><table class="data-table" id="tbl"></table></div>
<p class="small muted" id="moreRows"></p>
</div>
<h2>Công cụ hoạt động thế nào?</h2>
<div class="prose">
<ul>
<li>Nhận diện tỉnh/thành ở cuối địa chỉ (chấp nhận viết tắt như “TP.HCM”, “HN”), rồi tìm tên xã/phường thuộc tỉnh đó.</li>
<li>Có tiền tố “P.”, “Phường”, “X.”, “Xã” thì độ chính xác cao hơn.</li>
<li>Độ tin cậy: <span class="conf high">Cao</span> có cả tỉnh và xã/phường; <span class="conf mid">Trung bình</span> thiếu tỉnh hoặc thiếu tiền tố; <span class="conf low">Thấp</span> có nhiều khả năng — cần kiểm tra lại.</li>
<li>Công cụ dùng tên xã/phường <b>mới</b> (sau 01/07/2025). Địa chỉ ghi theo quận/huyện cũ có thể không nhận diện được.</li>
</ul>
</div>
</div>`;
  return layout({
    path: '/chuyen-doi-hang-loat/', current: 'batch', body, scripts: [BATCH_JS.url],
    title: 'Thêm mã bưu chính hàng loạt cho file Excel địa chỉ — Miễn phí',
    description: 'Tải file Excel/CSV hoặc dán danh sách địa chỉ, tự động thêm cột mã bưu chính, xã/phường, tỉnh/thành mới sau sáp nhập. Xử lý trên trình duyệt, không tải dữ liệu lên máy chủ.',
    jsonld: [crumbsLd(crumbs), { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Chuyển đổi mã bưu chính hàng loạt', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' }, url: SITE + '/chuyen-doi-hang-loat/' }],
  });
}

function notFoundPage() {
  return layout({
    path: '/404.html', noindex: true,
    title: 'Không tìm thấy trang — Mã Bưu Chính',
    description: 'Trang không tồn tại.',
    body: `<div class="wrap" style="padding:60px 16px;text-align:center"><div class="stamp" style="display:inline-block;margin-bottom:24px"><div class="stamp-inner"><div class="s-label">Không tìm thấy</div><div class="s-code">404</div></div></div><h1>Bưu phẩm này đi lạc rồi</h1><p class="muted">Trang bạn tìm không tồn tại. Hãy tìm mã bưu chính ở ô phía trên, hoặc <a href="/">về trang chủ</a>.</p></div>`,
  });
}

// ================= BUILD =================
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'assets'), { recursive: true });
for (const a of [CSS, JS, BATCH_JS]) writeFileSync(join(DIST, 'assets', a.name), a.src);

// Dữ liệu tìm kiếm rút gọn
const TYPE_IDX = { xa: 0, phuong: 1, 'dac-khu': 2 };
const pIndex = Object.fromEntries(provinces.map((p, i) => [p.slug, i]));
const search = { v: BUILD_DATE, p: provinces.map((p) => [p.slug, p.name, p.kind]),
  o: oldProvinces.map((o) => [o.name, pIndex[o.into], o.slug, ...(o.aliases || [])]), w:wards.map((w) => [pIndex[w.province], TYPE_IDX[w.type], w.name, w.code, w.slug]) };
const searchJson = JSON.stringify(search);
const DATA_HASH = createHash('sha1').update(searchJson).digest('hex').slice(0, 8);
write('/data/search.json', searchJson);

// Ảnh chia sẻ + icon
const og = await import('./og.mjs');
await og.renderIcons(DIST);
await og.renderDefault(DIST);
await og.renderProvinces(DIST, provinces);
if (WITH_OG) await og.renderWards(DIST, wards);

page('/', homePage('vi'), { priority: 1 });
page('/en/', homePage('en'), { priority: 0.8 });
page('/huong-dan-dien-form-quoc-te/', guidePage(), { priority: 0.7 });
page('/chuyen-doi-hang-loat/', batchPage(), { priority: 0.7 });
for (const p of provinces) page(provPath(p), provincePage(p), { priority: 0.8 });
for (const w of wards) page(wardPath(w), wardPage(w), { priority: 0.6 });
for (const p of provinces) page(provPathEn(p), provincePageEn(p), { priority: 0.7 });
for (const w of wards) page(wardPathEn(w), wardPageEn(w), { priority: 0.5 });
for (const o of oldProvinces) page(oldPath(o), oldProvincePage(o), { priority: 0.6 });
write('/404.html', notFoundPage());

// sitemap, robots, manifest, service worker, CNAME
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((s) => `<url><loc>${s.loc}</loc><lastmod>${BUILD_DATE}</lastmod><priority>${s.priority}</priority></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(join(DIST, 'manifest.webmanifest'), JSON.stringify({
  name: 'Mã Bưu Chính Việt Nam', short_name: 'Mã Bưu Chính', description: 'Tra cứu mã bưu chính 3.321 xã, phường của 34 tỉnh thành — dùng được offline.',
  start_url: '/?utm_source=pwa', scope: '/', display: 'standalone', background_color: '#f7f2e8', theme_color: '#c8372d', lang: 'vi',
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  shortcuts: [{ name: 'Chuyển đổi Excel', url: '/chuyen-doi-hang-loat/' }],
}, null, 2));
const sw = readFileSync(join(ROOT, 'src', 'sw.js'), 'utf8')
  .replace("'__VERSION__'", JSON.stringify(`${CSS.hash}-${JS.hash}-${BATCH_JS.hash}-${DATA_HASH}`))
  .replace('= __PRECACHE__;', '= ' + JSON.stringify(['/', '/en/', '/data/search.json', CSS.url, JS.url, '/manifest.webmanifest', '/icons/icon-192.png', '/icons/favicon.svg']) + ';');
writeFileSync(join(DIST, 'sw.js'), sw);
copyFileSync(join(ROOT, 'CNAME'), join(DIST, 'CNAME'));
writeFileSync(join(DIST, '.nojekyll'), '');

console.log(`✓ Đã build ${pageCount} trang vào dist/ (${provinces.length} tỉnh, ${wards.length} xã/phường)${WITH_OG ? ', kèm ảnh chia sẻ cho từng xã' : ''}.`);
