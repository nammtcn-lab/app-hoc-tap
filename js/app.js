/* Router hash + Luồng 1: trang chủ, tạo khoá, lộ trình */
(function () {
  var App = window.App = window.App || {};
  App.views = App.views || {};
  var COLORS = ['#2563eb', '#0f766e', '#ea580c', '#7c3aed', '#334155'];

  /* ---------- tiện ích ---------- */
  function add(e, k) {
    if (k == null || k === false) return;
    if (Array.isArray(k)) { k.forEach(function (x) { add(e, x); }); return; }
    e.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
  }
  function h(tag, p) {
    var e = document.createElement(tag);
    p = p || {};
    for (var k in p) {
      var v = p[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style') { for (var sk in v) { if (sk.slice(0, 2) === '--') e.style.setProperty(sk, v[sk]); else e.style[sk] = v[sk]; } }
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  var P = {
    book: '<path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
    chat: '<path d="M5 6h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3v-3H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/>',
    dots: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    ruler: '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v2"/>',
    branch: '<circle cx="6" cy="12" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 12h3a3 3 0 0 0 3-3V8M11 12a3 3 0 0 1 3 3v1"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    layers: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
    swap: '<path d="M5 8h13l-3-3M19 16H6l3 3"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    undo: '<path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-3"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    chep: '<rect x="8.5" y="8.5" width="11" height="12" rx="2"/><path d="M15.500 8.500V6a2 2 0 0 0-2-2H6.500a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
    cat: '<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.600 8.500L20 17M8.600 15.500L20 7"/>',
    dan: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3.500h6V5M9 11h6M9 15h4"/>',
    sang: '<path d="M4 12h12M11.500 7l5 5-5 5M20 5v14"/>',
    len: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    gon: '<circle cx="12" cy="12" r="8"/><path d="M8.500 12h7"/>',
    mo: '<circle cx="12" cy="12" r="8"/><path d="M8.500 12h7M12 8.500v7"/>',
    xuong: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    so: '<path d="M9 4L7 20M17 4l-2 16M4 9h16M3.500 15h16"/>'
  };
  function ico(n) {
    return h('span', { class: 'ic', html: '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>' });
  }
  App.h = h; App.ico = ico;

  /* tự viết hoa chữ đầu khi gõ: ý trong sơ đồ / dàn ý (.tx), tên sửa tại chỗ (.sua-ten), ô có data-hoa.
     Bàn phím cảm ứng tự bật Shift nhờ autocapitalize; bàn phím rời và mic thì sửa chữ đầu ở đây. */
  (function () {
    var CHON = '.tx[contenteditable="true"], .sua-ten, [data-hoa]';
    function hoa(c) { var u = c.toLocaleUpperCase('vi'); return u.length === 1 && u !== c ? u : ''; }
    function sua(el) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        var v = el.value, i = v.search(/\S/), u = i < 0 ? '' : hoa(v.charAt(i));
        if (!u) return;
        var a = el.selectionStart, b = el.selectionEnd;
        el.value = v.slice(0, i) + u + v.slice(i + 1);
        try { el.setSelectionRange(a, b); } catch (e) {}
        return;
      }
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) {
        var j = n.data.search(/\S/); if (j < 0) continue;
        var up = hoa(n.data.charAt(j)); if (!up) return;
        var sl = window.getSelection(), an = sl.anchorNode, ao = sl.anchorOffset, fn = sl.focusNode, fo = sl.focusOffset;
        n.replaceData(j, 1, up);
        if (an && el.contains(an)) { try { sl.setBaseAndExtent(an, ao, fn, fo); } catch (e) {} }
        return;
      }
    }
    function nghe(e) {
      var t = e.target, el = t && t.closest ? t.closest(CHON) : null;
      if (!el) return;
      if (!el.hasAttribute('autocapitalize')) el.setAttribute('autocapitalize', 'sentences');
      if (e.type === 'input' && e.isComposing) return; // đang gõ dở dấu tiếng Việt thì chờ xong chữ
      if (e.type !== 'focusin') sua(el);
    }
    document.addEventListener('focusin', nghe, true);
    document.addEventListener('input', nghe, true);
    document.addEventListener('compositionend', nghe, true);
  })();

  /* đọc thành chữ (Web Speech API, tiếng Việt). onText(chữ đã chốt, chữ đang nghe dở) */
  (function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, cur = null;
    App.noi = {
      co: !!SR,
      dang: function () { return !!cur; },
      start: function (onText, onEnd) {
        App.noi.stop();
        var r = new SR(), fin = '';
        r.lang = 'vi-VN'; r.continuous = true; r.interimResults = true;
        r.onresult = function (e) {
          var it = '';
          for (var i = e.resultIndex; i < e.results.length; i++) { var t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else it += t; }
          onText(fin, it);
        };
        r.onerror = function (e) { var f = onEnd; onEnd = null; if (f) f(e.error); };
        r.onend = function () { if (cur === r) cur = null; var f = onEnd; onEnd = null; if (f) f(); };
        cur = r;
        try { r.start(); } catch (e) { cur = null; var f = onEnd; onEnd = null; if (f) f('loi'); }
      },
      stop: function () { var r = cur; cur = null; if (r) { try { r.stop(); } catch (e) {} } }
    };
    App.noi.loi = function (err) {
      return err === 'not-allowed' || err === 'service-not-allowed' ? 'Chưa được phép dùng mic. Bấm biểu tượng ổ khoá cạnh địa chỉ trang để cho phép.'
        : err && err !== 'no-speech' && err !== 'aborted' ? 'Không nghe được, Nam thử lại nhé.' : '';
    };
  })();

  function norm(s) {
    return String(s || '').split('').map(function (c) { return c.normalize('NFD')[0]; }).join('').toLowerCase().replace(/đ/g, 'd');
  }
  function course(id) { return App.data.courses.filter(function (c) { return c.id === id; })[0]; }
  function courseSteps(c) {
    var out = [];
    c.stages.forEach(function (s) { s.steps.forEach(function (id) { if (App.data.steps[id]) out.push(App.data.steps[id]); }); });
    return out;
  }
  function xong(c) { return courseSteps(c).filter(function (s) { return s.status === 'xong'; }).length; }

  /* ---------- lớp phủ: thẻ nổi, menu, xác nhận ---------- */
  App.ui = {};
  function closeAll() {
    Array.prototype.slice.call(document.querySelectorAll('.scrim,.sheet,.menu')).forEach(function (e) { e.remove(); });
  }
  App.ui.closeAll = closeAll;
  App.ui.sheet = function (title, content) {
    closeAll();
    var scrim = h('div', { class: 'scrim' });
    var dong = h('button', { class: 'dong', 'aria-label': 'Đóng', title: 'Đóng' }, ico('plus'));
    var sh = h('div', { class: 'sheet', role: 'dialog' }, h('div', { class: 'sdau' }, h('h3', null, title), dong), content);
    var dirty = false, vv = window.visualViewport;
    // bảng có ô nhập: iPad / máy tính nằm trên cùng (bàn phím không che); điện thoại tự đẩy lên trên bàn phím
    if (sh.querySelector('input')) sh.classList.add('nhap');
    function kb() {
      var che = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      sh.style.bottom = che > 80 && window.innerWidth < 760 ? che + 'px' : '';
    }
    function close() {
      scrim.classList.remove('mo'); sh.classList.remove('mo');
      setTimeout(function () { scrim.remove(); sh.remove(); }, 200);
      document.removeEventListener('keydown', esc);
      if (vv) { vv.removeEventListener('resize', kb); vv.removeEventListener('scroll', kb); }
    }
    function esc(e) { if (e.key === 'Escape') close(); }
    if (vv) { vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
    sh.addEventListener('input', function () { dirty = true; });
    dong.addEventListener('click', close);
    // đã gõ chữ thì chạm ra ngoài không tắt (khỏi mất nội dung), chỉ tắt bằng ✕ hoặc nút tick
    scrim.addEventListener('click', function () {
      if (!dirty) { close(); return; }
      sh.classList.remove('lac'); void sh.offsetWidth; sh.classList.add('lac');
    });
    document.addEventListener('keydown', esc);
    document.body.appendChild(scrim); document.body.appendChild(sh);
    requestAnimationFrame(function () { requestAnimationFrame(function () { scrim.classList.add('mo'); sh.classList.add('mo'); }); });
    return { close: close, el: sh };
  };
  App.ui.menu = function (items) {
    closeAll();
    var scrim = h('div', { class: 'scrim trong' });
    var m = h('div', { class: 'menu' }, items.map(function (it) {
      return h('button', { class: it.danger ? 'do' : '', onclick: function () { closeAll(); it.fn(); } }, ico(it.icon), it.label);
    }));
    scrim.addEventListener('click', closeAll);
    document.body.appendChild(scrim); document.body.appendChild(m);
  };
  App.ui.confirm = function (msg, okLabel, fn, danger) {
    var s;
    var body = h('div', null,
      h('p', { style: { margin: '0 0 6px', color: '#3a4553', lineHeight: 1.45 } }, msg),
      h('div', { class: 'hang' },
        h('button', { class: 'btn', onclick: function () { s.close(); } }, 'Thôi'),
        h('button', { class: 'btn ' + (danger ? 'do' : 'xanh'), onclick: function () { s.close(); fn(); } }, okLabel)));
    s = App.ui.sheet('Chắc chưa?', body);
  };
  App.ui.prompt = function (title, label, value, okFn, khongHoa) { // khongHoa: ô số bước, ô link thì giữ nguyên chữ thường
    var s, inp = h('input', { class: 'inp', value: value || '', placeholder: label, maxlength: 80, 'data-hoa': khongHoa ? null : '' });
    function go() {
      var v = inp.value.trim();
      if (!v) { inp.classList.add('loi'); inp.focus(); return; }
      s.close(); okFn(v);
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    s = App.ui.sheet(title, h('div', null, inp, h('div', { class: 'hang' }, h('button', { class: 'ok', 'aria-label': 'Xong', onclick: go }, ico('check')))));
    setTimeout(function () { inp.focus(); inp.select(); }, 250);
  };

  /* ---------- quản lý bước và chặng: dùng chung cho trang lộ trình và bảng bước trong sơ đồ ---------- */
  App.ui.bao = function (msg, acts) { // dòng báo có nút (Hoàn tác…)
    var old = document.querySelector('.sd-toast'); if (old) old.remove();
    var t = h('div', { class: 'sd-toast' + (acts ? ' nut' : '') }, h('span', null, msg), (acts || []).map(function (a) {
      return h('button', { onclick: function () { t.remove(); a.fn(); } }, a.label);
    }));
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('tat'); setTimeout(function () { t.remove(); }, 300); }, acts ? 9000 : 2600);
  };
  function menuTai(neo, items) { // menu mở ngay cạnh nút vừa bấm
    App.ui.menu(items);
    var m = document.querySelector('.menu'); if (!m || !neo) return;
    var r = neo.getBoundingClientRect();
    m.style.right = 'auto';
    m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.left)) + 'px';
    m.style.top = Math.max(8, Math.min(window.innerHeight - m.offsetHeight - 8, r.bottom + 4)) + 'px';
  }
  function choBuoc(sid) {
    var s = App.data.steps[sid], c = s && course(s.courseId), out = null;
    if (c) c.stages.forEach(function (sg, j) { var i = sg.steps.indexOf(sid); if (i >= 0) out = { s: s, c: c, sg: sg, j: j, i: i }; });
    return out;
  }
  function buocDangMo() { var m = /^#\/buoc\/([^/]+)/.exec(location.hash || ''); return m ? decodeURIComponent(m[1]) : null; }
  function doiTenBuoc(sid) {
    var s = App.data.steps[sid]; if (!s) return;
    App.ui.prompt('Đổi tên bước', 'Tên bước', s.title, function (v) {
      if (s.root && s.root.text === s.title) s.root.text = v; // ý gốc đang mang tên bước thì đổi theo
      s.title = v; delete s.chuaTen; App.save(); App.render(true);
    });
  }
  function doiSoBuoc(sid) {
    var s = App.data.steps[sid]; if (!s) return;
    App.ui.prompt('Đổi số bước', 'Số bước, ví dụ 3 hoặc 4–5', s.num, function (v) { s.num = v.slice(0, 10); App.save(); App.render(true); }, true);
  }
  function doiChoBuoc(sid, dir) { // lên / xuống một nấc; tới đầu hoặc cuối chặng thì sang chặng kề bên
    var p = choBuoc(sid); if (!p) return;
    var k = p.i + dir, st = p.c.stages;
    if (k >= 0 && k < p.sg.steps.length) { p.sg.steps.splice(p.i, 1); p.sg.steps.splice(k, 0, sid); }
    else if (st[p.j + dir]) { p.sg.steps.splice(p.i, 1); if (dir < 0) st[p.j - 1].steps.push(sid); else st[p.j + 1].steps.unshift(sid); }
    else return;
    App.save(); App.render(true);
  }
  function xoaBuoc(sid) {
    var p = choBuoc(sid), d = App.data; if (!p) return;
    var s = p.s, dem = App.counts ? App.counts(s) : { y: 0 };
    function lam() {
      var noi = [], ds = courseSteps(p.c), vt = ds.indexOf(s), ke = ds[vt - 1] || ds[vt + 1];
      p.sg.steps.splice(p.sg.steps.indexOf(sid), 1);
      Object.keys(d.steps).forEach(function (k) {
        (d.steps[k].links || []).forEach(function (l) { if (l.to === sid) noi.push({ k: k, l: l }); });
        d.steps[k].links = (d.steps[k].links || []).filter(function (l) { return l.to !== sid; });
      });
      delete d.steps[sid];
      var last = d.last; if (last && last.stepId === sid) d.last = null;
      App.save();
      if (buocDangMo() === sid) App.go(ke ? '#/buoc/' + ke.id : '#/khoa/' + p.c.id); else App.render(true);
      App.ui.bao('Đã xoá bước ' + s.num + ' «' + s.title + '».', [{ label: 'Hoàn tác', fn: function () {
        if (d.steps[sid] || d.courses.indexOf(p.c) < 0) return;
        var sg = p.c.stages.indexOf(p.sg) >= 0 ? p.sg : p.c.stages[p.c.stages.length - 1];
        if (!sg) { sg = { id: App.uid(), name: 'Chặng 1', steps: [] }; p.c.stages.push(sg); }
        d.steps[sid] = s; sg.steps.splice(Math.min(p.i, sg.steps.length), 0, sid);
        noi.forEach(function (o) { if (d.steps[o.k]) d.steps[o.k].links.push(o.l); });
        App.save(); App.render(true);
      } }]);
    }
    if (dem.y || dem.anh || dem.am || dem.video) App.ui.confirm('Xoá bước “' + s.title + '” cùng ' + dem.y + ' ý, ảnh, ghi âm trong đó?', 'Xoá bước', lam, true);
    else lam();
  }
  function menuBuocDs(sid, neo) {
    var p = choBuoc(sid); if (!p) return;
    var st = p.c.stages, dau = p.i === 0 && !st[p.j - 1], cuoi = p.i === p.sg.steps.length - 1 && !st[p.j + 1], items = [
      { icon: 'edit', label: 'Đổi tên bước', fn: function () { doiTenBuoc(sid); } },
      { icon: 'so', label: 'Đổi số bước', fn: function () { doiSoBuoc(sid); } }];
    if (!dau) items.push({ icon: 'len', label: 'Đưa lên trên', fn: function () { doiChoBuoc(sid, -1); } });
    if (!cuoi) items.push({ icon: 'xuong', label: 'Đưa xuống dưới', fn: function () { doiChoBuoc(sid, 1); } });
    items.push({ icon: 'trash', label: 'Xoá bước', danger: true, fn: function () { xoaBuoc(sid); } });
    menuTai(neo, items);
  }
  function menuChang(cid, gid, neo) {
    var c = course(cid), d = App.data; if (!c) return;
    var j = -1; c.stages.forEach(function (g, k) { if (g.id === gid) j = k; });
    var sg = c.stages[j]; if (!sg) return;
    function doi(dir) { c.stages.splice(j, 1); c.stages.splice(j + dir, 0, sg); App.save(); App.render(true); }
    var items = [{ icon: 'edit', label: 'Đổi tên chặng', fn: function () {
      App.ui.prompt('Đổi tên chặng', 'Tên chặng', sg.name, function (v) { sg.name = v; App.save(); App.render(true); });
    } }];
    if (j > 0) items.push({ icon: 'len', label: 'Đưa chặng lên trên', fn: function () { doi(-1); } });
    if (j < c.stages.length - 1) items.push({ icon: 'xuong', label: 'Đưa chặng xuống dưới', fn: function () { doi(1); } });
    items.push({ icon: 'trash', label: 'Xoá chặng', danger: true, fn: function () {
      function lam() {
        var mo = buocDangMo(), trong = sg.steps.indexOf(mo) >= 0;
        sg.steps.forEach(function (sid) {
          Object.keys(d.steps).forEach(function (k) { d.steps[k].links = (d.steps[k].links || []).filter(function (l) { return l.to !== sid; }); });
          delete d.steps[sid];
          if (d.last && d.last.stepId === sid) d.last = null;
        });
        c.stages.splice(c.stages.indexOf(sg), 1);
        App.save();
        if (trong) App.go('#/khoa/' + c.id); else App.render(true);
      }
      if (sg.steps.length) App.ui.confirm('Xoá chặng “' + sg.name + '” cùng ' + sg.steps.length + ' bước và mọi ý trong đó? Không hoàn lại được.', 'Xoá chặng', lam, true);
      else lam();
    } });
    menuTai(neo, items);
  }
  // nút ⋯ nhỏ gắn vào một dòng bước hoặc tên chặng
  function nutQL(nhan, fn) {
    var b = h('button', { class: 'ql', 'aria-label': nhan, title: nhan }, ico('dots'));
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(b); });
    return b;
  }
  /* sửa tên ngay tại chỗ: Enter hoặc bấm ra ngoài = lưu, Esc = thôi */
  function suaTaiCho(el, cu, luu) {
    if (el.isContentEditable) return;
    var xong = false;
    el.textContent = cu; el.setAttribute('contenteditable', 'true'); el.classList.add('sua-ten'); el.setAttribute('spellcheck', 'false');
    el.focus();
    try { var r = document.createRange(); r.selectNodeContents(el); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(r); } catch (e) {}
    function ket(giu) {
      if (xong) return; xong = true;
      var v = el.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
      el.removeAttribute('contenteditable'); el.classList.remove('sua-ten');
      if (giu && v && v !== cu) luu(v); else App.render(true);
    }
    el.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); ket(true); }
      else if (e.key === 'Escape') { e.preventDefault(); ket(false); }
    });
    el.addEventListener('paste', function (e) { e.preventDefault(); e.stopPropagation(); document.execCommand('insertText', false, ((e.clipboardData && e.clipboardData.getData('text/plain')) || '').replace(/\s+/g, ' ')); });
    ['pointerdown', 'click', 'dblclick'].forEach(function (k) { el.addEventListener(k, function (e) { if (!xong) e.stopPropagation(); if (!xong && k === 'click') e.preventDefault(); }); });
    el.addEventListener('blur', function () { ket(true); });
  }
  function datTenBuoc(sid, v) {
    var b = App.data.steps[sid]; if (!b) return;
    if (b.root && b.root.text === b.title) b.root.text = v; // ý gốc đang mang tên bước thì đổi theo
    b.title = v; delete b.chuaTen; App.save(); App.render(true);
  }
  App.quanLy = {
    // kích đúp vào tên bước / tên chặng để sửa tại chỗ
    suaTenBuoc: function (el, sid) { var b = App.data.steps[sid]; if (b) suaTaiCho(el, b.title, function (v) { datTenBuoc(sid, v); }); },
    suaTenChang: function (el, cid, gid) {
      var c = course(cid), sg = c && c.stages.filter(function (g) { return g.id === gid; })[0];
      if (sg) suaTaiCho(el, sg.name, function (v) { sg.name = v; App.save(); App.render(true); });
    },
    nutBuoc: function (sid) { return nutQL('Tuỳ chọn của bước', function (b) { menuBuocDs(sid, b); }); },
    nutChang: function (cid, gid) { return nutQL('Tuỳ chọn của chặng', function (b) { menuChang(cid, gid, b); }); },
    xoaBuoc: xoaBuoc, doiTenBuoc: doiTenBuoc
  };

  /* ---------- router ---------- */
  App.go = function (hash) {
    hash = hash.charAt(0) === '#' ? hash : '#' + hash;
    if (location.hash === hash) App.render(); else location.hash = hash;
  };
  App.render = function (keep) {
    var el = document.getElementById('man');
    var y = window.scrollY;
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    closeAll();
    el.innerHTML = '';
    try {
      var d = App.data, a = parts[0];
      if (!a) App.views.home(el);
      else if (a === 'hoi-bot') App.views.hoiBot(el);
      else if (a === 'khoa' && course(parts[1])) {
        if (parts[2] === 'ban-do') {
          if (App.views.banDo) App.views.banDo(el, parts[1]);
          else dangLam(el, '#/khoa/' + parts[1], 'Bản đồ liên đới');
        } else App.views.khoa(el, parts[1]);
      } else if (a === 'buoc' && d.steps[parts[1]]) {
        var st = d.steps[parts[1]];
        d.last = { courseId: st.courseId, stepId: st.id }; App.save();
        if (App.views.soDo) App.views.soDo(el, st.id);
        else dangLam(el, '#/khoa/' + st.courseId, 'Sơ đồ ý · ' + st.title);
      } else { App.go('#/'); return; }
    } catch (err) {
      console.error(err);
      el.appendChild(h('div', { class: 'trang' }, h('p', null, 'Có lỗi khi mở màn này.'), h('a', { href: '#/' }, 'Về trang chủ')));
    }
    window.scrollTo(0, keep === true ? y : 0);
  };
  function dangLam(el, back, title) {
    el.appendChild(h('div', { class: 'topbar pill' },
      h('a', { class: 'ibtn', href: back, 'aria-label': 'Quay lại' }, ico('back')),
      h('span', { class: 'seg on' }, h('span', null, title))));
    el.appendChild(h('div', { class: 'trang' }, h('div', { class: 'sapco' }, h('b', null, 'Đang làm'), h('p', null, 'Màn này chưa có trong bản thử.'))));
  }

  /* ---------- trang chủ ---------- */
  /* nút logo = nút home / file */
  function menuFile() {
    App.ui.menu([
      { icon: 'book', label: 'Trang chủ', fn: function () { App.go('#/'); } },
      { icon: 'plus', label: 'Tạo khoá mới', fn: function () { if (location.hash.replace(/^#\/?/, '')) location.hash = '#/'; setTimeout(taoKhoa, 60); } },
      { icon: 'layers', label: 'Sao lưu ra file', fn: saoLuu },
      { icon: 'undo', label: 'Khôi phục từ file', fn: khoiPhuc }
    ]);
    var m = document.querySelector('.menu'); if (m) m.classList.add('trai');
    if (m && App.dongBo && App.dongBo.vaoMenu) App.dongBo.vaoMenu(m);
  }
  function saoLuu() {
    var d = new Date(), ten = 'hoc-va-day-' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.json';
    var a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(App.data)], { type: 'application/json' })), download: ten });
    document.body.appendChild(a); a.click(); a.remove();
  }
  App.saoLuu = saoLuu;
  function khoiPhuc() {
    var inp = h('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', function () {
      var f = inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var d; try { d = JSON.parse(r.result); } catch (e) {}
        if (!d || !Array.isArray(d.courses) || !d.steps) { App.ui.confirm('File này không phải file sao lưu của app.', 'Đã hiểu', function () {}); return; }
        App.ui.confirm('Thay toàn bộ khoá hiện có bằng nội dung trong file “' + f.name + '”?', 'Khôi phục', function () { App.data = d; App.save(); App.go('#/'); });
      };
      r.readAsText(f);
    });
    inp.click();
  }
  function homeBar(active) {
    return h('div', { class: 'topbar pill' },
      h('button', { class: 'logo', 'aria-label': 'Trang chủ và file', onclick: menuFile }, h('img', { src: 'anh/logo.svg', alt: '' })),
      h('a', { class: 'seg' + (active === 'khoa' ? ' on' : ''), href: '#/' }, ico('book'), h('span', null, 'Khoá học')),
      h('a', { class: 'seg' + (active === 'bot' ? ' on' : ''), href: '#/hoi-bot' }, ico('chat'), h('span', null, 'Hỏi bot')),
      h('button', { class: 'ibtn', 'aria-label': 'Thêm', onclick: function () {
        App.ui.menu([{ icon: 'undo', label: 'Xoá hết, về dữ liệu mẫu', danger: true, fn: function () {
          App.ui.confirm('Mọi khoá, bước và ý bạn đã ghi sẽ bị xoá, trở về 2 khoá mẫu.', 'Xoá về mẫu', App.reset, true);
        } }]);
      } }, ico('dots')));
  }

  App.views.hoiBot = function (el) {
    el.appendChild(homeBar('bot'));
    el.appendChild(h('div', { class: 'trang' }, h('div', { class: 'sapco' }, h('b', null, 'Sắp có'),
      h('p', null, 'Hỏi bot sẽ trả lời từ chính những gì bạn đã ghi trong các khoá.'))));
  };

  App.views.home = function (el) {
    var d = App.data;
    var hoc = d.courses.filter(function (c) { return c.role === 'hoc'; }).length;
    var day = d.courses.filter(function (c) { return c.role === 'day'; }).length;
    el.appendChild(homeBar('khoa'));

    var main = h('div'), res = h('div', { style: { display: 'none' } });
    var inp = h('input', { type: 'search', placeholder: 'Tìm trong mọi khoá: "mặt cắt"...', 'aria-label': 'Tìm trong mọi khoá', autocomplete: 'off' });
    inp.addEventListener('input', function () {
      var q = inp.value.trim();
      main.style.display = q ? 'none' : '';
      res.style.display = q ? '' : 'none';
      if (q) ketQua(res, q);
    });

    // thẻ Học tiếp
    var ls = d.last && d.steps[d.last.stepId], lc = ls && course(ls.courseId);
    if (ls && lc) {
      main.appendChild(h('button', { class: 'hoctiep', onclick: function () { App.go('#/buoc/' + ls.id); } },
        h('span', { class: 'bieu' }, ico('branch')),
        h('span', { class: 'chu' }, h('small', null, 'HỌC TIẾP · ' + lc.name), h('b', null, 'Bước ' + ls.num + ' · ' + ls.title)),
        ico('chev')));
    }
    var luoi = h('div', { class: 'luoi' });
    d.courses.forEach(function (c) {
      var st = courseSteps(c), x = xong(c);
      luoi.appendChild(h('a', { class: 'khoa', href: '#/khoa/' + c.id },
        h('div', { class: 'bia', style: { background: c.color } }, h('i', { class: 'khoi' }),
          h('span', { class: 'tag ' + c.role }, c.role === 'day' ? 'Đang dạy' : 'Đang học')),
        h('div', { class: 'tt' }, h('b', null, c.name),
          h('small', null, st.length + ' bước · ' + x + ' đã hiểu'),
          h('div', { class: 'tien' }, h('i', { style: { width: (st.length ? Math.round(100 * x / st.length) : 0) + '%' } })))));
    });
    luoi.appendChild(h('button', { class: 'moi', onclick: taoKhoa }, ico('plus'), 'Tạo khoá mới'));
    main.appendChild(luoi);

    el.appendChild(h('div', { class: 'trang' },
      h('h1', { class: 'tde' }, 'Khoá học của Nam'),
      h('p', { class: 'phu' }, d.courses.length + ' khoá · đang học ' + hoc + ' · đang dạy ' + day),
      h('label', { class: 'search' }, ico('search'), inp),
      res, main));
  };

  function ketQua(box, q) {
    var nq = norm(q), out = [];
    function mark(text) {
      var i = norm(text).indexOf(nq);
      if (i < 0) return text;
      return [text.slice(0, i), h('mark', null, text.slice(i, i + nq.length)), text.slice(i + nq.length)];
    }
    App.data.courses.forEach(function (c) {
      courseSteps(c).forEach(function (s) {
        var where = c.name + ' · Bước ' + s.num + ' ' + s.title;
        if (norm(s.title).indexOf(nq) >= 0) out.push({ t: s.title, c: c, w: 'Bước ' + s.num + ' · ' + c.name, id: s.id });
        (function walk(list, isRoot) {
          list.forEach(function (nd) {
            if (!(isRoot && nd.text === s.title) && norm(nd.text).indexOf(nq) >= 0) out.push({ t: nd.text, c: c, w: where, id: s.id });
            walk(nd.children || [], false);
          });
        })([s.root], true);
      });
    });
    box.innerHTML = '';
    if (!out.length) { box.appendChild(h('div', { class: 'kq' }, h('div', { class: 'trong-kq' }, 'Không thấy gì khớp "' + q + '".'))); return; }
    box.appendChild(h('div', { class: 'kq' }, out.slice(0, 50).map(function (r) {
      return h('button', { onclick: function () { App.go('#/buoc/' + r.id); } },
        h('div', { class: 't' }, mark(r.t)),
        h('div', { class: 'k' }, h('i', { style: { background: r.c.color } }), r.w));
    })));
  }

  /* ---------- tạo khoá ---------- */
  function copyNode(nd) {
    return { id: App.uid(), text: nd.text, bold: nd.bold, color: nd.color, media: [], children: (nd.children || []).map(copyNode) };
  }
  function taoKhoa() {
    var color = COLORS[0], mode = 'trong', src = null, s;
    var name = h('input', { class: 'inp', placeholder: 'Tên khoá, ví dụ: Excel cho xưởng mộc', maxlength: 60, 'data-hoa': '' });
    var cols = h('div', { class: 'mauhang' }), modes = h('div', { class: 'chips' }), pick = h('div', { class: 'chips', style: { marginTop: '10px' } });
    function draw() {
      cols.innerHTML = ''; modes.innerHTML = ''; pick.innerHTML = '';
      COLORS.forEach(function (c) {
        cols.appendChild(h('button', { class: 'mau' + (c === color ? ' on' : ''), style: { '--c': c }, 'aria-label': 'Màu ' + c, onclick: function () { color = c; draw(); } }));
      });
      [['trong', 'Trống'], ['mau', 'Mẫu 3 chặng'], ['chep', 'Chép từ khoá khác']].forEach(function (m) {
        modes.appendChild(h('button', { class: 'chip' + (mode === m[0] ? ' on' : ''), onclick: function () { mode = m[0]; draw(); } }, m[1]));
      });
      if (mode === 'chep') App.data.courses.forEach(function (c) {
        pick.appendChild(h('button', { class: 'chip' + (src === c.id ? ' on' : ''), onclick: function () { src = c.id; draw(); } }, c.name));
      });
    }
    function go() {
      var nm = name.value.trim();
      if (!nm) { name.classList.add('loi'); name.focus(); return; }
      var d = App.data, id = App.uid(), c = { id: id, name: nm, color: color, role: 'hoc', stages: [] };
      function mkStage(name, ids) { return { id: App.uid(), name: name, steps: ids || [] }; }
      if (mode === 'mau') ['Làm quen', 'Dựng hình', 'Ra xưởng'].forEach(function (n) { c.stages.push(mkStage(n)); });
      if (mode === 'chep' && src && course(src)) {
        course(src).stages.forEach(function (sg) {
          var ids = [];
          sg.steps.forEach(function (sid) {
            var o = d.steps[sid]; if (!o) return;
            var nid = App.uid(), r = copyNode(o.root);
            r.text = o.root.text;
            d.steps[nid] = { id: nid, courseId: id, num: o.num, title: o.title, status: 'chua', links: [], root: r };
            ids.push(nid);
          });
          c.stages.push(mkStage(sg.name, ids));
        });
      }
      d.courses.push(c); App.save(); s.close(); App.go('#/khoa/' + id);
    }
    name.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    name.addEventListener('input', function () { name.classList.remove('loi'); });
    draw();
    s = App.ui.sheet('Khoá học mới', h('div', null, name,
      h('span', { class: 'nhan' }, 'Màu bìa'), cols,
      h('span', { class: 'nhan' }, 'Bắt đầu từ'), modes, pick,
      h('div', { class: 'hang' }, h('button', { class: 'ok', 'aria-label': 'Tạo khoá', onclick: go }, ico('check')))));
  }

  /* ---------- lộ trình ---------- */
  function phuDe(st) {
    var c = App.counts(st), p = [];
    if (!c.y) return 'chưa ghi';
    p.push(c.y + ' ý');
    if (c.anh) p.push(c.anh + ' ảnh');
    if (c.am) p.push(c.am + ' ghi âm');
    if (c.video) p.push(c.video + ' video');
    return p.join(' · ');
  }
  function anhBuoc(st) {
    var out = [];
    (function walk(l) { l.forEach(function (n) { if (n.img && out.length < 2) out.push(n.img); walk(n.children || []); }); })(st.root.children || []);
    return out;
  }
  function nextNum(c) {
    var m = 0;
    courseSteps(c).forEach(function (s) { (String(s.num).match(/\d+/g) || []).forEach(function (x) { m = Math.max(m, +x); }); });
    return String(m + 1);
  }

  App.views.khoa = function (el, id) {
    var c = course(id), d = App.data;
    el.appendChild(h('div', { class: 'topbar pill' },
      h('a', { class: 'ibtn', href: '#/', 'aria-label': 'Về trang chủ' }, ico('back')),
      h('span', { class: 'seg on' }, h('span', null, c.name)),
      h('button', { class: 'ibtn', 'aria-label': 'Thêm', onclick: function () { menuKhoa(c); } }, ico('dots'))));

    var st = courseSteps(c), x = xong(c);
    var wrap = h('div');
    c.stages.forEach(function (sg, i) {
      var lst = h('div', { class: 'lst' });
      sg.steps.forEach(function (sid) { if (d.steps[sid]) lst.appendChild(theBuoc(d.steps[sid], wrap)); });
      wrap.appendChild(h('section', { class: 'chang', 'data-i': i }, h('div', { class: 'tn' }, h('span', { title: 'Kích đúp để đổi tên', ondblclick: function (e) { App.quanLy.suaTenChang(e.currentTarget, c.id, sg.id); } }, 'Chặng ' + (i + 1) + ' · ' + sg.name), App.quanLy.nutChang(c.id, sg.id)), lst));
    });
    if (!c.stages.length) wrap.appendChild(h('div', { class: 'rong' }, 'Khoá còn trống. Bấm "Bước mới" để thêm bước đầu tiên.'));

    el.appendChild(h('div', { class: 'trang' },
      h('div', { class: 'tgl pill' },
        h('button', { class: 'on' }, 'Danh sách'),
        h('button', { onclick: function () { App.go('#/khoa/' + id + '/ban-do'); } }, 'Bản đồ')),
      h('div', { class: 'tdo-bar' }, h('i', { style: { width: (st.length ? Math.round(100 * x / st.length) : 0) + '%' } })),
      h('div', { class: 'tdo-chu' }, 'Đã hiểu ' + x + '/' + st.length + ' bước'),
      wrap));
    el.appendChild(h('button', { class: 'fab', onclick: function () { buocMoi(c); } }, ico('plus'), 'Bước mới'));
  };

  function theBuoc(s, wrap) {
    var imgs = anhBuoc(s);
    var card = h('div', { class: 'buoc', 'data-id': s.id, role: 'button', tabindex: 0 },
      h('span', { class: 'so' + (s.status === 'xong' ? ' xong' : '') }, s.num),
      h('div', { class: 'nd' }, h('div', { class: 'ten' }, s.title), h('div', { class: 'ps' }, phuDe(s))),
      imgs.length ? h('div', { class: 'anh' }, imgs.map(function (u) { return h('span', { style: { backgroundImage: 'url("' + u + '")' } }); })) : null,
      App.quanLy.nutBuoc(s.id));
    card.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var tMo;
    card.addEventListener('click', function () {
      if (Date.now() - (App._keoXong || 0) < 400) return;
      clearTimeout(tMo); // chờ một nhịp xem có phải kích đúp (sửa tên) không rồi mới mở bước
      tMo = setTimeout(function () {
        App.data.last = { courseId: s.courseId, stepId: s.id }; App.save();
        App.go('#/buoc/' + s.id);
      }, 260);
    });
    card.addEventListener('dblclick', function (e) {
      var ten = card.querySelector('.ten');
      if (!ten || !ten.contains(e.target)) return;
      clearTimeout(tMo); App.quanLy.suaTenBuoc(ten, s.id);
    });
    card.addEventListener('keydown', function (e) { if (e.key === 'Enter') card.click(); });
    giuKeo(card, wrap, s.courseId);
    return card;
  }

  /* Giữ ~400ms rồi kéo để đổi thứ tự (chuột, cảm ứng) */
  document.addEventListener('touchmove', function (e) { if (App._keo) e.preventDefault(); }, { passive: false });

  function giuKeo(card, wrap, cid) {
    card.addEventListener('pointerdown', function (e) {
      if (App._keo || (e.pointerType === 'mouse' && e.button !== 0)) return;
      var pid = e.pointerId, sx = e.clientX, sy = e.clientY, lx = sx, ly = sy, on = false, timer, tick, ph, offY, offX;
      var secs = function () { return Array.prototype.slice.call(wrap.querySelectorAll('.chang')); };

      function place() {
        // chọn chặng gần nhất theo chiều dọc, rồi chỗ chèn theo vị trí ngón tay
        var best = null, bd = 1e9;
        secs().forEach(function (s) {
          var r = s.getBoundingClientRect();
          var dd = ly < r.top ? r.top - ly : ly > r.bottom ? ly - r.bottom : 0;
          if (dd < bd) { bd = dd; best = s; }
        });
        if (!best) return;
        var lst = best.querySelector('.lst'), before = null;
        var items = Array.prototype.slice.call(lst.children).filter(function (k) { return k !== card && k !== ph; });
        for (var i = 0; i < items.length; i++) {
          var r = items[i].getBoundingClientRect();
          if (ly < r.top + r.height / 2) { before = items[i]; break; }
        }
        var cur = ph.parentNode === lst ? ph.nextElementSibling : undefined;
        // bỏ qua chính card (fixed) khi xét vị trí hiện tại
        while (cur && cur === card) cur = cur.nextElementSibling;
        if (ph.parentNode !== lst || cur !== before) lst.insertBefore(ph, before);
      }
      function move() {
        card.style.top = (ly - offY) + 'px';
        card.style.left = (lx - offX) + 'px';
        place();
      }
      function start() {
        on = true; App._keo = true;
        var r = card.getBoundingClientRect();
        offY = ly - r.top; offX = lx - r.left;
        ph = h('div', { class: 'ph', style: { height: r.height + 'px' } });
        card.parentNode.insertBefore(ph, card);
        card.classList.add('keo');
        card.style.width = r.width + 'px'; card.style.left = r.left + 'px'; card.style.top = r.top + 'px';
        secs().forEach(function (s) { s.querySelector('.lst').classList.add('dang-keo'); });
        if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) {}
        tick = setInterval(function () {
          var lim = 70 + 62;
          if (ly < lim) window.scrollBy(0, -14); else if (ly > window.innerHeight - 80) window.scrollBy(0, 14);
          place();
        }, 30);
      }
      function stop(drop) {
        clearTimeout(timer); clearInterval(tick);
        document.removeEventListener('pointermove', mv);
        document.removeEventListener('pointerup', up);
        document.removeEventListener('pointercancel', up);
        if (!on) return;
        App._keo = false; App._keoXong = Date.now();
        if (drop) {
          var c = course(cid);
          secs().forEach(function (s, i) {
            c.stages[i].steps = Array.prototype.slice.call(s.querySelector('.lst').children).map(function (k) {
              return k === ph ? card.getAttribute('data-id') : (k !== card && k.getAttribute('data-id')) || null;
            }).filter(Boolean);
          });
          App.save();
        }
        App.render(true);
      }
      function mv(ev) {
        if (ev.pointerId !== pid) return;
        lx = ev.clientX; ly = ev.clientY;
        if (!on) { if (Math.hypot(lx - sx, ly - sy) > 10) stop(false); }
        else move();
      }
      function up(ev) { if (ev.pointerId === pid) stop(true); }
      document.addEventListener('pointermove', mv);
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', up);
      timer = setTimeout(start, 400);
    });
  }

  /* ---------- Bước mới ---------- */
  function buocMoi(c) {
    var s, stage = c.stages.length ? c.stages[c.stages.length - 1].id : '__moi';
    var name = h('input', { class: 'inp', placeholder: 'Tên bước', maxlength: 80, 'data-hoa': '' });
    var num = h('input', { class: 'inp', value: nextNum(c), maxlength: 10, 'aria-label': 'Số bước' });
    var newName = h('input', { class: 'inp', placeholder: 'Tên chặng mới', maxlength: 60, value: c.stages.length ? '' : 'Chặng 1', 'data-hoa': '' });
    var chips = h('div', { class: 'chips' });
    function draw() {
      chips.innerHTML = '';
      c.stages.forEach(function (sg, i) {
        chips.appendChild(h('button', { class: 'chip' + (stage === sg.id ? ' on' : ''), onclick: function () { stage = sg.id; draw(); } }, 'Chặng ' + (i + 1) + ' · ' + sg.name));
      });
      chips.appendChild(h('button', { class: 'chip' + (stage === '__moi' ? ' on' : ''), onclick: function () { stage = '__moi'; draw(); newName.focus(); } }, '+ Chặng mới'));
      newName.style.display = stage === '__moi' ? '' : 'none';
    }
    function go() {
      var t = name.value.trim();
      if (!t) { name.classList.add('loi'); name.focus(); return; }
      var sg;
      if (stage === '__moi') { sg = { id: App.uid(), name: newName.value.trim() || 'Chặng ' + (c.stages.length + 1), steps: [] }; c.stages.push(sg); }
      else sg = c.stages.filter(function (k) { return k.id === stage; })[0];
      var id = App.uid();
      App.data.steps[id] = { id: id, courseId: c.id, num: num.value.trim() || nextNum(c), title: t, status: 'chua', links: [], root: { id: App.uid(), text: t, media: [], children: [] } };
      sg.steps.push(id); App.save(); s.close(); App.render(true);
    }
    name.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    name.addEventListener('input', function () { name.classList.remove('loi'); });
    draw();
    num.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    newName.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    // gọn 2 hàng: tên · số bước · tick  /  chặng
    s = App.ui.sheet('Bước mới', h('div', { class: 'bm' },
      h('div', { class: 'bm-h' }, name, h('span', { class: 'nhan' }, 'Số bước'), num,
        h('button', { class: 'ok', 'aria-label': 'Thêm bước', onclick: go }, ico('check'))),
      h('div', { class: 'bm-h c' }, h('span', { class: 'nhan' }, 'Chặng'), chips, newName)));
    setTimeout(function () { name.focus(); }, 250);
  }

  /* ---------- menu khoá ---------- */
  function menuKhoa(c) {
    App.ui.menu([
      { icon: 'edit', label: 'Đổi tên khoá', fn: function () {
        App.ui.prompt('Đổi tên khoá', 'Tên khoá', c.name, function (v) { c.name = v; App.save(); App.render(true); });
      } },
      { icon: 'layers', label: 'Thêm chặng', fn: function () {
        App.ui.prompt('Thêm chặng', 'Tên chặng', '', function (v) { c.stages.push({ id: App.uid(), name: v, steps: [] }); App.save(); App.render(true); });
      } },
      { icon: 'swap', label: c.role === 'hoc' ? 'Đổi sang Đang dạy' : 'Đổi sang Đang học', fn: function () {
        c.role = c.role === 'hoc' ? 'day' : 'hoc'; App.save(); App.render(true);
      } },
      { icon: 'trash', label: 'Xoá khoá', danger: true, fn: function () {
        App.ui.confirm('Xoá khoá "' + c.name + '" cùng mọi bước và ý đã ghi? Không hoàn lại được.', 'Xoá khoá', function () { xoaKhoa(c); }, true);
      } }
    ]);
  }
  function xoaKhoa(c) {
    var d = App.data, gone = {};
    courseSteps(c).forEach(function (s) { gone[s.id] = 1; delete d.steps[s.id]; });
    for (var k in d.steps) d.steps[k].links = (d.steps[k].links || []).filter(function (l) { return !gone[l.to]; });
    d.courses = d.courses.filter(function (x) { return x.id !== c.id; });
    if (d.last && gone[d.last.stepId]) {
      var f = d.courses[0] && courseSteps(d.courses[0])[0];
      d.last = f ? { courseId: f.courseId, stepId: f.id } : null;
    }
    App.save(); App.go('#/');
  }

  window.addEventListener('hashchange', function () { App.render(); });
  document.addEventListener('DOMContentLoaded', function () {
    // chờ ảnh nhỏ nạp xong từ IndexedDB rồi mới vẽ
    (App.san || Promise.resolve()).then(function () { App.render(); if (App.dongBo && App.dongBo.batDau) App.dongBo.batDau(); });
  });
})();
