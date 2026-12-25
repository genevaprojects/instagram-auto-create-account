# Turns the big painted pictures (transparent PNG) into the square files the game loads from art/.
#   python3 tools/pictures.py FOLDER_WITH_PNGS
# People stand with their feet at 90% of the height. Monsters are fitted into the box their first drawing used,
# so a slime stays small and a dragon stays big. It ends by printing GHOST_EYES for js/art.js.
import sys, pathlib
from multiprocessing import Pool
from PIL import Image
FEET, TALL = .90, .86   # where the feet stand, tallest a figure may be
CAST = 'you wren bram tessa iggy odile linnea aurel pike sable clunk'.split()
ICONS = {'wild': .86, 'coin': .72, 'curse': .74}   # rune pictures, centred: how much of the tile they fill
# box as left, top, right, bottom out of 640, then the eyes as a share of the painted figure
MONS = {
    'slime': (149, 245, 490, 546, (.25, .39), (.63, .41)), 'goblin': (56, 163, 583, 543, (.415, .33), (.615, .32)),
    'hound': (55, 96, 524, 543, (.13, .39), (.35, .39)), 'bigslime': (99, 176, 540, 546, (.33, .25), (.56, .25)),
    'spider': (53, 194, 586, 570, (.41, .54), (.58, .54)), 'beetle': (88, 87, 551, 549, (.25, .55), (.45, .54)),
    'thief': (175, 97, 554, 548, (.44, .25), (.63, .28)), 'bat': (14, 139, 625, 461, (.40, .45), (.52, .45)),
    'shaman': (181, 46, 533, 564, (.41, .33), (.56, .32)), 'ogre': (34, 81, 639, 563, (.22, .20), (.33, .20)),
    'drummer': (78, 65, 561, 553, (.48, .27), (.59, .27)), 'knight': (148, 86, 585, 564, (.45, .28), (.53, .28)),
    'slimeking': (48, 30, 591, 587, (.37, .49), (.63, .49)), 'titan': (0, 57, 639, 585, (.45, .19), (.55, .19)),
    'conductor': (109, 49, 615, 590, (.40, .30), (.56, .29)), 'queen': (47, 0, 603, 580, (.46, .30), (.55, .30)),
    'dragon': (0, 14, 639, 585, (.42, .20)),
}
BIG = CAST + ['king', 'slimeking', 'titan', 'conductor', 'queen', 'dragon']
GENS = 'xiahouyuan taishici huangzhong sunshangxiang zhoutai zhangfei caocao zhaoyun huaxiong dianwei guanyu lubu zhurong zhangjiao luxun zhouyu xiaoqiao huatuo liubei diaochan pangtong zhenji simayi zhugeliang'.split()
BIG += GENS
# The splash pictures (card-NAME) are 600 by 900 and the summon hall 900 by 1350.
# Places are wide pictures, and the title is cropped to its letters. The menu icons (ui-*) fill their square.
PLACES = 'city harbour metro spire keep throne'.split()
UI = 'crew ups book awards daily gem heart deck heroes scroll'.split()
out = pathlib.Path(__file__).parent.parent / 'art'; out.mkdir(exist_ok=True)
def make(f):
    eyes = None; n = f.stem
    if n in PLACES or n == 'logo':
        im = Image.open(f); im = im.convert('RGB') if n in PLACES else im.convert('RGBA').crop(im.convert('RGBA').getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
        w = 1440 if n in PLACES else 1280; o = out / (('place-' if n in PLACES else '') + n + '.webp'); im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(o, quality=80, method=6); return n, None, o.stat().st_size
    if n == 'hall' or n.startswith('card-'):
        im = Image.open(f).convert('RGB'); w = 900 if n == 'hall' else 600; h = w * 3 // 2; k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x = (im.width - w) // 2; y = (im.height - h) // 2; o = out / (n + '.webp'); im.crop((x, y, x + w, y + h)).save(o, quality=82, method=6); return n, None, o.stat().st_size
    ui = n in UI; S = 144 if ui else 320 if n == 'gate' else 640 if n in BIG else 256 if n in ICONS else 448
    im = Image.open(f).convert('RGBA'); im = im.reduce(max(1, min(im.size) // 1000)); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    if n in MONS:
        l, t, r, b = (v * S / 640 for v in MONS[n][:4]); k = min((r - l) / im.width, (b - t) / im.height) * 1.04
        if k * im.width > S: k = S / im.width
        if k * im.height > b: k = b / im.height
        w, h = round(im.width * k), round(im.height * k)
        x = min(max(0, round((l + r - w) / 2)), S - w); y = round((t + b - h) / 2 if n == 'bat' else b - h)
        eyes = [[round((x + ex * w) / S * 124 - 62, 1), round((y + ey * h) / S * 124 - 62, 1)] for ex, ey in MONS[n][4:]]
    else:
        a = .98 if ui or n == 'gate' else ICONS.get(n); k = min(S * (a or TALL) / im.height, S * (a or .98) / im.width)
        w, h = round(im.width * k), round(im.height * k); x = (S - w) // 2; y = (S - h) // 2 if a else round(S * FEET) - h
    im = im.resize((w, h), Image.LANCZOS); sq = Image.new('RGBA', (S, S)); sq.alpha_composite(im, (x, max(0, y)))
    o = out / (('ui-' if ui else '') + n + '.webp'); sq.save(o, quality=84, method=6); return n, eyes, o.stat().st_size
if __name__ == '__main__':
    with Pool(3) as p: done = p.map(make, sorted(pathlib.Path(sys.argv[1]).glob('*.png')))
    print(len(done), 'pictures,', sum(d[2] for d in done) // 1024, 'KB'); print('GHOST_EYES =', {n: e for n, e, _ in done if e})
