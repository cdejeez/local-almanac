(function () {
  'use strict';
  var LA = window.LA, esc = LA.esc, t = LA.today();

  Promise.all([LA.load('events'), LA.load('stays')]).then(function (res) {
    var data = res[0], stays = res[1].stays, byId = {};
    data.events.forEach(function (e) { byId[e.id] = e; e._st = LA.status(e, t); });

    document.getElementById('jump').innerHTML = stays.map(function (s) {
      return '<a class="pill" href="#' + s.id + '">' + esc(s.title) + '</a>';
    }).join('');

    document.getElementById('stays').innerHTML = stays.map(function (s) {
      var evs = s.events.map(function (k) { return byId[k]; }).filter(Boolean);
      var lead = evs[0];
      return '<section class="stay" id="' + s.id + '"><div class="wrap">' +
        '<div class="stay-top"><div class="reveal">' +
        '<p class="kicker">' + esc(s.place) + '</p>' +
        '<h2 class="display">' + esc(s.title) + '</h2>' +
        '<p class="stay-meta">' + esc(s.when) + ' · ' + esc(s.length) + '</p>' +
        '<p class="lede">' + esc(s.pitch) + '</p></div>' +
        '<div class="reveal">' + LA.art({ id: s.id, type: lead.type, image: s.image, name: s.title }, { name: false }) +
        (s.image ? '<p class="credit-line">' + esc(s.image.caption || '') + ' · ' + LA.credit(s.image) + '</p>' : '') + '</div></div>' +
        '<div class="stay-cols">' +
        '<div class="reveal"><h3>Where to base yourself</h3><ul class="bases">' + s.base.map(function (b) { return '<li><b>' + esc(b[0]) + '</b>' + esc(b[1]) + '</li>'; }).join('') + '</ul>' +
        '<h3 style="margin-top:28px">How the weeks run</h3><p style="margin:0">' + esc(s.rhythm) + '</p></div>' +
        '<div class="reveal"><h3>Insider tips</h3><ul class="tips">' + s.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="reveal"><h3>On while you’re there</h3><div class="mini-events">' + evs.map(function (e) {
          return '<a href="event.html?id=' + e.id + '"><span>' + esc(e.name) + '</span><small>' + esc(LA.dateLine(e, e._st)) + '</small></a>';
        }).join('') + '</div></div>' +
        '</div></div></section>';
    }).join('');
    LA.reveal();
    if (location.hash) { var el = document.querySelector(location.hash); if (el) el.scrollIntoView(); }
  });
})();
