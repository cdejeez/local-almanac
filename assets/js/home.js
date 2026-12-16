(function () {
  'use strict';
  var LA = window.LA, $ = function (id) { return document.getElementById(id); };
  var t = LA.today();

  $('heroDate').textContent = 'Today · ' + ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][t.getDay()] + ' ' + LA.fmtDay(t, true) + ' · what’s on, and what’s next';

  Promise.all([LA.load('events'), LA.load('stays')]).then(function (res) {
    var data = res[0], stays = res[1].stays, evs = data.events;
    var byId = {}; evs.forEach(function (e) { byId[e.id] = e; e._st = LA.status(e, t); });

    /* finder options */
    var countries = Array.from(new Set(evs.map(function (e) { return e.country; }))).sort();
    $('fWhere').insertAdjacentHTML('beforeend', countries.map(function (c) { return '<option>' + LA.esc(c) + '</option>'; }).join(''));
    $('fWhat').insertAdjacentHTML('beforeend', Object.keys(data.types).map(function (k) { return '<option value="' + k + '">' + LA.esc(data.types[k]) + '</option>'; }).join(''));
    for (var m = 0; m < 12; m++) $('fWhen').insertAdjacentHTML('beforeend', '<option value="m' + (m + 1) + '">' + LA.MONTHS[m] + '</option>');
    $('fWhen').closest('form').addEventListener('submit', function (e) {
      var w = $('fWhen').value;
      if (w.charAt(0) === 'm') { e.preventDefault(); var p = new URLSearchParams(new FormData(e.target)); p.set('when', 'months'); p.set('m', w.slice(1)); location.href = 'explore.html?' + p; }
    });

    /* on now */
    var now = evs.filter(function (e) { return e._st.state === 'on' || e._st.state === 'usual'; })
      .sort(function (a, b) { return (a._st.state === 'on' ? 0 : 1) - (b._st.state === 'on' ? 0 : 1) || a._st.span.end - b._st.span.end; });
    $('nowCount').textContent = now.length;
    $('nowRail').innerHTML = now.length ? now.map(function (e) { return LA.card(e, data, t); }).join('') :
      '<p class="lede">Nothing on our list is happening today. The next few are just below.</p>';

    /* ticker */
    var tick = (now.length ? now : evs.filter(function (e) { return e._st.state === 'soon'; })).slice(0, 10).map(function (e) {
      var end = e._st.span ? e._st.span.end : null;
      return '<a href="event.html?id=' + e.id + '">' + LA.esc(e.name) + ' <small>' + LA.esc(e.city) + (end && e._st.days === 0 ? ' · until ' + LA.fmtDay(end) : '') + '</small></a>';
    }).join('');
    $('ticker').innerHTML = '<div class="ticker-track">' + tick + tick + '</div>';

    /* coming up: next 8 weeks, not already on */
    var limit = LA.addDays(t, 56);
    var soon = evs.filter(function (e) { var s = e._st; return s.span && s.days > 0 && s.span.start <= limit; })
      .sort(function (a, b) { return a._st.span.start - b._st.span.start; });
    if (soon.length < 4) soon = evs.filter(function (e) { return e._st.span && e._st.days > 0; }).sort(function (a, b) { return a._st.span.start - b._st.span.start; }).slice(0, 8);
    $('soonRail').innerHTML = soon.map(function (e) { return LA.card(e, data, t); }).join('');

    /* months board */
    var cur = t.getMonth() + 1;
    $('months').innerHTML = LA.MONTHS.map(function (name, i) {
      var list = evs.filter(function (e) { return e.months.indexOf(i + 1) > -1; });
      var locals = list.filter(function (e) { return e.who === 'locals'; });
      var show = (locals.length ? locals : list).slice(0, 3);
      return '<a class="month reveal' + (i + 1 === cur ? ' is-now' : '') + '" href="explore.html?when=months&m=' + (i + 1) + '">' +
        '<span class="month-count">' + list.length + (list.length === 1 ? ' event' : ' events') + (i + 1 === cur ? ' · this month' : '') + '</span>' +
        '<span class="month-name">' + LA.MON[i] + '</span>' +
        '<ul>' + show.map(function (e) { return '<li>' + LA.esc(e.name) + '</li>'; }).join('') + '</ul></a>';
    }).join('');

    /* two-stop trips, soonest first */
    var routes = (data.routes || []).map(function (r) {
      var stops = r.stops.map(function (k) { return byId[k]; }).filter(Boolean);
      var first = stops.reduce(function (m, e) { return e._st.span && (!m || e._st.span.start < m) ? e._st.span.start : m; }, null);
      return { r: r, stops: stops, first: first };
    }).sort(function (a, b) { return (a.first || 9e15) - (b.first || 9e15); });
    $('routes').innerHTML = routes.map(function (x) {
      var thumbs = x.stops.slice(0, 3).map(function (e) { return LA.poster(e, data, { title: false, right: '' }); }).join('');
      return '<article class="route reveal"><div class="route-thumbs">' + thumbs + '</div>' +
        '<div><div class="route-when">' + LA.esc(x.r.when) + '</div><h3>' + LA.esc(x.r.title) + '</h3></div>' +
        '<ol class="route-stops">' + x.stops.map(function (e) {
          return '<li><a href="event.html?id=' + e.id + '">' + LA.esc(e.name) + '</a><small>' + LA.esc(e.city + ' · ' + LA.dateLine(e, e._st)) + '</small></li>';
        }).join('') + '</ol><p>' + LA.esc(x.r.note) + '</p></article>';
    }).join('');

    /* the local way */
    var famous = evs.filter(function (e) { return e.who === 'both' && e.localTip; })
      .sort(function (a, b) { return (a._st.span ? a._st.span.start : 9e15) - (b._st.span ? b._st.span.start : 9e15); }).slice(0, 6);
    $('localway').innerHTML = famous.map(function (e) {
      return '<li class="reveal"><span class="kicker" style="color:var(--signal)">' + LA.esc(e.city) + '<br>' + LA.esc(LA.MON[e.months[0] - 1]) + '</span>' +
        '<div><h3><a href="event.html?id=' + e.id + '">' + LA.esc(e.name) + '</a></h3><p>' + LA.esc(e.localTip) + '</p></div></li>';
    }).join('');

    /* stays teaser: the next three to come round */
    var order = function (s) { var e = byId[s.events[0]]; return e && e._st.span ? e._st.span.start : 9e15; };
    $('staysTeaser').innerHTML = stays.slice().sort(function (a, b) { return order(a) - order(b); }).slice(0, 3).map(function (s) {
      var e = byId[s.events[0]];
      return '<a class="stay-card reveal" href="stays.html#' + s.id + '">' + LA.poster({ id: s.id, type: e.type, image: s.image, name: s.title }, data, { tag: '<span class="tag">' + LA.esc(s.length) + '</span>', right: '', title: false }) +
        '<div class="card-body"><span class="kicker">' + LA.esc(s.place) + ' · ' + LA.esc(s.when) + '</span><h3>' + LA.esc(s.title) + '</h3><p class="card-why">' + LA.esc(s.pitch) + '</p></div></a>';
    }).join('');

    $('updated').textContent = 'Last updated ' + LA.fmtDay(LA.parse(data.updated), true) + '.';
    LA.reveal();
  });

  /* rail buttons */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rail]'); if (!b) return;
    var r = $(b.getAttribute('data-rail')); r.scrollBy({ left: +b.getAttribute('data-dir') * r.clientWidth * 0.8, behavior: 'smooth' });
  });

  /* letter: no mailing service connected yet */
  $('letterForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('email').value.trim();
    $('letterNote').textContent = /.+@.+\..+/.test(v) ? 'Sign-ups aren’t open just yet, so nothing was saved. Check back soon.' : 'That email doesn’t look quite right.';
  });
})();
