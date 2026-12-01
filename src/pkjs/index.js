var Clay = require('@rebble/clay');
var clayConfig = require('./config.json');
var configI18n = require('./config_i18n');
var keys = require('message_keys');
var u = require('./plugin_util');
var complications = require('./complications');
var music = require('./music');
var hasPluginApi = u.hasPluginApi, queueSend = u.queueSend, readingText = u.readingText;

// Language indices, matching LANG_* in config.h. LANG_AUTO (255) is not
// listed: it is simply anything outside this range, which is how settingsLang()
// treats a missing value too.
var LANG_EN = 0, LANG_NL = 1, LANG_FR = 2, LANG_DE = 3, LANG_ES = 4;

// Maps a locale tag ("nl-BE", "fr_FR") to a language index, in the same order
// as detect_locale_lang() on the watch. English is the fallback.
function langFromLocale(locale) {
  var p = String(locale || '').slice(0, 2).toLowerCase();
  if (p === 'nl') return LANG_NL;
  if (p === 'fr') return LANG_FR;
  if (p === 'de') return LANG_DE;
  if (p === 'es') return LANG_ES;
  return LANG_EN;
}

// The settings page follows the language the user picked for the watch. On
// LANG_AUTO the watch reads its own locale, which the phone cannot see, so the
// page uses the phone's locale instead — the closest thing available, and in
// practice the same language.
function settingsLang() {
  var v = parseInt(localStorage.getItem('LANG'), 10);
  if (v >= LANG_EN && v <= LANG_ES) { return v; }
  // LANG_AUTO, or a first run with nothing stored.
  return langFromLocale(navigator.language || navigator.userLanguage);
}

// The distance goal has two fields — kilometres and miles — and only the one
// matching the unit setting is shown. Clay cannot relabel a field at runtime,
// and the page has no way to know what "Automatic" will resolve to on the
// watch, so Automatic shows the kilometre field.
//
// This runs inside the settings webview rather than here: Clay serialises the
// function across, so it must not close over anything in this file.
function customClay() {
  var page = this;

  page.on(page.EVENTS.AFTER_BUILD, function () {
    var unit = page.getItemByMessageKey('DIST_UNIT');
    var km = page.getItemByMessageKey('GOAL_DIST_KM');
    var mi = page.getItemByMessageKey('GOAL_DIST_MI');
    if (!unit || !km || !mi) { return; }

    function sync() {
      if (String(unit.get()) === '1') {   // DIST_MILES
        km.hide();
        mi.show();
      } else {
        mi.hide();
        km.show();
      }
    }

    unit.on('change', sync);
    sync();
  });

  // The card's tiles only matter with the tile card chosen for a tap.
  page.on(page.EVENTS.AFTER_BUILD, function () {
    var tap = page.getItemByMessageKey('TAP_MODE');
    if (!tap) { return; }
    var items = ['CARD_MUSIC', 'CARD_TILE_1', 'CARD_TILE_2', 'CARD_TILE_3', 'CARD_TILE_4',
                 'CARD_TILE_5'].map(function (k) { return page.getItemByMessageKey(k); });
    // Revealing the bars' icon and value does nothing there: the face is a
    // single strip under the tile card.
    var bars = page.getItemByMessageKey('TAP_BARS');
    function sync() {
      var on = String(tap.get()) === '4';   // TAP_CARD
      items.forEach(function (it) { if (it) { if (on) { it.show(); } else { it.hide(); } } });
      if (bars) { if (on) { bars.hide(); } else { bars.show(); } }
    }
    tap.on('change', sync);
    sync();
  });

  // A live preview of the face at the top of the page, kept in view while
  // scrolling (compact; a tap enlarges it). It redraws on every change, before
  // anything is saved. An approximation drawn on a canvas -- the page may
  // load nothing from the network, so no Rajdhani -- but with the watch's own
  // colours, proportions and layouts (mirrors apply_layout and the clock_draw_*
  // functions in demi.c). Readings are made-up examples.
  page.on(page.EVENTS.AFTER_BUILD, function () {
    var info = (page.meta && page.meta.activeWatchInfo) || {};
    var platform = info.platform || 'emery';
    var SIZES = { emery: [200, 228], gabbro: [260, 260], flint: [144, 168] };
    var size = SIZES[platform] || SIZES.emery;
    var W = size[0], H = size[1];
    var round = platform === 'gabbro';
    var bw = platform === 'flint';
    var DAYS = [['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], ['ZO', 'MA', 'DI', 'WO', 'DO', 'VR', 'ZA'],
                ['DI', 'LU', 'MA', 'ME', 'JE', 'VE', 'SA'], ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'],
                ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA']];

    // Fixed rather than sticky: the page's body is only a screen tall, so a
    // sticky element would leave with it. A spacer keeps the first section
    // from starting underneath.
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:100;display:flex;' +
      'justify-content:center;padding:8px 0;background-color:#333;cursor:pointer;' +
      'box-shadow:0 2px 6px rgba(0,0,0,0.5)';
    var spacer = document.createElement('div');
    var canvas = document.createElement('canvas');
    var ratio = window.devicePixelRatio || 1;
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    canvas.style.borderRadius = round ? '50%' : '8px';
    canvas.style.boxShadow = '0 0 0 3px #111';
    var big = false;
    function scale() {
      var f = big ? Math.min(1.4, (window.innerWidth - 32) / W) : 0.55;
      canvas.style.width = Math.round(W * f) + 'px';
      canvas.style.height = Math.round(H * f) + 'px';
      spacer.style.height = (Math.round(H * f) + 16) + 'px';
    }
    wrap.appendChild(canvas);
    wrap.addEventListener('click', function () { big = !big; scale(); });

    // A button beside the face switches the preview to the shake's card (for
    // the two card settings), named with the page's own word for it.
    var showCard = false;
    var cardBtn = document.createElement('div');
    cardBtn.style.cssText = 'position:absolute;right:12px;bottom:10px;padding:6px 10px;' +
      'border-radius:14px;background:#555;color:#fff;font:600 13px sans-serif;display:none';
    function cardWord() {
      var tap = page.getItemByMessageKey('TAP_MODE');
      var opts = (tap && tap.config && tap.config.options) || [];
      for (var i = 0; i < opts.length; i++) {
        if (String(opts[i].value) === '4') return String(opts[i].label).split(' ')[0];
      }
      return 'Card';
    }
    cardBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      showCard = !showCard;
      draw();
    });
    wrap.appendChild(cardBtn);
    document.body.insertBefore(spacer, document.body.firstChild);
    document.body.insertBefore(wrap, document.body.firstChild);
    scale();

    function val(key, fallback) {
      var it = page.getItemByMessageKey(key);
      if (!it) return fallback;
      var v = it.get();
      return (v === undefined || v === null || v === '') ? fallback : v;
    }
    function num(key, fallback) { var n = parseInt(val(key, fallback), 10); return isNaN(n) ? fallback : n; }
    function colour(key, fallback) {
      var v = val(key, fallback);
      if (typeof v === 'string') v = parseInt(v.replace('#', ''), 16);
      return isNaN(v) ? fallback : v;
    }

    // Pebble colours: 2 bits per channel.
    function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
    function q(c) { return [(c >> 16 & 255), (c >> 8 & 255), (c & 255)].map(function (x) { return Math.round(x / 85); }); }
    function fromQ(a) { return hex((a[0] * 85 << 16) | (a[1] * 85 << 8) | (a[2] * 85)); }

    function draw() {
      var light = num('THEME', 0) === 1;
      var bg = light ? '#ffffff' : '#000000';
      var fg = light ? '#000000' : '#ffffff';
      var fg2 = bw ? fg : (light ? '#555555' : '#aaaaaa');
      var track = light ? '#aaaaaa' : '#555555';
      // themed_accent: a too-bright accent darkens a step on white.
      function themed(c) {
        if (bw) return fg;
        var a = q(c);
        if (light && a[0] + 2 * a[1] + a[2] > 6) {
          if (a[0] === a[1] && a[1] === a[2]) return '#555555';
          a = a.map(function (x) { return x > 0 ? x - 1 : 0; });
        }
        return fromQ(a);
      }
      var accent = themed(colour('ACCENT_COLOR', 0x00ff7f));
      var accent2 = val('ACCENT_2_ENABLE', false) ? themed(colour('ACCENT_COLOR_2', 0x00ffff)) : accent;
      var scheme = num('CLOCK_SCHEME', 2);
      var SCHEMES = [[fg, track], [fg, fg], [fg, fg2], [fg2, fg], [accent, fg], [fg, accent],
                     [accent, track], [accent, fg2]];
      var hc = bw ? fg : (SCHEMES[scheme] || SCHEMES[2])[0];
      var mc = bw ? fg : (SCHEMES[scheme] || SCHEMES[2])[1];
      var layout = num('LAYOUT_MODE', 0);
      var infoMode = num('PROGRESS_INFO', 2);
      var swap = !!val('PROGRESS_SWAP', false);

      var now = new Date();
      var h = now.getHours();
      if (!val('CLOCK_24H', true)) h = h % 12 || 12;
      var hours = String(h), minutes = ('0' + now.getMinutes()).slice(-2);

      var g = canvas.getContext('2d');
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);

      // The face's area (round: inset off the bezel), clock above a widget row.
      var X = 0, Y = 0, FW = W, FH = H;
      if (round) { X = 16; Y = 24; FW = W - 32; FH = H - 48; }
      var songCard = showCard && num('TAP_MODE', 0) === 3;
      if (songCard) FH -= 76;   // the song card's room, as the face gives it up
      var bottomH = Math.floor(FH * 17 / 100);
      var clockH = FH - bottomH;

      function digits(text, cx, cy, em, colour2, bold) {
        g.fillStyle = colour2;
        g.font = (bold ? '700 ' : '300 ') + em + 'px sans-serif-condensed, "Roboto Condensed", "Arial Narrow", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillText(text, cx, cy + em * 0.36);   // cap middle on cy
      }
      function fitEm(text, em, maxW, bold) {
        g.font = (bold ? '700 ' : '300 ') + em + 'px sans-serif-condensed, "Roboto Condensed", "Arial Narrow", sans-serif';
        var w = g.measureText('00').width;
        return w > maxW ? Math.floor(em * maxW / w) : em;
      }
      function rrect(x, y, w, hh, r, colour2) {
        if (w <= 0 || hh <= 0) return;
        g.fillStyle = colour2;
        g.beginPath();
        r = Math.min(r, w / 2, hh / 2);
        g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r);
        g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill();
      }
      function smallText(text, x, y, colour2, align) {
        g.fillStyle = colour2;
        g.font = '700 17px sans-serif-condensed, "Roboto Condensed", "Arial Narrow", sans-serif';
        g.textAlign = align || 'left';
        g.textBaseline = 'middle';
        g.fillText(text, x, y);
        return g.measureText(text).width;
      }
      function gauge(x, cy, colour2) {   // stands in for the metric's icon
        g.strokeStyle = colour2; g.lineWidth = 2;
        g.beginPath(); g.arc(x + 9, cy, 7, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(x + 9, cy); g.lineTo(x + 13, cy - 4); g.stroke();
      }
      function hbar(x, y, w, hh, pct, colour2, sample) {
        var side = infoMode === 2 ? 48 : infoMode === 1 ? 32 : 20;
        var cy = y + hh / 2, tx = x + side, tw = w - 2 * side;
        rrect(tx, cy - 3, tw, 6, 3, track);
        var fw = tw * pct / 100;
        rrect(swap ? tx + tw - fw : tx, cy - 3, fw, 6, 3, colour2);
        if (infoMode >= 1) gauge(swap ? x + w - 22 : x + 4, cy, colour2);
        if (infoMode === 2) smallText(sample, swap ? x + 4 : x + w - 4, cy, colour2, swap ? 'left' : 'right');
      }
      function vbar(cx, y, hh, pct, colour2) {
        var side = infoMode === 2 ? 34 : infoMode === 1 ? 30 : 20;
        var th = hh - 2 * side;
        rrect(cx - 3, y + side, 6, th, 3, track);
        var fh = th * pct / 100;
        rrect(cx - 3, swap ? y + side + th - fh : y + side, 6, fh, 3, colour2);
        if (infoMode >= 1) gauge(cx - 9, swap ? y + hh - 16 : y + 14, colour2);
      }

      var tapMode = num('TAP_MODE', 0);
      var hasCard = tapMode === 3 || tapMode === 4;
      cardBtn.style.display = hasCard ? 'block' : 'none';
      cardBtn.textContent = showCard && hasCard ? 'Demi' : cardWord();
      if (showCard && tapMode === 4) { tileCard(); return; }

      if (layout === 1) {
        var bl = FW / 2 - 3, br = FW / 2 + 3;
        var em1 = fitEm('00', Math.floor(clockH * 0.4), bl - 16, true);
        digits(hours, X + bl / 2, Y + clockH / 2, em1, hc, true);
        digits(minutes, X + (br + FW) / 2, Y + clockH / 2, em1, mc, false);
        vbar(X + FW / 2, Y, clockH, 64, accent);
      } else if (layout === 2) {
        var em2 = fitEm('00', Math.floor(clockH * 0.5), FW / 2 - 16, true);
        digits(hours, X + FW / 4, Y + clockH / 2, em2, hc, true);
        digits(minutes, X + FW - FW / 4, Y + clockH / 2, em2, mc, false);
        hbar(X, Y + clockH * 0.25 - 14, FW, 28, 64, accent, '6.4k');
        hbar(X, Y + clockH * 0.75 - 14, FW, 28, 82, accent2, '82%');
      } else {
        digits(hours, X + FW / 2, Y + clockH * 0.21, Math.floor(clockH * 0.54), hc, true);
        digits(minutes, X + FW / 2, Y + clockH * 0.77, Math.floor(clockH * 0.49), mc, false);
        hbar(X, Y + clockH * 0.5 - 14, FW, 28, 64, accent, '6.4k');
      }

      // The widget row: a divider, then left / middle / right.
      var by = Y + FH - bottomH, cy = by + bottomH / 2;
      var rx0 = X, rx1 = X + FW;
      if (round) { var dy = H / 2 - cy, half = Math.sqrt(Math.max(0, 130 * 130 - dy * dy)) - 6; rx0 = W / 2 - half; rx1 = W / 2 + half; }
      g.fillStyle = track;
      g.fillRect(rx0, by, rx1 - rx0, 1);
      var lang = num('LANGUAGE', 255);
      if (!(lang >= 0 && lang < 5)) lang = 1;
      function widget(type, x, align, measure) {
        // Returns the width; draws only when measure is false.
        var w = 0, t;
        function txt(s, colour2) {
          g.font = '700 17px sans-serif-condensed, "Roboto Condensed", "Arial Narrow", sans-serif';
          var tw = g.measureText(s).width;
          if (!measure) smallText(s, align === 'right' ? x - tw : x + w, cy, colour2 || fg2);
          w += tw;
        }
        function box(colour2, label) {
          if (!measure) {
            var bx = align === 'right' ? x - 20 : x + w;
            g.strokeStyle = colour2; g.lineWidth = 2;
            g.strokeRect(bx + 1, cy - 8, 18, 16);
            g.fillStyle = colour2; g.font = '700 11px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(label, bx + 10, cy + 1);
          }
          w += 20;
        }
        function batt() {   // outline, nub and an 82% fill, as the watch draws it
          if (!measure) {
            var bx = align === 'right' ? x - 24 : x + w;
            g.strokeStyle = fg2; g.lineWidth = 1.5;
            g.strokeRect(bx + 0.75, cy - 5.25, 21, 10.5);
            g.fillStyle = fg2; g.fillRect(bx + 22, cy - 3, 2, 6);
            g.fillStyle = accent; g.fillRect(bx + 2.5, cy - 3.5, 17 * 0.82, 7);
          }
          w += 24;
        }
        function dot(colour2) {
          if (!measure) { g.fillStyle = colour2; g.beginPath(); g.arc((align === 'right' ? x - 9 : x + w + 9), cy, 6, 0, Math.PI * 2); g.fill(); }
          w += 20;
        }
        if (align === 'right') {   // drawn right to left: last part first
          if (type === 1) { box(accent, String(now.getDate())); x -= 25; txt(DAYS[lang][now.getDay()]); }
          else if (type === 2) { txt('18°'); x -= g.measureText('18°').width + 1; dot(bw ? fg : (light ? '#0055aa' : '#55aaff')); }
          else if (type === 3) { if (val('BATTERY_PCT', true)) { txt('82%'); x -= g.measureText('82%').width + 3; } batt(); }
          else if (type === 4) { txt('72'); x -= g.measureText('72').width + 1; dot(bw ? fg : '#ff0000'); }
          else if (type === 5) { txt('17:02'); x -= g.measureText('17:02').width + 1; dot(bw ? fg : '#ffaa00'); }
          else if (type === 6) { txt('07:00'); x -= g.measureText('07:00').width + 1; dot(accent); }
          else if (type >= 7) txt(['1:42', '43%', '13:00', '7.4k', '-'][type - 7] || '-');
          return w;
        }
        if (type === 1) { txt(DAYS[lang][now.getDay()]); w += 5; box(accent, String(now.getDate())); }
        else if (type === 2) { dot(bw ? fg : (light ? '#0055aa' : '#55aaff')); w += 1; txt('18°'); }
        else if (type === 3) { batt(); if (val('BATTERY_PCT', true)) { w += 3; txt('82%'); } }
        else if (type === 4) { dot(bw ? fg : '#ff0000'); w += 1; txt('72'); }
        else if (type === 5) { dot(bw ? fg : '#ffaa00'); w += 1; txt('17:02'); }
        else if (type === 6) { dot(accent); w += 1; txt('07:00'); }
        else if (type >= 7) txt(['1:42', '43%', '13:00', '7.4k', '-'][type - 7] || '-');
        return w;
      }
      var left = num('WIDGET_LEFT', 1), mid = num('WIDGET_MID', 0), right = num('WIDGET_RIGHT', 2);
      var lw = left ? widget(left, rx0 + 4, 'left', false) : 0;
      var rw = right ? widget(right, rx1 - 4, 'right', true) : 0;
      if (right && rx1 - 4 - rw >= rx0 + 4 + lw + 6) widget(right, rx1 - 4, 'right', false);
      if (mid) {
        var mw = widget(mid, 0, 'left', true);
        var mx = (rx0 + rx1 - mw) / 2;
        if (mx >= rx0 + 4 + lw + 6 && mx + mw <= rx1 - 4 - rw - 6) widget(mid, mx, 'left', false);
      }
      if (songCard) {
        var sTop = Y + FH;
        g.fillStyle = bg; g.fillRect(0, sTop, W, 76);
        g.fillStyle = accent; g.fillRect(0, sTop, W, 2);
        song(0, sTop + 2, W, 74, 56);
      }

      // ---- the shake's cards (mirrors card_update_proc and draw_tall_tile) ----

      // A made-up cover and song, as on the watch: art left, title, artist.
      function song(x, y, w, hh, art) {
        var mid2 = y + hh / 2;
        var tx = x + 8, align = 'left';
        if (round) {
          tx = W / 2; align = 'center';
        } else if (!bw) {
          var a = Math.min(art, hh - 6), ay = mid2 - a / 2;
          var grad = g.createLinearGradient(0, ay, 0, ay + a);
          grad.addColorStop(0, '#ff5555'); grad.addColorStop(1, '#2a1060');
          g.fillStyle = grad; g.fillRect(x + 8, ay, a, a);
          g.fillStyle = '#ffdd55'; g.beginPath(); g.arc(x + 8 + a / 2, ay + a * 0.47, a * 0.21, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#000'; g.beginPath(); g.moveTo(x + 8, ay + a); g.lineTo(x + 8 + a * 0.3, ay + a * 0.7);
          g.lineTo(x + 8 + a * 0.6, ay + a); g.fill();
          tx = x + 8 + a + 8;
        }
        g.textAlign = align; g.textBaseline = 'middle';
        g.fillStyle = fg; g.font = '700 17px sans-serif';
        g.fillText('Golden Hour Drive', tx, mid2 - 9, round ? w - 40 : x + w - tx - 6);
        g.fillStyle = accent; g.font = '700 13px sans-serif';
        g.fillText('The Night Owls', tx, mid2 + 10, round ? w - 40 : x + w - tx - 6);
      }

      // What a tile shows: its label from the page's own option names (with a
      // complication's name, "Complication 1 (Kimai: Elapsed)" -> "Elapsed"),
      // and an example value.
      function tileLabel(type) {
        var it = page.getItemByMessageKey('CARD_TILE_1');
        var opts = (it && it.config && it.config.options) || [];
        for (var i = 0; i < opts.length; i++) {
          if (String(opts[i].value) === String(type)) {
            var l = String(opts[i].label), m = /\(([^)]*)\)/.exec(l);
            if (m) { var parts = m[1].split(': '); return parts[parts.length - 1]; }
            return l;
          }
        }
        return '';
      }
      function tileIcon(type, cx, cy) {
        if (type === 3) {   // the battery, filled to its level
          g.strokeStyle = fg2; g.lineWidth = 1.5; g.strokeRect(cx - 11.25, cy - 5.25, 21, 10.5);
          g.fillStyle = fg2; g.fillRect(cx + 10, cy - 3, 2, 6);
          g.fillStyle = accent; g.fillRect(cx - 9.5, cy - 3.5, 17 * 0.82, 7);
          return;
        }
        var colours = { 2: bw ? fg : (light ? '#0055aa' : '#55aaff'), 4: bw ? fg : '#ff0000',
                        5: bw ? fg : '#ffaa00', 6: accent };
        if (type === 1) return;
        g.strokeStyle = colours[type] || accent; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.stroke();
        if (type >= 7) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 5); g.moveTo(cx, cy); g.lineTo(cx + 4, cy); g.stroke(); }
      }
      function tile(type, x0, x1, ry, rh) {
        // Here, not beside the other helpers: the tile card is drawn before
        // the rest of draw() has run, so a var further down is still unset.
        var SAMPLE = { 1: null, 2: '18°', 3: '82%', 4: '72', 5: '17:02', 6: '07:00',
                       7: '1:42', 8: '43%', 9: '13:00', 10: '7.4k', 11: '5°' };
        var lg = num('LANGUAGE', 255);
        if (!(lg >= 0 && lg < 5)) lg = 1;
        var value = SAMPLE[type] || (type === 1 ? DAYS[lg][now.getDay()] + ' ' + now.getDate() : '-');
        var label = tileLabel(type);
        var tw = x1 - x0;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        if (rh >= 70) {
          var mid2 = ry + rh / 2, size = 26;
          for (; size > 15; size -= 4) { g.font = '700 ' + size + 'px sans-serif-condensed, sans-serif'; if (g.measureText(value).width <= tw - 2) break; }
          if (mid2 - 24 - 10 >= ry) tileIcon(type, (x0 + x1) / 2, mid2 - 24);
          g.fillStyle = fg; g.fillText(value, (x0 + x1) / 2, mid2 + 1, tw - 2);
          g.fillStyle = fg2; g.font = '700 12px sans-serif';
          g.fillText(label, (x0 + x1) / 2, ry + rh - 13, tw - 4);
        } else {
          g.font = '700 16px sans-serif-condensed, sans-serif';
          g.fillStyle = fg2; g.fillText(value, (x0 + x1) / 2, ry + 15, tw - 2);
          g.font = '700 11px sans-serif';
          g.fillText(label, (x0 + x1) / 2, ry + rh - 10, tw - 4);
        }
      }
      function tileRow(types, ry, rh) {
        var on = types.filter(function (t) { return t; });
        if (!on.length) return;
        var x0r = 0, wr = W;
        if (round) {
          var dyr = Math.max(Math.abs(H / 2 - ry), Math.abs(H / 2 - (ry + rh)));
          var half2 = Math.sqrt(Math.max(0, 130 * 130 - dyr * dyr)) - 6;
          x0r = W / 2 - half2; wr = 2 * half2;
        }
        for (var i = 0; i < on.length; i++) {
          var a = x0r + wr * i / on.length, b = x0r + wr * (i + 1) / on.length;
          if (i > 0) { g.fillStyle = bw ? fg2 : track; g.fillRect(Math.round(a), ry + 6, 1, rh - 12); }
          tile(on[i], a, b, ry, rh);
        }
      }

      function tileCard() {
        var STRIP = round ? 52 : 46, top = round ? 24 : 0;
        var sy = top + STRIP / 2;
        var half3 = round ? Math.sqrt(130 * 130 - (130 - sy) * (130 - sy)) - 6 : W / 2;
        var bx0 = round ? Math.max(16, W / 2 - half3) : 0, bwid = round ? Math.min(W - 32, 2 * half3) : W;
        var em3 = fitEm('00', Math.floor(STRIP * 0.8), bwid * 0.3, true);
        digits(hours, bx0 + bwid * 0.3, sy, em3, hc, true);
        digits(minutes, bx0 + bwid * 0.7, sy, em3, mc, false);
        rrect(W / 2 - 3, top + 6, 6, STRIP - 12, 3, track);
        var fh = (STRIP - 12) * 0.64;
        rrect(W / 2 - 3, swap ? top + STRIP - 6 - fh : top + 6, 6, fh, 3, accent);

        var cy0 = top + STRIP, bottom = H - (round ? 24 : 0);
        g.fillStyle = accent; g.fillRect(0, cy0, W, 2);
        var tiles = [1, 2, 3, 4, 5].map(function (n) { return num('CARD_TILE_' + n, [1, 2, 3, 4, 5][n - 1]); });
        var rows = [];
        if (val('CARD_MUSIC', true)) rows.push('song');
        else if (tiles[3] || tiles[4]) rows.push([tiles[3], tiles[4]]);
        var per = W < 180 ? 2 : 3;
        for (var i = 0; i < 3; i += per) {
          var part = tiles.slice(i, Math.min(3, i + per));
          if (part.some(function (t) { return t; })) rows.push(part);
        }
        if (!rows.length) return;
        var rh = (bottom - cy0 - 2) / rows.length;
        rows.forEach(function (row, n) {
          var ry = cy0 + 2 + n * rh;
          if (n > 0) { g.fillStyle = bw ? fg2 : track; g.fillRect(6, Math.round(ry), W - 12, 1); }
          if (row === 'song') song(0, ry, W, rh, 80);
          else tileRow(row, ry, rh);
        });
      }
    }

    // A change to the card's settings shows the card; any other change, the face.
    page.getAllItems().forEach(function (it) {
      if (!it.messageKey) return;
      it.on('change', function () {
        showCard = it.messageKey === 'TAP_MODE' || it.messageKey === 'CARD_MUSIC' ||
                   it.messageKey.indexOf('CARD_TILE_') === 0;
        draw();
      });
    });
    draw();
  });
}

// autoHandleEvents off: Clay would otherwise send the raw settings itself on
// webviewclosed, at the same moment as the handler below. The watch can take
// one message at a time, so one of the two was dropped as busy.
var clay = new Clay(configI18n.buildConfig(clayConfig, settingsLang()), customClay,
                    { autoHandleEvents: false });







function openSettings(names) {
  // A copy: the Dutch page is config.json itself, which must stay untouched.
  var cfg = JSON.parse(JSON.stringify(configI18n.buildConfig(clayConfig, settingsLang())));
  complications.nameOptions(cfg, names || []);
  // Clay fills in the watch's details (platform, colour) when the app starts;
  // a page built later has to carry them over, or every item limited to a
  // colour watch throws and the page stops after its first section.
  var meta = clay.meta;
  clay = new Clay(cfg, customClay, { autoHandleEvents: false });
  clay.meta = meta || clay.meta;
  if (!clay.meta.activeWatchInfo && Pebble.getActiveWatchInfo) {
    clay.meta.activeWatchInfo = Pebble.getActiveWatchInfo();
  }
  Pebble.openURL(clay.generateUrl());
}

Pebble.addEventListener('showConfiguration', function() {
  var cached = complications.cachedNames();
  if (!hasPluginApi() || typeof Pebble.readSource !== 'function') {
    openSettings(cached);
    return;
  }
  // Read the current list, but never keep the page waiting for long.
  var opened = false;
  var timer = setTimeout(function() {
    if (!opened) { opened = true; openSettings(cached); }
  }, 1500);
  Promise.resolve(Pebble.readSource({ category: 'preferences', item: 'complications' }))
    .then(function(envelope) {
      var names = complications.namesFrom(envelope);
      complications.saveNames(names);
      if (!opened) { opened = true; clearTimeout(timer); openSettings(names); }
    }, function(err) {
      console.log('preferences/complications read failed: ' + (err && err.code));
      if (!opened) { opened = true; clearTimeout(timer); openSettings(cached); }
    });
});

var WEATHER_REFRESH_MS = 30 * 60 * 1000;  // 30 minutes
var CUSTOM_REFRESH_MS = 3 * 60 * 1000;    // 3 minutes — below the gist CDN's own 5-min cache floor, so shorter gains little

// Distance unit ids, matching DIST_* in config.h. DIST_AUTO means the watch
// decides from its own measurement system, in which case the page shows the
// kilometre field — the phone cannot know what the watch will resolve to.
var DIST_MILES = 1;

// Custom-metric icon ids, matching CUSTOM_ICON_* in config.h.
var CUSTOM_ICON_GAUGE = 0;
var CUSTOM_ICON_CLAUDE_SESSION = 1;
var CUSTOM_ICON_CLAUDE_WEEK = 2;

// Picks an icon for a custom-metric item from its "name" field: recognized
// Claude Code usage names get their matching icon, anything else falls back
// to a generic gauge.
function customIconFor(name) {
  var n = String(name || '').toLowerCase();
  if (n.indexOf('session') !== -1) return CUSTOM_ICON_CLAUDE_SESSION;
  if (n.indexOf('week') !== -1) return CUSTOM_ICON_CLAUDE_WEEK;
  return CUSTOM_ICON_GAUGE;
}

// Clamps a value to the 0-100 range a progressbar can render; anything
// unparseable is dropped so a malformed item doesn't paint a bogus bar.
function clampPct(v) {
  var n = Math.round(Number(v));
  if (isNaN(n)) return null;
  return Math.max(0, Math.min(100, n));
}

// Maps an Open-Meteo WMO weather code to our condition:
// 0 sun, 1 partly cloudy, 2 cloudy, 3 light rain, 4 heavy rain, 5 light snow, 6 heavy snow.
function condFromWMO(code) {
  if (code === 0) return 0;                                   // clear
  if (code === 1 || code === 2) return 1;                     // mainly clear / partly cloudy
  if (code === 3 || code === 45 || code === 48) return 2;     // overcast / fog
  if ((code >= 51 && code <= 61) || code === 80) return 3;    // drizzle / slight rain / showers
  if ((code >= 63 && code <= 67) || code === 81 || code === 82 || code >= 95) return 4; // rain / storm
  if (code === 71 || code === 73 || code === 85) return 5;    // slight/moderate snow
  if (code === 75 || code === 77 || code === 86) return 6;    // heavy snow / grains
  return 2;                                                   // fallback: cloudy
}

// Returns the Open-Meteo temperature_unit based on the saved TEMP_UNIT setting.
function tempUnit() {
  return localStorage.getItem('TEMP_UNIT') === '1' ? 'fahrenheit' : 'celsius';
}

// Parses an Open-Meteo local time ("2026-08-13T06:23") to minutes since local
// midnight, which is all the watch needs and survives an AppMessage as one
// small int. Returns null if the string isn't in that shape.
function minutesFromISO(iso) {
  var m = /T(\d{2}):(\d{2})/.exec(String(iso || ''));
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

// Fetches current weather by geolocation and sends it to the watch.
function fetchWeather() {
  navigator.geolocation.getCurrentPosition(
    function(pos) {
      // Sunrise/sunset ride along with the same request: no second round trip,
      // no API key, no location leaving the phone that wasn't already.
      // timezone=auto makes the daily times local to the coordinates, which is
      // what "minutes since midnight" has to mean on the watch.
      var url = 'https://api.open-meteo.com/v1/forecast?latitude='
        + pos.coords.latitude + '&longitude=' + pos.coords.longitude
        + '&current_weather=true&daily=sunrise,sunset&timezone=auto'
        + '&temperature_unit=' + tempUnit();
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url);
      xhr.onload = function() {
        try {
          var data = JSON.parse(xhr.responseText);
          var cw = data.current_weather;
          console.log('weather: ' + cw.temperature + ' code ' + cw.weathercode);
          var msg = {};
          msg[keys.WEATHER_TEMP] = Math.round(cw.temperature);
          msg[keys.WEATHER_COND] = condFromWMO(cw.weathercode);

          // Only sent when both are present: half a pair would leave the
          // daylight bar with one end of a range it cannot measure.
          var daily = data.daily || {};
          var rise = minutesFromISO((daily.sunrise || [])[0]);
          var set = minutesFromISO((daily.sunset || [])[0]);
          if (rise !== null && set !== null) {
            msg[keys.SUN_RISE] = rise;
            msg[keys.SUN_SET] = set;
            console.log('sun: rise ' + rise + ' set ' + set + ' (minutes)');
          }

          queueSend(msg);
          localStorage.setItem('lastWeather', String(Date.now()));
        } catch (err) {
          console.log('weather parse error: ' + err);
        }
      };
      xhr.onerror = function() { console.log('weather request failed'); };
      xhr.send();
    },
    function(err) { console.log('geolocation error: ' + err.message); },
    { timeout: 15000, maximumAge: 60000 }
  );
}

// Fetches weather only if the last update is older than the refresh interval.
function maybeFetchWeather() {
  var last = parseInt(localStorage.getItem('lastWeather') || '0', 10);
  if (Date.now() - last > WEATHER_REFRESH_MS) {
    fetchWeather();
  }
}

// Fetches the user-configured custom-metric JSON and sends up to two items
// to the watch as "Aangepast 1/2" progressbars. The url itself never leaves
// the phone — only the parsed percentages + icon ids go over AppMessage.
// Expected shape: {"items":[{"name":"...","value":42}, ...]}.
function fetchCustom() {
  var url = localStorage.getItem('customUrl') || '';
  if (!url) { return; }
  // A malicious or compromised endpoint could return a huge/pathological body
  // to try to stall or OOM the phone's JS runtime; only ever 2 small items are
  // needed, so anything past a few KB is refused outright rather than parsed.
  var MAX_CUSTOM_RESPONSE_BYTES = 8192;
  var xhr = new XMLHttpRequest();
  xhr.open('GET', url);
  xhr.timeout = 15000;
  if (typeof xhr.onprogress !== 'undefined') {
    xhr.onprogress = function(event) {
      var size = (event && (event.loaded || event.total)) || 0;
      if (size > MAX_CUSTOM_RESPONSE_BYTES) {
        xhr.abort();
        console.log('custom response too large, aborted');
      }
    };
  }
  xhr.onload = function() {
    try {
      if (xhr.responseText.length > MAX_CUSTOM_RESPONSE_BYTES) {
        console.log('custom response too large, ignored');
        return;
      }
      var items = JSON.parse(xhr.responseText).items || [];
      var msg = {};
      if (items[0]) {
        var v0 = clampPct(items[0].value);
        if (v0 !== null) {
          msg[keys.CUSTOM1_VALUE] = v0;
          msg[keys.CUSTOM1_ICON] = customIconFor(items[0].name);
        }
      }
      if (items[1]) {
        var v1 = clampPct(items[1].value);
        if (v1 !== null) {
          msg[keys.CUSTOM2_VALUE] = v1;
          msg[keys.CUSTOM2_ICON] = customIconFor(items[1].name);
        }
      }
      if (Object.keys(msg).length > 0) {
        Pebble.sendAppMessage(msg);
      }
      localStorage.setItem('lastCustom', String(Date.now()));
    } catch (err) {
      console.log('custom JSON parse error: ' + err);
    }
  };
  xhr.onerror = function() { console.log('custom request failed'); };
  xhr.ontimeout = function() { console.log('custom request timed out'); };
  xhr.send();
}

// Fetches the custom metric only if the last update is older than the
// refresh interval, and only when a url is configured.
function maybeFetchCustom() {
  if (!localStorage.getItem('customUrl')) { return; }
  var last = parseInt(localStorage.getItem('lastCustom') || '0', 10);
  if (Date.now() - last > CUSTOM_REFRESH_MS) {
    fetchCustom();
  }
}

// ---- plugins: complications and now playing --------------------------------
//
// Both come from the Pebble app's plugin API (mobile app 2.0.0+, manifestVersion
// 2). Demi only subscribes to what the settings use: a slot set to a
// complication, or the shake set to show the current song. See
// https://developer.repebble.com/guides/plugins/preview/
























// ---- now playing (music/track, built into the Android app) ----



/** Pebble's AppMessage carries bytes, so the bitmap travels as-is. */








// ---- weather (weather/location, the Pebble app's own weather) ----
//
// The Pebble app already fetches the weather for the user's locations, from
// the provider they chose; reading it here keeps Demi in step with the watch's
// weather app and saves a request. Open-Meteo stays as the fallback: on an
// older Pebble app, or when the plugin says nothing for WEATHER_REFRESH_MS,
// maybeFetchWeather() finds lastWeather stale and fetches it as before.

var weatherSub = null;
var weatherLast = null;    // the last plugin reading, to resend on a unit change
var weatherSent = null;

// condition_code -> Demi's condition (0 sun .. 6 heavy snow, as condFromWMO).
var CONDITION_CODES = {
  sun: 0, partly_cloudy: 1, cloudy: 2, light_rain: 3, heavy_rain: 4,
  light_snow: 5, heavy_snow: 6, rain_and_snow: 5
};

// When the provider leaves condition_code out (seen on the user's phone with
// the built-in plugin), the condition's text still says it: match it in the
// languages Demi speaks. Order matters: "partly cloudy" before "cloudy", snow
// before rain so "rain and snow" counts as snow.
var CONDITION_WORDS = [
  [/partly|partial|gedeeltelijk|half|partiel|teilweise|parcial|intervals|wolkig met/i, 1],
  [/heavy snow|blizzard|zware sneeuw|forte neige|starker schnee|nevada/i, 6],
  [/snow|sleet|sneeuw|neige|schnee|nieve|ijzel|hagel|hail/i, 5],
  [/heavy|storm|thunder|onweer|orage|gewitter|tormenta|shower|bui|averse|schauer|chubasco/i, 4],
  [/drizzle|light rain|motregen|bruine|niesel|llovizna|rain|regen|pluie|lluvia/i, 3],
  [/cloud|overcast|fog|mist|bewolkt|mist|nuage|couvert|brouillard|wolk|bedeckt|nebel|nubla|niebla/i, 2],
  [/sun|clear|fair|zon|helder|soleil|clair|sonn|klar|sol|despejado/i, 0]
];

function conditionFrom(props) {
  var code = readingText(props.condition_code);
  if (CONDITION_CODES.hasOwnProperty(code)) return CONDITION_CODES[code];
  var text = (props.condition && props.condition.longText && props.condition.longText.text) ||
             readingText(props.condition);
  for (var i = 0; i < CONDITION_WORDS.length; i++) {
    if (CONDITION_WORDS[i][0].test(text)) return CONDITION_WORDS[i][1];
  }
  return 2;   // nothing to go on: cloudy, as condFromWMO's fallback
}

// Minutes since local midnight for an epoch-seconds timestamp payload.
function minutesOfDay(payloads) {
  var ts = payloads && payloads.timestamp;
  if (!ts || typeof ts.value !== 'number') return null;
  var d = new Date(ts.value * 1000);
  return d.getHours() * 60 + d.getMinutes();
}

// The plugin's temperature in the unit Demi is set to, whatever unit the
// Pebble app uses.
function temperatureIn(payloads, fahrenheit) {
  var n = payloads && payloads.numericValue;
  if (!n || typeof n.value !== 'number') return null;
  var isF = /F/.test(n.unit || '');
  var v = n.value;
  if (fahrenheit && !isF) v = v * 9 / 5 + 32;
  if (!fahrenheit && isF) v = (v - 32) * 5 / 9;
  return Math.round(v);
}

function sendPluginWeather() {
  if (!weatherLast) return;
  var p = weatherLast;
  var temp = temperatureIn(p.temperature, tempUnit() === 'fahrenheit');
  if (temp === null) return;
  var cond = conditionFrom(p);
  var msg = {};
  msg[keys.WEATHER_TEMP] = temp;
  msg[keys.WEATHER_COND] = cond;
  var rise = minutesOfDay(p.sunrise);
  var set = minutesOfDay(p.sunset);
  if (rise !== null && set !== null) {   // a pair or nothing, as with Open-Meteo
    msg[keys.SUN_RISE] = rise;
    msg[keys.SUN_SET] = set;
  }
  // Counted as fresh even when unchanged, so the fallback stays quiet.
  localStorage.setItem('lastWeather', String(Date.now()));
  var key = JSON.stringify(msg);
  if (key === weatherSent) return;
  weatherSent = key;
  console.log('weather (plugin): ' + temp + ', condition ' + cond + ' from "' +
              (readingText(p.condition_code) || readingText(p.condition)) + '"');
  queueSend(msg);
}

function startWeather() {
  if (weatherSub) { weatherSub.unsubscribe(); weatherSub = null; }
  weatherSub = Pebble.subscribeToSource({
    category: 'weather',
    item: 'location',
    properties: ['temperature', 'condition_code', 'condition', 'sunrise', 'sunset'],
    limit: 1,   // the user's first weather location
    onData: function(env) {
      var inst = ((env && env.instances) || [])[0];
      if (!inst) return;
      weatherLast = inst.properties || {};
      sendPluginWeather();
    },
    onError: function(err) {
      // Not fatal: the subscription carries on, and Open-Meteo covers the gap.
      console.log('weather/location error: ' + err.code);
    }
  });
}

// After a settings change: the plugin's reading again in the new unit, or a
// fresh Open-Meteo fetch when there is no plugin reading.
function refreshWeather() {
  if (weatherLast) {
    weatherSent = null;
    sendPluginWeather();
  } else {
    fetchWeather();
  }
}

function startPlugins() {
  if (!hasPluginApi()) {
    console.log('no plugin API: Pebble app 2.0.0 or later is needed for complications and music');
  }
  complications.start();
  music.start();
}

// On launch: fetch weather + custom metric and start the periodic refresh checks.
Pebble.addEventListener('ready', function() {
  if (hasPluginApi()) {
    // Give the Pebble app's weather a moment to answer; if it doesn't, the
    // usual Open-Meteo fetch follows.
    startWeather();
    setTimeout(maybeFetchWeather, 20 * 1000);
  } else {
    fetchWeather();
  }
  fetchCustom();
  setInterval(maybeFetchWeather, 5 * 60 * 1000);
  setInterval(maybeFetchCustom, 60 * 1000);  // must be <= CUSTOM_REFRESH_MS or the check itself becomes the bottleneck
  startPlugins();
});

// Coerces a Clay select (returned as a string) to an int. A missing or
// unparseable value is dropped rather than forced to 0: 0 is a real setting
// ("None" for a widget slot), so sending it would silently reset the face.
function toInt(dict, key) {
  var n = parseInt(dict[key], 10);
  if (isNaN(n)) {
    delete dict[key];
  } else {
    dict[key] = n;
  }
}

// Converts the distance goal to meters, which is the only unit the watch
// knows. The page shows one of the two fields depending on the unit setting,
// so the other one is whatever was last typed there and must be ignored.
// Both raw fields are deleted afterwards: they are page-side inputs, not
// settings the watch has any use for.
var METERS_PER_KM = 1000;
var METERS_PER_MILE = 1609;

function resolveDistanceGoal(dict) {
  var miles = (dict[keys.DIST_UNIT] === DIST_MILES);
  var typed = parseFloat(miles ? dict[keys.GOAL_DIST_MI] : dict[keys.GOAL_DIST_KM]);
  delete dict[keys.GOAL_DIST_KM];
  delete dict[keys.GOAL_DIST_MI];
  if (isNaN(typed) || typed < 0) { return; }
  // 0 stays 0: that is the "use my own average" sentinel, not a zero-meter goal.
  dict[keys.GOAL_DIST] = Math.round(typed * (miles ? METERS_PER_MILE : METERS_PER_KM));
}

// On Clay close: forward the settings to the watch (coercing selects to ints).
Pebble.addEventListener('webviewclosed', function(e) {
  if (!e || !e.response) { return; }
  var dict = clay.getSettings(e.response);
  [keys.LAYOUT_MODE, keys.PROGRESS_TYPE, keys.PROGRESS_TYPE_2, keys.PROGRESS_INFO,
   keys.WIDGET_LEFT, keys.WIDGET_MID, keys.WIDGET_RIGHT, keys.TEMP_UNIT,
   keys.LANGUAGE, keys.CLOCK_SCHEME, keys.DIST_UNIT, keys.TAP_MODE, keys.THEME,
   keys.GOAL_STEPS, keys.GOAL_KCAL, keys.CARD_TILE_1, keys.CARD_TILE_2, keys.CARD_TILE_3,
   keys.CARD_TILE_4, keys.CARD_TILE_5
  ].forEach(function(key) { toInt(dict, key); });
  resolveDistanceGoal(dict);
  localStorage.setItem('TEMP_UNIT', String(dict[keys.TEMP_UNIT] || 0));
  // Remember the language so the settings page itself opens in it next time.
  localStorage.setItem('LANG', String(dict[keys.LANGUAGE]));

  // The custom-metric url is phone-only: save it locally and drop it from the
  // dict so it's never transmitted to the watch over AppMessage.
  var customUrl = dict[keys.CUSTOM_URL] || '';
  localStorage.setItem('customUrl', customUrl);
  delete dict[keys.CUSTOM_URL];

  Pebble.sendAppMessage(dict,
    function() {
      refreshWeather();  // so a unit change takes effect
      if (customUrl) { fetchCustom(); }  // re-fetch so a new/changed url takes effect
      // Slots or the shake may have changed what Demi needs from plugins.
      complications.reset();
      music.reset();
      startPlugins();
    },
    function() {
      console.log('settings send failed');
      // The settings are saved on the phone either way, so what Demi needs
      // from plugins follows them even when the watch missed this message.
      complications.reset();
      music.reset();
      startPlugins();
    }
  );
});
