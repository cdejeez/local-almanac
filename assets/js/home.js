(function () {
  'use strict';
  var LA = window.LA, esc = LA.esc, $ = function (id) { return document.getElementById(id); };
  var t = LA.today();

  /* month picker: now + the next 12 months */
  var pills = '<a class="pill is-now" href="explore.html?when=now"><span class="live-dot" style="background:#fff"></span>Right now</a>';
  for (var i = 0; i < 12; i++) {
    var m = (t.getMonth() + i) % 12;
    pills += '<a class="pill" href="explore.html?when=months&amp;m=' + (m + 1) + '">' + LA.MONTHS[m] + '</a>';
  }
  $('pick').innerHTML = pills;

  Promise.all([LA.load('events'), LA.load('stays')]).then(function (res) {
    var data = res[0], stays = res[1].stays, evs = data.events, byId = {};
    evs.forEach(function (e) { byId[e.id] = e; e._st = LA.status(e, t); });

    /* on now, or coming up if nothing is on */
    var now = evs.filter(function (e) { return e._st.state === 'on' || e._st.state === 'usual'; })
      .sort(function (a, b) { return (a._st.state === 'on' ? 0 : 1) - (b._st.state === 'on' ? 0 : 1) || a._st.span.end - b._st.span.end; });
    var list = now;
    if (!now.length) {
      list = evs.filter(function (e) { return e._st.span && e._st.days > 0; }).sort(function (a, b) { return a._st.span.start - b._st.span.start; });
      $('nowKicker').textContent = 'Nothing on today'; $('nowTitle').textContent = 'Coming up next';
      $('nowMore').href = 'explore.html?when=30d';
    } else {
      $('nowMore').innerHTML = 'See all ' + now.length + ' <span class="arrow" aria-hidden="true">→</span>';
    }
    $('nowGrid').innerHTML = list.slice(0, 4).map(function (e) { return LA.card(e, data, t); }).join('');

    /* the insider collection */
    var c = (data.collections || [])[0];
    if (c) {
      var items = c.events.map(function (k) { return byId[k]; }).filter(Boolean)
        .sort(function (a, b) { return (a._st.span ? a._st.span.start : 9e15) - (b._st.span ? b._st.span.start : 9e15); });
      $('feature').innerHTML = '<div class="reveal"><p class="kicker">' + esc(c.kicker) + '</p><h2 class="h2">' + esc(c.title) + '</h2>' +
        '<p class="lede">' + esc(c.intro) + '</p><p style="margin-top:24px"><a class="more" href="explore.html?insider=1">All insider picks <span class="arrow" aria-hidden="true">→</span></a></p></div>' +
        '<ul class="feature-list reveal">' + items.map(function (e) {
          var s = e._st.span;
          return '<li><a href="event.html?id=' + e.id + '"><span class="d">' + (s ? LA.fmtDay(s.start) : '') + '</span>' +
            '<span class="n">' + esc(e.name) + '<small>' + esc(e.localName + ' · ' + e.place) + '</small></span>' +
            '<span class="p">' + esc(LA.priceShort(e)) + '</span></a></li>';
        }).join('') + '</ul>';
    }

    /* trips: soonest three, the rest on request */
    var trips = (data.routes || []).map(function (r) {
      var stops = r.stops.map(function (k) { return byId[k]; }).filter(Boolean);
      var first = stops.reduce(function (m, e) { return e._st.span && (!m || e._st.span.start < m) ? e._st.span.start : m; }, null);
      return { r: r, stops: stops, first: first };
    }).sort(function (a, b) { return (a.first || 9e15) - (b.first || 9e15); });
    function tripHTML(x) {
      return '<article class="trip reveal"><div><div class="trip-when">' + esc(x.r.when) + '</div><h3>' + esc(x.r.title) + '</h3></div>' +
        '<ol class="stops">' + x.stops.map(function (e) {
          return '<li><a href="event.html?id=' + e.id + '">' + esc(e.name) + '</a><small>' + esc(e.city + ' · ' + LA.dateLine(e, e._st)) + '</small></li>';
        }).join('') + '</ol><p>' + esc(x.r.note) + '</p></article>';
    }
    $('trips').innerHTML = trips.slice(0, 3).map(tripHTML).join('');
    if (trips.length <= 3) $('allTrips').hidden = true;
    $('allTrips').addEventListener('click', function () {
      $('trips').innerHTML = trips.map(tripHTML).join(''); this.hidden = true; LA.reveal($('trips'));
    });

    /* stays: the next three to come round */
    var order = function (s) { var e = byId[s.events[0]]; return e && e._st.span ? e._st.span.start : 9e15; };
    $('stays').innerHTML = stays.slice().sort(function (a, b) { return order(a) - order(b); }).slice(0, 3).map(function (s) {
      var e = byId[s.events[0]];
      return '<a class="stay-card reveal" href="stays.html#' + s.id + '">' + LA.art({ id: s.id, type: e.type, image: s.image, name: s.title }, { name: false }) +
        '<div><p class="card-when">' + esc(s.when) + ' · ' + esc(s.length) + '</p><h3>' + esc(s.title) + '</h3><p>' + esc(s.place) + '</p></div></a>';
    }).join('');

    $('updated').textContent = 'Updated ' + LA.fmtDay(LA.parse(data.updated), true);
    LA.reveal();
  });

  $('letterForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('email').value.trim();
    $('letterNote').textContent = /.+@.+\..+/.test(v) ? 'Sign-ups aren’t open just yet, so nothing was saved. Check back soon.' : 'That email doesn’t look quite right.';
  });
})();
