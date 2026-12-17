# Kiến trúc bản bấm thử (đọc trước khi sửa code)

Web tĩnh, không build, không thư viện ngoài. Mở `index.html` là chạy (GitHub Pages).

## File
- `index.html` — khung, nạp `style.css` rồi `js/kho.js`, `js/app.js`, `js/ban-do.js`, `js/so-do.js` (thường, không module, theo thứ tự này).
- `style.css` — biến màu, viên thuốc nổi, thẻ, chung cho mọi màn.
- `js/kho.js` — dữ liệu: `App.data`, `App.save()`, dữ liệu mẫu, IndexedDB cho ghi âm/video.
- `js/app.js` — router + Luồng 1 (trang chủ, tạo khoá, lộ trình).
- `js/ban-do.js` — Bản đồ liên đới: `App.views.banDo(el, courseId)`.
- `js/so-do.js` — Luồng 2: `App.views.soDo(el, stepId)`.

## Đường dẫn (hash)
- `#/` trang chủ · `#/khoa/<courseId>` lộ trình (danh sách) · `#/khoa/<courseId>/ban-do` bản đồ liên đới · `#/buoc/<stepId>` sơ đồ ý của bước.
- `App.go(hash)` để chuyển. Router gọi `App.views.<ten>(el, ...)` với `el` là `#man` đã xoá trắng. View tự vẽ thanh viên thuốc của nó.

## Dữ liệu `App.data` (localStorage `hoc.v1`)
```js
{
  courses: [{ id, name, color /* '#2563eb' */, role /* 'hoc'|'day' */,
              stages: [{ id, name, steps: [stepId, ...] }] }],
  steps: { [stepId]: { id, courseId, num /* '1–2' */, title,
                       status /* 'xong'|'dang'|'chua' */,
                       links: [{ to: stepId, kind: 'truoc'|'dung' }],  // truoc = học trước bước này; dung = dùng kết quả của
                       root: Node } },
  last: { courseId, stepId }   // cho thẻ Học tiếp
}
Node = { id, text, bold?, color? /* 'vang'|'hong'|'ngoc' */, img? /* dataURL bản nhỏ 520px */, imgId? /* bản 1600px trong IndexedDB */,
         media: [{ id, kind: 'audio'|'video'|'link', dur?, url? }], children: [Node] }
```
- Ghi âm/video: blob lưu IndexedDB (`App.media.put(id, blob)`, `App.media.get(id)`), Node chỉ giữ id.
- `App.counts(step)` → `{ y, anh, am, video }` đếm trong cây (không đếm gốc là ý).
- `App.uid()` tạo id.

## Phong cách
Nền ghi chấm `#eceef1`, xanh `#2563eb`, nền bật `#e8effd`. Viên thuốc nổi theo skill giao-dien-thanh-cong-cu-noi: điện thoại thanh nằm TRÊN CÙNG; iPad/máy tính (≥ 760px) thanh công cụ sơ đồ dọc bên PHẢI. Không thanh nào được che chữ.

## Quyết định của Nam (16/12/2026)
- Dữ liệu mẫu chỉ 2 khoá: Bazis Mebelshik, WoodSoft Optimizers (bỏ SketchUp, đó chỉ là ví dụ).
- Nút logo trên trang chủ = nút home / file (Trang chủ, Tạo khoá mới, Sao lưu, Khôi phục). Hình logo lấy từ sadcu (`anh/logo.svg`, gốc ở kho web `sadcu/anh/logo-trong.svg`), nút tròn nền xám #e4e6ea như sadcu.
- Ghi âm thu thẳng trong app (MediaRecorder), cần https. Icon nét đơn, không dùng hình giống thật.
- Class CSS của sơ đồ phải đặt dưới `.sd` (đã từng đụng tên `.nd` với thẻ bước ở lộ trình).
- Kiểm thử: script Playwright để ở /tmp, chạy qua `python3 -m http.server` + Chrome cờ `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream` để thử mic.
- Link bấm thử không cho Google lập chỉ mục (thẻ meta robots noindex trong index.html) — Nam chọn 16/12/2026.

## Sửa sau khi Nam bấm thử trên máy thật (17/12/2026)
- Sơ đồ ý, điện thoại: 2 hàng (quay lại · tên bước · đổi Dàn ý ⇄ Sơ đồ · hoàn tác · ⋯ / sửa · đậm · màu · gắn · lùi · xoá). Không còn nút thêm ý trên thanh: ý đang chọn có 2 dấu cộng nổi (phải = ý con, dưới = ý cùng cấp). "Vừa màn hình" nằm trong menu ⋯.
- Sơ đồ ý, iPad / máy tính (≥ 760px): MỘT thanh ngang trên cùng chứa mọi nút. Danh sách bước ẩn, bấm nút cột bên cạnh mũi tên quay lại mới hiện (bảng nổi). Không còn thanh dọc bên phải, không còn cột trái cố định.
- Ý có ảnh: ảnh vuông (cắt giữa) + khối chữ riêng trong cùng một Node (`img` + `text`, `txPos: 'tren'` nếu chữ nằm trên ảnh). Thêm ảnh khi đang chọn ý chưa có ảnh thì ảnh vào luôn ý đó. Chạm ảnh = chọn (3 nút tròn: tràn màn hình · đổi · gỡ), chạm lần nữa = xem vừa phải; chạm chữ = sửa chữ; giữ chữ cho rung rồi kéo để đổi trên / dưới.
- Chặn zoom cả trang (gesturestart, touchmove 2 ngón, touch-action): zoom 2 ngón chỉ phóng sơ đồ.
- Thẻ "Thêm vào ý" chỉ còn biểu tượng; bàn phím điện thoại bật thì thẻ ngồi ngay trên bàn phím (visualViewport).
- Bảng nhập (`App.ui.sheet` có ô input): iPad nằm trên cùng, có nút ✕; đã gõ thì chạm ra ngoài không tắt.
- Còn nợ (đợt 2): xem ảnh tràn màn hình dùng toàn bộ công cụ ghi chú của Quicknote, thay nút thêm ảnh bằng công cụ cắt ảnh (crop).
