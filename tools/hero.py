# 正義哥:洋紅幕去背 → src/img/hero_faces.png(6 表情橫排)與 hero_title.png
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def key(path):
    f = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    sp = np.minimum(r, b) - g
    a = np.clip(1 - (sp - 30) / 70, 0, 1)
    k = np.maximum(sp - 8, 0); f[..., 0] -= k; f[..., 2] -= k   # 去掉邊緣洋紅
    return f, a

def small(f, a, w, h):
    pm = np.dstack([f * a[..., None], a * 255]).clip(0, 255).astype(np.uint8)
    im = np.asarray(Image.fromarray(pm, 'RGBA').resize((w, h), Image.BOX)).astype(np.float32)
    al = im[..., 3:] / 255
    rgb = np.where(al > .05, im[..., :3] / np.maximum(al, .05), 0)
    on = al[..., 0] > .5
    lab, n = nd.label(on, np.ones((3, 3))); size = nd.sum(on, lab, range(1, n + 1))
    on &= ~np.isin(lab, 1 + np.flatnonzero(size < 12))
    return np.dstack([rgb * on[..., None], on * 255]).clip(0, 255).astype(np.uint8)

def save(arr, name):
    p = f'{ROOT}/src/img/{name}.png'
    Image.fromarray(arr, 'RGBA').quantize(160, method=Image.FASTOCTREE, dither=Image.NONE).save(p, optimize=True)
    print(name, arr.shape, os.path.getsize(p) // 1024, 'KB')

f, a = key(f'{ROOT}/art/hero2_faces.jpg')
h, w = a.shape[0] // 2, a.shape[1] // 3; cells = []
for i in range(6):
    y, x = i // 3 * h, i % 3 * w; m = 6          # 避開格線
    cf, ca = f[y + m:y + h - m, x + m:x + w - m], a[y + m:y + h - m, x + m:x + w - m]
    s = ca.shape[0]; cells.append(small(cf[:, -s:], ca[:, -s:], 240, 240))
save(np.hstack(cells), 'hero_faces')
f, a = key(f'{ROOT}/art/hero2_title.jpg')
ys, xs = np.where(a > .6); f, a = (v[ys.min():ys.max() + 1, xs.min():xs.max() + 1] for v in (f, a))
save(small(f, a, round(a.shape[1] * 560 / a.shape[0]), 560), 'hero_title')
