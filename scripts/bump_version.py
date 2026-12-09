"""Stamp a new cache-busting version on every CSS, JS, font and data URL.

Run from the repository root before committing a change to the site:

    python scripts/bump_version.py            # version = current date and time (UTC)
    python scripts/bump_version.py 20261208a  # or choose one

Browsers keep copies of files they have downloaded. After a merge, a visitor
could get the new index.html but old JavaScript or CSS, so the page looks
unchanged or half-updated. Adding "?v=<version>" to each URL gives every
release new addresses, so browsers fetch fresh files.

Every reference to one file must use the same version: the browser treats
"util.js?v=1" and "util.js" as two different modules. This script rewrites
all of them at once:
  * index.html: <link href> and <script src> for css/, js/ and lib/
  * js/*.js: every import of another module ("./name.js"), static or dynamic,
    and the data file fetch (data/site_sales.json)
  * css/site.css: the font files
"""
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
version = sys.argv[1] if len(sys.argv) > 1 else datetime.now(timezone.utc).strftime("%Y%m%d%H%M")
if not re.fullmatch(r"[A-Za-z0-9._-]+", version):
    sys.exit("Version may only use letters, digits, '.', '_' and '-'.")

V = r"(?:\?v=[A-Za-z0-9._-]*)?"
RULES = [
    ("index.html", rf'((?:href|src)="(?:css|js|lib)/[^"?]+){V}"', rf'\1?v={version}"'),
    ("js/*.js", rf'(["\'])(\./[A-Za-z0-9_-]+\.js){V}\1', rf"\1\2?v={version}\1"),
    ("js/*.js", rf'(["\'])(data/site_sales\.json){V}\1', rf"\1\2?v={version}\1"),
    ("css/site.css", rf'(url\("\.\./fonts/[^"?]+){V}"\)', rf'\1?v={version}")'),
]

total = 0
for pattern, regex, repl in RULES:
    for path in sorted(ROOT.glob(pattern)):
        text = path.read_text(encoding="utf-8")
        new, n = re.subn(regex, repl, text)
        if n:
            path.write_text(new, encoding="utf-8")
            print(f"{path.relative_to(ROOT)}: {n} URL(s)")
            total += n
print(f"Version {version}: {total} URLs stamped.")
