#!/usr/bin/env python3
"""把 PDF 拆成逐页 WebP，给 src/components/DocPages.tsx 用。

用法：python3 scripts/pdf-to-pages.py <file.pdf> <name> <大宽度> <小宽度> [--text]
  输出到 public/docs/<name>/01-<大宽度>.webp、01-<小宽度>.webp …
  --text：文字为主的文档（论文）。大图用无损 WebP（文字页无损反而更小更清楚），小图仍用有损。
惯例：幻灯片 2400 / 1200；A4 文字文档 1600 / 900 --text。
需要 poppler-utils（pdftoppm）和 Pillow。
"""
import glob, os, subprocess, sys, tempfile
from PIL import Image

pdf, name, big, small = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
text = '--text' in sys.argv
out = os.path.join('public', 'docs', name)
os.makedirs(out, exist_ok=True)
for old in glob.glob(os.path.join(out, '*.webp')):
    os.remove(old)
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['pdftoppm', '-png', '-scale-to-x', str(big), '-scale-to-y', '-1', pdf, os.path.join(tmp, 'p')], check=True)
    files = sorted(glob.glob(os.path.join(tmp, 'p-*.png')))
    for i, f in enumerate(files, 1):
        im = Image.open(f).convert('RGB')
        if text:
            im.save(os.path.join(out, f'{i:02d}-{big}.webp'), 'WEBP', lossless=True, quality=100, method=6)
        else:
            im.save(os.path.join(out, f'{i:02d}-{big}.webp'), 'WEBP', quality=82, method=6)
        im.resize((small, round(im.height * small / im.width)), Image.LANCZOS).save(os.path.join(out, f'{i:02d}-{small}.webp'), 'WEBP', quality=80, method=6)
print(f'{name}: {len(files)} pages, {im.width}x{im.height}')
