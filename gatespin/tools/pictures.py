# Turns the big painted pictures (transparent PNG) into the square files the game loads from art/.
#   python3 tools/pictures.py FOLDER_WITH_PNGS
# People stand with their feet at 90% of the height. Enemies are fitted into a box each,
# so a rebel stays small and a general stays big. It ends by printing GHOST_EYES for js/art.js.
import sys, pathlib
from multiprocessing import Pool
from PIL import Image
FEET, TALL = .90, .86   # where the feet stand, tallest a figure may be
CAST = 'you wren bram tessa iggy odile linnea aurel pike sable clunk'.split()
ICONS = {'wild': .86, 'coin': .72, 'curse': .74}   # rune pictures, centred: how much of the tile they fill
# box as left, top, right, bottom out of 640, then the eyes as a share of the painted figure
MONS = {
    'slime': (110, 120, 540, 550, (.305, .177), (.375, .17)), 'goblin': (90, 80, 570, 552, (.264, .288), (.362, .279)),
    'hound': (30, 60, 610, 552, (.496, .208), (.557, .196)), 'bigslime': (50, 50, 590, 562, (.30, .225), (.72, .225)),
    'spider': (90, 90, 570, 556, (.326, .285), (.413, .279)), 'beetle': (90, 70, 570, 556, (.314, .452), (.519, .442)),
    'thief': (110, 80, 560, 552, (.254, .192), (.322, .183)), 'bat': (0, 110, 639, 480, (.362, .493), (.392, .486)),
    'shaman': (90, 50, 570, 560, (.456, .34), (.539, .333)), 'ogre': (5, 30, 635, 566, (.563, .128), (.612, .12)),
    'drummer': (50, 40, 600, 562, (.483, .202), (.547, .198)), 'knight': (100, 30, 580, 564, (.458, .225), (.506, .223)),
    'slimeking': (15, 5, 625, 588, (.485, .148), (.544, .144)), 'titan': (15, 5, 625, 588, (.443, .129), (.50, .127)),
    'conductor': (5, 5, 635, 588, (.514, .183), (.552, .181)), 'queen': (10, 5, 630, 588, (.454, .148), (.493, .146)),
    'dragon': (5, 0, 635, 590, (.412, .46), (.52, .106), (.558, .104)), 'king': (5, 5, 635, 590, (.492, .14), (.523, .142)),
}
BIG = CAST + ['king', 'slimeking', 'titan', 'conductor', 'queen', 'dragon']
GENS = 'xiahouyuan taishici huangzhong sunshangxiang zhoutai zhangfei caocao zhaoyun huaxiong dianwei guanyu lubu zhurong zhangjiao luxun zhouyu xiaoqiao huatuo liubei diaochan pangtong zhenji simayi zhugeliang machao ganning huanggai caiwenji huangyueying zhangliao sunce sunquan pangde weiyan xiahoudun jiangwei daqiao zuoci guojia'.split()
BIG += GENS
# The splash pictures (card-NAME) are 600 by 900 and the summon hall 900 by 1350.
# Places are wide pictures, and the title is cropped to its letters. The menu icons (ui-*) fill their square.
PLACES = 'city harbour metro spire keep throne'.split()
UI = 'crew ups book awards daily gem heart deck heroes scroll silver chest chestopen march fight'.split()
WIDE = {f'road{i}': 1440 for i in range(6)} | {'map': 1000}   # the marching road (it repeats sideways) and the world map
out = pathlib.Path(__file__).parent.parent / 'art'; out.mkdir(exist_ok=True)
def make(f):
    eyes = None; n = f.stem
    if n in WIDE:
        im = Image.open(f).convert('RGB'); w = WIDE[n]; o = out / (n + '.webp'); im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(o, quality=76, method=6); return n, None, o.stat().st_size
    if n in PLACES or n == 'logo':
        im = Image.open(f); im = im.convert('RGB') if n in PLACES else im.convert('RGBA').crop(im.convert('RGBA').getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
        w = 1440 if n in PLACES else 1280; o = out / (('place-' if n in PLACES else '') + n + '.webp'); im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(o, quality=80, method=6); return n, None, o.stat().st_size
    if n == 'hall' or n.startswith('card-'):
        im = Image.open(f).convert('RGB'); w = 900 if n == 'hall' else 600; h = w * 3 // 2; k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x = (im.width - w) // 2; y = (im.height - h) // 2; o = out / (n + '.webp'); im.crop((x, y, x + w, y + h)).save(o, quality=82, method=6); return n, None, o.stat().st_size
    ui = n in UI; S = 144 if ui else 640 if n in BIG else 256 if n in ICONS else 448
    im = Image.open(f).convert('RGBA'); im = im.reduce(max(1, min(im.size) // 1000)); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    if n in MONS:
        l, t, r, b = (v * S / 640 for v in MONS[n][:4]); k = min((r - l) / im.width, (b - t) / im.height) * 1.04
        if k * im.width > S: k = S / im.width
        if k * im.height > b: k = b / im.height
        w, h = round(im.width * k), round(im.height * k)
        x = min(max(0, round((l + r - w) / 2)), S - w); y = round((t + b - h) / 2 if n == 'bat' else b - h)
        eyes = [[round((x + ex * w) / S * 124 - 62, 1), round((y + ey * h) / S * 124 - 62, 1)] for ex, ey in MONS[n][4:]]
    else:
        a = .98 if ui else ICONS.get(n); k = min(S * (a or TALL) / im.height, S * (a or .98) / im.width)
        w, h = round(im.width * k), round(im.height * k); x = (S - w) // 2; y = (S - h) // 2 if a else round(S * FEET) - h
    im = im.resize((w, h), Image.LANCZOS); sq = Image.new('RGBA', (S, S)); sq.alpha_composite(im, (x, max(0, y)))
    o = out / (('ui-' if ui else '') + n + '.webp'); sq.save(o, quality=84, method=6); return n, eyes, o.stat().st_size
if __name__ == '__main__':
    with Pool(3) as p: done = p.map(make, sorted(f for f in pathlib.Path(sys.argv[1]).glob('*.png') if f.stem not in ('key', 'gate')))
    print(len(done), 'pictures,', sum(d[2] for d in done) // 1024, 'KB'); print('GHOST_EYES =', {n: e for n, e, _ in done if e})
