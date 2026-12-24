# Turns the big painted pictures (transparent PNG) into the square files the game loads from art/.
#   python3 tools/pictures.py FOLDER_WITH_PNGS
import sys, pathlib
from PIL import Image
S, FEET, TALL = 640, .90, .86   # size, where the feet stand, tallest a figure may be
out = pathlib.Path(__file__).parent.parent / 'art'; out.mkdir(exist_ok=True)
for f in sorted(pathlib.Path(sys.argv[1]).glob('*.png')):
    im = Image.open(f).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
    k = min(S * TALL / im.height, S * .98 / im.width)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    sq = Image.new('RGBA', (S, S)); sq.alpha_composite(im, ((S - im.width) // 2, round(S * FEET) - im.height))
    sq.save(out / (f.stem + '.webp'), quality=86, method=6); print(f.stem, (out / (f.stem + '.webp')).stat().st_size // 1024, 'KB')
