/* The Local Almanac — shared data, dates and rendering */
(function () {
  'use strict';
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var MON = MONTHS.map(function (m) { return m.slice(0, 3); });
  var DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var DAY = 86400000;

  /* "Today" — overridable with ?today=YYYY-MM-DD for testing */
  function today() {
    var q = new URLSearchParams(location.search).get('today');
    var d = q ? parse(q) : new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function parse(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }

  function fmtDay(d, withYear) { return d.getDate() + ' ' + MON[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : ''); }
  function fmtRange(a, b) {
    if (+a === +b) return DAYS[a.getDay()] + ' ' + fmtDay(a, true);
    if (a.getFullYear() === b.getFullYear()) return fmtDay(a) + ' – ' + fmtDay(b, true);
    return fmtDay(a, true) + ' – ' + fmtDay(b, true);
  }

  /* typical windows like {from:"11-14", to:"12-23"} projected onto a year */
  function typicalIn(ev, year) {
    if (!ev.typical) return null;
    var f = ev.typical.from.split('-').map(Number), t = ev.typical.to.split('-').map(Number);
    var a = new Date(year, f[0] - 1, f[1]);
    var b = new Date(t[0] < f[0] ? year + 1 : year, t[0] - 1, t[1]);
    return [a, b];
  }

  /* Every known or typical span for an event, around a date */
  function spans(ev, around) {
    var out = (ev.occurrences || []).map(function (o) {
      return { start: parse(o.start), end: parse(o.end), status: o.status, typical: false };
    });
    var y = around.getFullYear();
    [y - 1, y, y + 1].forEach(function (yy) {
      var w = typicalIn(ev, yy);
      if (!w) return;
      var clash = out.some(function (s) { return !s.typical && s.start <= w[1] && s.end >= w[0]; });
      if (!clash) out.push({ start: w[0], end: w[1], status: 'typical', typical: true });
    });
    return out.sort(function (a, b) { return a.start - b.start; });
  }

  /* Where an event stands today */
  function status(ev, t) {
    t = t || today();
    var all = spans(ev, t);
    var now = all.filter(function (s) { return s.start <= t && s.end >= t; })[0];
    var next = all.filter(function (s) { return s.end >= t; })[0] || null;
    var res = { span: next, state: 'later', days: null };
    if (now) { res.span = now; res.state = now.typical ? 'usual' : 'on'; res.days = 0; }
    else if (next) { res.days = Math.round((next.start - t) / DAY); res.state = res.days <= 45 ? 'soon' : 'later'; }
    return res;
  }

  function dateLine(ev, st) {
    var s = st.span;
    if (!s) return ev.window;
    if (s.typical) return 'Usually ' + fmtDay(s.start) + ' – ' + fmtDay(s.end);
    return fmtRange(s.start, s.end);
  }

  var STATUS_LABEL = { confirmed: 'Confirmed', expected: 'Expected', typical: 'Date TBC' };
  function statusLabel(st) { return st.span ? STATUS_LABEL[st.span.status] : 'Date TBC'; }

  function overlaps(ev, from, to) {
    return spans(ev, from).concat(spans(ev, to)).some(function (s) { return s.start <= to && s.end >= from; });
  }

  /* data */
  var cache = {};
  function load(name) {
    if (!cache[name]) cache[name] = fetch('data/' + name + '.json').then(function (r) { return r.json(); });
    return cache[name];
  }

  /* text */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function coords(ev) {
    var la = Math.abs(ev.lat).toFixed(2) + '°' + (ev.lat >= 0 ? 'N' : 'S');
    var lo = Math.abs(ev.lng).toFixed(2) + '°' + (ev.lng >= 0 ? 'E' : 'W');
    return la + ' ' + lo;
  }

  /* --- topographic art: seeded field + marching squares --- */
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var topoCache = {};
  function topo(seedStr, W, H, levels) {
    W = W || 64; H = H || 48; levels = levels || 14;
    var key = seedStr + W + H + levels;
    if (topoCache[key]) return topoCache[key];
    var r = rng(hash(seedStr)), bumps = [], i, x, y;
    var n = 4 + Math.floor(r() * 3);
    for (i = 0; i < n; i++) bumps.push([r() * W, r() * H, (0.5 + r()) * (r() > .25 ? 1 : -.6), (0.18 + r() * 0.3) * W]);
    var fx = r() * 6, fy = r() * 6, f = [], min = 1e9, max = -1e9;
    for (y = 0; y < H; y++) { f[y] = []; for (x = 0; x < W; x++) {
      var v = 0.08 * Math.sin(x / 5 + fx) * Math.cos(y / 6 + fy);
      for (i = 0; i < n; i++) { var b = bumps[i], dx = x - b[0], dy = y - b[1]; v += b[2] * Math.exp(-(dx * dx + dy * dy) / (b[3] * b[3])); }
      f[y][x] = v; if (v < min) min = v; if (v > max) max = v;
    } }
    var minor = '', major = '';
    for (var l = 1; l < levels; l++) {
      var lv = min + (max - min) * l / levels, d = '';
      for (y = 0; y < H - 1; y++) for (x = 0; x < W - 1; x++) {
        var a = f[y][x], bb = f[y][x + 1], c = f[y + 1][x + 1], dd = f[y + 1][x];
        var idx = (a > lv ? 8 : 0) | (bb > lv ? 4 : 0) | (c > lv ? 2 : 0) | (dd > lv ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        var T = [x + (lv - a) / (bb - a), y], R = [x + 1, y + (lv - bb) / (c - bb)], B = [x + (lv - dd) / (c - dd), y + 1], L = [x, y + (lv - a) / (dd - a)];
        var segs = { 1: [L, B], 2: [B, R], 3: [L, R], 4: [T, R], 5: [L, T, B, R], 6: [T, B], 7: [L, T], 8: [L, T], 9: [T, B], 10: [L, B, T, R], 11: [T, R], 12: [L, R], 13: [B, R], 14: [L, B] }[idx];
        for (var s = 0; s < segs.length; s += 2) d += 'M' + segs[s][0].toFixed(2) + ' ' + segs[s][1].toFixed(2) + 'L' + segs[s + 1][0].toFixed(2) + ' ' + segs[s + 1][1].toFixed(2);
      }
      if (l % 4 === 0) major += d; else minor += d;
    }
    var svg = '<svg class="topo" viewBox="0 0 ' + (W - 1) + ' ' + (H - 1) + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><path d="' + minor + '"/><path class="major" d="' + major + '"/></svg>';
    topoCache[key] = svg;
    return svg;
  }

  /* --- cards --- */
  function stateTag(st) {
    if (st.state === 'on') return '<span class="tag tag-on">On now</span>';
    if (st.state === 'usual') return '<span class="tag tag-on">Usually on now</span>';
    if (st.state === 'soon' && st.days <= 14) return '<span class="tag">In ' + st.days + (st.days === 1 ? ' day' : ' days') + '</span>';
    return '<span class="tag">' + esc(statusLabel(st)) + '</span>';
  }
  function longest(s) { return Math.max(6, Math.max.apply(null, String(s).split(/\s+/).map(function (w) { return w.length; }))); }
  function imgOf(ev) { return !ev.image ? null : (typeof ev.image === 'string' ? { src: ev.image } : ev.image); }
  function poster(ev, data, opts) {
    opts = opts || {};
    var im = imgOf(ev);
    var media = im ? '<img src="' + esc(im.src) + '" alt="' + esc(im.caption || '') + '" loading="lazy" decoding="async">' : topo(ev.id);
    var right = opts.right != null ? opts.right : (data.types[ev.type] ? '<span class="tag">' + esc(data.types[ev.type]) + '</span>' : '');
    return '<div class="poster t-' + ev.type + (im ? ' has-photo' : '') + '">' + media +
      '<div class="poster-meta">' + (opts.tag || '') + right + '</div>' +
      (opts.title === false ? '' : '<div class="poster-title" style="--len:' + longest(ev.name) + '">' + esc(ev.name) + '</div>') + '</div>';
  }
  function credit(im) {
    if (!im || !im.credit) return '';
    return 'Photo: <a href="' + esc(im.creditUrl || '#') + '" target="_blank" rel="noopener">' + esc(im.credit) + '</a> / Unsplash';
  }
  function bookingSummary(ev) {
    var b = ev.booking;
    if (b) {
      var head = b.tickets === 'Needed' ? 'Tickets needed' : b.tickets === 'Some parts' ? 'Some parts ticketed' : 'No tickets needed';
      var price = (b.price || '').split(/[;.(]/)[0].trim();
      return '<b>' + head + '</b>' + (price ? ' · ' + esc(price.length > 46 ? price.slice(0, 44) + '…' : price) : '');
    }
    if (ev.cost === 'free') return '<b>Free</b> · no tickets needed';
    if (ev.cost === 'ticketed') return '<b>Tickets needed</b>';
    return '<b>Free entry</b> · some parts ticketed';
  }
  function card(ev, data, t) {
    var st = status(ev, t);
    return '<a class="card reveal" href="event.html?id=' + encodeURIComponent(ev.id) + '">' +
      poster(ev, data, { tag: stateTag(st) }) +
      '<div class="card-body">' +
      '<div class="card-date">' + esc(dateLine(ev, st)) + '</div>' +
      '<div class="card-place">' + esc(ev.place === ev.city ? ev.city + ', ' + ev.country : ev.city + ', ' + ev.country) + '</div>' +
      '<p class="card-why">' + esc(ev.why) + '</p>' +
      '<div class="card-book">' + bookingSummary(ev) + '</div>' +
      '<div class="card-foot">' + (ev.who === 'locals' ? '<span class="tag tag-solid">Mostly locals</span>' : '<span class="tag">Locals &amp; visitors</span>') +
      '<span class="tag">' + esc(statusLabel(st)) + '</span></div>' +
      '</div></a>';
  }

  /* --- scroll reveal --- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function reveal(root) {
    var els = (root || document).querySelectorAll('.reveal:not(.in)');
    Array.prototype.forEach.call(els, function (el, i) {
      el.style.transitionDelay = Math.min(i % 6, 5) * 70 + 'ms';
      if (io) io.observe(el); else el.classList.add('in');
    });
  }

  /* current-page nav marker + footer year */
  document.addEventListener('DOMContentLoaded', function () {
    var page = location.pathname.split('/').pop() || 'index.html';
    Array.prototype.forEach.call(document.querySelectorAll('.nav a'), function (a) {
      if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
    });
    reveal();
  });

  window.LA = { MONTHS: MONTHS, MON: MON, today: today, parse: parse, iso: iso, addDays: addDays, fmtRange: fmtRange, fmtDay: fmtDay,
    spans: spans, status: status, dateLine: dateLine, statusLabel: statusLabel, overlaps: overlaps, load: load, esc: esc, coords: coords,
    topo: topo, longest: longest, poster: poster, imgOf: imgOf, credit: credit, bookingSummary: bookingSummary, card: card, stateTag: stateTag, reveal: reveal };
})();
