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

## Đồng bộ 3 máy qua Supabase, đợt 1 (17/12/2026)
- `js/dong-bo.js` (nạp ngay sau `kho.js`): đăng nhập bằng email + mật khẩu (tài khoản Nam tạo tay trong Supabase, đã tắt đăng ký mới; Supabase không cho sửa mẫu thư gửi mã nếu chưa nối SMTP riêng), đẩy / kéo qua REST của Supabase, không thư viện ngoài. Địa chỉ dự án và khoá công khai nằm ở biến `SB` đầu tệp; để trống khoá thì mục Đồng bộ ẩn hẳn, app chạy như cũ. Bảng và quyền: `cong-cu/supabase-dong-bo.sql`.
- Kho chung là bảng `apphoc_muc`, mỗi dòng một mục: `khoa:<id>`, `buoc:<id>`, `anh:<mã ảnh>`, `meta:thu-tu` (thứ tự khoá), `may:<mã máy>`. Xoá = dòng có `xoa = true`. `last` (Học tiếp) là của riêng từng máy, không đồng bộ.
- `App.save()` vẫn là cách lưu duy nhất. Sau mỗi lần lưu, `App.dongBo.daLuu()` soi khoá / bước nào đổi, 3 giây sau đẩy lên. Kéo về lúc mở app, lúc quay lại tab, mỗi phút một lần. Hai máy sửa cùng một bước: bản sửa sau cùng (theo đồng hồ máy) được giữ.
- Khi nhận dữ liệu từ kho, code thay nội dung bên trong đối tượng cũ (`chep`) chứ không thay đối tượng, rồi gọi `App.ghi()` (lưu xuống máy, không báo ngược lại cho đồng bộ) và `App.render(true)` khi Nam không gõ dở.
- Ảnh nhỏ 520px: trong bộ nhớ Node vẫn có `img` / `img0` là dataURL để vẽ ngay. Khi lưu, mỗi ảnh có mã `imgK` / `img0K`, dataURL cất trong IndexedDB `hoc-media` theo mã đó, localStorage chỉ còn mã. `App.san` là lời hứa nạp ảnh xong lúc mở app, `app.js` chờ nó rồi mới vẽ. API: `App.anhNho.lay / dien / dung / nhan` (đừng nhầm với `App.anh.open` của công cụ ghi chú ảnh).
- Chấm tình trạng: thuộc tính `data-db` trên thẻ `html` (`xong`, `dang`, `mat`, `loi`), CSS vẽ chấm ở `.logo::after`.
- Còn nợ: chưa dọn ảnh không còn ý nào dùng; ảnh lớn, ghi âm, lịch sử 30 ngày là đợt 2.
- Tự thử: máy chủ giả Supabase bằng Node + Playwright, ghi đè địa chỉ kho bằng `localStorage['hoc.sb'] = {url, khoa}`.

## Kéo thả lồng ý trong sơ đồ (17/12/2026)
- Tất cả nằm trong `bindVp()` của `js/so-do.js`. Kéo cả ý: bấm / chạm rồi kéo luôn. `timCho()` bắt dính ý gần nhất trong 60px (kể cả khi con trỏ ở khoảng trống): trên ý = giữa là ý con, mép trên / dưới là trước / sau; ngoài ý = bên phải là ý con, phía trên / dưới là trước / sau. `veCho()` vẽ dấu báo trong `.sd-world` (`.sd-cho.o` ô nét đứt cho ý con, `.sd-cho.vt` vạch xanh cho trước / sau) và dòng chữ đen `.sd-bao`.
- Ý đang kéo (`.nd.ma`): cảm ứng thì nổi phía trên ngón tay, chuột thì thu còn 75% treo dưới con trỏ, để không che chỗ thả. `troi()` tự trôi sơ đồ khi kéo sát mép. Esc gọi `S.huyKeo()`.
- Tách khối: ý có cả ảnh lẫn chữ, giữ 450ms lên một khối cho rung (`type: 'swap'`), kéo ra khỏi ý thì thành kéo khối (`g.tach = 'anh' | 'chu'`). Kéo chữ lên xuống ngay trong ý vẫn là đổi `txPos`. Thả khối: lên ý khác = `tachKhoi` (thành Node mới) hoặc `gopKhoi` (nhập vào Node nhận); ra chỗ trống = ý riêng ngay sau ý cũ; về lại ý cũ = thôi.
- Bảng hai lựa chọn "Gộp vào ý này / Làm ý con" (`hoiGop`, `.sd-chon`) chỉ hiện khi thả vào giữa một ý còn trống đúng chỗ của khối (`gopDuoc`). Kéo cả một ý chỉ có ảnh hoặc chỉ có chữ (`khoiDon`) cũng được hỏi như vậy.
- Khối ảnh mang theo đủ các khoá trong `KHOI_ANH` (img, imgId, img0, imgK, img0K, ann, imgAnn). Thêm khoá ảnh mới cho Node thì phải thêm vào danh sách này.
- Không đổi cấu trúc dữ liệu: mọi thao tác chỉ sửa cây `step.root` rồi `App.save()`, đồng bộ Supabase chạy như cũ.
- Nút mic cạnh ý đang sửa (`S.ovM`, `.sd-ob.mic`): chỉ có ở iPad / máy tính (≥ 760px) và khi trình duyệt có đọc thành chữ. `posOv()` đặt nó ở mép dưới, lệch phải của khối chữ đang sửa; gọi cùng hàm `noi()` với nút mic trên thanh.

## Đồng bộ đợt 2: ảnh lớn, ghi âm, dung lượng, lịch sử 30 ngày (17/12/2026)
- Tất cả nằm ở nửa dưới `js/dong-bo.js`. Bảng, kho tệp và quyền: `cong-cu/supabase-dong-bo-dot-2.sql` (chạy sau tệp đợt 1). Kho chưa chạy tệp này thì phần chữ vẫn đồng bộ như đợt 1, menu logo báo "cần chạy tệp SQL đợt 2", ảnh lớn và ghi âm nằm chờ trong hàng.
- Tệp đẩy lên: `imgId` (ảnh 1600px), `imgAnn` (ảnh đã ghi chú), ghi âm trong `media`. Video KHÔNG đẩy (Nam dán link YouTube). Nằm ở thùng `apphoc` của Supabase Storage, đường dẫn `<mã tài khoản>/<mã tệp>`, thùng kín, tối đa 50 MB một tệp.
- Hàng chờ: `soatTep()` soi các ý sau mỗi lần lưu và sau mỗi vòng đồng bộ, tệp nào có trên máy mà chưa có trong `st.tep` thì xếp hàng; `chayTep()` gửi từng tệp bằng XMLHttpRequest để có phần trăm; lỗi thì để cuối hàng, thử lại thưa dần. Lần đầu mỗi phiên hỏi kho danh sách tệp đã có để khỏi gửi lại.
- Nhãn trên ý: `so-do.js` chỉ đặt `<span class="tl" data-tl="mã tệp…">`, `dong-bo.js` tự điền chữ (`veNhan`). Ý có ảnh thì nhãn nằm trong góc dưới ảnh, ý thường thì ở góc trên phải.
- Máy khác lấy tệp: `App.media.lay(id)` = có trên máy thì dùng, chưa có thì tải từ kho về rồi cất lại. Ghi âm của bước đang mở được tải sẵn (`taiTruoc`), ảnh nét tải lúc mở ảnh.
- Ghi âm ưu tiên thu `audio/mp4` (AAC) để máy nào cũng phát được, không thu được mới dùng webm.
- Thanh dung lượng: hàm `apphoc_dung_luong()` trả thêm `kho_byte` (mọi tệp trong dự án, vì 1 GB tính chung), `tep_byte`, `tep_so`.
- Lịch sử: bảng `apphoc_lich_su`. Trigger trên `apphoc_muc` cất bản cũ khi khoá / bước bị thay hoặc xoá (đang gõ liên tục thì 10 phút một bản), tự dọn bản quá 30 ngày. Bản trên máy thua bản mới hơn từ kho thì máy tự gửi lên (`nguon = 'may'`). Lấy lại: `theLichSu` / `layLai`, bản hiện giờ được cất trước (`nguon = 'lay-lai'`).
- Còn nợ: chưa dọn tệp trên kho khi ý bị xoá (dung lượng chỉ tăng); video không đồng bộ.
- Tự thử: Supabase giả bằng Node (auth, bảng, lịch sử, kho tệp) + Playwright 3 cỡ máy; tệp SQL chạy thử trên Postgres 16 với schema `auth` / `storage` giả.

## Chép / cắt / dán nhánh, chuyển nhánh sang bước khác (17/12/2026)
- Bảng danh sách bước (`.sd-ds`, iPad / máy tính) đứng yên khi làm việc trên sơ đồ, chỉ mở / ẩn bằng nút cột; trạng thái nhớ ở `localStorage['hoc.ds']`. Không còn lớp phủ `.sd-dsn`. `safe()` coi mép phải của bảng là mép trái vùng an toàn.
- Kéo thẻ thả vào một bước trong bảng: `buocDuoi()` trong `bindVp()` soi con trỏ có nằm trên dòng `.sd-b[data-sid]` không (bảng đang ẩn thì kéo chạm nút cột là mở). Thả = `chuyenBuoc(id, sid, part)`: nhánh thành ý con cuối của ý gốc bước nhận. Kéo khối đã tách (ảnh / chữ) cũng chuyển được.
- Lịch sử hoàn tác giữ theo từng bước ở biến `UNDO` (3 bước mở gần nhất), không mất khi màn bị vẽ lại do đồng bộ hay khi đổi bước rồi quay lại. Lần chuyển nhánh là một dấu mốc `{ tu, sid, nid, pid, idx, xong }` nằm trong lịch sử của CẢ bước gửi lẫn bước nhận; bấm hoàn tác ở bước nào thì `traVe()` cũng đưa nhánh về chỗ cũ, rồi xoá lịch sử của bước bên kia (bản chụp cũ ở đó không còn khớp).
- Chép / cắt / dán: biến `CHEP` trong `so-do.js` (trong bộ nhớ, sống qua các bước, mất khi tải lại trang). Dán luôn cấp mã ý mới, giữ nguyên mã tệp (ảnh, ghi âm) nên không tải lên lại. Ctrl+C / Ctrl+X ở `onKey`, Ctrl+V ở `onPaste` (so bản chữ trong bộ nhớ tạm của máy với `CHEP.txt` để không dán nhầm nhánh cũ; ảnh trong bộ nhớ tạm vẫn được ưu tiên).
- Menu ⋯ của bước có thêm: Sao chép nhánh, Cắt nhánh, Dán, Chuyển sang bước… (`moSangBuoc`, bảng chọn bước). Điện thoại không có bảng bên trái nên dùng các lệnh này.
- `toast(msg, acts)` nhận thêm danh sách nút (Mở bước, Hoàn tác).
- Còn nợ: chưa chuyển nhánh sang bước của khoá khác; hai bản chép dùng chung mã tệp, sau này làm phần dọn tệp trên kho thì phải đếm số ý còn dùng.

## Chọn nhiều ý trên sơ đồ (17/12/2026)
- `S.nhom` = danh sách mã các ý đang chọn (từ 2 ý trở lên, không gồm ý gốc); `S.sel` vẫn là ý bấm sau cùng. `dsChon()` trả danh sách đang chọn, `ngon()` bỏ ý nằm trong ý khác cũng đang chọn và xếp theo thứ tự cây. Ý trong nhóm mang class `.nhom`; nút nổi quanh ý và thẻ gắn ẩn đi; viên `.sd-nhom` ở đáy báo "Đã chọn N ý".
- Máy tính: Shift / Ctrl bấm = thêm bớt (`themBot`), Shift kéo từ chỗ trống = khung chọn (`g.type = 'khung'`, `.sd-khung`), Ctrl+A hoặc menu ⋯ "Chọn N ý con" = chọn hết ý con của ý đang chọn (`chonCon`), Esc / bấm chỗ trống / nút Thôi = bỏ chọn.
- Kéo một ý trong nhóm = kéo cả nhóm (`g.nhom`, `moveNhieu`), thả vào bước bên trái = `chuyenBuoc(danh sách, sid)`. Xoá, đậm, màu, chép, cắt, "Chuyển sang bước…" đều chạy trên cả nhóm. `CHEP.goc` là JSON của MẢNG ý.
- Dấu mốc hoàn tác của lần chuyển bước nay là `{ tu, sid, ds: [{ nid, pid, idx }], xong }`.
- Điện thoại / iPad chưa có cách chạm để thêm bớt từng ý vào nhóm (chỉ có "Chọn N ý con" trong menu ⋯).

## Bỏ ý ở giữa, bước mới tự lấy tên (17/12/2026)
- Xoá một ý có ý con: bảng `.sd-hoi` hai lựa chọn trong `del()`: "Chỉ bỏ ý này, giữ N ý con" (`giuCon`, ý con thế đúng chỗ của ý cha) hoặc "Xoá cả nhánh".
- Bước chưa đặt tên: `step.chuaTen = true`, tên tạm "Bước mới" (`taoBuoc()`, thêm vào cuối chặng cuối, số bước = số lớn nhất + 1). `nhanTen(step, nodes)`: nhánh đầu tiên dán / chuyển vào bước còn trống sẽ cho bước cái tên; ý chỉ có chữ thì thành luôn ý gốc, ý có ảnh / ghi âm thì chỉ cho mượn tên và nằm dưới ý gốc. Đổi tên bước bằng tay thì bỏ cờ `chuaTen`.
- Dòng "+ Bước mới" cuối bảng bước (`.sd-b.moi`, `data-sid = MOI`): bấm = tạo bước trống rồi mở; thả nhánh vào = `chuyenBuoc(ids, MOI)`. Bảng "Chuyển sang bước…" cũng có dòng này; menu ⋯ có "Dán thành bước mới" (`danBuocMoi`) khi đang có nhánh đã chép.
- Hoàn tác lần chuyển mà ý đã thành ý gốc của bước mới: `traVe()` trả ý về (kèm màu, đậm cũ trong `u.goc`), bước kia quay lại là bước trống chưa đặt tên (không tự xoá bước).

## Quản lý bước và chặng tại chỗ (17/12/2026)
- Nằm trong `js/app.js`, dùng chung cho trang lộ trình và bảng bước của sơ đồ: `App.quanLy.nutBuoc(sid)` / `nutChang(courseId, stageId)` trả về nút ⋯ nhỏ (`.ql`), bấm mở menu ngay cạnh nút (`menuTai`).
- Bước: đổi tên (ý gốc đang mang tên bước thì đổi theo), đổi số, đưa lên / xuống (hết chặng thì sang chặng kề), xoá. Xoá bước có ý thì hỏi lại; xoá xong có dòng báo `App.ui.bao` kèm nút Hoàn tác (trả lại bước, chỗ cũ và các mối nối). Xoá bước đang mở thì nhảy sang bước kề.
- Chặng: đổi tên, đưa lên / xuống, xoá (có bước bên trong thì hỏi lại, không hoàn tác).
- Menu ⋯ "Xoá bước này" trong sơ đồ gọi chung `App.quanLy.xoaBuoc`.
- Kích đúp vào tên bước / tên chặng (bảng bước của sơ đồ, trang lộ trình) = sửa tại chỗ (`suaTaiCho` trong `app.js`: Enter hoặc bấm ra ngoài là lưu, Esc là thôi). Vì vậy bấm một lần để mở bước được hoãn 260ms chờ xem có phải kích đúp không.

## Thu gọn / mở nhánh trên sơ đồ, kiểu Lark (17/12/2026)
- `node.gon = true` = nhánh đang thu gọn (lưu cùng ý nên đồng bộ sang máy khác; ý gốc không thu gọn). `renderMap` không vẽ ý con của ý đang `gon`; `layout()` vẽ vòng tròn `.sd-gon` ngay sau phần tử của ý trong DOM: đang mở là vòng có dấu trừ (hiện khi rê chuột / đang chọn ý, cảm ứng thì luôn hiện mờ), đang gọn là vòng có số ý đang ẩn (`.dong`).
- `doiGon(id, gon)` đổi một nhánh, `gonHet(true|false)` cho cả bước (menu ⋯: Thu gọn nhánh này / Mở nhánh này / Thu gọn tất cả / Mở tất cả). `moToi(S.sel)` ở đầu `renderMap`: ý đang chọn nằm trong nhánh gọn thì tự mở các nhánh bọc ngoài (thêm ý con, dán, thả vào nhánh gọn đều tự mở).
- Khoảng cách ngang giữa hai cấp `G` tăng 34 → 46 để vừa dấu cộng lẫn vòng tròn; trục dọc của nhánh ở `x0 + 28`.
- Dàn ý không thu gọn, luôn hiện đủ.
