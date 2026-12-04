"""
Two instructional diagrams for the kids-bike size-chart guide.

Why these are generated rather than sourced: the article is about *how to
measure*, and every photograph available to this repo is a product shot on a
white background. A product shot cannot show where an inseam ends or which
number a saddle has to meet. Both articles this guide was written against
carry zero images for the same reason — a stock photo of a child on a bike
teaches nothing about fit.

Deliberately schematic: dimension lines, a geometric bike frame, and labels.
Nothing here is drawn freehand, so nothing can come out crooked or ambiguous
at 360 px wide on a phone. Output is 1200x675 (16:9), the ratio the article
body's figure renderer reserves — see renderFigure() in
src/lib/richContentHtml.ts.

Usage:  python3 scripts/gen-guide-diagrams.py
"""

import os

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 675
OUT = os.path.join("public", "images", "guides")

INK = (15, 23, 42)        # slate-900
MUTED = (71, 85, 105)     # slate-600
SOFT = (148, 163, 184)    # slate-400
LINE = (203, 213, 225)    # slate-300
ACCENT = (249, 115, 22)   # orange-500, the site accent
GREEN = (22, 128, 96)     # the "passes" colour
PAPER = (255, 255, 255)
WASH = (248, 250, 252)    # slate-50

REGULAR = "/System/Library/Fonts/Supplemental/Arial.ttf"
BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"


def font(size, bold=False):
    for path in ([BOLD] if bold else []) + [REGULAR, "/System/Library/Fonts/Helvetica.ttc"]:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def text_width(draw, text, f):
    box = draw.textbbox((0, 0), text, font=f)
    return box[2] - box[0], box[3] - box[1]


def measure(draw, x, y_from, y_to, label, label_side="right", colour=ACCENT, f=None, label_at="middle"):
    """Vertical dimension line with end ticks and a label beside it.

    `label_at="top"` hangs the label above the upper tick instead of beside the
    midpoint. The bike's seat-height line needs that: its midpoint falls inside
    the rear wheel, and a label painted over a wheel is unreadable at any size.
    """
    f = f or font(21, bold=True)
    draw.line([(x, y_from), (x, y_to)], fill=colour, width=3)
    for y in (y_from, y_to):
        draw.line([(x - 13, y), (x + 13, y)], fill=colour, width=3)
    tw, th = text_width(draw, label, f)
    if label_at == "top":
        # Right-edge aligned to the tick so it never runs off the canvas.
        tx = x + 13 - tw
        ty = y_from - th - 14
    else:
        ty = (y_from + y_to) / 2 - th / 2 - 3
        tx = x + 20 if label_side == "right" else x - 20 - tw
    draw.text((tx, ty), label, fill=colour, font=f)


def bike(draw, front, rear, bb, saddle, wheel_r=56):
    """A side-view frame drawn from exact points: two wheels, a diamond, a saddle.

    Every segment is a straight line between named points, so the shape cannot
    come out asymmetric. Seat tube and down tube meet at the bottom bracket;
    the top tube runs from the seat cluster to the head tube.
    """
    for (cx, cy) in (front, rear):
        draw.ellipse([cx - wheel_r, cy - wheel_r, cx + wheel_r, cy + wheel_r], outline=INK, width=4)
        draw.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=INK)

    head_top = (front[0] + 42, saddle[1] + 4)
    head_bottom = (front[0] + 30, bb[1] - 96)
    seat_cluster = (saddle[0] - 6, saddle[1] + 46)

    seg = [
        (bb, rear),                     # chainstay
        (seat_cluster, rear),           # seatstay
        (bb, seat_cluster),             # seat tube
        (seat_cluster, head_top),       # top tube
        (bb, head_bottom),              # down tube
        (head_top, head_bottom),        # head tube
        (head_bottom, front),           # fork
        (seat_cluster, saddle),         # seatpost
    ]
    for a, b in seg:
        draw.line([a, b], fill=INK, width=5)

    draw.line(
        [(saddle[0] - 44, saddle[1]), (saddle[0] + 42, saddle[1])],
        fill=ACCENT,
        width=9,
    )
    # crank + pedal, so the frame reads as a bike rather than a triangle
    draw.ellipse([bb[0] - 11, bb[1] - 11, bb[0] + 11, bb[1] + 11], outline=INK, width=4)
    draw.line([(bb[0], bb[1]), (bb[0] + 30, bb[1] + 16)], fill=INK, width=4)
    draw.line([(bb[0] + 20, bb[1] + 16), (bb[0] + 42, bb[1] + 16)], fill=INK, width=6)


def footer(draw, text):
    draw.rectangle([56, 604, 1144, 652], fill=WASH)
    draw.text((74, 616), text, fill=INK, font=font(21, bold=True))


def figure_one():
    """Inseam on the child's side, minimum seat height on the bike's side."""
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    d.text((56, 42), "Two numbers decide the fit — neither is the wheel size", fill=INK, font=font(31, bold=True))
    d.text(
        (56, 88),
        "Inseam is measured on the child. Minimum seat height is published for the bike.",
        fill=MUTED,
        font=font(22),
    )

    floor_y = 520
    # ---- left: the child's inseam, read off a tape ----
    d.line([(64, floor_y), (556, floor_y)], fill=LINE, width=4)
    d.text((64, floor_y + 12), "floor", fill=SOFT, font=font(19))

    crotch_y = 296
    # A tape: a spine with a tick every inch, longer ticks every 6.
    tape_x = 150
    d.line([(tape_x, crotch_y), (tape_x, floor_y)], fill=INK, width=2)
    for inch in range(0, 22):
        y = floor_y - inch * (floor_y - crotch_y) / 21
        length = 26 if inch % 6 == 0 else 13
        d.line([(tape_x, y), (tape_x + length, y)], fill=INK, width=2)
    for inch in range(0, 22, 6):
        y = floor_y - inch * (floor_y - crotch_y) / 21
        d.text((tape_x + 34, y - 12), f"{inch}", fill=MUTED, font=font(18))

    # crotch marker sits exactly at the 21-inch tick
    d.line([(tape_x - 40, crotch_y), (tape_x + 60, crotch_y)], fill=ACCENT, width=4)
    d.text((104, crotch_y - 30), "crotch", fill=ACCENT, font=font(19, bold=True))
    measure(d, 330, crotch_y, floor_y, "Inseam 21 in")

    d.text((64, 560), "Barefoot, feet together, no diaper bulk.", fill=SOFT, font=font(19))

    d.line([(600, 140), (600, 570)], fill=LINE, width=2)

    # ---- right: the bike, with the saddle at its lowest position ----
    d.line([(636, floor_y), (1156, floor_y)], fill=LINE, width=4)
    front, rear = (742, floor_y - 56), (1012, floor_y - 56)
    bb = (926, floor_y - 60)
    saddle = (806, 300)
    bike(d, front, rear, bb, saddle)

    measure(d, 1120, saddle[1], floor_y, "Min. seat 19 in", label_at="top")

    d.text((636, 560), "The lowest the saddle goes, from the product listing.", fill=SOFT, font=font(19))

    footer(d, "21 in inseam against 19 in minimum seat: the saddle reaches the child. Fit confirmed.")

    path = os.path.join(OUT, "kids-bike-inseam-vs-seat-height-1200x675.webp")
    img.save(path, "WEBP", quality=92, method=6)
    return path


def figure_two():
    """The three pass/fail checks, in the order they are done on the bike."""
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    d.text((56, 42), "Three checks that outrank the chart", fill=INK, font=font(31, bold=True))
    d.text(
        (56, 88),
        "Each one is pass or fail, and each one is checked on the bike — not on paper.",
        fill=MUTED,
        font=font(22),
    )

    rows = [
        (
            "Balls of both feet reach the ground, seated",
            "Hands on the bar. Heels need not touch; the balls of the feet do.",
        ),
        (
            "One inch of clearance over the frame",
            "Straddling it, feet flat on the floor, crotch about an inch above the tube.",
        ),
        (
            "Fingers reach the brake levers and can pull them",
            "A lever the child cannot reach is a bike the child cannot stop.",
        ),
    ]

    top, row_h = 148, 148
    for i, (title, detail) in enumerate(rows):
        y = top + i * row_h
        d.line([(56, y - 20), (1144, y - 20)], fill=LINE, width=1)
        # numbered disc
        disc = (96, y + 24, 148, y + 76)
        d.ellipse(disc, fill=WASH, outline=LINE, width=2)
        num = str(i + 1)
        tw, th = text_width(d, num, font(28, bold=True))
        d.text((disc[0] + (52 - tw) / 2, disc[1] + (52 - th) / 2 - 4), num, fill=ACCENT, font=font(28, bold=True))
        d.text((180, y + 20), title, fill=INK, font=font(27, bold=True))
        d.text((180, y + 66), detail, fill=MUTED, font=font(21))
        # check glyph on the right
        gx, gy = 1082, y + 34
        d.line([(gx - 16, gy + 14), (gx - 4, gy + 26)], fill=GREEN, width=6)
        d.line([(gx - 4, gy + 26), (gx + 18, gy - 2)], fill=GREEN, width=6)

    footer(d, "Source: American Academy of Pediatrics, Choosing the Right Size Bicycle.")

    path = os.path.join(OUT, "kids-bike-fit-check-1200x675.webp")
    img.save(path, "WEBP", quality=92, method=6)
    return path


def travel_system_lift():
    """What a travel system actually weighs in the hand, not on the spec sheet.

    Every published "stroller weight" in a travel-system listing is the bare
    frame. The number that decides whether the thing gets resold is that frame
    plus the seat plus the child, lifted at trunk height. The three bars are
    drawn to scale from the published weights on the site's own listings
    (Graco Verb 18.9 lb, Evenflo Pivot Modular 38.1 lb, seat ~9 lb, 15 lb child).
    """
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    d.text((56, 42), "The number the spec sheet does not give you", fill=INK, font=font(31, bold=True))
    d.text(
        (56, 88),
        "Adding the seat and a 15 lb child turns an 18.9 lb stroller into the load you lift at the trunk.",
        fill=MUTED,
        font=font(22),
    )

    # bar geometry: 1 lb = 6.2 px, capped so the tallest still fits
    base_x, max_w = 460, 620
    scale = max_w / 66.0  # 38.1 + 9 + 15 = 62.1 -> fits with headroom
    rows = [
        ("Graco Verb, bare frame", 18.9, SOFT, "18.9 lb — the published weight"),
        ("Graco Verb + SnugRide seat", 18.9 + 9, MUTED, "27.9 lb — what you carry in"),
        ("Graco Verb + seat + child", 18.9 + 9 + 15, ACCENT, "42.9 lb — lifted one-handed"),
        ("Evenflo Pivot Modular + seat + child", 38.1 + 9 + 15, INK, "62.1 lb — the reason it gets resold"),
    ]
    top, row_h, bar_h = 168, 104, 44
    for i, (label, lb, colour, note) in enumerate(rows):
        y = top + i * row_h
        d.text((56, y), label, fill=INK, font=font(23, bold=True))
        d.text((56, y + 32), note, fill=MUTED, font=font(19))
        w = int(lb * scale)
        d.rectangle([base_x, y + 4, base_x + w, y + 4 + bar_h], fill=colour)
        tw, th = text_width(d, f"{lb:.1f}", font(22, bold=True))
        d.text((base_x + w + 14, y + 4 + (bar_h - th) / 2 - 2), f"{lb:.1f}", fill=INK, font=font(22, bold=True))

    d.line([(base_x, top - 14), (base_x, top + 4 * row_h - 30)], fill=LINE, width=2)
    footer(d, "Source: published stroller weights and car-seat limits on this site's listings.")

    path = os.path.join(OUT, "stroller-travel-system-lift-1200x675.webp")
    img.save(path, "WEBP", quality=92, method=6)
    return path


def travel_system_join():
    """Where the car seat half of a bundle stops being usable.

    A travel system is a stroller plus a seat with an expiry date. The bars plot
    the published car-seat weight limit of each system against the stroller's
    own weight, so the reader can see the two facts the bundle hides: the seat
    caps first, and the stroller is the part that outlives it.
    """
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    d.text((56, 42), "The seat expires; the stroller does not", fill=INK, font=font(31, bold=True))
    d.text(
        (56, 88),
        "Published infant-seat weight limit (bar length) against stroller weight (the grey tag).",
        fill=MUTED,
        font=font(22),
    )

    base_x, max_w = 470, 560
    rows = [
        ("Graco Verb", 30, 18.9),
        ("Graco Modes Pramette", 30, 20.9),
        ("Baby Trend Passport Switch", 35, 21.3),
        ("Chicco Bravo Trio", 30, 24.9),
        ("Baby Trend EZ Ride SE", 30, 31.2),
        ("Evenflo Pivot NXT", None, 21.9),
        ("Evenflo Pivot Modular", None, 38.1),
    ]
    top, row_h, bar_h = 170, 76, 34
    scale = max_w / 40.0
    for i, (name, limit, weight) in enumerate(rows):
        y = top + i * row_h
        d.text((56, y + 6), name, fill=INK, font=font(22, bold=True))
        if limit is None:
            d.text((base_x, y + 6), "seat limit not published", fill=ACCENT, font=font(21, bold=True))
        else:
            w = int(limit * scale)
            d.rectangle([base_x, y, base_x + w, y + bar_h], fill=GREEN)
            tw, th = text_width(d, f"{limit} lb", font(19, bold=True))
            d.text((base_x + w - tw - 12, y + (bar_h - th) / 2 - 2), f"{limit} lb", fill=PAPER, font=font(19, bold=True))
        # stroller weight tag, right-aligned
        label = f"{weight} lb stroller"
        tw, th = text_width(d, label, font(19))
        d.text((1130 - tw, y + 6), label, fill=MUTED, font=font(19))

    footer(d, "A blank bar is a manufacturer that does not publish the number — not a missing value we filled in.")

    path = os.path.join(OUT, "stroller-travel-system-seat-limit-1200x675.webp")
    img.save(path, "WEBP", quality=92, method=6)
    return path


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for out in (figure_one(), figure_two(), travel_system_lift(), travel_system_join()):
        with Image.open(out) as im:
            print(f"{out}  {im.width}x{im.height}  {os.path.getsize(out) // 1024} KB")