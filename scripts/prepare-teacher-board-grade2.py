"""Extract the supplied second-grade textbook into private smartboard assets."""
import argparse
import json
from pathlib import Path

import fitz
from PIL import Image

THEMES = [
    "School Life", "Classroom Life", "Personal Life", "Family Life",
    "Homes & Houses & Neighbourhoods", "Life in the City & the World",
]
CUTOUTS = [(107,), (109, 111), (113, 115), (117,), (119, 121), (123, 125, 127)]

# Activity boundaries in PDF points, in teacher reading order.
STARTS = [
    [[], [62, 98], [], [54, 212, 430], [64, 473], [51], [49], [51],
     [51], [51], [51, 502], [51, 537], [51, 460], [50], [], [54, 119, 590]],
    [[], [62, 98], [], [51, 180, 634], [57, 470], [49, 349], [49, 485],
     [54], [46], [50], [52], [53, 482], [53, 485], [53], [], [43, 129, 579]],
    [[], [48, 84], [], [53, 177, 539], [46, 426], [53], [50, 321],
     [51, 431], [50], [50], [50], [49, 464], [43], [49], [], [50, 102, 581]],
    [[], [62, 98], [], [52, 251, 478], [49, 420], [49], [51], [49, 468],
     [47], [51], [49], [49, 485], [52, 472], [49], [], [44, 110, 581]],
    [[], [62, 98], [], [51, 217, 343], [51, 413], [51], [50], [51], [51, 357],
     [50], [51], [51, 481], [51, 391], [50], [], [44, 139, 581]],
    [[], [62, 98], [], [50, 168, 489], [51, 456], [51], [], [50], [52], [51],
     [51], [52, 442], [52], [59], [], [49, 129, 581]],
]


def render_page(page, number, areas, pages_dir):
    path = pages_dir / f'{number}.webp'
    pixels = page.get_pixmap(matrix=fitz.Matrix(4.5, 4.5), alpha=False)
    image = Image.frombytes('RGB', (pixels.width, pixels.height), pixels.samples)
    image.save(path, 'WEBP', quality=89, method=4)
    if path.stat().st_size > 1_048_576:
        image.save(path, 'WEBP', quality=82, method=5)
    # Keep the drawing surface lightweight while serving a sharper book image.
    canvas = (page.rect * fitz.Matrix(2.35, 2.35)).irect
    return {'number': number, 'width': canvas.width, 'height': canvas.height, 'areas': areas}


def build(source, destination):
    pages_dir = destination / 'pages'
    pages_dir.mkdir(parents=True, exist_ok=True)
    with fitz.open(source) as book:
        if len(book) != 136 or 'SCHOOL LIFE' not in book[10].get_text():
            raise ValueError('Expected the supplied 136-page second-grade edition')
        manifest = {'grade': 2, 'themes': []}
        for index, (title, starts) in enumerate(zip(THEMES, STARTS), 1):
            theme = {'id': index, 'title': title, 'pages': []}
            activity = 0
            for offset, boundaries in enumerate(starts):
                number = 11 + (index - 1) * 16 + offset
                page = book[number - 1]
                width, height = page.rect.width, page.rect.height
                areas = []
                for position, top in enumerate(boundaries):
                    reflection = offset == 15 and position == len(boundaries) - 1
                    if not reflection:
                        activity += 1
                    bottom = (boundaries + [735])[position + 1]
                    # The opening picture and digital story share the illustration.
                    if offset == 1:
                        bottom = 735
                    areas.append({'id': 'reflection' if reflection else str(activity),
                                  'label': 'Öz değerlendirme' if reflection else f'{activity}. etkinlik',
                                  'rect': [0.04, round(top / height, 5), 0.92, round((bottom - top) / height, 5)]})
                if offset in (2, 14) or (index == 6 and offset == 6):
                    areas.append({'id': str(activity), 'label': f'{activity}. etkinlik · devamı',
                                  'rect': [0, 0, 1, 0.942]})
                theme['pages'].append(render_page(page, number, areas, pages_dir))
            for number in CUTOUTS[index - 1]:
                supplement = render_page(book[number - 1], number, [], pages_dir)
                supplement['supplement'] = True
                theme['pages'].append(supplement)
            manifest['themes'].append(theme)
    (destination / 'index.json').write_text(json.dumps(manifest, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    build(args.source, args.destination)
