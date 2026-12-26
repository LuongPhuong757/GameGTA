# The pictures of rooms.py on one sheet: data/street/rooms.webp.
#   python -I tools/street/front.py <folder of 00.png ...> <out folder>
import sys
from PIL import Image
W, H = 768, 480
page = Image.new('RGB', (4*W, 4*H))
for k in range(16):
    page.paste(Image.open(f'{sys.argv[1]}/{k:02d}.png').convert('RGB').resize((W, H), Image.LANCZOS), (k % 4*W, k//4*H))
page.save(sys.argv[2]+'/rooms.webp', quality=82, method=6)
