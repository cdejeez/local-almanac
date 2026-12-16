(function () {
  'use strict';
  var LA = window.LA, $ = function (id) { return document.getElementById(id); };
  var t = LA.today(), data, evs, map, layer;
  var WHEN = [['', 'Any time'], ['now', 'On now'], ['weekend', 'This weekend'], ['30d', 'Next 30 days']];

  $('headTopo').innerHTML = LA.topo('almanac-explore', 96, 40, 18);
  $('todayLine').textContent = 'Today is ' + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][t.getDay()] + ' ' + LA.fmtDay(t, true);

  /* ---- state <-> URL ---- */
  var S;
  function list(v) { return v ? v.split(',').filter(Boolean) : []; }
  function readURL() {
    var p = new URLSearchParams(location.search);
    S = { q: p.get('q') || '', when: p.get('when') || '', m: list(p.get('m')).map(Number), from: p.get('from') || '', to: p.get('to') || '',
      country: list(p.get('country')), city: p.get('city') || '', type: list(p.get('type')),
      locals: p.get('locals') === '1', free: p.get('free') === '1', family: p.get('family') === '1',
      sort: p.get('sort') || 'soon', view: p.get('view') || 'list' };
    if (S.m.length && !S.when) S.when = 'months';
  }
  function writeURL() {
    var p = new URLSearchParams(), keep = new URLSearchParams(location.search).get('today');
    if (keep) p.set('today', keep);
    if (S.q) p.set('q', S.q);
    if (S.when) p.set('when', S.when);
    if (S.when === 'months' && S.m.length) p.set('m', S.m.join(','));
    if (S.when === 'dates') { if (S.from) p.set('from', S.from); if (S.to) p.set('to', S.to); }
    if (S.country.length) p.set('country', S.country.join(','));
    if (S.city) p.set('city', S.city);
    if (S.type.length) p.set('type', S.type.join(','));
    ['locals', 'free', 'family'].forEach(function (k) { if (S[k]) p.set(k, '1'); });
    if (S.sort !== 'soon') p.set('sort', S.sort);
    if (S.view !== 'list') p.set('view', S.view);
    history.replaceState(null, '', 'explore.html' + (p.toString() ? '?' + p : ''));
  }

  /* ---- filtering ---- */
  function weekend() {
    var d = t.getDay();
    if (d === 0) return [t, t];
    var sat = LA.addDays(t, d === 6 ? 0 : 6 - d);
    return [d === 6 ? t : sat, LA.addDays(sat, 1)];
  }
  function matches(e) {
    var st = e._st;
    if (S.when === 'now' && !(st.state === 'on' || st.state === 'usual')) return false;
    if (S.when === 'weekend') { var w = weekend(); if (!LA.overlaps(e, w[0], w[1])) return false; }
    if (S.when === '30d' && !LA.overlaps(e, t, LA.addDays(t, 30))) return false;
    if (S.when === 'months' && S.m.length && !S.m.some(function (m) { return e.months.indexOf(m) > -1; })) return false;
    if (S.when === 'dates' && S.from) { var a = LA.parse(S.from), b = S.to ? LA.parse(S.to) : a; if (b < a) { var x = a; a = b; b = x; } if (!LA.overlaps(e, a, b)) return false; }
    if (S.country.length && S.country.indexOf(e.country) < 0) return false;
    if (S.city && e.city !== S.city) return false;
    if (S.type.length && S.type.indexOf(e.type) < 0) return false;
    if (S.locals && e.who !== 'locals') return false;
    if (S.free && e.cost !== 'free') return false;
    if (S.family && !e.family) return false;
    if (S.q) {
      var hay = [e.name, e.localName, e.place, e.city, e.region, e.country, e.why, data.types[e.type]].join(' ').toLowerCase();
      if (S.q.toLowerCase().split(/\s+/).some(function (w) { return hay.indexOf(w) < 0; })) return false;
    }
    return true;
  }
  function sortKey(e) { var s = e._st; if (!s.span) return 9e15; if (s.state === 'on') return -2e15 + +s.span.end; if (s.state === 'usual') return -1e15 + +s.span.end; return +s.span.start; }

  /* ---- controls ---- */
  function chip(label, pressed, attrs, cls) { return '<button type="button" class="chip' + (cls ? ' ' + cls : '') + '" aria-pressed="' + pressed + '" ' + attrs + '>' + LA.esc(label) + '</button>'; }
  function drawControls() {
    $('q').value = S.q;
    $('whenChips').innerHTML = WHEN.map(function (w) { return chip(w[1], S.when === w[0], 'data-when="' + w[0] + '"', w[0] === 'now' ? 'on' : ''); }).join('');
    $('monthChips').innerHTML = LA.MON.map(function (m, i) { return chip(m, S.when === 'months' && S.m.indexOf(i + 1) > -1, 'data-month="' + (i + 1) + '"'); }).join('');
    $('from').value = S.when === 'dates' ? S.from : ''; $('to').value = S.when === 'dates' ? S.to : '';
    var countries = Array.from(new Set(evs.map(function (e) { return e.country; }))).sort();
    $('countryChips').innerHTML = countries.map(function (c) { return chip(c, S.country.indexOf(c) > -1, 'data-country="' + LA.esc(c) + '"'); }).join('');
    var cities = Array.from(new Set(evs.filter(function (e) { return !S.country.length || S.country.indexOf(e.country) > -1; }).map(function (e) { return e.city; }))).sort();
    if (S.city && cities.indexOf(S.city) < 0) S.city = '';
    $('city').innerHTML = '<option value="">Any</option>' + cities.map(function (c) { return '<option' + (c === S.city ? ' selected' : '') + '>' + LA.esc(c) + '</option>'; }).join('');
    $('typeChips').innerHTML = Object.keys(data.types).map(function (k) { return chip(data.types[k], S.type.indexOf(k) > -1, 'data-type="' + k + '"'); }).join('');
    $('locals').checked = S.locals; $('free').checked = S.free; $('family').checked = S.family;
    $('sort').value = S.sort;
    Array.prototype.forEach.call(document.querySelectorAll('[data-view]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === S.view)); });
  }

  function activePills() {
    var pills = [];
    var wl = { now: 'On now', weekend: 'This weekend', '30d': 'Next 30 days' };
    if (wl[S.when]) pills.push(['when', wl[S.when]]);
    if (S.when === 'months') S.m.forEach(function (m) { pills.push(['m:' + m, LA.MONTHS[m - 1]]); });
    if (S.when === 'dates' && S.from) pills.push(['when', LA.fmtDay(LA.parse(S.from), true) + (S.to ? ' – ' + LA.fmtDay(LA.parse(S.to), true) : '')]);
    S.country.forEach(function (c) { pills.push(['country:' + c, c]); });
    if (S.city) pills.push(['city', S.city]);
    S.type.forEach(function (k) { pills.push(['type:' + k, data.types[k]]); });
    if (S.locals) pills.push(['locals', 'Mostly locals']);
    if (S.free) pills.push(['free', 'Free']);
    if (S.family) pills.push(['family', 'Family-friendly']);
    if (S.q) pills.push(['q', '“' + S.q + '”']);
    $('active').innerHTML = pills.map(function (p) { return '<button type="button" data-remove="' + LA.esc(p[0]) + '">' + LA.esc(p[1]) + ' <span aria-hidden="true">×</span><span class="sr-only">Remove filter</span></button>'; }).join('');
  }

  /* ---- results ---- */
  function render() {
    var res = evs.filter(matches);
    res.sort(S.sort === 'az' ? function (a, b) { return a.name.localeCompare(b.name); } : function (a, b) { return sortKey(a) - sortKey(b); });
    $('count').textContent = res.length + (res.length === 1 ? ' event' : ' events');
    activePills();
    var isMap = S.view === 'map';
    $('results').hidden = isMap; $('map').hidden = !isMap;
    if (isMap) drawMap(res);
    else {
      $('results').innerHTML = res.length ? res.map(function (e) { return LA.card(e, data, t); }).join('') :
        '<div class="empty"><p class="results-count">Nothing matches</p><p>Try a wider date range, or switch off one of the filters above.</p></div>';
      LA.reveal($('results'));
    }
    writeURL();
  }

  function drawMap(res) {
    if (!window.L) { $('map').innerHTML = '<div class="empty"><p>The map couldn’t load. Check your connection and try again.</p></div>'; return; }
    if (!map) {
      map = L.map('map', { scrollWheelZoom: false, worldCopyJump: true });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 18, subdomains: 'abcd',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
      }).addTo(map);
      layer = L.layerGroup().addTo(map);
    }
    layer.clearLayers();
    var pts = [];
    res.forEach(function (e) {
      var on = e._st.state === 'on' || e._st.state === 'usual';
      var icon = L.divIcon({ className: '', html: '<div class="pin' + (on ? ' is-on' : '') + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
      L.marker([e.lat, e.lng], { icon: icon, title: e.name, keyboard: true }).addTo(layer).bindPopup(
        '<p class="pop-title"><a href="event.html?id=' + e.id + '">' + LA.esc(e.name) + '</a></p>' +
        '<p style="margin:0 0 4px;font-family:var(--mono);font-size:12px">' + LA.esc(LA.dateLine(e, e._st)) + '</p>' +
        '<p style="margin:0;font-size:14px">' + LA.esc(e.city + ', ' + e.country) + '</p>');
      pts.push([e.lat, e.lng]);
    });
    setTimeout(function () {
      map.invalidateSize();
      if (pts.length) map.fitBounds(pts, { padding: [48, 48], maxZoom: 11 }); else map.setView([47.8, 12], 5);
    }, 30);
  }

  /* ---- events ---- */
  function toggle(arr, v) { var i = arr.indexOf(v); if (i > -1) arr.splice(i, 1); else arr.push(v); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-when')) { S.when = b.getAttribute('data-when'); S.m = []; S.from = S.to = ''; }
    else if (b.hasAttribute('data-month')) { if (S.when !== 'months') { S.when = 'months'; S.m = []; } toggle(S.m, +b.getAttribute('data-month')); if (!S.m.length) S.when = ''; }
    else if (b.hasAttribute('data-country')) { toggle(S.country, b.getAttribute('data-country')); }
    else if (b.hasAttribute('data-type')) { toggle(S.type, b.getAttribute('data-type')); }
    else if (b.hasAttribute('data-view')) { S.view = b.getAttribute('data-view'); }
    else if (b.hasAttribute('data-remove')) {
      var k = b.getAttribute('data-remove'), parts = k.split(':'), key = parts[0], val = parts.slice(1).join(':');
      if (key === 'when') { S.when = ''; S.from = S.to = ''; }
      else if (key === 'm') { toggle(S.m, +val); if (!S.m.length) S.when = ''; }
      else if (key === 'country' || key === 'type') toggle(S[key], val);
      else if (key === 'q' || key === 'city') S[key] = '';
      else S[key] = false;
    }
    else if (b.id === 'clear') { S = { q: '', when: '', m: [], from: '', to: '', country: [], city: '', type: [], locals: false, free: false, family: false, sort: S.sort, view: S.view }; }
    else if (b.id === 'openFilters') { openFilters(true); return; }
    else if (b.id === 'closeFilters') { openFilters(false); return; }
    else return;
    drawControls(); render();
  });
  var qTimer;
  $('q').addEventListener('input', function () { clearTimeout(qTimer); qTimer = setTimeout(function () { S.q = $('q').value.trim(); render(); }, 200); });
  ['from', 'to'].forEach(function (id) { $(id).addEventListener('change', function () {
    S.from = $('from').value; S.to = $('to').value; S.when = S.from ? 'dates' : ''; S.m = []; drawControls(); render(); }); });
  $('city').addEventListener('change', function () { S.city = $('city').value; render(); });
  $('sort').addEventListener('change', function () { S.sort = $('sort').value; render(); });
  ['locals', 'free', 'family'].forEach(function (id) { $(id).addEventListener('change', function () { S[id] = $(id).checked; render(); }); });
  function openFilters(open) { $('filters').classList.toggle('open', open); $('scrim').classList.toggle('open', open); if (open) $('closeFilters').focus(); }
  $('scrim').addEventListener('click', function () { openFilters(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') openFilters(false); });

  LA.load('events').then(function (d) {
    data = d; evs = d.events.filter(function (e) { return !e.hidden; });
    evs.forEach(function (e) { e._st = LA.status(e, t); });
    readURL(); drawControls(); render();
  });
})();
