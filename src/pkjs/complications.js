// Complications: the readings picked in the Pebble app under Settings ->
// Plugins -> Complications, read through the plugin API (preferences/
// complications) for every bottom-row slot or card tile set to one, and sent
// to the watch with a label, an extra line, a kind and the plugin's own icon.
// See https://developer.repebble.com/guides/plugins/preview/

var keys = require('message_keys');
var u = require('./plugin_util');
var claySetting = u.claySetting, hasPluginApi = u.hasPluginApi, tapMode = u.tapMode,
    queueSend = u.queueSend, watchText = u.watchText, readingText = u.readingText,
    wantsArt = u.wantsArt, bytesOf = u.bytesOf, TAP_CARD = u.TAP_CARD;

var WIDGET_COMPL_1 = 7;     // WIDGET_COMPL_1..5 in config.h

var COMPL_COUNT = 5;

var CARD_TILES = 5;

var COMPL_TEXT_MAX = 15;    // the watch holds 15; long texts wrap in a tile

var COMPL_KEYS = [keys.COMPL_1, keys.COMPL_2, keys.COMPL_3, keys.COMPL_4, keys.COMPL_5];

var COMPL_LABEL_KEYS = [keys.COMPL_LABEL_1, keys.COMPL_LABEL_2, keys.COMPL_LABEL_3,
                        keys.COMPL_LABEL_4, keys.COMPL_LABEL_5];

var COMPL_LABEL_MAX = 14;

var COMPL_DETAIL_KEYS = [keys.COMPL_DETAIL_1, keys.COMPL_DETAIL_2, keys.COMPL_DETAIL_3,
                         keys.COMPL_DETAIL_4, keys.COMPL_DETAIL_5];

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

// A name for a reading, for the tile under it: the property, unless that is a
// generic word, then the item ("kimai/timer.elapsed" -> "Elapsed").
var GENERIC_PROPS = ['value', 'text', 'level', 'percent', 'state', 'current', 'status'];

// What a reading is about, from the other properties of the same instance:
// the event's name under its start time, the activity under a Kimai timer.
// So one complication tells the whole story instead of needing three.
var SUBJECT_PROPS = ['activity', 'name', 'title', 'summary', 'event', 'location', 'city',
                     'project', 'label'];

var detailSent = [null, null, null, null, null];

// The settings page names each complication by what it currently is in the
// Pebble app ("Complication 1 (Kimai: Elapsed)"), so picking one for a tile
// doesn't need a trip to the app to remember the order.
var COMPL_NAMES_KEY = 'complNames';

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

function complLabel(item, property) {
  var word = (property && GENERIC_PROPS.indexOf(property) === -1) ? property : item;
  word = String(word || '').replace(/[_-]+/g, ' ');
  return word.charAt(0).toUpperCase() + word.slice(1);
}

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
  saveComplNames(complNamesFrom(envelope));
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

function complName(p) {
  var category = readingText(p.category);
  if (!category) return '';
  return category.charAt(0).toUpperCase() + category.slice(1) + ': ' +
         complLabel(readingText(p.item), readingText(p.property));
}

function complNamesFrom(envelope) {
  var instances = (envelope && envelope.instances) || [];
  var names = [];
  for (var i = 0; i < COMPL_COUNT; i++) {
    names.push(instances[i] ? complName(instances[i].properties || {}) : '');
  }
  return names;
}

function saveComplNames(names) {
  try { localStorage.setItem(COMPL_NAMES_KEY, JSON.stringify(names)); } catch (e) {}
}

function cachedComplNames() {
  try { return JSON.parse(localStorage.getItem(COMPL_NAMES_KEY)) || []; } catch (e) { return []; }
}

// Appends the name to every "Complication N" option on the page.
function nameComplOptions(node, names) {
  if (Array.isArray(node)) {
    node.forEach(function(n) { nameComplOptions(n, names); });
    return;
  }
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node.options)) {
    node.options.forEach(function(opt) {
      var m = /^Complication (\d)$/.exec(opt.label || '');
      if (m && names[m[1] - 1]) opt.label += ' (' + names[m[1] - 1] + ')';
    });
  }
  if (node.items) nameComplOptions(node.items, names);
}

// After a settings change: everything goes out again, since the slots may now
// show other readings (and the watch may have dropped the last message).
function reset() {
  complSent = [null, null, null, null, null];
  labelSent = [null, null, null, null, null];
  iconSent = [null, null, null, null, null];
  detailSent = [null, null, null, null, null];
  kindsSent = null;
}

module.exports = {
  start: startComplications, reset: reset,
  namesFrom: complNamesFrom, saveNames: saveComplNames, cachedNames: cachedComplNames,
  nameOptions: nameComplOptions
};
