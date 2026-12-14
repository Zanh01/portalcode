/* Mã Bưu Chính — JS dùng chung cho mọi trang (không phụ thuộc thư viện) */
(function () {
  'use strict';

  var LANG = document.documentElement.lang === 'en' ? 'en' : 'vi';
  var T = {
    vi: {
      copied: 'Đã sao chép', linkCopied: 'Đã sao chép liên kết', copyFail: 'Không sao chép được',
      results: function (n, shown) { return n === 0 ? 'Không tìm thấy kết quả' : (shown < n ? 'Hiển thị ' + shown + ' / ' : '') + n.toLocaleString('vi-VN') + ' kết quả'; },
      all: function (n) { return 'Tất cả ' + n.toLocaleString('vi-VN') + ' xã, phường, đặc khu'; },
      featured: function (n) { return 'Hay được tra cứu · gõ để tìm trong ' + n.toLocaleString('vi-VN') + ' xã, phường'; },
      empty: 'Không tìm thấy kết quả phù hợp. Thử gõ tên xã/phường không dấu, hoặc mã 5 số.',
      emptyTitle: function (q) { return 'Không tìm thấy “' + q + '”.'; },
      emptyTry: 'Thử gõ tên xã/phường mới (có dấu hay không đều được), hoặc mã 5 số. Ví dụ:',
      emptyAll: 'Xem danh sách 34 tỉnh, thành phố →', allHref: '/#tinh-thanh',
      noticeMerged: function (o, to) { return '<b>Tỉnh ' + o + ' đã hợp nhất vào ' + to + ' từ 01/07/2025</b> (Nghị quyết 202/2025/QH15). Mã bưu chính tra theo <b>tên xã/phường mới</b> — chọn đúng xã/phường của bạn trong kết quả bên dưới (mỗi thẻ ghi rõ tỉnh, thành).'; },
      noticeMergedShort: function (o, to) { return o + ' nay thuộc ' + to + ' — chọn xã/phường mới'; },
      noticeOld: '<b>Từ 01/07/2025 không còn cấp quận/huyện.</b> Mã bưu chính mới gắn với <b>xã/phường mới</b> — hãy gõ tên xã/phường (vd. “Bến Thành”, “Sài Gòn”), không cần quận/huyện.',
      noticeOldShort: 'Không còn quận/huyện — gõ tên xã/phường mới',
      noticeCode: '<b>Đây là mã bưu chính cũ (6 số).</b> Mã mới từ 2025 chỉ có <b>5 số</b> và thay đổi theo xã/phường mới, nên không đổi thẳng từ mã cũ được. Hãy gõ tên xã/phường để tra mã mới.',
      noticeCodeShort: 'Mã 6 số là mã cũ — gõ tên xã/phường để tra mã mới',
      fuzzy: 'Không có kết quả khớp chính xác — đang hiện kết quả gần đúng.',
      more: 'Xem thêm', loading: 'Đang tải dữ liệu…', loadFail: 'Không tải được dữ liệu. Kiểm tra kết nối mạng.',
      copyAria: 'Sao chép mã', noMatch: 'Không có kết quả',
      types: ['Xã', 'Phường', 'Đặc khu'], kinds: { tinh: 'Tỉnh', 'thanh-pho': 'TP.' },
      locating: 'Đang xác định vị trí…', locDenied: 'Bạn chưa cho phép truy cập vị trí.', locFail: 'Không xác định được xã/phường từ vị trí này.',
      locFound: 'Vị trí của bạn có vẻ thuộc', locCheck: 'Hãy kiểm tra lại, dữ liệu bản đồ có thể chưa cập nhật sau sáp nhập.',
      locProv: 'Chỉ xác định được tỉnh/thành:', locUnsupported: 'Trình duyệt không hỗ trợ định vị.'
    },
    en: {
      copied: 'Copied', linkCopied: 'Link copied', copyFail: 'Could not copy',
      results: function (n, shown) { return n === 0 ? 'No results' : (shown < n ? 'Showing ' + shown + ' of ' : '') + n.toLocaleString('en-US') + (n === 1 ? ' result' : ' results'); },
      all: function (n) { return 'All ' + n.toLocaleString('en-US') + ' wards, communes and special zones'; },
      featured: function (n) { return 'Popular lookups · type to search ' + n.toLocaleString('en-US') + ' wards'; },
      empty: 'No matching results. Try the ward name without diacritics, or a 5-digit code.',
      emptyTitle: function (q) { return 'No results for “' + q + '”.'; },
      emptyTry: 'Type the new ward or commune name (diacritics optional) or a 5-digit code. For example:',
      emptyAll: 'Browse all 34 provinces →', allHref: '/en/#provinces',
      noticeMerged: function (o, to) { return '<b>' + o + ' province merged into ' + to + ' on 1 July 2025</b> (Resolution 202/2025/QH15). Postal codes follow the <b>new ward name</b> — pick your ward below (each card shows its province).'; },
      noticeMergedShort: function (o, to) { return o + ' is now part of ' + to + ' — pick the new ward'; },
      noticeOld: '<b>Districts (quận/huyện) were abolished on 1 July 2025.</b> Postal codes now follow the <b>new ward/commune</b> — type the ward name (e.g. “Ben Thanh”), no district needed.',
      noticeOldShort: 'Districts no longer exist — type the new ward name',
      noticeCode: '<b>This is an old 6-digit postal code.</b> Since 2025 codes have <b>5 digits</b> and follow the new wards, so old codes cannot be converted directly. Type the ward name to find the new code.',
      noticeCodeShort: '6-digit codes are old — type the ward name instead',
      fuzzy: 'No exact match — showing closest results.',
      more: 'Show more', loading: 'Loading data…', loadFail: 'Could not load data. Check your connection.',
      copyAria: 'Copy code', noMatch: 'No results',
      types: ['Commune', 'Ward', 'Special zone'], kinds: { tinh: 'Province', 'thanh-pho': 'City' },
      locating: 'Finding your location…', locDenied: 'Location permission was denied.', locFail: 'Could not determine a ward from this location.',
      locFound: 'Your location appears to be in', locCheck: 'Please double-check — map data may predate the 2025 merger.',
      locProv: 'Only the province could be determined:', locUnsupported: 'Geolocation is not supported by this browser.'
    }
  }[LANG];
  var TYPE_SLUG = ['xa', 'phuong', 'dac-khu'];
  var TYPE_EN = ['Commune', 'Ward', 'Special Zone'];
  var EN_PROVINCE = { 'ha-noi': 'Hanoi', 'ho-chi-minh': 'Ho Chi Minh City', 'hue': 'Hue City', 'da-nang': 'Da Nang', 'hai-phong': 'Hai Phong', 'can-tho': 'Can Tho' };

  /* ---------- Text helpers ---------- */
  // Bỏ dấu, giữ hoa/thường. Với chuỗi NFC, độ dài không đổi → dùng chỉ số để tô sáng.
  function foldCase(str) {
    var s = String(str).normalize('NFC'), out = '';
    for (var i = 0; i < s.length; i++) out += s[i].normalize('NFD').replace(/[̀-ͯ]/g, '');
    return out.replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }
  function fold(str) { return foldCase(str).toLowerCase(); }
  function noticeText(pq, short) {
    if (pq.notice === 'merged') return short ? esc(T.noticeMergedShort(pq.merged.old, pq.merged.to)) : T.noticeMerged(esc(pq.merged.old), esc(pq.merged.to));
    if (pq.notice === 'code') return short ? esc(T.noticeCodeShort) : T.noticeCode;
    return short ? esc(T.noticeOldShort) : T.noticeOld;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev[j - 2] + 1);
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  /* ---------- Old administrative units ---------- */
  // Cấp quận/huyện bị bỏ từ 01/07/2025. Bỏ các cụm "quận 1", "q.3", "huyện X", "phường 7" (phường đánh số kiểu cũ)
  // khỏi chuỗi tìm kiếm và đánh dấu old=true để giao diện giải thích cho người dùng.
  // Chỉ coi "quan/huyen" (không dấu) là cấp cũ khi đi kèm số, vì có xã tên "Quan Sơn", "Quan Triều"…
  function stripOldAdmin(raw) {
    var low = String(raw).normalize('NFC').toLocaleLowerCase('vi').replace(/[.,;:/\\()\-_]/g, ' ');
    var f = fold(low), old = false; // fold giữ nguyên độ dài → dùng chung chỉ số với low
    var blank = function (m) { old = true; return m.replace(/[^ ]/g, ' '); };
    f = f.replace(/(^| )(quan|q|huyen|phuong|p) ?\d{1,2}(?= |$)/g, function (m, pre) { return pre + blank(m.slice(pre.length)); });
    var re = /(quận|huyện|thị xã)(?= |$)/g, m;
    while ((m = re.exec(low))) { old = true; f = f.slice(0, m.index) + ' '.repeat(m[0].length) + f.slice(m.index + m[0].length); }
    return { f: f.replace(/\s+/g, ' ').trim(), old: old };
  }
  function hasOldAdmin(raw) { return stripOldAdmin(raw).old; }

  /* ---------- Search engine ---------- */
  var ALIASES = { hcm: 'ho chi minh', tphcm: 'ho chi minh', sg: 'ho chi minh', saigon: 'ho chi minh', hn: 'ha noi', hanoi: 'ha noi', hp: 'hai phong', danang: 'da nang', cantho: 'can tho', haiphong: 'hai phong' };
  var TYPE_WORDS = { xa: 0, x: 0, phuong: 1, p: 1, commune: 0, ward: 1 };

  var Engine = {
    ready: null, data: null,
    load: function () {
      if (this.ready) return this.ready;
      var self = this;
      this.ready = fetch('/data/search.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
        var provinces = d.p.map(function (p) {
          return { slug: p[0], name: p[1], kind: p[2], f: fold(p[1]), en: EN_PROVINCE[p[0]] || foldCase(p[1]) };
        });
        var dict = new Map();
        var wards = d.w.map(function (w, i) {
          var prov = provinces[w[0]];
          var f = fold(w[2]);
          var item = { i: i, p: prov, t: w[1], name: w[2], code: w[3], slug: w[4], f: f, nf: f.replace(/\s+/g, ''), words: f.split(' '), pwords: prov.f.split(' ') };
          item.words.concat(item.pwords).forEach(function (wd) { if (!dict.has(wd)) dict.set(wd, true); });
          return item;
        });
        var key = function (s) { return fold(s).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
        // Tỉnh cũ → tỉnh mới (cấp tỉnh, theo NQ 202/2025/QH15)
        var olds = (d.o || []).map(function (o) { return { name: o[0], prov: provinces[o[1]], slug: o[2], keys: [o[0]].concat(o.slice(3)).map(key) }; });
        self.data = { provinces: provinces, wards: wards, olds: olds, words: Array.from(dict.keys()) };
        return self.data;
      });
      return this.ready;
    },

    parse: function (q) {
      var so = stripOldAdmin(q), f = so.f, oldCode = false;
      f = f.replace(/\bthanh pho\b/g, ' ').replace(/\bdac khu\b/g, ' dackhu ').replace(/\b(tinh|tp|province|city)\b/g, ' ');
      var tokens = [], typeHint = null;
      f.split(' ').forEach(function (t) {
        if (!t) return;
        if (t === 'dackhu') { typeHint = 2; return; }
        if (/^\d{6}$/.test(t)) { oldCode = true; return; }
        if (t in TYPE_WORDS && (tokens.length === 0 || t.length > 1)) { typeHint = TYPE_WORDS[t]; return; }
        if (ALIASES[t]) { ALIASES[t].split(' ').forEach(function (x) { tokens.push(x); }); return; }
        tokens.push(t);
      });
      return { tokens: tokens, typeHint: typeHint, phrase: tokens.join(' '), notice: oldCode ? 'code' : so.old ? 'old' : null };
    },

    search: function (q, opts) {
      opts = opts || {};
      var d = this.data, pq = this.parse(q), tokens = pq.tokens;
      var pool = opts.province ? d.wards.filter(function (w) { return w.p.slug === opts.province; }) : d.wards;
      // Gõ có dấu → ưu tiên tên khớp đúng dấu ("Tân Thành" trước "Tân Thạnh")
      var exactQ = /[^\x00-\x7f]/.test(q) ? String(q).normalize('NFC').toLocaleLowerCase('vi').replace(/^\s*(xã|phường|đặc khu|x\.|p\.)\s*/, '').trim() : '';
      // Gõ tên tỉnh cũ ("tien giang", "vung tau") → báo tỉnh mới, tìm trong tỉnh mới
      if (!opts.province && tokens.length) {
        var padded = ' ' + pq.phrase + ' ', hit = null, hitKey = '';
        (d.olds || []).forEach(function (o) { o.keys.forEach(function (k) { if (k.length > hitKey.length && padded.indexOf(' ' + k + ' ') >= 0) { hit = o; hitKey = k; } }); });
        if (hit) {
          var rest = padded.replace(' ' + hitKey + ' ', ' ').trim();
          var merged = LANG === 'en'
            ? { old: foldCase(hit.name), to: hit.prov.en + (EN_PROVINCE[hit.prov.slug] ? '' : ' province') }
            : { old: hit.name, to: (hit.prov.kind === 'thanh-pho' ? 'TP. ' : 'tỉnh ') + hit.prov.name };
          var res;
          if (rest) res = this.search(rest, { province: hit.prov.slug, noFuzzy: true });
          else {
            // Chỉ gõ tên tỉnh cũ: toàn bộ xã/phường của tỉnh mới; xã/phường trùng tên tỉnh cũ (vd. phường Bạc Liêu) lên đầu
            // Xã/phường trùng tên ở bất kỳ tỉnh nào (vd. xã Hòa Bình ở Cà Mau) vẫn được giữ, lên đầu
            var same = function (w) { return w.f === hitKey || w.f.indexOf(hitKey + ' ') === 0; };
            var all = d.wards.filter(function (w) { return w.p === hit.prov || same(w); }).sort(function (a, b) {
              var ra = same(a) ? (a.p === hit.prov ? 0 : 1) : 2, rb = same(b) ? (b.p === hit.prov ? 0 : 1) : 2;
              return ra - rb || a.p.name.localeCompare(b.p.name, 'vi') || a.name.localeCompare(b.name, 'vi');
            });
            res = { items: all, fuzzy: false, pq: pq };
          }
          if (res.items.length) { res.pq = Object.assign({}, res.pq, { notice: 'merged', merged: merged, tokens: rest ? res.pq.tokens : hitKey.split(' ') }); return res; }
        }
      }
      // Chỉ gõ tên tỉnh → trả toàn bộ xã/phường của tỉnh, xếp theo tên
      var provOnly = tokens.length && d.provinces.filter(function (p) { return p.f === pq.phrase; })[0];
      if (provOnly && !opts.province) {
        return { items: pool.filter(function (w) { return w.p === provOnly; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'vi'); }), fuzzy: false, pq: pq };
      }
      if (!tokens.length) {
        if (pq.notice) return { items: [], fuzzy: false, pq: pq };
        if (pq.typeHint == null) return { items: pool.slice(), fuzzy: false, pq: pq };
        return { items: pool.filter(function (w) { return w.t === pq.typeHint; }), fuzzy: false, pq: pq };
      }
      var run = function (fuzzySets) {
        var out = [];
        for (var k = 0; k < pool.length; k++) {
          var w = pool[k], score = 0, ok = true;
          for (var j = 0; j < tokens.length; j++) {
            var t = tokens[j], s = 0;
            if (/^\d+$/.test(t)) {
              // 1–2 chữ số là một phần tên ("Phú Hòa 1"), không phải mã; từ 3 số mới so với mã bưu chính
              if (t.length <= 2) { if (w.words.indexOf(t) >= 0) s = 4; }
              else if (w.code === t) s = 12; else if (w.code.indexOf(t) === 0) s = 8; else if (w.code.indexOf(t) > 0) s = 2;
            } else {
              if (w.words.indexOf(t) >= 0) s = 4;
              else if (w.words.some(function (x) { return x.indexOf(t) === 0; })) s = 3;
              else if (t.length >= 5 && w.nf.indexOf(t) >= 0) s = 2.4; // gõ liền không dấu cách: "benthanh"
              else if (w.pwords.indexOf(t) >= 0) s = 1.6;
              else if (w.pwords.some(function (x) { return x.indexOf(t) === 0; })) s = 1.2;
              else if (fuzzySets && fuzzySets[j]) {
                if (w.words.some(function (x) { return fuzzySets[j].has(x); })) s = 1.5;
                else if (w.pwords.some(function (x) { return fuzzySets[j].has(x); })) s = 0.8;
              }
            }
            if (!s) { ok = false; break; }
            score += s;
          }
          if (!ok) continue;
          if (w.f === pq.phrase) score += 10;
          else if (w.f.indexOf(pq.phrase) === 0) score += 5;
          else if (tokens.length > 1 && w.f.indexOf(pq.phrase) >= 0) score += 3;
          if (pq.typeHint != null && w.t === pq.typeHint) score += 1.5;
          if (exactQ && w.name.toLocaleLowerCase('vi').indexOf(exactQ) >= 0) score += 2;
          out.push({ w: w, s: score });
        }
        out.sort(function (a, b) { return b.s - a.s || a.w.p.name.localeCompare(b.w.p.name, 'vi') || a.w.name.localeCompare(b.w.name, 'vi'); });
        return out.map(function (x) { return x.w; });
      };
      var items = run(null);
      // Gõ không dấu "huyen quan son", "quan hoan kiem": bỏ từ chỉ cấp quận/huyện rồi tìm lại
      if (!items.length && tokens.length > 1) {
        // Chỉ bỏ từ đánh dấu đầu tiên: "huyen quan son" → "quan son" (Quan Sơn vẫn là tên xã)
        var at = tokens.findIndex(function (t) { return t === 'huyen' || t === 'quan'; });
        var kept = at < 0 ? tokens : tokens.slice(0, at).concat(tokens.slice(at + 1));
        if (kept.length && kept.length < tokens.length) {
          var retry = this.search(kept.join(' '), { province: opts.province, noFuzzy: true });
          if (retry.items.length) { retry.pq.notice = 'old'; return retry; }
        }
      }
      if (items.length || opts.noFuzzy) return { items: items, fuzzy: false, pq: pq };
      // Gõ sai chính tả: tìm các từ gần đúng (khoảng cách sửa ≤ 1, hoặc ≤ 2 với từ dài)
      var sets = tokens.map(function (t) {
        if (/^\d+$/.test(t) || t.length < 4) return null;
        var max = t.length >= 7 ? 2 : 1, set = new Set();
        d.words.forEach(function (wd) { if (lev(t, wd, max) <= max) set.add(wd); });
        return set;
      });
      return { items: run(sets), fuzzy: true, pq: pq };
    },

    /** Khớp một địa chỉ tự do → { ward, province, confidence: 'high'|'mid'|'low'|null, alternatives } */
    matchAddress: function (text) {
      var d = this.data;
      var s = ' ' + fold(text).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
      s = s.replace(/ (tp|t p) /g, ' thanh pho ').replace(/ p /g, ' phuong ').replace(/ x /g, ' xa ').replace(/ dk /g, ' dac khu ');
      Object.keys(ALIASES).forEach(function (a) { s = s.split(' ' + a + ' ').join(' ' + ALIASES[a] + ' '); });

      var prov = null, provAt = -1;
      // Tỉnh/thành thường nằm cuối địa chỉ → chọn lần xuất hiện muộn nhất
      d.provinces.forEach(function (p) {
        var at = s.lastIndexOf(' ' + p.f + ' ');
        if (at < 0) return;
        if (at > provAt || (at === provAt && p.f.length > prov.f.length)) { prov = p; provAt = at; }
      });
      var provSpan = prov ? [provAt, provAt + prov.f.length + 2] : null;
      var pool = prov ? d.wards.filter(function (w) { return w.p === prov; }) : d.wards;
      var TYPE_F = ['xa', 'phuong', 'dac khu'];
      var cands = [];
      var lowerText = String(text).normalize('NFC').toLocaleLowerCase('vi');
      pool.forEach(function (w) {
        var needle = ' ' + w.f + ' ', from = s.length, best = null;
        while (true) {
          var at = s.lastIndexOf(needle, from);
          if (at < 0) break;
          var typed = s.slice(0, at + 1).endsWith(' ' + TYPE_F[w.t] + ' ');
          var otherTyped = TYPE_F.some(function (tf, ti) { return ti !== w.t && s.slice(0, at + 1).endsWith(' ' + tf + ' '); });
          var inProv = provSpan && at >= provSpan[0] && at < provSpan[1] - 1;
          if (!(inProv && !typed) && !otherTyped) {
            var sc = w.f.length + (typed ? 100 : 0) + at / 1000;
            if (!best || sc > best) best = sc;
          }
          if (at === 0) break;
          from = at - 1;
        }
        if (best) {
          // Đúng dấu tiếng Việt (vd "Tân Thành" ≠ "Tân Thạnh") → cộng điểm phân định
          if (lowerText.indexOf(w.name.toLocaleLowerCase('vi')) >= 0) best += 1;
          cands.push({ w: w, s: best });
        }
      });
      cands.sort(function (a, b) { return b.s - a.s; });
      if (!cands.length) return { ward: null, province: prov, confidence: null, alternatives: [], old: hasOldAdmin(text) };
      var top = cands[0], typed = top.s >= 100;
      var tied = cands.filter(function (c) { return c.w !== top.w && top.s - c.s < 0.5; });
      var conf;
      if (prov && typed && !tied.length) conf = 'high';
      else if ((prov || typed) && !tied.length) conf = 'mid';
      else conf = 'low';
      return { ward: top.w, province: top.w.p, confidence: conf, alternatives: tied.slice(0, 3).map(function (c) { return c.w; }), old: hasOldAdmin(text) };
    }
  };

  /* ---------- Rendering ---------- */
  var BASE = LANG === 'en' ? '/en/' : '/';
  function provUrl(p) { return BASE + p.slug + '/'; }
  function wardUrl(w) { return BASE + w.p.slug + '/' + w.slug + '/'; }
  function provLabel(p) { return LANG === 'en' ? (EN_PROVINCE[p.slug] || p.en) : (p.kind === 'thanh-pho' ? 'TP. ' : 'Tỉnh ') + p.name; }
  function wardLabel(w) { return LANG === 'en' ? foldCase(w.name) + ' ' + TYPE_EN[w.t] : T.types[w.t] + ' ' + w.name; }

  function highlight(text, tokens) {
    var f = fold(text), marks = new Array(text.length).fill(false);
    tokens.forEach(function (t) {
      if (!t || /^\d+$/.test(t)) return;
      var re = new RegExp('(^|\\s)' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), m;
      var any = false;
      while ((m = re.exec(f))) { var st = m.index + m[1].length; for (var k = st; k < st + t.length; k++) marks[k] = true; any = true; }
      if (!any && t.length >= 5) { var at = f.indexOf(t); if (at >= 0) for (var k2 = at; k2 < at + t.length; k2++) marks[k2] = true; }
    });
    var out = '', open = false;
    for (var i = 0; i < text.length; i++) {
      if (marks[i] && !open) { out += '<mark>'; open = true; }
      if (!marks[i] && open) { out += '</mark>'; open = false; }
      out += esc(text[i]);
    }
    return out + (open ? '</mark>' : '');
  }

  var COPY_IC = '<svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

  function cardHtml(w, tokens) {
    var codeHtml = esc(w.code);
    var codeTok = tokens.filter(function (t) { return /^\d{3,}$/.test(t); })[0];
    // Chỉ tô tên tỉnh bằng những từ không có trong tên xã/phường ("an phu" không tô chữ "An" của An Giang)
    var provTokens = tokens.filter(function (t) { return !/^\d+$/.test(t) && !w.words.some(function (x) { return x.indexOf(t) === 0; }); });
    if (codeTok && w.code.indexOf(codeTok) >= 0) { var a = w.code.indexOf(codeTok); codeHtml = esc(w.code.slice(0, a)) + '<mark>' + esc(codeTok) + '</mark>' + esc(w.code.slice(a + codeTok.length)); }
    var nameHtml = LANG === 'en'
      ? highlight(foldCase(w.name), tokens) + ' ' + TYPE_EN[w.t]
      : esc(T.types[w.t]) + ' ' + highlight(w.name, tokens);
    return '<li class="card"><div class="c-top"><button type="button" class="copy-code" data-copy="' + esc(w.code) + '" aria-label="' + T.copyAria + ' ' + esc(w.code) + '">' + codeHtml + COPY_IC + '</button>' +
      '<span class="tag t-' + TYPE_SLUG[w.t] + '">' + esc(T.types[w.t]) + '</span></div>' +
      '<a class="c-name" href="' + wardUrl(w) + '"' + (LANG === 'en' ? ' title="' + esc(T.types[w.t] + ' ' + w.name) + '" lang="vi"' : '') + '>' + nameHtml + '</a>' +
      '<span class="c-prov">' + highlight(provLabel(w.p), provTokens) + '</span></li>';
  }

  /* ---------- Toast + copy ---------- */
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' + esc(msg);
    toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }
  function copyText(text) {
    // Clipboard API có thể bị chặn (iframe, webview, chưa cấp quyền) → dùng cách cũ
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); } finally { ta.remove(); }
    });
  }
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-copy]');
    if (c) {
      e.preventDefault();
      var v = c.getAttribute('data-copy');
      copyText(v).then(function () { toast(T.copied + ' ' + (v.length > 40 ? '' : v)); track('copy_code', { value: v }); }, function () { toast(T.copyFail); });
      return;
    }
    var sh = e.target.closest('[data-share]');
    if (sh) {
      e.preventDefault();
      var data = { title: document.title, text: sh.getAttribute('data-share'), url: location.href };
      if (navigator.share) navigator.share(data).catch(function () {});
      else copyText(location.href).then(function () { toast(T.linkCopied); });
    }
  });
  function track(name, params) { try { if (window.gtag) window.gtag('event', name, params || {}); } catch (e) {} }

  /* ---------- Theme ---------- */
  var root = document.documentElement;
  try { var saved = localStorage.getItem('theme'); if (saved) root.setAttribute('data-theme', saved); } catch (e) {}
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-theme-toggle]')) return;
    var dark = root.getAttribute('data-theme') ? root.getAttribute('data-theme') === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    var next = dark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (err) {}
  });

  /* ---------- Keyboard: "/" focuses search ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || document.activeElement.isContentEditable) return;
    var inp = document.querySelector('[data-live-search], [data-combobox]');
    if (inp) { e.preventDefault(); inp.focus(); inp.select(); }
  });

  /* ---------- Combobox (header search on inner pages) ---------- */
  function setupCombobox(input) {
    var wrap = input.closest('.search');
    var list = document.createElement('ul');
    var id = 'lb-' + Math.random().toString(36).slice(2, 8);
    list.className = 'listbox'; list.id = id; list.setAttribute('role', 'listbox');
    wrap.appendChild(list);
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', id); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-autocomplete', 'list');
    var items = [], active = -1;
    function close() { list.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); active = -1; input.removeAttribute('aria-activedescendant'); }
    function setActive(i) {
      var lis = list.querySelectorAll('li[role=option]');
      lis.forEach(function (li, k) { li.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      active = i;
      if (lis[i]) { input.setAttribute('aria-activedescendant', lis[i].id); lis[i].scrollIntoView({ block: 'nearest' }); }
    }
    function render() {
      var q = input.value;
      wrap.classList.toggle('has-value', !!q);
      if (!q.trim()) { close(); return; }
      Engine.load().then(function () {
        if (input.value !== q) return;
        var r = Engine.search(q);
        items = r.items.slice(0, 8);
        var note = r.pq.notice ? '<li class="lb-note">' + noticeText(r.pq, true) + '</li>' : '';
        list.innerHTML = note + (items.length ? items.map(function (w, k) {
          return '<li role="option" id="' + id + '-' + k + '" aria-selected="false" data-href="' + wardUrl(w) + '"><span class="lb-code">' + esc(w.code) + '</span><span>' + highlight(wardLabel(w), r.pq.tokens) + '<span class="lb-sub">' + esc(provLabel(w.p)) + '</span></span></li>';
        }).join('') : (note ? '' : '<li class="lb-empty">' + T.noMatch + '</li>'));
        list.classList.add('open'); input.setAttribute('aria-expanded', 'true'); active = -1;
      });
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', function () { if (input.value.trim()) render(); else Engine.load(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!list.classList.contains('open')) render(); else setActive(Math.min(active + 1, items.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, 0)); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        var w = items[active >= 0 ? active : 0];
        if (w) location.href = wardUrl(w);
        else if (input.value.trim()) location.href = (LANG === 'en' ? '/en/' : '/') + '?q=' + encodeURIComponent(input.value.trim());
      } else if (e.key === 'Escape') { close(); }
    });
    list.addEventListener('mousedown', function (e) { var li = e.target.closest('li[data-href]'); if (li) { e.preventDefault(); location.href = li.getAttribute('data-href'); } });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
    var clr = wrap.querySelector('.clear-btn');
    if (clr) clr.addEventListener('click', function () { input.value = ''; render(); input.focus(); });
  }
  document.querySelectorAll('[data-combobox]').forEach(setupCombobox);

  /* ---------- Live search (home pages) ---------- */
  function setupLive(input) {
    var wrap = input.closest('.search');
    var out = document.getElementById('results');
    var meta = document.getElementById('resultsMeta');
    var sel = document.getElementById('provinceSelect');
    var moreRow = document.getElementById('moreRow');
    var PAGE = 48, shown = PAGE, last = null, timer;
    var params = new URLSearchParams(location.search);
    if (params.get('q')) input.value = params.get('q');
    if (params.get('tinh') && sel) sel.value = params.get('tinh');

    var FEATURED = (out.getAttribute('data-featured') || '').split('|').filter(Boolean);
    function paint() {
      var r = last, n = r.items.length, k = Math.min(shown, n);
      if (!input.value.trim() && !(sel && sel.value) && FEATURED.length) {
        // Chưa gõ gì: hiện vài nơi được tra nhiều thay vì cả danh sách
        var feat = FEATURED.map(function (key) { var a = key.split('/'); return Engine.data.wards.filter(function (w) { return w.p.slug === a[0] && w.slug === a[1]; })[0]; }).filter(Boolean);
        meta.textContent = T.featured(n);
        out.innerHTML = feat.map(function (w) { return cardHtml(w, []); }).join('');
        moreRow.hidden = true;
        return;
      }
      meta.textContent = T.results(n, k) + (r.fuzzy && n ? ' · ' + T.fuzzy : '');
      var notice = r.pq.notice ? '<li class="notice">' + noticeText(r.pq, false) + '</li>' : '';
      out.innerHTML = notice + (n ? r.items.slice(0, k).map(function (w) { return cardHtml(w, r.pq.tokens); }).join('') : (notice ? '' : emptyHtml()));
      moreRow.hidden = k >= n;
    }
    function emptyHtml() {
      var ex = LANG === 'en' ? ['Ben Thanh', 'hoan kiem', 'Phu Quoc', '71009'] : ['Bến Thành', 'hoan kiem', 'Phú Quốc', '71009'];
      return '<li class="empty"><p><b>' + esc(T.emptyTitle(input.value.trim())) + '</b></p><p>' + T.emptyTry + '</p><p class="empty-ex">' +
        ex.map(function (x) { return '<button type="button" class="chip" data-example="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') +
        '</p><p><a href="' + T.allHref + '">' + T.emptyAll + '</a></p></li>';
    }
    // Kết quả nằm dưới mép màn hình (hero cao) → cuộn một lần để ô tìm kiếm lên sát đầu trang
    var scrolled = false;
    input.addEventListener('blur', function () { scrolled = false; });
    function bringIntoView() {
      if (scrolled || document.activeElement !== input || !input.value.trim()) return;
      var top = out.getBoundingClientRect().top;
      if (top < window.innerHeight - 160) return;
      scrolled = true;
      var head = document.querySelector('.top'), h = head ? head.offsetHeight : 0;
      window.scrollTo({ top: window.scrollY + wrap.getBoundingClientRect().top - h - 12, behavior: 'smooth' });
    }
    function run(resetPage) {
      if (resetPage) shown = PAGE;
      wrap.classList.toggle('has-value', !!input.value);
      Engine.load().then(function () {
        last = Engine.search(input.value, { province: sel && sel.value });
        paint();
        bringIntoView();
        var p = new URLSearchParams();
        if (input.value.trim()) p.set('q', input.value.trim());
        if (sel && sel.value) p.set('tinh', sel.value);
        var qs = p.toString();
        history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
      }, function () { meta.textContent = T.loadFail; });
    }
    meta.textContent = T.loading;
    // Gửi sự kiện search một lần khi người dùng ngừng gõ (1,5 giây), rời ô hoặc nhấn Enter — không gửi theo từng phím
    var logTimer, lastLogged = '';
    function logSearch() {
      clearTimeout(logTimer);
      var q = input.value.trim();
      if (q.length < 3 || q === lastLogged) return;
      lastLogged = q;
      track('search', { search_term: q, results: last && last.items ? last.items.length : 0 });
    }
    input.addEventListener('input', function () {
      clearTimeout(timer); timer = setTimeout(function () { run(true); }, 90);
      clearTimeout(logTimer); logTimer = setTimeout(logSearch, 1500);
    });
    input.addEventListener('blur', logSearch);
    if (sel) sel.addEventListener('change', function () { run(true); });
    moreRow.querySelector('button').addEventListener('click', function () { shown += PAGE * 2; paint(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); logSearch(); var first = out.querySelector('.c-name'); if (first) first.focus(); }
      if (e.key === 'ArrowDown') { var b = out.querySelector('.copy-code'); if (b) { e.preventDefault(); b.focus(); } }
      if (e.key === 'Escape') { input.value = ''; run(true); }
    });
    // Di chuyển giữa các thẻ kết quả bằng phím mũi tên
    out.addEventListener('keydown', function (e) {
      if (!/Arrow(Up|Down|Left|Right)/.test(e.key)) return;
      var focusables = Array.prototype.slice.call(out.querySelectorAll('.copy-code'));
      var cur = e.target.closest('.card'); if (!cur) return;
      var idx = focusables.indexOf(cur.querySelector('.copy-code'));
      var cols = Math.max(1, Math.round(out.clientWidth / cur.offsetWidth));
      var step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      var next = idx + step;
      e.preventDefault();
      if (next < 0) { input.focus(); return; }
      if (focusables[next]) focusables[next].focus();
    });
    var clr = wrap.querySelector('.clear-btn');
    if (clr) clr.addEventListener('click', function () { input.value = ''; run(true); input.focus(); });
    // Ủy quyền sự kiện: nút ví dụ ở hero và trong ô "không có kết quả" (được vẽ lại sau mỗi lần tìm)
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-example]'); if (!b) return;
      input.value = b.getAttribute('data-example'); input.focus(); run(true);
    });
    run(false);
  }
  document.querySelectorAll('[data-live-search]').forEach(setupLive);

  /* ---------- Local filter on province pages ---------- */
  document.querySelectorAll('[data-local-filter]').forEach(function (input) {
    var target = document.getElementById(input.getAttribute('data-local-filter'));
    var cards = Array.prototype.slice.call(target.querySelectorAll('.card'));
    var heads = Array.prototype.slice.call(target.querySelectorAll('.letter-h'));
    var keys = cards.map(function (c) { return fold(c.textContent); });
    var countEl = document.getElementById(input.getAttribute('data-count'));
    input.addEventListener('input', function () {
      var q = fold(input.value).trim().split(/\s+/).filter(Boolean), n = 0;
      cards.forEach(function (c, i) { var ok = q.every(function (t) { return keys[i].indexOf(t) >= 0; }); c.hidden = !ok; if (ok) n++; });
      heads.forEach(function (h) { var ul = h.nextElementSibling; h.hidden = ul.hidden = !ul.querySelector('.card:not([hidden])'); });
      if (countEl) countEl.textContent = q.length ? T.results(n, n) : '';
      input.closest('.search').classList.toggle('has-value', !!input.value);
    });
  });

  /* ---------- Geolocation ("Mã bưu chính của tôi") ---------- */
  document.querySelectorAll('[data-locate]').forEach(function (btn) {
    var box = document.getElementById(btn.getAttribute('data-locate'));
    btn.addEventListener('click', function () {
      if (!navigator.geolocation) { box.hidden = false; box.textContent = T.locUnsupported; return; }
      btn.disabled = true; box.hidden = false; box.textContent = T.locating;
      navigator.geolocation.getCurrentPosition(function (pos) {
        var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&addressdetails=1&accept-language=vi&lat=' + pos.coords.latitude.toFixed(5) + '&lon=' + pos.coords.longitude.toFixed(5);
        Promise.all([Engine.load(), fetch(url).then(function (r) { return r.json(); })]).then(function (res) {
          var a = res[1].address || {};
          var parts = [a.quarter, a.suburb, a.village, a.town, a.city_district, a.municipality, a.city, a.county, a.state, a.province].filter(Boolean);
          var m = Engine.matchAddress(parts.join(', '));
          if (!m.ward && m.province) m = Engine.matchAddress(parts.map(function (x) { return 'xã ' + x + ' phường ' + x; }).join(', ') + ', ' + m.province.name);
          if (m.ward) {
            box.innerHTML = T.locFound + ' <a href="' + wardUrl(m.ward) + '"><b>' + esc(wardLabel(m.ward)) + ', ' + esc(provLabel(m.ward.p)) + '</b></a> — <button type="button" class="copy-code" style="font-size:1.1rem" data-copy="' + esc(m.ward.code) + '">' + esc(m.ward.code) + '</button><br><span class="small muted">' + T.locCheck + '</span>';
            track('locate_success');
          } else if (m.province) {
            box.innerHTML = T.locProv + ' <a href="' + provUrl(m.province) + '">' + esc(provLabel(m.province)) + '</a>';
          } else box.textContent = T.locFail;
        }).catch(function () { box.textContent = T.locFail; }).finally(function () { btn.disabled = false; });
      }, function (err) { box.textContent = err.code === 1 ? T.locDenied : T.locFail; btn.disabled = false; }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
    });
  });

  /* ---------- Service worker (PWA, dùng offline) ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }

  window.MBC = { engine: Engine, fold: fold, foldCase: foldCase, esc: esc, toast: toast, copyText: copyText, provLabel: provLabel, wardLabel: wardLabel, wardUrl: wardUrl, track: track, T: T, LANG: LANG };
})();
