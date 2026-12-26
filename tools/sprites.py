# 把 art/ 的綠幕六格圖去背、對齊腳底、縮成遊戲用圖集(4x2 格)
# 格子:0 待機 1 走路 2 背影 3 被擊飛 4 跪哭 5 生氣攻擊 6 走路(換腳) 7 背影(換腳)
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CELL, FOOT, TALL = 288, 14, 236  # 格子邊長、腳底離格底、站立身高(像素)
NAMES = ['uncle', 'office', 'punk', 'worker', 'lolli', 'grandma', 'tea', 'phone', 'boss', 'driver', 'chef', 'vape', 'rider', 'grandpa', 'volunteer',
  'boss2', 'sales', 'eater', 'intern', 'tourist', 'gym', 'lady', 'chief', 'squid', 'dogman', 'boss3', 'boss4', 'gamer', 'insure', 'dancer', 'quiet', 'video']
SEATED = [f'hsr_{n}' for n in 'spread young recline auntie call gossip video karaoke student laptop nurse bento sleepy reader whisper dad'.split()]  # 高鐵乘客:0、1 坐著 2 坐好 3 飛 4 哭 5 站起來生氣
ALONE = ['eater', 'lady', 'chief']  # 待機格只留人,丟出去的垃圾由遊戲產生

def key(rgb):
    f = rgb.astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]
    spill = g - np.maximum(r, b)
    a = np.clip(1 - (spill - 24) / 60, 0, 1)
    f[..., 1] = np.minimum(g, np.maximum(r, b) + 4)
    return f, a

def figure(rgb, big=.02):
    f, a = key(rgb)
    lab, n = nd.label(a > .6)
    size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = np.isin(lab, 1 + np.flatnonzero(size > size.max() * big))
    a = a * nd.binary_dilation(keep, iterations=2)
    ys, xs = np.where(a > .6)
    return f, a, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)

def shrink(f, a, box, s, w, h, ox, oy):
    x0, y0, x1, y1 = box
    f, a = f[y0:y1, x0:x1], a[y0:y1, x0:x1]
    tw, th = max(1, round((x1 - x0) * s)), max(1, round((y1 - y0) * s))
    pm = np.dstack([f * a[..., None], a * 255]).clip(0, 255).astype(np.uint8)
    im = np.asarray(Image.fromarray(pm, 'RGBA').resize((tw, th), Image.BOX)).astype(np.float32)
    al = im[..., 3:] / 255
    rgb = np.where(al > .05, im[..., :3] / np.maximum(al, .05), 0)
    out = np.zeros((h, w, 4), np.float32); out[..., :3] = (22, 18, 44)
    X, Y = round(ox - tw * 0), round(oy - th)
    for y in range(th):
        for x in range(tw):
            if al[y, x, 0] > .5 and 0 <= Y + y < h and 0 <= X + x < w: out[Y + y, X + x] = [*rgb[y, x], 255]
    return out

def legs(c, k=.16):  # 下半身左右互換,做出另一隻腳往前的格
    o = c.copy(); H = CELL - FOOT; top = H - int(TALL * .40)
    body = c[top - 6:top + 6, :, 3] > 0; xs = np.where(body.any(0))[0]
    mid = int(round((xs.min() + xs.max()) / 2)) if len(xs) else CELL // 2
    half = int(TALL * k)
    o[top:, mid - half:mid + half] = c[top:, mid - half:mid + half][:, ::-1]
    lab, n = nd.label(o[..., 3] > 0, np.ones((3, 3))); size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    o[np.isin(lab, 1 + np.flatnonzero(size < 60)), 3] = 0   # 清掉拼接留下的碎點
    return o

for n in sys.argv[1:] or NAMES + SEATED:
    im = np.asarray(Image.open(f'{ROOT}/art/{n}.jpg').convert('RGB'))
    h, w = im.shape[0] // 2, im.shape[1] // 3
    cells, s = [], None; sit = n in SEATED
    if sit: b = figure(im[h:, w * 2:])[2]; s = TALL / (b[3] - b[1])
    for i in range(6):
        f, a, b = figure(im[i // 3 * h:(i // 3 + 1) * h, i % 3 * w:(i % 3 + 1) * w], .5 if i == 0 and n in ALONE else .02)
        if s is None: s = TALL / (b[3] - b[1])
        xs = np.where(a[b[1]:b[3]] > .6)[1]; cx = np.median(xs)   # 以身體重心置中
        k = s * (.84 if sit and i < 3 else 1)  # 坐著的圖畫得偏高,縮一點
        cells.append(shrink(f, a, b, k, CELL, CELL, CELL / 2 - (cx - b[0]) * k, CELL - FOOT))
    k = .105 if n in ('office', 'boss4') else .16
    if not sit: cells += [legs(cells[1], k), legs(cells[2], k)]
    sheet = np.zeros((CELL * 2, CELL * 4, 4), np.uint8)
    for i, c in enumerate(cells): sheet[i // 4 * CELL:(i // 4 + 1) * CELL, i % 4 * CELL:(i % 4 + 1) * CELL] = c.clip(0, 255)
    os.makedirs(f'{ROOT}/src/img', exist_ok=True)
    out = Image.fromarray(sheet, 'RGBA').quantize(96, method=Image.FASTOCTREE, dither=Image.NONE)
    out.save(f'{ROOT}/src/img/{n}.png', optimize=True)
    print(n, os.path.getsize(f'{ROOT}/src/img/{n}.png') // 1024, 'KB')
