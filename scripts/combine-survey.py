"""Combines the files that docs/survey.html exports into one report in Markdown.

python scripts/combine-survey.py <folder or files> [-o report.md]
"""
import argparse
import json
import sys
from pathlib import Path


def combine(surveys):
    """`surveys` are (name, data) pairs. Gives the report as text."""
    bosses, general = {}, []
    for name, data in surveys:
        who = data.get("reviewer") or name
        if data.get("general"):
            general.append(f"- {who}: {one_line(data['general'])}")
        for boss, modes in data.get("bosses", {}).items():
            for mode, aspects in modes.items():
                for aspect, entry in aspects.items():
                    ratings, texts = bosses.setdefault(boss, {}).setdefault(mode, {}).setdefault(aspect, ([], []))
                    if entry.get("rating"):
                        ratings.append(int(entry["rating"]))
                    if entry.get("text"):
                        texts.append(f"  - {who}: {one_line(entry['text'])}")

    lines = [f"# Boss feedback from {len(surveys)} surveys"]
    for boss, modes in bosses.items():
        lines += ["", f"## {boss}"]
        for mode, aspects in sorted(modes.items(), key=lambda item: ["NM", "CM", "LCM"].index(item[0])):
            lines += ["", f"### {mode}", ""]
            for aspect, (ratings, texts) in aspects.items():
                score = f" {sum(ratings) / len(ratings):.1f} ({min(ratings)}-{max(ratings)}, {len(ratings)}x)" if ratings else ""
                lines += [f"- **{aspect}**{score}", *texts]
    if general:
        lines += ["", "## Anything else", "", *general]
    return "\n".join(lines) + "\n"


def one_line(text):
    return " / ".join(part.strip() for part in text.splitlines() if part.strip())


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("paths", nargs="+", type=Path)
    parser.add_argument("-o", "--out", type=Path, help="file for the report, else it is printed")
    args = parser.parse_args()

    files = [file for path in args.paths for file in (sorted(path.glob("*.json")) if path.is_dir() else [path])]
    surveys = []
    for file in files:
        # the files come from other people, so a broken one is skipped and named
        try:
            data = json.loads(file.read_text(encoding="utf-8-sig"))
            combine([(file.stem, data)])
        except (OSError, ValueError, TypeError, AttributeError) as error:
            print(f"Skipped {file}: {error}", file=sys.stderr)
            continue
        surveys.append((file.stem, data))
    if not surveys:
        sys.exit("No survey files found.")

    report = combine(surveys)
    if args.out:
        args.out.write_text(report, encoding="utf-8", newline="\n")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(report, end="")


if __name__ == "__main__":
    main()
