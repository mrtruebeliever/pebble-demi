// Now playing: the song from the Pebble app's music/track source (built into
// the Android app), with album art at the size the card in use shows.

var keys = require('message_keys');
var u = require('./plugin_util');
var hasPluginApi = u.hasPluginApi, tapMode = u.tapMode, claySetting = u.claySetting,
    queueSend = u.queueSend, watchText = u.watchText, readingText = u.readingText,
    wantsArt = u.wantsArt, bytesOf = u.bytesOf, TAP_MUSIC = u.TAP_MUSIC, TAP_CARD = u.TAP_CARD;

var MUSIC_TEXT_MAX = 60;    // the watch holds 63 bytes per field

var musicSub = null;

var musicLogged = false;

var musicSent = null;

var artSent = null;        // the pixels last sent, so a repeat isn't re-sent

var MUSIC_ART_SIZE = 80;   // MUSIC_ART_SIZE in config.h: the most the watch takes

// The small now-playing card has room for 56 px; the tile card's song row for 80.
function musicArtSize() { return tapMode() === TAP_CARD ? 80 : 56; }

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

function reset() {
  musicSent = null;
  artSent = null;
}

module.exports = { start: startMusic, reset: reset };
