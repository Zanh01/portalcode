/* Chuyển đổi hàng loạt: thêm mã bưu chính cho danh sách địa chỉ. Chạy hoàn toàn trên trình duyệt. */
(function () {
  'use strict';
  var M = window.MBC;
  var XLSX_URL = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
  var $ = function (id) { return document.getElementById(id); };
  var NEW_COLS = ['Mã bưu chính', 'Xã/Phường (mới)', 'Tỉnh/Thành (mới)', 'Độ tin cậy', 'Ghi chú'];
  var CONF = { high: ['high', 'Cao'], mid: ['mid', 'Trung bình'], low: ['low', 'Thấp'] };
  var state = { header: [], rows: [], col: 0, result: null, fileName: 'dia-chi' };

  var xlsxPromise;
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxPromise) xlsxPromise = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = XLSX_URL; s.onload = function () { res(window.XLSX); }; s.onerror = function () { xlsxPromise = null; rej(new Error('xlsx')); };
      document.head.appendChild(s);
    });
    return xlsxPromise;
  }

  // Tabs
  var tabs = [[$('tFile'), $('tabFile')], [$('tPaste'), $('tabPaste')]];
  tabs.forEach(function (t) {
    t[0].addEventListener('click', function () {
      tabs.forEach(function (o) { o[0].setAttribute('aria-selected', o === t ? 'true' : 'false'); o[1].hidden = o !== t; });
    });
  });

  // File input + kéo thả
  var drop = $('drop'), file = $('file');
  file.addEventListener('change', function () { if (file.files[0]) readFile(file.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) readFile(f); });

  function readFile(f) {
    state.fileName = f.name.replace(/\.[^.]+$/, '') || 'dia-chi';
    $('sheetInfo').textContent = 'Đang đọc file…';
    $('colPick').hidden = false;
    Promise.all([loadXlsx(), f.arrayBuffer(), M.engine.load()]).then(function (r) {
      var X = r[0];
      var wb = X.read(r[1], { type: 'array', codepage: 65001 });
      var ws = wb.Sheets[wb.SheetNames[0]];
      var aoa = X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }).filter(function (row) { return row.some(function (c) { return String(c).trim(); }); });
      if (!aoa.length) { $('sheetInfo').textContent = 'File không có dữ liệu.'; return; }
      var hasHeader = looksLikeHeader(aoa[0], aoa.slice(1, 20));
      var width = aoa.reduce(function (m, row) { return Math.max(m, row.length); }, 0);
      state.header = hasHeader ? pad(aoa[0], width).map(function (h, i) { return String(h).trim() || colName(i); }) : Array.from({ length: width }, function (_, i) { return colName(i); });
      state.rows = (hasHeader ? aoa.slice(1) : aoa).map(function (row) { return pad(row, width); });
      $('sheetInfo').textContent = 'Trang tính "' + wb.SheetNames[0] + '" · ' + state.rows.length.toLocaleString('vi-VN') + ' dòng';
      fillColumns(guessColumn());
      process();
    }).catch(function (err) {
      $('sheetInfo').textContent = err && err.message === 'xlsx' ? 'Không tải được thư viện đọc Excel. Kiểm tra kết nối mạng.' : 'Không đọc được file này.';
    });
  }

  $('runPaste').addEventListener('click', function () {
    var lines = $('paste').value.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) { M.toast('Hãy dán ít nhất một địa chỉ'); return; }
    state.fileName = 'dia-chi';
    state.header = ['Địa chỉ'];
    state.rows = lines.map(function (l) { return [l]; });
    $('colPick').hidden = true;
    M.engine.load().then(function () { state.col = 0; process(); });
  });

  $('col').addEventListener('change', function () { state.col = +this.value; process(); });

  function pad(row, n) { var r = row.slice(); while (r.length < n) r.push(''); return r.map(function (c) { return c == null ? '' : String(c); }); }
  function colName(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return 'Cột ' + s; }
  function looksLikeHeader(first, rest) {
    var f = first.map(function (c) { return M.fold(String(c)); }).join(' ');
    if (/dia chi|address|tinh|xa|phuong|ten|ho ten|sdt|dien thoai/.test(f)) return true;
    var avgFirst = first.reduce(function (a, c) { return a + String(c).length; }, 0);
    var avgRest = rest.length ? rest.reduce(function (a, row) { return a + row.reduce(function (b, c) { return b + String(c).length; }, 0); }, 0) / rest.length : 0;
    return rest.length > 0 && avgFirst < avgRest * 0.5;
  }
  function guessColumn() {
    var best = 0, bestScore = -1;
    state.header.forEach(function (h, i) {
      var hf = M.fold(h), score = /dia chi|address/.test(hf) ? 1000 : 0;
      state.rows.slice(0, 50).forEach(function (r) {
        var m = M.engine.matchAddress(r[i] || '');
        if (m.ward) score += 10; else if (m.province) score += 3;
        score += Math.min(String(r[i] || '').length, 80) / 40;
      });
      if (score > bestScore) { bestScore = score; best = i; }
    });
    return best;
  }
  function fillColumns(sel) {
    $('col').innerHTML = state.header.map(function (h, i) { return '<option value="' + i + '">' + M.esc(h) + '</option>'; }).join('');
    $('col').value = String(sel); state.col = sel;
  }

  function provName(p) { return (p.kind === 'thanh-pho' ? 'Thành phố ' : 'Tỉnh ') + p.name; }
  // Giải thích ngắn cho từng dòng: vì sao không nhận diện được, hoặc các khả năng khác cần kiểm tra
  function noteFor(m) {
    var alt = m.alternatives.map(function (a) { return M.T.types[a.t] + ' ' + a.name + ', ' + a.p.name + ' (' + a.code + ')'; }).join('; ');
    if (m.ward) {
      var parts = [];
      if (alt) parts.push('Có thể là: ' + alt);
      if (m.old && m.confidence !== 'high') parts.push('Địa chỉ còn ghi quận/huyện cũ, nên kiểm tra lại');
      return parts.join('. ');
    }
    if (m.old) return 'Địa chỉ ghi theo quận/huyện cũ (bỏ từ 01/07/2025). Cần ghi tên xã/phường mới';
    if (m.province) return 'Không thấy tên xã/phường mới nào của ' + m.province.name + ' trong địa chỉ';
    return 'Không nhận ra tên tỉnh/thành và xã/phường';
  }

  function process() {
    var rows = state.rows, out = new Array(rows.length), i = 0, counts = { high: 0, mid: 0, low: 0, none: 0, old: 0 };
    $('out').hidden = false;
    $('sum').innerHTML = '<div class="stat"><b>…</b><span>Đang xử lý</span></div>';
    (function chunk() {
      var end = Math.min(i + 400, rows.length);
      for (; i < end; i++) {
        var m = M.engine.matchAddress(rows[i][state.col] || '');
        var c = m.ward ? m.confidence : 'none';
        counts[c]++;
        if (!m.ward && m.old) counts.old++;
        out[i] = m.ward
          ? [m.ward.code, M.T.types[m.ward.t] + ' ' + m.ward.name, provName(m.ward.p), CONF[c][1], noteFor(m)]
          : ['', '', m.province ? provName(m.province) : '', 'Không nhận diện được', noteFor(m)];
        out[i].conf = c;
      }
      $('sum').innerHTML = '<div class="stat"><b>' + i.toLocaleString('vi-VN') + '</b><span>/ ' + rows.length.toLocaleString('vi-VN') + ' dòng</span></div>';
      if (i < rows.length) { setTimeout(chunk, 0); return; }
      state.result = out;
      renderSummary(counts, rows.length);
      renderTable();
      M.track('batch_convert', { rows: rows.length });
    })();
  }

  function renderSummary(c, n) {
    var pct = function (x) { return n ? Math.round(x * 100 / n) + '%' : '0%'; };
    $('sum').innerHTML =
      '<div class="stat"><b>' + n.toLocaleString('vi-VN') + '</b><span>dòng</span></div>' +
      '<div class="stat"><b style="color:var(--r2)">' + c.high + '</b><span>tin cậy cao · ' + pct(c.high) + '</span></div>' +
      '<div class="stat"><b style="color:var(--r3)">' + c.mid + '</b><span>trung bình · ' + pct(c.mid) + '</span></div>' +
      '<div class="stat"><b style="color:var(--red-ink)">' + c.low + '</b><span>thấp · cần kiểm tra</span></div>' +
      '<div class="stat"><b>' + c.none + '</b><span>không nhận diện' + (c.old ? ' · ' + c.old + ' dòng ghi quận/huyện cũ' : '') + '</span></div>';
  }

  function renderTable() {
    var LIMIT = 300, head = state.header.concat(NEW_COLS), n = state.rows.length;
    var html = '<thead><tr><th>#</th>' + head.map(function (h, i) { return '<th' + (i >= state.header.length ? ' class="new"' : '') + '>' + M.esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
    for (var i = 0; i < Math.min(n, LIMIT); i++) {
      var r = state.result[i];
      html += '<tr><td class="muted">' + (i + 1) + '</td>' + state.rows[i].map(function (c, ci) { return '<td title="' + M.esc(c) + '"' + (ci === state.col ? ' style="font-weight:600"' : '') + '>' + M.esc(c) + '</td>'; }).join('') +
        '<td class="new code">' + M.esc(r[0]) + '</td><td class="new">' + M.esc(r[1]) + '</td><td class="new">' + M.esc(r[2]) + '</td>' +
        '<td class="new">' + (r.conf === 'none' ? '<span class="conf low">Không rõ</span>' : '<span class="conf ' + CONF[r.conf][0] + '">' + CONF[r.conf][1] + '</span>') + '</td><td class="new" title="' + M.esc(r[4]) + '">' + M.esc(r[4]) + '</td></tr>';
    }
    $('tbl').innerHTML = html + '</tbody>';
    $('moreRows').textContent = n > LIMIT ? 'Đang xem trước ' + LIMIT + ' / ' + n.toLocaleString('vi-VN') + ' dòng. File tải về có đủ tất cả các dòng.' : '';
  }

  function outputAoa() {
    var head = state.header.concat(NEW_COLS);
    return [head].concat(state.rows.map(function (r, i) { return r.concat(state.result[i].slice(0, 5)); }));
  }
  $('dlXlsx').addEventListener('click', function () {
    var btn = this; btn.disabled = true;
    loadXlsx().then(function (X) {
      var ws = X.utils.aoa_to_sheet(outputAoa());
      // Cột mã bưu chính để dạng chữ → không mất số 0 đầu
      var col = state.header.length;
      for (var i = 1; i <= state.rows.length; i++) { var ref = X.utils.encode_cell({ r: i, c: col }); if (ws[ref]) { ws[ref].t = 's'; ws[ref].z = '@'; } }
      ws['!cols'] = state.header.map(function () { return { wch: 28 }; }).concat([{ wch: 12 }, { wch: 24 }, { wch: 22 }, { wch: 12 }, { wch: 40 }]);
      var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Mã bưu chính');
      X.writeFile(wb, state.fileName + '-ma-buu-chinh.xlsx');
    }).catch(function () { M.toast('Không tải được thư viện Excel'); }).finally(function () { btn.disabled = false; });
  });
  $('dlCsv').addEventListener('click', function () {
    var csv = outputAoa().map(function (r) { return r.map(function (c) { c = String(c); return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = state.fileName + '-ma-buu-chinh.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    M.toast('Lưu ý: mở CSV bằng Excel có thể mất số 0 đầu — nên dùng .xlsx');
  });
})();
