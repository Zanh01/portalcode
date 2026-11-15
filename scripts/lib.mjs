// Hàm dùng chung cho validate.mjs và build.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadData() {
  return JSON.parse(readFileSync(join(ROOT, 'data', 'postal.json'), 'utf8'));
}

/** Bỏ dấu tiếng Việt, chữ thường. Giữ nguyên độ dài chuỗi NFC. */
export function fold(str) {
  return [...str.normalize('NFC')]
    .map((ch) => ch.normalize('NFD').replace(/[̀-ͯ]/g, ''))
    .join('')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function slugify(str) {
  return fold(str).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const WARD_TYPE = {
  xa: { vi: 'Xã', short: 'X.', en: 'Commune' },
  phuong: { vi: 'Phường', short: 'P.', en: 'Ward' },
  'dac-khu': { vi: 'Đặc khu', short: 'ĐK.', en: 'Special zone' },
};

export const PROVINCE_KIND = {
  tinh: { vi: 'Tỉnh', en: 'Province' },
  'thanh-pho': { vi: 'Thành phố', en: 'City' },
};

export function wardFullName(w) {
  return `${WARD_TYPE[w.type].vi} ${w.name}`;
}

export function provinceFullName(p) {
  return `${PROVINCE_KIND[p.kind].vi} ${p.name}`;
}

/**
 * Gán slug cho từng xã/phường. Nếu hai đơn vị cùng tỉnh trùng slug
 * (vd "Tân Thành" / "Tân Thạnh") thì thêm mã bưu chính vào cuối để phân biệt.
 */
export function assignWardSlugs(wards) {
  const groups = new Map();
  for (const w of wards) {
    const key = `${w.province}/${slugify(wardFullName(w))}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  for (const [key, list] of groups) {
    const base = key.split('/')[1];
    for (const w of list) w.slug = list.length > 1 ? `${base}-${w.code}` : base;
  }
  return wards;
}

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
