"""
Translate OpenTriviaQA category files with Argos Translate.

Preserves the #Q / ^ / A-D line format. Deduplicates strings for speed
and consistent answers/options.

Example:
  python translate-trivia-categories.py ^
    --src ..\\data\\trivia\\en\\categories ^
    --dst ..\\data\\trivia\\es\\categories ^
    --from-lang en --to-lang es
"""

from __future__ import annotations

import argparse
import re
import sys
import time
from pathlib import Path

import argostranslate.translate

CHOICE_RE = re.compile(r"^([A-Z])\s+(.*)$")
PREFIXES = (
    ("#Q", re.compile(r"^(#Q\d*)\s*(.*)$")),
    ("^", re.compile(r"^(\^)\s*(.*)$")),
)


def get_translation(from_code: str, to_code: str):
    langs = argostranslate.translate.get_installed_languages()
    from_lang = next((l for l in langs if l.code == from_code), None)
    to_lang = next((l for l in langs if l.code == to_code), None)
    if not from_lang or not to_lang:
        installed = ", ".join(sorted({l.code for l in langs})) or "(none)"
        raise SystemExit(
            f"Missing {from_code}->{to_code} model. Installed: {installed}\n"
            f"Install with: argospm update && argospm install translate-{from_code}_{to_code}"
        )
    translation = from_lang.get_translation(to_lang)
    if translation is None:
        raise SystemExit(f"No installed translation path {from_code}->{to_code}")
    return translation


def clean_translation(text: str) -> str:
    # Argos sometimes appends a period to short answers.
    if len(text) <= 40 and text.endswith(".") and not text.endswith("..."):
        text = text[:-1]
    return text.strip()


def translate_one(tr, text: str, cache: dict[str, str]) -> str:
    if not text or not text.strip():
        return text
    key = text
    if key in cache:
        return cache[key]

    out = clean_translation(tr.translate(text))

    # Capitalized single tokens often pass through unchanged; retry lowercase.
    if out == text and re.fullmatch(r"[A-Za-z][A-Za-z' -]{0,40}", text):
        lowered = clean_translation(tr.translate(text.lower()))
        if lowered.lower() != text.lower():
            if text[0].isupper():
                out = lowered[:1].upper() + lowered[1:]
            else:
                out = lowered

    cache[key] = out
    return out


def split_line(line: str) -> tuple[str, str] | None:
    """Return (prefix_with_space, payload) for translatable lines."""
    for kind, pattern in PREFIXES:
        m = pattern.match(line)
        if m:
            prefix, payload = m.group(1), m.group(2)
            sep = " " if payload else ""
            return f"{prefix}{sep}", payload

    m = CHOICE_RE.match(line)
    if m:
        return f"{m.group(1)} ", m.group(2)

    # Multi-line question continuation (no marker).
    if line.strip():
        return "", line
    return None


def translate_file(tr, src: Path, dst: Path, cache: dict[str, str]) -> tuple[int, int]:
    raw = src.read_bytes()
    # OpenTriviaQA files are often latin-1; prefer utf-8 when valid.
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        text = raw.decode("latin-1")

    lines = text.splitlines()
    out_lines: list[str] = []
    translated = 0
    skipped = 0

    for line in lines:
        # Keep exact blank lines
        if not line.strip():
            out_lines.append("")
            continue

        parts = split_line(line)
        if parts is None:
            out_lines.append(line)
            skipped += 1
            continue

        prefix, payload = parts
        # Skip pure blank payloads
        if not payload.strip():
            out_lines.append(line)
            skipped += 1
            continue

        # Keep lines that are only punctuation/numbers mostly as-is if tiny
        new_payload = translate_one(tr, payload, cache)
        out_lines.append(f"{prefix}{new_payload}")
        translated += 1

    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text("\n".join(out_lines) + ("\n" if text.endswith("\n") else ""), encoding="utf-8")
    return translated, skipped


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--src", type=Path, required=True, help="Source categories directory")
    parser.add_argument("--dst", type=Path, required=True, help="Destination categories directory")
    parser.add_argument("--from-lang", default="en")
    parser.add_argument("--to-lang", default="es")
    parser.add_argument(
        "--only",
        nargs="*",
        help="Optional category file names to translate (default: all)",
    )
    args = parser.parse_args()

    if not args.src.is_dir():
        raise SystemExit(f"Source dir not found: {args.src}")

    tr = get_translation(args.from_lang, args.to_lang)
    files = sorted(
        p for p in args.src.iterdir() if p.is_file() and not p.name.startswith(".")
    )
    if args.only:
        wanted = set(args.only)
        files = [p for p in files if p.name in wanted]
        missing = wanted - {p.name for p in files}
        if missing:
            raise SystemExit(f"Categories not found: {', '.join(sorted(missing))}")

    cache: dict[str, str] = {}
    t0 = time.time()
    print(
        f"Translating {len(files)} file(s) {args.from_lang}->{args.to_lang}",
        flush=True,
    )

    for i, src in enumerate(files, 1):
        dst = args.dst / src.name
        start = time.time()
        n_tr, n_skip = translate_file(tr, src, dst, cache)
        print(
            f"[{i}/{len(files)}] {src.name}: {n_tr} lines "
            f"({len(cache)} cached unique) in {time.time() - start:.1f}s -> {dst}",
            flush=True,
        )

    print(
        f"Done in {time.time() - t0:.1f}s. Unique strings translated: {len(cache)}",
        flush=True,
    )


if __name__ == "__main__":
    main()
