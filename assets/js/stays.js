(function () {
  'use strict';
  var LA = window.LA, esc = LA.esc, t = LA.today();
  document.getElementById('headTopo').innerHTML = LA.topo('almanac-stays', 96, 40, 18);

  Promise.all([LA.load('events'), LA.load('stays')]).then(function (res) {
    var data = res[0], stays = res[1].stays, byId = {};
    data.events.forEach(function (e) { byId[e.id] = e; e._st = LA.status(e, t); });

    document.getElementById('jump').innerHTML = stays.map(function (s) {
      return '<a href="#' + s.id + '">' + esc(s.title) + ' · ' + esc(s.place.split(',')[0]) + '</a>';
    }).join('');

    document.getElementById('stays').innerHTML = stays.map(function (s) {
      var evs = s.events.map(function (k) { return byId[k]; }).filter(Boolean);
      var lead = evs[0];
      var art = LA.poster({ id: s.id, type: lead.type, image: s.image, name: s.title }, data,
        { tag: '<span class="tag">' + esc(s.length) + '</span>', right: '', title: false }) +
        (s.image ? '<p class="credit-line">' + esc(s.image.caption || '') + ' · ' + LA.credit(s.image) + '</p>' : '');
      return '<section class="stay" id="' + s.id + '"><div class="wrap">' +
        '<div class="stay-top"><div class="reveal">' +
        '<p class="kicker">' + esc(s.place) + '</p>' +
        '<h2 class="display" style="margin-top:12px;--len:' + LA.longest(s.title) + '">' + esc(s.title) + '</h2>' +
        '<div class="stay-meta"><span class="tag tag-solid">' + esc(s.when) + '</span><span class="tag">' + esc(s.length) + '</span><span class="tag">' + evs.length + (evs.length === 1 ? ' event' : ' events') + '</span></div>' +
        '<p class="lede" style="max-width:52ch">' + esc(s.pitch) + '</p></div>' +
        '<div class="reveal">' + art + '</div></div>' +
        '<div class="stay-cols">' +
        '<div class="reveal"><h3>Base yourself in</h3><ul class="bases">' + s.base.map(function (b) { return '<li><b>' + esc(b[0]) + '</b>' + esc(b[1]) + '</li>'; }).join('') + '</ul>' +
        '<h3 style="margin-top:32px">How the weeks run</h3><p style="margin:0">' + esc(s.rhythm) + '</p></div>' +
        '<div class="reveal"><h3>Insider tips</h3><ol class="tips">' + s.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>' +
        '<div class="reveal"><h3>What’s on while you’re there</h3><div class="mini-events">' + evs.map(function (e) {
          return '<a href="event.html?id=' + e.id + '"><span>' + esc(e.name) + '</span><small>' + esc(LA.dateLine(e, e._st)) + '</small></a>';
        }).join('') + '</div></div>' +
        '</div></div></section>';
    }).join('');
    LA.reveal();
    if (location.hash) { var el = document.querySelector(location.hash); if (el) el.scrollIntoView(); }
  });
})();
