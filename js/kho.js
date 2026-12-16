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

    d.courses.push({ id: 'sketchup', name: 'SketchUp 5D+ Auto Tag', color: '#ea580c', role: 'day', stages: [
      { id: 'sk-c1', name: 'Chuẩn bị', steps: ['sk1', 'sk2'] },
      { id: 'sk-c2', name: 'Chạy thật', steps: ['sk3', 'sk4'] }
    ] });
    step('sketchup', 'sk1', '1', 'Cài plugin Auto Tag', 'xong', [n('Tải file .rbz'), n('Extension Manager')]);
    step('sketchup', 'sk2', '2', 'Đặt tên tag theo quy ước', 'xong', []);
    step('sketchup', 'sk3', '3', 'Chạy tag tự động cho cả model', 'dang', []);
    step('sketchup', 'sk4', '4', 'Xuất danh sách tag', 'chua', []);

    d.last = { courseId: 'bazis', stepId: 'bz3' };
    return d;
  }
  App.mau = mau;

  function nap() {
    try {
      var s = localStorage.getItem(KEY);
      if (s) {
        var d = JSON.parse(s);
        if (d && Array.isArray(d.courses) && d.steps) return d;
      }
    } catch (e) { console.warn('Không đọc được dữ liệu', e); }
    return mau();
  }

  App.data = nap();
  App.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(App.data)); }
    catch (e) { console.warn('Không lưu được', e); }
  };
  App.reset = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    App.data = mau();
    App.save();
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
    }
  };
})();
