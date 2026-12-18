(function () {
  'use strict';
  var LA = window.LA, esc = LA.esc, $ = function (id) { return document.getElementById(id); };
  var t = LA.today(), data, evs, map, layer, S;

  function readURL() {
    var p = new URLSearchParams(location.search);
    S = { when: p.get('when') || '', m: +(p.get('m') || '').split(',')[0] || 0, country: (p.get('country') || '').split(',')[0],
      type: (p.get('type') || '').split(',')[0], insider: p.get('insider') === '1' || p.get('locals') === '1', free: p.get('free') === '1',
      view: p.get('view') === 'map' ? 'map' : 'list' };
    if (S.m && !S.when) S.when = 'months';
    if (S.when === 'months' && !S.m) S.when = '';
    if (['', 'now', '30d', 'months'].indexOf(S.when) < 0) S.when = '';
  }
  function writeURL() {
    var p = new URLSearchParams(), keep = new URLSearchParams(location.search).get('today');
    if (keep) p.set('today', keep);
    if (S.when) p.set('when', S.when);
    if (S.when === 'months') p.set('m', S.m);
    ['country', 'type'].forEach(function (k) { if (S[k]) p.set(k, S[k]); });
    if (S.insider) p.set('insider', '1');
    if (S.free) p.set('free', '1');
    if (S.view === 'map') p.set('view', 'map');
    history.replaceState(null, '', 'explore.html' + (p.toString() ? '?' + p : ''));
  }

  function matches(e) {
    var st = e._st;
    if (S.when === 'now' && !(st.state === 'on' || st.state === 'usual')) return false;
    if (S.when === '30d' && !LA.overlaps(e, t, LA.addDays(t, 30))) return false;
    if (S.when === 'months' && e.months.indexOf(S.m) < 0) return false;
    if (S.country && e.country !== S.country) return false;
    if (S.type && e.type !== S.type) return false;
    if (S.insider && !e.insider) return false;
    if (S.free && LA.priceShort(e) !== 'Free') return false;
    return true;
  }

  function drawControls() {
    var html = [['', 'Any time'], ['now', 'Right now'], ['30d', 'Next 30 days']].map(function (w) {
      return '<button type="button" class="pill' + (w[0] === 'now' ? ' now' : '') + '" data-when="' + w[0] + '" aria-pressed="' + (S.when === w[0]) + '">' + w[1] + '</button>';
    }).join('');
    for (var i = 0; i < 12; i++) {
      var m = (t.getMonth() + i) % 12 + 1;
      html += '<button type="button" class="pill" data-month="' + m + '" aria-pressed="' + (S.when === 'months' && S.m === m) + '">' + LA.MON[m - 1] + '</button>';
    }
    $('when').innerHTML = html;
    $('country').value = S.country; $('type').value = S.type;
    $('insider').checked = S.insider; $('free').checked = S.free;
    Array.prototype.forEach.call(document.querySelectorAll('[data-view]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === S.view)); });
  }

  function sortKey(e) { var s = e._st; if (!s.span) return 9e15; if (s.state === 'on' || s.state === 'usual') return -1e15 + +s.span.end; return +s.span.start; }

  function render() {
    var res = evs.filter(matches).sort(function (a, b) { return sortKey(a) - sortKey(b); });
    var filtered = S.when || S.country || S.type || S.insider || S.free;
    $('resultLine').innerHTML = res.length + (res.length === 1 ? ' event' : ' events') + (filtered ? ' · <button type="button" id="clear">Clear filters</button>' : '');
    $('results').hidden = S.view === 'map'; $('map').hidden = S.view !== 'map';
    if (S.view === 'map') drawMap(res);
    else if (!res.length) $('results').innerHTML = '<div class="empty"><p class="h2" style="font-size:32px">Nothing matches yet</p><p>Try another month, or switch off a filter.</p></div>';
    else {
      /* group by the month each event next happens */
      var groups = [], idx = {};
      res.forEach(function (e) {
        var s = e._st, key, label;
        if (s.state === 'on' || s.state === 'usual') { key = 'now'; label = 'On now'; }
        else if (S.when === 'months') { key = 'm'; label = LA.MONTHS[S.m - 1]; }
        else if (s.span) { key = s.span.start.getFullYear() * 12 + s.span.start.getMonth(); label = LA.MONTHS[s.span.start.getMonth()] + ' ' + s.span.start.getFullYear(); }
        else { key = 'tbc'; label = 'Dates to be announced'; }
        if (!(key in idx)) { idx[key] = groups.length; groups.push({ label: label, items: [] }); }
        groups[idx[key]].items.push(e);
      });
      $('results').innerHTML = groups.map(function (g) {
        return '<section class="month-group"><h2>' + esc(g.label) + ' <small>' + g.items.length + (g.items.length === 1 ? ' event' : ' events') + '</small></h2><div class="grid">' +
          g.items.map(function (e) { return LA.card(e, data, t); }).join('') + '</div></section>';
      }).join('') + '<div style="height:80px"></div>';
      LA.reveal($('results'));
    }
    writeURL();
  }

  function drawMap(res) {
    if (!window.L) { $('map').innerHTML = '<div class="empty"><p>The map couldn’t load.</p></div>'; return; }
    if (!map) {
      map = L.map('map', { scrollWheelZoom: false, worldCopyJump: true });
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom: 18, subdomains: 'abcd',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(map);
      layer = L.layerGroup().addTo(map);
    }
    layer.clearLayers();
    var pts = res.map(function (e) {
      var on = e._st.state === 'on' || e._st.state === 'usual';
      L.marker([e.lat, e.lng], { icon: L.divIcon({ className: '', html: '<div class="pin' + (on ? ' is-on' : '') + '"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), title: e.name })
        .addTo(layer).bindPopup('<p class="pop-title"><a href="event.html?id=' + e.id + '">' + esc(e.name) + '</a></p><p style="margin:0;font-size:13px">' +
          esc(LA.dateLine(e, e._st)) + '<br>' + esc(e.city + ', ' + e.country) + ' · ' + esc(LA.priceShort(e)) + '</p>');
      return [e.lat, e.lng];
    });
    setTimeout(function () { map.invalidateSize(); if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 11 }); else map.setView([47.8, 12], 5); }, 30);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-when')) { S.when = b.getAttribute('data-when'); S.m = 0; }
    else if (b.hasAttribute('data-month')) { var m = +b.getAttribute('data-month'); if (S.when === 'months' && S.m === m) { S.when = ''; S.m = 0; } else { S.when = 'months'; S.m = m; } }
    else if (b.hasAttribute('data-view')) S.view = b.getAttribute('data-view');
    else if (b.id === 'clear') S = { when: '', m: 0, country: '', type: '', insider: false, free: false, view: S.view };
    else return;
    drawControls(); render();
  });
  ['country', 'type'].forEach(function (id) { $(id).addEventListener('change', function () { S[id] = $(id).value; render(); }); });
  ['insider', 'free'].forEach(function (id) { $(id).addEventListener('change', function () { S[id] = $(id).checked; render(); }); });

  LA.load('events').then(function (d) {
    data = d; evs = d.events; evs.forEach(function (e) { e._st = LA.status(e, t); });
    var countries = Array.from(new Set(evs.map(function (e) { return e.country; }))).sort();
    $('country').insertAdjacentHTML('beforeend', countries.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join(''));
    $('type').insertAdjacentHTML('beforeend', Object.keys(d.types).map(function (k) { return '<option value="' + k + '">' + esc(d.types[k]) + '</option>'; }).join(''));
    readURL(); drawControls(); render();
  });
})();
