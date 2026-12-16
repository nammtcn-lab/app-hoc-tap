# Kế hoạch bản bấm thử app học & dạy (luồng 1 + 2) — chờ Nam duyệt

Làm theo luật luồng gọn: kế hoạch → Nam duyệt → code từng bước, commit mỗi bước, tự kiểm thử rồi mới báo.

## Sản phẩm
- 1 file `hoc/index.html` trong kho `nammtcn-lab/nammtcn-lab.github.io` → mở ở `hocnghenoithat.vn/hoc/`.
- Dữ liệu mẫu: Bazis Mebelshik, WoodSoft Optimizers, SketchUp 5D+. Lưu tạm localStorage (ảnh/ghi âm giữ trong máy, chưa sao lưu).
- Không dùng bản nháp cũ `index.html` làm gốc.

## 6 bước (mỗi bước 1 commit) · ai làm
1. Khung app + dữ liệu mẫu + phong cách (viên thuốc nổi, nền chấm #eceef1, xanh #2563eb; điện thoại thanh trên cùng, iPad thanh dọc phải) — Sonnet
2. Luồng 1: trang chủ thẻ khoá, Học tiếp, tìm trong mọi khoá, thẻ Tạo khoá (tên · màu · trống / mẫu / chép), lộ trình chặng–bước, giữ kéo đổi thứ tự, nút Bước mới — Sonnet
3. Bản đồ liên đới: ô bước theo trạng thái, mũi tên liền xanh / đứt cam, nối sang khoá khác, chạm ô mở luồng 2 — Opus
4. Luồng 2 lõi: Dàn ý ⇄ Sơ đồ cùng dữ liệu (Enter ý mới, Tab lùi vào), ý cùng cấp / ý con, ảnh là 1 ý, tô vàng · hồng · xanh ngọc, thanh đen khi chọn ý; sơ đồ tự chừa lề, KHÔNG che chữ — Opus (khó nhất)
5. Thẻ "Thêm vào ý…" kéo dời được, mic thu thật (MediaRecorder), ảnh dán / chọn / chụp tự nén 1600 px, chấm nhỏ cạnh ý — Sonnet
6. Tự kiểm thử: điện thoại 390px, iPad 1024px, máy tính; chụp màn hình, đọc lỗi console, bấm thử từng luồng — Haiku

## Kiểm thử xong khi
- Tạo khoá → thêm bước → mở sơ đồ → thêm ý / ảnh / ghi âm → quay lại thấy số ý/ảnh/ghi âm cập nhật.
- Ở cả 3 cỡ màn hình, không thanh nào đè lên chữ của sơ đồ.
- Console không lỗi.

## Cần Nam chốt
- Đặt ở thư mục `hoc/` trong kho web hiện có (đề xuất) hay làm kho mới?
