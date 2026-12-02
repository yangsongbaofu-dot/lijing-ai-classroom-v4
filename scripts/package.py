from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path.cwd()
destination = root.parent / '交付与备份' / 'lijing-ai-classroom-v4.zip'
provide = [
    'index.html', '.nojekyll', '.gitignore', 'README.md', 'DEVELOPMENT.md',
    'presenter-guide.md', 'independent-review.md', 'QA-report.md',
    'DELIVERY.json', 'THIRD-PARTY-LICENSES.txt', 'skill-template.md',
    'package.json', 'package-lock.json', 'src', 'scripts',
    'evidence',
    'dist/prototypes.html',
]
with ZipFile(destination, 'w', ZIP_DEFLATED, compresslevel=8) as release:
    for name in provide:
        path = root / name
        files = sorted(path.rglob('*')) if path.is_dir() else [path]
        for file in files:
            if file.is_file():
                release.write(file, 'lijing-ai-classroom-v4/' + file.relative_to(root).as_posix())
            elif not path.is_dir():
                raise FileNotFoundError(path)
with ZipFile(destination) as release:
    assert release.testzip() is None
    assert sum(item.endswith('.mp4') for item in release.namelist()) == 3
    for name in release.namelist():
        original = root / name.removeprefix('lijing-ai-classroom-v4/')
        assert release.read(name) == original.read_bytes(), name
    for required in ('QA-report.md', 'presenter-guide.md', 'independent-review.md',
                     'THIRD-PARTY-LICENSES.txt'):
        assert 'lijing-ai-classroom-v4/' + required in release.namelist(), required
    print(f'{len(release.namelist())} files · {destination.stat().st_size:,} bytes')
print(f'SHA-256 {sha256(destination.read_bytes()).hexdigest()}')
