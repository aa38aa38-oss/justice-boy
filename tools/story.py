# 劇情四格 art/story1.jpg(2x2)→ src/img/story_1..4.jpg
import os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(f'{R}/art/story1.jpg').convert('RGB'); w, h = im.width // 2, im.height // 2
for i in range(4):
    x, y = i % 2 * w, i // 2 * h; p = f'{R}/src/img/story_{i + 1}.jpg'
    im.crop((x + 6, y + 6, x + w - 6, y + h - 6)).resize((800, 450), Image.LANCZOS).save(p, quality=84, optimize=True)
    print(p[-11:], os.path.getsize(p) // 1024, 'KB')
