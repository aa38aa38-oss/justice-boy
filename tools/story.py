# 劇情四格 art/story1..4.jpg(2x2)→ src/img/story_1..16.jpg
import os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for k in range(4):
    im = Image.open(f'{R}/art/story{k + 1}.jpg').convert('RGB'); w, h = im.width // 2, im.height // 2; e = 6 if k == 0 else 24
    for i in range(4):
        x, y = i % 2 * w, i // 2 * h; p = f'{R}/src/img/story_{k * 4 + i + 1}.jpg'
        im.crop((x + e, y + e, x + w - e, y + h - e)).resize((800, 450), Image.LANCZOS).save(p, quality=84, optimize=True)
        print(p[-11:], os.path.getsize(p) // 1024, 'KB')
# 高鐵四格 art/story_hsr.jpg → story_19..22.jpg
im = Image.open(f'{R}/art/story_hsr.jpg').convert('RGB'); w, h = im.width // 2, im.height // 2
for i in range(4):
    x, y = i % 2 * w, i // 2 * h; im.crop((x + 14, y + 10, x + w - 14, y + h - 12)).resize((800, 450), Image.LANCZOS).save(f'{R}/src/img/story_{19 + i}.jpg', quality=84, optimize=True)
