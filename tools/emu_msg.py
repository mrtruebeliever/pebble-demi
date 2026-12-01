#!/usr/bin/env python3
"""Sends AppMessages to Demi running in the emulator, as the phone would: for
store screenshots and for testing the card without a phone or plugins.

Run it with pebble-tool's Python (it has libpebble2) and Pillow, while Demi
runs in the emulator:

    PY=$(head -1 ~/.local/bin/pebble | sed 's/^#!//')
    pebble build && pebble install --emulator emery
    $PY tools/emu_msg.py emery TAP_MODE=#4 COMPL_1=1:42 COMPL_LABEL_1=Development \\
        "MUSIC_TITLE=Golden Hour Drive" "MUSIC_ARTIST=The Night Owls" ART80 ICON0
    pebble emu-tap --emulator emery && pebble screenshot --emulator emery

Arguments, sent in one message (ART and ICON each in their own):
  KEY=text      a string, e.g. COMPL_1=1:42
  KEY=#n        an integer, e.g. TAP_MODE=#4
  KEY=@a,b,c    a byte array, e.g. COMPL_KINDS=@3,1,2,0,0
  ART / ART80   a made-up album cover (an abstract sunset), 56 or 80 px
  ICONn         the Kimai plugin's orange stopwatch as complication n's icon (0-4)

Message keys come from build/pebble-demi.pbw, so run `pebble build` first.
"""
import json
import sys
import time
import uuid
import zipfile
from collections import Counter
from pathlib import Path

from libpebble2.communication import PebbleConnection
from libpebble2.communication.transports.websocket import WebsocketTransport
from libpebble2.services.appmessage import AppMessageService, ByteArray, CString, Int32
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SDK = '4.44'

# The stopwatch PebbleKimai's plugin sends (see its src/plugin/index.js).
STOPWATCH = [
    '....................', '.......######.......', '.......######.......',
    '.........##.........', '.........##...#.....', '.......######.##....',
    '.....##########.....', '....###......###....', '....##.......####...',
    '...##.......##.##...', '...##......##...##..', '...##.....##....##..',
    '...##.....##....##..', '...##...........##..', '....##.........##...',
    '....###.......###...', '.....####...####....', '.......#######......',
    '....................', '....................',
]


def cover(size):
    """An abstract sunset cover, reduced to 16 colours of the Pebble's 64."""
    k = size / 56
    im = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(im)
    for y in range(size):
        t = y / (size - 1)
        d.line([(0, y), (size, y)],
               fill=(int(255 * (1 - t) + 40 * t), int(90 * (1 - t) + 20 * t), int(60 * (1 - t) + 120 * t)))
    d.ellipse([16 * k, 14 * k, 40 * k, 38 * k], fill=(255, 220, 80))
    for i in range(4):
        d.rectangle([0, (36 + i * 5) * k, size, (38 + i * 5) * k], fill=(20, 10, 60))
    d.polygon([(0, size), (14 * k, 40 * k), (28 * k, size)], fill=(0, 0, 0))
    d.polygon([(20 * k, size), (40 * k, 34 * k), (size, size)], fill=(10, 10, 30))

    pix = [tuple(round(c / 85) for c in im.getpixel((x, y))) for y in range(size) for x in range(size)]
    pal = [c for c, _ in Counter(pix).most_common(16)]
    near = {c: min(range(len(pal)), key=lambda i: sum((a - b) ** 2 for a, b in zip(c, pal[i])))
            for c in set(pix)}
    idx = [near[c] for c in pix]
    out = bytearray()
    for y in range(size):
        for x in range(0, size, 2):
            out.append((idx[y * size + x] << 4) | idx[y * size + x + 1])
    palette = bytes([0xC0 | (r << 4) | (g << 2) | b for r, g, b in pal] + [0xC0] * (16 - len(pal)))
    return palette, bytes(out)


def stopwatch_pixels():
    out = bytearray()
    for row in STOPWATCH:
        for x in range(0, 20, 2):
            out.append(((row[x] == '#') << 4) | (row[x + 1] == '#'))
    return bytes(out)


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    platform, args = sys.argv[1], sys.argv[2:]
    with zipfile.ZipFile(ROOT / 'build' / 'pebble-demi.pbw') as pbw:
        info = json.loads(pbw.read('appinfo.json'))
    keys = info['appKeys']
    emulators = json.load(open('/tmp/pb-emulator.json'))
    port = emulators[platform][SDK]['pypkjs']['port']

    conn = PebbleConnection(WebsocketTransport('ws://localhost:%d/' % port))
    conn.connect()
    conn.run_async()
    service = AppMessageService(conn)
    app = uuid.UUID(info['uuid'])

    def send(msg):
        service.send_message(app, msg)
        time.sleep(0.8)   # one at a time, as the phone does

    msg = {}
    for arg in args:
        if arg in ('ART', 'ART80'):
            size = 80 if arg == 'ART80' else 56
            palette, pixels = cover(size)
            send({keys['MUSIC_ART_W']: Int32(size), keys['MUSIC_ART_H']: Int32(size),
                  keys['MUSIC_ART_PALETTE']: ByteArray(palette),
                  keys['MUSIC_ART_PIXELS']: ByteArray(pixels)})
        elif arg.startswith('ICON'):
            send({keys['COMPL_ICON_SLOT']: Int32(int(arg[4:])),
                  keys['COMPL_ICON_W']: Int32(20), keys['COMPL_ICON_H']: Int32(20),
                  keys['COMPL_ICON_PALETTE']: ByteArray(bytes([0x00, 0xF4])),
                  keys['COMPL_ICON_PIXELS']: ByteArray(stopwatch_pixels())})
        else:
            name, value = arg.split('=', 1)
            if value.startswith('#'):
                msg[keys[name]] = Int32(int(value[1:]))
            elif value.startswith('@'):
                msg[keys[name]] = ByteArray(bytes(int(x) for x in value[1:].split(',')))
            else:
                msg[keys[name]] = CString(value)
    if msg:
        send(msg)
    print('sent')


if __name__ == '__main__':
    main()
