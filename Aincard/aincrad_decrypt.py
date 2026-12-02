#!/usr/bin/env python3
"""Decrypt Aincrad (Copilot_3.7.apk) o5.z.decode() strings.

Usage:
  jadx -d jadx_out /path/to/Copilot_3.7.apk
  python3 aincrad_decrypt.py jadx_out/sources

Key recovery (for the record):
  n4.k.f(value, z.decode("hex")) passes the FIELD NAME as 2nd arg, so
  Game: 5C591A07 -> "name", 445D0511101556 -> "version",
         42591409181D5D3D0F1E53 -> "packageName", etc. XORing known
  plaintext with ciphertext reveals a repeating key:
  "28wbyz8sns6wnz8xo" (17 bytes). Verified against 341 strings.
"""
import re
import pathlib
import collections
import sys

KEY = b"28wbyz8sns6wnz8xo"


def decode(hex_str):
    raw = bytes.fromhex(hex_str)
    return bytes(b ^ KEY[i % len(KEY)] for i, b in enumerate(raw)).decode("utf-8", "replace")


def main(root):
    found = collections.Counter()
    for path in pathlib.Path(root).rglob("*.java"):
        text = path.read_text(errors="replace")
        for match in re.finditer(r'z\.decode\("([0-9A-Fa-f]+)"\)', text):
            found[decode(match.group(1))] += 1
    print(f"TOTAL {sum(found.values())} strings, {len(found)} unique")
    for s, n in found.most_common():
        print(f"{n:4d}x  {s!r}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: aincrad_decrypt.py <jadx-sources-dir>")
    main(sys.argv[1])
