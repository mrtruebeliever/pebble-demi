// Shared by the plugin modules (complications.js, music.js) and index.js:
// Clay's saved settings, the one-at-a-time send queue, and plugin readings
// turned into text the watch's font can show.

var TAP_MUSIC = 3;          // TAP_MUSIC in config.h

var TAP_CARD = 4;           // TAP_CARD: tiles, with the song on top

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

function bytesOf(base64) {
  var binary = atob(base64);
  var bytes = [];
  for (var i = 0; i < binary.length; i++) bytes.push(binary.charCodeAt(i));
  return bytes;
}

module.exports = {
  TAP_MUSIC: TAP_MUSIC, TAP_CARD: TAP_CARD,
  claySetting: claySetting, hasPluginApi: hasPluginApi, tapMode: tapMode,
  queueSend: queueSend, watchText: watchText, pad2: pad2, readingText: readingText,
  wantsArt: wantsArt, bytesOf: bytesOf
};
