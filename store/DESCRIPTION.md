# Demi — appstore listing

**Tagline:** A vector watchface that tracks whatever matters to you.

**Short description (≤ 140 chars):**
Bold vector digits with progress bars for steps, daylight or battery — plus complications, weather and a shake-to-see now-playing card.

**Full description:**

Demi is a configurable watchface for the Pebble Time 2 (also built for the
Pebble Round 2 and Pebble 2 Duo), built around large
anti-aliased vector digits and progress bars that stay out of the way until you
need them. Track steps, calories, distance, battery, how much daylight is left,
how much of the week has gone, or your own JSON feed. Round out the bottom row
with date, weather, sunrise/sunset, battery, heart rate or your next alarm —
pick any three.

Dark or light: the whole face flips between white-on-black and black-on-white,
and a light accent colour is darkened automatically on white so your choice
stays readable either way.

FEATURES
• Large FCTX vector digits (hours/minutes), scaled from the real screen size —
  no fixed layout, so it adapts under the Timeline Quick View peek.
• Dark and light themes. Every colour is chosen per theme, including the
  weather icons; nothing has to be reconfigured when you switch.
• Three layouts: vertical (hours above minutes), horizontal (hours beside
  minutes, vertical bar), or horizontal with two independent bars, each
  tracking its own metric and optionally its own colour.
• Progress bar sources: steps, battery, calories, distance, daylight
  remaining, day/week/month/year elapsed, or a custom JSON url of your own.
• Your own goals. Set where the steps, calorie and distance bars reach 100%,
  or enter 0 and the watch uses your own daily average from its health
  history. An optional mark shows where you normally stand at this time of
  day, so you can read today against your usual pace.
• Sunrise and sunset, from the same weather request — no extra setup. A widget
  shows whichever comes next, and the day-elapsed bar marks both on its track,
  so you can see at a glance how much daylight is behind you.
• Beside the bar: icon + value, icon only, or nothing (lengthens the track).
  Swap icon and value to reverse the fill direction. A shake of the wrist can
  reveal the hidden details for a few seconds — so a face kept deliberately
  bare still gives up its numbers on demand.
• Shake to see the seconds or the full date, without leaving the watchface.
• Three configurable bottom-row widgets (left/middle/right): date, weather,
  sunrise/sunset, battery (graphical glyph + %), heart rate, the next
  alarm within 24 hours, or one of your complications.
• Complications: the readings you pick in the Pebble app (Settings →
  Plugins → Complications) — next event, phone battery, anything a plugin
  offers — in any widget slot or tile. The settings page names each one as
  it is in the Pebble app, and a tile shows what a reading is about: one
  complication for a Kimai timer gives its time, activity and project. Needs
  Pebble app 2.0 or later.
• Now playing (Android): shake your wrist and a card rises with the album
  art, the song title and the artist. The face shrinks above it, as it does
  for a Timeline peek, and slides back after five seconds.
• Tile card: or let a shake shrink the face to one row and fill the screen
  with five tiles of your choice — widgets or complications, each with an
  icon, a large value and what it is about — with the current song and its
  album art on top while one plays. It stays eight seconds; shake again to
  close it sooner.
• Live preview in the settings: the face, and the card, drawn with your
  choices as you make them, before you save — kept in view while you
  scroll.
• 12-colour accent palette, 8 hour/minute contrast schemes including
  accent-tinted variants tuned for e-paper.
• Metric or imperial: distance follows your watch's own measurement setting,
  or pin it to kilometres or miles.
• Automatic status icons: Quiet Time and Bluetooth-disconnected indicators.
• Weather from the Pebble app's own weather (the same provider and reading
  as the watch's weather app), with Open-Meteo as the fallback — no API key,
  no account. Persists across launches so returning to the face never
  flashes a placeholder.
• English, Nederlands, Français, Deutsch and Español — for the date and for
  the settings page, or following your watch's own language.

CUSTOM JSON METRIC
Point "Custom 1" or "Custom 2" at a url returning
`{"items":[{"name":"...","value":0-100}]}` (item 0 → Custom 1, item 1 →
Custom 2) to track anything you can turn into a percentage — a self-hosted
stat, a script's output, whatever you track. The url stays on your phone and
is never sent to the watch; only the resulting percentage and a matching
icon (hourglass / burst / generic gauge, picked from the item's name) cross
Bluetooth. Refreshed every few minutes; oversized or malformed responses are
refused rather than parsed.

PERMISSIONS
Location and Internet (api.open-meteo.com) for the fallback weather, Health
for the step, calorie, distance and heart-rate readouts, and — optional,
only asked when you turn on the now-playing card — ReadMusic.

PRIVACY
Weather comes from the Pebble app, or is fetched by your phone from
Open-Meteo using your location; nothing else leaves the watch. The song,
artist and album art are read from your phone and only shown, never stored. Health data is read on the watch and
never transmitted. If you configure a custom JSON url, the url itself stays in
your phone's storage — only the fetched percentage reaches the watch.

Works on Pebble Time 2 (Emery), Pebble Round 2 (Gabbro) and Pebble 2 Duo
(Flint; no colour, so no album art).

WHAT'S NEW IN 1.12.0
A live preview of the face and the shake's card at the top of the settings
page. The settings now name each complication as it is in the Pebble app, a
second shake closes the card, the 2 Duo gets two tiles to a row, and the
"tap" settings are called "Shaking shows" — the flick of the wrist they
always meant. Since 1.10: the tile card, all five complications with icons,
and a label under each saying what it is about.

**Category:** Watchfaces
**Icons:** store/icon-80.png, store/icon-144.png (generated by tools/, see README)
**Screenshots:** store/screenshots/ — 01 default (vertical, steps), 02 light
theme with two bars, 03 horizontal layout, 04 daylight remaining, 05 the bottom
widget row, 06 shake-to-reveal with the seconds, 07 complications in the widget row, 08 the
now-playing card, 09 the tile card, 10 the tile card with a song (gabbro/ has
07–10 for the Round 2). The full set of variants stays in
the repository root (demi_*.png) for the README.
