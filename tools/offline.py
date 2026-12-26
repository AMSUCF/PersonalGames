"""Bundle the film and, optionally, the phone reader and playable essay."""
import base64
import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def data(mime, payload):
    return 'data:' + mime + ';base64,' + base64.b64encode(payload).decode('ascii')


def load(name):
    return (root / name).read_text(encoding='utf8')


def bundle(source, entry, imports, extra=''):
    # Data-URL modules have no base URL. Import maps keep the same static
    # and dynamic imports working in a file opened without a server.
    html = load(source).replace('href="./" class="brand"',
                                'href="https://anastasiasalter.net/PersonalGames/" class="brand"')
    html = html.replace(f'<link rel="stylesheet" href="film/{entry}.css">',
                        '<style>' + load(f'film/{entry}.css') + '</style>')
    return html.replace(f'<script type="module" src="film/{entry}.js"></script>',
                        extra + '<script type="importmap">' + json.dumps({'imports': imports}) +
                        f'</script>\n<script type="module">import "film/{entry}.js";</script>')


if len(sys.argv) not in (2, 3, 4):
    sys.exit('Usage: python3 tools/offline.py film.html [phone-notes.html [game.html]]')

modules = {'three': data('text/javascript', (root / 'js/vendor/three.module.js').read_bytes())}
assets = {}
for pattern, mime in [('images/**/*.png', 'image/png'), ('images/**/*.jpg', 'image/jpeg'),
                      ('images/*-qr.svg', 'image/svg+xml'), ('fonts/*.woff2', 'font/woff2'),
                      ('film/score.m4a', 'audio/mp4')]:
    for f in sorted(root.glob(pattern)):
        assets[f.relative_to(root).as_posix()] = data(mime, f.read_bytes())
for file in sorted((root / 'film').glob('*.js')):
    code = file.read_text(encoding='utf8')
    code = code.replace("'../js/vendor/three.module.js'", "'three'")
    code = re.sub(r"(from |import\()'\./", r"\1'film/", code)
    modules['film/' + file.name] = data('text/javascript', code.encode('utf8'))

if len(sys.argv) == 4:
    assets['play.html'] = data('text/html', Path(sys.argv[3]).read_bytes())

licenses = load('js/vendor/three-LICENSE.txt') + '\n' + load('fonts/OFL.txt')
extra = ('<script type="text/plain" id="licenses">' + licenses + '</script>\n'
         '<script>window.filmAssets=' + json.dumps(assets) + '</script>\n')
reader = modules.pop('film/reader.js')
Path(sys.argv[1]).write_text(bundle('film.html', 'player', modules, extra), encoding='utf8')
if len(sys.argv) >= 3:
    phone = {key: modules[key] for key in ('film/notes.js', 'film/timeline.js')}
    phone['film/reader.js'] = reader
    Path(sys.argv[2]).write_text(bundle('notes.html', 'reader', phone), encoding='utf8')
