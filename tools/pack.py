#!/usr/bin/env python3
"""Builds the offline page."""
import base64, hashlib, json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
read = lambda p: (ROOT / p).read_text(encoding='utf-8')
QUIT = """<script>if(/Electron/.test(navigator.userAgent)){const b=document.createElement('button');b.id='quit';b.textContent='გასვლა';b.style.cssText='min-height:44px;padding:0 14px;font-weight:700;font-style:italic;color:#a9b0b8';b.onclick=()=>window.close();document.getElementById('top').append(b)}</script>
"""


def one(pattern, new, text):
    out, n = re.subn(pattern, lambda _: new, text)
    if n != 1:
        sys.exit(f'expected one match, found {n}: {pattern}')
    return out


def pack(version):
    s = read('game/index.html')
    s = one(r'<meta name="claude:search"[^>]*>\n?', f'<meta name="gz-version" content="{version}">\n', s)
    s = one(r'<link rel="stylesheet" href="https://fonts[^>]*>', '<style>' + read('vendor/fonts.css') + '</style>', s)
    s = one(r'<script src="https://cdnjs[^>]*></script>', '<script>' + read('vendor/three.min.js') + '</script>', s)
    i = s.rindex('</body>')
    s = s[:i] + QUIT + s[i:]
    (ROOT / 'www').mkdir(exist_ok=True)
    (ROOT / 'www/index.html').write_text(s, encoding='utf-8')
    (ROOT / 'www/version.txt').write_text(f'{version}\n')
    return s.encode()


def main():
    version = int(read('game/version.txt'))
    if '--release' in sys.argv:
        key = sys.argv[sys.argv.index('--release') + 1]
        version += 1
        page = pack(version)
        # The version is signed together with the page, so an old page can't pass for a new one.
        with tempfile.NamedTemporaryFile() as f:
            f.write(f'{version}\n'.encode() + page)
            f.flush()
            sig = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', key, f.name], check=True, capture_output=True).stdout
        (ROOT / 'update').mkdir(exist_ok=True)
        (ROOT / 'update/index.html').write_bytes(page)
        (ROOT / 'update/latest.json').write_text(json.dumps({'version': version, 'sig': base64.b64encode(sig).decode()}) + '\n')
        (ROOT / 'game/version.txt').write_text(f'{version}\n')
        print('update', version, 'is ready in update/: commit and push it')
    else:
        page = pack(version)
        print('www/index.html, version', version, len(page) // 1024, 'KB')


main()
