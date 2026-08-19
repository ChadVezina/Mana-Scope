"""Download Scryfall bulk card/ruling datasets with polite, resumable requests."""

from __future__ import annotations

import hashlib
import json
import pathlib
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "work" / "data" / "scryfall"
USER_AGENT = "ManaScope/0.1 (independent MTG strategy copilot)"


def fetch_json(url: str) -> dict:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def download(url: str, destination: pathlib.Path) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    digest = hashlib.sha256()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(request, timeout=180) as response, destination.open("wb") as output:
        while chunk := response.read(1024 * 1024):
            output.write(chunk)
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    metadata = fetch_json("https://api.scryfall.com/bulk-data")
    wanted = {"oracle_cards", "rulings"}
    manifest = {"source": "https://api.scryfall.com/bulk-data", "files": []}
    for item in metadata.get("data", []):
        if item.get("type") not in wanted:
            continue
        destination = DATA_DIR / f"{item['type']}.json"
        sha256 = download(item["download_uri"], destination)
        manifest["files"].append({"type": item["type"], "updated_at": item.get("updated_at"), "path": str(destination), "sha256": sha256})
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    (DATA_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
