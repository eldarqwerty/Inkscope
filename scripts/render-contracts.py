"""Turns the fictional contracts into page images with different fonts and quality.

python3 scripts/render-contracts.py <folder with .jsonl> <folder with .ttf> <output> [first row] [rows per category]

Needs Pillow and numpy. Every choice depends only on the contract ID, so runs are repeatable.
"""
import io, json, math, os, random, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# Share of contracts per quality level.
LEVELS = [('clean', 20), ('scan', 25), ('copy', 15), ('photo', 25), ('poor', 15)]
W, H = 1240, 1754  # A4 at 150 dpi
HAND = ('caveat', 'bad-script', 'marck-script', 'comfortaa')
CHARS = {}

def fonts_for(text, folder):
    """Fonts that have every character of this contract."""
    need = {c for c in text if not c.isspace()}
    out = []
    for name in sorted(os.listdir(folder)):
        if not name.endswith('.ttf'):
            continue
        path = os.path.join(folder, name)
        if path not in CHARS:
            CHARS[path] = {}
        known = CHARS[path]
        if any(c not in known for c in need):
            font = ImageFont.truetype(path, 24)
            blank = bytes(font.getmask('\uffff'))
            for c in need - known.keys():
                known[c] = bytes(font.getmask(c)) != blank
        if all(known[c] for c in need):
            out.append(path)
    return out

def wrap(text, font, width):
    lines, line = [], ''
    for word in text.split(' '):
        trial = f'{line} {word}' if line else word
        if line and font.getlength(trial) > width:
            lines.append(line)
            line = word
        else:
            line = trial
    return lines + [line]

def typeset(text, path, r):
    """Draws the text on white A4 pages."""
    name = os.path.basename(path)[:-4]
    size = r.randint(20, 27) + (5 if name == 'caveat' else 0)
    font = ImageFont.truetype(path, size)
    margin = r.randint(90, 160)
    step = int(size * r.uniform(1.25, 1.6))
    centred = r.random() < .6
    pages, y = [], H
    draw = None
    ink = r.choice([(0, 0, 0), (20, 20, 25), (45, 45, 50)])
    for number, paragraph in enumerate(text.split('\n')):
        for line in wrap(paragraph, font, W - 2 * margin):
            if y > H - margin - step:
                pages.append(Image.new('RGB', (W, H), 'white'))
                draw, y = ImageDraw.Draw(pages[-1]), margin
            x = (W - font.getlength(line)) / 2 if number == 0 and centred else margin
            draw.text((x, y), line, font=font, fill=ink)
            y += step
    return pages, name, size

def noise(a, g, sigma):
    small = g.normal(0, sigma, a.shape[:2])
    return a + small[..., None]

def lighting(g, low):
    """A smooth change of brightness across the page."""
    grid = Image.fromarray(g.uniform(low, 1, (4, 3)).astype('float32'))
    return np.asarray(grid.resize((W, H), Image.BICUBIC))[..., None].clip(low * .9, 1.05)

def stamp(img, r):
    """A blue "sample" stamp near the bottom, as on paper contracts."""
    layer = Image.new('RGBA', (260, 260))
    d = ImageDraw.Draw(layer)
    blue = (40, 60, 170, r.randint(90, 160))
    d.ellipse((10, 10, 250, 250), outline=blue, width=6)
    d.ellipse((40, 40, 220, 220), outline=blue, width=3)
    d.text((130, 130), 'ОБРАЗЕЦ', font=STAMP, fill=blue, anchor='mm')
    layer = layer.rotate(r.randint(-30, 30), Image.BICUBIC)
    img.paste(layer, (r.randint(500, 900), r.randint(1200, 1450)), layer)

def perspective(img, r, back):
    """The page as seen by a phone held at an angle."""
    m = 60
    dst = [(r.randint(0, m) + dx * (W - m), r.randint(0, m) + dy * (H - m)) for dx, dy in ((0, 0), (1, 0), (1, 1), (0, 1))]
    src = [(0, 0), (W, 0), (W, H), (0, H)]
    rows, rhs = [], []
    for (x, y), (u, v) in zip(dst, src):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        rhs += [u, v]
    coef = np.linalg.solve(np.array(rows, float), np.array(rhs, float))
    return img.transform((W, H), Image.PERSPECTIVE, coef, Image.BICUBIC, fillcolor=back)

def shrink(img, r):
    scale = r.uniform(.78, .95)
    return img.resize((int(W * scale), int(H * scale)), Image.LANCZOS)

def degrade(img, level, r, g):
    """Returns the damaged page, JPEG quality and what was done."""
    done = {}
    if level == 'clean':
        return shrink(img.convert('L'), r), 80, done
    if r.random() < .3:
        stamp(img, r)
        done['stamp'] = True
    angle = r.uniform(-1.5, 1.5) if level != 'poor' else r.uniform(-3, 3)
    done['angle'] = round(angle, 2)
    img = img.rotate(angle, Image.BICUBIC, fillcolor='white')
    if level == 'scan':
        paper = np.array([r.randint(238, 255), r.randint(236, 252), r.randint(222, 250)])
        a = noise(np.asarray(img, 'float32') * paper / 255, g, r.uniform(2, 7))
        img = Image.fromarray(a.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r.uniform(.3, .8)))
        return shrink(img, r), r.randint(50, 72), done
    if level == 'copy':
        # Photocopy: grey or pure black and white, with specks and a dark edge.
        a = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(r.uniform(.6, 1.1))), 'float32')
        a = a + g.normal(0, r.uniform(8, 18), a.shape)
        done['black_white'] = r.random() < .6
        if done['black_white']:
            a = np.where(a > r.randint(165, 200), 255, 0).astype('float32')
        specks = g.random(a.shape)
        a[specks < .0008] = 0
        a[specks > .998] = 255
        edge = r.randint(0, 25)
        if edge:
            a[:, :edge] = 40
        return shrink(Image.fromarray(a.clip(0, 255).astype('uint8')), r), r.randint(40, 62), done
    # Phone photo. `poor` is the same with stronger damage.
    poor = level == 'poor'
    back = r.choice([(92, 66, 45), (60, 62, 66), (150, 140, 128), (35, 40, 52)])
    img = perspective(img, r, back)
    a = np.asarray(img, 'float32') * lighting(g, .45 if poor else .65)
    a = a * np.array([1, r.uniform(.93, 1), r.uniform(.78, .98)])
    if r.random() < .35:
        y = r.randint(600, 1100)
        a[y:y + 3] *= .7
        a[y + 3:y + 12] *= .92
        done['fold'] = True
    img = Image.fromarray(noise(a, g, r.uniform(6, 14) if poor else r.uniform(2, 6)).clip(0, 255).astype('uint8'))
    blur = r.uniform(1.0, 1.7) if poor else r.uniform(.4, .9)
    done['blur'] = round(blur, 2)
    img = img.filter(ImageFilter.GaussianBlur(blur))
    scale = r.uniform(.6, .75) if poor else r.uniform(.75, .95)
    img = img.resize((int(W * scale), int(H * scale)), Image.LANCZOS)
    return img, r.randint(28, 45) if poor else r.randint(45, 68), done

def render(job):
    row, fonts, out = job
    r = random.Random(row['id'])
    g = np.random.default_rng(r.getrandbits(32))
    level = r.choices([l for l, _ in LEVELS], [w for _, w in LEVELS])[0]
    paths = fonts_for(row['text'], fonts)
    # Handwriting-like fonts are rare in contracts, so they get a small share.
    hand = [p for p in paths if os.path.basename(p)[:-4] in HAND]
    usual = [p for p in paths if p not in hand]
    path = r.choice(hand if hand and r.random() < .05 else usual)
    pages, name, size = typeset(row['text'], path, r)
    files, effects = [], []
    for i, page in enumerate(pages, 1):
        img, quality, done = degrade(page, level, r, g)
        file = f"{row['category']}/{row['id']}-{i}.jpg"
        img.save(os.path.join(out, 'images', file), 'JPEG', quality=quality)
        files.append(file)
        effects.append({**done, 'jpeg': quality, 'width': img.width, 'height': img.height})
    return {'id': row['id'], 'category': row['category'], 'quality': level, 'font': name, 'fontSize': size, 'images': files, 'pages': effects}

def main():
    global STAMP
    source, fonts, out = sys.argv[1:4]
    first, count = (int(n) for n in (sys.argv[4:] + ['1', '1000'][len(sys.argv) - 4:])[:2])
    STAMP = ImageFont.truetype(os.path.join(fonts, 'LiberationSans-Regular.ttf'), 34)
    jobs = []
    for file in sorted(f for f in os.listdir(source) if f.endswith('.jsonl')):
        with open(os.path.join(source, file), encoding='utf-8') as lines:
            rows = [json.loads(line) for line in lines][first - 1:first - 1 + count]
        os.makedirs(os.path.join(out, 'images', file[:-6]), exist_ok=True)
        jobs += [(row, fonts, out) for row in rows]
    with Pool() as pool, open(os.path.join(out, 'images.jsonl'), 'w', encoding='utf-8') as index:
        for i, done in enumerate(pool.imap(render, jobs, chunksize=8), 1):
            index.write(json.dumps(done, ensure_ascii=False) + '\n')
            if i % 1000 == 0:
                print(i, 'of', len(jobs), flush=True)
    print('done', len(jobs), flush=True)

if __name__ == '__main__':
    main()
