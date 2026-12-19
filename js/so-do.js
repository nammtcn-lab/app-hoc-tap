/* Luồng 2 — sơ đồ ý của 1 bước: Dàn ý ⇄ Sơ đồ (cùng một cây), ảnh là 1 ý, tô màu, ghi âm.
   Nguyên tắc: mọi thanh nổi đều được tính vào "vùng an toàn", ý đang chọn luôn được kéo vào vùng đó → không bao giờ bị che. */
(function () {
  'use strict';
  var App = window.App, h = App.h;
  var P = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    dots: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
    dan: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/>',
    so: '<rect x="3" y="9.5" width="6" height="5" rx="1.5"/><rect x="15" y="3.5" width="6" height="4.5" rx="1.5"/><rect x="15" y="9.75" width="6" height="4.5" rx="1.5"/><rect x="15" y="16" width="6" height="4.5" rx="1.5"/><path d="M9 12h6M12 12V5.75h3M12 12v6.25h3"/>',
    cung: '<rect x="7" y="3.5" width="10" height="6" rx="2"/><path d="M12 9.5v5M12 17v4.5M9.75 19.25h4.5"/>',
    con: '<rect x="3" y="8" width="8" height="6" rx="2"/><path d="M11 11h4.5M18.5 8.5v5M16 11h5"/>',
    kep: '<path d="M19 11.5l-7.2 7.2a4.2 4.2 0 0 1-6-6L13 5.500a2.800 2.800 0 0 1 4 4l-7.200 7.200a1.400 1.400 0 0 1-2-2l6.700-6.700"/>',
    mau: '<path d="M12 3.500c3 3.700 5.500 6.800 5.500 10a5.500 5.500 0 0 1-11 0c0-3.200 2.500-6.300 5.500-10z"/>',
    undo: '<path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-3"/>',
    vua: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M9 21h6"/>',
    cot: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M9.500 5v14M5.800 9h1.600M5.800 12h1.600"/>',
    sua: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.500l4 4"/>',
    xoa: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    cong: '<path d="M12 5v14M5 12h14"/>',
    tru: '<path d="M5 12h14"/>',
    vao: '<path d="M4 6h16M11 12h9M11 18h9M4 10.500l3.500 3-3.500 3"/>',
    ra: '<path d="M4 6h16M11 12h9M11 18h9M7.500 10.500L4 13.500l3.500 3"/>',
    mic: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3"/>',
    anh: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4.500 3.500 3 3-2.500 5 4"/>',
    video: '<rect x="3" y="6.500" width="12.500" height="11" rx="2.500"/><path d="M15.500 10.500l5.500-3v9l-5.500-3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    chu: '<path d="M5 6h14M12 6v13"/>',
    grip: '<path d="M5 8h14M5 12h14M5 16h14"/>',
    dung: '<rect x="7" y="7" width="10" height="10" rx="2"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>'
  };
  function ic(n) { return h('span', { class: 'ic', html: '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>' }); }
  var MQ = window.matchMedia('(min-width:760px)');
  var MAU = ['vang', 'hong', 'ngoc'];
  var S = null;
  // Lịch sử hoàn tác giữ theo từng bước, sống qua lần vẽ lại màn (đồng bộ về, đổi bước rồi quay lại). Chỉ giữ 3 bước mở gần nhất cho nhẹ máy.
  var UNDO = {}, UNDO_THU = [];
  function lichSu(id) {
    UNDO_THU = UNDO_THU.filter(function (x) { return x !== id; }); UNDO_THU.push(id);
    while (UNDO_THU.length > 3) delete UNDO[UNDO_THU.shift()];
    return (UNDO[id] = (UNDO[id] || []).filter(function (u) { return typeof u === 'string' || !u.xong; }));
  }
  var MOI = '__moi'; // mã giả của dòng "+ Bước mới"
  var CHEP = null; // nhánh vừa chép / cắt: { goc: JSON của nhánh, so: số ý, txt: bản chữ, ghi: đã ghi được vào bộ nhớ tạm của máy }

  /* ---------- tiện ích ---------- */
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  // acts: [{ label, fn }] là các nút bấm ngay trên dòng báo (Mở bước, Hoàn tác); có nút thì dòng báo ở lại lâu hơn
  function toast(msg, acts) {
    var old = document.querySelector('.sd-toast'); if (old) old.remove();
    var t = h('div', { class: 'sd-toast' + (acts ? ' nut' : '') }, h('span', null, msg), (acts || []).map(function (a) {
      return h('button', { onclick: function () { t.remove(); a.fn(); } }, a.label);
    }));
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('tat'); setTimeout(function () { t.remove(); }, 300); }, acts ? 8000 : 2600);
  }
  function mmss(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function find(id, root) {
    var out = null;
    (function walk(n, p, i, depth) {
      if (out) return;
      if (n.id === id) { out = { node: n, parent: p, index: i, depth: depth }; return; }
      (n.children || []).forEach(function (c, j) { walk(c, n, j, depth + 1); });
    })(root || S.step.root, null, 0, 0);
    return out;
  }
  function inside(n, id) { return n.id === id || (n.children || []).some(function (c) { return inside(c, id); }); }
  function blank(n) { return !String(n.text || '').trim() && !n.img && !(n.media || []).length && !(n.children || []).length; }
  function prune(n) {
    n.media = n.media || []; n.children = (n.children || []).filter(function (c) { prune(c); return !blank(c); });
  }
  function newNode(o) {
    var n = { id: App.uid(), text: '', media: [], children: [] };
    for (var k in (o || {})) n[k] = o[k];
    return n;
  }
  function pushUndo() {
    S.undo.push(JSON.stringify(S.step.root));
    if (S.undo.length > 40) S.undo.shift();
  }
  function save() { App.save(); }
  function nhan(n) {
    var t = String(n.text || '').trim();
    if (!t) t = n.img ? 'ảnh' : 'ý mới';
    return t.length > 26 ? t.slice(0, 25) + '…' : t;
  }

  /* ---------- vòng đời ---------- */
  function dispose() {
    if (!S) return;
    stopRec(false);
    if (S.audio) { try { S.audio.pause(); } catch (e) {} }
    S.off.forEach(function (f) { f(); });
    S = null;
  }
  function on(target, ev, fn, opt) {
    target.addEventListener(ev, fn, opt);
    S.off.push(function () { target.removeEventListener(ev, fn, opt); });
  }
  window.addEventListener('hashchange', function () { if (!/^#\/buoc\//.test(location.hash)) dispose(); });

  App.views.soDo = function (el, stepId) {
    dispose();
    var step = App.data.steps[stepId];
    step.root = step.root || newNode({ text: step.title });
    prune(step.root);
    if (App.dongBo && App.dongBo.taiTruoc) App.dongBo.taiTruoc(step); // ghi âm thu ở máy khác: tải sẵn về
    S = { el: el, step: step, off: [], undo: lichSu(stepId), sel: null, nhom: [], editing: null, btn: {},
      mode: ls('hoc.mode') === 'dan' ? 'dan' : 'so', cardOn: ls('hoc.card') !== '0',
      view: { x: 0, y: 0, k: 1 }, wide: MQ.matches, rec: null, needFit: true };
    build();
    var onMQ = function () { if (S) { S.wide = MQ.matches; S.needFit = true; build(); } };
    if (MQ.addEventListener) { MQ.addEventListener('change', onMQ); S.off.push(function () { MQ.removeEventListener('change', onMQ); }); }
    on(window, 'resize', function () {
      if (S && S.wide && S.rongTo !== (window.innerWidth >= 1000)) { S.needFit = true; build(); return; } // iPad xoay ngang ⇄ dọc
      if (S && S.mode === 'so' && !S.editing) { clampCard(); keepVisible(); }
    });
    on(document, 'keydown', onKey);
    on(document, 'paste', onPaste);
  };

  /* ---------- khung ---------- */
  // zoom 2 ngón chỉ dành cho sơ đồ: không cho trình duyệt phóng cả trang làm xô lệch các thanh
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });

  function tb(name, icon, label, fn, extra) {
    var b = h('button', { class: 'tb' + (extra ? ' ' + extra : ''), 'aria-label': label, title: label, 'data-a': name,
      onclick: function (e) { e.stopPropagation(); fn(b); } },
      typeof icon === 'string' ? ic(icon) : icon);
    // không để nút cướp tiêu điểm của ô đang gõ (giữ bàn phím điện thoại)
    b.addEventListener('pointerdown', function (e) { if (name !== 'undo') e.preventDefault(); });
    S.btn[name] = b;
    return b;
  }
  function vach() { return h('i', { class: 'vach' }); }

  function build() {
    var el = S.el, st = S.step, d = App.data;
    var c = d.courses.filter(function (x) { return x.id === st.courseId; })[0];
    el.innerHTML = ''; S.btn = {};
    var root = h('div', { class: 'sd' + (S.wide ? ' rong' : '') });

    var undoB = tb('undo', 'undo', 'Hoàn tác', undo);
    var selB = [
      tb('sua', 'sua', 'Sửa chữ', function () { if (S.sel) startEdit(S.sel); }),
      tb('dam', h('b', { class: 'chuB' }, 'B'), 'Chữ đậm', toggleBold),
      tb('mau', 'mau', 'Tô màu', toggleMau),
      tb('kep', 'kep', 'Gắn ghi âm, ảnh, video, link', function () { S.cardOn = !S.cardOn; ls('hoc.card', S.cardOn ? '1' : '0'); updateUI(); keepVisible(); }),
      tb('ra', 'ra', 'Lùi ra', function () { indent(-1); }),
      tb('vao', 'vao', 'Lùi vào (thành ý con)', function () { indent(1); }),
      tb('xoa', 'xoa', 'Xoá ý', del)
    ];
    var ten = h('span', { class: 'sd-ten' }, 'Bước ' + st.num + ' · ' + st.title);
    var lui = h('a', { class: 'ibtn', href: '#/khoa/' + st.courseId, 'aria-label': 'Về lộ trình' }, ic('back'));
    var them = h('button', { class: 'ibtn', 'aria-label': 'Thêm', onclick: menuBuoc }, ic('dots'));
    S.ds = null; S.moDs = null;
    if (S.wide) {
      // iPad / máy tính: MỘT thanh ngang trên cùng chứa mọi nút; danh sách bước ẩn, bấm nút mới hiện
      // bảng danh sách bước đứng yên khi làm việc trên sơ đồ, chỉ ẩn khi bấm nút cột; nhớ mở / ẩn qua các bước
      var ds = h('nav', { class: 'sd-ds' + (ls('hoc.ds') === '1' ? ' mo' : '') },
        h('a', { class: 'sd-khoa', href: '#/khoa/' + st.courseId }, ic('back'), h('b', null, c ? c.name : 'Khoá học')));
      (c ? c.stages : []).forEach(function (sg, i) {
        ds.appendChild(h('div', { class: 'tn' }, h('span', { title: 'Kích đúp để đổi tên', ondblclick: function (e) { App.quanLy.suaTenChang(e.currentTarget, c.id, sg.id); } }, 'Chặng ' + (i + 1) + ' · ' + sg.name), App.quanLy.nutChang(c.id, sg.id)));
        sg.steps.forEach(function (sid) {
          var s = d.steps[sid]; if (!s) return;
          var tMo, ten = h('span', { class: 't', title: 'Kích đúp để đổi tên' }, s.title);
          ds.appendChild(h('a', { class: 'sd-b' + (sid === st.id ? ' on' : ''), href: '#/buoc/' + sid, 'data-sid': sid, draggable: 'false',
            onclick: function (e) { // chờ một nhịp xem có phải kích đúp (sửa tên) không rồi mới mở bước
              if (e.ctrlKey || e.metaKey || e.shiftKey) return;
              e.preventDefault(); clearTimeout(tMo);
              if (sid !== st.id) tMo = setTimeout(function () { App.go('#/buoc/' + sid); }, 260);
            },
            ondblclick: function (e) { e.preventDefault(); clearTimeout(tMo); App.quanLy.suaTenBuoc(ten, sid); } },
            h('span', { class: 'so' + (s.status === 'xong' ? ' xong' : '') }, s.num), ten, App.quanLy.nutBuoc(sid)));
        });
      });
      function moDs(on) {
        ds.classList.toggle('mo', on); ls('hoc.ds', on ? '1' : '0');
        if (S.btn.ds) S.btn.ds.classList.toggle('on', on);
        var ctx = S; setTimeout(function () { if (S === ctx && S.mode === 'so') keepVisible(); }, 230); // chờ bảng trượt xong rồi né ý đang chọn ra
      }
      // cuối bảng: bấm = tạo bước trống chưa đặt tên rồi mở nó; thả nhánh vào = nhánh thành bước mới
      ds.appendChild(h('button', { class: 'sd-b moi', 'data-sid': MOI, onclick: function () { var b = taoBuoc(); App.save(); App.go('#/buoc/' + b.id); } }, ic('cong'), h('span', { class: 't' }, 'Bước mới')));
      S.ds = ds; S.moDs = moDs;
      var mDan = tb('dan', h('span', { class: 'cn' }, ic('dan'), h('span', null, 'Dàn ý')), 'Dàn ý', function () { setMode('dan'); });
      var mSo = tb('so', h('span', { class: 'cn' }, ic('so'), h('span', null, 'Sơ đồ')), 'Sơ đồ', function () { setMode('so'); });
      // 5 nút gắn vào ý: màn ngang đủ rộng thì nằm luôn trên thanh, hẹp (iPad dọc) thì thành cột dọc sát mép phải
      S.rongTo = window.innerWidth >= 1000;
      var ganB = [
        tb('gMic', 'mic', 'Ghi âm vào ý đang chọn', function () { if (S.sel) startRec(S.sel); }),
        tb('gAnh', 'anh', 'Thêm ảnh vào ý đang chọn', function () { if (!S.sel) return; commitEdit(); S.fileFor = S.sel; S.fileAnh.click(); }),
        tb('gVideo', 'video', 'Gắn video vào ý đang chọn', function () { if (!S.sel) return; commitEdit(); S.fileFor = S.sel; S.fileVideo.click(); }),
        tb('gLink', 'link', 'Gắn link vào ý đang chọn', function () { if (!S.sel) return; commitEdit(); addLink(S.sel); }),
        tb('gChu', 'chu', 'Thêm ghi chú (ý con)', function () { if (S.sel) add('con'); })
      ];
      selB = selB.filter(function (b) { return b !== S.btn.kep; }); delete S.btn.kep;
      root.appendChild(h('div', { class: 'topbar pill sd-top' }, lui,
        tb('ds', 'cot', 'Danh sách bước', function () { moDs(!ds.classList.contains('mo')); }),
        ten, S.rongTo ? [h('span', { class: 'sd-gan' }, ganB), vach()] : null,
        h('span', { class: 'sd-che' }, mDan, mSo), vach(), selB,
        App.noi.co ? tb('noi', 'micro', 'Đọc thành chữ (mic)', noi) : null, vach(), undoB, them));
      S.ganDoc = S.rongTo ? null : h('div', { class: 'sd-gan doc pill' }, ganB);
      if (S.ganDoc) root.appendChild(S.ganDoc);
      root.appendChild(ds);
      S.btn.ds.classList.toggle('on', ds.classList.contains('mo'));
    } else {
      // điện thoại: hàng 1 quay lại · tên bước · đổi Dàn ý ⇄ Sơ đồ · hoàn tác · ···  /  hàng 2 sửa · đậm · màu · gắn · lùi · xoá
      root.appendChild(h('div', { class: 'topbar pill sd-top' }, lui, ten,
        tb('che', 'dan', 'Đổi Dàn ý ⇄ Sơ đồ', function () { setMode(S.mode === 'so' ? 'dan' : 'so'); }), undoB, them));
      root.appendChild(h('div', { class: 'sd-ngang pill' }, selB));
    }

    S.vp = h('div', { class: 'sd-vp' });
    root.appendChild(S.vp);
    S.chipSo = h('span');
    S.chip = h('div', { class: 'sd-nhom' }, S.chipSo, h('small', null, 'kéo để dời · Delete để xoá'), h('button', { onclick: function () { boNhom(); } }, 'Thôi'));
    root.appendChild(S.chip);
    S.card = h('div', { class: 'sd-card' });
    root.appendChild(S.card);
    S.mauPop = h('div', { class: 'sd-mau' },
      MAU.map(function (m) { return h('button', { class: 'm-' + m, 'aria-label': 'Màu ' + m, onpointerdown: function (e) { e.preventDefault(); }, onclick: function () { setMau(m); } }); }),
      h('button', { class: 'm-khong', 'aria-label': 'Bỏ màu', onpointerdown: function (e) { e.preventDefault(); }, onclick: function () { setMau(null); } }));
    root.appendChild(S.mauPop);
    S.fileAnh = h('input', { type: 'file', accept: 'image/*', multiple: '', hidden: '', onchange: function () { addImages(S.fileAnh.files, S.fileFor, S.fileDoi); S.fileDoi = false; S.fileAnh.value = ''; } });
    S.fileVideo = h('input', { type: 'file', accept: 'video/*', hidden: '', onchange: function () { addVideo(S.fileVideo.files[0], S.fileFor); S.fileVideo.value = ''; } });
    root.appendChild(S.fileAnh); root.appendChild(S.fileVideo);
    el.appendChild(root);
    bindVp();
    render();
  }

  function setMode(m) {
    if (S.mode === m) return;
    commitEdit();
    prune(S.step.root);
    if (S.sel && !find(S.sel)) S.sel = null;
    S.mode = m; ls('hoc.mode', m); S.needFit = true;
    render();
  }
  function render() {
    S.mauPop.classList.remove('mo');
    if (S.nhom.length) { S.nhom = S.mode === 'so' ? S.nhom.filter(function (id) { var f = find(id); return f && f.parent; }) : []; if (S.nhom.length < 2) S.nhom = []; }
    if (S.mode === 'dan') renderOutline(); else renderMap();
    updateUI();
    if (S.mode === 'so') { if (S.needFit) { fit(); S.needFit = false; } else keepVisible(); }
  }

  function updateUI() {
    if (!S) return;
    var f = S.sel && find(S.sel), n = f && f.node, b = S.btn;
    if (!f) S.sel = null;
    if (b.dan) { b.dan.classList.toggle('on', S.mode === 'dan'); b.so.classList.toggle('on', S.mode === 'so'); }
    if (b.che && b.che.getAttribute('data-m') !== S.mode) { // nút hiện biểu tượng của kiểu sẽ chuyển sang
      b.che.setAttribute('data-m', S.mode); b.che.innerHTML = ''; b.che.appendChild(ic(S.mode === 'so' ? 'dan' : 'so'));
    }
    ['sua', 'dam', 'mau', 'kep', 'ra', 'vao', 'xoa', 'gMic', 'gAnh', 'gVideo', 'gLink', 'gChu'].forEach(function (k) { if (b[k]) b[k].disabled = !n; });
    var nh = S.nhom.length > 1; // đang chọn nhiều ý: chỉ còn đậm, màu, xoá (và kéo, chép, cắt)
    if (nh) ['sua', 'kep', 'ra', 'vao', 'gMic', 'gAnh', 'gVideo', 'gLink', 'gChu'].forEach(function (k) { if (b[k]) b[k].disabled = true; });
    if (n && !nh) {
      var isRoot = !f.parent;
      b.xoa.disabled = isRoot;
      b.ra.disabled = isRoot || !f.parent || !find(f.parent.id).parent;
      b.vao.disabled = isRoot || f.index === 0;
    }
    b.dam.classList.toggle('on', !!(n && n.bold));
    if (b.kep) b.kep.classList.toggle('on', !!(n && S.cardOn));
    b.undo.disabled = !S.undo.length;
    if (b.vua) b.vua.disabled = S.mode !== 'so';
    if (b.to) { b.to.disabled = b.nho.disabled = S.mode !== 'so'; }
    if (!n) S.mauPop.classList.remove('mo');
    S.vp.classList.toggle('dan', S.mode === 'dan');
    if (S.chip) { S.chip.classList.toggle('mo', nh); if (nh) S.chipSo.textContent = 'Đã chọn ' + S.nhom.length + ' ý'; }
    renderCard();
    posOv();
  }

  /* ---------- thao tác trên cây ---------- */
  // part: với ý có ảnh, đang chọn khối 'anh' hay khối 'chu'
  function select(id, noScroll, part) {
    part = part || 'anh';
    if (S.nhom.length) { S.nhom = []; S.sel = null; Array.prototype.forEach.call(S.vp.querySelectorAll('.nhom'), function (e) { e.classList.remove('nhom'); }); if (!id) updateUI(); }
    if (S.sel === id && S.part === part) return;
    S.sel = id; S.part = part;
    S.mauPop.classList.remove('mo');
    Array.prototype.forEach.call(S.vp.querySelectorAll('.chon'), function (e) { e.classList.remove('chon', 'p-chu'); });
    var e = id && S.vp.querySelector('[data-id="' + id + '"]');
    if (e) { e.classList.add('chon'); e.classList.toggle('p-chu', part === 'chu'); }
    updateUI();
    if (!noScroll) keepVisible();
  }
  /* ---------- chọn nhiều ý (máy tính: Shift / Ctrl bấm từng ý, Shift kéo khung) ---------- */
  function dsChon() { return S.nhom.length > 1 ? S.nhom.slice() : S.sel ? [S.sel] : []; }
  // bỏ ý nằm trong một ý khác cũng đang chọn (đi theo cha là đủ), bỏ ý gốc, xếp theo thứ tự trên sơ đồ
  function ngon(ids) {
    var out = [];
    (function w(n, top) {
      if (ids.indexOf(n.id) >= 0 && top) { out.push(n.id); return; }
      (n.children || []).forEach(function (c) { w(c, true); });
    })(S.step.root, false);
    return out;
  }
  function datNhom(ids) {
    ids = ids.filter(function (id, i) { var f = find(id); return f && f.parent && ids.indexOf(id) === i; });
    S.nhom = ids.length > 1 ? ids : [];
    S.sel = ids.length ? ids[ids.length - 1] : null; S.part = 'anh';
    veNhom(); updateUI();
  }
  function veNhom() {
    Object.keys(S.nodes || {}).forEach(function (id) {
      S.nodes[id].classList.toggle('nhom', S.nhom.indexOf(id) >= 0);
      S.nodes[id].classList.toggle('chon', !S.nhom.length && id === S.sel);
    });
  }
  function themBot(id) { // Shift / Ctrl bấm: thêm ý vào nhóm, bấm lần nữa thì bớt ra
    var f = find(id); if (!f || !f.parent) return;
    var ds = dsChon().filter(function (x) { var q = find(x); return q && q.parent; }), i = ds.indexOf(id);
    if (i >= 0) ds.splice(i, 1); else ds.push(id);
    datNhom(ds);
  }
  function boNhom() { if (!S.nhom.length) return false; var giu = S.sel; S.nhom = []; S.sel = null; veNhom(); select(giu, true); return true; }
  function chonCon() {
    var f = S.sel && find(S.sel); if (!f || !(f.node.children || []).length) return;
    if (S.mode !== 'so') setMode('so');
    datNhom(f.node.children.map(function (c) { return c.id; }));
    if (S.nhom.length < 2) toast('Ý này chỉ có một ý con, Nam kéo thẳng ý con đó là được.');
  }
  function moveNhieu(ids, tid, how) {
    ids = ngon(ids);
    var t = find(tid);
    if (!t || !ids.length || ids.some(function (id) { return inside(find(id).node, tid); })) return;
    pushUndo();
    var nodes = ids.map(function (id) { return find(id).node; });
    ids.forEach(function (id) { var f = find(id); f.parent.children.splice(f.index, 1); });
    t = find(tid);
    if (how === 'con' || !t.parent) nodes.forEach(function (n) { t.node.children.push(n); });
    else Array.prototype.splice.apply(t.parent.children, [t.index + (how === 'sau' ? 1 : 0), 0].concat(nodes));
    S.nhom = ids.length > 1 ? ids : []; S.sel = ids[ids.length - 1]; save(); render();
  }

  function add(kind) {
    S.nhom = [];
    commitEdit();
    var root = S.step.root, f = (S.sel && find(S.sel)) || find(root.id);
    pushUndo();
    var n = newNode();
    if (kind === 'cung' && f.parent) f.parent.children.splice(f.index + 1, 0, n);
    else f.node.children.push(n);
    S.sel = n.id; save(); render();
    startEdit(n.id);
  }
  function del() {
    if (S.nhom.length > 1) {
      var ids = ngon(S.nhom), tong = 0;
      ids.forEach(function (id) { tong += 1 + count(find(id).node); });
      App.ui.confirm('Xoá ' + ids.length + ' ý đã chọn' + (tong > ids.length ? ' cùng ' + (tong - ids.length) + ' ý con của chúng?' : '?'), 'Xoá', function () {
        S.editing = null; pushUndo();
        ids.forEach(function (id) { var q = find(id); if (q && q.parent) q.parent.children.splice(q.index, 1); });
        S.nhom = []; S.sel = null; save(); render();
      }, true);
      return;
    }
    var f = S.sel && find(S.sel);
    if (!f || !f.parent) return;
    function go() {
      S.editing = null;
      pushUndo();
      f.parent.children.splice(f.index, 1);
      S.sel = f.parent.children[Math.max(0, f.index - 1)] ? f.parent.children[Math.max(0, f.index - 1)].id : f.parent.id;
      save(); render();
    }
    function giuCon() { // chỉ bỏ ý này: các ý con nhảy lên thế đúng chỗ của nó
      S.editing = null;
      pushUndo();
      var con = f.node.children;
      Array.prototype.splice.apply(f.parent.children, [f.index, 1].concat(con));
      S.nhom = con.length > 1 ? con.map(function (c) { return c.id; }) : []; S.sel = con[con.length - 1].id;
      save(); render();
    }
    var soCon = (f.node.children || []).length;
    if (!soCon) { go(); return; }
    var sh, rieng = f.node.img || (f.node.media || []).length;
    function nut(cls, ten, phu, fn) { return h('button', { class: cls, onclick: function () { sh.close(); fn(); } }, h('b', null, ten), h('small', null, phu)); }
    sh = App.ui.sheet('Xoá «' + nhan(f.node) + '»?', h('div', { class: 'sd-hoi' },
      nut('ch', 'Chỉ bỏ ý này, giữ ' + soCon + ' ý con', soCon + ' ý con nhảy lên nối thẳng vào «' + nhan(f.parent) + '»' + (rieng ? '; ảnh, ghi âm gắn riêng ở ý này sẽ mất' : ''), giuCon),
      nut('do', 'Xoá cả nhánh', 'ý này cùng ' + count(f.node) + ' ý con, kèm ảnh và ghi âm', go)));
  }
  function count(n) { var c = 0; (n.children || []).forEach(function (x) { c += 1 + count(x); }); return c; }
  function indent(dir) {
    var f = S.sel && find(S.sel);
    if (!f || !f.parent) return;
    var keepEdit = S.editing === S.sel;
    commitEdit(true);
    f = find(S.sel); if (!f) return;
    if (dir > 0) {
      if (f.index === 0) return;
      pushUndo();
      var prev = f.parent.children[f.index - 1];
      f.parent.children.splice(f.index, 1); prev.children.push(f.node);
    } else {
      var g = find(f.parent.id);
      if (!g.parent) return;
      pushUndo();
      f.parent.children.splice(f.index, 1);
      g.parent.children.splice(g.index + 1, 0, f.node);
    }
    save(); render();
    if (keepEdit || S.mode === 'dan') startEdit(S.sel, true);
  }
  function toggleBold() {
    var f = S.sel && find(S.sel); if (!f) return;
    pushUndo();
    var dam = !f.node.bold;
    dsChon().forEach(function (id) { var q = find(id); if (q) { q.node.bold = dam; refreshNode(q.node); } });
    save();
  }
  function toggleMau(btn) {
    var p = S.mauPop;
    if (p.classList.contains('mo')) { p.classList.remove('mo'); return; }
    var r = btn.getBoundingClientRect();
    p.classList.add('mo');
    { p.style.left = Math.max(8, Math.min(window.innerWidth - p.offsetWidth - 8, r.left + r.width / 2 - p.offsetWidth / 2)) + 'px'; p.style.top = (r.bottom + 8) + 'px'; }
  }
  function setMau(m) {
    var f = S.sel && find(S.sel); if (!f) return;
    pushUndo();
    S.mauPop.classList.remove('mo');
    dsChon().forEach(function (id) { var q = find(id); if (!q) return; if (m) q.node.color = m; else delete q.node.color; refreshNode(q.node); });
    save();
  }
  function refreshNode(n) {
    // đổi kiểu dáng mà không dựng lại (giữ con trỏ khi đang gõ)
    var e = S.vp.querySelector('[data-id="' + n.id + '"]');
    if (e) {
      MAU.forEach(function (m) { e.classList.toggle('m-' + m, n.color === m); });
      e.classList.toggle('dam', !!n.bold);
    }
    if (S.mode === 'so') layout();
    updateUI();
  }
  function undo() {
    if (!S.undo.length) return;
    S.editing = null;
    var u;
    do { u = S.undo.pop(); } while (u && typeof u !== 'string' && u.xong); // lần chuyển đã được hoàn tác từ bước bên kia rồi thì bỏ qua
    if (!u) { updateUI(); return; }
    var cu = document.querySelector('.sd-toast.nut'); if (cu) cu.remove(); // dòng báo có nút Hoàn tác của lần trước không còn đúng nữa
    if (typeof u !== 'string') traVe(u); else S.step.root = JSON.parse(u);
    if (S.sel && !find(S.sel)) S.sel = null;
    save(); render();
  }

  /* hoàn tác một lần chuyển nhánh sang bước khác. Bấm ở bước gửi hay bước nhận đều được: nhánh (kể cả phần đã sửa thêm) về lại đúng chỗ cũ.
     Lịch sử của bước bên kia được xoá, vì các bản chụp cũ ở đó không còn khớp (hoàn tác tiếp sẽ làm mất hoặc nhân đôi nhánh). */
  function traVe(u) {
    var st = App.data.steps, d = st[u.sid], src = st[u.tu], ve = [];
    u.xong = true;
    if (d && d.root && src && src.root) u.ds.forEach(function (o) {
      var q = find(o.nid, d.root); if (!q) return;
      if (q.parent) q.parent.children.splice(q.index, 1);
      else { // ý này đã thành ý gốc của bước mới: trả ý về, bước kia lại là bước trống chưa đặt tên
        d.title = 'Bước mới'; d.chuaTen = true; d.root = newNode({ text: d.title });
        if (u.goc) { if (u.goc.color) q.node.color = u.goc.color; if (u.goc.bold) q.node.bold = u.goc.bold; }
      }
      var p = find(o.pid, src.root), cha = p ? p.node : src.root;
      cha.children = cha.children || [];
      cha.children.splice(Math.min(o.idx, cha.children.length), 0, q.node);
      ve.push(o.nid);
    });
    if (!ve.length) { toast('Nhánh không còn ở bước kia nên không đưa về được.'); return; }
    var kia = S.step.id === u.tu ? u.sid : u.tu;
    if (UNDO[kia]) UNDO[kia].length = 0;
    if (S.step.id === u.tu) { S.nhom = ve.length > 1 ? ve : []; S.sel = ve[ve.length - 1]; }
    else toast('Đã đưa nhánh về bước ' + src.num + '.', [{ label: 'Mở bước ' + src.num, fn: function () { App.go('#/buoc/' + u.tu); } }]);
  }

  /* ---------- phần tử 1 ý (dùng cho cả sơ đồ và dàn ý) ---------- */
  /* nhãn nhỏ trên ý: ảnh lớn / ghi âm đang tải lên kho chung bao nhiêu phần trăm, hoặc chờ có mạng (js/dong-bo.js tự cập nhật chữ) */
  function nhanTep(n) {
    if (!App.dongBo || !App.dongBo.nhanTep) return null;
    var ids = [];
    if (n.imgId) ids.push(n.imgId);
    if (n.imgAnn) ids.push(n.imgAnn);
    (n.media || []).forEach(function (m) { if (m.kind === 'audio') ids.push(m.id); });
    if (!ids.length) return null;
    return h('span', { class: 'tl', 'data-tl': ids.join(' ') }, App.dongBo.nhanTep(ids));
  }
  function chips(n) {
    return (n.media || []).map(function (m) {
      var lab = m.kind === 'audio' ? mmss(m.dur) : m.kind === 'video' ? (m.dur ? mmss(m.dur) : 'video') : 'link';
      return h('span', { class: 'mc ' + m.kind, 'data-m': m.id }, ic(m.kind === 'audio' ? 'mic' : m.kind), lab);
    });
  }
  function txEl(n) {
    var tx = h('span', { class: 'tx', spellcheck: 'false' }, n.text || '');
    tx.addEventListener('keydown', function (e) { txKey(e, n.id, tx); });
    tx.addEventListener('input', function () {
      if (S.editing !== n.id) return;
      if (!S.typed) { S.typed = true; pushUndo(); S.btn.undo.disabled = false; }
      var f = find(n.id); if (f) f.node.text = tx.textContent.replace(/\n/g, ' ');
      clearTimeout(S.tSave); S.tSave = setTimeout(save, 400);
      if (S.mode === 'so') { layout(); keepVisible(); }
    });
    tx.addEventListener('blur', function () { if (S && S.editing === n.id && !S.keepFocus) commitEdit(); });
    tx.addEventListener('focus', function () { if (S.mode === 'dan' && S.editing !== n.id) startEdit(n.id, true, true); });
    return tx;
  }
  function txKey(e, id, tx) {
    if (S.editing !== id) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      var f = find(id), empty = !tx.textContent.trim();
      if (empty && f && blank(f.node) && f.parent) {
        if (S.mode === 'dan' && find(f.parent.id).parent) { indent(-1); return; } // Enter trên dòng trống = lùi ra
        commitEdit(); return;
      }
      commitEdit(true); add(f && f.parent ? 'cung' : 'con');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (S.mode === 'dan') indent(e.shiftKey ? -1 : 1);
      else { commitEdit(true); add('con'); }
    } else if (e.key === 'Escape') {
      e.preventDefault(); commitEdit(); tx.blur();
    } else if (e.key === 'Backspace' && S.mode === 'dan' && !tx.textContent) {
      var g = find(id);
      if (g && g.parent && blank(g.node)) {
        e.preventDefault();
        var rows = Array.prototype.slice.call(S.vp.querySelectorAll('.orow')), i = rows.indexOf(tx.closest('.orow'));
        var prevId = i > 0 ? rows[i - 1].getAttribute('data-id') : null;
        S.editing = null; pushUndo(); g.parent.children.splice(g.index, 1); S.sel = prevId; save(); render();
        if (prevId) startEdit(prevId, true);
      }
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && S.mode === 'dan') {
      var rs = Array.prototype.slice.call(S.vp.querySelectorAll('.orow')), k = rs.indexOf(tx.closest('.orow')) + (e.key === 'ArrowUp' ? -1 : 1);
      if (rs[k]) { e.preventDefault(); commitEdit(true); startEdit(rs[k].getAttribute('data-id'), true); }
    }
  }
  // mic: đọc thành chữ vào ý đang chọn (máy tính / iPad)
  function noi() {
    if (App.noi.dang()) { App.noi.stop(); return; }
    if (!S.sel) { toast('Chạm chọn một ý trước rồi bấm mic.'); return; }
    if (S.editing !== S.sel) startEdit(S.sel, true);
    var id = S.editing, e = S.vp.querySelector('[data-id="' + id + '"]'), tx = e && e.querySelector('.tx');
    if (!tx) return;
    var base = tx.textContent, ctx = S;
    if (base && !/\s$/.test(base)) base += ' ';
    S.btn.noi.classList.add('on', 'nghe'); if (S.ovM) S.ovM.classList.add('nghe');
    App.noi.start(function (fin, it) {
      if (S !== ctx || S.editing !== id) { App.noi.stop(); return; }
      tx.textContent = base + (fin + it).replace(/^\s+/, '');
      tx.dispatchEvent(new Event('input', { bubbles: true }));
      var r = document.createRange(); r.selectNodeContents(tx); r.collapse(false);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }, function (err) {
      if (S === ctx && S.btn.noi) S.btn.noi.classList.remove('on', 'nghe');
      if (S === ctx && S.ovM) S.ovM.classList.remove('nghe');
      var m = App.noi.loi(err); if (m) toast(m);
    });
  }
  function startEdit(id, caretEnd, fromFocus) {
    if (S.editing && S.editing !== id) commitEdit(true);
    var e = S.vp.querySelector('[data-id="' + id + '"]'); if (!e) return;
    var tx = e.querySelector('.tx');
    S.editing = id; S.typed = false;
    if (S.sel !== id || S.part !== 'chu') select(id, true, 'chu');
    e.classList.add('sua');
    tx.setAttribute('contenteditable', 'true');
    if (!fromFocus) {
      S.keepFocus = true; tx.focus(); S.keepFocus = false;
      var r = document.createRange(); r.selectNodeContents(tx);
      if (caretEnd) r.collapse(false);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    if (S.mode === 'so') { layout(); keepVisible(); }
  }
  function commitEdit(quiet) {
    if (!S || !S.editing) return;
    if (App.noi.dang()) App.noi.stop();
    var id = S.editing; S.editing = null;
    clearTimeout(S.tSave);
    var e = S.vp.querySelector('[data-id="' + id + '"]'), f = find(id);
    if (e) {
      e.classList.remove('sua');
      var tx = e.querySelector('.tx');
      if (S.mode === 'so') tx.removeAttribute('contenteditable');
      if (f) { f.node.text = tx.textContent.replace(/\s+/g, ' ').trim(); if (S.mode === 'so') tx.textContent = f.node.text; }
      var kc = e.querySelector('.kh.chu');
      if (kc && f) kc.classList.toggle('trong', !f.node.text && !(f.node.media || []).length);
    }
    if (f && f.parent && blank(f.node) && S.mode === 'so') {
      f.parent.children.splice(f.index, 1);
      if (!S.typed) S.undo.pop(); // ý vừa thêm rồi bỏ trống: coi như chưa thêm
      S.sel = f.parent.id;
      save(); if (!quiet) render(); else { if (e) e.remove(); }
      return;
    }
    save();
    if (S.mode === 'so' && !quiet) { layout(); updateUI(); }
  }

  /* ---------- SƠ ĐỒ ---------- */
  /* ---------- thu gọn / mở nhánh: node.gon = true là đang thu gọn (lưu cùng ý, đồng bộ sang máy khác) ---------- */
  function moToi(id) { // ý đang chọn nằm trong nhánh thu gọn thì mở các nhánh bọc ngoài nó ra
    (function w(n) {
      if (n.id === id) return true;
      var co = (n.children || []).some(w);
      if (co && n.gon) delete n.gon;
      return co;
    })(S.step.root);
  }
  function doiGon(id, gon) {
    var f = find(id); if (!f || !f.parent || !(f.node.children || []).length) return;
    commitEdit();
    f = find(id); if (!f) return;
    if (gon === undefined) gon = !f.node.gon;
    if (gon) { f.node.gon = true; if (S.sel && S.sel !== id && inside(f.node, S.sel)) S.sel = id; S.nhom = []; }
    else delete f.node.gon;
    save(); render();
  }
  function gonHet(gon) {
    commitEdit();
    (function w(n, d) { if (d && gon && (n.children || []).length) n.gon = true; else delete n.gon; (n.children || []).forEach(function (c) { w(c, d + 1); }); })(S.step.root, 0);
    if (gon) { S.sel = null; S.nhom = []; }
    S.needFit = true; save(); render();
  }
  function renderMap() {
    if (S.sel) moToi(S.sel);
    var vp = S.vp;
    vp.innerHTML = ''; vp.scrollTop = 0; vp.scrollLeft = 0;
    S.world = h('div', { class: 'sd-world' });
    S.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    S.svg.setAttribute('class', 'sd-day');
    S.world.appendChild(S.svg);
    S.nodes = {};
    (function mk(n, depth) {
      var coAnh = !!(n.img && depth);
      var cls = 'nd' + (depth === 0 ? ' goc' : '') + (n.color ? ' m-' + n.color : '') + (n.bold ? ' dam' : '') +
        (coAnh ? ' co-anh' + (n.txPos === 'tren' ? ' tx-tren' : '') : '') + (S.nhom.indexOf(n.id) >= 0 ? ' nhom' : S.sel === n.id && !S.nhom.length ? ' chon' + (S.part === 'chu' ? ' p-chu' : '') : '');
      // ý có ảnh: ảnh vuông và chữ là 2 khối riêng trong cùng một ý
      var e = coAnh
        ? h('div', { class: cls, 'data-id': n.id },
            h('div', { class: 'kh anh' }, h('img', { src: n.img, alt: '', draggable: 'false' })),
            h('div', { class: 'kh chu' + (!n.text && !(n.media || []).length ? ' trong' : '') }, txEl(n), chips(n)))
        : h('div', { class: cls, 'data-id': n.id }, txEl(n), chips(n));
      var tl = nhanTep(n); if (tl) (coAnh ? e.querySelector('.kh.anh') : e).appendChild(tl);
      S.world.appendChild(e); S.nodes[n.id] = e;
      if (!(n.gon && depth)) (n.children || []).forEach(function (c) { mk(c, depth + 1); }); // nhánh đang thu gọn: không vẽ ý con
    })(S.step.root, 0);
    vp.appendChild(S.world);
    // nút nổi quanh ý đang chọn: dấu cộng bên phải (ý con), bên dưới (ý cùng cấp), 3 nút tròn của ảnh
    function ob(icon, label, fn, extra) {
      var b = h('button', { class: 'sd-ob' + (extra ? ' ' + extra : ''), 'aria-label': label, title: label, onclick: function (e) { e.stopPropagation(); fn(); } }, ic(icon));
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); });
      return b;
    }
    S.ovR = ob('cong', 'Thêm ý con', function () { add('con'); }, 'plus r');
    S.ovB = ob('cong', 'Thêm ý cùng cấp bên dưới', function () { add('cung'); }, 'plus b');
    S.ov3 = h('div', { class: 'sd-nut3' },
      ob('vua', 'Xem tràn màn hình, ghi chú lên ảnh', function () { var f = S.sel && find(S.sel); if (f) lightbox(f.node); }),
      ob('anh', 'Đổi ảnh', function () { commitEdit(); S.fileFor = S.sel; S.fileDoi = true; S.fileAnh.click(); }),
      ob('xoa', 'Gỡ ảnh', removeImg, 'do'));
    // máy tính / iPad: nút mic ngay cạnh ý đang sửa chữ, khỏi rê chuột lên thanh trên cùng
    S.ovM = App.noi.co && S.wide ? ob('micro', 'Đọc thành chữ (mic)', noi, 'mic' + (App.noi.dang() ? ' nghe' : '')) : null;
    vp.appendChild(S.ovR); vp.appendChild(S.ovB); vp.appendChild(S.ov3); if (S.ovM) vp.appendChild(S.ovM);
    layout();
  }
  function posOv() {
    if (!S || !S.ovR || S.mode !== 'so' || !S.ovR.parentNode) return;
    var e = S.nhom.length < 2 && S.sel && S.nodes && S.nodes[S.sel], f = e && find(S.sel);
    var im = f && S.part !== 'chu' && !S.editing && e.querySelector('.kh.anh');
    S.ovR.style.display = f && !(f.node.gon && f.parent && (f.node.children || []).length) ? '' : 'none'; // nhánh đang thu gọn: chỗ đó là vòng tròn số
    S.ovB.style.display = f && f.parent ? '' : 'none';
    S.ov3.style.display = im ? '' : 'none';
    var sua = S.ovM && f && S.editing === S.sel;
    if (S.ovM) S.ovM.style.display = sua ? '' : 'none';
    if (!f) return;
    var v = S.vp.getBoundingClientRect(), r = e.getBoundingClientRect();
    S.ovR.style.left = (r.right - v.left - 7) + 'px'; S.ovR.style.top = (r.top + r.height / 2 - v.top - 12) + 'px';
    S.ovB.style.left = (r.left + r.width / 2 - v.left - 12) + 'px'; S.ovB.style.top = (r.bottom - v.top - 9) + 'px';
    if (sua) { var c = (e.querySelector('.kh.chu') || e).getBoundingClientRect();
      S.ovM.style.left = (Math.max(c.left + c.width / 2 + 22, c.right - 40) - v.left) + 'px'; S.ovM.style.top = (c.bottom - v.top - 11) + 'px'; }
    if (im) { var q = im.getBoundingClientRect(); S.ov3.style.left = (q.left - v.left + 6) + 'px'; S.ov3.style.top = (q.top - v.top - 17) + 'px'; }
  }
  function removeImg() {
    var f = S.sel && find(S.sel); if (!f || !f.node.img) return;
    commitEdit(); f = find(S.sel); if (!f) return;
    pushUndo();
    delete f.node.img; delete f.node.imgId; delete f.node.txPos; xoaGhiChu(f.node);
    if (f.parent && blank(f.node)) { f.parent.children.splice(f.index, 1); S.sel = f.parent.id; }
    save(); render();
  }
  function layout() {
    var G = 46, GY = 16, sz = {}, sub = {}, pos = {}, path = '', coCon = [];
    function measure(n) { var e = S.nodes[n.id]; if (!e) return; sz[n.id] = { w: e.offsetWidth, h: e.offsetHeight }; (n.children || []).forEach(measure); }
    function subH(n) {
      var k = (n.children || []).filter(function (c) { return sz[c.id]; }), t = 0;
      k.forEach(function (c, i) { t += subH(c) + (i ? GY : 0); });
      return (sub[n.id] = Math.max(sz[n.id].h, t));
    }
    function kidsH(n) { var t = 0; (n.children || []).forEach(function (c, i) { if (sz[c.id]) t += sub[c.id] + (i ? GY : 0); }); return t; }
    var maxX = 0;
    function place(n, x, y) {
      var s = sz[n.id];
      pos[n.id] = { x: x, y: y + (sub[n.id] - s.h) / 2, w: s.w, h: s.h };
      maxX = Math.max(maxX, x + s.w + (n.gon && sz[n.id] && n !== S.step.root && (n.children || []).length ? 34 : 0));
      if (n !== S.step.root && (n.children || []).length) coCon.push(n);
      var cy = y + (sub[n.id] - kidsH(n)) / 2;
      (n.children || []).forEach(function (c) { if (!sz[c.id]) return; place(c, x + s.w + G, cy); cy += sub[c.id] + GY; });
    }
    var root = S.step.root;
    measure(root); if (!sz[root.id]) return;
    subH(root); place(root, 0, 0);
    (function lines(n) {
      var p = pos[n.id], kids = (n.children || []).filter(function (c) { return pos[c.id]; });
      var x0 = p.x + p.w, ym = p.y + p.h / 2, xt = x0 + 28; // 28 = tâm của vòng tròn thu gọn
      if (!kids.length) { if (n.gon && (n.children || []).length) path += 'M' + x0 + ' ' + ym + 'H' + (x0 + 12); return; }
      var ys = kids.map(function (c) { return pos[c.id].y + pos[c.id].h / 2; });
      path += 'M' + x0 + ' ' + ym + 'H' + xt + 'M' + xt + ' ' + Math.min(ym, ys[0]) + 'V' + Math.max(ym, ys[ys.length - 1]);
      kids.forEach(function (c, i) { path += 'M' + xt + ' ' + ys[i] + 'H' + pos[c.id].x; lines(c); });
    })(root);
    Object.keys(pos).forEach(function (id) { var e = S.nodes[id]; e.style.left = pos[id].x + 'px'; e.style.top = pos[id].y + 'px'; });
    // vòng tròn thu gọn / mở nhánh (kiểu Lark): nằm ngay sau ý trong DOM để CSS bắt được lúc rê chuột hoặc đang chọn ý đó
    Array.prototype.forEach.call(S.world.querySelectorAll('.sd-gon'), function (x) { x.remove(); });
    coCon.forEach(function (n) {
      var p = pos[n.id], so = n.gon ? count(n) : 0, nhan = n.gon ? 'Mở ' + so + ' ý đang ẩn' : 'Thu gọn nhánh';
      var b = h('button', { class: 'sd-gon' + (n.gon ? ' dong' : ''), 'aria-label': nhan, title: nhan, onclick: function (e) { e.stopPropagation(); doiGon(n.id); } }, n.gon ? String(so) : '');
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      b.style.left = (p.x + p.w + (n.gon ? 12 : 20)) + 'px'; b.style.top = (p.y + p.h / 2 - (n.gon ? 10 : 8)) + 'px';
      S.world.insertBefore(b, S.nodes[n.id].nextSibling);
    });
    S.ws = { w: maxX, h: sub[root.id] };
    S.pos = pos;
    S.world.style.width = S.ws.w + 'px'; S.world.style.height = S.ws.h + 'px';
    S.svg.setAttribute('width', S.ws.w); S.svg.setAttribute('height', S.ws.h);
    S.svg.innerHTML = '<path d="' + path + '" fill="none" stroke="#7aa2f0" stroke-width="1.5" stroke-linecap="round"/>';
    posOv();
  }
  /* vùng an toàn của khung sơ đồ (toạ độ trong vp): trừ thanh đen, thanh dọc, thẻ Thêm vào ý */
  function safe() {
    var v = S.vp.getBoundingClientRect();
    var s = { l: 14, t: 14, r: v.width - 14, b: v.height - 14 };
    if (S.ds && S.ds.classList.contains('mo')) { // bảng danh sách bước đang mở: coi như mép trái
      var dl = S.ds.getBoundingClientRect().right - v.left + 12;
      if (s.r - dl >= 160) s.l = Math.max(s.l, dl);
    }
    if (S.ganDoc) s.r = Math.min(s.r, S.ganDoc.getBoundingClientRect().left - v.left - 12);
    if (window.visualViewport) s.b = Math.min(s.b, window.visualViewport.offsetTop + window.visualViewport.height - v.top - 8); // bàn phím
    if (S.card && S.card.classList.contains('mo')) {
      var c = S.card.getBoundingClientRect();
      if (c.top + c.height / 2 > v.top + (s.b + 14) / 2) s.b = Math.min(s.b, c.top - v.top - 10); // nửa dưới của phần còn nhìn thấy
      else s.t = Math.max(s.t, c.bottom - v.top + 10);
    }
    if (s.b - s.t < 80) s.b = s.t + 80;
    return s;
  }
  function applyView() {
    var v = S.view;
    S.world.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px) scale(' + v.k + ')';
    if (S.zoomLbl) S.zoomLbl.textContent = Math.round(v.k * 100) + '%';
    posOv();
  }
  function fit() {
    if (S.mode !== 'so' || !S.ws) return;
    var s = safe(), w = s.r - s.l, hh = s.b - s.t;
    var k = Math.max(S.wide ? 0.6 : 0.7, Math.min(1, w / S.ws.w, hh / S.ws.h));
    S.view.k = k;
    S.view.x = s.l + Math.max(0, (w - S.ws.w * k) / 2);
    S.view.y = s.t + Math.max(0, (hh - S.ws.h * k) / 2);
    if (S.ws.h * k > hh && S.pos) { // cao quá: đưa ý gốc vào giữa
      var r = S.pos[S.step.root.id];
      S.view.y = s.t + hh / 2 - (r.y + r.h / 2) * k;
    }
    applyView(); keepVisible();
  }
  function zoomBy(f, cx, cy) {
    var v = S.view, s = safe();
    if (cx == null) { cx = (s.l + s.r) / 2; cy = (s.t + s.b) / 2; }
    var k = Math.max(0.35, Math.min(2.5, v.k * f));
    v.x = cx - (cx - v.x) * k / v.k; v.y = cy - (cy - v.y) * k / v.k; v.k = k;
    applyView();
  }
  function keepVisible() {
    if (!S || S.mode !== 'so' || !S.pos) return;
    applyView();
    var p = S.sel && S.pos[S.sel]; if (!p) return;
    var s = safe(), v = S.view;
    // chừa chỗ cho dấu cộng (phải, dưới) và 3 nút tròn của ảnh (trên)
    var l = v.x + p.x * v.k, t = v.y + p.y * v.k - 20, r = l + p.w * v.k + 26, b = t + 20 + p.h * v.k + 26;
    if (r > s.r) v.x -= r - s.r;
    if (l + (r > s.r ? s.r - r : 0) < s.l) v.x += s.l - (l + (r > s.r ? s.r - r : 0));
    if (b > s.b) { v.y -= b - s.b; t -= b - s.b; }
    if (t < s.t) v.y += s.t - t;
    applyView();
  }

  /* chạm, kéo, chụm trên sơ đồ */
  function bindVp() {
    var vp = S.vp, pts = {}, g = null, lastTap = { id: null, t: 0 };
    function np() { return Object.keys(pts).length; }
    function thoiKeo(x) { // dọn mọi thứ đang hiện của một lần kéo
      if (!x) return;
      if (x.lp) clearTimeout(x.lp);
      if (x.troi) clearInterval(x.troi);
      if (x.ghost) x.ghost.remove();
      if (x.el) { x.el.classList.remove('rung', 'keo', 'dang-keo'); x.el.style.transform = ''; }
      Array.prototype.forEach.call(S.vp.querySelectorAll('.dang-keo'), function (q) { q.classList.remove('dang-keo'); });
      xoaCho();
    }
    S.huyKeo = function () { // Esc: bỏ lần kéo đang dở
      if (g && g.type === 'khung') { g.o.remove(); S.nhom = g.goc.length > 1 ? g.goc : []; veNhom(); g.type = 'bo'; g.moved = true; return true; }
      if (!g || (g.type !== 'drag' && g.type !== 'swap')) return false;
      thoiKeo(g); g.type = 'bo'; g.moved = true; return true;
    };
    vp.addEventListener('pointerdown', function (e) {
      if (S.mode !== 'so') return;
      if (e.target.closest && e.target.closest('[contenteditable="true"]')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { vp.setPointerCapture(e.pointerId); } catch (er) {}
      if (np() === 2) {
        thoiKeo(g);
        var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]];
        g = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
        return;
      }
      var nd = e.target.closest('.nd'), mc = e.target.closest('.mc');
      g = { type: nd ? 'node' : 'pan', id: nd && nd.getAttribute('data-id'), m: mc && mc.getAttribute('data-m'),
        x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, pid: e.pointerId, cham: e.pointerType !== 'mouse',
        them: e.shiftKey || e.ctrlKey || e.metaKey, khung: e.shiftKey && !nd };
      var kh = nd && e.target.closest('.kh'), f0 = nd && find(g.id);
      g.part = kh ? (kh.classList.contains('chu') ? 'chu' : 'anh') : null;
      // ý có cả ảnh lẫn chữ: giữ một khối cho rung lên rồi kéo ra ngoài để tách riêng khối đó
      g.coTach = !!(kh && f0 && f0.node.img && String(f0.node.text || '').trim());
      if (!g.them && (g.part === 'chu' || g.coTach)) { // giữ khối chữ rồi kéo lên / xuống ngay trong ý = đổi chữ nằm trên hay dưới ảnh
        var g0 = g;
        g.lp = setTimeout(function () { if (g === g0 && !g0.moved && g0.type === 'node') { g0.type = 'swap'; g0.el = kh; kh.classList.add('rung'); } }, 450);
      }
      if (S.editing) commitEdit();
    });
    vp.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !g) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (g.type === 'pinch') {
        var k = Object.keys(pts); if (k.length < 2) return;
        var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, r = vp.getBoundingClientRect();
        zoomBy(d / g.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); g.d = d;
        return;
      }
      if (e.pointerId !== g.pid || g.type === 'bo') return;
      if (g.type === 'swap') {
        var nr = S.nodes[g.id].getBoundingClientRect(), xa = Math.hypot(e.clientX - g.x0, e.clientY - g.y0);
        var ngoai = e.clientX < nr.left - 14 || e.clientX > nr.right + 14 || e.clientY < nr.top - 14 || e.clientY > nr.bottom + 14;
        if (g.coTach && (ngoai || (g.part === 'anh' && xa > 8))) { // ra khỏi ý: chỉ khối này đi theo tay
          var fn = find(g.id);
          g.el.classList.remove('rung', 'keo'); g.el.style.transform = '';
          g.type = 'drag'; g.tach = g.part; g.moved = true;
          g.ghost = h('div', { class: 'nd co-anh ma' + (fn.node.color ? ' m-' + fn.node.color : '') }, g.el.cloneNode(true));
          g.ghost.style.cssText = 'left:0;top:0;width:' + g.el.offsetWidth + 'px;transform-origin:0 0';
          S.vp.parentNode.appendChild(g.ghost); g.el.classList.add('dang-keo');
          g.troi = setInterval(troi, 16);
        } else {
          if (g.part !== 'chu') return;
          if (Math.abs(e.clientY - g.y0) > 4) { g.swMoved = true; g.el.classList.add('keo'); }
          if (g.swMoved) g.el.style.transform = 'translateY(' + (e.clientY - g.y0) / S.view.k + 'px)';
          return;
        }
      }
      if (!g.moved && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 8) return;
      if (!g.moved) {
        g.moved = true;
        if (g.lp) clearTimeout(g.lp);
        if (g.khung) { // Shift kéo từ chỗ trống: khung chọn nhiều ý
          g.type = 'khung'; g.goc = dsChon();
          g.o = h('div', { class: 'sd-khung' }); S.vp.parentNode.appendChild(g.o);
        } else if (g.type === 'node' && g.id !== S.step.root.id) {
          var src = S.nodes[g.id];
          g.type = 'drag';
          if (S.nhom.length > 1 && S.nhom.indexOf(g.id) >= 0) g.nhom = ngon(S.nhom); // kéo một ý trong nhóm = kéo cả nhóm
          g.ghost = src.cloneNode(true); g.ghost.classList.add('ma'); g.ghost.classList.remove('nhom');
          if (g.nhom) { g.ghost.appendChild(h('b', { class: 'dem' }, String(g.nhom.length))); g.nhom.forEach(function (id) { S.nodes[id].classList.add('dang-keo'); }); }
          g.ghost.style.cssText = 'left:0;top:0;width:' + src.offsetWidth + 'px;transform-origin:0 0';
          S.vp.parentNode.appendChild(g.ghost); src.classList.add('dang-keo');
          g.troi = setInterval(troi, 16);
        } else g.type = 'pan';
      }
      if (g.type === 'khung') {
        var x1 = Math.min(g.x0, e.clientX), x2 = Math.max(g.x0, e.clientX), y1 = Math.min(g.y0, e.clientY), y2 = Math.max(g.y0, e.clientY);
        g.o.style.cssText = 'left:' + x1 + 'px;top:' + y1 + 'px;width:' + (x2 - x1) + 'px;height:' + (y2 - y1) + 'px';
        var trongKhung = Object.keys(S.nodes).filter(function (id) {
          if (id === S.step.root.id) return false;
          var r = S.nodes[id].getBoundingClientRect();
          return r.left < x2 && r.right > x1 && r.top < y2 && r.bottom > y1;
        });
        g.goc.forEach(function (id) { if (trongKhung.indexOf(id) < 0) trongKhung.unshift(id); });
        g.ds = trongKhung;
        Object.keys(S.nodes).forEach(function (id) { S.nodes[id].classList.toggle('nhom', trongKhung.indexOf(id) >= 0); S.nodes[id].classList.remove('chon'); });
      } else if (g.type === 'pan') {
        S.view.x += e.clientX - g.lx; S.view.y += e.clientY - g.ly; applyView();
      } else if (g.type === 'drag') keoToi(e.clientX, e.clientY);
      g.lx = e.clientX; g.ly = e.clientY;
    });
    /* đang kéo: đặt ý nổi theo tay, tìm chỗ sẽ rơi, vẽ dấu báo */
    function keoToi(cx, cy) {
      var v = vp.getBoundingClientRect(), k = S.view.k * (g.cham ? 1 : 0.75), gw = g.ghost.offsetWidth * k, gh = g.ghost.offsetHeight * k;
      // cảm ứng: ý nổi phía trên ngón tay; chuột: ý thu nhỏ, treo dưới con trỏ. Cả hai đều không che chỗ sắp thả.
      var x = g.cham ? cx - gw / 2 : cx + 12, y = g.cham ? Math.max(v.top + 2, cy - gh - 26) : cy + 16;
      g.ghost.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')';
      var bd = buocDuoi(cx, cy); // đang ở trên bảng danh sách bước: thả là chuyển sang bước đó
      g.vungBuoc = !!bd; g.buoc = bd && bd.sid;
      if (bd) {
        g.tgt = null; xoaCho();
        if (bd.sid) {
          bd.el.classList.add('tha');
          var sb = App.data.steps[bd.sid], fk = find(g.id);
          var bao = h('div', { class: 'sd-bao' }, sb ? 'Chuyển sang bước ' + sb.num + ' · ' + sb.title : 'Tạo bước mới «' + (g.tach === 'anh' || !fk ? 'Bước mới' : nhan(fk.node)) + '»');
          S.vp.parentNode.appendChild(bao);
          var br = bd.el.getBoundingClientRect();
          bao.style.left = Math.max(6, Math.min(window.innerWidth - bao.offsetWidth - 6, br.left + 8)) + 'px';
          bao.style.top = (br.bottom + 6) + 'px';
        }
        return;
      }
      g.tgt = timCho(cx, cy);
      veCho(g.tgt, cx, g.cham ? y : cy - 8);
    }
    function trong(r, x, y, m) { return x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m; }
    function buocDuoi(cx, cy) {
      if (!S.ds) return null;
      if (!S.ds.classList.contains('mo')) { // bảng đang ẩn: kéo thẻ chạm nút cột là bảng mở ra
        if (!trong(S.btn.ds.getBoundingClientRect(), cx, cy, 6)) return null;
        S.moDs(true); return { sid: null };
      }
      if (!trong(S.ds.getBoundingClientRect(), cx, cy, 4)) return trong(S.btn.ds.getBoundingClientRect(), cx, cy, 6) ? { sid: null } : null;
      var hit = null;
      Array.prototype.forEach.call(S.ds.querySelectorAll('.sd-b[data-sid]'), function (a) {
        if (!hit && trong(a.getBoundingClientRect(), cx, cy, 4) && a.getAttribute('data-sid') !== S.step.id) hit = a;
      });
      return { sid: hit && hit.getAttribute('data-sid'), el: hit };
    }
    /* bắt dính ý gần nhất: không cần rê trúng vào ý, ở khoảng trống gần đó cũng nhận */
    function timCho(cx, cy) {
      var v = vp.getBoundingClientRect(), k = S.view.k, wx = (cx - v.left - S.view.x) / k, wy = (cy - v.top - S.view.y) / k;
      var src = find(g.id), best = null, bd = 1e9;
      if (!src || !S.pos) return null;
      Object.keys(S.pos).forEach(function (id) {
        if (!g.tach && inside(src.node, id)) return;
        if (g.nhom && g.nhom.some(function (x) { return inside(find(x).node, id); })) return;
        var p = S.pos[id], dx = Math.max(p.x - wx, 0, wx - p.x - p.w), dy = Math.max(p.y - wy, 0, wy - p.y - p.h), d = Math.hypot(dx, dy);
        if (d < bd) { bd = d; best = id; }
      });
      if (!best || bd * k > 60) return null;
      var p = S.pos[best], how;
      if (g.tach && best === g.id && bd === 0) return { id: best, how: 'huy' }; // đưa khối về lại ý cũ = thôi không tách
      if (best === S.step.root.id) how = 'con';
      else if (bd === 0) { var m = Math.min(p.h * 0.3, Math.max(10, p.h * 0.22)); how = wy < p.y + m ? 'truoc' : wy > p.y + p.h - m ? 'sau' : 'con'; }
      else if (wy < p.y) how = 'truoc';
      else if (wy > p.y + p.h) how = 'sau';
      else how = wx > p.x + p.w ? 'con' : wy < p.y + p.h / 2 ? 'truoc' : 'sau';
      return { id: best, how: how };
    }
    function xoaCho() {
      Array.prototype.forEach.call(vp.querySelectorAll('.tgt-con'), function (x) { x.classList.remove('tgt-con'); });
      Array.prototype.forEach.call(S.el.querySelectorAll('.sd-cho,.sd-bao'), function (x) { x.remove(); });
      Array.prototype.forEach.call(S.el.querySelectorAll('.sd-b.tha'), function (x) { x.classList.remove('tha'); });
    }
    function veCho(t, cx, gy) {
      xoaCho();
      if (!t || t.how === 'huy' || !S.pos[t.id]) return;
      var p = S.pos[t.id], f = find(t.id), o, ten = '«' + nhan(f.node) + '»';
      if (t.how === 'con') {
        S.nodes[t.id].classList.add('tgt-con');
        var kids = (f.node.children || []).filter(function (c) { return S.pos[c.id] && (g.tach || c.id !== g.id); });
        var last = kids.length && S.pos[kids[kids.length - 1].id];
        o = h('div', { class: 'sd-cho o' }); // ô nét đứt: chỗ ý sẽ rơi vào, bên trong ý cha
        o.style.left = (last ? last.x : p.x + p.w + 34) + 'px';
        o.style.top = (last ? last.y + last.h + 5 : p.y + p.h / 2 - 13) + 'px';
      } else {
        o = h('div', { class: 'sd-cho vt' }); // vạch xanh: chen vào trước / sau ý này
        o.style.left = p.x + 'px'; o.style.width = p.w + 'px';
        o.style.top = (t.how === 'truoc' ? p.y - 10 : p.y + p.h + 5) + 'px';
      }
      S.world.appendChild(o);
      var bao = h('div', { class: 'sd-bao' }, t.how === 'con' ? 'Thành ý con của ' + ten : t.how === 'truoc' ? 'Đặt trước ' + ten : 'Đặt sau ' + ten);
      S.vp.parentNode.appendChild(bao);
      var v = vp.getBoundingClientRect(), bw = bao.offsetWidth;
      bao.style.left = Math.max(6, Math.min(window.innerWidth - bw - 6, cx - bw / 2)) + 'px';
      bao.style.top = Math.max(v.top + 4, gy - 36) + 'px';
    }
    /* kéo tới sát mép: sơ đồ tự trôi để với tới ý ở xa */
    function troi() {
      if (!g || g.type !== 'drag' || !S.ws || g.vungBuoc) return;
      var v = vp.getBoundingClientRect(), M = 46, V = 12, k = S.view.k, dx = 0, dy = 0;
      if (g.lx < v.left + M && S.view.x < M) dx = V * Math.min(1, (v.left + M - g.lx) / M);
      else if (g.lx > v.right - M && S.view.x + S.ws.w * k > v.width - M) dx = -V * Math.min(1, (g.lx - v.right + M) / M);
      if (g.ly < v.top + M && S.view.y < M) dy = V * Math.min(1, (v.top + M - g.ly) / M);
      else if (g.ly > v.bottom - M && S.view.y + S.ws.h * k > v.height - M) dy = -V * Math.min(1, (g.ly - v.bottom + M) / M);
      if (dx || dy) { S.view.x += dx; S.view.y += dy; applyView(); keoToi(g.lx, g.ly); }
    }
    function end(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      if (!g) return;
      if (g.type === 'pinch') { if (np() < 2) g = null; return; }
      var gg = g; g = null;
      if (gg.lp) clearTimeout(gg.lp);
      if (gg.type === 'bo') return;
      if (gg.type === 'swap') {
        var fs = find(gg.id), box = S.nodes[gg.id] && S.nodes[gg.id].querySelector('.kh.anh');
        gg.el.classList.remove('rung', 'keo'); gg.el.style.transform = '';
        if (fs && box && gg.swMoved && e.type === 'pointerup') {
          var q = box.getBoundingClientRect(), pos = e.clientY < q.top + q.height / 2 ? 'tren' : 'duoi';
          if ((fs.node.txPos || 'duoi') !== pos) { pushUndo(); fs.node.txPos = pos; S.sel = gg.id; S.part = 'chu'; save(); render(); }
        }
        return;
      }
      if (gg.type === 'drag') {
        thoiKeo(gg);
        if (e.type !== 'pointerup') return;
        if (gg.vungBuoc) { if (gg.buoc) chuyenBuoc(gg.nhom || gg.id, gg.buoc, gg.tach); return; }
        if (gg.nhom) { if (gg.tgt) moveNhieu(gg.nhom, gg.tgt.id, gg.tgt.how); return; } // thả lên bảng mà không trúng bước nào: thôi
        if (gg.tach) thaKhoi(gg.id, gg.tach, gg.tgt, e.clientX, e.clientY);
        else if (gg.tgt) thaY(gg.id, gg.tgt, e.clientX, e.clientY);
        return;
      }
      if (gg.type === 'khung') { gg.o.remove(); datNhom(gg.ds || gg.goc); return; }
      if (gg.moved || e.type !== 'pointerup') return;
      // chạm
      if (gg.them) { if (gg.id) themBot(gg.id); return; }
      if (!gg.id) { select(null); return; }
      var f = find(gg.id); if (!f) return;
      if (gg.m) { select(gg.id); playMedia(f.node, gg.m); return; }
      var now = Date.now(), dbl = lastTap.id === gg.id && now - lastTap.t < 380;
      lastTap = { id: gg.id, t: now };
      if (gg.part === 'chu') { startEdit(gg.id, true); return; }          // chạm chữ của ý có ảnh = sửa chữ
      if (gg.part === 'anh') {
        if (S.sel === gg.id && S.part === 'anh') preview(f.node);          // chạm lần nữa = phóng to vừa phải
        else select(gg.id, false, 'anh');
        return;
      }
      if (dbl) { startEdit(gg.id); return; }
      select(gg.id);
    }
    vp.addEventListener('mousedown', function (e) { if (S.mode === 'so' && e.shiftKey) e.preventDefault(); }); // Shift bấm không bôi đen chữ trên trang
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
    vp.addEventListener('wheel', function (e) {
      if (S.mode !== 'so') return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) { var r = vp.getBoundingClientRect(); /* mỗi nấc lăn chuột chỉ đổi tối đa 8% để zoom mịn, không nhảy cóc */
        var dz = Math.max(-8, Math.min(8, e.deltaY * (e.deltaMode ? 16 : 1)));
        zoomBy(Math.exp(-dz * 0.01), e.clientX - r.left, e.clientY - r.top); }
      else { S.view.x -= e.deltaX; S.view.y -= e.deltaY; applyView(); }
    }, { passive: false });
    vp.addEventListener('scroll', function () { if (S.mode === 'so') { vp.scrollTop = 0; vp.scrollLeft = 0; } });
    if (window.visualViewport) {
      var onVV = function () { if (!S) return; clampCard(); if (S.mode === 'so') keepVisible(); };
      on(window.visualViewport, 'resize', onVV); on(window.visualViewport, 'scroll', onVV);
    }
  }
  function move(id, tid, how) {
    var f = find(id), t = find(tid);
    if (!f || !t || !f.parent || inside(f.node, tid)) return;
    pushUndo();
    f.parent.children.splice(f.index, 1);
    t = find(tid);
    if (how === 'con' || !t.parent) t.node.children.push(f.node);
    else t.parent.children.splice(t.index + (how === 'sau' ? 1 : 0), 0, f.node);
    S.sel = id; save(); render();
  }

  /* ---------- chép / cắt / dán một nhánh, chuyển nhánh sang bước khác ---------- */
  // Bộ nhớ tạm nằm trong máy (biến CHEP), sống qua các bước nên chép ở bước này dán ở bước khác được.
  // Ảnh, ghi âm của bản chép dùng lại đúng mã tệp cũ: không tải lên lại, không tốn thêm dung lượng kho.
  function vanBan(n, d) {
    var t = String(n.text || '').trim() || (n.img ? '(ảnh)' : '');
    return [new Array(d + 1).join('\t') + t].concat((n.children || []).map(function (c) { return vanBan(c, d + 1); })).join('\n');
  }
  function gon(t) { return String(t || '').replace(/\r\n?/g, '\n').trim(); }
  function chep(cat) {
    commitEdit();
    var ids = S.nhom.length > 1 ? ngon(S.nhom) : S.sel ? [S.sel] : [], fs = ids.map(function (id) { return find(id); }).filter(Boolean);
    if (!fs.length) { toast('Chọn một ý trước đã.'); return; }
    if (cat && !fs[0].parent) { toast('Ý gốc của bước không cắt được, chỉ chép được.'); return; }
    var so = 0; fs.forEach(function (f) { so += 1 + count(f.node); });
    var c = CHEP = { goc: JSON.stringify(fs.map(function (f) { return f.node; })), so: so, txt: fs.map(function (f) { return vanBan(f.node, 0); }).join('\n'), ghi: false };
    // ghi thêm bản chữ vào bộ nhớ tạm của máy: dán sang app khác được, và Ctrl+V biết thứ vừa chép có còn là nhánh này không
    try { navigator.clipboard.writeText(c.txt).then(function () { c.ghi = true; }, function () {}); } catch (e) {}
    if (cat) {
      pushUndo();
      var cha = fs[0].parent.id;
      ids.forEach(function (id) { var q = find(id); q.parent.children.splice(q.index, 1); });
      S.nhom = []; S.sel = find(cha) ? cha : null; save(); render();
    }
    toast((cat ? 'Đã cắt ' : 'Đã chép ') + c.so + ' ý. Mở bước muốn nhận rồi dán.');
  }
  function dan() {
    if (!CHEP) { toast('Chưa chép nhánh nào.'); return; }
    commitEdit();
    var f = (S.nhom.length < 2 && S.sel && find(S.sel)) || find(S.step.root.id);
    var ns = banChep();
    pushUndo();
    if (!f.parent && S.step.chuaTen) { // bước chưa đặt tên: nhánh đầu tiên dán vào cho bước cái tên
      var cu = S.step.title, laGoc = nhanTen(S.step, ns);
      if (laGoc) { delete ns[0].color; delete ns[0].bold; S.step.root = ns[0]; }
      if (S.step.title !== cu) {
        if (!laGoc) ns.forEach(function (n) { S.step.root.children.push(n); });
        var ten = S.step.title, so = CHEP.so;
        S.undo.length = 0; // tên bước đã đổi theo, bản chụp cũ không còn khớp
        save(); App.render(true);
        toast('Đã dán ' + so + ' ý, bước lấy tên «' + ten + '».');
        return;
      }
    }
    ns.forEach(function (n) { f.node.children.push(n); });
    S.nhom = ns.length > 1 ? ns.map(function (n) { return n.id; }) : []; S.sel = ns[ns.length - 1].id; S.part = 'anh'; save(); render();
    toast('Đã dán ' + CHEP.so + ' ý vào «' + nhan(f.node) + '».');
  }
  function banChep() { // bản mới của nhánh đã chép: mã ý mới, mã tệp (ảnh, ghi âm) giữ nguyên
    var ns = JSON.parse(CHEP.goc);
    ns.forEach(function w(x) { x.id = App.uid(); x.media = x.media || []; x.children = x.children || []; x.children.forEach(w); });
    return ns;
  }
  // part: chỉ chuyển khối 'anh' / 'chu' đã tách của ý; bỏ trống = cả nhánh
  /* bước mới chưa đặt tên (step.chuaTen): nhánh đầu tiên dán / chuyển vào sẽ cho bước cái tên */
  function soMoi(c) {
    var m = 0;
    (c ? c.stages : []).forEach(function (sg) { sg.steps.forEach(function (sid) { var b = App.data.steps[sid]; if (b) (String(b.num).match(/\d+/g) || []).forEach(function (x) { m = Math.max(m, +x); }); }); });
    return String(m + 1);
  }
  function taoBuoc() {
    var d = App.data, c = d.courses.filter(function (x) { return x.id === S.step.courseId; })[0], id = App.uid();
    if (!c.stages.length) c.stages.push({ id: App.uid(), name: 'Chặng 1', steps: [] });
    d.steps[id] = { id: id, courseId: c.id, num: soMoi(c), title: 'Bước mới', status: 'chua', links: [], chuaTen: true, root: newNode({ text: 'Bước mới' }) };
    c.stages[c.stages.length - 1].steps.push(id);
    return d.steps[id];
  }
  // trả về true nếu ý đầu tiên nên thành luôn ý gốc của bước (ý chỉ có chữ); ý có ảnh / ghi âm thì chỉ cho mượn tên, vẫn nằm dưới ý gốc
  function nhanTen(d, nodes) {
    var r = d.root;
    if (!d.chuaTen || !r || (r.children || []).length || r.text !== d.title || !nodes.length) return false;
    var n = nodes[0], t = String(n.text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!t) return false;
    delete d.chuaTen; d.title = t;
    if (nodes.length === 1 && !n.img && !(n.media || []).length) return true;
    r.text = t; return false;
  }
  function chuyenBuoc(id, sid, part) {
    commitEdit();
    var ids = Array.isArray(id) ? ngon(id) : [id], f = ids.length && find(ids[0]);
    if (!f || !f.parent || sid === S.step.id) return;
    var tao = sid === MOI, dich = tao ? taoBuoc() : App.data.steps[sid];
    if (!dich) return;
    sid = dich.id;
    var u = { tu: S.step.id, sid: sid, ds: [], xong: false }, nodes = [], tong = 0, sau = f.parent.id;
    if (part) {
      var n = newNode(layKhoi(f.node, part)), con = !blank(f.node);
      if (!con) f.parent.children.splice(f.index, 1);
      u.ds.push({ nid: n.id, pid: f.parent.id, idx: f.index + (con ? 1 : 0) }); nodes.push(n);
      if (con) sau = ids[0];
    } else {
      // ghi chỗ cũ của từng ý trước khi gỡ, để hoàn tác đặt lại đúng thứ tự
      ids.forEach(function (x) { var q = find(x); u.ds.push({ nid: x, pid: q.parent.id, idx: q.index }); nodes.push(q.node); });
      ids.forEach(function (x) { var q = find(x); q.parent.children.splice(q.index, 1); });
    }
    dich.root = dich.root || newNode({ text: dich.title });
    dich.root.children = dich.root.children || [];
    var datTen = dich.chuaTen;
    if (nhanTen(dich, nodes)) { // ý vừa chuyển thành ý gốc của bước mới
      u.goc = { color: nodes[0].color, bold: nodes[0].bold };
      delete nodes[0].color; delete nodes[0].bold;
      dich.root = nodes[0]; tong = 1 + count(nodes[0]);
    } else nodes.forEach(function (n) { dich.root.children.push(n); tong += 1 + count(n); });
    datTen = datTen && !dich.chuaTen;
    // cùng một dấu mốc nằm trong lịch sử của cả hai bước: mở bước nào bấm hoàn tác cũng đưa được nhánh về
    S.undo.push(u); if (S.undo.length > 40) S.undo.shift();
    if (UNDO_THU.indexOf(sid) < 0) lichSu(sid); else UNDO[sid] = UNDO[sid] || [];
    UNDO[sid].push(u); UNDO_THU = UNDO_THU.filter(function (x) { return x !== S.step.id; }).concat(S.step.id);
    S.nhom = []; S.sel = find(sau) ? sau : null;
    save(); // hai bước cùng đổi: phần đồng bộ tự thấy và đẩy cả hai
    if (tao) App.render(true); else render(); // có bước mới thì vẽ lại cả bảng danh sách bước
    toast((tao ? 'Đã tạo bước ' + dich.num + ' «' + dich.title + '» với ' + tong + ' ý.' : 'Đã chuyển ' + tong + ' ý sang bước ' + dich.num + (datTen ? ', bước lấy tên «' + dich.title + '».' : '.')), [
      { label: 'Mở bước ' + dich.num, fn: function () { App.go('#/buoc/' + sid); } },
      { label: 'Hoàn tác', fn: function () { if (S && !u.xong && S.undo[S.undo.length - 1] === u) undo(); else if (!u.xong) toast('Đã có thay đổi khác sau đó, Nam bấm nút hoàn tác trên thanh nhé.'); } }
    ]);
  }
  function danBuocMoi() { // dán nhánh đã chép thành một bước mới, bước lấy tên của nhánh
    if (!CHEP) return;
    commitEdit();
    var b = taoBuoc(), ns = banChep();
    if (nhanTen(b, ns)) { delete ns[0].color; delete ns[0].bold; b.root = ns[0]; }
    else ns.forEach(function (n) { b.root.children.push(n); });
    App.save(); App.go('#/buoc/' + b.id);
    toast('Đã dán ' + CHEP.so + ' ý thành bước ' + b.num + ' «' + b.title + '».');
  }
  function moSangBuoc() {
    commitEdit();
    var f = S.sel && find(S.sel), d = App.data, st = S.step, sh;
    if (!f || !f.parent) { toast('Chọn một ý (không phải ý gốc) trước đã.'); return; }
    var c = d.courses.filter(function (x) { return x.id === st.courseId; })[0];
    var nh = S.nhom.length > 1 ? ngon(S.nhom) : null, tong = 0;
    (nh || [f.node.id]).forEach(function (x) { tong += 1 + count(find(x).node); });
    var id = nh || f.node.id, co = false, body = h('div', { class: 'sd-cb' }, h('p', null, (nh ? nh.length + ' nhánh đã chọn: ' : 'Cả nhánh: ') + tong + ' ý, kèm ảnh và ghi âm.'));
    (c ? c.stages : []).forEach(function (sg, i) {
      body.appendChild(h('div', { class: 'tn' }, 'Chặng ' + (i + 1) + ' · ' + sg.name));
      sg.steps.forEach(function (sid) {
        var s = d.steps[sid]; if (!s) return;
        var day = sid === st.id; if (!day) co = true;
        body.appendChild(h('button', { class: 'sd-b' + (day ? ' day' : ''), disabled: day ? '' : null, onclick: function () { sh.close(); chuyenBuoc(id, sid); } },
          h('span', { class: 'so' + (s.status === 'xong' ? ' xong' : '') }, s.num), h('span', { class: 't' }, s.title + (day ? ' (đang ở đây)' : ''))));
      });
    });
    body.appendChild(h('button', { class: 'sd-b moi', onclick: function () { sh.close(); chuyenBuoc(id, MOI); } }, ic('cong'), h('span', { class: 't' }, 'Bước mới, lấy tên của ý này')));
    sh = App.ui.sheet(nh ? 'Chuyển ' + nh.length + ' ý đã chọn sang bước' : 'Chuyển «' + nhan(f.node) + '» sang bước', body);
  }

  /* ---------- tách riêng ảnh / chữ của một ý, gộp vào ý khác ---------- */
  var KHOI_ANH = ['img', 'imgId', 'img0', 'imgK', 'img0K', 'ann', 'imgAnn'];
  function coChu(n) { return !!String(n.text || '').trim(); }
  function layKhoi(n, part) { // gỡ khối khỏi ý, trả về phần dữ liệu của khối
    var o = {};
    if (part === 'anh') { KHOI_ANH.forEach(function (k) { if (n[k] !== undefined) { o[k] = n[k]; delete n[k]; } }); delete n.txPos; }
    else { o.text = n.text; n.text = ''; }
    return o;
  }
  function khoiDon(n) { // ý chỉ là một khối (chỉ ảnh hoặc chỉ chữ, không ý con, không thứ gắn kèm)
    if ((n.children || []).length || (n.media || []).length) return null;
    return n.img && !coChu(n) ? 'anh' : !n.img && coChu(n) ? 'chu' : null;
  }
  function gopDuoc(t, part) { // ý nhận còn trống đúng chỗ của khối đó
    if (!t || !t.parent) return false;
    return part === 'anh' ? !t.node.img : !!t.node.img && !coChu(t.node);
  }
  function gopKhoi(id, part, tid) { // khối nhập chung vào ý nhận
    var f = find(id), t = find(tid); if (!f || !t) return;
    pushUndo();
    var o = layKhoi(f.node, part);
    for (var k in o) t.node[k] = o[k];
    if (f.parent && blank(f.node)) f.parent.children.splice(f.index, 1);
    S.sel = tid; S.part = 'anh'; save(); render();
  }
  function tachKhoi(id, part, tid, how) { // khối thành một ý riêng: ý con của tid, hoặc đứng trước / sau tid
    var f = find(id), t = find(tid); if (!f || !t) return;
    pushUndo();
    var n = newNode(layKhoi(f.node, part));
    if (how === 'con' || !t.parent) t.node.children.push(n);
    else t.parent.children.splice(t.index + (how === 'sau' ? 1 : 0), 0, n);
    S.sel = n.id; S.part = 'anh'; save(); render();
  }
  function thaY(id, tgt, x, y) { // thả cả một ý
    var f = find(id), t = find(tgt.id); if (!f || !t) return;
    var part = tgt.how === 'con' && khoiDon(f.node);
    if (part && gopDuoc(t, part)) hoiGop(x, y, part, function () { gopKhoi(id, part, tgt.id); }, function () { move(id, tgt.id, 'con'); });
    else move(id, tgt.id, tgt.how);
  }
  function thaKhoi(id, part, tgt, x, y) { // thả một khối đã tách
    if (tgt && tgt.how === 'huy') return;
    if (!tgt) { tachKhoi(id, part, id, 'sau'); toast('Đã tách thành ý riêng.'); return; } // thả ra chỗ trống
    var t = find(tgt.id);
    if (tgt.how === 'con' && tgt.id !== id && gopDuoc(t, part)) hoiGop(x, y, part, function () { gopKhoi(id, part, tgt.id); }, function () { tachKhoi(id, part, tgt.id, 'con'); });
    else tachKhoi(id, part, tgt.id, tgt.how);
  }
  function dongGop() { if (S && S.chon) { S.chon.remove(); S.chon = null; return true; } return false; }
  function hoiGop(x, y, part, gop, con) { // hai lựa chọn ngay tại chỗ thả
    dongGop();
    function nut(cls, ten, phu, fn) {
      return h('button', { class: cls, onclick: function (e) { e.stopPropagation(); dongGop(); fn(); } }, h('b', {}, ten), h('small', {}, phu));
    }
    var bang = h('div', { class: 'sd-chon' },
      nut('ch', 'Gộp vào ý này', 'ảnh và chữ thành một ý', gop),
      nut('', 'Làm ý con', part === 'anh' ? 'ảnh thành ý riêng bên trong' : 'chữ thành ý riêng bên trong', con));
    S.chon = h('div', { class: 'sd-chon-nen', onclick: dongGop }, bang);
    S.el.appendChild(S.chon);
    var w = bang.offsetWidth, hh = bang.offsetHeight;
    bang.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + 'px';
    bang.style.top = (y + 16 + hh > window.innerHeight - 8 ? Math.max(8, y - hh - 16) : y + 16) + 'px';
  }

  /* ---------- DÀN Ý ---------- */
  function renderOutline() {
    var vp = S.vp, keep = vp.querySelector('.sd-ol') ? vp.querySelector('.sd-ol').scrollTop : 0;
    vp.innerHTML = '';
    var ol = h('div', { class: 'sd-ol' });
    (function row(n, depth) {
      var tx = txEl(n);
      tx.setAttribute('contenteditable', 'true');
      tx.setAttribute('data-ph', depth === 0 ? 'Tên sơ đồ' : n.img ? 'Ghi chú cho ảnh' : 'Ý mới');
      var r = h('div', { class: 'orow d' + Math.min(depth, 6) + (depth === 0 ? ' goc' : '') + (n.color ? ' m-' + n.color : '') + (n.bold ? ' dam' : '') + (S.sel === n.id ? ' chon' : ''),
        'data-id': n.id, style: { paddingLeft: (10 + Math.max(0, depth - 1) * 22) + 'px' } },
        depth ? h('i', { class: 'cham' }) : null,
        h('div', { class: 'ob' },
          n.img ? h('img', { src: n.img, alt: '', onclick: function () { select(n.id, true); preview(n); } }) : null,
          tx,
          (n.media || []).length ? h('div', { class: 'mcs' }, chips(n).map(function (c) {
            c.addEventListener('click', function () { select(n.id, true); playMedia(n, c.getAttribute('data-m')); }); return c; })) : null,
          nhanTep(n)));
      r.addEventListener('click', function (e) { if (e.target === r || e.target.classList.contains('cham') || e.target.classList.contains('ob')) startEdit(n.id, true); });
      ol.appendChild(r);
      (n.children || []).forEach(function (c) { row(c, depth + 1); });
    })(S.step.root, 0);
    ol.appendChild(h('button', { class: 'othem', onclick: function () { S.sel = null; add('con'); } }, ic('cong'), 'Thêm ý'));
    vp.appendChild(ol);
    ol.scrollTop = keep;
  }

  /* ---------- thẻ "Thêm vào ý…" ---------- */
  function renderCard() {
    var card = S.card, f = S.nhom.length < 2 && S.sel && find(S.sel);
    // iPad / máy tính: nút gắn đã nằm trên thanh, thẻ chỉ hiện khi ý có thứ đã gắn hoặc đang ghi âm
    if (!f || (S.wide ? !(f.node.media || []).length : !S.cardOn)) { if (!S.rec) { card.classList.remove('mo'); card.innerHTML = ''; return; } f = find(S.rec.nodeId) || f; if (!f) return; }
    var n = f.node, key = n.id + '|' + (S.rec ? 'rec' : '') + '|' + (n.media || []).length + '|' + n.text;
    if (card.classList.contains('mo') && card.getAttribute('data-k') === key) return;
    card.setAttribute('data-k', key);
    card.innerHTML = '';
    var grip = h('button', { class: 'grip', 'aria-label': 'Kéo dời thẻ', title: 'Kéo dời thẻ' }, ic('grip'));
    card.appendChild(h('div', { class: 'dau' }, h('b', null, (S.wide ? 'Đã gắn vào ý “' : 'Thêm vào ý “') + nhan(n) + '”'), grip));
    if (S.rec) {
      S.recLbl = h('b', { class: 'dem' }, mmss((Date.now() - S.rec.t0) / 1000));
      card.appendChild(h('div', { class: 'thu' }, h('i', { class: 'do' }), 'Đang ghi', S.recLbl,
        h('button', { class: 'cbtn', onclick: function () { stopRec(false); } }, 'Huỷ'),
        h('button', { class: 'cbtn xanh', onclick: function () { stopRec(true); } }, ic('dung'), 'Dừng & lưu')));
    } else {
      function cp(icon, label, fn) { return h('button', { class: 'cchip', 'aria-label': label, title: label, onpointerdown: function (e) { e.preventDefault(); }, onclick: fn }, ic(icon)); }
      if (!S.wide) card.appendChild(h('div', { class: 'cchips' },
        cp('mic', 'Ghi âm', function () { startRec(n.id); }),
        cp('anh', 'Ảnh', function () { commitEdit(); S.fileFor = n.id; S.fileAnh.click(); }),
        cp('video', 'Video', function () { commitEdit(); S.fileFor = n.id; S.fileVideo.click(); }),
        cp('link', 'Link', function () { commitEdit(); addLink(n.id); }),
        cp('chu', 'Ghi chú', function () { add('con'); })));
      if ((n.media || []).length) {
        card.appendChild(h('div', { class: 'cds' }, n.media.map(function (m) {
          var lab = m.kind === 'audio' ? 'Ghi âm ' + mmss(m.dur) : m.kind === 'video' ? 'Video' : (m.url || 'link').replace(/^https?:\/\/(www\.)?/, '').slice(0, 26);
          return h('span', { class: 'cm' },
            h('button', { class: 'p', onclick: function () { playMedia(n, m.id); } }, ic(m.kind === 'audio' ? 'mic' : m.kind), lab),
            h('button', { class: 'x', 'aria-label': 'Gỡ', onclick: function () { pushUndo(); n.media = n.media.filter(function (z) { return z.id !== m.id; }); save(); render(); } }, '×'));
        })));
      }
    }
    card.classList.add('mo');
    placeCard();
    dragCard(grip);
  }
  function cardKey() { return 'hoc.cardpos.' + (S.wide ? 'r' : 'h'); }
  function placeCard() {
    var c = S.card, p = null;
    try { p = JSON.parse(ls(cardKey()) || 'null'); } catch (e) {}
    c.style.left = c.style.top = c.style.right = c.style.bottom = '';
    // bàn phím điện thoại đang bật: thẻ ngồi ngay trên bàn phím, không để bị che
    var vv = window.visualViewport;
    if (vv && !S.wide && vv.height < window.innerHeight - 120) {
      c.style.top = Math.max(6, vv.offsetTop + vv.height - c.offsetHeight - 6) + 'px'; c.style.bottom = 'auto';
      return;
    }
    if (p) {
      var w = c.offsetWidth, hh = c.offsetHeight;
      c.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, p.x)) + 'px';
      c.style.top = Math.max(6, Math.min(window.innerHeight - hh - 6, p.y)) + 'px';
      c.style.right = 'auto'; c.style.bottom = 'auto';
    }
  }
  function clampCard() { if (S.card.classList.contains('mo')) placeCard(); }
  function dragCard(grip) {
    var c = S.card, st = null;
    grip.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var r = c.getBoundingClientRect();
      st = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
      c.style.width = r.width + 'px';
      try { grip.setPointerCapture(e.pointerId); } catch (er) {}
    });
    grip.addEventListener('pointermove', function (e) {
      if (!st) return;
      var x = Math.max(6, Math.min(window.innerWidth - st.w - 6, e.clientX - st.dx)), y = Math.max(6, Math.min(window.innerHeight - st.h - 6, e.clientY - st.dy));
      c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.right = 'auto'; c.style.bottom = 'auto';
      st.x = x; st.y = y;
    });
    function up() {
      if (!st) return;
      if (st.x != null) ls(cardKey(), JSON.stringify({ x: st.x, y: st.y }));
      st = null; c.style.width = ''; keepVisible();
    }
    grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    grip.addEventListener('dblclick', function () { try { localStorage.removeItem(cardKey()); } catch (e) {} placeCard(); keepVisible(); });
  }

  /* ---------- ảnh · ghi âm · video · link ---------- */
  function loadImg(file) {
    if (window.createImageBitmap) return createImageBitmap(file).catch(function () { return viaTag(file); });
    return viaTag(file);
    function viaTag(f) {
      return new Promise(function (ok, no) {
        var u = URL.createObjectURL(f), im = new Image();
        im.onload = function () { ok(im); }; im.onerror = no; im.src = u;
      });
    }
  }
  function shrink(src, max, q, asBlob) {
    var w = src.width, hh = src.height, k = Math.min(1, max / Math.max(w, hh));
    var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(hh * k);
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(src, 0, 0, cv.width, cv.height);
    if (!asBlob) return Promise.resolve(cv.toDataURL('image/jpeg', q));
    return new Promise(function (ok) { cv.toBlob(ok, 'image/jpeg', q); });
  }
  function addImages(files, parentId, replace) {
    files = Array.prototype.filter.call(files || [], function (f) { return /^image\//.test(f.type); });
    if (!files.length || !S) return;
    var ctx = S, last = null;
    var jobs = files.map(function (file) {
      return loadImg(file).then(function (im) {
        // ảnh là MỘT Ý: bản nhỏ nằm trong cây, bản 1600px nằm trong kho máy
        return Promise.all([shrink(im, 520, 0.72), shrink(im, 1600, 0.82, true)]);
      }).then(function (r) {
        var id = App.uid();
        return App.media.put(id, r[1]).catch(function () { return null; }).then(function () { return newNode({ img: r[0], imgId: id }); });
      });
    });
    Promise.all(jobs).then(function (nodes) {
      if (S !== ctx) return;
      commitEdit();
      var f = (parentId && find(parentId)) || find(S.step.root.id);
      pushUndo();
      // ý đang chọn chưa có ảnh (hoặc đang đổi ảnh): ảnh vào luôn ý đó, không đẻ nhánh mới. Ảnh còn lại thành ý con.
      if (f.parent && (replace || !f.node.img)) {
        var a = nodes.shift();
        f.node.img = a.img; f.node.imgId = a.imgId; last = f.node; xoaGhiChu(f.node);
      }
      nodes.forEach(function (n) { f.node.children.push(n); last = n; });
      S.sel = last.id; S.part = 'anh'; save(); render();
      try { if ((localStorage.getItem('hoc.v1') || '').length > 4200000) toast('Máy sắp đầy chỗ lưu thử, nên bớt ảnh.'); } catch (e) {}
    }).catch(function () { toast('Không đọc được ảnh này.'); });
  }
  function onPaste(e) {
    if (!S) return;
    clearTimeout(S.tDan); S.tDan = null;
    var cd = e.clipboardData; if (!cd) return;
    var imgs = Array.prototype.filter.call(cd.files || [], function (f) { return /^image\//.test(f.type); });
    if (imgs.length) { e.preventDefault(); addImages(imgs, S.sel); return; }
    if (S.editing) { // chỉ dán chữ trơn
      e.preventDefault();
      var t = (cd.getData('text/plain') || '').replace(/\s*\n\s*/g, ' ');
      document.execCommand('insertText', false, t);
    } else if (CHEP && !document.querySelector('.sheet,.menu,.sd-lb,.ga')) {
      // dán nhánh đã chép trong app. Nếu sau đó Nam đã chép chữ khác ở ngoài thì thôi, không dán nhầm nhánh cũ.
      var ngoai = gon(cd.getData('text/plain'));
      if (!CHEP.ghi || !ngoai || ngoai === gon(CHEP.txt)) { e.preventDefault(); dan(); }
    }
  }
  function addVideo(file, nodeId) {
    if (!file || !S) return;
    var f = find(nodeId); if (!f) return;
    var id = App.uid(), ctx = S;
    App.media.put(id, file).then(function () {
      if (S !== ctx) return;
      pushUndo(); f.node.media.push({ id: id, kind: 'video' }); save(); render();
      if (file.size > 60e6) toast('Video nặng ' + Math.round(file.size / 1e6) + ' MB, vẫn gắn được.');
    }).catch(function () { toast('Không lưu được video này.'); });
  }
  function addLink(nodeId) {
    App.ui.prompt('Dán link (YouTube, trang web…)', 'https://…', '', function (v) {
      var f = find(nodeId); if (!f) return;
      if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
      pushUndo(); f.node.media.push({ id: App.uid(), kind: 'link', url: v }); save(); render();
    }, true);
  }
  function startRec(nodeId) {
    if (S.rec) return;
    commitEdit();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      toast('Trình duyệt này chưa cho ghi âm (cần mở bằng https).'); return;
    }
    var ctx = S;
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      if (S !== ctx) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      // ưu tiên mp4 (AAC): máy nào cũng phát được, kể cả iPhone đời cũ; webm chỉ dùng khi trình duyệt không thu được mp4
      var type = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
      var opt = { audioBitsPerSecond: 48000 }; if (type) opt.mimeType = type;
      var rec = new MediaRecorder(stream, opt), chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      S.rec = { rec: rec, stream: stream, chunks: chunks, t0: Date.now(), nodeId: nodeId,
        timer: setInterval(function () { if (S && S.rec && S.recLbl) S.recLbl.textContent = mmss((Date.now() - S.rec.t0) / 1000); }, 500) };
      rec.start(1000);
      renderCard();
    }).catch(function () { toast('Chưa được phép dùng mic. Vào cài đặt trình duyệt để cho phép.'); });
  }
  function stopRec(keep) {
    if (!S || !S.rec) return;
    var r = S.rec, ctx = S; S.rec = null;
    clearInterval(r.timer);
    var dur = (Date.now() - r.t0) / 1000;
    r.rec.onstop = function () {
      r.stream.getTracks().forEach(function (t) { t.stop(); });
      if (!keep || !r.chunks.length) return;
      var blob = new Blob(r.chunks, { type: r.rec.mimeType || 'audio/webm' }), id = App.uid();
      App.media.put(id, blob).then(function () {
        var st = ctx.step, f = find(r.nodeId, st.root); if (!f) return;
        if (S === ctx) pushUndo();
        f.node.media.push({ id: id, kind: 'audio', dur: Math.max(1, Math.round(dur)) });
        App.save();
        if (S === ctx) { render(); toast('Đã lưu ghi âm ' + mmss(dur)); }
      }).catch(function () { toast('Không lưu được ghi âm.'); });
    };
    try { r.rec.stop(); } catch (e) { r.stream.getTracks().forEach(function (t) { t.stop(); }); }
    if (S) { S.card.removeAttribute('data-k'); renderCard(); }
  }
  function ytId(u) { var m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{6,})/.exec(u || ''); return m && m[1]; }
  function playMedia(n, mid) {
    var m = (n.media || []).filter(function (x) { return x.id === mid; })[0]; if (!m) return;
    if (m.kind === 'link') {
      var y = ytId(m.url);
      if (y) overlay(h('iframe', { src: 'https://www.youtube.com/embed/' + y, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: '' }));
      else window.open(m.url, '_blank', 'noopener');
      return;
    }
    if (m.kind === 'audio' && S.audio && S.audioId === mid && !S.audio.paused) { S.audio.pause(); mark(null); return; }
    var ctx = S, taiVe = false, coDB = App.dongBo && App.dongBo.dangNhap && App.dongBo.dangNhap();
    // ghi âm thu ở máy khác: tải từ kho chung về rồi phát. Video không đồng bộ, chỉ có trên máy đã gắn.
    var tChoTai = m.kind === 'audio' && coDB ? setTimeout(function () { taiVe = true; toast('Đang tải ghi âm về…'); }, 500) : null;
    (m.kind === 'audio' ? App.media.lay(m.id) : App.media.get(m.id)).catch(function () { return null; }).then(function (blob) {
      clearTimeout(tChoTai);
      if (S !== ctx) return;
      if (!blob) {
        toast(m.kind !== 'audio' ? 'Video chỉ nằm trên máy đã gắn. Muốn xem ở máy khác thì dán link YouTube.'
          : !coDB ? 'Ghi âm mẫu, chưa có tiếng. Bấm Ghi âm để thu thật.'
          : navigator.onLine === false ? 'Ghi âm này chưa có trên máy, cần có mạng để tải về.'
          : 'Ghi âm này chưa lên kho chung. Mở app trên máy đã thu, chờ chấm xanh.');
        return;
      }
      var url = URL.createObjectURL(blob);
      if (m.kind === 'video') { overlay(h('video', { src: url, controls: '', autoplay: '', playsinline: '' })); return; }
      if (S.audio) S.audio.pause();
      S.audio = new Audio(url); S.audioId = mid;
      S.audio.onended = function () { mark(null); };
      S.audio.play().then(function () { mark(mid); }).catch(function () { toast(taiVe ? 'Đã tải về xong, bấm lần nữa để nghe.' : 'Không phát được ghi âm trên máy này.'); });
    });
    function mark(id) {
      if (!S) return;
      Array.prototype.forEach.call(document.querySelectorAll('.mc.phat'), function (e) { e.classList.remove('phat'); });
      if (id) Array.prototype.forEach.call(document.querySelectorAll('.mc[data-m="' + id + '"]'), function (e) { e.classList.add('phat'); });
    }
  }
  function overlay(content) {
    var o = h('div', { class: 'sd-lb' }, content, h('button', { class: 'dong', 'aria-label': 'Đóng' }, '×'));
    o.addEventListener('click', function (e) { if (e.target === o || e.target.classList.contains('dong') || e.target.tagName === 'IMG') o.remove(); });
    document.body.appendChild(o);
    return o;
  }
  // chạm ảnh: phóng to vừa phải, không tràn màn hình. Nút tròn góc ảnh mới mở tràn màn hình.
  function preview(n) {
    var im = h('img', { src: n.img, alt: '' });
    var full = h('button', { class: 'tran', 'aria-label': 'Xem tràn màn hình', title: 'Xem tràn màn hình' }, ic('vua'));
    var o = h('div', { class: 'sd-lb vua' }, h('div', { class: 'khung' }, im, full));
    o.addEventListener('click', function (e) {
      if (full.contains(e.target)) { o.remove(); lightbox(n); }
      else if (e.target === o) o.remove();
    });
    document.body.appendChild(o);
    var big = n.imgAnn || (n.ann ? null : n.imgId); // đã ghi chú / cắt thì xem bản đã ghi chú
    if (big) App.media.lay(big).then(function (b) { if (b && im.isConnected) im.src = URL.createObjectURL(b); }).catch(function () {});
  }
  function xoaGhiChu(n) { delete n.ann; delete n.imgAnn; delete n.img0; }
  // tràn màn hình = màn ghi chú lên ảnh (bộ công cụ Quicknote + cắt ảnh), xem js/ghi-chu-anh.js
  function lightbox(n) {
    commitEdit();
    var ctx = S;
    App.anh.open(n, {
      before: function () { if (S === ctx) pushUndo(); },
      done: function () { App.save(); if (S === ctx) render(); },
      fail: function () { toast('Không mở được ảnh này.'); }
    });
  }

  /* ---------- bàn phím (máy tính, khi không gõ chữ) ---------- */
  function onKey(e) {
    if (S && e.key === 'Escape' && ((S.huyKeo && S.huyKeo()) || dongGop())) { e.preventDefault(); return; } // Esc: bỏ lần kéo dở / đóng bảng Gộp
    if (!S || S.editing || S.chon) return;
    if (e.key === 'Escape' && !document.querySelector('.sheet,.menu,.sd-lb,.ga') && boNhom()) { e.preventDefault(); return; }
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (document.querySelector('.sheet,.menu,.sd-lb,.ga')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) { // chép / cắt / dán cả nhánh
      var kk = e.key.toLowerCase();
      if (kk === 'a' && S.mode === 'so' && S.sel) { e.preventDefault(); chonCon(); return; } // Ctrl+A: chọn hết ý con của ý đang chọn
      if ((kk === 'c' || kk === 'x') && S.sel && !String(window.getSelection() || '')) { e.preventDefault(); chep(kk === 'x'); return; }
      if (kk === 'v' && CHEP) { // thường thì sự kiện paste lo; trình duyệt nào không bắn paste thì sau 150ms tự dán
        var ctx = S; clearTimeout(S.tDan);
        S.tDan = setTimeout(function () { if (S === ctx) { S.tDan = null; dan(); } }, 150);
        return;
      }
    }
    if (e.metaKey || e.ctrlKey || e.altKey || S.mode !== 'so') return;
    var f = S.sel && find(S.sel);
    if (e.key === 'Enter') { e.preventDefault(); add('cung'); }
    else if (e.key === 'Tab') { e.preventDefault(); add('con'); }
    else if (!f) return;
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); del(); }
    else if (e.key === 'F2' || e.key === ' ') { e.preventDefault(); startEdit(S.sel); }
    else if (e.key === 'ArrowLeft' && f.parent) { e.preventDefault(); select(f.parent.id); }
    else if (e.key === 'ArrowRight' && f.node.children.length) { e.preventDefault(); if (f.node.gon && f.parent) doiGon(f.node.id, false); else select(f.node.children[0].id); }
    else if (e.key === 'ArrowUp' && f.parent && f.index > 0) { e.preventDefault(); select(f.parent.children[f.index - 1].id); }
    else if (e.key === 'ArrowDown' && f.parent && f.parent.children[f.index + 1]) { e.preventDefault(); select(f.parent.children[f.index + 1].id); }
  }

  /* ---------- menu ··· của bước ---------- */
  function menuBuoc() {
    var st = S.step, d = App.data;
    function tt(v) { return function () { st.status = v; App.save(); App.render(true); }; }
    var fs = S.sel && find(S.sel), nhanh = [], nh = S.nhom.length > 1;
    if (fs && !nh && (fs.node.children || []).length > 1) nhanh.push({ icon: 'layers', label: 'Chọn ' + fs.node.children.length + ' ý con', fn: chonCon });
    if (fs) nhanh.push({ icon: 'chep', label: nh ? 'Sao chép ' + S.nhom.length + ' ý đã chọn' : 'Sao chép nhánh', fn: function () { chep(false); } });
    if (fs && fs.parent) nhanh.push({ icon: 'cat', label: nh ? 'Cắt ' + S.nhom.length + ' ý đã chọn' : 'Cắt nhánh', fn: function () { chep(true); } });
    if (CHEP) nhanh.push({ icon: 'dan', label: (fs && !nh ? 'Dán vào ý đang chọn' : 'Dán vào bước này') + ' (' + CHEP.so + ' ý)', fn: dan });
    if (CHEP) nhanh.push({ icon: 'plus', label: 'Dán thành bước mới', fn: danBuocMoi });
    if (fs && fs.parent) nhanh.push({ icon: 'sang', label: nh ? 'Chuyển ' + S.nhom.length + ' ý sang bước…' : 'Chuyển sang bước…', fn: moSangBuoc });
    if (S.mode === 'so') {
      if (fs && !nh && fs.parent && (fs.node.children || []).length) nhanh.push(fs.node.gon
        ? { icon: 'mo', label: 'Mở nhánh này', fn: function () { doiGon(fs.node.id, false); } }
        : { icon: 'gon', label: 'Thu gọn nhánh này', fn: function () { doiGon(fs.node.id, true); } });
      var coGon = false, coMo = false;
      (function w(n, d) { if (d && (n.children || []).length) { if (n.gon) coGon = true; else coMo = true; } (n.children || []).forEach(function (c) { w(c, d + 1); }); })(S.step.root, 0);
      if (coMo) nhanh.push({ icon: 'gon', label: 'Thu gọn tất cả', fn: function () { gonHet(true); } });
      if (coGon) nhanh.push({ icon: 'mo', label: 'Mở tất cả', fn: function () { gonHet(false); } });
    }
    App.ui.menu(nhanh.concat(S.mode === 'so' ? [{ icon: 'fit', label: 'Vừa màn hình', fn: function () { fit(); } }] : []).concat([
      { icon: 'edit', label: 'Đổi tên bước', fn: function () { App.ui.prompt('Đổi tên bước', 'Tên bước', st.title, function (v) { if (st.root && st.root.text === st.title) st.root.text = v; st.title = v; delete st.chuaTen; App.save(); App.render(true); }); } },
      { icon: 'check', label: (st.status === 'xong' ? '● ' : '') + 'Đã hiểu', fn: tt('xong') },
      { icon: 'swap', label: (st.status === 'dang' ? '● ' : '') + 'Đang học', fn: tt('dang') },
      { icon: 'layers', label: (st.status === 'chua' ? '● ' : '') + 'Chưa học', fn: tt('chua') },
      { icon: 'trash', label: 'Xoá bước này', danger: true, fn: function () { App.quanLy.xoaBuoc(st.id); } }
    ]));
  }
})();
