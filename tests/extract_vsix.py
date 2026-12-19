#!/usr/bin/env python3
"""Extract the parts of the .vsix needed by the tests into tests/_vsix (git-ignored).

Python's zipfile is used because `unzip` fails on the bundled .vscode/settings.json entries.
package.json, out/** and the bundled node_modules are extracted (needed to load extension.js).
"""
import hashlib, pathlib, sys, zipfile

root = pathlib.Path(__file__).resolve().parent.parent
vsix = sorted(root.glob("*.vsix"))
if not vsix:
    sys.exit("No .vsix found in repo root")
src = vsix[-1]
dest = root / "tests" / "_vsix"
stamp = dest / ".sha256"
digest = hashlib.sha256(src.read_bytes()).hexdigest()
if stamp.exists() and stamp.read_text().strip() == digest and (dest / "extension" / "out").is_dir():
    print(f"vsix already extracted ({src.name})")
    sys.exit(0)

KEEP = ("extension/package.json", "extension/out/", "extension/node_modules/")
dest.mkdir(parents=True, exist_ok=True)
count = 0
with zipfile.ZipFile(src) as z:
    for info in z.infolist():
        if info.is_dir() or not info.filename.startswith(KEEP):
            continue
        if "/.vscode/" in info.filename or not info.filename.endswith((".js", ".json", ".cjs", ".mjs")):
            continue  # editor settings and non-runtime assets are not needed (and may be blocked)
        target = (dest / info.filename).resolve()
        if dest.resolve() not in target.parents:  # zip-slip guard
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(z.read(info))
        count += 1
stamp.write_text(digest)
print(f"extracted {count} files from {src.name}")
