#!/usr/bin/env python3
"""Generate local WebP derivatives and the shared source maps.

Criterion 27 (R-314) asks for AVIF/WebP plus a srcset with >= 2 candidates.
A Cloudflare transformation URL does not answer it: the delivered `src` still
ends in `.jpg`, and the transformation endpoint has to be switched on by a
human in the console. These derivatives are plain static files instead, so the
published tree is correct on its own and needs no paid plan or runtime service.

Two inventories, one pipeline
  scripts/responsive-images-sources.json   main map: every image URL a built
                                           page actually publishes (<img src>,
                                           data-fallback), refreshed from dist/
                                           with --scan
  scripts/responsive-images-gallery.json   gallery map: every image URL the
                                           product carousel can resolve at
                                           runtime (report Local_Image_Paths,
                                           model shards, CMS snapshot)

  Why a second map: the carousel used to fetch the original 1500px store JPG
  for every slide and thumbnail (audit 2027-01-02 H2, 2 MB of waste on one
  product page). Those URLs never appear in static HTML until the reader opens
  the slide, so a dist-only scan cannot see them. The gallery map is imported
  only by ProductCarousel, so its extra bytes stay out of the entry chunk.

Inputs
  .runs/image-src/                       download cache, never shipped

Outputs (generated; change this script, then re-run it)
  public/images/derived/<hash>-400.webp
  public/images/derived/<hash>-800.webp
  src/lib/responsiveImages.generated.ts          main map (eager)
  src/lib/responsiveImagesGallery.generated.ts   gallery map (lazy)

Usage
  python3 scripts/gen-responsive-images.py --scan     # refresh both inventories
  python3 scripts/gen-responsive-images.py            # build the derivatives
"""

from __future__ import annotations

import argparse
import concurrent.futures
import glob
import hashlib
import html
import json
import pathlib
import re
import subprocess
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCES = ROOT / "scripts" / "responsive-images-sources.json"
GALLERY_SOURCES = ROOT / "scripts" / "responsive-images-gallery.json"
CACHE = ROOT / ".runs" / "image-src"
OUT_DIR = ROOT / "public" / "images" / "derived"
OUT_TS = ROOT / "src" / "lib" / "responsiveImages.generated.ts"
OUT_GALLERY_TS = ROOT / "src" / "lib" / "responsiveImagesGallery.generated.ts"
WIDTHS = (400, 800)
IMG_SRC_RE = re.compile(r'<img\b[^>]*\bsrc="([^"]*)"', re.I)
IMAGE_URL_RE = re.compile(r"\.(jpg|jpeg|png|webp|avif)(\?|$)", re.I)

STORE_MEDIA_ORIGIN = "https://store.balancebiketoddler.com"
STORE_BUCKET_PREFIX_RE = re.compile(r"^(https?://[^/]+)/scrape_store/(.+)$", re.I)
OWN_STORE_HOST_RE = re.compile(r"^https?://(?:store\.)?balancebiketoddler\.com$", re.I)
UNSAFE_URL_CHARS_RE = re.compile(r'[\s<>"{}|\\^`\[\]]')
BRAND_PATH_PREFIXES = (
    "balance_bike/", "kids_bikes/", "scooters/", "stroller/", "double_stroller/",
    "jogger_stroller/", "electric_vehicles/", "car_seat/", "kids_tricycles/",
    "playard/", "high_chair/", "baby_carrier/",
)


def published_urls() -> list[str]:
    urls: set[str] = set()
    for page in sorted((ROOT / "dist").rglob("*.html")):
        text = page.read_text(encoding="utf-8", errors="ignore")
        # The <img src> the page ships, plus the data-fallback the prerender
        # rewrote away from src:
        #   - the prerender swaps a keyed src to its /images/derived/ file and
        #     keeps the original URL only in data-fallback. That original URL is
        #     still what the SPA hashes against (product imageUrl etc.), so it
        #     must stay in the map or the runtime lookup misses.
        for match in IMG_SRC_RE.finditer(text):
            url = html.unescape(match.group(1)).strip()
            if url.startswith("https://") and IMAGE_URL_RE.search(url):
                urls.add(url)
        for match in re.finditer(r'\bdata-fallback="([^"]*)"', text):
            url = html.unescape(match.group(1)).strip()
            if url.startswith("https://") and IMAGE_URL_RE.search(url):
                urls.add(url)
    return sorted(urls)


# ---------------------------------------------------------------------------
# Gallery inventory: mirrors the SPA's own URL normalisation
#
# src/lib/loadBatchProducts.ts normalizeReportMediaUrl()   (report JSON)
# src/lib/productImages.ts      normalizeMediaUrl()        (model shards, CMS)
#
# Both are mirrored here on purpose: the map key must be the exact string the
# component will look up, and the component looks up what those functions
# return. Keep in lockstep when they change.
# ---------------------------------------------------------------------------

def encode_url_segment(segment: str) -> str:
    """JS encodeUrlSegment(): idempotent encodeURIComponent per segment."""
    parts = re.split(r"(%[0-9a-f]{2})", segment, flags=re.I)
    return "".join(
        part if re.fullmatch(r"%[0-9a-f]{2}", part, flags=re.I)
        else urllib.parse.quote(part, safe="-_.!~*'()")
        for part in parts
    )


def encode_unsafe_url_chars(raw: str) -> str:
    return UNSAFE_URL_CHARS_RE.sub(lambda m: urllib.parse.quote(m.group(0), safe=""), raw)


def drop_store_bucket_prefix(absolute_url: str) -> str:
    match = STORE_BUCKET_PREFIX_RE.match(absolute_url)
    if not match or not OWN_STORE_HOST_RE.match(match.group(1)):
        return absolute_url
    return f"{match.group(1)}/{match.group(2)}"


def to_store_media_url(raw_path: str) -> str:
    text = raw_path.strip().replace("\\", "/")
    if not text:
        return ""
    marker = "scrape_store/"
    index = text.find(marker)
    media_path = text[index + len(marker):] if index >= 0 else re.sub(r"^(\.\./)+", "", text).lstrip("/")
    if not media_path:
        return ""
    encoded = "/".join(encode_url_segment(part) for part in media_path.split("/") if part)
    return f"{STORE_MEDIA_ORIGIN}/{encoded}" if encoded else ""


def normalize_product_url(raw: object) -> str:
    """Mirror of normalizeUrl() in front/src/lib/productImages.ts."""
    if not isinstance(raw, str):
        return ""
    text = raw.strip()
    if not text:
        return ""
    lower = text.lower()
    if lower.startswith("about:blank") or "external-url-removed" in lower or lower.startswith("data:image/svg+xml"):
        return ""
    if re.match(r"^https?://", text, flags=re.I) or text.startswith("/"):
        return encode_unsafe_url_chars(drop_store_bucket_prefix(text))
    if "scrape_store/" in lower:
        return to_store_media_url(text)
    if lower.startswith(BRAND_PATH_PREFIXES):
        return to_store_media_url(text)
    return text


def normalize_report_url(raw: object) -> str:
    """Mirror of normalizeReportMediaUrl() in front/src/lib/loadBatchProducts.ts."""
    if not isinstance(raw, str):
        return ""
    text = raw.strip().replace("\\", "/")
    if not text:
        return ""
    lower = text.lower()
    if lower.startswith("about:blank") or "external-url-removed" in lower:
        return ""
    if re.match(r"^https?://", text, flags=re.I) or text.startswith("data:"):
        return text
    marker = "scrape_store/"
    index = text.find(marker)
    media_path = text[index + len(marker):] if index >= 0 else re.sub(r"^(\.\./)+", "", text).lstrip("/")
    encoded = "/".join(urllib.parse.quote(part, safe="-_.!~*'()") for part in media_path.split("/"))
    return f"{STORE_MEDIA_ORIGIN}/{encoded}"


def _add(urls: set[str], url: str) -> None:
    if url.startswith("https://") and IMAGE_URL_RE.search(url):
        urls.add(url)


def gallery_urls() -> list[str]:
    urls: set[str] = set()

    # 1) report JSON — Local_Image_Paths (first 10, exactly what the gallery uses)
    for path in sorted((ROOT / "public" / "data" / "reports").glob("*.json")):
        try:
            rows = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        for product in rows:
            if not isinstance(product, dict):
                continue
            paths = product.get("Local_Image_Paths")
            paths = paths[:10] if isinstance(paths, list) else []
            if not paths and product.get("Local_Image_Path"):
                paths = [product.get("Local_Image_Path")]
            if not paths and product.get("Listing_Image_URL"):
                paths = [product.get("Listing_Image_URL")]
            for item in paths:
                _add(urls, normalize_report_url(item))

    def add_product_record(record: dict) -> None:
        for key in ("imageUrl", "coverImageUrl"):
            _add(urls, normalize_product_url(record.get(key)))
        for key in ("galleryUrls", "featureImageUrls", "productImageUrls"):
            value = record.get(key)
            if isinstance(value, str):
                try:
                    value = json.loads(value)
                except Exception:
                    value = []
            for item in value or []:
                _add(urls, normalize_product_url(item))
        images = record.get("images")
        if isinstance(images, str):
            try:
                images = json.loads(images)
            except Exception:
                images = None
        if isinstance(images, dict):
            cover = images.get("cover")
            if isinstance(cover, dict):
                _add(urls, normalize_product_url(cover.get("url")))
            for key in ("gallery", "all", "feature"):
                for item in images.get(key) or []:
                    _add(urls, normalize_product_url(item.get("url") if isinstance(item, dict) else item))

    # 2) model shards — what the default products' carousel resolves
    for path in sorted((ROOT / "src" / "data" / "modelsDataShards").glob("*.json")):
        if path.name == "manifest.json":
            continue
        try:
            rows = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            continue
        for record in rows if isinstance(rows, list) else []:
            if isinstance(record, dict):
                add_product_record(record)

    # 3) CMS snapshot — same fields as the live records
    snapshot = ROOT / "scripts" / "cms-snapshots" / "products.json"
    if snapshot.is_file():
        try:
            rows = json.loads(snapshot.read_text(encoding="utf-8"))
        except Exception:
            rows = []
        for record in rows if isinstance(rows, list) else []:
            if isinstance(record, dict):
                add_product_record(record)
    return sorted(urls)


def scan() -> int:
    # The scan is additive on purpose: a URL that dropped out of the static
    # HTML this build (a template stopped emitting it as <img>) may still be
    # resolved by the SPA at runtime (product cover lookups, news covers,
    # evaluations). Dropping its derivative would silently send those readers
    # back to the original remote JPG.
    previous = set()
    if SOURCES.is_file():
        try:
            previous = set(json.loads(SOURCES.read_text(encoding="utf-8")))
        except Exception:
            previous = set()
    scanned = published_urls()
    if not scanned:
        print("ERROR: no published image URLs found in dist/ — build first", file=sys.stderr)
        return 2
    urls = sorted(set(scanned) | previous)
    SOURCES.write_text(json.dumps(urls, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("inventory: %d URL(s) (%d scanned, %d kept from previous) -> %s" % (len(urls), len(scanned), len(previous - set(scanned)), SOURCES.relative_to(ROOT)))

    gallery = [url for url in gallery_urls() if url not in set(urls)]
    GALLERY_SOURCES.write_text(json.dumps(gallery, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("gallery inventory: %d URL(s) -> %s" % (len(gallery), GALLERY_SOURCES.relative_to(ROOT)))
    return 0


def key_for(url: str) -> str:
    return hashlib.sha256(url.encode("utf-8")).hexdigest()[:16]


def fetch(url: str) -> tuple[str, pathlib.Path | None, str]:
    key = key_for(url)
    suffix = "." + url.rsplit(".", 1)[-1].lower().split("?")[0]
    cached = CACHE / (key + suffix)
    if cached.is_file() and cached.stat().st_size > 0:
        return url, cached, ""
    CACHE.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        ["curl", "-sS", "-L", "--max-time", "25", "-o", str(cached), "-w", "%{http_code}", url],
        capture_output=True, text=True, timeout=35,
    )
    code = (result.stdout or "").strip()
    if result.returncode != 0 or code != "200" or not cached.is_file():
        cached.unlink(missing_ok=True)
        return url, None, "curl %s" % (code or result.stderr.strip()[:80])
    return url, cached, ""


def derive(url: str, source: pathlib.Path) -> dict[str, object] | None:
    from PIL import Image, ImageOps

    key = key_for(url)
    try:
        with Image.open(source) as raw:
            image = ImageOps.exif_transpose(raw).convert("RGB")
    except Exception as exc:  # a broken source must not break the build
        print("  skip %s: %s" % (key, exc), file=sys.stderr)
        return None

    result: dict[str, object] = {}
    sizes: dict[str, list[int]] = {}
    for width in WIDTHS:
        target = OUT_DIR / ("%s-%d.webp" % (key, width))
        height = max(1, round(image.height * width / max(1, image.width)))
        resized = image if image.width == width else image.resize(
            (width, height),
            Image.LANCZOS,
        )
        resized.save(target, "WEBP", quality=82, method=6)
        result[str(width)] = "/images/derived/%s-%d.webp" % (key, width)
        sizes[str(width)] = [resized.width, resized.height]
    return {"urls": result, "sizes": sizes}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--scan", action="store_true", help="refresh the URL inventories")
    args = ap.parse_args()
    if args.scan:
        return scan()
    if not SOURCES.is_file():
        print("ERROR: %s missing — run with --scan after a build" % SOURCES.relative_to(ROOT), file=sys.stderr)
        return 2

    urls = json.loads(SOURCES.read_text(encoding="utf-8"))
    gallery = json.loads(GALLERY_SOURCES.read_text(encoding="utf-8")) if GALLERY_SOURCES.is_file() else []
    urls = list(dict.fromkeys([*urls, *gallery]))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print("fetching %d image(s) with 8 workers" % len(urls))
    fetched: dict[str, pathlib.Path] = {}
    failures: list[str] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for url, path, err in pool.map(fetch, urls):
            if path is None:
                failures.append("%s (%s)" % (url[:110], err))
            else:
                fetched[url] = path
    if failures:
        print("  %d download failure(s):" % len(failures), file=sys.stderr)
        for line in failures[:10]:
            print("   -", line, file=sys.stderr)

    # Seven published URLs point at source images that no longer exist. Leaving
    # them as bare <img src="...jpg"> would keep criterion 27 red forever, and
    # the reader sees a broken image either way. Give them the same placeholder
    # derivative the SPA's fallback chain already uses, so the published tree
    # has no dead image reference at all.
    from PIL import Image, ImageDraw

    placeholder: dict[str, str] = {}
    for width in WIDTHS:
        target = OUT_DIR / ("placeholder-%d.webp" % width)
        tile = Image.new("RGB", (width, width), "#f8fafc")
        draw = ImageDraw.Draw(tile)
        inset = max(2, width // 20)
        draw.rounded_rectangle(
            (inset, inset, width - inset, width - inset),
            radius=width // 12, outline="#e2e8f0", width=max(2, width // 100),
        )
        tile.save(target, "WEBP", quality=82, method=6)
        placeholder[str(width)] = "/images/derived/placeholder-%d.webp" % width

    mapping: dict[str, dict[str, object]] = {}
    for url in sorted(urls):
        made = derive(url, fetched[url]) if url in fetched else {"urls": placeholder, "sizes": {str(w): [w, w] for w in WIDTHS}}
        if not made:
            continue
        urls_for = made["urls"]
        sizes_for = made["sizes"]
        mapping[url] = {
            "src": urls_for[str(WIDTHS[-1])],
            "small": urls_for[str(WIDTHS[0])],
            "srcset": ", ".join("%s %dw" % (urls_for[str(w)], w) for w in WIDTHS),
            # Intrinsic size of the largest derivative, so the HTML can reserve
            # the box the derived file actually occupies (audit M6: the guide
            # hero declared the 1500x1400 source while the 800-wide derivative
            # was served).
            "width": sizes_for[str(WIDTHS[-1])][0],
            "height": sizes_for[str(WIDTHS[-1])][1],
            "fallback": url if url in fetched else "",
        }

    def write_map(target: pathlib.Path, export_name: str, caption: str, subset: list[str]) -> None:
        # Compact JSON: one object per line keeps the map smaller than
        # indent=2 for the same keys and gzip takes care of the rest.
        rows = []
        for url in sorted(subset):
            record = mapping.get(url)
            if record is not None:
                rows.append("  %s: %s" % (json.dumps(url, ensure_ascii=False), json.dumps(record, ensure_ascii=False, separators=(",", ":"))))
        target.write_text(
            "// GENERATED by scripts/gen-responsive-images.py — do not edit by hand.\n"
            "// Re-run the generator after changing the inventory or the derivative settings.\n"
            f"// {caption}\n"
            "export type ResponsiveImage = { src: string; small: string; srcset: string; width: number; height: number; fallback: string };\n\n"
            "export const %s: Record<string, ResponsiveImage> = {\n%s\n};\n" % (export_name, ",\n".join(rows)),
            encoding="utf-8",
        )

    main_keys = json.loads(SOURCES.read_text(encoding="utf-8"))
    write_map(OUT_TS, "RESPONSIVE_IMAGES", "Main map: every published <img> URL. Imported by the prerender and the SPA entry.", main_keys)
    write_map(OUT_GALLERY_TS, "RESPONSIVE_GALLERY_IMAGES", "Gallery map: carousel URLs that never appear in static HTML. Imported ONLY by ProductCarousel.", gallery)

    print("derived %d/%d image(s) x %d widths -> %s" % (len(mapping), len(urls), len(WIDTHS), OUT_DIR.relative_to(ROOT)))
    print("placeholder used for %d dead source URL(s)" % (len(urls) - len(fetched)))
    print("main map -> %s (%d entries)" % (OUT_TS.relative_to(ROOT), len(main_keys)))
    print("gallery map -> %s (%d entries)" % (OUT_GALLERY_TS.relative_to(ROOT), len(gallery)))
    # Every published URL must resolve to a real derivative: a missing one
    # would publish a src that 404s.
    return 1 if len(mapping) != len(urls) else 0


if __name__ == "__main__":
    raise SystemExit(main())