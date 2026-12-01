var Clay = require('@rebble/clay');
var clayConfig = require('./config.json');
var configI18n = require('./config_i18n');
var keys = require('message_keys');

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
    function sync() {
      var on = String(tap.get()) === '4';   // TAP_CARD
      items.forEach(function (it) { if (it) { if (on) { it.show(); } else { it.hide(); } } });
    }
    tap.on('change', sync);
    sync();
  });
}

// autoHandleEvents off: Clay would otherwise send the raw settings itself on
// webviewclosed, at the same moment as the handler below. The watch can take
// one message at a time, so one of the two was dropped as busy.
var clay = new Clay(configI18n.buildConfig(clayConfig, settingsLang()), customClay,
                    { autoHandleEvents: false });

Pebble.addEventListener('showConfiguration', function() {
  Pebble.openURL(clay.generateUrl());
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

var WIDGET_COMPL_1 = 7;     // WIDGET_COMPL_1..5 in config.h
var COMPL_COUNT = 5;
var TAP_MUSIC = 3;          // TAP_MUSIC in config.h
var TAP_CARD = 4;           // TAP_CARD: tiles, with the song on top
var CARD_TILES = 5;
var COMPL_TEXT_MAX = 15;    // the watch holds 15; long texts wrap in a tile
var MUSIC_TEXT_MAX = 60;    // the watch holds 63 bytes per field

var COMPL_KEYS = [keys.COMPL_1, keys.COMPL_2, keys.COMPL_3, keys.COMPL_4, keys.COMPL_5];
var COMPL_LABEL_KEYS = [keys.COMPL_LABEL_1, keys.COMPL_LABEL_2, keys.COMPL_LABEL_3,
                        keys.COMPL_LABEL_4, keys.COMPL_LABEL_5];
var COMPL_LABEL_MAX = 14;
var COMPL_DETAIL_KEYS = [keys.COMPL_DETAIL_1, keys.COMPL_DETAIL_2, keys.COMPL_DETAIL_3,
                         keys.COMPL_DETAIL_4, keys.COMPL_DETAIL_5];

// A setting as Clay last saved it (by message-key name), or undefined.
function claySetting(name) {
  try {
    var all = JSON.parse(localStorage.getItem('clay-settings')) || {};
    return all[name];
  } catch (e) {
    return undefined;
  }
}

function hasPluginApi() {
  return typeof Pebble.subscribeToSource === 'function';
}

function tapMode() { return parseInt(claySetting('TAP_MODE'), 10) || 0; }

// Which complication slots (0-4) a bottom widget or a tile of the shake card shows.
function usedComplSlots() {
  var used = [];
  var names = ['WIDGET_LEFT', 'WIDGET_MID', 'WIDGET_RIGHT'];
  if (tapMode() === TAP_CARD) {
    for (var t = 1; t <= CARD_TILES; t++) names.push('CARD_TILE_' + t);
  }
  names.forEach(function(name) {
    var slot = parseInt(claySetting(name), 10) - WIDGET_COMPL_1;
    if (slot >= 0 && slot < COMPL_COUNT && used.indexOf(slot) === -1) used.push(slot);
  });
  return used;
}

// One message at a time: a second sendAppMessage while one is in flight is
// refused by some phones, and plugin updates can arrive in bursts.
var sendQueue = [];
var sending = false;
function queueSend(msg) {
  sendQueue.push(msg);
  pumpSend();
}
function pumpSend() {
  if (sending || sendQueue.length === 0) return;
  sending = true;
  var msg = sendQueue.shift();
  Pebble.sendAppMessage(msg, function() {
    sending = false;
    pumpSend();
  }, function() {
    console.log('plugin message failed: ' + JSON.stringify(msg));
    sending = false;
    pumpSend();
  });
}

// The watch's small font has printable ASCII and the degree sign only, so
// accents are folded off ("é" -> "e") and anything else is dropped.
function watchText(text, max) {
  var s = String(text || '');
  if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  s = s.replace(/[^\x20-\x7e°]/g, '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max) : s;
}

function pad2(n) { return (n < 10 ? '0' : '') + n; }

// One reading as short text, from whichever shape the plugin offers.
function readingText(payloads) {
  if (!payloads) return '';
  if (payloads.shortText && payloads.shortText.text) return payloads.shortText.text;
  if (payloads.numericValue && typeof payloads.numericValue.value === 'number') {
    var n = payloads.numericValue;
    return Math.round(n.value) + (n.unit || '');
  }
  if (payloads.timestamp && typeof payloads.timestamp.value === 'number') {
    var d = new Date(payloads.timestamp.value * 1000);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  if (payloads.boolean) return payloads.boolean.value ? 'On' : 'Off';
  return '';
}

var complSubs = [];
var loggedShapes = [];
var complPrefsSub = null;
// What each slot last got; null = unknown, so the first text always goes out
// (the watch may still hold an old one from storage).
var complSent = [null, null, null, null, null];
var labelSent = [null, null, null, null, null];
var iconSent = [null, null, null, null, null];
var kindsSent = null;
var COMPL_ICON_SIZE = 20;   // COMPL_ICON_SIZE in config.h

// What a reading is, guessed from its source's names, for one of Demi's own
// icons when the plugin draws none (COMPL_KIND_* in config.h).
var COMPL_KINDS = [
  [/batter/i, 1],
  [/calendar|event|agenda|meeting|appointment/i, 2],
  [/timer|elapsed|stopwatch|kimai|tracking|duration/i, 3],
  [/weather|temperature|forecast|rain/i, 4],
  [/step/i, 5],
  [/heart|bpm|pulse/i, 6],
  [/calor|kcal|energy/i, 7],
  [/distance|walk|run/i, 8],
  [/sun/i, 9]
];
function complKind(category, item, property) {
  var name = [category, item, property].join('/');
  for (var i = 0; i < COMPL_KINDS.length; i++) {
    if (COMPL_KINDS[i][0].test(name)) return COMPL_KINDS[i][1];
  }
  return 0;
}

// A reading's own icon: an icon (or image) shape on the property itself, else
// a property of the instance named like an icon.
function complIcon(props, property) {
  var own = props[property];
  var bmp = own && (own.icon || own.image);
  if (!bmp) {
    var names = Object.keys(props).filter(function(n) { return /icon|symbol|image/i.test(n); });
    for (var i = 0; i < names.length && !bmp; i++) {
      bmp = props[names[i]] && (props[names[i]].icon || props[names[i]].image);
    }
  }
  return (bmp && bmp.pixels && bmp.width && bmp.height) ? bmp : null;
}

function sendIcon(slot, bmp) {
  var key = bmp ? bmp.pixels : '';
  if (key === iconSent[slot]) return;
  iconSent[slot] = key;
  var msg = {};
  msg[keys.COMPL_ICON_SLOT] = slot;
  if (!bmp || bmp.width > COMPL_ICON_SIZE || bmp.height > COMPL_ICON_SIZE) {
    msg[keys.COMPL_ICON_W] = 0;
  } else {
    msg[keys.COMPL_ICON_W] = bmp.width;
    msg[keys.COMPL_ICON_H] = bmp.height;
    msg[keys.COMPL_ICON_PALETTE] = bytesOf(bmp.palette);
    msg[keys.COMPL_ICON_PIXELS] = bytesOf(bmp.pixels);
  }
  queueSend(msg);
}

function sendKinds(kinds) {
  var k = kinds.join(',');
  if (k === kindsSent) return;
  kindsSent = k;
  var msg = {};
  msg[keys.COMPL_KINDS] = kinds;
  queueSend(msg);
}

// A name for a reading, for the tile under it: the property, unless that is a
// generic word, then the item ("kimai/timer.elapsed" -> "Elapsed").
var GENERIC_PROPS = ['value', 'text', 'level', 'percent', 'state', 'current', 'status'];
function complLabel(item, property) {
  var word = (property && GENERIC_PROPS.indexOf(property) === -1) ? property : item;
  word = String(word || '').replace(/[_-]+/g, ' ');
  return word.charAt(0).toUpperCase() + word.slice(1);
}

// What a reading is about, from the other properties of the same instance:
// the event's name under its start time, the activity under a Kimai timer.
// So one complication tells the whole story instead of needing three.
var SUBJECT_PROPS = ['activity', 'name', 'title', 'summary', 'event', 'location', 'city',
                     'project', 'label'];
function subjectOf(props, property, skip) {
  for (var i = 0; i < SUBJECT_PROPS.length; i++) {
    var n = SUBJECT_PROPS[i];
    if (n === property || n === skip || !props[n]) continue;
    // The long text: a shortText is cut to ~7 characters ("Develo."), and
    // the label has room for twice that.
    var p = props[n];
    var t = (p.longText && p.longText.text) || readingText(p);
    if (t && t !== '-' && !/^idle$/i.test(t)) return { name: n, text: t };
  }
  return null;
}

var detailSent = [null, null, null, null, null];
function sendDetail(slot, text) {
  var t = watchText(text, COMPL_LABEL_MAX);
  if (t === detailSent[slot]) return;
  detailSent[slot] = t;
  var msg = {};
  msg[COMPL_DETAIL_KEYS[slot]] = t;
  queueSend(msg);
}

function sendLabel(slot, label) {
  var t = watchText(label, COMPL_LABEL_MAX);
  if (t === labelSent[slot]) return;
  labelSent[slot] = t;
  var msg = {};
  msg[COMPL_LABEL_KEYS[slot]] = t;
  queueSend(msg);
}

function sendCompl(slot, text) {
  var t = watchText(text, COMPL_TEXT_MAX);
  if (t === complSent[slot]) return;
  complSent[slot] = t;
  var msg = {};
  msg[COMPL_KEYS[slot]] = t;
  queueSend(msg);
}

function stopComplReadings() {
  complSubs.forEach(function(sub) { if (sub) sub.unsubscribe(); });
  complSubs = [];
}

// The user's preferred readings changed (or arrived): read the ones Demi shows.
function onComplPrefs(envelope) {
  stopComplReadings();
  var instances = (envelope && envelope.instances) || [];
  var kinds = [0, 0, 0, 0, 0];
  usedComplSlots().forEach(function(slot) {
    var inst = instances[slot];
    if (!inst) {
      sendCompl(slot, ''); sendLabel(slot, ''); sendDetail(slot, ''); sendIcon(slot, null);
      return;
    }
    var p = inst.properties || {};
    if (slot === 0) console.log('complication prefs carry: ' + Object.keys(p).join(', '));
    var category = readingText(p.category);
    var item = readingText(p.item);
    var property = readingText(p.property);
    var index = (p.index && p.index.numericValue) ? p.index.numericValue.value : 0;
    console.log('complication ' + (slot + 1) + ': ' + category + '/' + item + '[' + index + '].' + property);
    var fallbackLabel = readingText(p.name) || readingText(p.label) || complLabel(item, property);
    sendLabel(slot, fallbackLabel);
    kinds[slot] = complKind(category, item, property);
    var request = {
      category: category,
      item: item,
      onData: function(env) {
        var target = (env.instances || [])[index];
        var tp = (target && target.properties) || {};
        if (!loggedShapes[slot]) {
          loggedShapes[slot] = true;
          console.log('complication ' + (slot + 1) + ' offers: ' + Object.keys(tp).map(function(n) {
            return n + '(' + Object.keys(tp[n] || {}).join('/') + ')';
          }).join(', '));
        }
        sendCompl(slot, readingText(tp[property]));
        // The label says what the reading is about; a second subject, when
        // the source has one, is the tile's third line (Kimai: the project).
        var first = subjectOf(tp, property);
        var second = first && subjectOf(tp, property, first.name);
        sendLabel(slot, first ? first.text : fallbackLabel);
        sendDetail(slot, second ? second.text : '');
        if (wantsArt()) sendIcon(slot, complIcon(tp, property));
      },
      onError: function(err) {
        // An error doesn't end the subscription; the next update may work.
        console.log('complication ' + (slot + 1) + ' error: ' + err.code);
      }
    };
    // Every property, not just the reading: an icon may be a property of its
    // own. Bitmaps only come when asked for, at the size asked.
    if (wantsArt()) request.iconPixelSize = { w: COMPL_ICON_SIZE, h: COMPL_ICON_SIZE };
    complSubs.push(Pebble.subscribeToSource(request));
  });
  sendKinds(kinds);
}

function startComplications() {
  if (complPrefsSub) { complPrefsSub.unsubscribe(); complPrefsSub = null; }
  stopComplReadings();
  var used = usedComplSlots();
  // Slots no widget shows any more are cleared, so the watch drops their text.
  for (var i = 0; i < COMPL_COUNT; i++) {
    if (used.indexOf(i) === -1) sendCompl(i, '');
  }
  if (used.length === 0 || !hasPluginApi()) return;
  complPrefsSub = Pebble.subscribeToSource({
    category: 'preferences',
    item: 'complications',
    onData: onComplPrefs,
    onError: function(err) { console.log('preferences/complications error: ' + err.code); }
  });
}

// ---- now playing (music/track, built into the Android app) ----

var musicSub = null;
var musicLogged = false;
var musicSent = null;
var artSent = null;        // the pixels last sent, so a repeat isn't re-sent
var MUSIC_ART_SIZE = 80;   // MUSIC_ART_SIZE in config.h: the most the watch takes
// The small now-playing card has room for 56 px; the tile card's song row for 80.
function musicArtSize() { return tapMode() === TAP_CARD ? 80 : 56; }

// Album art only goes to colour watches: on the Pebble 2 Duo a 4-bit palette
// would land on black or white anyway.
function wantsArt() {
  try {
    var info = Pebble.getActiveWatchInfo && Pebble.getActiveWatchInfo();
    return !(info && info.platform === 'flint');
  } catch (e) {
    return true;
  }
}

/** Pebble's AppMessage carries bytes, so the bitmap travels as-is. */
function bytesOf(base64) {
  var binary = atob(base64);
  var bytes = [];
  for (var i = 0; i < binary.length; i++) bytes.push(binary.charCodeAt(i));
  return bytes;
}

// The track's picture: a property named like art or a cover first, else the
// first property offering an image (or a monochrome icon).
function findArt(props) {
  var names = Object.keys(props);
  var preferred = names.filter(function(n) { return /art|cover|album|image/i.test(n); });
  var order = preferred.concat(names);
  for (var i = 0; i < order.length; i++) {
    var p = props[order[i]];
    var bmp = p && (p.image || p.icon);
    if (bmp && bmp.pixels && bmp.width && bmp.height) return bmp;
  }
  return null;
}

function sendArt(bmp) {
  var key = bmp ? bmp.pixels : '';
  if (key === artSent) return;
  artSent = key;
  var msg = {};
  if (!bmp || bmp.width > MUSIC_ART_SIZE || bmp.height > MUSIC_ART_SIZE) {
    msg[keys.MUSIC_ART_W] = 0;
  } else {
    msg[keys.MUSIC_ART_W] = bmp.width;
    msg[keys.MUSIC_ART_H] = bmp.height;
    msg[keys.MUSIC_ART_PALETTE] = bytesOf(bmp.palette);
    msg[keys.MUSIC_ART_PIXELS] = bytesOf(bmp.pixels);
  }
  queueSend(msg);
}

function firstText(props, names) {
  for (var i = 0; i < names.length; i++) {
    var t = readingText(props[names[i]]);
    if (t) return t;
  }
  return '';
}

// Whether the track is playing; true when the plugin doesn't say.
function isPlaying(props) {
  var flag = props.playing || props.is_playing;
  if (flag && flag.boolean) return !!flag.boolean.value;
  var state = firstText(props, ['state', 'playback_state', 'status']).toLowerCase();
  if (state) return state.indexOf('play') !== -1 && state.indexOf('pause') === -1;
  return true;
}

function sendMusic(title, artist) {
  // Titles go out unfolded: the watch shows them in a system font that has
  // accents. Only the length is limited, by characters as a rough byte cap.
  var t = String(title || '').slice(0, MUSIC_TEXT_MAX);
  var a = String(artist || '').slice(0, MUSIC_TEXT_MAX);
  var key = t + '\n' + a;
  if (key === musicSent) return;
  musicSent = key;
  var msg = {};
  msg[keys.MUSIC_TITLE] = t;
  msg[keys.MUSIC_ARTIST] = a;
  queueSend(msg);
}

function onMusic(envelope) {
  var inst = ((envelope && envelope.instances) || [])[0];
  var props = (inst && inst.properties) || {};
  if (!musicLogged) {
    // The property names of music/track aren't documented yet; log what the
    // phone offers once, so a mismatch shows up in `pebble logs`.
    musicLogged = true;
    console.log('music/track properties: ' + Object.keys(props).map(function(n) {
      return n + '(' + Object.keys(props[n] || {}).join('/') + ')';
    }).join(', '));
  }
  if (!inst || !isPlaying(props)) { sendMusic('', ''); sendArt(null); return; }
  sendMusic(firstText(props, ['title', 'track', 'name', 'song']),
            firstText(props, ['artist', 'album_artist', 'author']));
  sendArt(wantsArt() ? findArt(props) : null);
}

function startMusic() {
  if (musicSub) { musicSub.unsubscribe(); musicSub = null; }
  var mode = tapMode();
  var wanted = mode === TAP_MUSIC ||
    (mode === TAP_CARD && claySetting('CARD_MUSIC') !== false);
  if (!wanted || !hasPluginApi()) return;
  console.log('subscribing to music/track');
  var request = {
    category: 'music',
    item: 'track',
    onData: onMusic,
    onError: function(err) {
      // PLUGIN_UNAVAILABLE on iOS, PERMISSION_DENIED until ReadMusic is allowed.
      console.log('music/track error: ' + err.code);
      sendMusic('', '');
      sendArt(null);
    }
  };
  // Bitmaps are only produced when asked for, at the size asked.
  if (wantsArt()) request.iconPixelSize = { w: musicArtSize(), h: musicArtSize() };
  musicSub = Pebble.subscribeToSource(request);
}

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
  startComplications();
  startMusic();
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
      complSent = [null, null, null, null, null];
      labelSent = [null, null, null, null, null];
      iconSent = [null, null, null, null, null];
      detailSent = [null, null, null, null, null];
      kindsSent = null;
      musicSent = null;
      artSent = null;
      startPlugins();
    },
    function() {
      console.log('settings send failed');
      // The settings are saved on the phone either way, so what Demi needs
      // from plugins follows them even when the watch missed this message.
      complSent = [null, null, null, null, null];
      labelSent = [null, null, null, null, null];
      iconSent = [null, null, null, null, null];
      detailSent = [null, null, null, null, null];
      kindsSent = null;
      musicSent = null;
      artSent = null;
      startPlugins();
    }
  );
});
