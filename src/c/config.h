#pragma once
#include <pebble.h>

// Persist storage keys (independent of the AppMessage message keys).
#define PERSIST_ACCENT_COLOR   1
#define PERSIST_PROGRESS_TYPE  2
#define PERSIST_TEMP_UNIT      6
#define PERSIST_LANGUAGE       8
#define PERSIST_CLOCK_SCHEME   9
#define PERSIST_CLOCK_24H      10
#define PERSIST_WEATHER_ACCENT 11
#define PERSIST_WIDGET_LEFT    12
#define PERSIST_WIDGET_MID     13
#define PERSIST_WIDGET_RIGHT   14
#define PERSIST_BATTERY_PCT    15
#define PERSIST_LAYOUT_MODE    16
#define PERSIST_PROGRESS_INFO  17
#define PERSIST_WEATHER_TEMP   18
#define PERSIST_WEATHER_COND   19
#define PERSIST_WEATHER_TIME   20
#define PERSIST_PROGRESS_SWAP  21
#define PERSIST_PROGRESS_TYPE_2 22
#define PERSIST_PROGRESS_INFO_MODE 23  // replaces the bool at PERSIST_PROGRESS_INFO
#define PERSIST_ACCENT_2_ENABLE 24
#define PERSIST_ACCENT_COLOR_2  25
#define PERSIST_CUSTOM1_VALUE   26
#define PERSIST_CUSTOM1_ICON    27
#define PERSIST_CUSTOM2_VALUE   28
#define PERSIST_CUSTOM2_ICON    29
#define PERSIST_CUSTOM_TIME     30  // shared staleness timestamp for both custom slots
#define PERSIST_SUNRISE         31  // minutes since local midnight
#define PERSIST_SUNSET          32
#define PERSIST_GOAL_STEPS      33
#define PERSIST_GOAL_KCAL       34
#define PERSIST_GOAL_DIST       35  // always meters, whatever unit the user typed
#define PERSIST_DIST_UNIT       36
#define PERSIST_PACE_MARK       37
#define PERSIST_TAP_MODE        38
#define PERSIST_TAP_BARS        39
#define PERSIST_THEME           40
#define PERSIST_COMPL_1         41  // complication texts, one key per slot
#define PERSIST_COMPL_2         42
#define PERSIST_COMPL_3         43
#define PERSIST_COMPL_TIME      44  // shared staleness timestamp for all five
#define PERSIST_COMPL_4         45
#define PERSIST_COMPL_5         46
#define PERSIST_CARD_TILES      47  // CARD_TILES bytes, one WIDGET_* per tile
#define PERSIST_CARD_MUSIC      48
#define PERSIST_COMPL_KINDS     49  // COMPL_COUNT bytes, one COMPL_KIND_* each
#define PERSIST_COMPL_LABEL_1   50  // 50..54: the name of each complication
#define PERSIST_COMPL_DETAIL_1  55  // 55..59: its extra line
#define PERSIST_COMPL_ICON_1    60  // 60..64: its icon, w, h, 16 palette bytes, pixels

// Layout modes: hours above minutes with a horizontal bar between them, hours
// beside minutes split by a vertical bar, or hours beside minutes framed by two
// horizontal bars (each showing its own metric).
#define LAYOUT_VERTICAL    0
#define LAYOUT_HORIZONTAL  1
#define LAYOUT_DUAL        2
#define LAYOUT_COUNT       3

// Bottom-bar widget types (one per slot: left / middle / right).
#define WIDGET_NONE     0
#define WIDGET_DATE     1
#define WIDGET_WEATHER  2
#define WIDGET_BATTERY  3
#define WIDGET_HEART    4
#define WIDGET_SUN      5  // next sunrise or sunset, whichever comes first
#define WIDGET_ALARM    6  // the next alarm, when it rings within a day
// The user's preferred readings from the Pebble app (Settings -> Plugins ->
// Complications), in their order. The phone reads them through the plugin API
// and sends each as short text; the watch never knows what a reading is.
#define WIDGET_COMPL_1  7
#define WIDGET_COMPL_2  8
#define WIDGET_COMPL_3  9
#define WIDGET_COMPL_4  10  // only offered for the shake card's tiles
#define WIDGET_COMPL_5  11
#define WIDGET_COUNT    12

// How many complication slots Demi shows, and the room for each one's text.
// Plugins promise about 7 characters for a shortText; the rest is headroom.
#define COMPL_COUNT     5   // all the Pebble app lets you pick
#define COMPL_TEXT_LEN  16

// What a complication is, as far as the phone can tell from its source's
// name: picks one of Demi's own icons when the plugin sends no icon itself.
#define COMPL_KIND_NONE      0
#define COMPL_KIND_BATTERY   1
#define COMPL_KIND_EVENT     2
#define COMPL_KIND_TIMER     3
#define COMPL_KIND_WEATHER   4
#define COMPL_KIND_STEPS     5
#define COMPL_KIND_HEART     6
#define COMPL_KIND_CALORIES  7
#define COMPL_KIND_DISTANCE  8
#define COMPL_KIND_SUN       9
#define COMPL_KIND_COUNT     10

// A plugin's own icon for a complication, asked for at this size.
#define COMPL_ICON_SIZE  20

// A stored complication is only shown this long after it arrived: past that,
// the phone has been gone too long for "next event" or "phone battery" to
// still be true.
#define COMPL_MAX_AGE_S  (60 * 60)

// Room for the now-playing title and artist (the phone clips them to fit).
#define MUSIC_TEXT_LEN  64

// Album art: the phone asks the plugin for a bitmap of 56 px for the small
// now-playing card and 80 px for the tile card's song row (4-bit palette), and
// the watch refuses anything larger than the latter.
#define MUSIC_ART_SIZE  80

// How much detail sits beside the progressbar.
#define PROGRESS_INFO_NONE  0
#define PROGRESS_INFO_ICON  1
#define PROGRESS_INFO_BOTH  2
#define PROGRESS_INFO_COUNT 3

// Progressbar types. CUSTOM_1/2 are user-defined metrics fetched by the phone
// from a URL the user configures (see index.js fetchCustom) — value + icon
// arrive over AppMessage, independent array slots so either can sit in either
// bar position. DAYLIGHT needs the phone's sunrise/sunset; the four calendar
// types need nothing at all and always have a value.
// New types are appended so a persisted setting keeps meaning what it did.
#define PROGRESS_STEPS     0
#define PROGRESS_BATTERY   1
#define PROGRESS_CALORIES  2
#define PROGRESS_DISTANCE  3
#define PROGRESS_CUSTOM_1  4
#define PROGRESS_CUSTOM_2  5
#define PROGRESS_DAYLIGHT  6
#define PROGRESS_DAY       7
#define PROGRESS_WEEK      8
#define PROGRESS_MONTH     9
#define PROGRESS_YEAR      10
#define PROGRESS_COUNT     11

// Icon shown for a custom metric, picked phone-side from the JSON item's
// "name" field (see index.js customIconFor): a recognized Claude Code usage
// name gets its matching icon, anything else falls back to a generic gauge.
#define CUSTOM_ICON_GAUGE           0
#define CUSTOM_ICON_CLAUDE_SESSION  1
#define CUSTOM_ICON_CLAUDE_WEEK     2
#define CUSTOM_ICON_COUNT           3

// Sentinel meaning "no custom data received yet" (or the stored value expired).
#define CUSTOM_VALUE_NONE  -1

// Stored custom values older than this are discarded on load and treated as
// absent, same reasoning as WEATHER_MAX_AGE_S.
#define CUSTOM_MAX_AGE_S  (3 * 60 * 60)

// Background theme. Every neutral in the face is drawn through a role rather
// than a literal colour (see the col_* helpers in demi.c), so this flips the
// whole face without touching a single icon: the PDCs are recoloured at draw
// time anyway.
#define THEME_DARK   0   // white on black, as Demi has always been
#define THEME_LIGHT  1   // black on white
#define THEME_COUNT  2

// Temperature units.
#define TEMP_CELSIUS     0
#define TEMP_FAHRENHEIT  1
#define TEMP_UNIT_COUNT  2

// Distance units for the distance metric. Health always reports meters; this
// only decides how they are rendered and how a typed goal was meant.
#define DIST_KM          0
#define DIST_MILES       1
#define DIST_UNIT_COUNT  2

// "Follow the watch's own measurement system", resolved through
// health_service_get_measurement_system_for_display(). Same shape as LANG_AUTO.
#define DIST_AUTO        255

#define METERS_PER_MILE  1609

// How the watch reacts to a wrist tap.
#define TAP_OFF      0
#define TAP_SECONDS  1
#define TAP_DATE     2
#define TAP_MUSIC    3  // the song playing on the phone (music/track, Android)
#define TAP_CARD     4  // a card of tiles, with the song on top when one plays
#define TAP_COUNT    5

// The shake card: tiles 1-3 always form the bottom row; the top row is the
// song when the card shows music and one is playing, else tiles 4 and 5.
#define CARD_TILES   5

// Whether a tap also expands the progressbars to icon + value, for wearers who
// keep the bars bare but still want the numbers on demand.
#define DEFAULT_TAP_BARS  false

// How long a tap reveal stays on screen.
#define TAP_REVEAL_MS  5000
// The tile card has more to read, so it stays longer; a shake once it is up
// closes it, though not within the first moment (one shake is several taps).
#define CARD_TILE_MS        8000
#define CARD_CLOSE_GUARD_MS 1200

// A goal of 0 means "use my own daily average" rather than a fixed target.
#define GOAL_AVERAGE  0

// Fallbacks when a goal is set to GOAL_AVERAGE but the watch has no history
// to average yet. These are the targets Demi used for every wearer before
// goals were configurable.
#define FALLBACK_GOAL_STEPS   10000
#define FALLBACK_GOAL_KCAL    600
#define FALLBACK_GOAL_DIST_M  5000

// Sentinel meaning "no sunrise/sunset received yet" (or the stored pair expired).
#define SUN_TIME_NONE  -1

// Sunrise and sunset stay true for the whole day, so they outlive the weather
// they arrive with: a reading from this morning is still correct tonight, a
// temperature from this morning is not.
#define SUN_MAX_AGE_S  (26 * 60 * 60)

// Clock color schemes (hour color / minute color). The high-contrast variants
// (white/white, white/light) read best on the e-paper display.
#define CLOCK_SCHEME_WHITE_GRAY   0  // white hours, dark-gray minutes
#define CLOCK_SCHEME_WHITE_WHITE  1  // white hours, white minutes
#define CLOCK_SCHEME_WHITE_LIGHT  2  // white hours, light-gray minutes (e-paper)
#define CLOCK_SCHEME_LIGHT_WHITE  3  // light-gray hours, white minutes (e-paper)
#define CLOCK_SCHEME_ACCENT_WHITE 4  // accent hours, white minutes
#define CLOCK_SCHEME_WHITE_ACCENT 5  // white hours, accent minutes
#define CLOCK_SCHEME_ACCENT_GRAY  6  // accent hours, dark-gray minutes
#define CLOCK_SCHEME_ACCENT_LIGHT 7  // accent hours, light-gray minutes
#define CLOCK_SCHEME_COUNT 8

// Languages for the weekday/month abbreviations.
// English is index 0 and the fallback: a watch set to a language this face
// does not carry gets English rather than Dutch. Index must match the phone
// side (src/pkjs/config.json LANGUAGE values).
#define LANG_EN  0
#define LANG_NL  1
#define LANG_FR  2
#define LANG_DE  3
#define LANG_ES  4
#define LANG_COUNT 5

// Stored/sent for "follow the watch's own locale".
#define LANG_AUTO 255

// Weather conditions (icon selector), as sent by the JS WMO mapping.
#define WEATHER_SUN          0
#define WEATHER_PARTLY       1
#define WEATHER_CLOUD        2
#define WEATHER_LIGHT_RAIN   3
#define WEATHER_HEAVY_RAIN   4
#define WEATHER_LIGHT_SNOW   5
#define WEATHER_HEAVY_SNOW   6

// Sentinels meaning "no weather data received yet" (or the stored data expired).
// The widget draws nothing in that state rather than inventing a condition.
#define WEATHER_TEMP_NONE  INT32_MIN
#define WEATHER_COND_NONE  -1

// Stored weather older than this is discarded on load and treated as absent.
#define WEATHER_MAX_AGE_S  (3 * 60 * 60)

// Default values. The slot defaults reproduce the previous look:
// date left, weather right, middle empty (battery is opt-in via a slot).
#define DEFAULT_ACCENT_COLOR   0x00FF7F  // GColorMediumSpringGreen
#define DEFAULT_PROGRESS_TYPE  PROGRESS_STEPS
// Second bar (dual layout only): a different metric to the first by default.
#define DEFAULT_PROGRESS_TYPE_2 PROGRESS_BATTERY
#define DEFAULT_TEMP_UNIT      TEMP_CELSIUS
#define DEFAULT_LANGUAGE       LANG_AUTO   // resolved in config_load()
// White hours over light-gray minutes, not dark-gray: the hour/minute hierarchy
// still reads, but the minutes stay legible at a glance, which dark-gray on
// black does not. This is the default every new user sees before touching a
// setting, so it follows the note above rather than contradicting it.
#define DEFAULT_CLOCK_SCHEME   CLOCK_SCHEME_WHITE_LIGHT
#define DEFAULT_CLOCK_24H      true   // NL convention; 12h + AM/PM is opt-in
#define DEFAULT_WEATHER_ACCENT false  // keep per-condition weather colors
#define DEFAULT_WIDGET_LEFT    WIDGET_DATE
#define DEFAULT_WIDGET_MID     WIDGET_NONE
#define DEFAULT_WIDGET_RIGHT   WIDGET_WEATHER
#define DEFAULT_BATTERY_PCT    true   // show the % beside the battery glyph
#define DEFAULT_LAYOUT_MODE    LAYOUT_VERTICAL
#define DEFAULT_PROGRESS_INFO  PROGRESS_INFO_BOTH  // icon + value flanking the bar
#define DEFAULT_PROGRESS_SWAP  false  // icon leads, value trails
#define DEFAULT_ACCENT_2_ENABLE false   // second bar follows the main accent
#define DEFAULT_ACCENT_COLOR_2  0x00FFFF  // GColorCyan, only once enabled
// The goals Demi used to hardcode, now merely the starting point.
#define DEFAULT_GOAL_STEPS     FALLBACK_GOAL_STEPS
#define DEFAULT_GOAL_KCAL      FALLBACK_GOAL_KCAL
#define DEFAULT_GOAL_DIST      FALLBACK_GOAL_DIST_M
#define DEFAULT_DIST_UNIT      DIST_AUTO  // resolved in config_load()
#define DEFAULT_PACE_MARK      false  // opt-in: a second marker on the track
// Off by default: tapping costs nothing, but an unexpected reveal on every
// knock is worse than a feature the user never asked for.
#define DEFAULT_TAP_MODE       TAP_OFF
#define DEFAULT_THEME          THEME_DARK

// All user-configurable state plus the latest weather snapshot.
typedef struct {
  GColor accent_color;
  GColor accent_color_2;  // second bar's color, only when accent_2_enable
  bool   accent_2_enable; // give the dual layout's lower bar its own color
  int    layout_mode;    // LAYOUT_VERTICAL / LAYOUT_HORIZONTAL / LAYOUT_DUAL
  int    progress_type;
  int    progress_type_2; // metric for the lower bar in the dual layout
  int    progress_info;  // PROGRESS_INFO_* : nothing / icon / icon + value
  bool   progress_swap; // trade the icon and value places around the bar
  int    widget_left;   // WIDGET_* type shown in the left bottom slot
  int    widget_mid;    // WIDGET_* type shown in the middle bottom slot
  int    widget_right;  // WIDGET_* type shown in the right bottom slot
  bool   battery_pct;   // show the % label beside the battery widget glyph
  int    temp_unit;
  int    language;
  int    clock_scheme;
  bool   clock_24h;       // true = 24h display, false = 12h with AM/PM
  bool   weather_accent;  // true = draw weather icon in the accent color
  int    dist_unit;      // DIST_KM / DIST_MILES, already resolved from DIST_AUTO
  int    goal_steps;     // GOAL_AVERAGE (0) = use the wearer's own daily average
  int    goal_kcal;
  int    goal_dist_m;    // meters, whichever unit the user typed it in
  bool   pace_mark;      // draw "where you normally are by now" on the track
  int    tap_mode;       // TAP_OFF / TAP_SECONDS / TAP_DATE / TAP_MUSIC / TAP_CARD
  bool   tap_bars;       // a tap also reveals the bars' icon + value
  int    theme;          // THEME_DARK / THEME_LIGHT
  int    weather_temp;       // WEATHER_TEMP_NONE until first fetch
  int    weather_condition;  // WEATHER_SUN / WEATHER_CLOUD / WEATHER_RAIN
  int    sunrise;            // minutes since local midnight, SUN_TIME_NONE if unknown
  int    sunset;
  int    custom1_value;      // CUSTOM_VALUE_NONE until first fetch, else 0-100
  int    custom1_icon;       // CUSTOM_ICON_*
  int    custom2_value;      // CUSTOM_VALUE_NONE until first fetch, else 0-100
  int    custom2_icon;       // CUSTOM_ICON_*
  char   compl_text[COMPL_COUNT][COMPL_TEXT_LEN];  // "" = nothing to show
  char   compl_label[COMPL_COUNT][COMPL_TEXT_LEN]; // what the reading is, for a tile
  char   compl_detail[COMPL_COUNT][COMPL_TEXT_LEN]; // a third line ("" = none): the project
  uint8_t compl_kind[COMPL_COUNT];          // COMPL_KIND_*, for an icon
  uint8_t card_tiles[CARD_TILES]; // WIDGET_* per tile of the shake card
  bool   card_music;              // the shake card's top row is the song
  char   music_title[MUSIC_TEXT_LEN];   // "" = nothing playing
  char   music_artist[MUSIC_TEXT_LEN];
} DemiConfig;

// Returns a pointer to the singleton config (valid after config_load).
DemiConfig *config_get(void);

// Registers a callback fired whenever settings/weather change (redraw hook).
void config_set_change_callback(void (*cb)(void));

// Loads settings from persist storage, falling back to defaults.
void config_load(void);

// Writes the current user settings (not weather) to persist storage.
void config_save(void);

// The current song's album art, or NULL when there is none (or on a watch
// without colour). Owned by config.c; valid until the next inbox message.
GBitmap *config_music_art(void);

// A complication's icon as its plugin drew it, or NULL (then compl_kind picks
// one of Demi's). Owned by config.c.
GBitmap *config_compl_icon(int slot);

// AppMessage inbox handler: applies incoming settings + weather, then redraws.
void config_inbox_received(DictionaryIterator *iter, void *context);
