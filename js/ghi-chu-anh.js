/* Ghi chú lên ảnh khi xem tràn màn hình — bộ công cụ làm theo Quicknote (hocnghenoithat.vn/qnote):
   bút · chữ kèm mũi tên · đường nét đứt · kích thước · khung · số thứ tự · chữ · bảng màu · 3 độ dày · tẩy · cắt ảnh · hoàn tác.
   Toạ độ nét vẽ tính theo điểm ảnh của ảnh gốc. Ảnh gốc không bị sửa: nét vẽ + vùng cắt lưu ở node.ann, ảnh đã ghi chú lưu riêng (node.imgAnn).
   Dùng: App.anh.open(node, { before: fn, done: fn }) */
(function () {
  'use strict';
  var App = window.App, h = App.h;
  var COLORS = ['#ff3b30', '#ff9f0a', '#ffd60a', '#30d158', '#2563eb', '#000000', '#ffffff'];
  var LIGHT = ['#ffffff', '#ffd60a', '#ff9f0a', '#30d158'];
  var LW = [2, 3.2, 5.2], NUMK = [0.75, 1, 1.4];
  var FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
  var TOUCH = 'ontouchstart' in window;
  var IC = {
    xong: '<path d="M5 12.5l4.500 4.500L19 7.500"/>',
    dong: '<path d="M6 6l12 12M18 6L6 18"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 010 11H11"/>',
    crop: '<path d="M6 2v14a2 2 0 002 2h14"/><path d="M18 22V8a2 2 0 00-2-2H2"/>',
    pen: '<path d="M15.500 4.500l4 4L8 20H4v-4z"/><path d="M13.500 6.500l4 4"/>',
    arrowtext: '<path d="M2 9.500h9.500M6.750 9.500V21" style="stroke:#0866ff;stroke-width:2.400"/><path d="M10.500 16.500L20.500 5.500"/><path d="M13 5h8v8"/>',
    line: '<path d="M5 19L19 5" stroke-dasharray="3.200 2.600"/>',
    dim: '<path d="M4 12h16"/><path d="M4 8v8M20 8v8"/>',
    rect: '<rect x="4" y="5" width="16" height="14" rx="2"/>',
    num: '<circle cx="12" cy="12" r="9"/><path d="M10.200 9.200L12.600 7.500V16.500"/>',
    text: '<path d="M5 5h14"/><path d="M12 5v15"/>',
    eraser: '<path d="M20 20H8l-5-5a2 2 0 010-2.800L13 2.400a2 2 0 012.800 0l5.200 5.200a2 2 0 010 2.800L11 20"/><path d="M6 11l7 7"/>',
    xoa: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    grip: '<path d="M5 8h14M5 12h14M5 16h14"/>',
    micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M9 21h6"/>'
  };
  function ic(n) { return h('span', { class: 'ic', html: '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>' }); }
  function uid() { return App.uid(); }
  var mctx = document.createElement('canvas').getContext('2d');

  /* ---------- vẽ (dùng chung cho màn hình và khi xuất ảnh) ---------- */
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function textBox(o) {
    mctx.font = '600 ' + o.size + 'px ' + FONT;
    var pad = o.size * 0.42, lh = o.size * 1.28, maxW = Math.max(o.size, o.w - pad * 2), lines = [], widest = 0;
    String(o.text || '').split('\n').forEach(function (par) {
      var cur = '';
      par.split(/(\s+)/).forEach(function (tok) {
        if (mctx.measureText(cur + tok).width <= maxW) { cur += tok; return; }
        if (cur.trim()) { lines.push(cur.trim()); cur = ''; }
        tok = tok.replace(/^\s+/, '');
        while (mctx.measureText(tok).width > maxW && tok.length > 1) { // từ dài quá: ngắt theo chữ
          var i = tok.length - 1;
          while (i > 1 && mctx.measureText(tok.slice(0, i)).width > maxW) i--;
          lines.push(tok.slice(0, i)); tok = tok.slice(i);
        }
        cur = tok;
      });
      lines.push(cur.trim());
    });
    lines.forEach(function (l) { widest = Math.max(widest, mctx.measureText(l).width); });
    return { lines: lines, pad: pad, lh: lh, w: Math.max(widest, o.size * 0.6) + pad * 2, h: lines.length * lh + pad * 2 };
  }
  function bbox(o) {
    if (o.t === 'pen') {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (var i = 0; i < o.p.length; i += 2) { x0 = Math.min(x0, o.p[i]); x1 = Math.max(x1, o.p[i]); y0 = Math.min(y0, o.p[i + 1]); y1 = Math.max(y1, o.p[i + 1]); }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    if (o.t === 'arrow' || o.t === 'line') return { x: Math.min(o.x1, o.x2), y: Math.min(o.y1, o.y2), w: Math.abs(o.x2 - o.x1), h: Math.abs(o.y2 - o.y1) };
    if (o.t === 'rect') return { x: Math.min(o.x, o.x + o.w), y: Math.min(o.y, o.y + o.h), w: Math.abs(o.w), h: Math.abs(o.h) };
    if (o.t === 'num') return { x: o.x - o.r, y: o.y - o.r, w: o.r * 2, h: o.r * 2 };
    var b = textBox(o); return { x: o.x, y: o.y, w: b.w, h: b.h };
  }
  function byId(objs, id) { for (var i = 0; i < objs.length; i++) if (objs[i].id === id) return objs[i]; return null; }
  /* chữ gắn kèm: nhãn kích thước nằm giữa đường; chữ của mũi tên nằm ở đuôi mũi tên */
  function syncAtt(objs, R) {
    objs.forEach(function (o) {
      if (o.t !== 'text' || !o.att) return;
      var a = byId(objs, o.att); if (!a) return;
      var b = textBox(o);
      if (a.dim) { o.x = (a.x1 + a.x2) / 2 - b.w / 2; o.y = (a.y1 + a.y2) / 2 - b.h / 2; return; }
      if (a.t !== 'arrow') return;
      var dx = a.x2 - a.x1, dy = a.y2 - a.y1, gap = a.lw * 5;
      if (!o.moved) {
        if (Math.abs(dx) >= Math.abs(dy)) { o.x = dx > 0 ? a.x1 - gap - b.w : a.x1 + gap; o.y = a.y1 - b.h / 2; }
        else { o.y = dy > 0 ? a.y1 - gap - b.h : a.y1 + gap; o.x = a.x1 - b.w / 2; }
        if (R) { o.x = Math.max(R.x, Math.min(R.x + R.w - b.w, o.x)); o.y = Math.max(R.y, Math.min(R.y + R.h - b.h, o.y)); } // không để chữ lọt ra ngoài ảnh
      } else { // người dùng đã dời chữ: đầu mũi tên đứng yên, đuôi bám theo mép khung chữ
        var cx = o.x + b.w / 2, cy = o.y + b.h / 2, vx = a.x2 - cx, vy = a.y2 - cy;
        var k = Math.min(Math.abs(vx) > 1e-6 ? (b.w / 2 + a.lw * 3.5) / Math.abs(vx) : 1e9, Math.abs(vy) > 1e-6 ? (b.h / 2 + a.lw * 3.5) / Math.abs(vy) : 1e9);
        if (k < 1) { a.x1 = cx + vx * k; a.y1 = cy + vy * k; }
      }
    });
  }
  function drawObj(ctx, o) {
    if (o.hide) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = o.color;
    if (o.lw) ctx.lineWidth = o.lw;
    if (o.color === '#ffffff' && o.t !== 'text' && o.t !== 'num') { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 4; }
    if (o.t === 'pen') {
      var p = o.p;
      ctx.beginPath();
      if (p.length <= 2) { ctx.arc(p[0], p[1], o.lw / 2, 0, 7); ctx.fill(); }
      else {
        ctx.moveTo(p[0], p[1]);
        for (var i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
        ctx.lineTo(p[p.length - 2], p[p.length - 1]); ctx.stroke();
      }
    } else if (o.t === 'arrow') {
      var dx = o.x2 - o.x1, dy = o.y2 - o.y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      var head = Math.min(len * 0.7, o.hd), hw = head * 0.58, bx = o.x2 - ux * head, by = o.y2 - uy * head;
      ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(bx + ux * head * 0.3, by + uy * head * 0.3); ctx.stroke();
      ctx.lineWidth = Math.max(1, o.lw * 0.5);
      ctx.beginPath(); ctx.moveTo(o.x2, o.y2); ctx.lineTo(bx - uy * hw, by + ux * hw); ctx.lineTo(bx + uy * hw, by - ux * hw); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (o.t === 'line') {
      if (o.dash) ctx.setLineDash([o.lw * 3, o.lw * 2.2]);
      ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2); ctx.stroke();
      if (o.dim) { // 2 vạch chặn đầu
        var lx = o.x2 - o.x1, ly = o.y2 - o.y1, ll = Math.hypot(lx, ly) || 1, nx = -ly / ll * o.tk, ny = lx / ll * o.tk;
        ctx.setLineDash([]); ctx.beginPath();
        ctx.moveTo(o.x1 - nx, o.y1 - ny); ctx.lineTo(o.x1 + nx, o.y1 + ny);
        ctx.moveTo(o.x2 - nx, o.y2 - ny); ctx.lineTo(o.x2 + nx, o.y2 + ny); ctx.stroke();
      }
    } else if (o.t === 'rect') {
      var r = bbox(o), rad = Math.min(o.lw * 4, r.w / 2, r.h / 2);
      ctx.beginPath();
      ctx.moveTo(r.x + rad, r.y); ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, rad); ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, rad);
      ctx.arcTo(r.x, r.y + r.h, r.x, r.y, rad); ctx.arcTo(r.x, r.y, r.x + r.w, r.y, rad); ctx.closePath(); ctx.stroke();
    } else if (o.t === 'num') {
      var dark = LIGHT.indexOf(o.color) >= 0;
      ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = o.r * 0.35;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1.5, o.r * 0.14); ctx.strokeStyle = o.color === '#ffffff' ? '#16202c' : '#fff'; ctx.stroke();
      ctx.fillStyle = dark ? '#16202c' : '#fff';
      ctx.font = '800 ' + (o.r * (o.n > 9 ? 1.05 : 1.25)) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(o.n), o.x, o.y + o.r * 0.06);
    } else if (o.t === 'text') {
      var b = textBox(o), rr = o.size * 0.4;
      if (o.bg && o.bg !== 'none') {
        ctx.fillStyle = rgba(o.bg, o.bgOpacity == null ? 1 : o.bgOpacity);
        ctx.beginPath();
        ctx.moveTo(o.x + rr, o.y); ctx.arcTo(o.x + b.w, o.y, o.x + b.w, o.y + b.h, rr); ctx.arcTo(o.x + b.w, o.y + b.h, o.x, o.y + b.h, rr);
        ctx.arcTo(o.x, o.y + b.h, o.x, o.y, rr); ctx.arcTo(o.x, o.y, o.x + b.w, o.y, rr); ctx.closePath(); ctx.fill();
        if (o.bd) { ctx.strokeStyle = o.bd; ctx.lineWidth = Math.max(1, o.size * 0.09); ctx.stroke(); }
      }
      ctx.fillStyle = o.color; ctx.font = '600 ' + o.size + 'px ' + FONT; ctx.textBaseline = 'middle';
      ctx.textAlign = o.align === 'center' ? 'center' : 'left';
      b.lines.forEach(function (l, i) { ctx.fillText(l, o.align === 'center' ? o.x + b.w / 2 : o.x + b.pad, o.y + b.pad + b.lh * (i + 0.5)); });
    }
    ctx.restore();
  }
  function distSeg(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)) : 0;
    return Math.hypot(px - x1 - t * dx, py - y1 - t * dy);
  }
  function hit(o, x, y, tol) {
    if (o.t === 'pen') {
      if (o.p.length <= 2) return Math.hypot(x - o.p[0], y - o.p[1]) <= tol + o.lw;
      for (var i = 0; i < o.p.length - 2; i += 2) if (distSeg(x, y, o.p[i], o.p[i + 1], o.p[i + 2], o.p[i + 3]) <= tol + o.lw / 2) return true;
      return false;
    }
    if (o.t === 'arrow' || o.t === 'line') return distSeg(x, y, o.x1, o.y1, o.x2, o.y2) <= tol + o.lw / 2;
    if (o.t === 'num') return Math.hypot(x - o.x, y - o.y) <= o.r + tol * 0.5;
    var b = bbox(o);
    if (o.t === 'text') return x >= b.x - tol * 0.3 && x <= b.x + b.w + tol * 0.3 && y >= b.y - tol * 0.3 && y <= b.y + b.h + tol * 0.3;
    var inOuter = x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol;
    var inInner = x > b.x + tol && x < b.x + b.w - tol && y > b.y + tol && y < b.y + b.h - tol;
    return inOuter && !inInner; // khung: chỉ tính viền
  }
  function moveObj(o, dx, dy) {
    if (o.t === 'pen') { for (var i = 0; i < o.p.length; i += 2) { o.p[i] += dx; o.p[i + 1] += dy; } }
    else if (o.t === 'arrow' || o.t === 'line') { o.x1 += dx; o.y1 += dy; o.x2 += dx; o.y2 += dy; }
    else { o.x += dx; o.y += dy; }
  }
  /* ghép ảnh + nét vẽ, có cắt. maxSide: cạnh dài tối đa */
  function compose(img, ann, maxSide) {
    var c = ann.c || { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
    var k = Math.min(1, maxSide / Math.max(c.w, c.h));
    var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(c.w * k)); cv.height = Math.max(1, Math.round(c.h * k));
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k, 0, 0, k, -c.x * k, -c.y * k);
    ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight);
    syncAtt(ann.o, c); ann.o.forEach(function (o) { drawObj(ctx, o); });
    return cv;
  }
  function loadImage(src) {
    return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = src; });
  }

  /* ---------- màn ghi chú ---------- */
  function open(node, cb) {
    cb = cb || {};
    var src0 = node.img0 || node.img;
    (node.imgId ? App.media.lay(node.imgId).catch(function () { return null; }) : Promise.resolve(null)).then(function (blob) {
      return loadImage(blob ? URL.createObjectURL(blob) : src0).then(function (im) { return { im: im, blob: !!blob }; });
    }).then(function (r) { editor(node, r.im, r.blob, cb); }).catch(function () { if (cb.fail) cb.fail(); });
  }

  function editor(node, img, hasBlob, cb) {
    var W = img.naturalWidth, H = img.naturalHeight;
    var objs = [], crop = null;
    if (node.ann) { // nét vẽ cũ (đổi tỉ lệ nếu ảnh nền khác cỡ lúc vẽ)
      var kk = node.ann.bw ? W / node.ann.bw : 1;
      objs = JSON.parse(JSON.stringify(node.ann.o || []));
      crop = node.ann.c ? JSON.parse(JSON.stringify(node.ann.c)) : null;
      if (Math.abs(kk - 1) > 0.001) { objs = []; crop = null; }
    }
    var S = { tool: null, color: COLORS[0], wl: 1, eraser: false, sel: null, view: { s: 1, tx: 0, ty: 0 }, undo: [], cropR: null, edit: null, dirty: false };
    var cv = h('canvas', { class: 'ga-cv' }), ctx = cv.getContext('2d'), DPR = Math.min(3, window.devicePixelRatio || 1);
    var ta = h('textarea', { class: 'ga-ta', rows: '1', spellcheck: 'false', 'data-hoa': '' });
    var bar = h('div', { class: 'ga-bar pill' }), opts = h('div', { class: 'ga-opts pill' }), cropBar = h('div', { class: 'ga-crop pill' });
    var mic = h('button', { class: 'ga-mic', 'aria-label': 'Đọc thành chữ (mic)', title: 'Đọc thành chữ (mic)' }, ic('micro'));
    mic.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    mic.addEventListener('click', function () {
      if (App.noi.dang()) { App.noi.stop(); return; }
      if (!S.edit) return;
      var o = S.edit.o, base = ta.value; if (base && !/\s$/.test(base)) base += ' ';
      mic.classList.add('nghe');
      App.noi.start(function (fin, it) {
        if (!S.edit || S.edit.o !== o) { App.noi.stop(); return; }
        ta.value = base + (fin + it).replace(/^\s+/, ''); o.text = ta.value; placeTA(); draw();
      }, function () { mic.classList.remove('nghe'); });
    });
    var root = h('div', { class: 'ga' }, cv, ta, mic, bar, opts, cropBar);
    var btn = {};
    function tb(name, icon, label, fn) {
      var b = h('button', { class: 'tb', 'aria-label': label, title: label, onclick: function () { fn(); } }, ic(icon));
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      btn[name] = b; return b;
    }
    function vach() { return h('i', { class: 'vach' }); }
    bar.appendChild(tb('xong', 'xong', 'Xong, lưu ghi chú', done));
    bar.appendChild(tb('undo', 'undo', 'Hoàn tác', undo));
    bar.appendChild(tb('crop', 'crop', 'Cắt ảnh', function () { setTool(S.tool === 'crop' ? null : 'crop'); }));
    bar.appendChild(vach());
    [['pen', 'Bút vẽ'], ['arrowtext', 'Chữ kèm mũi tên'], ['line', 'Đường nét đứt'], ['dim', 'Kích thước'], ['rect', 'Khung'], ['num', 'Số thứ tự'], ['text', 'Chữ']].forEach(function (t) {
      bar.appendChild(tb(t[0], t[0], t[1], function () { setTool(S.tool === t[0] && !S.eraser ? null : t[0]); }));
    });
    cropBar.appendChild(h('button', { class: 'cb', onclick: function () { S.cropR = { x: 0, y: 0, w: W, h: H }; draw(); } }, 'Cả ảnh'));
    cropBar.appendChild(h('button', { class: 'cb', onclick: function () { S.cropR = null; S.tool = null; fit(); ui(); } }, 'Huỷ'));
    cropBar.appendChild(h('button', { class: 'cb xanh', onclick: function () { setTool(null); } }, 'Xong'));

    function renderOpts() {
      opts.innerHTML = '';
      var grip = h('button', { class: 'grip', 'aria-label': 'Kéo dời bảng màu' }, ic('grip'));
      opts.appendChild(grip); dragOpts(grip);
      var so = S.sel && byId(objs, S.sel);
      var curC = so ? (so.t === 'text' ? so.bg : so.color) : (S.tool === 'text' ? S.textBg || '#ff9f0a' : S.color);
      var curW = so && so.wl != null ? so.wl : S.wl;
      COLORS.forEach(function (c) {
        var b = h('button', { class: 'mau' + (c === curC ? ' on' : ''), style: { background: c }, 'aria-label': 'Màu', onclick: function () { setColor(c); } });
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        opts.appendChild(b);
      });
      opts.appendChild(h('i', { class: 'vach' }));
      [0, 1, 2].forEach(function (i) {
        var b = h('button', { class: 'day' + (i === curW ? ' on' : ''), 'aria-label': 'Độ dày ' + (i + 1), onclick: function () { setWidth(i); } }, h('i', { style: { height: [2, 4, 7][i] + 'px' } }));
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        opts.appendChild(b);
      });
      var er = h('button', { class: 'tb' + (S.eraser ? ' on' : ''), 'aria-label': 'Tẩy nét bút', title: 'Tẩy nét bút', onclick: function () { S.eraser = !S.eraser; if (S.eraser) { finishEdit(); S.tool = 'pen'; S.sel = null; } ui(); } }, ic('eraser'));
      opts.appendChild(er);
      if (so) opts.appendChild(h('button', { class: 'tb do', 'aria-label': 'Xoá nét đang chọn', title: 'Xoá nét đang chọn', onclick: delSel }, ic('xoa')));
    }
    function dragOpts(grip) {
      var st = null;
      grip.addEventListener('pointerdown', function (e) { e.preventDefault(); var r = opts.getBoundingClientRect(); st = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { grip.setPointerCapture(e.pointerId); } catch (er) {} });
      grip.addEventListener('pointermove', function (e) {
        if (!st) return;
        S.optsPos = { x: Math.max(4, Math.min(window.innerWidth - opts.offsetWidth - 4, e.clientX - st.dx)), y: Math.max(4, Math.min(window.innerHeight - opts.offsetHeight - 4, e.clientY - st.dy)) };
        placeOpts();
      });
      function up() { if (st && S.optsPos) { try { localStorage.setItem('hoc.gaopts', JSON.stringify(S.optsPos)); } catch (e) {} } st = null; }
      grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    }
    function placeOpts() {
      var p = S.optsPos;
      if (p) { opts.style.left = Math.max(4, Math.min(window.innerWidth - opts.offsetWidth - 4, p.x)) + 'px'; opts.style.top = Math.max(4, Math.min(window.innerHeight - opts.offsetHeight - 4, p.y)) + 'px'; opts.style.transform = 'none'; }
    }
    try { S.optsPos = JSON.parse(localStorage.getItem('hoc.gaopts') || 'null'); } catch (e) {}

    function ui() {
      Object.keys(btn).forEach(function (k) { btn[k].classList.toggle('on', S.tool === k && !(k === 'pen' && S.eraser)); });
      btn.undo.disabled = !S.undo.length && S.tool !== 'crop';
      cropBar.classList.toggle('mo', S.tool === 'crop');
      opts.classList.toggle('an', S.tool === 'crop');
      cv.style.cursor = S.tool && S.tool !== 'crop' ? 'crosshair' : 'grab';
      renderOpts(); placeOpts(); draw();
    }
    function setTool(t) {
      finishEdit();
      if (S.tool === 'crop' && t !== 'crop') applyCrop();
      S.tool = t; S.eraser = false; S.sel = null;
      if (t === 'crop') { S.cropR = crop ? { x: crop.x, y: crop.y, w: crop.w, h: crop.h } : { x: 0, y: 0, w: W, h: H }; fit(); }
      ui();
    }
    function setColor(c) {
      var so = S.sel && byId(objs, S.sel);
      if (so) {
        var b = snap();
        if (so.t === 'text') { so.bg = c; so.color = LIGHT.indexOf(c) >= 0 ? '#000000' : '#ffffff'; if (so.bd) so.bd = c === '#ffffff' ? '#000000' : c; }
        else { so.color = c; objs.forEach(function (x) { if (x.t === 'text' && x.att === so.id && x.bd) { x.bd = c; x.color = c === '#ffffff' ? '#000000' : c; } }); }
        pushUndo(b);
      }
      if (S.edit) { S.edit.o.bg = c; S.edit.o.color = LIGHT.indexOf(c) >= 0 ? '#000000' : '#ffffff'; placeTA(); }
      if (S.tool === 'text' || (so && so.t === 'text')) S.textBg = c; else S.color = c;
      ui();
    }
    function setWidth(i) {
      var so = S.sel && byId(objs, S.sel);
      if (so && so.wl != null) {
        var b = snap(), old = LW[so.wl], k = LW[i] / old;
        so.wl = i;
        if (so.lw) so.lw *= k;
        if (so.t === 'num') so.r = so.r / NUMK[b && JSON.parse(b).o.filter(function (x) { return x.id === so.id; })[0].wl] * NUMK[i];
        pushUndo(b);
      }
      S.wl = i; ui();
    }
    function delSel() {
      var so = S.sel && byId(objs, S.sel); if (!so) return;
      var b = snap();
      objs = objs.filter(function (x) { return x !== so && x.att !== so.id; });
      S.sel = null; pushUndo(b); ui();
    }

    /* ---------- khung nhìn ---------- */
    function scr() { return 1 / S.view.s; }
    function region() { return S.tool === 'crop' || !crop ? { x: 0, y: 0, w: W, h: H } : crop; }
    function fit() {
      var r = region(), top = 64, m = 12, aw = cv.clientWidth - m * 2, ah = cv.clientHeight - top - m * 2 - (S.tool === 'crop' ? 70 : 0); /* lúc cắt: chừa chỗ cho thanh Cả ảnh / Huỷ / Xong */
      var s = Math.min(aw / r.w, ah / r.h);
      S.view.s = s; S.fit = s;
      S.view.tx = m + (aw - r.w * s) / 2 - r.x * s; S.view.ty = top + m + (ah - r.h * s) / 2 - r.y * s;
      draw();
    }
    function resize() {
      cv.width = Math.round(cv.clientWidth * DPR); cv.height = Math.round(cv.clientHeight * DPR);
      fit(); placeOpts();
    }
    function toImg(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - S.view.tx) / S.view.s, y: (e.clientY - r.top - S.view.ty) / S.view.s }; }
    var raf = 0;
    function draw() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); }); }
    function paint() {
      var v = S.view;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(DPR * v.s, 0, 0, DPR * v.s, DPR * v.tx, DPR * v.ty);
      ctx.save();
      var r = region();
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
      ctx.drawImage(img, 0, 0, W, H);
      syncAtt(objs, r);
      objs.forEach(function (o) { drawObj(ctx, o); });
      ctx.restore();
      var so = S.sel && byId(objs, S.sel);
      if (so && !so.hide) {
        var b = bbox(so), pd = 5 * scr();
        ctx.save(); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.5 * scr(); ctx.setLineDash([5 * scr(), 4 * scr()]);
        ctx.strokeRect(b.x - pd, b.y - pd, b.w + pd * 2, b.h + pd * 2); ctx.restore();
      }
      if (S.tool === 'crop' && S.cropR) {
        var c = S.cropR, u = scr();
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.6)';
        ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(c.x, c.y, c.w, c.h); ctx.fill('evenodd');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 * u; ctx.strokeRect(c.x, c.y, c.w, c.h);
        ctx.lineWidth = 0.8 * u; ctx.globalAlpha = 0.6; ctx.beginPath();
        for (var i = 1; i < 3; i++) { ctx.moveTo(c.x + c.w * i / 3, c.y); ctx.lineTo(c.x + c.w * i / 3, c.y + c.h); ctx.moveTo(c.x, c.y + c.h * i / 3); ctx.lineTo(c.x + c.w, c.y + c.h * i / 3); }
        ctx.stroke(); ctx.globalAlpha = 1;
        ctx.lineWidth = 4 * u; ctx.lineCap = 'square'; var L = Math.min(22 * u, c.w / 3, c.h / 3);
        ctx.beginPath();
        [[c.x, c.y, 1, 1], [c.x + c.w, c.y, -1, 1], [c.x, c.y + c.h, 1, -1], [c.x + c.w, c.y + c.h, -1, -1]].forEach(function (k) {
          ctx.moveTo(k[0] + k[2] * L, k[1]); ctx.lineTo(k[0], k[1]); ctx.lineTo(k[0], k[1] + k[3] * L);
        });
        ctx.stroke(); ctx.restore();
      }
    }

    /* ---------- hoàn tác ---------- */
    function snap() { return JSON.stringify({ o: objs, c: crop }); }
    function pushUndo(before) { if (before === snap()) return; S.undo.push(before); if (S.undo.length > 150) S.undo.shift(); S.dirty = true; btn.undo.disabled = false; }
    function undo() {
      if (S.tool === 'crop') { S.cropR = null; S.tool = null; fit(); ui(); return; }
      if (S.edit) { cancelEdit(); return; }
      if (!S.undo.length) return;
      var d = JSON.parse(S.undo.pop()); objs = d.o; var had = JSON.stringify(crop); crop = d.c; S.sel = null;
      if (had !== JSON.stringify(crop)) fit();
      ui();
    }

    /* ---------- cắt ảnh ---------- */
    function applyCrop() {
      var c = S.cropR; S.cropR = null; if (!c) return;
      var b = snap();
      c = { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.w), h: Math.round(c.h) };
      crop = c.x <= 0 && c.y <= 0 && c.w >= W && c.h >= H ? null : c;
      pushUndo(b);
      S.tool = null; fit();
    }
    function cropHandle(p) {
      var c = S.cropR, tol = 24 * scr(), xs = [c.x, c.x + c.w / 2, c.x + c.w], ys = [c.y, c.y + c.h / 2, c.y + c.h], best = null, bd = tol;
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
        if (i === 1 && j === 1) continue;
        var d = Math.hypot(p.x - xs[i], p.y - ys[j]); if (d < bd) { bd = d; best = { i: i, j: j }; }
      }
      if (best) return best;
      /* cả đoạn mép cũng kéo được, không chỉ ở góc và giữa mép */
      var inX = p.x > c.x - tol && p.x < c.x + c.w + tol, inY = p.y > c.y - tol && p.y < c.y + c.h + tol, e = tol * 0.6;
      if (inY && Math.abs(p.x - c.x) < e) return { i: 0, j: 1 };
      if (inY && Math.abs(p.x - c.x - c.w) < e) return { i: 2, j: 1 };
      if (inX && Math.abs(p.y - c.y) < e) return { i: 1, j: 0 };
      if (inX && Math.abs(p.y - c.y - c.h) < e) return { i: 1, j: 2 };
      var full = c.x <= 0 && c.y <= 0 && c.w >= W && c.h >= H;
      var inside = p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h;
      if (inside && !full) return { move: true };
      /* khung đang là cả ảnh, hoặc bấm ra vùng tối: kéo để vẽ khung cắt mới */
      if (p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H) return { ve: true };
      return null;
    }
    function dragCrop(g, p) {
      var c = S.cropR, o = g.c0, dx = p.x - g.p0.x, dy = p.y - g.p0.y, min = Math.max(16, Math.min(W, H) * 0.03);
      if (g.hd.ve) {
        var ax = Math.max(0, Math.min(W, g.p0.x)), ay = Math.max(0, Math.min(H, g.p0.y)), bx = Math.max(0, Math.min(W, p.x)), by = Math.max(0, Math.min(H, p.y));
        c.x = Math.min(ax, bx); c.y = Math.min(ay, by); c.w = Math.max(min, Math.abs(bx - ax)); c.h = Math.max(min, Math.abs(by - ay));
        if (c.x + c.w > W) c.x = W - c.w; if (c.y + c.h > H) c.y = H - c.h;
        return;
      }
      if (g.hd.move) { c.x = Math.max(0, Math.min(W - o.w, o.x + dx)); c.y = Math.max(0, Math.min(H - o.h, o.y + dy)); return; }
      var x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
      if (g.hd.i === 0) x1 = Math.max(0, Math.min(x2 - min, x1 + dx)); if (g.hd.i === 2) x2 = Math.min(W, Math.max(x1 + min, x2 + dx));
      if (g.hd.j === 0) y1 = Math.max(0, Math.min(y2 - min, y1 + dy)); if (g.hd.j === 2) y2 = Math.min(H, Math.max(y1 + min, y2 + dy));
      c.x = x1; c.y = y1; c.w = x2 - x1; c.h = y2 - y1;
    }

    /* ---------- chữ ---------- */
    function newText(x, y, extra) {
      var size = (TOUCH ? 20 : 24) * scr(), r = region();
      var o = { id: uid(), t: 'text', x: x, y: y, w: Math.min(r.w * 0.75, size * 14), size: size, text: '', color: '#000000', bg: S.textBg || '#ff9f0a', bgOpacity: 0.8, align: 'left' };
      if (LIGHT.indexOf(o.bg) < 0) o.color = '#ffffff';
      Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
      objs.push(o); return o;
    }
    function startEdit(o, before) {
      finishEdit();
      S.edit = { o: o, before: before || snap(), old: o.text };
      o.hide = true; S.sel = null;
      ta.value = o.text || ''; ta.classList.add('mo');
      placeTA(); ta.focus();
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {}
      ui();
    }
    function placeTA() {
      if (!S.edit) return;
      var o = S.edit.o, v = S.view; syncAtt(objs, region());
      var b = textBox(o), fs = o.size * v.s, k = fs < 16 ? fs / 16 : 1; // iOS: chữ ô nhập < 16px là tự phóng trang, nên giữ 16 rồi thu nhỏ bằng transform
      ta.style.fontSize = Math.max(16, fs) + 'px';
      ta.style.transform = 'scale(' + k + ')';
      ta.style.left = (v.tx + o.x * v.s) + 'px'; ta.style.top = (v.ty + o.y * v.s) + 'px';
      ta.style.width = (Math.min(Math.max(o.w, o.size * 4), Math.max(b.w + o.size * 0.9, o.size * 4)) * v.s / k) + 'px';
      ta.style.padding = (b.pad * v.s / k) + 'px';
      ta.style.lineHeight = '1.28';
      ta.style.borderRadius = (o.size * 0.4 * v.s / k) + 'px';
      ta.style.background = o.bg && o.bg !== 'none' ? rgba(o.bg, 0.92) : 'rgba(255,255,255,.9)';
      ta.style.color = o.color; ta.style.textAlign = o.align === 'center' ? 'center' : 'left';
      ta.style.boxShadow = o.bd ? '0 0 0 2px ' + o.bd : '0 0 0 2px rgba(37,99,235,.6)';
      ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px';
      var showMic = App.noi.co && window.innerWidth >= 760; // máy tính / iPad: nút mic ngay dưới ô chữ
      mic.classList.toggle('mo', showMic);
      if (showMic) { mic.style.left = ta.style.left; mic.style.top = (v.ty + o.y * v.s + ta.offsetHeight * k + 8) + 'px'; }
    }
    ta.addEventListener('input', function () { if (!S.edit) return; S.edit.o.text = ta.value; placeTA(); draw(); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); finishEdit(); } e.stopPropagation(); });
    ta.addEventListener('blur', function () { setTimeout(function () { if (S.edit && document.activeElement !== ta) finishEdit(); }, 60); });
    function finishEdit() {
      if (!S.edit) return;
      var e = S.edit, o = e.o; S.edit = null;
      if (App.noi.dang()) App.noi.stop(); mic.classList.remove('mo');
      delete o.hide; o.text = ta.value.replace(/\s+$/, '');
      ta.classList.remove('mo'); ta.blur();
      if (!o.text) objs = objs.filter(function (x) { return x !== o; }); // chữ trống thì bỏ
      pushUndo(e.before);
      if (S.tool === 'text' || S.tool === 'arrowtext' || S.tool === 'dim') { /* giữ công cụ để ghi tiếp */ }
      ui();
    }
    function cancelEdit() {
      var e = S.edit; S.edit = null; ta.classList.remove('mo'); ta.blur(); if (App.noi.dang()) App.noi.stop(); mic.classList.remove('mo');
      var d = JSON.parse(e.before); objs = d.o; crop = d.c; ui();
    }

    /* ---------- chạm, kéo, chụm ---------- */
    var pts = {}, g = null, pinch = null, lastTap = { id: null, t: 0 };
    function np() { return Object.keys(pts).length; }
    function topHit(p) {
      var tol = (TOUCH ? 14 : 7) * scr();
      for (var i = objs.length - 1; i >= 0; i--) if (!objs[i].hide && hit(objs[i], p.x, p.y, tol)) return objs[i];
      return null;
    }
    function erase(p) {
      var tol = (TOUCH ? 16 : 10) * scr(), n = objs.length;
      objs = objs.filter(function (o) { return o.t !== 'pen' || !hit(o, p.x, p.y, tol); });
      if (objs.length !== n) draw();
    }
    cv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      if (np() === 2) { // ngón thứ hai: bỏ nét đang vẽ dở, chuyển sang phóng / dời
        if (g && g.before && g.started) { var d = JSON.parse(g.before); objs = d.o; crop = d.c; }
        if (g && g.c0) S.cropR = g.c0;
        g = null;
        var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
        draw(); return;
      }
      if (np() > 2) return;
      if (S.edit) { finishEdit(); g = { kind: 'none' }; return; }
      var p = toImg(e);
      g = { kind: 'pan', pid: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, p0: p, lp: p, started: false, before: snap() };
      if (S.tool === 'crop') {
        var hd = cropHandle(p);
        if (hd) { g.kind = 'crop'; g.hd = hd; g.c0 = { x: S.cropR.x, y: S.cropR.y, w: S.cropR.w, h: S.cropR.h }; }
        return;
      }
      if (S.tool === 'pen' && S.eraser) { g.kind = 'erase'; erase(p); return; }
      var o = S.tool === 'pen' ? null : topHit(p);
      if (o) { g.kind = 'move'; g.o = o; }
      else if (S.tool) g.kind = 'draw';
    });
    cv.addEventListener('mousemove', function (e) { // máy tính: đổi con trỏ để biết chỗ nào kéo được
      if (S.tool !== 'crop' || !S.cropR || g) return;
      var hd = cropHandle(toImg(e)), cur = 'grab';
      if (hd) cur = hd.ve ? 'crosshair' : hd.move ? 'move' : hd.i === 1 ? 'ns-resize' : hd.j === 1 ? 'ew-resize' : (hd.i === hd.j ? 'nwse-resize' : 'nesw-resize');
      cv.style.cursor = cur;
    });
    cv.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinch) {
        var k = Object.keys(pts); if (k.length < 2) return;
        var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, r = cv.getBoundingClientRect();
        var v = S.view, ns = Math.max(S.fit * 0.5, Math.min(Math.max(S.fit * 16, 8), v.s * d / pinch.d)), cx = mx - r.left, cy = my - r.top;
        v.tx = cx - (cx - v.tx) * ns / v.s + (mx - pinch.mx); v.ty = cy - (cy - v.ty) * ns / v.s + (my - pinch.my); v.s = ns;
        pinch.d = d; pinch.mx = mx; pinch.my = my; draw(); return;
      }
      if (!g || e.pointerId !== g.pid) return;
      var p = toImg(e);
      if (!g.started && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 8) return;
      var first = !g.started; g.started = true;
      if (g.kind === 'pan') { S.view.tx += e.clientX - g.lx; S.view.ty += e.clientY - g.ly; }
      else if (g.kind === 'crop') dragCrop(g, p);
      else if (g.kind === 'erase') erase(p);
      else if (g.kind === 'move') {
        var dx = p.x - g.lp.x, dy = p.y - g.lp.y, o = g.o;
        if (first) S.sel = o.id;
        if (o.t === 'text' && o.att) { var at = byId(objs, o.att); if (at && at.dim) { o = at; } else o.moved = true; }
        moveObj(o, dx, dy);
        objs.forEach(function (x) { if (x.t === 'text' && x.att === o.id && o.t === 'arrow') moveObj(x, dx, dy); });
      } else if (g.kind === 'draw') {
        var lw = LW[S.wl] * scr(), t = S.tool;
        if (first) {
          if (t === 'pen') g.o = { id: uid(), t: 'pen', p: [r1(g.p0.x), r1(g.p0.y)], color: S.color, lw: lw, wl: S.wl };
          else if (t === 'arrowtext') g.o = { id: uid(), t: 'arrow', x1: g.p0.x, y1: g.p0.y, x2: p.x, y2: p.y, color: S.color === '#ffffff' ? COLORS[0] : S.color, lw: lw, wl: S.wl, hd: (10 + LW[S.wl] * 2.6) * scr() };
          else if (t === 'line' || t === 'dim') g.o = { id: uid(), t: 'line', x1: g.p0.x, y1: g.p0.y, x2: p.x, y2: p.y, color: S.color, lw: lw, wl: S.wl, dash: t === 'line' };
          else if (t === 'rect') g.o = { id: uid(), t: 'rect', x: g.p0.x, y: g.p0.y, w: 0, h: 0, color: S.color, lw: lw, wl: S.wl };
          if (t === 'dim') { g.o.dim = true; g.o.tk = Math.max(lw * 3.2, 7 * scr()); }
          if (g.o) objs.push(g.o);
        }
        var o2 = g.o;
        if (o2) {
          if (o2.t === 'pen') o2.p.push(r1(p.x), r1(p.y));
          else if (o2.t === 'rect') { o2.w = p.x - o2.x; o2.h = p.y - o2.y; }
          else { o2.x2 = p.x; o2.y2 = p.y; }
        }
      }
      g.lx = e.clientX; g.ly = e.clientY; g.lp = p;
      if (S.edit) placeTA();
      draw();
    });
    function r1(v) { return Math.round(v * 10) / 10; }
    function end(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      if (pinch) { if (np() < 2) pinch = null; return; }
      var gg = g; g = null;
      if (!gg || gg.kind === 'none' || e.pointerId !== gg.pid) return;
      if (e.type !== 'pointerup') { if (gg.started && gg.before) { var d = JSON.parse(gg.before); objs = d.o; crop = d.c; if (gg.c0) S.cropR = gg.c0; draw(); } return; }
      var p = gg.lp, sc = scr(), t = S.tool;
      if (gg.kind === 'crop' || (gg.kind === 'pan' && gg.started)) { draw(); return; }
      if (gg.kind === 'erase') { pushUndo(gg.before); ui(); return; }
      if (!gg.started) { // chạm
        if (gg.kind === 'move') {
          var o = gg.o, now = Date.now(), dbl = lastTap.id === o.id && now - lastTap.t < 400;
          lastTap = { id: o.id, t: now };
          if (o.t === 'text' && (dbl || S.sel === o.id || t === 'text')) { startEdit(o); return; }
          S.sel = o.id; ui(); return;
        }
        if (gg.kind === 'draw') {
          if (t === 'num') {
            var n = 0; objs.forEach(function (x) { if (x.t === 'num') n = Math.max(n, x.n); });
            objs.push({ id: uid(), t: 'num', x: p.x, y: p.y, n: n + 1, wl: S.wl, r: (TOUCH ? 13 : 12) * NUMK[S.wl] * sc, color: S.color });
            pushUndo(gg.before); ui(); return;
          }
          if (t === 'text') { startEdit(newText(p.x, p.y), gg.before); return; }
          if (t === 'pen') { objs.push({ id: uid(), t: 'pen', p: [r1(p.x), r1(p.y)], color: S.color, lw: LW[S.wl] * sc, wl: S.wl }); pushUndo(gg.before); ui(); return; }
        }
        S.sel = null; ui(); return;
      }
      if (gg.kind === 'move') { pushUndo(gg.before); ui(); return; }
      if (gg.kind === 'draw' && gg.o) {
        var o3 = gg.o, small = false;
        if (o3.t === 'arrow' || o3.t === 'line') small = Math.hypot(o3.x2 - o3.x1, o3.y2 - o3.y1) < 6 * sc;
        if (o3.t === 'rect') { var b = bbox(o3); o3.x = b.x; o3.y = b.y; o3.w = b.w; o3.h = b.h; small = b.w < 4 * sc || b.h < 4 * sc; }
        if (small) { objs = objs.filter(function (x) { return x !== o3; }); draw(); return; }
        if (o3.t === 'arrow') { startEdit(newText(o3.x1, o3.y1, { att: o3.id }), gg.before); return; }       // gõ chữ ở đuôi mũi tên
        if (o3.dim) { startEdit(newText(o3.x1, o3.y1, { att: o3.id, bg: '#ffffff', bgOpacity: 1, align: 'center', color: o3.color === '#ffffff' ? '#000000' : o3.color, bd: o3.color === '#ffffff' ? '#000000' : o3.color }), gg.before); return; } // gõ số đo
        pushUndo(gg.before); ui();
      }
    }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      var v = S.view, r = cv.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey || !e.deltaX) {
        var ns = Math.max(S.fit * 0.5, Math.min(Math.max(S.fit * 16, 8), v.s * Math.exp(-e.deltaY * 0.01))), cx = e.clientX - r.left, cy = e.clientY - r.top;
        v.tx = cx - (cx - v.tx) * ns / v.s; v.ty = cy - (cy - v.ty) * ns / v.s; v.s = ns;
      } else { v.tx -= e.deltaX; v.ty -= e.deltaY; }
      if (S.edit) placeTA(); draw();
    }, { passive: false });

    /* ---------- bàn phím, đóng, lưu ---------- */
    function onKey(e) {
      if (S.edit) return;
      e.stopPropagation();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
      else if (e.key === 'Escape') { e.preventDefault(); if (S.tool || S.sel) setTool(null); else done(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel) { e.preventDefault(); delSel(); }
    }
    function onVV() { // bàn phím bật: đẩy ảnh lên để ô đang gõ không bị che
      if (!S.edit || !window.visualViewport) return;
      var vv = window.visualViewport, r = ta.getBoundingClientRect(), lim = vv.offsetTop + vv.height - 16;
      if (r.bottom > lim) { S.view.ty -= r.bottom - lim; placeTA(); draw(); }
    }
    function close() {
      window.removeEventListener('resize', resize); document.removeEventListener('keydown', onKey, true);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', onVV);
      root.remove();
    }
    function done() {
      finishEdit();
      if (S.tool === 'crop') applyCrop();
      if (!S.dirty) { close(); return; }
      if (cb.before) cb.before();
      var ann = { o: objs, c: crop, bw: W };
      var thumb = compose(img, ann, 520).toDataURL('image/jpeg', 0.75);
      if (!hasBlob && !node.img0) node.img0 = node.img; // ảnh chỉ có bản nhỏ: giữ lại bản gốc để lần sau sửa tiếp
      var empty = !objs.length && !crop;
      function fin(id) {
        if (empty) { delete node.ann; delete node.imgAnn; if (node.img0) { node.img = node.img0; delete node.img0; } else node.img = thumb; }
        else { node.ann = ann; node.img = thumb; if (id) node.imgAnn = id; else delete node.imgAnn; }
        close(); if (cb.done) cb.done();
      }
      if (empty) { fin(null); return; }
      compose(img, ann, 1600).toBlob(function (bl) {
        var id = uid();
        (bl ? App.media.put(id, bl) : Promise.reject()).then(function () { fin(id); }).catch(function () { fin(null); });
      }, 'image/jpeg', 0.85);
    }

    document.body.appendChild(root);
    window.addEventListener('resize', resize); document.addEventListener('keydown', onKey, true);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onVV);
    resize(); ui();
  }

  App.anh = { open: open };
})();
