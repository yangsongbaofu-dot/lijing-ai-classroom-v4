from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path.cwd()
destination = root.parent / '交付与备份' / 'lijing-ai-classroom-v4.zip'
provide = [
    'index.html', '.nojekyll', '.gitignore', 'README.md', 'DEVELOPMENT.md',
    'presenter-guide.md', 'independent-review.md', 'skill-template.md',
    'package.json', 'package-lock.json', 'src', 'scripts',
    'evidence/prototypes', 'evidence/course', 'evidence/recordings',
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
    assert release.read('lijing-ai-classroom-v4/index.html') == (root / 'index.html').read_bytes()
    print(f'{len(release.namelist())} files · {destination.stat().st_size:,} bytes')
print(f'SHA-256 {sha256(destination.read_bytes()).hexdigest()}')
