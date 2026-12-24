"""Bundle the interactive film for a file:// presentation with no server or network."""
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


# Data-URL modules have no base URL. Map bare module names and the asset
# paths used by the film so dynamic imports still work from a local file.
modules = {'three': data('text/javascript', (root / 'js/vendor/three.module.js').read_bytes())}
assets = {}
for folder, mime in [('images', 'image/png'), ('fonts', 'font/woff2'), ('film', 'audio/mp4')]:
    ext = {'images': '.png', 'fonts': '.woff2', 'film': '.m4a'}[folder]
    for f in sorted((root / folder).glob('*' + ext)):
        assets[folder + '/' + f.name] = data(mime, f.read_bytes())
for file in sorted((root / 'film').glob('*.js')):
    code = file.read_text(encoding='utf8')
    code = code.replace("'../js/vendor/three.module.js'", "'three'")
    code = re.sub(r"(from |import\()'\./", r"\1'film/", code)
    modules['film/' + file.name] = data('text/javascript', code.encode('utf8'))

html = load('index.html')
html = html.replace('<link rel="stylesheet" href="film/player.css">',
                    '<style>' + load('film/player.css') + '</style>')
licenses = load('js/vendor/three-LICENSE.txt') + '\n' + load('fonts/OFL.txt')
html = html.replace('<script type="module" src="film/player.js"></script>',
                    '<script type="text/plain" id="licenses">' + licenses + '</script>\n'
                    '<script type="importmap">' + json.dumps({'imports': modules}) + '</script>\n'
                    '<script>window.filmAssets=' + json.dumps(assets) + '</script>\n'
                    '<script type="module">import "film/player.js";</script>')
Path(sys.argv[1]).write_text(html, encoding='utf8')
