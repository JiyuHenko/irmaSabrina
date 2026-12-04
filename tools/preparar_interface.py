"""Carimba os recursos locais para a publicação estática no GitHub Pages."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAMP = re.compile(r"\?v=[0-9a-f]{12}(?=[\"'])")
META = re.compile(r'(<meta name="versao-interface" content=")[^"]+(">)')
IMPORT = re.compile(r"""((?:from\s*|import\(\s*)["'])(\.\.?/[^"']+\.js)(["'])""")
RESOURCE = re.compile(r"""(new URL\(\s*["'])((?!interface\.json)[\w./-]+\.(?:css|json|glb|webp|svg|mp3|html))(["'])""")
HTML_ASSET = re.compile(r"""((?:href|src)=["'])((?:jogo/|theme/)[\w./-]+\.(?:js|css)|jogo\.webmanifest)(["'])""")


def text_at(path):
    return path.read_text(encoding="utf-8")


def clean(text):
    return META.sub(r"\g<1>000000000000\2", STAMP.sub("", text))


def main(check):
    entry = ROOT / "index.html"
    game = ROOT / "jogo"
    sources = sorted(p for p in game.rglob("*") if p.is_file())
    assets = [entry, ROOT / "jogo.webmanifest", ROOT / "theme/atlas/fontes.css", *sources]
    digest = hashlib.sha256()
    for path in assets:
        digest.update(path.relative_to(ROOT).as_posix().encode() + b"\0")
        if path.suffix in {".js", ".css", ".svg", ".html", ".json", ".webmanifest", ".txt", ".md", ".py"}:
            digest.update(clean(text_at(path)).encode())
        else:
            digest.update(path.read_bytes())
        digest.update(b"\0")
    version = digest.hexdigest()[:12]
    repl = rf"\g<1>\g<2>?v={version}\g<3>"
    files = {entry: HTML_ASSET.sub(repl, META.sub(rf"\g<1>{version}\2", clean(text_at(entry))))}
    for p in sources:
        if p.suffix == ".js" and "vendor" not in p.parts:
            files[p] = RESOURCE.sub(repl, IMPORT.sub(repl, clean(text_at(p))))
    manifest = ROOT / "interface.json"
    files[manifest] = json.dumps({"versao": version}) + "\n"
    stale = []
    for path, output in files.items():
        if path.exists() and text_at(path) == output:
            continue
        stale.append(path.relative_to(ROOT))
        if not check:
            path.write_text(output, encoding="utf-8", newline="\n")
    if check and stale:
        raise SystemExit("Interface precisa ser preparada: " + ", ".join(map(str, stale)))
    print(version)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    main(parser.parse_args().check)
