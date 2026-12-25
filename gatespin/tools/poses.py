# Cuts the painted arcade sheets (three poses in a row, transparent PNG) into art/act-NAME.webp and writes js/poses.js.
#   python3 tools/poses.py FOLDER_WITH_PNGS
# Heroes face right: ready, wind up, strike. Enemies face left: march, strike, knocked back.
# Every pose stands on the same line in its cell. js/poses.js holds [cell width, cell height, foot x, foot y, body height].
import sys, json, pathlib
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd
BOSS = 'slimeking titan conductor queen dragon king'.split()
OUT = pathlib.Path(__file__).parent.parent
def tops(m):  # first row from the top with a solid stretch of body in it, so raised blades and feathers do not count
    H = m.shape[0]; need = max(6, int(H * .13))
    for y in range(H):
        r = np.flatnonzero(m[y])
        if len(r) and max(len(s) for s in np.split(r, np.flatnonzero(np.diff(r) > 2) + 1)) >= need: return y
    return 0
def split(a, n):  # which pose every pixel belongs to
    k = 4; m = np.asarray(a.getchannel('A').reduce(k)) > 20; lab, c = nd.label(m, np.ones((3, 3))); W = m.shape[1]
    size = nd.sum(m, lab, range(1, c + 1)); big = [i + 1 for i in np.argsort(-size) if size[i] > size.max() * .3][:n]
    own = np.full(m.shape, -1)
    if len(big) == n:
        cx = {b: nd.center_of_mass(lab == b)[1] for b in big}; big.sort(key=cx.get); dist = np.stack([nd.distance_transform_edt(lab != b) for b in big]); near = dist.argmin(0)
        for i in range(1, c + 1):
            p = lab == i; own[p] = big.index(i) if i in big else np.bincount(near[p], minlength=n).argmax()
    else:  # poses that touch are parted at the emptiest column
        col = m.sum(0); cut = [0] + [int(W * j / n - W * .07 + np.argmin(col[int(W * j / n - W * .07):int(W * j / n + W * .07)])) for j in range(1, n)] + [W]; print('  parted by column', cut)
        for j in range(n): own[:, cut[j]:cut[j + 1]][m[:, cut[j]:cut[j + 1]]] = j
    return own, k
def poses(a, n=3):
    own, k = split(a, n); r = []
    for j in range(n):
        q = nd.binary_dilation(own == j, iterations=2) & ((own == j) | (own == -1)); al = Image.fromarray((q * 255).astype('uint8')).resize(a.size, Image.BILINEAR); b = a.copy(); A = np.minimum(np.asarray(a.getchannel('A')), np.asarray(al)); A = np.where(A < 8, 0, A); b.putalpha(Image.fromarray(A.astype('uint8'))); r.append(b.crop(b.getchannel('A').getbbox()))
    return r
def make(f):
    n = f.stem; a = Image.open(f).convert('RGBA'); enemy = f.name in FOES; P = poses(a); m0 = np.asarray(P[0].getchannel('A').reduce(2)) > 40; body = P[0].height - tops(m0) * 2
    k = (430 if n in BOSS else 330) / body; P = [p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS) for p in P]; box = []
    for j, p in enumerate(P):
        m = np.asarray(p.getchannel('A')) > 60; low = np.flatnonzero(m[int(p.height * .86):].any(0)); x = p.width / 2 if enemy and j == 2 else (low[0] + low[-1]) / 2; box.append((x, p.width - x, p.height))
    L = int(max(b[0] for b in box)) + 4; R = int(max(b[1] for b in box)) + 4; T = max(b[2] for b in box) + 4; S = Image.new('RGBA', ((L + R) * 3, T + 4))
    for j, p in enumerate(P): S.alpha_composite(p, (round(j * (L + R) + L - box[j][0]), T - p.height))
    o = OUT / 'art' / f'act-{n}.webp'; S.save(o, quality=82, method=5); return n, [L + R, T + 4, L, T, round(body * k)], o.stat().st_size
FOES = {x + '.png' for x in 'slime goblin hound bigslime spider beetle thief bat shaman ogre drummer knight'.split() + BOSS}
def props(f):
    r = {}
    for n, p in zip(['jar', 'broken', 'buns', 'loot'], poses(Image.open(f / 'props.png').convert('RGBA'), 4)): k = 200 / max(p.size); p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS).save(OUT / 'art' / f'prop-{n}.webp', quality=84)
    g = Image.open(f / 'gate.png').convert('RGBA'); g = g.crop(g.getchannel('A').getbbox()); g.resize((round(g.width * 640 / g.height), 640), Image.LANCZOS).save(OUT / 'art' / 'prop-gate.webp', quality=82)
    for s in f.glob('stage-*.png'): im = Image.open(s).convert('RGB'); im.resize((1800, round(1800 * im.height / im.width)), Image.LANCZOS).save(OUT / 'art' / (s.stem + '.webp'), quality=76, method=6)
if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1]); fs = [f for f in sorted(d.glob('*.png')) if not f.stem.startswith('stage-') and f.stem not in ('props', 'gate')]
    with Pool(4) as p: q = p.apply_async(props, (d,)); r = p.map(make, fs, 1); q.get()
    (OUT / 'js' / 'poses.js').write_text('// Made by tools/poses.py: cell width, cell height, foot x, foot y and body height of every arcade sheet.\n(globalThis.MM ??= {}).POSES = ' + json.dumps({n: m for n, m, _ in r}, separators=(',', ':')) + ';\n'); print(len(r), 'sheets', sum(s for *_, s in r) // 1024, 'KB', {n: m for n, m, _ in r})
