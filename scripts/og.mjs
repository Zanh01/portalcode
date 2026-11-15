// Sinh ảnh chia sẻ (og:image 1200×630) và icon PWA bằng resvg.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import { escapeHtml as e, WARD_TYPE } from './lib.mjs';

const require = createRequire(import.meta.url);
const fontDir = (pkg) => dirname(require.resolve(`${pkg}/package.json`));
const BVP = fontDir('@expo-google-fonts/be-vietnam-pro');
const PLEX = fontDir('@expo-google-fonts/ibm-plex-mono');
const FONT_FILES = [
  join(BVP, 'BeVietnamPro_500Medium.ttf'),
  join(BVP, 'BeVietnamPro_700Bold.ttf'),
  join(BVP, 'BeVietnamPro_800ExtraBold.ttf'),
  join(PLEX, 'IBMPlexMono_600SemiBold.ttf'),
  join(PLEX, 'IBMPlexMono_700Bold.ttf'),
];

const C = { paper: '#f7f2e8', paper2: '#efe7d7', ink: '#1b2230', ink2: '#4a5263', ink3: '#7b8292', red: '#c8372d', redInk: '#a72a21', line: '#e2d9c6' };

function render(svg, width) {
  const r = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'Be Vietnam Pro' },
  });
  return r.render().asPng();
}
function out(dist, path, buf) {
  const f = join(dist, path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, buf);
}

// Ngắt dòng ước lượng theo độ rộng ký tự
function wrap(text, maxWidth, size, maxLines = 2) {
  const cw = size * 0.56;
  // Giữ dấu gạch nối cùng dòng với từ đứng trước ("Văn Miếu - Quốc Tử Giám")
  const words = text.replace(/ - /g, ' - ').split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length * cw > maxWidth && cur) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] += '…'; }
  return lines;
}

function perforatedStamp(x, y, w, h, bg) {
  const r = 9, step = 26;
  let holes = '';
  for (let i = x + step / 2; i < x + w; i += step) holes += `<circle cx="${i}" cy="${y}" r="${r}" fill="${bg}"/><circle cx="${i}" cy="${y + h}" r="${r}" fill="${bg}"/>`;
  for (let j = y + step / 2; j < y + h; j += step) holes += `<circle cx="${x}" cy="${j}" r="${r}" fill="${bg}"/><circle cx="${x + w}" cy="${j}" r="${r}" fill="${bg}"/>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fffdf8"/>${holes}`;
}

function waves(x, y, color) {
  let d = '';
  for (let k = 0; k < 4; k++) {
    const yy = y + k * 26;
    d += `M${x} ${yy} q30 -14 60 0 t60 0 t60 0 t60 0 t60 0 `;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="4" opacity=".22"/>`;
}

function ogSvg({ eyebrow, title, subtitle, code, codeLabel = 'MÃ BƯU CHÍNH' }) {
  const size = title.length > 30 ? 58 : 68;
  const lines = wrap(title, 640, size, 3);
  const titleSvg = lines.map((l, i) => `<tspan x="70" dy="${i === 0 ? 0 : size * 1.14}">${e(l)}</tspan>`).join('');
  const subY = 250 + (lines.length - 1) * size * 1.14 + 70;
  // Ô tem rộng ~280px; ký tự mono rộng ~0.6em + letter-spacing
  const codeSize = Math.min(124, Math.floor(270 / code.length / 0.62));
  const sub = wrap(subtitle, 650, 34 * 0.92, 1)[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${C.paper}"/>
<rect x="0" y="0" width="1200" height="14" fill="${C.red}"/>
${waves(820, 70, C.red)}
<text x="70" y="120" font-family="Be Vietnam Pro" font-weight="800" font-size="26" letter-spacing="4" fill="${C.redInk}">${e(eyebrow)}</text>
<text x="70" y="250" font-family="Be Vietnam Pro" font-weight="800" font-size="${size}" fill="${C.ink}">${titleSvg}</text>
<text x="70" y="${subY}" font-family="Be Vietnam Pro" font-weight="500" font-size="34" fill="${C.ink2}">${e(sub)}</text>
${perforatedStamp(770, 170, 360, 290, C.paper)}
<rect x="796" y="196" width="308" height="238" rx="6" fill="none" stroke="${C.red}" stroke-width="4"/>
<text x="950" y="252" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="800" font-size="20" letter-spacing="4" fill="${C.redInk}">${e(codeLabel)}</text>
<text x="950" y="${330 + codeSize * 0.18}" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="${codeSize}" letter-spacing="6" fill="${C.ink}">${e(code)}</text>
<text x="950" y="410" text-anchor="middle" font-family="Be Vietnam Pro" font-weight="700" font-size="18" letter-spacing="3" fill="${C.ink3}">VIỆT NAM · ZIP CODE</text>
<line x1="70" y1="540" x2="1130" y2="540" stroke="${C.line}" stroke-width="2"/>
<text x="70" y="585" font-family="Be Vietnam Pro" font-weight="800" font-size="28" fill="${C.ink}">mabuuchinh.org</text>
<text x="1130" y="585" text-anchor="end" font-family="Be Vietnam Pro" font-weight="500" font-size="22" fill="${C.ink3}">Theo QĐ 2334/QĐ-BKHCN · 24/08/2025</text>
</svg>`;
}

function iconSvg({ maskable = false } = {}) {
  // Con tem đỏ, viền răng cưa, chữ "VN"
  if (maskable) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="${C.red}"/><rect x="128" y="128" width="256" height="256" rx="10" fill="none" stroke="#fff" stroke-width="14"/><text x="256" y="292" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="104" fill="#fff">VN</text></svg>`;
  }
  let holes = '';
  for (let i = 0; i < 8; i++) {
    const p = 32 + i * 64;
    holes += `<circle cx="${p}" cy="0" r="18"/><circle cx="${p}" cy="512" r="18"/><circle cx="0" cy="${p}" r="18"/><circle cx="512" cy="${p}" r="18"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><mask id="m"><rect width="512" height="512" fill="#fff"/><g fill="#000">${holes}</g></mask></defs><rect width="512" height="512" rx="20" fill="${C.red}" mask="url(#m)"/><rect x="72" y="72" width="368" height="368" rx="14" fill="none" stroke="#fff" stroke-width="20"/><text x="256" y="314" text-anchor="middle" font-family="IBM Plex Mono" font-weight="700" font-size="150" fill="#fff">VN</text></svg>`;
}

export async function renderIcons(dist) {
  const svg = iconSvg();
  out(dist, 'icons/favicon.svg', Buffer.from(svg.replace('font-family="IBM Plex Mono"', 'font-family="IBM Plex Mono, ui-monospace, monospace"')));
  for (const s of [32, 192, 512]) out(dist, `icons/icon-${s}.png`, render(svg, s));
  out(dist, 'icons/apple-touch-icon.png', render(iconSvg({ maskable: true }), 180));
  out(dist, 'icons/maskable-512.png', render(iconSvg({ maskable: true }), 512));
}

export async function renderDefault(dist) {
  out(dist, 'og/default.png', render(ogSvg({ eyebrow: 'TRA CỨU MÃ BƯU CHÍNH', title: '3.321 xã, phường mới của 34 tỉnh thành', subtitle: 'Zip code Việt Nam cập nhật sau sáp nhập', code: '5 SỐ', codeLabel: 'ZIP CODE' }), 1200));
}

export async function renderProvinces(dist, provinces) {
  for (const p of provinces) {
    const name = (p.kind === 'thanh-pho' ? 'Thành phố ' : 'Tỉnh ') + p.name;
    out(dist, `og/${p.slug}.png`, render(ogSvg({
      eyebrow: 'MÃ BƯU CHÍNH', title: name, subtitle: `Đầu mã: ${p.prefixes.join(', ')}`,
      code: String(p.wards.length), codeLabel: 'XÃ, PHƯỜNG',
    }), 1200));
  }
}

export async function renderWards(dist, wards) {
  const t0 = Date.now();
  let n = 0;
  for (const w of wards) {
    const prov = (w.p.kind === 'thanh-pho' ? 'Thành phố ' : 'Tỉnh ') + w.p.name;
    out(dist, `og/${w.p.slug}/${w.slug}.png`, render(ogSvg({
      eyebrow: 'MÃ BƯU CHÍNH', title: `${WARD_TYPE[w.type].vi} ${w.name}`, subtitle: prov, code: w.code,
    }), 1200));
    if (++n % 500 === 0) console.log(`  ảnh chia sẻ: ${n}/${wards.length} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
}
