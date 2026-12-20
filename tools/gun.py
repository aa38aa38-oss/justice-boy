# 第一人稱水槍砲 art/gun.jpg(洋紅底)→ src/img/gun.png 去背
import os
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
f = np.asarray(Image.open(f'{R}/art/gun.jpg').convert('RGB')).astype(np.float32)
m = np.minimum(f[..., 0], f[..., 2]) - f[..., 1]                 # 洋紅程度
a = np.clip(1 - (m - 70) / 110, 0, 1)
k = np.clip(m - 18, 0, None) * (a < 1)                            # 邊緣去紫
f[..., 0] -= k; f[..., 2] -= k
ys, xs = np.where(a > .5); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); print(f.shape, box)
pm = np.dstack([f * a[..., None], a * 255]).clip(0, 255).astype(np.uint8)
im = Image.fromarray(pm, 'RGBA').crop(box); w = 1100; h = round(im.height * w / im.width)
im = np.asarray(im.resize((w, h), Image.BOX)).astype(np.float32); al = im[..., 3:] / 255
out = np.dstack([np.where(al > .02, im[..., :3] / np.maximum(al, .02), 0), im[..., 3]]).clip(0, 255).astype(np.uint8)
Image.fromarray(out, 'RGBA').quantize(200, method=Image.FASTOCTREE, dither=Image.NONE).save(f'{R}/src/img/gun.png', optimize=True)
print(w, h, os.path.getsize(f'{R}/src/img/gun.png') // 1024, 'KB')
