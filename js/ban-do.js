/* Bản đồ liên đới: ô = bước, mũi tên liền xanh = học trước, đứt cam = dùng kết quả của */
(function () {
  'use strict';
  var App = window.App, h = App.h, ico = App.ico;
  var NS = 'http://www.w3.org/2000/svg';
  var noi = null; // { from: stepId } khi đang ở chế độ nối

  function course(id) { return App.data.courses.filter(function (c) { return c.id === id; })[0]; }
  function stepsOf(c) {
    var out = [];
    c.stages.forEach(function (s) { s.steps.forEach(function (id) { if (App.data.steps[id]) out.push(App.data.steps[id]); }); });
    return out;
  }
  function svg(tag, at) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    return e;
  }
  var NHAN = { xong: 'XONG', dang: 'ĐANG HỌC', chua: '' };

  App.views.banDo = function (el, id) {
    var c = course(id), d = App.data;
    var mine = stepsOf(c), mineIds = {};
    mine.forEach(function (s) { mineIds[s.id] = 1; });

    // bước của khoá khác có nối với khoá này
    var ngoai = [], seen = {};
    function themNgoai(sid) { if (!mineIds[sid] && !seen[sid] && d.steps[sid]) { seen[sid] = 1; ngoai.push(d.steps[sid]); } }
    mine.forEach(function (s) { (s.links || []).forEach(function (l) { themNgoai(l.to); }); });
    Object.keys(d.steps).forEach(function (sid) {
      var s = d.steps[sid];
      if (!mineIds[sid]) (s.links || []).forEach(function (l) { if (mineIds[l.to]) themNgoai(sid); });
    });

    el.appendChild(h('div', { class: 'topbar pill' },
      h('a', { class: 'ibtn', href: '#/', 'aria-label': 'Về trang chủ' }, ico('back')),
      h('span', { class: 'seg on' }, h('span', null, c.name)),
      h('span', { class: 'ibtn' })));

    var nutNoi = h('button', { class: 'bd-noi pill' + (noi ? ' on' : ''), onclick: function () {
      noi = noi ? null : { from: null }; App.render(true);
    } }, noi ? 'Xong nối' : 'Nối bước');
    var goiY = h('div', { class: 'bd-goiy' }, !noi ? 'Chạm 1 ô để mở sơ đồ ý của bước đó.'
      : (noi.from && d.steps[noi.from] ? 'Từ “' + d.steps[noi.from].title + '” → chạm bước học SAU nó.' : 'Chạm bước học TRƯỚC.'));
    var khac = noi && noi.from ? h('button', { class: 'chip', onclick: function () { chonKhoaKhac(c, noi.from); } }, 'Nối sang bước ở khoá khác…') : null;

    var bd = h('div', { class: 'bd' });
    var trang = h('div', { class: 'trang' },
      h('div', { class: 'bd-dau' },
        h('div', { class: 'tgl pill' },
          h('button', { onclick: function () { noi = null; App.go('#/khoa/' + id); } }, 'Danh sách'),
          h('button', { class: 'on' }, 'Bản đồ')),
        nutNoi),
      h('div', { class: 'bd-chu pill' },
        h('span', null, h('i', { class: 'lien' }), 'học trước'),
        h('span', null, h('i', { class: 'dut' }), 'dùng kết quả của')),
      goiY, khac, bd);
    el.appendChild(trang);

    if (!mine.length) { bd.appendChild(h('div', { class: 'rong' }, 'Khoá chưa có bước nào.')); return; }

    // ---- xếp ô kiểu rắn bò theo thứ tự lộ trình ----
    var W = bd.clientWidth || 340;
    var rong = W >= 700;
    var bw = rong ? 176 : 150, bh = 66, gx = rong ? 64 : Math.max(34, W - 2 * 150 - 2), gy = 46;
    var cols = Math.max(1, Math.min(rong ? 4 : 2, Math.floor((W + gx) / (bw + gx))));
    if (cols === 1) gx = 0;
    var pos = {}, y = 26, boxes = [];
    function xep(list, y0) {
      list.forEach(function (s, i) {
        var r = Math.floor(i / cols), k = i % cols;
        if (r % 2 === 1) k = cols - 1 - k;
        pos[s.id] = { x: k * (bw + gx), y: y0 + r * (bh + gy), w: bw, h: bh };
      });
      return y0 + Math.ceil(list.length / cols) * (bh + gy);
    }
    bd.appendChild(h('div', { class: 'bd-ten', style: { top: '0px', color: c.color } }, 'Khoá ' + c.name));
    y = xep(mine, y);
    // gom ô ngoài theo khoá
    var theoKhoa = {};
    ngoai.forEach(function (s) { (theoKhoa[s.courseId] = theoKhoa[s.courseId] || []).push(s); });
    Object.keys(theoKhoa).forEach(function (cid) {
      var kc = course(cid); if (!kc) return;
      bd.appendChild(h('div', { class: 'bd-ten', style: { top: (y - 8) + 'px', color: kc.color } }, 'Khoá ' + kc.name));
      y = xep(theoKhoa[cid], y + 18);
    });
    bd.style.height = (y - gy + 10) + 'px';

    // ---- mũi tên ----
    var s = svg('svg', { class: 'bd-svg', width: W, height: y });
    s.innerHTML = '<defs>' +
      '<marker id="mt-x" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2563eb"/></marker>' +
      '<marker id="mt-c" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ea580c"/></marker></defs>';
    function bien(p, tx, ty) { // điểm trên mép ô p hướng về (tx,ty)
      var cx = p.x + p.w / 2, cy = p.y + p.h / 2, dx = tx - cx, dy = ty - cy;
      if (!dx && !dy) return { x: cx, y: cy };
      var t = Math.min(dx ? (p.w / 2 + 3) / Math.abs(dx) : 1e9, dy ? (p.h / 2 + 3) / Math.abs(dy) : 1e9);
      return { x: cx + dx * t, y: cy + dy * t };
    }
    function cat(a, b, p) { // đoạn a-b có cắt ô p không
      for (var i = 1; i < 10; i++) {
        var x = a.x + (b.x - a.x) * i / 10, yy = a.y + (b.y - a.y) * i / 10;
        if (x > p.x - 4 && x < p.x + p.w + 4 && yy > p.y - 4 && yy < p.y + p.h + 4) return true;
      }
      return false;
    }
    Object.keys(pos).forEach(function (sid) {
      (d.steps[sid].links || []).forEach(function (l) {
        var A = pos[l.to], B = pos[sid];
        if (!A || !B) return;
        var a = bien(A, B.x + B.w / 2, B.y + B.h / 2), b = bien(B, A.x + A.w / 2, A.y + A.h / 2);
        var vuong = Object.keys(pos).some(function (o) { return o !== sid && o !== l.to && cat(a, b, pos[o]); });
        var dd;
        if (vuong) {
          var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
          var off = Math.min(90, L * 0.45);
          var qx = mx - dy / L * off, qy = my + dx / L * off;
          a = bien(A, qx, qy); b = bien(B, qx, qy);
          dd = 'M' + a.x + ' ' + a.y + 'Q' + qx + ' ' + qy + ' ' + b.x + ' ' + b.y;
        } else dd = 'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y;
        var cam = l.kind === 'dung';
        s.appendChild(svg('path', { d: dd, fill: 'none', stroke: cam ? '#ea580c' : '#2563eb', 'stroke-width': 1.8,
          'stroke-dasharray': cam ? '6 5' : '', 'marker-end': 'url(#mt-' + (cam ? 'c' : 'x') + ')' }));
      });
    });
    bd.appendChild(s);

    // ---- ô ----
    Object.keys(pos).forEach(function (sid) {
      var st = d.steps[sid], p = pos[sid], kc = course(st.courseId), la = !mineIds[sid];
      var nh = NHAN[st.status] || '';
      bd.appendChild(h('button', {
        class: 'bd-o ' + st.status + (la ? ' ngoai' : '') + (noi && noi.from === sid ? ' nguon' : ''),
        style: { left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px', '--k': kc ? kc.color : '#2563eb' },
        onclick: function () { cham(sid); }
      }, h('small', null, st.num + (nh ? ' · ' + nh : '')), h('b', null, st.title)));
    });

    function cham(sid) {
      if (!noi) { App.go('#/buoc/' + sid); return; }
      if (!noi.from) { noi.from = sid; App.render(true); return; }
      if (noi.from === sid) { noi.from = null; App.render(true); return; }
      hoiKieu(noi.from, sid);
    }
  };

  function hoiKieu(from, to) {
    var d = App.data, A = d.steps[from], B = d.steps[to], sh;
    var cu = (B.links || []).filter(function (l) { return l.to === from; })[0];
    function dat(kind) {
      B.links = (B.links || []).filter(function (l) { return l.to !== from; });
      if (kind) B.links.push({ to: from, kind: kind });
      App.save(); sh.close();
      if (noi) noi.from = null;
      App.render(true);
    }
    sh = App.ui.sheet('Nối “' + A.title + '” → “' + B.title + '”', h('div', null,
      h('div', { class: 'chips' },
        h('button', { class: 'chip' + (cu && cu.kind === 'truoc' ? ' on' : ''), onclick: function () { dat('truoc'); } }, 'Học trước (mũi tên xanh)'),
        h('button', { class: 'chip' + (cu && cu.kind === 'dung' ? ' on' : ''), onclick: function () { dat('dung'); } }, 'Dùng kết quả của (đứt cam)'),
        cu ? h('button', { class: 'chip', onclick: function () { dat(null); } }, 'Bỏ nối') : null)));
  }

  function chonKhoaKhac(c, from) {
    var d = App.data, sh, ds = h('div', { class: 'kq' });
    d.courses.forEach(function (k) {
      if (k.id === c.id) return;
      stepsOf(k).forEach(function (s) {
        ds.appendChild(h('button', { onclick: function () { sh.close(); setTimeout(function () { hoiKieu(from, s.id); }, 220); } },
          h('div', { class: 't' }, s.num + ' · ' + s.title),
          h('div', { class: 'k' }, h('i', { style: { background: k.color } }), k.name)));
      });
    });
    if (!ds.children.length) ds.appendChild(h('div', { class: 'trong-kq' }, 'Chưa có khoá nào khác.'));
    sh = App.ui.sheet('Bước nào dùng tiếp “' + d.steps[from].title + '”?', ds);
  }

  window.addEventListener('hashchange', function () { if (!/\/ban-do$/.test(location.hash)) noi = null; });
  var tm;
  window.addEventListener('resize', function () {
    if (!/\/ban-do$/.test(location.hash)) return;
    clearTimeout(tm); tm = setTimeout(function () { App.render(true); }, 200);
  });
})();
