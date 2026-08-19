"""Parse a locally supplied Wizards Comprehensive Rules TXT snapshot into clauses."""

from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import re

RULE = re.compile(r"^(?P<number>\d{3}(?:\.\d+[a-z]?)*)\.\s+(?P<text>.+)$")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=pathlib.Path)
    parser.add_argument("--effective-date", required=True)
    parser.add_argument("--output", type=pathlib.Path, default=pathlib.Path("work/data/rules/clauses.json"))
    args = parser.parse_args()

    raw = args.source.read_text(encoding="utf-8-sig")
    source_hash = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    clauses = []
    for line in raw.splitlines():
        match = RULE.match(line.strip())
        if match:
            clauses.append({
                "id": f"wotc-{args.effective_date}-{match.group('number')}",
                "ruleNumber": match.group("number"),
                "text": match.group("text"),
                "effectiveDate": args.effective_date,
                "sourceUrl": "https://magic.wizards.com/en/rules",
                "sourceHash": source_hash,
            })
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({"sourceHash": source_hash, "clauses": clauses}, indent=2), encoding="utf-8")
    print(f"Parsed {len(clauses)} clauses into {args.output}")


if __name__ == "__main__":
    main()
