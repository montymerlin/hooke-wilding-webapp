#!/usr/bin/env python3
"""Send the weekly nature news email through the site.

The email offers stories for the site and suggests things the family could do. Stories go live only
when someone picks them from the link in the email. Write the week's content as JSON:

  {
    "week": "2027-01-04",
    "intro": "One or two sentences (optional).",
    "stories": [{ the fields of an entry in data/nature-news.js }],
    "actions": [{ "title": "", "why": "", "effort": "About 20 minutes", "offer": "I can draft it for you.",
                  "deadline": "By 22 January (optional)", "url": "https:// (optional)" }],
    "dates":   [{ "when": "14 January", "what": "", "url": "https:// (optional)" }]
  }

A story's photo can name a picture already in assets/ (`src`) or one on this computer (`file`), which is
resized and sent along. Keep the JSON out of this repository, because it is public and the suggested
actions are private.

Usage:  python3 tools/send_weekly_email.py brief.json [--site https://hooke.farm] [--again]
--again sends a second email for the same week, for example after a correction.
Needs the site's NEWS_BRIEF_KEY in the environment, unless a proxy adds the Authorization header, and
Pillow (pip install pillow).
"""
import argparse
import base64
import io
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

WIDTH = 1100


def as_jpeg(path):
    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    if image.width > WIDTH:
        image = image.resize((WIDTH, round(image.height * WIDTH / image.width)), Image.LANCZOS)
    out = io.BytesIO()
    image.save(out, "JPEG", quality=78, optimize=True)
    return base64.b64encode(out.getvalue()).decode()


def main():
    parser = argparse.ArgumentParser(description="Send the weekly nature news email.")
    parser.add_argument("brief", type=Path)
    parser.add_argument("--site", default="https://hooke.farm")
    parser.add_argument("--again", action="store_true")
    args = parser.parse_args()

    brief = json.loads(args.brief.read_text())
    for story in brief.get("stories", []):
        photo = story.get("photo", {})
        if "file" in photo:
            photo["jpeg"] = as_jpeg(args.brief.parent / photo.pop("file"))
    brief["again"] = args.again

    request = urllib.request.Request(
        args.site.rstrip("/") + "/api/news",
        data=json.dumps(brief).encode(),
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + os.environ.get("NEWS_BRIEF_KEY", "")},
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            result = json.load(response)
    except urllib.error.HTTPError as error:
        sys.exit(f"Not sent ({error.code}): {error.read().decode(errors='replace')}")
    print(f"Sent. Stories: {result['stories']}. Suggested actions: {result['actions']}.")


if __name__ == "__main__":
    main()
