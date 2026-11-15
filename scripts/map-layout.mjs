// Bản đồ ô (tile map) 34 tỉnh/thành — vị trí [cột, hàng] gần đúng theo địa lý.
// Nhãn ngắn để vừa ô.
export const TILE_LAYOUT = {
  'lai-chau': [0, 0, 'Lai Châu'], 'lao-cai': [1, 0, 'Lào Cai'], 'tuyen-quang': [2, 0, 'Tuyên Quang'], 'cao-bang': [3, 0, 'Cao Bằng'],
  'dien-bien': [0, 1, 'Điện Biên'], 'phu-tho': [1, 1, 'Phú Thọ'], 'thai-nguyen': [2, 1, 'Thái Nguyên'], 'lang-son': [3, 1, 'Lạng Sơn'],
  'son-la': [0, 2, 'Sơn La'], 'ha-noi': [1, 2, 'Hà Nội'], 'bac-ninh': [2, 2, 'Bắc Ninh'], 'quang-ninh': [3, 2, 'Quảng Ninh'],
  'ninh-binh': [1, 3, 'Ninh Bình'], 'hung-yen': [2, 3, 'Hưng Yên'], 'hai-phong': [3, 3, 'Hải Phòng'],
  'thanh-hoa': [1, 4, 'Thanh Hóa'],
  'nghe-an': [1, 5, 'Nghệ An'],
  'ha-tinh': [2, 6, 'Hà Tĩnh'],
  'quang-tri': [2, 7, 'Quảng Trị'],
  'hue': [2, 8, 'Huế'],
  'da-nang': [3, 9, 'Đà Nẵng'],
  'quang-ngai': [3, 10, 'Quảng Ngãi'],
  'gia-lai': [3, 11, 'Gia Lai'],
  'dak-lak': [3, 12, 'Đắk Lắk'],
  'lam-dong': [2, 13, 'Lâm Đồng'], 'khanh-hoa': [3, 13, 'Khánh Hòa'],
  'tay-ninh': [1, 14, 'Tây Ninh'], 'dong-nai': [2, 14, 'Đồng Nai'],
  'an-giang': [0, 15, 'An Giang'], 'dong-thap': [1, 15, 'Đồng Tháp'], 'ho-chi-minh': [2, 15, 'TP.HCM'],
  'can-tho': [0, 16, 'Cần Thơ'], 'vinh-long': [1, 16, 'Vĩnh Long'],
  'ca-mau': [0, 17, 'Cà Mau'],
};

// Nhóm theo chữ số đầu của mã bưu chính
export const REGIONS = [
  { id: 'r1', digits: '0–1', vi: 'Đồng bằng sông Hồng', en: 'Red River Delta', match: ['0', '1'] },
  { id: 'r2', digits: '2–3', vi: 'Trung du & miền núi phía Bắc', en: 'Northern Midlands & Mountains', match: ['2', '3'] },
  { id: 'r3', digits: '4', vi: 'Bắc Trung Bộ', en: 'North Central Coast', match: ['4'] },
  { id: 'r4', digits: '5–6', vi: 'Duyên hải miền Trung & Tây Nguyên', en: 'South Central Coast & Highlands', match: ['5', '6'] },
  { id: 'r5', digits: '7', vi: 'Đông Nam Bộ', en: 'Southeast', match: ['7'] },
  { id: 'r6', digits: '8–9', vi: 'Đồng bằng sông Cửu Long', en: 'Mekong Delta', match: ['8', '9'] },
];
