# App học & dạy (Bazis, WoodSoft, nội dung khác) — giao diện đã chốt

Cách làm (Nam 16/12/2026): chốt giao diện từng luồng bằng ảnh trước, chưa code. Mỗi luồng 1 hình điện thoại + iPad.
Phong cách: lấy từ sadcu / EasyPlan / Quicknote / coicad / NAM BOARD — viên thuốc nổi bo tròn, icon nét mảnh, nền ghi chấm #eceef1, xanh #2563eb (nền bật #e8effd).
App dùng chung cho NHIỀU KHOÁ HỌC, không chỉ Bazis.

## Luồng 2 — Sơ đồ ý trong mỗi bước (CHỐT 16/12/2026) · `luong-2-so-do-y.png`
- Dàn ý ⇄ Sơ đồ là cùng một nội dung (như NAM BOARD: Enter ý mới, Tab lùi vào).
- Điện thoại: 2 viên thuốc ngang trên cùng (bước · công cụ). iPad/máy tính: danh sách bước bên trái, thanh công cụ dọc bên PHẢI, sơ đồ tự chừa lề → không bao giờ che chữ (lỗi NAM BOARD).
- Ảnh chụp màn hình là MỘT Ý trong sơ đồ (dán thẳng / chọn ảnh), chạm phóng to.
- Tô nổi vàng · hồng · xanh ngọc như Quicknote. Ghi âm / video / link = chấm nhỏ cạnh ý.
- Chạm 1 ý: thanh đen nhỏ (sửa · đậm · màu · gắn · xoá) hiện dưới thanh công cụ, không đè sơ đồ.
- Thẻ "Thêm vào ý…" nổi dưới, kéo dời được.
- Luồng 3 (ghi chép nhanh) gộp vào luồng này.

## Luồng 1 — Trang chủ nhiều khoá + lộ trình · `luong-1-khoa-hoc.png` (đã gửi, Nam chưa góp ý thêm)
- Trang chủ: thẻ mỗi khoá (màu bìa, tiến độ, nhãn Đang học / Đang dạy), tìm trong mọi khoá, thẻ Học tiếp.
- Vào khoá: lộ trình theo chặng, mỗi bước thấy trước số ý / ảnh / ghi âm; giữ kéo đổi thứ tự; nút nổi Bước mới.
- Tạo khoá: thẻ nổi tên · màu · bắt đầu trống / mẫu / chép từ khoá khác.

## Bản đồ liên đới (CHỐT 16/12/2026, Nam chọn cách B, không theo ngày) · `gantt-hay-ban-do-lien-doi.png`
- Trong mỗi khoá có nút đổi Danh sách ⇄ Bản đồ liên đới.
- Ô = bước (màu theo trạng thái xong / đang học / chưa), mũi tên liền xanh = học trước, mũi tên đứt cam = dùng kết quả của.
- Nối được sang bước của KHOÁ KHÁC (vd Bazis 9–10 xuất file cắt → WoodSoft Optimizers).
- Chạm ô = mở sơ đồ ý của bước (luồng 2). Không làm Gantt theo ngày.

## Luồng 4 — Hỏi đáp + bot (TẠM CHỐT 16/12/2026) · `luong-4-hoi-dap-bot.png`
- Hỏi bot: chọn mọi khoá / 1 khoá; bot CHỈ trả lời từ nội dung Nam ghi, kèm ảnh của ý, ghi âm, nút "Mở đúng chỗ".
- Câu chưa có: bot nói thật, tự gửi vào "Câu hỏi của ae" (Chờ / Đã trả lời / Hay hỏi).
- Nam trả lời 1 chạm: trỏ tới 1 ý · ghi âm · gõ. Trả lời xong thành nhánh "Hỏi thường gặp" trong sơ đồ.
- Mở đúng chỗ: sơ đồ cuộn tới ý, khoanh sáng cam vài giây.
- Ngoài Claude: ô hỏi chuyển thành tìm kiếm.

## Việc tiếp
- Luồng 5: chế độ học viên xem (chưa vẽ).
- Sau đó: bản bấm thử (prototype) để Nam test tương tác trên điện thoại / iPad trước khi làm thật.

## Ghi âm · ảnh · video — lưu ở đâu (16/12/2026, chờ Nam chọn nơi chạy app)
Phụ thuộc app chạy ở đâu:
- **Trong Claude (artifact, như Vẽ hiện trạng):** dữ liệu đồng bộ mọi máy (db) + file lưu trong kho artifact (assets, tối đa 32 MB/file), chia sẻ cho học viên bằng link Claude.
  - KHÔNG ghi âm trực tiếp được (Claude chặn micro trong app). Cách làm: ghi bằng app Ghi âm của iPhone → chọn file .m4a gắn vào (≈0,5–1 MB/phút). Đọc thành chữ thì dùng được (dictation).
  - KHÔNG nhúng khung YouTube được (Claude chặn khung web ngoài): link YouTube mở ra ngoài. Video ngắn quay bằng máy (MP4) gắn thẳng, ≤ 32 MB/file (cỡ 30 giây – 1 phút).
- **Trên web riêng (vd hocnghenoithat.vn):** ghi âm trực tiếp trong app được, nhúng YouTube được; nhưng lưu trên máy (IndexedDB, cần nút sao lưu ra file vì Safari có thể tự xoá) — muốn đồng bộ / dạy ae thì phải thêm chỗ lưu (vd Google Drive), làm sau.
- Ảnh: dán / chọn / chụp, tự nén cạnh dài 1600 px ≈ 200–300 KB, cả 2 nơi như nhau.

## CHỐT nơi chạy + media (Nam 16/12/2026 21:07)
- App gắn vào web **hocnghenoithat.vn** (kho `nammtcn-lab/nammtcn-lab.github.io`), không chạy trong Claude.
- Gắn TRỰC TIẾP càng nhiều càng tốt, tránh phải up YouTube. Ghi âm + ảnh là chính, nhiều.
  - Ghi âm: nút mic thu thẳng trong app (MediaRecorder), giọng nói nén ~0,3–0,5 MB/phút.
  - Ảnh: dán / chọn / chụp, tự nén cạnh dài 1600 px ~200–300 KB.
  - Video: quay / chọn thẳng, app tự nén nhỏ lại (720p) ngay trên máy trước khi lưu; nặng vẫn cho gắn, không chặn. YouTube chỉ là lựa chọn phụ (dán link, nhúng khung xem).
- Lưu: trên máy (IndexedDB, xin quyền lưu lâu dài `storage.persist`), có nút Sao lưu / Khôi phục ra file. Chia sẻ cho học viên + đồng bộ nhiều máy: cần chỗ lưu trên mạng → làm ở giai đoạn sau.
- Bot: ngoài Claude không có bot sẵn → giai đoạn đầu ô hỏi = tìm kiếm thông minh trong tài liệu; bot thật làm sau cùng chỗ lưu trên mạng.

## Sửa sau khi bấm thử (Nam 16/12/2026 21:49)
- KHÔNG dùng thanh màu đen. Thanh hiện khi chọn ý (sửa · đậm · màu · gắn · lùi · xoá) là viên thuốc TRẮNG nổi như các thanh khác; bảng màu và thông báo cũng nền trắng.
- Nút logo trang chủ dùng logo sadcu, là nút home / file.
- Dữ liệu mẫu chỉ Bazis + WoodSoft (bỏ SketchUp).
