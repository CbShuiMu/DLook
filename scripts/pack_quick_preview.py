"""Pack quick-preview-extension/ into a Release zip.

Usage: python scripts/pack_quick_preview.py
Output: exports/quick-preview/dlook-lite-<version>.zip, with a single
top-level folder so users can unzip and "Load unpacked" that folder directly.
The GitHub Release tag must be quick-preview-v<version> for the in-extension
update check to find it.
"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'quick-preview-extension'
OUTPUT = ROOT / 'exports' / 'quick-preview'
INCLUDE = {'.js', '.json', '.html', '.css', '.png', '.svg', '.md'}
SKIP_NAMES = {'test', 'tests', 'dev'}


def main() -> int:
    manifest = json.loads((SOURCE / 'manifest.json').read_text(encoding='utf-8'))
    version = manifest.get('version', '')
    if not re.fullmatch(r'\d+(\.\d+){1,3}', version):
        print(f'invalid manifest version: {version!r}', file=sys.stderr)
        return 1
    files = sorted(path for path in SOURCE.rglob('*')
                   if path.is_file() and path.suffix in INCLUDE
                   and not SKIP_NAMES.intersection(path.relative_to(SOURCE).parts)
                   and not path.name.endswith('.test.js'))
    for required in ('manifest.json', 'background.js', 'content.js', 'core.js', 'i18n.js', 'card-style.js', 'popup.html', 'icon-128.png', 'dlook-logo.svg'):
        if not (SOURCE / required).is_file():
            print(f'missing {required}', file=sys.stderr)
            return 1
    OUTPUT.mkdir(parents=True, exist_ok=True)
    target = OUTPUT / f'dlook-lite-{version}.zip'
    folder = f'dlook-lite-{version}'
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            archive.write(path, f'{folder}/{path.relative_to(SOURCE).as_posix()}')
    print(f'{target} ({len(files)} files)')

    # Chrome Web Store: the same files at the archive root, without the README.
    store = OUTPUT / f'dlook-lite-chrome-store-{version}.zip'
    with zipfile.ZipFile(store, 'w', zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            if path.name != 'README.md':
                archive.write(path, path.relative_to(SOURCE).as_posix())
    print(store)

    # Firefox (AMO) package and reviewer source.
    spec = importlib.util.spec_from_file_location('build_firefox_lite', ROOT / 'scripts' / 'build_firefox_lite.py')
    firefox = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(firefox)
    package = firefox.build(SOURCE, OUTPUT)
    print(package)
    print(firefox.reviewer_source(ROOT / 'scripts' / 'build_firefox_lite.py', SOURCE, package))
    print(f'Release tag: quick-preview-v{version}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
