(function () {
  'use strict';
  var LA = window.LA, esc = LA.esc, root = document.getElementById('event');
  var t = LA.today(), id = new URLSearchParams(location.search).get('id');
  var COST = { free: 'Free', ticketed: 'Tickets needed', mixed: 'Free to enter; some parts ticketed' };
  var STATUS_NOTE = {
    confirmed: 'Confirmed by the organiser.',
    expected: 'Expected: follows a fixed rule, not yet confirmed by the organiser.',
    typical: 'Not yet announced. These are the usual dates; check before you book.'
  };

  function ics(e, s) {
    var d = function (x) { return LA.iso(x).replace(/-/g, ''); };
    var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Local Almanac//EN', 'BEGIN:VEVENT',
      'UID:' + e.id + '-' + d(s.start) + '@local-almanac', 'DTSTAMP:' + d(new Date()) + 'T000000Z',
      'DTSTART;VALUE=DATE:' + d(s.start), 'DTEND;VALUE=DATE:' + d(LA.addDays(s.end, 1)),
      'SUMMARY:' + e.name, 'LOCATION:' + e.place + ', ' + e.city + ', ' + e.country,
      'DESCRIPTION:' + e.why.replace(/[,;]/g, '\\$&') + (s.status !== 'confirmed' ? ' (Date not yet confirmed — check before you go.)' : ''),
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body);
  }

  LA.load('events').then(function (data) {
    var byId = {}; data.events.forEach(function (x) { byId[x.id] = x; });
    var e = byId[id];
    if (!e) {
      root.innerHTML = '<section class="page-head grain"><div class="wrap"><h1 class="display">Not found</h1><p class="lede">That event isn’t in the almanac. <a href="explore.html">Explore everything</a>.</p></div></section>';
      return;
    }
    document.title = e.name + ' — The Local Almanac';
    var st = LA.status(e, t), s = st.span;
    var on = st.state === 'on' || st.state === 'usual';
    var stateTxt = st.state === 'on' ? 'On now' : st.state === 'usual' ? 'Usually on now' : (st.days != null && st.days <= 60 ? 'In ' + st.days + ' days' : null);

    var tags = (stateTxt ? '<span class="tag ' + (on ? 'tag-on' : '') + '">' + stateTxt + '</span>' : '') +
      '<span class="tag">' + (e.who === 'locals' ? 'Mostly locals' : 'Locals &amp; visitors') + '</span>' +
      '<span class="tag">' + esc(data.types[e.type]) + '</span>' +
      '<span class="tag">' + esc(LA.statusLabel(st)) + '</span>';

    var when = s ? '<strong>' + esc(LA.dateLine(e, st)) + '</strong><br>' + esc(e.window) : esc(e.window);
    var maps = 'https://www.google.com/maps/search/?api=1&query=' + e.lat + ',' + e.lng;

    var html = '<section class="ev-hero grain t-' + e.type + '">' + (e.image ? '<img src="' + esc(e.image) + '" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">' : LA.topo(e.id, 80, 56, 18)) +
      '<div class="wrap" style="display:flex;flex-direction:column;min-height:inherit">' +
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="explore.html">Explore</a><span>/</span><a href="explore.html?country=' + encodeURIComponent(e.country) + '">' + esc(e.country) + '</a><span>/</span><span>' + esc(e.city) + '</span></nav>' +
      '<div style="margin-top:auto;padding-top:80px"><p class="kicker">' + esc(LA.coords(e)) + ' · ' + esc(e.region) + '</p>' +
      '<h1 class="display" style="margin-top:12px;--len:' + LA.longest(e.name) + '">' + esc(e.name) + '</h1>' +
      (e.localName ? '<p class="local">' + esc(e.localName) + '</p>' : '') +
      '<div class="ev-tags">' + tags + '</div></div></div></section>';

    html += '<section class="wrap"><div class="facts">' +
      '<div class="fact"><span class="kicker">When</span><p>' + when + '</p></div>' +
      '<div class="fact"><span class="kicker">Where</span><p>' + esc(e.place) + '<br>' + esc((e.place.indexOf(e.city) > -1 ? e.region : e.city) + ', ' + e.country) + '</p></div>' +
      '<div class="fact"><span class="kicker">Cost</span><p>' + esc(COST[e.cost] || '') + (e.family ? '<br>Good for families' : '') + '</p></div>' +
      '<div class="fact"><span class="kicker">Book ahead</span><p>' + (e.bookAhead ? 'About ' + e.bookAhead + (e.bookAhead === 1 ? ' month' : ' months') + ' for a room nearby' : 'No need: just turn up') + '</p></div>' +
      '</div><div class="ev-actions">' +
      (s && !s.typical ? '<a class="btn btn-ink" download="' + e.id + '.ics" href="' + ics(e, s) + '">Add to calendar</a>' : '') +
      '<a class="btn" href="' + maps + '" target="_blank" rel="noopener">Open in maps <span class="arrow" aria-hidden="true">↗</span></a>' +
      '<button class="btn" type="button" id="share">Share</button><span id="shareNote" role="status" class="kicker" style="align-self:center"></span>' +
      '</div></section>';

    var prose = '<h2>Why go</h2><p>' + esc(e.why) + '</p>';
    if (e.tradition) prose += '<h2>The tradition behind it</h2><p>' + esc(e.tradition) + '</p>';
    if (e.day) prose += '<h2>How the day runs</h2><ol class="timeline">' + e.day.map(function (d) { return '<li><b>' + esc(d[0]) + '</b>' + esc(d[1]) + '</li>'; }).join('') + '</ol>';
    if (e.localTip) prose += '<div class="localtip"><span class="kicker">Do it the local way</span><p>' + esc(e.localTip) + '</p></div>';

    var side = '';
    if (e.tips) side += '<div class="box"><h3>Know before you go</h3><ul class="ticks">' + e.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    side += '<div class="box"><h3>Date status</h3><p style="margin:0">' + esc(STATUS_NOTE[s ? s.status : 'typical']) + '</p>' +
      (e.source ? '<p style="margin:12px 0 0;font-size:15px"><a href="' + esc(e.source) + '" target="_blank" rel="noopener">Source we check against ↗</a></p>' : '') + '</div>';
    side += '<div class="mini-map" id="miniMap" role="img" aria-label="Map showing ' + esc(e.place + ', ' + e.city) + '"></div>';

    html += '<section class="wrap ev-body"><article class="prose">' + prose + '</article><aside class="side">' + side + '</aside></section>';

    var more = (e.combine || []).map(function (k) { return byId[k]; }).filter(Boolean);
    if (more.length) html += '<section class="section section-bone"><div class="wrap"><div class="section-head"><h2 class="h2">Make a trip<br><span class="serif-em">of it</span></h2><p>Close by, or around the same time.</p></div>' +
      '<div class="results">' + more.map(function (x) { return LA.card(x, data, t); }).join('') + '</div></div></section>';

    root.innerHTML = html;
    LA.reveal(root);

    if (window.L) {
      var m = L.map('miniMap', { scrollWheelZoom: false, zoomControl: false, attributionControl: true }).setView([e.lat, e.lng], 10);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(m);
      L.marker([e.lat, e.lng], { icon: L.divIcon({ className: '', html: '<div class="pin' + (on ? ' is-on' : '') + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(m);
    }
    document.getElementById('share').addEventListener('click', function () {
      var note = document.getElementById('shareNote');
      if (navigator.share) { navigator.share({ title: e.name, url: location.href }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(function () { note.textContent = 'Link copied'; }, function () { note.textContent = 'Copy the address bar to share'; });
    });
  });
})();
