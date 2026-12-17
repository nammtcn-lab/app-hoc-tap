/* Đồng bộ qua Supabase (đợt 1 + đợt 2: ảnh lớn, ghi âm, lịch sử 30 ngày ở nửa dưới tệp): đăng nhập bằng email + mật khẩu (Supabase không cho sửa mẫu thư gửi mã nếu chưa nối SMTP riêng), đẩy / kéo khoá học, bước, sơ đồ ý, ảnh nhỏ.
   Chưa đăng nhập thì tệp này không làm gì, app chạy y như cũ và dữ liệu chỉ nằm trên máy.
   Bảng và quyền ở cong-cu/supabase-dong-bo.sql. Không dùng thư viện ngoài, gọi thẳng REST của Supabase. */
(function () {
  var App = window.App, h = null, ico = null;

  /* Địa chỉ dự án và khoá CÔNG KHAI (publishable / anon). Khoá này để lộ trong trang web được,
     dữ liệu được khoá ở phía máy chủ (RLS). Để trống khoá = tắt hẳn phần đồng bộ. */
  var SB = { url: 'https://obtbtcresjvgwrddrljg.supabase.co', khoa: 'sb_publishable_zmbtgzpi7eg9HgZZq7L4Ag_T5jL699N' };
  try { var ghiDe = JSON.parse(localStorage.getItem('hoc.sb') || 'null'); if (ghiDe && ghiDe.url) SB = ghiDe; } catch (e) {} // chỉ để tự kiểm thử

  var BANG = '/rest/v1/apphoc_muc';
  var KEY = 'hoc.db';
  var st = doc();           // { phien, moc, ban: {khoá: lúc sửa}, may: {}, lanCuoi }
  var snap = {};            // khoá -> chuỗi chuẩn của bản đã biết, để soi ra cái gì vừa đổi
  var tt = 'tat', loiGi = '', dangChay = false, chayLai = false, tHen = null, choChon = null, canVe = false;

  function doc() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') { o.ban = o.ban || {}; o.may = o.may || {}; return o; } } catch (e) {}
    return { phien: null, moc: null, ban: {}, may: {}, lanCuoi: 0 };
  }
  function cat() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function mayId() {
    var k = null;
    try { k = localStorage.getItem('hoc.may'); if (!k) { k = 'm' + App.uid(); localStorage.setItem('hoc.may', k); } } catch (e) {}
    return k || 'm0';
  }
  function tenMay() {
    var u = navigator.userAgent || '';
    if (/iPhone/.test(u)) return 'iPhone';
    if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/Android/.test(u)) return 'Điện thoại Android';
    return 'Máy tính';
  }

  /* chuỗi chuẩn: khoá xếp theo abc (kho trả jsonb về không giữ thứ tự), bỏ dataURL ảnh đã có mã */
  function chuan(o) {
    if (o === null || typeof o !== 'object') return JSON.stringify(o === undefined ? null : o);
    if (Array.isArray(o)) return '[' + o.map(chuan).join(',') + ']';
    var ks = Object.keys(o).sort(), out = [];
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i], v = o[k];
      if (v === undefined || typeof v === 'function') continue;
      if ((k === 'img' || k === 'img0') && o[k + 'K']) continue;
      out.push(JSON.stringify(k) + ':' + chuan(v));
    }
    return '{' + out.join(',') + '}';
  }
  function hienCo() {
    var d = App.data, o = {};
    d.courses.forEach(function (c) { o['khoa:' + c.id] = chuan(c); });
    Object.keys(d.steps).forEach(function (id) { o['buoc:' + id] = chuan(d.steps[id]); });
    o['meta:thu-tu'] = chuan({ ds: d.courses.map(function (c) { return c.id; }) });
    return o;
  }

  /* ---------- gọi Supabase ---------- */
  function Loi(msg, o) { var e = new Error(msg); for (var k in (o || {})) e[k] = o[k]; return e; }
  function goi(path, opt) {
    opt = opt || {};
    var hd = { apikey: SB.khoa, 'Content-Type': 'application/json' };
    if (opt.token) hd.Authorization = 'Bearer ' + opt.token;
    if (opt.prefer) hd.Prefer = opt.prefer;
    return fetch(SB.url + path, { method: opt.method || 'GET', headers: hd, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store' })
      .catch(function () { throw Loi('Mất mạng', { mang: true }); })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
          if (r.ok) return j;
          throw Loi((j && (j.msg || j.message || j.error_description || j.error)) || ('Lỗi ' + r.status), { ma: r.status, code: j && (j.code || j.error_code) });
        });
      });
  }
  var dangLamMoi = null;
  function lamMoi() {
    if (dangLamMoi) return dangLamMoi;
    var rt = st.phien && st.phien.rt;
    dangLamMoi = goi('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: rt } }).then(function (j) {
      datPhien(j); dangLamMoi = null;
    }, function (e) {
      dangLamMoi = null;
      if (!e.mang && (e.ma === 400 || e.ma === 401 || e.ma === 403)) {
        // máy khác vừa đổi phiên trong lúc này? đọc lại rồi mới kết luận
        var moi = doc();
        if (moi.phien && moi.phien.rt && moi.phien.rt !== rt) { st.phien = moi.phien; return; }
        st.het = true; cat();
        throw Loi('Phiên đăng nhập đã hết, bấm vào đây để đăng nhập lại.', { hetPhien: true });
      }
      throw e;
    });
    return dangLamMoi;
  }
  function datPhien(j) {
    st.phien = { at: j.access_token, rt: j.refresh_token, het: Date.now() + (j.expires_in || 3600) * 1000,
      uid: (j.user && j.user.id) || (st.phien && st.phien.uid), email: (j.user && j.user.email) || (st.phien && st.phien.email) };
    cat();
  }
  function goiCo(path, opt) { // gọi kèm phiên đăng nhập, tự làm mới khi sắp hết
    opt = opt || {};
    var truoc = st.phien.het - Date.now() < 60000 ? lamMoi() : Promise.resolve();
    return truoc.then(function () {
      opt.token = st.phien.at;
      return goi(path, opt).catch(function (e) {
        if (e.ma !== 401) throw e;
        return lamMoi().then(function () { opt.token = st.phien.at; return goi(path, opt); });
      });
    });
  }

  /* ---------- kéo về ---------- */
  function taiVe(moc, them) {
    var out = [], buoc = 100;
    function trang(n) {
      var q = BANG + '?select=loai,id,du_lieu,xoa,luc_may,sua_luc&user_id=eq.' + st.phien.uid +
        (moc ? '&sua_luc=gt.' + encodeURIComponent(moc) : '') + (them || '') +
        '&order=sua_luc.asc,loai.asc,id.asc&limit=' + buoc + '&offset=' + n;
      return goiCo(q).then(function (rows) {
        out = out.concat(rows || []);
        if (rows && rows.length === buoc) return trang(n + buoc);
        return out;
      });
    }
    return trang(0);
  }
  function mocMoi(rows) {
    var m = 0;
    rows.forEach(function (r) { var t = Date.parse(r.sua_luc); if (t > m) m = t; });
    if (!m) return st.moc || new Date(0).toISOString();
    return new Date(m - 3000).toISOString(); // lùi 3 giây cho chắc, dòng trùng sẽ tự bỏ qua
  }
  function khoaDL(id) { return App.data.courses.filter(function (c) { return c.id === id; })[0]; }
  function chep(dich, nguon) { // thay nội dung nhưng giữ nguyên đối tượng, màn đang mở khỏi trỏ nhầm
    Object.keys(dich).forEach(function (k) { delete dich[k]; });
    Object.keys(nguon).forEach(function (k) { dich[k] = nguon[k]; });
  }
  function datMuc(loai, id, dl) {
    var d = App.data;
    if (loai === 'khoa') {
      var c = khoaDL(id);
      if (!dl) { if (c) d.courses = d.courses.filter(function (x) { return x.id !== id; }); return; }
      if (!Array.isArray(dl.stages)) dl.stages = [];
      if (c) chep(c, dl); else d.courses.push(dl);
    } else if (loai === 'buoc') {
      if (!dl) { delete d.steps[id]; return; }
      if (!dl.root) dl.root = { id: App.uid(), text: dl.title || '', media: [], children: [] };
      if (!dl.links) dl.links = [];
      if (d.steps[id]) chep(d.steps[id], dl); else d.steps[id] = dl;
    } else if (loai === 'meta' && id === 'thu-tu' && dl && Array.isArray(dl.ds)) {
      var vt = {}; dl.ds.forEach(function (x, i) { vt[x] = i; });
      d.courses = d.courses.map(function (c, i) { return { c: c, i: i }; }).sort(function (a, b) {
        var x = vt[a.c.id], y = vt[b.c.id];
        if (x == null && y == null) return a.i - b.i;
        if (x == null) return 1; if (y == null) return -1;
        return x - y;
      }).map(function (o) { return o.c; });
    }
  }
  function ban() { // Nam đang gõ dở hoặc đang mở thẻ / menu: chưa vẽ lại màn hình
    var a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return true;
    return !!document.querySelector('.sheet,.menu,.ga');
  }
  function buocDangMo() {
    var m = /^#\/buoc\/([^/]+)/.exec(location.hash || '');
    return m ? decodeURIComponent(m[1]) : null;
  }
  function veLai() {
    if (!canVe) return;
    if (ban()) { setTimeout(veLai, 1200); return; }
    canVe = false;
    if (App.render) App.render(true);
  }
  function apDung(rows) {
    var doi = false, mo = buocDangMo();
    // bước đang mở mà Nam đang gõ dở: để lượt sau, khỏi mất chữ đang gõ
    if (mo && ban() && rows.some(function (r) { return r.loai === 'buoc' && r.id === mo && !(st.ban['buoc:' + mo] > r.luc_may); })) throw Loi('', { hoan: true });
    rows.forEach(function (r) {
      var k = r.loai + ':' + r.id;
      if (r.loai === 'may') { if (r.du_lieu) st.may[r.id] = r.du_lieu; return; }
      if (r.loai === 'anh') {
        if (!r.xoa && r.du_lieu && App.anhNho.lay(r.id) === undefined) { App.anhNho.nhan(r.id, r.du_lieu.d); doi = true; }
        if (!(st.ban[k] > r.luc_may)) delete st.ban[k];
        return;
      }
      if (st.ban[k] > r.luc_may) return; // máy này sửa sau, giữ bản của máy này (sẽ đẩy lên)
      var dl = r.xoa ? null : r.du_lieu, c = dl ? chuan(dl) : undefined;
      var thua = st.ban[k];
      delete st.ban[k];
      if (snap[k] === c) return;
      if (thua && (r.loai === 'khoa' || r.loai === 'buoc')) catLichSu(r.loai, r.id, 'may', thua); // máy này sửa dở mà thua bản mới hơn: cất vào lịch sử
      datMuc(r.loai, r.id, dl);
      doi = true;
    });
    if (doi) {
      App.anhNho.dien();
      App.ghi();
      snap = hienCo();
      canVe = true; veLai();
    }
    cat();
    return doi;
  }
  function keoAnhThieu() {
    var thieu = App.anhNho.dien();
    if (!thieu.length) return Promise.resolve();
    var lo = [];
    while (thieu.length) lo.push(thieu.splice(0, 40));
    return lo.reduce(function (p, ds) {
      return p.then(function () {
        return goiCo(BANG + '?select=id,du_lieu&user_id=eq.' + st.phien.uid + '&loai=eq.anh&xoa=is.false&id=in.(' + ds.join(',') + ')').then(function (rows) {
          (rows || []).forEach(function (r) { if (r.du_lieu) App.anhNho.nhan(r.id, r.du_lieu.d); });
        });
      });
    }, Promise.resolve()).then(function () {
      App.anhNho.dien(); App.ghi(); canVe = true; veLai();
    });
  }
  function keo() {
    return taiVe(st.moc).then(function (rows) {
      if (!rows.length) return;
      apDung(rows);
      st.moc = mocMoi(rows); cat();
      return App.anhNho.dien().length ? keoAnhThieu() : null;
    });
  }

  /* ---------- đẩy lên ---------- */
  function dongDay(k, luc) {
    var i = k.indexOf(':'), loai = k.slice(0, i), id = k.slice(i + 1), d = App.data, dl = null;
    if (loai === 'khoa') dl = khoaDL(id) || null;
    else if (loai === 'buoc') dl = d.steps[id] || null;
    else if (loai === 'meta') dl = { ds: d.courses.map(function (c) { return c.id; }) };
    else if (loai === 'may') dl = st.may[id] || null;
    else if (loai === 'anh') { var v = App.anhNho.lay(id); if (v === undefined) return null; dl = { d: v }; }
    var chuoi = dl ? (loai === 'anh' ? JSON.stringify(dl) : chuan(dl)) : null;
    return { k: k, luc: luc, co: chuoi ? chuoi.length : 0, row: { user_id: st.phien.uid, loai: loai, id: id, du_lieu: chuoi ? JSON.parse(chuoi) : null, xoa: !dl, luc_may: luc } };
  }
  function day() {
    var thuTu = { anh: 0, buoc: 1, khoa: 2, meta: 3, may: 4 };
    var ks = Object.keys(st.ban).sort(function (a, b) { return thuTu[a.split(':')[0]] - thuTu[b.split(':')[0]]; });
    if (!ks.length) return Promise.resolve();
    var lo = [], cur = [], co = 0;
    ks.forEach(function (k) {
      var x = dongDay(k, st.ban[k]);
      if (!x) { delete st.ban[k]; return; }
      if (cur.length && (cur.length >= 40 || co + x.co > 900000)) { lo.push(cur); cur = []; co = 0; }
      cur.push(x); co += x.co;
    });
    if (cur.length) lo.push(cur);
    return lo.reduce(function (p, nhom) {
      return p.then(function () {
        return goiCo(BANG + '?on_conflict=user_id,loai,id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: nhom.map(function (x) { return x.row; }) }).then(function () {
          nhom.forEach(function (x) { if (st.ban[x.k] === x.luc) delete st.ban[x.k]; });
          cat();
        });
      });
    }, Promise.resolve());
  }

  /* ---------- lần đầu đăng nhập trên máy này ---------- */
  function danhDauHet(tru) {
    var now = Date.now(), cur = hienCo();
    Object.keys(cur).forEach(function (k) { if (!tru || !tru[k]) st.ban[k] = now; });
    App.anhNho.dung().forEach(function (k) { if (!tru || !tru['anh:' + k]) st.ban['anh:' + k] = now; });
  }
  function nhanAnh(rows) {
    rows.forEach(function (r) { if (r.loai === 'anh' && !r.xoa && r.du_lieu) App.anhNho.nhan(r.id, r.du_lieu.d); if (r.loai === 'may' && r.du_lieu) st.may[r.id] = r.du_lieu; });
  }
  function layTheoKho(rows) {
    var d = App.data;
    d.courses = []; d.steps = {};
    nhanAnh(rows);
    rows.forEach(function (r) { if (!r.xoa && r.du_lieu && (r.loai === 'khoa' || r.loai === 'buoc')) datMuc(r.loai, r.id, r.du_lieu); });
    rows.forEach(function (r) { if (!r.xoa && r.loai === 'meta') datMuc(r.loai, r.id, r.du_lieu); });
    if (!d.last || !d.steps[d.last.stepId]) d.last = null;
    st.ban = {};
    xongLanDau(rows);
  }
  function gop(rows) {
    var d = App.data, co = {}, buocKho = {};
    nhanAnh(rows);
    rows.forEach(function (r) { if (!r.xoa && r.du_lieu) { co[r.loai + ':' + r.id] = 1; if (r.loai === 'buoc') buocKho[r.id] = 1; } });
    rows.forEach(function (r) {
      if (r.xoa || !r.du_lieu) return;
      if (r.loai === 'buoc') datMuc('buoc', r.id, r.du_lieu);
      if (r.loai === 'khoa') {
        var c = khoaDL(r.id), rieng = [];
        // bước chỉ có trên máy này trong một khoá trùng mã: giữ lại, xếp vào chặng cuối
        if (c) (c.stages || []).forEach(function (s) { (s.steps || []).forEach(function (id) { if (!buocKho[id] && d.steps[id]) rieng.push(id); }); });
        datMuc('khoa', r.id, r.du_lieu);
        c = khoaDL(r.id);
        var da = {}; c.stages.forEach(function (s) { (s.steps || []).forEach(function (id) { da[id] = 1; }); });
        rieng = rieng.filter(function (id) { return !da[id]; });
        if (rieng.length) {
          if (!c.stages.length) c.stages.push({ id: App.uid(), name: 'Từ máy này', steps: [] });
          var cuoi = c.stages[c.stages.length - 1]; cuoi.steps = (cuoi.steps || []).concat(rieng);
          delete co['khoa:' + r.id]; // khoá vừa thêm bước, cần đẩy lên lại
        }
      }
    });
    st.ban = {};
    danhDauHet(co);
    st.ban['meta:thu-tu'] = Date.now();
    xongLanDau(rows);
  }
  function xongLanDau(rows) {
    App.anhNho.dien();
    App.ghi();
    snap = hienCo();
    st.moc = mocMoi(rows);
    st.ban['may:' + mayId()] = Date.now();
    st.may[mayId()] = { ten: tenMay(), luc: Date.now() };
    cat();
    canVe = true; veLai();
  }
  function lanDau() {
    return taiVe(null).then(function (rows) {
      var coDL = rows.some(function (r) { return !r.xoa && (r.loai === 'khoa' || r.loai === 'buoc'); });
      if (!coDL) { nhanAnh(rows); st.ban = {}; danhDauHet(); snap = hienCo(); st.moc = mocMoi(rows); st.may[mayId()] = { ten: tenMay(), luc: Date.now() }; st.ban['may:' + mayId()] = Date.now(); cat(); return; }
      if (App.conMau()) { layTheoKho(rows); return keoAnhThieu(); }
      choChon = rows;
      throw Loi('', { hoi: true });
    });
  }
  function hoiGop() {
    if (!choChon) return;
    if (document.querySelector('.sheet')) { setTimeout(hoiGop, 500); return; }
    var s, rows = choChon;
    function lam(fn) {
      return function () {
        s.close();
        try { if (App.saoLuu) App.saoLuu(); } catch (e) {} // giữ một bản ra tệp trước khi đụng vào dữ liệu
        choChon = null;
        fn(rows);
        chay();
      };
    }
    s = App.ui.sheet('Máy này đã có dữ liệu riêng', h('div', { class: 'db' },
      h('p', null, 'Kho chung cũng đã có dữ liệu từ máy khác. Nam muốn làm thế nào? App sẽ tự lưu một bản sao ra tệp trước khi làm.'),
      h('button', { class: 'btn xanh rong', onclick: lam(gop) }, 'Gộp cả hai'),
      h('p', { class: 'nho' }, 'Giữ hết khoá và bước của cả hai bên. Bước trùng mã thì lấy theo kho chung.'),
      h('button', { class: 'btn rong', onclick: lam(layTheoKho) }, 'Lấy theo kho chung'),
      h('p', { class: 'nho' }, 'Bỏ dữ liệu đang có trên máy này, thay bằng nội dung trong kho chung.')));
  }

  /* ---------- vòng đồng bộ ---------- */
  function datTT(v, msg) {
    tt = v; loiGi = msg || '';
    if (v === 'tat') document.documentElement.removeAttribute('data-db'); else document.documentElement.setAttribute('data-db', v);
    var e = document.querySelector('.menu .dbtt'); if (e) veTT(e);
  }
  function hen(ms) { clearTimeout(tHen); tHen = setTimeout(chay, ms); }
  function chay() {
    if (!st.phien) return;
    if (st.het) { datTT('loi', 'Phiên đăng nhập đã hết, bấm vào đây để đăng nhập lại.'); return; }
    if (choChon) { hoiGop(); return; }
    if (dangChay) { chayLai = true; return; }
    if (navigator.onLine === false) { datTT('mat'); return; }
    dangChay = true; datTT('dang');
    var p = st.moc ? keo() : lanDau();
    p.then(day).then(function () {
      // ghi tên máy này lên kho, nửa giờ một lần
      var m = st.may[mayId()];
      if (!m || Date.now() - m.luc > 30 * 60000) { st.may[mayId()] = { ten: tenMay(), luc: Date.now() }; st.ban['may:' + mayId()] = Date.now(); cat(); }
      st.lanCuoi = Date.now(); cat();
      dangChay = false;
      if (Object.keys(st.ban).length || chayLai) { chayLai = false; datTT('dang'); hen(800); } else { xongChua(); soatTep(); }
    }).catch(function (e) {
      dangChay = false; chayLai = false;
      if (e.hoi) { datTT('dang'); hoiGop(); return; }
      if (e.hoan) { datTT('dang'); hen(4000); return; }
      if (e.mang) { datTT('mat'); return; }
      console.warn('Đồng bộ lỗi', e);
      var msg = e.message || 'Có lỗi';
      if (e.ma === 404 || e.code === 'PGRST205' || e.code === '42P01') msg = 'Kho chưa có bảng, cần chạy tệp SQL tạo bảng.';
      else if (e.ma === 403 || e.code === '42501') msg = 'Email này chưa được cấp quyền đồng bộ.';
      datTT('loi', msg);
    });
  }

  /* ---------- đợt 2: ảnh lớn (bản 1600px) và ghi âm lên kho tệp ----------
     Mỗi tệp nằm ở thùng `apphoc`, đường dẫn <mã tài khoản>/<mã tệp>. Video không đẩy lên (Nam dán link YouTube).
     st.tep = { mã: 1 } là các tệp đã chắc chắn nằm trên kho. Máy khác cần tệp nào thì tải về lúc mở (App.media.lay). */
  var THUNG = 'apphoc', TOI_DA = 50 * 1048576;
  var tep = { cho: [], dang: null, pt: 0, boQua: {}, lan: {}, tat: '', daLiet: false, dangSoat: false, soatLai: false, tHen: null, ve: {} };
  function daCo() { return st.tep || (st.tep = {}); }
  function duongTep(id) { return '/storage/v1/object/' + THUNG + '/' + st.phien.uid + '/' + encodeURIComponent(id); }
  function tepCuaY(n) {
    var ids = [];
    if (n.imgId) ids.push(n.imgId);
    if (n.imgAnn) ids.push(n.imgAnn);
    (n.media || []).forEach(function (m) { if (m.kind === 'audio') ids.push(m.id); });
    return ids;
  }
  function tepDung() {
    var o = {}, s = App.data.steps;
    Object.keys(s).forEach(function (id) {
      (function w(n) { if (!n) return; tepCuaY(n).forEach(function (t) { o[t] = 1; }); (n.children || []).forEach(w); })(s[id].root);
    });
    return o;
  }
  function tatKho() { tep.tat = 'Kho tệp chưa bật'; tep.tatLuc = Date.now(); }
  function tuoiPhien() { return st.phien.het - Date.now() < 60000 ? lamMoi() : Promise.resolve(); }
  /* hỏi kho xem đã có những tệp nào (một lần mỗi lần mở app), để khỏi tải lên lại sau khi đăng xuất rồi đăng nhập */
  function lietKe() {
    if (tep.daLiet) return Promise.resolve();
    var co = daCo();
    function trang(n) {
      return goiCo('/storage/v1/object/list/' + THUNG, { method: 'POST', body: { prefix: st.phien.uid + '/', limit: 1000, offset: n, sortBy: { column: 'name', order: 'asc' } } }).then(function (ds) {
        (ds || []).forEach(function (x) { if (x && x.name && x.id) co[x.name] = 1; });
        if (ds && ds.length === 1000) return trang(n + 1000);
      });
    }
    return trang(0).then(function () { tep.daLiet = true; cat(); });
  }
  function loiKhoTep(e) { // kho tệp chưa bật (chưa chạy tệp SQL đợt 2): ngừng thử, không báo đỏ, phần chữ vẫn đồng bộ như đợt 1
    var m = (e && e.message) || '';
    return /bucket not found/i.test(m) || /row-level security/i.test(m) || (e && (e.ma === 403 || e.code === '403' || e.code === '404' && /bucket/i.test(m)));
  }
  /* soi các ý xem tệp nào có trên máy này mà chưa lên kho, xếp vào hàng chờ */
  function soatTep() {
    if (tep.tat && Date.now() - tep.tatLuc > 600000) { tep.tat = ''; tep.daLiet = false; } // 10 phút thử lại một lần, phòng khi Nam vừa bật kho
    if (!st.phien || !st.moc || tep.tat) return;
    if (tep.dangSoat) { tep.soatLai = true; return; }
    var co = daCo(), dung = tepDung(), trongHang = {};
    tep.cho.forEach(function (x) { trongHang[x] = 1; });
    tep.cho = tep.cho.filter(function (x) { return dung[x]; }); // ý đã bị xoá thì thôi không tải nữa
    var ung = Object.keys(dung).filter(function (id) { return !co[id] && !trongHang[id] && tep.dang !== id && !tep.boQua[id]; });
    if (!ung.length) { veNhan(); chayTep(); return; }
    tep.dangSoat = true;
    Promise.all(ung.map(function (id) {
      return App.media.get(id).then(function (b) { return b && typeof b !== 'string' && b.size ? { id: id, co: b.size } : null; }).catch(function () { return null; });
    })).then(function (ds) {
      var coTrenMay = ds.filter(Boolean);
      ung.forEach(function (id, i) { if (!ds[i]) tep.boQua[id] = 1; }); // không có trên máy này: tệp của máy khác
      if (!coTrenMay.length) return;
      var p = navigator.onLine === false ? Promise.resolve() : lietKe().catch(function (e) { if (loiKhoTep(e)) tatKho(); });
      return p.then(function () {
        coTrenMay.forEach(function (x) {
          if (co[x.id]) return;
          if (x.co > TOI_DA) { tep.boQua[x.id] = 1; return; }
          if (tep.cho.indexOf(x.id) < 0) tep.cho.push(x.id);
        });
      });
    }).catch(function () {}).then(function () {
      tep.dangSoat = false;
      if (tep.soatLai) { tep.soatLai = false; soatTep(); return; }
      veNhan(); chayTep();
    });
  }
  function guiTep(id, blob) {
    return tuoiPhien().then(function () {
      return new Promise(function (ok, no) {
        var x = new XMLHttpRequest();
        x.open('POST', SB.url + duongTep(id));
        x.setRequestHeader('apikey', SB.khoa);
        x.setRequestHeader('Authorization', 'Bearer ' + st.phien.at);
        x.setRequestHeader('Content-Type', blob.type || 'application/octet-stream');
        x.setRequestHeader('cache-control', 'max-age=31536000');
        x.upload.onprogress = function (e) { if (e.lengthComputable) { tep.pt = Math.min(99, Math.round(e.loaded / e.total * 100)); veNhan(); } };
        x.onerror = x.ontimeout = function () { no(Loi('Mất mạng', { mang: true })); };
        x.onload = function () {
          var j = null; try { j = JSON.parse(x.responseText); } catch (e) {}
          var ma = x.status, code = j && String(j.statusCode || j.code || '');
          if (ma >= 200 && ma < 300) return ok();
          if (ma === 409 || code === '409' || (j && /duplicate|already exists/i.test((j.error || '') + (j.message || '')))) return ok(); // đã có trên kho
          no(Loi((j && (j.message || j.error)) || ('Lỗi ' + ma), { ma: ma, code: code }));
        };
        x.send(blob);
      });
    });
  }
  function chayTep() {
    if (!st.phien || tep.dang || tep.tat) { xongChua(); return; }
    if (!tep.cho.length) { xongChua(); return; }
    if (navigator.onLine === false) { veNhan(); return; }
    var id = tep.cho[0], thuLai = false, giu = false;
    tep.dang = id; tep.pt = 0; veNhan(); xongChua();
    App.media.get(id).then(function (blob) {
      if (!blob || typeof blob === 'string') { tep.boQua[id] = 1; return; }
      return guiTep(id, blob).catch(function (e) {
        if (e.ma !== 401 && e.code !== '401') throw e;
        return lamMoi().then(function () { return guiTep(id, blob); });
      }).then(function () { daCo()[id] = 1; cat(); });
    }).catch(function (e) {
      if (e && e.hetPhien) { datTT('loi', e.message); giu = true; return; }
      if (loiKhoTep(e)) { tatKho(); giu = true; return; } // giữ trong hàng chờ, bật kho xong sẽ lên
      if (e && (e.ma === 413 || e.code === '413')) { tep.boQua[id] = 1; return; }
      thuLai = true;
      if (!(e && e.mang)) console.warn('Tải tệp lên lỗi', id, e);
    }).then(function () {
      tep.dang = null; tep.pt = 0;
      if (thuLai) { // để cuối hàng, thử lại sau, mỗi lần chờ lâu hơn (tối đa 5 phút)
        tep.lan[id] = (tep.lan[id] || 0) + 1;
        tep.cho.push(tep.cho.shift());
        clearTimeout(tep.tHen); tep.tHen = setTimeout(chayTep, Math.min(300000, 5000 * Math.pow(2, tep.lan[id] - 1)));
        veNhan(); xongChua(); return;
      }
      if (giu) { veNhan(); xongChua(); return; }
      tep.cho = tep.cho.filter(function (x) { return x !== id; });
      veNhan(); chayTep();
    });
  }
  /* chấm ở nút logo: còn tệp đang tải thì vẫn vàng */
  function xongChua() {
    if (!st.phien || dangChay || tt === 'loi' || tt === 'mat') return;
    var con = Object.keys(st.ban).length || (!tep.tat && (tep.cho.length || tep.dang));
    datTT(con ? 'dang' : 'xong');
  }
  /* nhãn trên ý: đang tải lên bao nhiêu phần trăm, hoặc chờ có mạng */
  function nhanTep(ids) {
    if (!st.phien || !ids || !ids.length) return '';
    var cho = false;
    for (var i = 0; i < ids.length; i++) {
      if (tep.dang === ids[i]) return 'Đang tải lên ' + tep.pt + '%';
      if (tep.cho.indexOf(ids[i]) >= 0) cho = true;
    }
    if (!cho) return '';
    if (tep.tat) return 'Chờ kho tệp';
    return navigator.onLine === false ? 'Chờ có mạng' : 'Chờ tải lên';
  }
  function veNhan() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tl]'), function (e) {
      var t = nhanTep(e.getAttribute('data-tl').split(' '));
      if (e.textContent !== t) e.textContent = t;
    });
    var m = document.querySelector('.menu .dbtt'); if (m) veTT(m);
  }
  /* máy này chưa có tệp: tải từ kho về, cất vào máy để lần sau mở ngay */
  function taiTep(id) {
    if (!st.phien || !SB.khoa || navigator.onLine === false) return Promise.resolve(null);
    if (tep.ve[id]) return tep.ve[id];
    function lay() {
      return fetch(SB.url + '/storage/v1/object/authenticated/' + THUNG + '/' + st.phien.uid + '/' + encodeURIComponent(id), { headers: { apikey: SB.khoa, Authorization: 'Bearer ' + st.phien.at } });
    }
    tep.ve[id] = tuoiPhien().then(lay).then(function (r) {
      if (r.status !== 401) return r;
      return lamMoi().then(lay);
    }).then(function (r) {
      if (!r.ok) return null; // chưa có trên kho: máy đã chụp / thu chưa kịp tải lên
      return r.blob().then(function (b) {
        if (!b || !b.size) return null;
        daCo()[id] = 1; cat();
        return App.media.put(id, b).catch(function () {}).then(function () { return b; });
      });
    }).catch(function () { return null; }).then(function (b) { delete tep.ve[id]; return b; });
    return tep.ve[id];
  }
  /* mở một bước: tải sẵn ghi âm của bước đó (nhẹ), để bấm là nghe được ngay. Ảnh nét thì tải lúc mở ảnh. */
  function taiTruoc(step) {
    if (!st.phien || !step || !step.root || navigator.onLine === false) return;
    var ds = [];
    (function w(n) { (n.media || []).forEach(function (m) { if (m.kind === 'audio') ds.push(m.id); }); (n.children || []).forEach(w); })(step.root);
    ds.reduce(function (p, id) {
      return p.then(function () { return App.media.get(id); }).then(function (b) { return b ? null : taiTep(id); }).catch(function () {});
    }, Promise.resolve());
  }

  /* ---------- đợt 2: lịch sử 30 ngày ----------
     Kho tự giữ bản cũ mỗi khi một khoá / bước bị thay hoặc bị xoá (trigger trong tệp SQL đợt 2).
     Riêng trường hợp bản trên MÁY NÀY thua bản mới hơn từ kho thì máy tự gửi bản thua lên lịch sử. */
  var LS = '/rest/v1/apphoc_lich_su';
  function mucDL(loai, id) { return loai === 'khoa' ? khoaDL(id) : loai === 'buoc' ? App.data.steps[id] : null; }
  function catLichSu(loai, id, nguon, luc) {
    var dl = mucDL(loai, id);
    if (!dl || !st.phien) return Promise.resolve();
    return goiCo(LS, { method: 'POST', prefer: 'return=minimal', body: { loai: loai, id: id, du_lieu: JSON.parse(chuan(dl)), luc_may: luc || Date.now(), nguon: nguon } }).catch(function () {});
  }
  function gio(ms) {
    var d = new Date(ms), n = new Date(), hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    var ngay = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
    var cach = Math.round((ngay(n) - ngay(d)) / 86400000);
    if (cach === 0) return hm + ' hôm nay';
    if (cach === 1) return hm + ' hôm qua';
    return hm + ' ngày ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function demY(root) { var c = 0; (function w(n) { (n.children || []).forEach(function (x) { c++; w(x); }); })(root || {}); return c; }
  function theLichSu(tatCa) {
    var mo = tatCa ? null : buocDangMo();
    var than = h('div', { class: 'db ls' }, h('p', { class: 'nho' }, 'Đang xem…'));
    var s = App.ui.sheet(mo ? 'Lịch sử của bước này' : 'Lịch sử 30 ngày', than);
    var q = LS + '?select=so,loai,id,luc_may,luu_luc,nguon,ten:du_lieu->>title,ten2:du_lieu->>name&user_id=eq.' + st.phien.uid +
      (mo ? '&loai=eq.buoc&id=eq.' + encodeURIComponent(mo) : '') + '&order=luu_luc.desc&limit=' + (mo ? 60 : 150);
    goiCo(q).then(function (rows) {
      than.innerHTML = '';
      than.appendChild(h('p', null, mo ? 'Các bản cũ của bước đang mở, mới nhất ở trên. Lấy lại bản nào thì bản hiện giờ được cất vào đây, đổi ý vẫn quay lại được.'
        : 'Bản cũ của khoá và bước bị sửa đè hoặc bị xoá, giữ 30 ngày. Lấy lại bản nào thì bản hiện giờ được cất vào đây.'));
      if (!rows || !rows.length) than.appendChild(h('p', { class: 'nho' }, mo ? 'Bước này chưa có bản cũ nào.' : 'Chưa có bản cũ nào.'));
      (rows || []).forEach(function (r) {
        var con = !!mucDL(r.loai, r.id);
        var ten = (r.loai === 'khoa' ? 'Khoá: ' : 'Bước: ') + (r.ten || r.ten2 || '(chưa đặt tên)');
        var vi = r.nguon === 'may' ? 'bản của một máy bị bản mới hơn thay' : r.nguon === 'lay-lai' ? 'cất trước khi lấy lại bản cũ' : con ? 'bị sửa đè' : 'bị xoá';
        than.appendChild(h('div', { class: 'lsd' },
          h('span', null, h('b', null, ten), h('small', null, 'Bản ghi lúc ' + gio(r.luc_may || Date.parse(r.luu_luc)) + ' · ' + vi + ' lúc ' + gio(Date.parse(r.luu_luc)))),
          h('button', { class: 'btn', onclick: function () { layLai(r, s); } }, 'Lấy lại')));
      });
      if (mo) than.appendChild(h('button', { class: 'lk', onclick: function () { s.close(); setTimeout(function () { theLichSu(true); }, 220); } }, 'Xem lịch sử của mọi khoá và bước'));
    }).catch(function (e) {
      than.innerHTML = '';
      var chua = e.ma === 404 || e.code === 'PGRST205' || e.code === '42P01';
      than.appendChild(h('p', null, e.mang ? 'Đang mất mạng, lịch sử nằm trên kho chung nên cần có mạng mới xem được.'
        : chua ? 'Kho chưa bật lịch sử. Cần chạy tệp SQL đợt 2 trên Supabase một lần.' : 'Chưa xem được lịch sử: ' + (e.message || 'có lỗi')));
    });
  }
  function layLai(r, s) {
    goiCo(LS + '?select=loai,id,du_lieu&so=eq.' + r.so).then(function (rows) {
      var x = rows && rows[0]; if (!x || !x.du_lieu) throw Loi('Không còn bản này trong lịch sử.');
      var dl = x.du_lieu, d = App.data;
      if (x.loai === 'buoc' && !khoaDL(dl.courseId)) {
        s.close();
        App.ui.confirm('Khoá chứa bước này đã bị xoá. Nam tìm dòng “Khoá: …” trong lịch sử và lấy lại khoá, các bước của khoá sẽ về theo.', 'Đã hiểu', function () {});
        return;
      }
      var moTa = x.loai === 'buoc' ? 'bước “' + (dl.title || '') + '” (' + demY(dl.root) + ' ý)' : 'khoá “' + (dl.name || '') + '”';
      s.close();
      App.ui.confirm('Lấy lại bản ghi lúc ' + gio(r.luc_may || Date.parse(r.luu_luc)) + ' của ' + moTa + '? Bản hiện giờ được cất vào lịch sử.', 'Lấy lại', function () {
        var now = Date.now(), truoc = catLichSu(x.loai, x.id, 'lay-lai', now), thieu = [];
        if (x.loai === 'khoa') (dl.stages || []).forEach(function (g) { (g.steps || []).forEach(function (id) { if (!d.steps[id]) thieu.push(id); }); });
        // lấy lại khoá đã xoá: kéo theo bản mới nhất của từng bước đã mất
        var buocCu = !thieu.length ? Promise.resolve([]) : goiCo(LS + '?select=id,du_lieu&user_id=eq.' + st.phien.uid + '&loai=eq.buoc&id=in.(' + thieu.map(encodeURIComponent).join(',') + ')&order=luu_luc.desc&limit=400');
        truoc.then(function () { return buocCu; }).then(function (bs) {
          var coKhoa = !!khoaDL(x.id);
          datMuc(x.loai, x.id, dl);
          st.ban[x.loai + ':' + x.id] = now;
          if (x.loai === 'khoa') {
            var xong = {};
            (bs || []).forEach(function (b) { if (xong[b.id] || !b.du_lieu) return; xong[b.id] = 1; datMuc('buoc', b.id, b.du_lieu); st.ban['buoc:' + b.id] = now; });
            var c = khoaDL(x.id); // bước nào không tìm lại được thì gỡ khỏi chặng, khỏi bấm vào ra màn trống
            c.stages.forEach(function (g) { g.steps = (g.steps || []).filter(function (id) { return d.steps[id]; }); });
            if (!coKhoa) st.ban['meta:thu-tu'] = now;
          } else {
            var k = khoaDL(dl.courseId), da = false; // bước đã xoá: gắn lại vào chặng cuối của khoá
            k.stages.forEach(function (g) { if ((g.steps || []).indexOf(x.id) >= 0) da = true; });
            if (!da) {
              if (!k.stages.length) k.stages.push({ id: App.uid(), name: 'Lấy lại', steps: [] });
              var cuoi = k.stages[k.stages.length - 1]; cuoi.steps = (cuoi.steps || []).concat([x.id]);
              st.ban['khoa:' + k.id] = now;
            }
          }
          App.anhNho.dien(); App.ghi(); snap = hienCo(); cat();
          canVe = true; veLai();
          datTT('dang');
          (App.anhNho.dien().length ? keoAnhThieu() : Promise.resolve()).catch(function () {}).then(chay);
        }).catch(function (e) { App.ui.confirm('Chưa lấy lại được: ' + (e.message || 'có lỗi'), 'Đã hiểu', function () {}); });
      });
    }).catch(function (e) { s.close(); App.ui.confirm('Chưa lấy lại được: ' + (e.message || 'có lỗi'), 'Đã hiểu', function () {}); });
  }

  /* ---------- đăng nhập / đăng xuất ---------- */
  function vao(j) {
    // đăng nhập lại đúng tài khoản cũ (phiên hết hạn): giữ nguyên phần còn nợ chưa đẩy
    var cu = st.phien && st.phien.uid, moi = j.user && j.user.id;
    if (!cu || cu !== moi) { st = { phien: null, moc: null, ban: {}, may: {}, lanCuoi: 0 }; snap = hienCo(); tep.cho = []; tep.boQua = {}; tep.daLiet = false; tep.tat = ''; }
    delete st.het;
    datPhien(j);
    chay();
  }
  function dangXuat() {
    var at = st.phien && st.phien.at;
    function xong() {
      st = { phien: null, moc: null, ban: {}, may: {}, lanCuoi: 0 }; cat(); snap = {}; choChon = null; clearTimeout(tHen);
      clearTimeout(tep.tHen); tep.cho = []; tep.boQua = {}; tep.lan = {}; tep.tat = ''; tep.daLiet = false; veNhan();
      datTT('tat');
    }
    if (at) goi('/auth/v1/logout?scope=local', { method: 'POST', token: at }).catch(function () {});
    xong();
  }
  /* bấm link trong email (thay vì gõ mã): Supabase trả phiên về trong phần # của địa chỉ */
  function tuLink() {
    var hs = location.hash || '';
    if (hs.indexOf('access_token=') < 0 && hs.indexOf('error_description=') < 0) return;
    var p = new URLSearchParams(hs.replace(/^#\/?/, ''));
    history.replaceState(null, '', location.pathname + location.search + '#/');
    var at = p.get('access_token'), rt = p.get('refresh_token');
    if (!at || !rt) return;
    goi('/auth/v1/user', { token: at }).then(function (u) {
      vao({ access_token: at, refresh_token: rt, expires_in: +p.get('expires_in') || 3600, user: u });
    }).catch(function () {});
  }

  /* ---------- giao diện: thẻ đăng nhập và nhóm Đồng bộ trong menu nút logo ---------- */
  function luc(ms) {
    if (!ms) return 'chưa lần nào';
    var s = Math.round((Date.now() - ms) / 1000);
    if (s < 50) return 'vừa xong';
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' phút trước';
    if (s < 86400) return Math.round(s / 3600) + ' giờ trước';
    return Math.round(s / 86400) + ' ngày trước';
  }
  function veTT(e) {
    var ten = { xong: 'Đã đồng bộ', dang: 'Đang đồng bộ', mat: 'Mất mạng, sẽ tự đẩy sau', loi: 'Có lỗi đồng bộ' }[tt] || 'Đồng bộ';
    var no = Object.keys(st.ban).length, soTep = tep.tat ? 0 : tep.cho.length;
    var phu = tt === 'loi' ? loiGi : 'Lần cuối ' + luc(st.lanCuoi) + (no && tt !== 'xong' ? ' · còn ' + no + ' mục chờ đẩy' : '') + (soTep ? ' · còn ' + soTep + ' ảnh, ghi âm chờ tải lên' : '') + ' · bấm để đồng bộ ngay';
    e.innerHTML = '';
    e.appendChild(h('i', { class: 'cham ' + tt }));
    e.appendChild(h('span', null, h('b', null, ten), h('small', null, phu)));
  }
  function kichCo(b) {
    if (b >= 1073741824) return (b / 1073741824).toFixed(2).replace('.', ',') + ' GB';
    return b < 1048576 ? Math.max(b ? 1 : 0, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
  }
  function vaoMenu(m) {
    if (!SB.khoa) return;
    var moc = null;
    Array.prototype.forEach.call(m.children, function (b) { if (!moc && /Sao lưu/.test(b.textContent)) moc = b; });
    function chen(e) { m.insertBefore(e, moc); }
    if (!st.phien) {
      chen(h('button', { onclick: function () { App.ui.closeAll(); theDangNhap(); } }, ico('swap'), 'Đồng bộ 3 máy'));
      return;
    }
    m.classList.add('codb');
    var b = h('button', { class: 'dbtt', onclick: function () { if (st.het) theDangNhap(); else { if (tep.tat) { tep.tat = ''; tep.daLiet = false; } chay(); } } });
    veTT(b); chen(b);
    var ids = Object.keys(st.may).sort(function (a, c) { return st.may[c].luc - st.may[a].luc; });
    var ds = ids.map(function (id) { return st.may[id].ten + (id === mayId() ? ' (máy này)' : ''); }).join(' · ') || tenMay() + ' (máy này)';
    chen(h('div', { class: 'dbdong' }, h('b', null, 'Máy đang đăng nhập'), h('small', null, ds)));
    var dl = h('small', null, 'đang xem…'), thanh = h('i'), khung = h('div', { class: 'dbthanh' }, thanh), dl2 = h('small');
    khung.style.display = 'none';
    chen(h('div', { class: 'dbdong' }, h('b', null, 'Dung lượng kho chung'), khung, dl, dl2));
    goiCo('/rest/v1/rpc/apphoc_dung_luong', { method: 'POST', body: {} }).then(function (j) {
      j = j || {};
      var chu = 'Chữ và ảnh nhỏ ' + kichCo(j.byte || 0) + ' · ' + (j.anh || 0) + ' ảnh nhỏ';
      if (j.kho_byte == null) { // kho chưa chạy tệp SQL đợt 2
        dl.textContent = chu; dl2.textContent = 'Kho tệp cho ảnh lớn và ghi âm chưa bật, cần chạy tệp SQL đợt 2.'; return;
      }
      var GB = 1073741824, pt = j.kho_byte / GB * 100;
      khung.style.display = '';
      thanh.style.width = Math.max(pt ? 2 : 0, Math.min(100, pt)) + '%';
      khung.className = 'dbthanh' + (pt >= 95 ? ' do' : pt >= 80 ? ' cam' : '');
      dl.textContent = 'Ảnh lớn và ghi âm: đã dùng ' + kichCo(j.kho_byte) + ' trong 1 GB miễn phí · ' + (j.tep_so || 0) + ' tệp' +
        (j.kho_byte - (j.tep_byte || 0) > 1048576 ? ' (tính cả tệp của Sổ tay online)' : '');
      dl2.textContent = (pt >= 95 ? 'Kho sắp đầy, tệp mới có thể không lên được. ' : pt >= 80 ? 'Đã quá 80%, nên tính chuyện dọn bớt hoặc nâng gói. ' : '') + chu;
    }).catch(function () { dl.textContent = 'chưa xem được'; });
    chen(h('button', { onclick: function () { App.ui.closeAll(); theLichSu(); } }, ico('undo'), 'Lịch sử 30 ngày'));
    m.appendChild(h('button', { class: 'do', onclick: function () {
      App.ui.closeAll();
      var no = Object.keys(st.ban).length + (tep.tat ? 0 : tep.cho.length);
      App.ui.confirm((no ? 'Còn ' + no + ' mục chưa kịp đẩy lên kho chung. ' : '') + 'Đăng xuất khỏi máy này? Dữ liệu vẫn nằm lại trên máy, chỉ ngừng đồng bộ. ' + (st.phien.email || ''), 'Đăng xuất', dangXuat, true);
    } }, ico('back'), 'Đăng xuất khỏi máy này'));
  }
  function theDangNhap() {
    var s, email = h('input', { class: 'inp', type: 'email', placeholder: 'Email của Nam', autocomplete: 'username', autocapitalize: 'off', inputmode: 'email' });
    var mk = h('input', { class: 'inp', type: 'password', placeholder: 'Mật khẩu', autocomplete: 'current-password', style: { marginTop: '10px' } });
    var bao = h('p', { class: 'bao' }), nut = h('button', { class: 'btn xanh rong' }, 'Đăng nhập');
    if (st.phien && st.phien.email) email.value = st.phien.email;
    function vaoApp() {
      var v = email.value.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(v)) { email.classList.add('loi'); email.focus(); return; }
      if (!mk.value) { mk.classList.add('loi'); mk.focus(); return; }
      bao.textContent = ''; nut.disabled = true; nut.textContent = 'Đang vào…';
      goi('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: v, password: mk.value } }).then(vao).then(function () { s.close(); }).catch(function (e) {
        var m = e.message || 'Có lỗi';
        if (e.mang) m = 'Đang mất mạng, thử lại sau.';
        else if (e.ma === 429) m = 'Thử nhiều lần quá, chờ một phút rồi thử lại.';
        else if (e.ma === 400 || e.ma === 401 || e.ma === 403 || /invalid/i.test(m)) m = 'Email hoặc mật khẩu không đúng.';
        bao.textContent = m; nut.disabled = false; nut.textContent = 'Đăng nhập';
      });
    }
    nut.addEventListener('click', vaoApp);
    email.addEventListener('keydown', function (e) { if (e.key === 'Enter') mk.focus(); });
    mk.addEventListener('keydown', function (e) { if (e.key === 'Enter') vaoApp(); });
    s = App.ui.sheet('Đồng bộ 3 máy', h('div', { class: 'db' },
      h('p', null, 'Đăng nhập để iPhone, iPad và máy tính thấy cùng một nội dung. Mỗi máy làm một lần.'),
      email, mk, nut, bao,
      h('p', { class: 'nho' }, 'Chưa đăng nhập vẫn dùng được như bây giờ, dữ liệu nằm trên máy này.')));
    setTimeout(function () { (email.value ? mk : email).focus(); }, 250);
  }

  /* ---------- nối vào app ---------- */
  App.dongBo = {
    dangNhap: function () { return !!st.phien; },
    vaoMenu: function (m) { h = App.h; ico = App.ico; vaoMenu(m); },
    /* kho.js gọi sau mỗi lần lưu: soi xem khoá / bước nào vừa đổi, hẹn 3 giây sau đẩy lên */
    daLuu: function (anhMoi) {
      if (!st.phien || !st.moc || choChon) return;
      var cur = hienCo(), now = Date.now(), doi = false, k;
      for (k in cur) if (snap[k] !== cur[k]) { st.ban[k] = now; doi = true; }
      for (k in snap) if (cur[k] === undefined) { st.ban[k] = now; doi = true; }
      snap = cur;
      (anhMoi || []).forEach(function (a) { st.ban['anh:' + a] = now; doi = true; });
      if (!doi) return;
      cat();
      if (tt !== 'mat' && tt !== 'loi') datTT('dang');
      hen(3000);
      soatTep(); // ảnh lớn, ghi âm vừa thêm: xếp hàng tải lên, hiện nhãn trên ý ngay
    },
    /* đợt 2 */
    nhanTep: nhanTep,
    taiTep: taiTep,
    taiTruoc: taiTruoc,
    batDau: function () {
      h = App.h; ico = App.ico;
      if (!SB.khoa) return;
      tuLink();
      if (st.phien) {
        snap = hienCo();
        datTT(Object.keys(st.ban).length ? 'dang' : 'xong');
        chay();
      }
      window.addEventListener('online', function () { chay(); clearTimeout(tep.tHen); tep.tHen = setTimeout(chayTep, 1500); veNhan(); });
      window.addEventListener('offline', function () { if (st.phien) datTT('mat'); veNhan(); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) chay(); });
      setInterval(function () { if (!document.hidden) chay(); }, 60000);
    }
  };
})();
