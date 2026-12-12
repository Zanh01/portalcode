# Mã Bưu Chính Việt Nam — mabuuchinh.org

Tra cứu mã bưu chính (zip code) của 3.321 xã, phường, đặc khu thuộc 34 tỉnh thành, theo Quyết định 2334/QĐ-BKHCN (24/08/2025).

Đây là site tĩnh: script `scripts/build.mjs` sinh ra mỗi tỉnh và mỗi xã/phường một trang riêng để Google index. Kết quả build nằm trong `dist/`, và GitHub Actions tự deploy lên GitHub Pages.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `data/postal.json` | **Nguồn dữ liệu duy nhất.** Mỗi dòng là một xã/phường. Mã bưu chính luôn là chuỗi (`"04344"`) |
| `data/old-provinces.json` | 29 tỉnh cũ → tỉnh mới theo Nghị quyết 202/2025/QH15. Chỉ thông tin cấp tỉnh; site **không** suy ra xã/phường nào thuộc tỉnh cũ |
| `scripts/validate.mjs` | Kiểm tra dữ liệu: mã đủ 5 số, không có `#VALUE!`, không trùng mã/tên, Unicode NFC… |
| `scripts/build.mjs` | Sinh trang chủ (vi/en), 34 trang tỉnh, 3.321 trang xã, hướng dẫn, công cụ Excel, sitemap, PWA |
| `scripts/og.mjs` | Sinh ảnh chia sẻ 1200×630 và icon bằng resvg |
| `src/` | CSS, JS phía trình duyệt (`app.js` tìm kiếm, `batch.js` chuyển đổi Excel) và service worker |

## Chạy trên máy

```bash
npm install
npm run dev        # validate + build + chạy http://localhost:4173
npm run build:full # build kèm ảnh chia sẻ cho từng xã (~5 phút)
```

## Cập nhật dữ liệu

1. Sửa `data/postal.json`. Nếu xuất từ Excel, **để cột mã ở dạng Text** để không mất số 0 đầu.
2. Chạy `npm run validate`. Lệnh báo lỗi cụ thể từng dòng nếu dữ liệu sai.
3. Commit và push lên `main`. CI sẽ kiểm tra dữ liệu, build rồi deploy.

## Deploy (thiết lập một lần)

Trên GitHub, vào **Settings → Pages → Build and deployment → Source** và chọn **GitHub Actions**. Tên miền `mabuuchinh.org` được giữ qua file `CNAME`.

## Ghi chú

- Mã của *Xã Tam Dương Bắc (Phú Thọ)* trong danh mục đang là `152213` (6 chữ số). Mã này được giữ nguyên, có cảnh báo trên trang, và cần đối chiếu với danh bạ chính thức của VNPost.
- Nút "Mã bưu chính của tôi" gửi toạ độ gần đúng của người dùng tới OpenStreetMap Nominatim, chỉ khi người dùng bấm nút.
- Công cụ chuyển đổi Excel chạy hoàn toàn trên trình duyệt. Thư viện SheetJS chỉ được tải từ cdn.sheetjs.com khi cần.
