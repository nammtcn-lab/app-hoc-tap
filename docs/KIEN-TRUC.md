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
Node = { id, text, bold?, color? /* 'vang'|'hong'|'ngoc' */, img? /* dataURL đã nén */,
         media: [{ id, kind: 'audio'|'video'|'link', dur?, url? }], children: [Node] }
```
- Ghi âm/video: blob lưu IndexedDB (`App.media.put(id, blob)`, `App.media.get(id)`), Node chỉ giữ id.
- `App.counts(step)` → `{ y, anh, am, video }` đếm trong cây (không đếm gốc là ý).
- `App.uid()` tạo id.

## Phong cách
Nền ghi chấm `#eceef1`, xanh `#2563eb`, nền bật `#e8effd`. Viên thuốc nổi theo skill giao-dien-thanh-cong-cu-noi: điện thoại thanh nằm TRÊN CÙNG; iPad/máy tính (≥ 760px) thanh công cụ sơ đồ dọc bên PHẢI. Không thanh nào được che chữ.
