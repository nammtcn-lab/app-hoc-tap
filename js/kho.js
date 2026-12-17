/* Kho dữ liệu: App.data, App.save, App.counts, App.uid, App.media, App.reset */
(function () {
  var App = window.App = window.App || {};
  App.views = App.views || {};
  var KEY = 'hoc.v1';

  App.uid = function () {
    return 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  function anh(c1, c2) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="320" height="200" fill="url(#g)"/><rect x="28" y="34" width="264" height="132" rx="8" fill="#fff" opacity=".55"/></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
  }

  function n(text, o, kids) {
    var x = { id: App.uid(), text: text, media: [], children: kids || [] };
    for (var k in (o || {})) x[k] = o[k];
    return x;
  }

  function mau() {
    var d = { courses: [], steps: {}, last: null };
    function step(cid, id, num, title, status, kids, root) {
      d.steps[id] = { id: id, courseId: cid, num: num, title: title, status: status, links: [],
        root: root || n(title, {}, kids || []) };
      return id;
    }
    function link(id, to, kind) { d.steps[id].links.push({ to: to, kind: kind }); }

    var goc12 = n('Cài Bazis & giao diện', {}, [
      n('Tải bản dùng thử', { media: [{ id: App.uid(), kind: 'link', url: 'https://bazissoft.com' }] }),
      n('Kích hoạt', { media: [{ id: App.uid(), kind: 'audio', dur: 45 }], img: anh('#93b4f5', '#c9d8fb') }),
      n('Chọn đơn vị mm', { color: 'vang' }),
      n('4 vùng màn hình', { img: anh('#a5c0f7', '#dbe6fc') }, [
        n('Thanh lệnh', { img: anh('#bcd0fa', '#e8effd') }),
        n('Cửa sổ 3D'),
        n('Bảng thuộc tính'),
        n('Cây đối tượng')
      ]),
      n('Lưu file đầu tiên', {}, [
        n('Ấn dấu + → Sử dụng mặt cắt', { color: 'hong', img: anh('#f5b5c8', '#fbdde6') })
      ])
    ]);
    d.courses.push({ id: 'bazis', name: 'Bazis Mebelshik', color: '#2563eb', role: 'hoc', stages: [
      { id: 'bz-c1', name: 'Làm quen', steps: ['bz12', 'bz3'] },
      { id: 'bz-c2', name: 'Dựng hình', steps: ['bz45', 'bz6'] },
      { id: 'bz-c3', name: 'Ra xưởng', steps: ['bz8', 'bz910'] }
    ] });
    step('bazis', 'bz12', '1–2', 'Cài Bazis & làm quen giao diện', 'xong', null, goc12);
    step('bazis', 'bz3', '3', 'Vật liệu, độ dày ván, chỉ', 'dang', [
      n('Ván MDF, MFC, HDF', { img: anh('#c9b08a', '#e8dcc6') }),
      n('Độ dày 16 / 18 mm', { color: 'vang', img: anh('#d8c4a0', '#efe6d4') }),
      n('Chỉ dán cạnh 0,4 / 2 mm'),
      n('Khai báo trong Bazis', {}, [n('Bảng vật liệu')])
    ]);
    step('bazis', 'bz45', '4–5', 'Dựng tủ đầu tiên từ các tấm', 'chua', [
      n('Tấm hông trái, phải'), n('Tấm đáy, tấm nóc'), n('Lưng tủ')
    ]);
    step('bazis', 'bz6', '6', 'Phụ kiện: cam, chốt, bản lề', 'chua', []);
    step('bazis', 'bz8', '8', 'Bazis Dự toán', 'chua', []);
    step('bazis', 'bz910', '9–10', 'Xuất file cắt, in tem', 'chua', [n('Xuất file cắt')]);
    link('bz3', 'bz12', 'truoc');
    link('bz45', 'bz3', 'truoc');
    link('bz6', 'bz45', 'truoc');
    link('bz8', 'bz45', 'dung');
    link('bz910', 'bz8', 'truoc');

    d.courses.push({ id: 'woodsoft', name: 'WoodSoft Optimizers', color: '#0f766e', role: 'hoc', stages: [
      { id: 'ws-c1', name: 'Bắt đầu', steps: ['ws1', 'ws2', 'ws3'] }
    ] });
    step('woodsoft', 'ws1', '1', 'Nhập file cắt từ Bazis', 'chua', [n('Chọn file .csv'), n('Kiểm tra cột kích thước')]);
    step('woodsoft', 'ws2', '2', 'Tối ưu tấm', 'chua', []);
    step('woodsoft', 'ws3', '3', 'In bản cắt', 'chua', []);
    link('ws1', 'bz910', 'dung');


    d.last = { courseId: 'bazis', stepId: 'bz3' };
    return d;
  }
  App.mau = mau;

  var laMau = false;
  function nap() {
    try {
      var s = localStorage.getItem(KEY);
      if (s) {
        var d = JSON.parse(s);
        if (d && Array.isArray(d.courses) && d.steps) return d;
      }
    } catch (e) { console.warn('Không đọc được dữ liệu', e); }
    laMau = true;
    return mau();
  }

  /* ---------- Ảnh nhỏ (bản 520px) nằm trong IndexedDB, không còn nằm trong localStorage ----------
     Trong bộ nhớ, Node vẫn có img / img0 là dataURL như cũ để vẽ ngay.
     Khi lưu: mỗi ảnh có một mã (imgK / img0K), dataURL cất vào IndexedDB theo mã đó,
     localStorage chỉ giữ mã. Ảnh nào chưa cất xong thì vẫn để nguyên trong localStorage, không mất. */
  var TRUONG = ['img', 'img0'];
  var anhKho = {};  // mã -> dataURL đã nằm chắc trong IndexedDB
  var anhCho = {};  // mã -> dataURL đang cất dở
  function coAnh(k) { return anhKho[k] !== undefined ? anhKho[k] : anhCho[k]; }
  function duyet(fn) {
    var st = App.data.steps;
    Object.keys(st).forEach(function (id) {
      (function w(n) { if (!n) return; fn(n); (n.children || []).forEach(w); })(st[id].root);
    });
  }
  function thay(k, v) {
    if ((k === 'img' || k === 'img0') && this[k + 'K'] && anhKho[this[k + 'K']] !== undefined) return undefined;
    return v;
  }
  function soatAnh() {
    var moi = [];
    duyet(function (n) {
      TRUONG.forEach(function (f) {
        var kf = f + 'K', v = n[f], k = n[kf];
        if (!v) { if (k && coAnh(k) !== undefined) delete n[kf]; return; } // ảnh đã bị gỡ khỏi ý
        if (typeof v !== 'string' || v.slice(0, 5) !== 'data:') return;
        if (k && coAnh(k) === v) return;
        var k2 = null;
        TRUONG.forEach(function (g) { var kk = n[g + 'K']; if (g !== f && kk && coAnh(kk) === v) k2 = kk; });
        if (!k2) { k2 = 'k' + App.uid(); anhCho[k2] = v; moi.push(k2); }
        n[kf] = k2;
      });
    });
    return moi;
  }
  var tGon;
  function ghiMay() {
    try { localStorage.setItem(KEY, JSON.stringify(App.data, thay)); }
    catch (e) { console.warn('Không lưu được', e); }
  }
  function catAnh(k) {
    return App.media.put(k, anhCho[k]).then(function () {
      if (anhCho[k] === undefined) return;
      anhKho[k] = anhCho[k]; delete anhCho[k];
      clearTimeout(tGon); tGon = setTimeout(ghiMay, 300);
    }).catch(function () {});
  }
  /* ghi xuống máy, không báo cho phần đồng bộ (dùng khi vừa nhận dữ liệu từ kho chung) */
  App.ghi = function () {
    var moi = soatAnh();
    ghiMay();
    moi.forEach(catAnh);
    return moi;
  };
  App.save = function () {
    var moi = App.ghi();
    if (App.dongBo && App.dongBo.daLuu) App.dongBo.daLuu(moi);
  };
  App.anhNho = {
    lay: coAnh,
    /* điền dataURL vào các ý chỉ có mã; trả về danh sách mã còn thiếu */
    dien: function () {
      var thieu = {};
      duyet(function (n) {
        TRUONG.forEach(function (f) {
          var k = n[f + 'K']; if (!k || n[f]) return;
          var v = coAnh(k);
          if (v !== undefined) n[f] = v; else thieu[k] = 1;
        });
      });
      return Object.keys(thieu);
    },
    /* mọi mã ảnh đang được dùng */
    dung: function () {
      var o = {};
      duyet(function (n) { TRUONG.forEach(function (f) { if (n[f + 'K']) o[n[f + 'K']] = 1; }); });
      return Object.keys(o);
    },
    /* nhận ảnh từ kho chung */
    nhan: function (k, v) {
      if (coAnh(k) !== undefined || typeof v !== 'string') return;
      anhCho[k] = v; catAnh(k);
    }
  };
  /* dấu vân tay của khoá + bước, để biết máy này còn nguyên 2 khoá mẫu hay Nam đã ghi gì chưa */
  function bam() {
    var s = JSON.stringify({ c: App.data.courses, s: App.data.steps }, function (k, v) { return k === 'img' || k === 'img0' ? undefined : v; });
    var x = 5381;
    for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0;
    return s.length + ':' + x;
  }
  App.conMau = function () {
    try { return localStorage.getItem('hoc.mau') === bam(); } catch (e) { return false; }
  };

  App.data = nap();
  App.reset = function () {
    if (App.dongBo && App.dongBo.dangNhap && App.dongBo.dangNhap()) {
      App.ui.confirm('Máy này đang đồng bộ. Đăng xuất khỏi máy này trước (nút logo), rồi mới xoá về mẫu, để kho chung và các máy khác không bị xoá theo.', 'Đã hiểu', function () {});
      return;
    }
    try { localStorage.removeItem(KEY); } catch (e) {}
    App.data = mau();
    App.save();
    try { localStorage.setItem('hoc.mau', bam()); } catch (e) {}
    if (App.go) App.go('#/');
  };

  App.counts = function (step) {
    var c = { y: 0, anh: 0, am: 0, video: 0 };
    function walk(list) {
      (list || []).forEach(function (nd) {
        c.y++;
        if (nd.img) c.anh++;
        (nd.media || []).forEach(function (m) {
          if (m.kind === 'audio') c.am++;
          else if (m.kind === 'video') c.video++;
        });
        walk(nd.children);
      });
    }
    if (step && step.root) walk(step.root.children);
    return c;
  };

  /* Ghi âm / video: blob trong IndexedDB */
  var dbp;
  function db() {
    if (!dbp) dbp = new Promise(function (ok, no) {
      var r = indexedDB.open('hoc-media', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('media'); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
    return dbp;
  }
  App.media = {
    put: function (id, blob) {
      return db().then(function (d) {
        return new Promise(function (ok, no) {
          var t = d.transaction('media', 'readwrite');
          t.objectStore('media').put(blob, id);
          t.oncomplete = function () { ok(id); };
          t.onerror = function () { no(t.error); };
        });
      });
    },
    get: function (id) {
      return db().then(function (d) {
        return new Promise(function (ok, no) {
          var q = d.transaction('media', 'readonly').objectStore('media').get(id);
          q.onsuccess = function () { ok(q.result || null); };
          q.onerror = function () { no(q.error); };
        });
      });
    },
    /* như get, nhưng máy này chưa có thì tải từ kho chung về (ảnh lớn, ghi âm của máy khác). Trả null nếu không đâu có. */
    lay: function (id) {
      return App.media.get(id).catch(function () { return null; }).then(function (b) {
        if (b || !App.dongBo || !App.dongBo.taiTep) return b;
        return App.dongBo.taiTep(id);
      });
    }
  };

  /* lúc mở app: lấy ảnh nhỏ từ IndexedDB điền vào các ý, xong mới vẽ màn hình (App.san) */
  App.san = (function () {
    var ks = App.anhNho.dung();
    return Promise.all(ks.map(function (k) {
      return App.media.get(k).then(function (v) { if (typeof v === 'string') anhKho[k] = v; }).catch(function () {});
    })).then(function () {
      App.anhNho.dien();
      App.ghi(); // máy cũ: chuyển ảnh đang nằm trong localStorage sang IndexedDB
      if (laMau) { try { localStorage.setItem('hoc.mau', bam()); } catch (e) {} }
    }).catch(function (e) { console.warn('Không nạp được ảnh', e); });
  })();
})();
