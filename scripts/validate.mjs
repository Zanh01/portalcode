// Kiểm tra data/postal.json trước khi build. Thoát với mã lỗi 1 nếu có lỗi.
// Chạy: npm run validate
import { loadData, assignWardSlugs, WARD_TYPE, PROVINCE_KIND } from './lib.mjs';

// Ngoại lệ đã biết, đã đối chiếu và chấp nhận giữ nguyên (ghi rõ lý do).
const KNOWN_EXCEPTIONS = {
  // Bản danh mục đang lưu hành ghi 6 chữ số; chưa xác minh được mã đúng.
  'phu-tho/Tam Dương Bắc': 'Mã 6 chữ số theo nguồn, cần đối chiếu danh bạ chính thức của VNPost',
};

const data = loadData();
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);

const provinceSlugs = new Set();
for (const p of data.provinces) {
  if (!p.slug || !p.name) err(`Tỉnh thiếu slug/name: ${JSON.stringify(p)}`);
  if (!PROVINCE_KIND[p.kind]) err(`Tỉnh ${p.name}: kind không hợp lệ "${p.kind}"`);
  if (provinceSlugs.has(p.slug)) err(`Trùng slug tỉnh: ${p.slug}`);
  provinceSlugs.add(p.slug);
}
if (data.provinces.length !== 34) err(`Cần 34 tỉnh/thành, đang có ${data.provinces.length}`);

const codes = new Map();
const names = new Map();
for (const [i, w] of data.wards.entries()) {
  const where = `wards[${i}] ${w.province}/${w.name}`;
  if (typeof w.code !== 'string') err(`${where}: mã phải là chuỗi (đang là ${typeof w.code}) — Excel có thể đã làm mất số 0 đầu`);
  if (!provinceSlugs.has(w.province)) err(`${where}: tỉnh "${w.province}" không có trong danh sách`);
  if (!WARD_TYPE[w.type]) err(`${where}: type không hợp lệ "${w.type}"`);
  if (!w.name || /#(VALUE|REF|N\/A|NAME)|^\s|\s$|\s{2}/.test(w.name)) err(`${where}: tên không hợp lệ "${w.name}"`);
  if (w.name !== w.name.normalize('NFC') ) err(`${where}: tên chưa chuẩn hoá Unicode NFC`);
  const ex = KNOWN_EXCEPTIONS[`${w.province}/${w.name}`];
  if (!/^\d{5}$/.test(String(w.code))) {
    if (ex) warnings.push(`${where}: mã "${w.code}" — ${ex}`);
    else err(`${where}: mã "${w.code}" không đủ 5 chữ số`);
  }
  if (codes.has(w.code)) err(`${where}: trùng mã ${w.code} với ${codes.get(w.code)}`);
  codes.set(w.code, where);
  const nk = `${w.province}/${w.type}/${w.name}`;
  if (names.has(nk)) err(`${where}: trùng tên trong cùng tỉnh`);
  names.set(nk, true);
}

assignWardSlugs(data.wards);
const slugs = new Set();
for (const w of data.wards) {
  const k = `${w.province}/${w.slug}`;
  if (slugs.has(k)) err(`Trùng đường dẫn trang: /${k}/`);
  slugs.add(k);
}

for (const w of warnings) console.warn('⚠ ', w);
if (errors.length) {
  for (const e of errors) console.error('✗ ', e);
  console.error(`\n${errors.length} lỗi dữ liệu. Sửa data/postal.json rồi chạy lại.`);
  process.exit(1);
}
console.log(`✓ Dữ liệu hợp lệ: ${data.provinces.length} tỉnh/thành, ${data.wards.length} xã/phường/đặc khu.`);
