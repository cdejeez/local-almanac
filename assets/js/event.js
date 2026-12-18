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
      root.innerHTML = '<section class="wrap page-head"><h1 class="display">Not found</h1><p class="lede">That event isn’t in the almanac. <a href="explore.html">See the calendar</a>.</p></section>';
      return;
    }
    document.title = e.name + ' — The Local Almanac';
    var st = LA.status(e, t), s = st.span;
    var on = st.state === 'on' || st.state === 'usual';
    var badge = LA.badge(st, e);
    var maps = 'https://www.google.com/maps/search/?api=1&query=' + e.lat + ',' + e.lng;
    var im = LA.imgOf(e);
    var html = '<section class="ev-hero t-' + e.type + (im ? '' : ' no-photo') + '">' +
      (im ? '<img src="' + esc(im.src.replace('w=1400', 'w=2000')) + '" alt="' + esc(im.caption || '') + '">' : LA.topo(e.id, 80, 56, 18)) +
      '<div class="wrap">' +
      '<p class="crumbs"><a href="explore.html">Calendar</a> / <a href="explore.html?country=' + encodeURIComponent(e.country) + '">' + esc(e.country) + '</a></p>' +
      (badge ? '<p style="margin:0 0 14px;position:relative">' + badge.replace('class="badge', 'style="position:static" class="badge') + '</p>' : '') +
      '<h1 class="display" style="--len:' + LA.longest(e.name) + '">' + esc(e.name) + '</h1>' +
      (e.localName ? '<p class="local">' + esc(e.localName) + '</p>' : '') + '</div>' +
      (im && im.credit ? '<p class="photo-credit">' + esc(im.caption || '') + ' · ' + LA.credit(im) + '</p>' : '') + '</section>';

    var bk = e.booking || {};
    var tickets = bk.tickets === 'Needed' ? 'Tickets needed' : bk.tickets === 'Some parts' ? 'Free entry, some parts ticketed' : bk.tickets === 'Not needed' ? 'No tickets needed' :
      (e.cost === 'free' ? 'Free, no tickets needed' : e.cost === 'ticketed' ? 'Tickets needed' : 'Free entry, some parts ticketed');
    var room = e.bookAhead ? 'About ' + e.bookAhead + (e.bookAhead === 1 ? ' month' : ' months') + ' ahead' : 'No need to book far ahead';
    var statusNote = { confirmed: 'Confirmed by the organiser', expected: 'Expected, not yet confirmed', typical: 'Usual dates; not yet announced' }[s ? s.status : 'typical'];

    html += '<div class="wrap"><dl class="glance reveal">' +
      '<div><dt>When</dt><dd><b>' + esc(LA.dateLine(e, st)) + '</b><br><small>' + esc(statusNote) + '</small></dd></div>' +
      '<div><dt>Where</dt><dd>' + esc(e.place) + '<br>' + esc(e.city + ', ' + e.country) + '</dd></div>' +
      '<div><dt>Cost</dt><dd><b>' + esc(LA.priceShort(e)) + '</b><br>' + esc(tickets) + '</dd></div>' +
      '<div><dt>Book a room</dt><dd>' + esc(room) + '</dd></div></dl>' +
      '<div class="actions">' +
      (bk.link ? '<a class="btn btn-primary" href="' + esc(bk.link) + '" target="_blank" rel="noopener">Tickets &amp; info ↗</a>' : '') +
      (s && !s.typical ? '<a class="btn" download="' + e.id + '.ics" href="' + ics(e, s) + '">Add to calendar</a>' : '') +
      '<a class="btn" href="' + maps + '" target="_blank" rel="noopener">Directions ↗</a>' +
      '<button class="btn" type="button" id="share">Share</button><span id="shareNote" role="status" style="font-size:14px;color:var(--muted)"></span>' +
      '</div></div>';

    var prose = '<h2>Why go</h2><p>' + esc(e.why) + '</p>';
    if (e.tradition) prose += '<h2>The story behind it</h2><p>' + esc(e.tradition) + '</p>';
    if (e.day) prose += '<h2>How the day runs</h2><ol class="timeline">' + e.day.map(function (d) { return '<li><b>' + esc(d[0]) + '</b>' + esc(d[1]) + '</li>'; }).join('') + '</ol>';
    if (e.tips) prose += '<h2>Good to know</h2><ul>' + e.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (e.localTip) prose += '<div class="localtip"><p class="kicker">Do it the local way</p><p>' + esc(e.localTip) + '</p></div>';

    var side = '<div class="plan"><h2>Plan &amp; book</h2><dl>' +
      '<div><dt>Tickets</dt><dd>' + esc(tickets) + '</dd></div>' +
      (bk.price ? '<div><dt>Price</dt><dd>' + esc(bk.price) + '</dd></div>' : '') +
      (bk.opens ? '<div><dt>Sales</dt><dd>' + esc(bk.opens) + '</dd></div>' : '') +
      (bk.how ? '<div><dt>How to book</dt><dd>' + esc(bk.how) + '</dd></div>' : '') +
      '<div><dt>Where to stay</dt><dd>' + esc(room) + (e.bookAhead >= 4 ? '; rooms nearby sell out' : '') + '</dd></div>' +
      '</dl>' + (e.source ? '<p class="small">Dates checked against <a href="' + esc(e.source) + '" target="_blank" rel="noopener">this source ↗</a></p>' : '') + '</div>' +
      '<div class="mini-map" id="miniMap" role="img" aria-label="Map showing ' + esc(e.place + ', ' + e.city) + '"></div>';

    html += '<section class="wrap ev-body"><article class="prose">' + prose + '</article><aside class="side">' + side + '</aside></section>';

    var pairs = (e.pairs || []).filter(function (p) { return byId[p.id]; });
    var seen = {}; pairs.forEach(function (p) { seen[p.id] = 1; });
    (e.combine || []).forEach(function (k) { if (byId[k] && !seen[k]) { pairs.push({ id: k }); seen[k] = 1; } });
    if (pairs.length) html += '<section class="section section-paper"><div class="wrap"><div class="section-head"><div><p class="kicker">Extend the trip</p><h2 class="h2">Pair it with</h2></div></div>' +
      '<div class="grid">' + pairs.slice(0, 4).map(function (p) {
        return '<div>' + LA.card(byId[p.id], data, t) + (p.note ? '<p class="pair-note" style="margin-top:8px">' + esc(p.note) + '</p>' : '') + '</div>';
      }).join('') + '</div></div></section>';

    root.innerHTML = html;
    LA.reveal(root);

    if (window.L) {
      var m = L.map('miniMap', { scrollWheelZoom: false, zoomControl: false, attributionControl: true }).setView([e.lat, e.lng], 10);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(m);
      L.marker([e.lat, e.lng], { icon: L.divIcon({ className: '', html: '<div class="pin' + (on ? ' is-on' : '') + '"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }) }).addTo(m);
    }
    document.getElementById('share').addEventListener('click', function () {
      var note = document.getElementById('shareNote');
      if (navigator.share) { navigator.share({ title: e.name, url: location.href }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(function () { note.textContent = 'Link copied'; }, function () { note.textContent = 'Copy the address bar to share'; });
    });
  });
})();
