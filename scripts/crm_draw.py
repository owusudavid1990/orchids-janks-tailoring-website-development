"""Option drawings for the JANKS order pages.

A fit, a canvas and a measurement use the whole garment, because the
difference is the whole shape. A lapel, pocket, vent, cuff, collar,
buttonhole or stitch is drawn as a close-up, with the garment as a
small locator. Outline is heavier than seams. Topstitch is dashed.
Canvas, lining and facing use the site palette so the layers separate.
"""
from __future__ import annotations

import re

from crm_flats import (
    FIT,
    GOLD,
    INK,
    L,
    R,
    back_jacket,
    fit_name,
    jacket_outline,
    shirt_shell,
)

CREAM = "#FAF9F7"
LINING = "#E5E2DC"
NAVY = "#1A2A3A"
SEAM = "#6B6B6B"


def path(d: str, fill: str = "none", stroke: str = INK, sw: float = 2.3, dash: str | None = None, opacity: float | None = None) -> str:
    extra = ""
    if dash:
        extra += f' stroke-dasharray="{dash}"'
    if opacity is not None:
        extra += f' fill-opacity="{opacity}"'
    return (
        f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" '
        f'stroke-linejoin="round" stroke-linecap="round"{extra}/>'
    )


def seam(d: str) -> str:
    return path(d, stroke=SEAM, sw=1.05)


def stitch(d: str, gap: str = "3 2.4", sw: float = 1.15, color: str = INK) -> str:
    return path(d, stroke=color, sw=sw, dash=gap)


def button(x: float, y: float, r: float = 6.5) -> str:
    return (
        f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{CREAM}" stroke="{INK}" stroke-width="1.7"/>'
        f'<circle cx="{x-r*0.32:.1f}" cy="{y-r*0.32:.1f}" r="0.9" fill="{INK}"/>'
        f'<circle cx="{x+r*0.32:.1f}" cy="{y-r*0.32:.1f}" r="0.9" fill="{INK}"/>'
        f'<circle cx="{x-r*0.32:.1f}" cy="{y+r*0.32:.1f}" r="0.9" fill="{INK}"/>'
        f'<circle cx="{x+r*0.32:.1f}" cy="{y+r*0.32:.1f}" r="0.9" fill="{INK}"/>'
    )


def locator(kind: str) -> str:
    shapes = {
        "jacket": "M8 8 L3 14 L2 26 L6 28 L8 16 L11 40 L21 38 L23 16 L26 28 L30 26 L29 14 L24 8 L16 5 Z",
        "coat": "M8 6 L3 12 L2 24 L6 26 L8 14 L11 42 L21 40 L23 14 L26 26 L30 24 L29 12 L24 6 L16 4 Z",
        "trouser": "M7 6 L25 6 L27 12 L23 12 L22 40 L16 40 L15 16 L13 16 L12 40 L6 40 L5 12 L1 12 Z",
        "vest": "M16 3 L7 12 L6 32 L12 38 L16 44 L20 38 L25 32 L24 12 Z",
        "shirt": "M7 10 L3 16 L6 24 L9 16 L11 40 L21 40 L23 16 L26 24 L29 16 L25 10 L16 14 Z",
    }
    body = path(shapes.get(kind, shapes["jacket"]), CREAM, INK, 1.15)
    return f'<g transform="translate(160,194)">{body}</g>'


def frame(detail: str, kind: str) -> str:
    return detail + locator(kind)


def hatch(x: float, y: float, w: float, h: float, gap: float = 7) -> str:
    lines = []
    i = -int(h)
    while i < w:
        x1, y1, x2, y2 = x + i, y, x + i + h, y + h
        if x1 < x:
            y1 += x - x1
            x1 = x
        if x2 > x + w:
            y2 -= x2 - (x + w)
            x2 = x + w
        if x2 > x1 and y1 < y + h and y2 > y:
            lines.append(path(f"M{x1:.1f} {max(y1, y):.1f} L{x2:.1f} {min(y2, y+h):.1f}", stroke=GOLD, sw=0.7))
        i += gap
    return "".join(lines)


def dots(x: float, y: float, w: float, h: float, gap: float = 11) -> str:
    marks = []
    yy = y + 4
    while yy < y + h - 2:
        xx = x + 4
        while xx < x + w - 2:
            marks.append(f'<circle cx="{xx:.0f}" cy="{yy:.0f}" r="1.45" fill="{GOLD}"/>')
            xx += gap
        yy += gap
    return "".join(marks)


def photo_mount(kind: str) -> tuple[str, str]:
    body = (
        path("M28 24 H148 V188 H28 Z", CREAM, INK, 2.2)
        + path("M88 86 V126 M68 106 H108", stroke=GOLD, sw=2.2)
    )
    return frame(body, kind), "Special design. The client attaches a reference picture. This frame is the placeholder until that picture is added."


def degree(label: str) -> int:
    lab = label.lower()
    if any(word in lab for word in ("super", "very")):
        return 3
    if "normal" in lab and "slight" not in lab:
        return 2
    if "slight" in lab:
        return 1
    return 2


def cm_value(label: str) -> float | None:
    match = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*cm", label.lower())
    return float(match.group(1)) if match else None


def inch_value(label: str) -> float | None:
    match = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*in", label.lower())
    return float(match.group(1)) if match else None


def kind_of(garment: str) -> str:
    return {"coat": "coat", "trouser": "trouser", "vest": "vest", "shirt": "shirt"}.get(garment, "jacket")


# --- close-ups -----------------------------------------------------------------

def buttonhole(kind: str, length: float = 78) -> str:
    """A single buttonhole, centred on 0,0, opening along x. Drawn large enough for a card."""
    h = length / 2
    s = max(0.45, min(1.0, length / 96))
    if kind == "none":
        return ""
    if kind == "fake":
        return stitch(f"M{-h:.0f} 0 H{h:.0f}", "3 3", 2.4 * s, GOLD) + stitch(f"M{-h:.0f} {7*s:.0f} H{h:.0f}", "3 3", 1.2, SEAM)
    if kind == "machine":
        return (
            path(f"M{-h+8*s:.0f} {-7*s:.0f} H{h-8*s:.0f} V{7*s:.0f} H{-h+8*s:.0f} Z", INK, INK, 2)
            + path(f"M{-h:.0f} {-14*s:.0f} V{14*s:.0f}", stroke=INK, sw=5 * s)
            + path(f"M{h:.0f} {-14*s:.0f} V{14*s:.0f}", stroke=INK, sw=5 * s)
        )
    # Handmade eyes are large on purpose: at card size a dainty eye disappears.
    spec = {
        "hand": (18, 11, 2.2),
        "05": (14, 10, 1.8),
        "06": (22, 14, 2.4),
        "10": (30, 18, 3.2),
        "08": (16, 16, 2.2),
        "02": (12, 8, 3.4),
        "01": (26, 16, 2),
    }.get(kind, (18, 11, 2.2))
    eye_rx, eye_ry, cord = spec[0] * s, spec[1] * s, spec[2]
    if kind == "08":
        eye_shape = path(f"M{-h-2:.0f} -16 H{-h+30:.0f} V16 H{-h-2:.0f} Z", INK, GOLD, 2.6)
        mouth_start = -h + 28
    elif kind == "01":
        eye_shape = path(
            f"M{-h+8:.0f} 0 C{-h-18:.0f} -22 {-h+36:.0f} -20 {-h+24:.0f} 0 "
            f"C{-h+36:.0f} 20 {-h-18:.0f} 22 {-h+8:.0f} 0 Z",
            INK, GOLD, 2.4,
        )
        mouth_start = -h + 22
    else:
        eye_shape = f'<ellipse cx="{-h+eye_rx*0.7:.0f}" cy="0" rx="{eye_rx}" ry="{eye_ry}" fill="{INK}" stroke="{GOLD}" stroke-width="{cord}"/>'
        mouth_start = -h + eye_rx * 1.1
    mouth = path(f"M{mouth_start:.0f} -6 H{h-6:.0f} V6 H{mouth_start:.0f} Z", INK, INK, 2)
    bar = path(f"M{h:.0f} -12 V12", stroke=INK, sw=4)
    cord_line = path(f"M{mouth_start:.0f} -8 H{h-8:.0f}", stroke=GOLD, sw=cord)
    if kind == "02":
        cord_line += path(f"M{mouth_start:.0f} 8 H{h-8:.0f}", stroke=GOLD, sw=cord)
    return eye_shape + mouth + bar + cord_line


def hole_at(x: float, y: float, kind: str, length: float = 78, rot: float = 0) -> str:
    return f'<g transform="translate({x:.1f} {y:.1f}) rotate({rot})">{buttonhole(kind, length)}</g>'


def cloth_panel() -> str:
    return path("M18 18 H150 V208 H18 Z", CREAM, INK, 2.4)


def lapel_close(kind: str, width: float = 1) -> str:
    """Left-front close-up. Gold marks the line that names the style."""
    blade = 46 * width
    cloth = path("M16 28 H156 V214 H16 Z", CREAM, INK, 2.3)
    collar = path("M22 46 L86 34 L78 86 L28 80 Z", CREAM, INK, 2.1)
    facing = ""
    feature = ""
    roll = stitch("M58 70 Q70 120 72 188", "4 3", 1.3, SEAM)
    hole = hole_at(78, 186, "hand", 36)
    btn = button(108, 196, 7)
    if kind == "classic":
        facing = path(f"M70 78 L{118+blade:.0f} 108 L90 198 L52 150 Z", GOLD, INK, 2.2, opacity=0.18)
        feature = path("M78 70 L108 96", stroke=GOLD, sw=3.2)
    elif kind == "notch":
        facing = path(f"M92 104 L{100+blade:.0f} 128 L84 196 L58 162 Z", GOLD, INK, 2.2, opacity=0.22)
        feature = path("M78 86 V104 H92", stroke=GOLD, sw=3.2)
    elif kind in ("peak", "peak-wide", "peak-straight", "peak-classic", "half-peak"):
        rise = {"half-peak": 8, "peak-straight": 18, "peak": 28, "peak-classic": 24, "peak-wide": 36}[kind]
        bow = 10 if kind == "peak" else 0
        if kind == "peak-wide":
            bow = 16
        tip_x = 96 + blade
        tip_y = 78 - rise
        edge = f"M70 92 L{tip_x:.0f} {tip_y:.0f} Q{tip_x-bow:.0f} 130 86 198 L54 160 Z"
        if kind == "peak-straight":
            edge = f"M70 92 L{tip_x:.0f} {tip_y:.0f} L88 198 L54 160 Z"
        facing = path(edge, GOLD, INK, 2.2, opacity=0.2)
        feature = path(f"M78 86 L{tip_x:.0f} {tip_y:.0f}", stroke=GOLD, sw=3.2)
    elif kind.startswith("shawl") and kind != "shawl-u":
        drop = {"shawl-low": 40, "shawl-big": 10, "shawl-narrow": 24}.get(kind, 22)
        reach = blade + {"shawl-narrow": -8, "shawl-big": 16, "shawl-point": 8}.get(kind, 0)
        point = f"L{88+reach:.0f} 150" if kind == "shawl-point" else ""
        facing = path(
            f"M28 78 Q70 {40+drop:.0f} {100+reach:.0f} {90+drop*0.3:.0f} Q{90+reach:.0f} 150 80 196 L52 164 Q36 110 28 78 Z",
            GOLD, INK, 2.2, opacity=0.2,
        )
        feature = path(
            f"M30 74 Q78 {36+drop:.0f} {104+reach:.0f} {96+drop*0.2:.0f} Q{92+reach:.0f} 160 78 198",
            stroke=GOLD, sw=3,
        )
        if point:
            feature += path(f"M{104+reach:.0f} 150 L{124+reach:.0f} 176 L{96+reach:.0f} 168", stroke=GOLD, sw=2.4)
        collar = ""
    elif kind == "stand":
        collar = ""
        facing = path("M24 58 H148 V112 H24 Z", GOLD, INK, 2.3, opacity=0.16)
        feature = stitch("M32 68 H140 M32 102 H140", "3 2", 1.2, GOLD)
        hole, btn = "", button(86, 86, 6)
    elif kind == "stand-round":
        collar = ""
        facing = path("M28 96 Q28 40 92 36 Q150 40 150 96 V118 H28 Z", GOLD, INK, 2.3, opacity=0.16)
        feature = stitch("M40 78 Q92 58 140 78", "3 2", 1.2, GOLD)
        hole, btn = "", ""
    elif kind == "cuban":
        collar = ""
        facing = (
            path("M18 40 L78 56 L68 168 L36 78 Z", CREAM, INK, 2.2)
            + path("M154 40 L100 56 L112 168 L138 78 Z", CREAM, INK, 2.2)
        )
        feature = path("M78 56 L68 168 M100 56 L112 168", stroke=GOLD, sw=2.8)
        hole, btn, roll = "", "", ""
    elif kind == "spread":
        collar = ""
        facing = (
            path("M16 48 L70 62 L78 118 L34 78 Z", CREAM, INK, 2.2)
            + path("M156 48 L108 62 L100 118 L140 78 Z", CREAM, INK, 2.2)
        )
        feature = path("M70 62 L78 118 M108 62 L100 118", stroke=GOLD, sw=2.8)
        hole, btn, roll = "", "", ""
    elif kind == "turndown":
        collar = path("M20 70 Q86 40 152 70 V96 H20 Z", GOLD, INK, 2.2, opacity=0.18)
        feature = path("M36 78 Q86 108 136 78", stroke=GOLD, sw=2.6)
        hole, btn = "", ""
    elif kind == "trench":
        collar = path("M16 48 Q86 28 156 48 L148 100 Q86 78 24 100 Z", GOLD, INK, 2.2, opacity=0.18)
        feature = path("M70 108 H122 L116 132 H96 L104 120 H78 Z", GOLD, INK, 2, opacity=0.35)
        feature += button(108, 122, 4)
        hole, btn = "", ""
    elif kind == "none":
        collar = path("M30 70 H140 V108 H30 Z", CREAM, INK, 2.2)
        feature = seam("M86 70 V200")
        facing, hole, btn = "", "", ""
    elif kind == "v":
        collar = ""
        facing = path("M86 28 L28 150 L52 168 L86 120 Z", CREAM, INK, 2.3)
        feature = path("M86 28 L52 168", stroke=GOLD, sw=3)
        hole, btn, roll = "", "", ""
    elif kind == "shawl-u":
        collar = ""
        facing = path("M24 64 Q100 28 160 70 L150 110 Q100 150 70 188 Q30 150 24 64 Z", GOLD, INK, 2.2, opacity=0.22)
        feature = path("M30 72 Q100 40 154 78", stroke=GOLD, sw=3.1) + path("M150 110 Q100 168 62 196", stroke=GOLD, sw=3.1)
        hole, btn, roll = "", "", ""
    elif kind == "u":
        collar = ""
        facing = path("M86 36 Q30 80 40 150 L70 168 Q86 120 86 36 Z", CREAM, INK, 2.3)
        feature = path("M86 40 Q36 90 48 156", stroke=GOLD, sw=3)
        hole, btn, roll = "", "", ""
    else:
        facing = path(f"M78 90 L{96+blade:.0f} 112 L84 196 L56 160 Z", GOLD, INK, 2.2, opacity=0.2)
        feature = path("M78 86 L96 104", stroke=GOLD, sw=3)
    top = stitch("M36 58 L74 50", "2 1.8", 0.9)
    return cloth + collar + facing + roll + feature + top + hole + btn


def lapel_kind(label: str) -> str:
    lab = label.lower()
    if "no lapel" in lab:
        return "none"
    if "trench" in lab:
        return "trench"
    if "turndown" in lab:
        return "turndown"
    if "cuban" in lab:
        return "cuban"
    if "spread" in lab:
        return "spread"
    if "round stand" in lab:
        return "stand-round"
    if "stand" in lab:
        return "stand"
    if "half peak" in lab:
        return "half-peak"
    if "no curve" in lab:
        return "peak-straight"
    if "wide curve" in lab:
        return "peak-wide"
    if "classic peak" in lab:
        return "peak-classic"
    if "peak" in lab:
        return "peak"
    if "point shawl" in lab or "point" in lab and "shawl" in lab:
        return "shawl-point"
    if "narrow shawl" in lab:
        return "shawl-narrow"
    if "big shawl" in lab:
        return "shawl-big"
    if "below round" in lab:
        return "shawl-low"
    if "shawl" in lab and '"u"' in lab:
        return "shawl-u"
    if "shawl" in lab:
        return "shawl"
    if '"u"' in lab or lab.strip() == "u":
        return "u"
    if '"v"' in lab or lab.strip() == "v":
        return "v"
    if "classic" in lab:
        return "classic"
    return "notch"


def lapel_note(kind: str, label: str) -> str:
    notes = {
        "notch": "Notch lapel. The collar and the lapel meet in a step, and the lapel rolls down to the button.",
        "classic": "Classic lapel. A notch with a higher gorge and a broader blade than the standard notch.",
        "peak": "Peak lapel. The lapel point aims upward, past the gorge, with no notch.",
        "peak-straight": "Peak lapel with a straight edge. The point still aims up, and the outer edge does not bow.",
        "peak-wide": "Peak lapel with a wide curve. The point swings out and the edge bows.",
        "peak-classic": "Classic peak. A moderate upward point and a gentle curve.",
        "half-peak": "Half peak. The point only just clears the collar, shorter than a full peak.",
        "shawl": "Shawl lapel. One continuous curve from the collar round to the button, with no notch and no peak.",
        "shawl-narrow": "Narrow shawl. The same continuous curve, cut close to the neck.",
        "shawl-big": "Wide shawl. The curve sweeps well out onto the chest.",
        "shawl-point": "Pointed shawl. The curve ends in a point instead of rolling round.",
        "shawl-low": "Low shawl. The round of the collar sits lower on the chest.",
        "stand": "Stand collar. An upright band with no lapel folded over.",
        "stand-round": "Round stand collar. The band is upright and the top corners are rounded.",
        "cuban": "Cuban collar. Long pointed leaves with no notch, lying open.",
        "spread": "Spread collar. Short points set wide apart, so the neck opening reads broad.",
        "turndown": "Turndown collar. The leaf folds down all round, without a lapel roll.",
        "trench": "Trench collar. A wide storm collar with a throat strap and buckle.",
        "none": "No lapel. The front closes with a collar band and no lapel blade.",
        "v": "V front. The opening runs straight to a point, with no collar leaf.",
        "u": "U front. The opening is rounded instead of coming to a point.",
        "shawl-u": "Shawl collar that finishes in a U-shaped opening.",
    }
    text = notes.get(kind, label)
    if "provide picture" in label.lower() or "attach pic" in label.lower():
        text += " A reference picture can be attached as well."
    return text


def canvas_close(extent: str, hand: str, layers: float, soft: bool, basting: int, fabric: bool) -> str:
    panel = path("M22 20 H168 V216 H22 Z", CREAM, INK, 2.4)
    # Facing strip along the front edge, always, so the cloth edge is readable.
    facing = path("M118 32 H156 V204 H118 Z", GOLD, INK, 1.6, opacity=0.14)
    canvas = ""
    glue = ""
    if extent == "full":
        canvas = path("M36 40 H112 V196 H36 Z", GOLD, GOLD, 1.3, opacity=0.34) + hatch(36, 40, 76, 156, 6 if not soft else 11)
    elif extent == "half":
        canvas = path("M36 40 H112 V118 H36 Z", GOLD, GOLD, 1.3, opacity=0.34) + hatch(36, 40, 76, 78, 6 if not soft else 11)
        glue = dots(40, 128, 68, 64, 12)
    elif extent == "fused":
        glue = dots(36, 44, 76, 150, 10)
    sheets = ""
    if layers:
        full_sheets = int(layers)
        frac = layers - full_sheets
        for n in range(full_sheets):
            sheets += path(f"M{40+n*6:.0f} {188-n*5:.0f} H{78+n*6:.0f}", stroke=INK, sw=1.6)
        if frac:
            sheets += path(f"M{40+full_sheets*6:.0f} {188-full_sheets*5:.0f} H{58+full_sheets*6:.0f}", stroke=INK, sw=1.6)
    stitches = ""
    if hand == "full":
        stitches = stitch("M112 44 V192", "3 2.4", 2.4, GOLD)
    elif hand == "half":
        stitches = stitch("M112 44 V110", "3 2.4", 2.4, GOLD)
    elif hand == "mixed":
        stitches = hatch(36, 118, 76, 78, 12)
    baste = ""
    if basting:
        gap = "10 6" if basting == 1 else "5 3"
        baste = stitch("M44 70 H104", gap, 1.6, INK)
        if basting >= 2:
            baste += stitch("M44 86 H104", gap, 1.6, INK)
        if fabric:
            baste += path("M40 56 H116 V132 H40 Z", CREAM, INK, 1.5, opacity=1)
            baste += stitch("M48 64 H108 M48 124 H108", "8 4", 1.2, GOLD)
    return panel + facing + canvas + glue + sheets + stitches + baste


def craft_note(label: str) -> str:
    lab = label.lower()
    if "second fitting with fabric" in lab:
        return "Second fitting in the cloth. The jacket is basted together in the real fabric so the fit can be checked before it is finished."
    if "second basted" in lab:
        return "Second basted fitting. A second row of basting holds the canvas while the fit is checked again."
    if "handmade trial" in lab:
        return "Handmade trial fitting. The chest is held with short hand basting, not the final stitches."
    if "quick trial" in lab:
        return "Quick trial fitting. Long, widely spaced basting holds the pieces for a first try-on."
    if "unstructured" in lab or "no canvas" in lab:
        return "Unstructured. No floating canvas and no glue. The front is cloth only."
    if "fused" in lab:
        return "Fused front. The interlining is glued on, shown as dots. Nothing is floating."
    if "full canvas" in lab and "half handmade" in lab:
        return "Full canvas, half handmade. Horsehair floats from the shoulder to the hem, with hand pick stitch on the upper half only."
    if "full canvas" in lab and "full handmade" in lab:
        return "Full canvas, fully handmade. Horsehair floats from the shoulder to the hem, and the edge is pick-stitched by hand the whole way."
    if "half canvas" in lab and "half handmade" in lab:
        return "Half canvas, partly handmade. The canvas floats only through the chest. Hand pick stitch stops at the chest."
    if "half canvas" in lab and "full handmade" in lab:
        return "Half canvas, fully handmade. Canvas through the chest, fused below, with hand pick stitch along the canvas edge."
    if "full canvas" in lab:
        return "Full canvas. A floating horsehair piece runs from the shoulder to the hem. Nothing below the chest is glued."
    if "half canvas" in lab:
        return "Half canvas. Horsehair floats from the shoulder through the chest. Below that the front is fused, shown as glue dots."
    return label


def lining_close(mode: str) -> str:
    shell = path("M22 20 H168 V216 H22 Z", CREAM, INK, 2.4)
    if mode == "full":
        inner = path("M34 34 H154 V204 H34 Z", LINING, SEAM, 1.2)
    elif mode == "half":
        inner = path("M34 34 H154 V120 H34 Z", LINING, SEAM, 1.2) + path("M118 120 H154 V204 H118 Z", GOLD, INK, 1.3, opacity=0.16)
    elif mode == "facing":
        inner = path("M118 34 H154 V204 H118 Z", GOLD, INK, 1.4, opacity=0.2)
    elif mode == "regular-unstructured":
        inner = path("M34 34 H154 V204 H34 Z", LINING, SEAM, 1, opacity=0.85) + seam("M48 48 H140")
    else:
        # nothing, and the sleeve turned out bare
        inner = (
            path("M36 36 H120 V168 H36 Z", CREAM, INK, 1.6)
            + path("M78 70 H150 V150 H78 Z", CREAM, INK, 2)
            + seam("M90 82 H138 M90 138 H138")
        )
    return shell + inner


def lining_note(mode: str) -> str:
    return {
        "full": "Fully lined. The lining covers the whole inside, body and front.",
        "half": "Half lined. Lining covers the top. Below the waist only a cloth facing remains.",
        "facing": "No lining. Only a cloth facing finishes the front edge. The rest is the outer cloth.",
        "regular-unstructured": "Unstructured, with a light lining and no canvas.",
        "bare": "Nothing inside, and no sleeve lining. The sleeve is shown turned out, cloth on both sides.",
    }[mode]


def shoulder_close(pad: float, pleat: bool, rope: bool, belt: bool) -> str:
    cloth = path("M16 78 Q70 40 120 70 L150 150 L118 168 L100 96 L40 120 L16 150 Z", CREAM, INK, 2.4)
    seam_line = seam("M40 108 Q80 78 118 74")
    pad_shape = ""
    if pad > 0:
        thick = 6 + pad * 28
        pad_shape = path(
            f"M48 112 Q90 {112-thick:.0f} 124 86 L118 74 Q80 78 40 108 Z",
            GOLD, GOLD, 1, opacity=0.35,
        )
    rope_line = ""
    if rope:
        rope_line = path("M108 74 Q132 28 156 78", stroke=GOLD, sw=3)
    gathers = ""
    if pleat:
        for i, x in enumerate((96, 108, 120, 132)):
            gathers += path(f"M{x} 70 Q{x-8} 96 {x+2} 118", stroke=GOLD, sw=1.5)
    strap = ""
    if belt:
        strap = path("M18 124 H70 L64 142 H24 Z", GOLD, INK, 1.6, opacity=0.3) + button(58, 133, 3.5)
    return cloth + pad_shape + seam_line + rope_line + gathers + strap + stitch("M48 100 Q86 74 116 78", "2.4 2", 0.9)


def shoulder_note(label: str, pad: float, pleat: bool, rope: bool) -> str:
    if rope:
        return "Roped shoulder. The sleeve head is raised above the shoulder seam, which gives the little ridge at the top of the sleeve."
    if pleat and pad <= 0:
        return "Pleated shoulder, no pad. The sleeve head is gathered into the armhole and there is no shoulder pad."
    if pleat:
        return f"Pleated shoulder with a light pad. Gathers at the sleeve head, and a thin pad ({label})."
    if pad <= 0:
        return "Natural shoulder. No pad and no pleat. The sleeve head follows the shoulder line."
    if pad >= 1:
        return "Thicker pad. A deeper wedge sits under the shoulder seam and squares the line."
    if pad <= 0.25:
        return "Light pad. A thin wedge under the shoulder, just enough to hold the line."
    return "Standard pad. A shoulder pad sits under the seam. The drawing shows its thickness."


def pocket_close(style: str) -> str:
    cloth = path("M16 28 H168 V200 H16 Z", CREAM, INK, 2.3)
    seam_line = seam("M28 40 V188")

    def welt(y: float, curve: float = 0, slant: float = 0) -> str:
        if curve:
            return path(f"M40 {y:.0f} Q92 {y+curve:.0f} 144 {y:.0f} L144 {y+8:.0f} Q92 {y+curve+8:.0f} 40 {y+8:.0f} Z", CREAM, INK, 1.8)
        return path(f"M40 {y+slant:.0f} L144 {y:.0f} V{y+7:.0f} L40 {y+slant+7:.0f} Z", CREAM, INK, 1.8)

    def flap(y: float, depth: float, pointed: bool = False, curved: bool = False, slant: float = 0) -> str:
        if pointed:
            return path(f"M40 {y:.0f} H144 L128 {y+depth:.0f} L92 {y+depth+16:.0f} L56 {y+depth:.0f} Z", GOLD, INK, 1.8, opacity=0.2)
        if curved:
            return path(f"M40 {y:.0f} H144 L140 {y+depth-6:.0f} Q92 {y+depth+18:.0f} 44 {y+depth-6:.0f} Z", GOLD, INK, 1.8, opacity=0.2)
        return path(f"M{40+slant:.0f} {y:.0f} L144 {y+slant:.0f} L140 {y+depth:.0f} L44 {y+depth-slant:.0f} Z", GOLD, INK, 1.8, opacity=0.2)

    def patch(y: float, bellows: bool = False) -> str:
        body = path(f"M44 {y:.0f} H140 V{y+52:.0f} H44 Z", CREAM, INK, 2)
        top = stitch(f"M50 {y+6:.0f} H134 M50 {y+46:.0f} H134 M50 {y+6:.0f} V{y+46:.0f} M134 {y+6:.0f} V{y+46:.0f}", "2.5 2", 1)
        side = ""
        if bellows:
            side = path(f"M140 {y+4:.0f} L154 {y+14:.0f} V{y+44:.0f} L140 {y+52:.0f}", stroke=GOLD, sw=1.8) + path(
                f"M44 {y+4:.0f} L30 {y+14:.0f} V{y+44:.0f} L44 {y+52:.0f}", stroke=GOLD, sw=1.8
            )
        return body + top + side

    drawing = cloth + seam_line
    if style == "none":
        drawing += seam("M40 110 H144")
    elif style == "curved":
        drawing += welt(96, 16) + stitch("M48 104 Q92 118 136 104", "2 1.8", 0.9)
    elif style == "boat":
        drawing += welt(100, 28) + stitch("M48 112 Q92 132 136 112", "2 1.8", 0.9)
    elif style == "straight":
        drawing += welt(100) + stitch("M48 104 H136", "2 1.8", 0.9)
    elif style == "patch":
        drawing += patch(78)
    elif style == "patch-fashion":
        drawing += path("M48 70 H150 L132 150 L40 132 Z", CREAM, GOLD, 2.2) + stitch("M56 82 L140 78", "2.4 2", 1)
    elif style == "patch-small":
        drawing += patch(70) + path("M112 132 H156 V168 H112 Z", CREAM, GOLD, 1.8)
    elif style == "patch-and-welt":
        drawing += flap(48, 18, pointed=True) + patch(70) + welt(150)
    elif style == "welt-3":
        drawing += welt(58) + welt(96) + welt(128)
    elif style == "accordion-hidden":
        drawing += patch(80) + path("M140 92 L150 104 L140 116", stroke=GOLD, sw=1.8)
    elif style == "patch-point":
        drawing += flap(70, 22, pointed=True) + patch(96)
    elif style == "patch-curve":
        drawing += flap(70, 20, curved=True) + patch(98)
    elif style == "pair":
        drawing += patch(48) + patch(118)
    elif style == "pair-point":
        drawing += flap(40, 16, pointed=True) + patch(60) + flap(118, 16, pointed=True) + patch(136)
    elif style == "pair-curve":
        drawing += flap(40, 14, curved=True) + patch(62) + flap(116, 14, curved=True) + patch(136)
    elif style == "double":
        drawing += welt(96) + welt(112)
    elif style == "single":
        drawing += welt(104)
    elif style == "flap":
        drawing += welt(108) + flap(78, 28)
    elif style == "flap-3":
        drawing += welt(64, slant=0) + path("M36 64 H78 V72 H36 Z", CREAM, INK, 1.5) + welt(118) + flap(92, 24)
    elif style == "ticket":
        drawing += welt(70) + welt(118) + flap(92, 24)
    elif style == "accordion":
        drawing += patch(80, bellows=True)
    elif style == "slant":
        drawing += welt(100, slant=18) + flap(78, 26, slant=14)
    elif style == "slant-hard":
        drawing += welt(96, slant=32) + flap(70, 26, slant=26)
    elif style == "jeans":
        drawing += path("M48 70 Q70 150 150 120", stroke=INK, sw=2.2) + path("M150 112 L158 104", stroke=GOLD, sw=2)
        drawing += f'<circle cx="156" cy="108" r="3" fill="{GOLD}" stroke="{INK}" stroke-width="1"/>'
    elif style == "seam":
        drawing += path("M36 48 Q48 120 36 186", stroke=GOLD, sw=3)
    elif style == "phone":
        drawing += welt(100, slant=16) + path("M58 118 H96 V148 H58 Z", LINING, INK, 1.3) + welt(124)
    elif style == "flap-height":
        drawing += welt(120)
    elif style == "watch-curve":
        drawing += flap(70, 36, curved=True) + welt(108)
    elif style == "watch-point":
        drawing += flap(70, 28, pointed=True) + welt(108)
    elif style == "watch-plain":
        drawing += welt(96)
    else:
        drawing += welt(104) + flap(78, 26)
    return drawing


def pocket_style(label: str) -> tuple[str, str]:
    lab = label.lower()
    if lab.strip() in ("no", "no pocket", "no pockets", "no flaps", "no watch pockets"):
        return "none", "No pocket. The cloth is left plain, with only the seam."
    if "watch" in lab and "curve" in lab:
        return "watch-curve", "Watch pocket with a curved flap, set on the waistband."
    if "watch" in lab and "point" in lab:
        return "watch-point", "Watch pocket with a pointed flap."
    if "watch" in lab:
        return "watch-plain", "Watch pocket. A small welt with no flap."
    if "jeans" in lab:
        return "jeans", "Jeans pocket. A curved opening with a rivet at the corner."
    if "phone" in lab:
        return "phone", "Slant pocket with a phone pocket on the inside of the bag."
    if "seam" in lab and "pocket" in lab:
        return "seam", "Seam pocket. The opening is the side seam itself, with no welt."
    if "super slant" in lab:
        return "slant-hard", "Steep slant. The pocket mouth drops sharply toward the side seam."
    if "slant" in lab:
        return "slant", "Slanted pocket. The mouth angles down toward the side, about a finger's width."
    if "boat" in lab:
        return "boat", "Boat chest pocket. A wide, shallow curve."
    if "curved" in lab or "curve" in lab and "patch" not in lab and "flap" not in lab:
        return "curved", "Curved chest welt. The mouth bows slightly."
    if "visible accordion" in lab:
        return "accordion", "Accordion patch with the pleats visible on the outside."
    if "accordion" in lab or "bellows" in lab:
        return "accordion-hidden", "Accordion pocket. The pleat is tucked inside, so only a hint shows at the side."
    if "ticket" in lab:
        return "ticket", "Flap pockets plus a smaller ticket pocket above."
    if "3 pocket" in lab and "flap" in lab:
        return "flap-3", "Three pockets, each with a flap. The third sits above the waist pockets."
    if "3 pocket" in lab:
        return "welt-3", "Three jetted pockets, no flaps. Two at the waist and a smaller one above."
    if "left&rigth" in lab or "left&right" in lab or "left & rigth" in lab:
        if "point" in lab:
            return "pair-point", "Patch pockets on both sides, each with a pointed flap."
        if "curve" in lab:
            return "pair-curve", "Patch pockets on both sides, each with a curved flap."
        return "pair", "Patch pockets on both sides, with no flaps."
    if "point flap" in lab or "pointed" in lab:
        return "patch-point", "Patch pocket with a pointed flap."
    if "curve flap" in lab:
        return "patch-curve", "Patch pocket with a curved flap."
    if "no flap" in lab and "patch" in lab:
        return "patch", "Patch pocket with no flap."
    if "fashion" in lab:
        return "patch-fashion", "Fashion patch. A shaped pocket, deeper than the regular patch."
    if "small patch" in lab or "1 right" in lab:
        return "patch-small", "Two patch pockets, plus a smaller patch on the right."
    if "normal pocket" in lab and "patch" in lab:
        return "patch-and-welt", "A flap patch, and a welt pocket beside it."
    if "patch" in lab and "flap" in lab:
        return "patch-point", "Patch pocket covered by a flap."
    if "patch" in lab:
        return "patch", "Patch pocket. A piece of cloth stitched on, with no flap."
    if "double piping" in lab or "double" in lab and "piping" in lab:
        return "double", "Jetted pocket. Two piped welts and no flap."
    if "single piping" in lab:
        return "single", "Single piping. One welt, and no flap."
    if "no flap" in lab and "piping" not in lab:
        return "straight", "Straight welt with the flap left off."
    if "flap" in lab:
        return "flap", "Flap pocket. The flap covers a welt underneath."
    if "straight" in lab:
        return "straight", "Straight chest welt."
    return "flap", "Flap pocket."


def flap_height_close(cm: float | None) -> str:
    depth = 36 if cm is None else 22 + (cm - 5) * 18
    cloth = path("M16 24 H168 V210 H16 Z", CREAM, INK, 2.3)
    welt = path("M36 150 H148 V160 H36 Z", CREAM, INK, 1.8)
    flap = path(f"M36 {150-depth:.0f} H148 V150 H36 Z", GOLD, INK, 2, opacity=0.22)
    top = stitch(f"M44 {156-depth:.0f} H140", "2.4 2", 1)
    return cloth + flap + welt + top


def vent_close(style: str) -> str:
    cloth = path("M20 20 H170 V214 H20 Z", CREAM, INK, 2.4)
    centre = seam("M95 28 V150")
    hem = path("M28 200 H162", stroke=INK, sw=2.2)
    drawing = cloth + centre + hem
    if style == "single":
        drawing += path("M95 132 V206", stroke=GOLD, sw=3.2)
        drawing += path("M95 140 H118 V206 H95 Z", LINING, SEAM, 1, opacity=1)
    elif style == "double":
        drawing += path("M48 132 V206 M142 132 V206", stroke=GOLD, sw=3.2)
        drawing += path("M48 146 H68 V206 H48 Z", LINING, "none", 0) + path("M122 146 H142 V206 H122 Z", LINING, "none", 0)
    elif style == "belt":
        drawing += path("M95 132 V206", stroke=GOLD, sw=3)
        drawing += path("M58 118 H132 L126 138 H64 Z", GOLD, INK, 1.6, opacity=0.28)
        drawing += button(118, 128, 4)
    elif style == "half-belt":
        drawing += path("M70 124 H120", stroke=GOLD, sw=6)
        drawing += path("M95 132 V206", stroke=GOLD, sw=3)
    elif style == "full-belt":
        drawing += path("M28 118 H162 V140 H28 Z", GOLD, INK, 1.8, opacity=0.25)
        drawing += button(132, 129, 5)
    elif style == "pleat":
        drawing += path("M78 120 L95 206 L112 120", stroke=GOLD, sw=2.4)
        drawing += seam("M95 130 V200")
    elif style == "side-pleat":
        drawing += path("M52 120 V206 M138 120 V206", stroke=GOLD, sw=2.6)
        drawing += seam("M64 120 V206 M126 120 V206")
    elif style == "tails":
        drawing += path("M70 130 L40 214 M120 130 L150 214", stroke=GOLD, sw=2.6)
        drawing += path("M95 150 V200", stroke=GOLD, sw=2)
    elif style == "buttons":
        drawing += path("M95 150 V206", stroke=GOLD, sw=3)
        drawing += button(112, 168, 5) + button(112, 190, 5)
    elif style == "accordion":
        drawing += path("M95 140 V206", stroke=GOLD, sw=3)
        drawing += path("M78 150 L95 166 L78 182 L95 198", stroke=INK, sw=1.5)
    elif style == "wrap":
        drawing += path("M24 130 Q95 168 166 130", stroke=GOLD, sw=5)
    else:
        drawing += path("M36 196 H154", stroke=GOLD, sw=2.4)
    return drawing


def vent_from_label(label: str) -> tuple[str, str]:
    lab = label.lower()
    if "no vent" in lab:
        return "none", "No vent. The back hem is closed in one piece."
    if "anti fork" in lab or "anti-fork" in lab:
        return "belt", "Double vents with a small strap across the top, so the vent cannot split open."
    if "hidden accordion" in lab or "accordion" in lab:
        return "accordion", "Single vent with a hidden accordion pleat behind it, so the skirt can stretch."
    if "with buttons" in lab or "button" in lab:
        return "buttons", "Single vent closed with buttons on the overlap."
    if "double" in lab:
        return "double", "Double vents. One vent in each side of the back, so the skirt opens over the hips."
    if "single" in lab or lab.strip() == "centre vent":
        return "single", "Single vent. One opening in the centre back seam."
    return "single", "Single vent in the centre back."


def cuff_close(count: int, stacked: bool, slanted: bool, shape: str) -> str:
    cloth = path("M48 16 H150 L164 214 H36 Z", CREAM, INK, 2.4)
    placket = stitch("M118 40 V200", "2.4 2", 1.1)
    drawing = cloth + placket + seam("M48 16 L36 214")
    if shape == "round":
        drawing += path("M36 150 H164 V214 Q100 188 36 214 Z", LINING, INK, 1.8)
    elif shape == "square":
        drawing += path("M36 156 H164 V214 H36 Z", LINING, INK, 1.8)
    elif shape == "safari":
        drawing += path("M30 120 H170 V148 H30 Z", GOLD, INK, 1.6, opacity=0.28)
        drawing += path("M150 120 L168 134 L150 148", stroke=INK, sw=1.8)
        drawing += button(78, 134, 5)
    elif shape == "safari-point":
        drawing += path("M30 118 H150 L176 134 L150 150 H30 Z", GOLD, INK, 1.6, opacity=0.28)
        drawing += button(70, 134, 5)
    elif shape == "belt":
        drawing += path("M28 96 H168 V122 H28 Z", GOLD, INK, 1.6, opacity=0.25)
        drawing += button(140, 109, 4.5)
    elif shape == "none":
        drawing += seam("M70 180 H150")
    else:
        gap = 14 if stacked else 28
        lean = 18 if slanted else 0
        for i in range(count):
            y = 168 - i * gap
            x = 96 + (i * lean / max(count - 1, 1) if count > 1 else 0)
            drawing += button(x, y, 7)
            drawing += hole_at(x - 22, y, "machine" if not stacked else "hand", 22, -25 if slanted else 0)
    return drawing


def cuff_note(label: str) -> str:
    lab = label.lower()
    if "no button" in lab:
        return "Plain cuff. The sleeve ends with a placket and no buttons."
    if "turnup round" in lab or "turn up round" in lab:
        return "Turned-up cuff with a round corner. The lining shows on the turn-back."
    if "turnup square" in lab or "turn up square" in lab:
        return "Turned-up cuff with a square corner."
    if "point" in lab and "safari" in lab:
        return "Safari cuff. A pointed strap closes over the sleeve."
    if "safari" in lab:
        return "Safari cuff. A straight strap and button close the sleeve."
    if "belt" in lab:
        return "Sleeve belt. A strap and button sit above the cuff."
    bits = []
    match = re.search(r"(\d+)", lab)
    bits.append(f"{match.group(1)} buttons" if match else "Buttons")
    if "stacked" in lab:
        bits.append("set touching, in a stack")
    elif "slant" in lab:
        bits.append("on a slant")
    else:
        bits.append("evenly spaced")
    if "fake" in lab:
        bits.append("The holes are stitched only. They do not open.")
    elif "handmade" in lab:
        bits.append("The holes are corded and worked by hand.")
    elif "machine" in lab:
        bits.append("The holes are sewn by machine, with a bar at each end.")
    elif "no buttonhole" in lab:
        return "No sleeve buttonholes. The cuff is plain cloth."
    return "Sleeve cuff. " + ", ".join(bits) + "."


def hole_kind(label: str) -> str:
    lab = label.lower()
    if "no buttonhole" in lab or "no lapel" in lab and "buttonhole" in lab:
        return "none"
    if "fake" in lab:
        return "fake"
    for code in ("05", "06", "10", "08", "02", "01"):
        if lab.startswith(code) or f" {code} " in f" {lab} ":
            return code
    if "handmade" in lab or "milan" in lab:
        return "hand"
    return "machine"


def hole_note(kind: str, where: str) -> str:
    if kind == "none":
        return f"No {where}. The cloth is left plain."
    if kind == "fake":
        return f"Fake {where}. A line of stitching only. It does not open, so the button cannot pass through."
    if kind == "machine":
        return f"Machine {where}. A straight slit with a bar tack at each end."
    if kind == "hand":
        return f"Handmade {where}. Corded, with a round eye at one end, worked by hand."
    return (
        f"Factory code {kind}. A handmade eyelet of this shape. "
        "The code is the factory's own number, not a traditional name."
    )


def placket_close(total: int, fastened: int, double: bool, hidden: bool, safari: bool, slant: bool = False) -> str:
    cloth = path("M28 16 H172 V220 H28 Z", CREAM, INK, 2.3)
    if hidden:
        cloth += path("M78 30 H112 V210 H78 Z", GOLD, INK, 1.5, opacity=0.12)
        cloth += seam("M112 30 V210")
        for i in range(total):
            cloth += f'<circle cx="96" cy="{60+i*28:.0f}" r="6" fill="none" stroke="{SEAM}" stroke-width="1.2" stroke-dasharray="2 2"/>'
        return cloth
    drawing = cloth
    if safari:
        drawing += path("M36 150 H78 V200 H36 Z", CREAM, INK, 1.6) + stitch("M42 156 V194 M72 156 V194", "2 1.6", 0.8)
    xs = (78, 122) if double else (100,)
    gap = min(36, 150 / max(total, 1))
    top = 48
    for i in range(total):
        y = top + i * gap
        lean = i * 10 if slant else 0
        for x in xs:
            x = x + lean
            if i < total - fastened:
                drawing += hole_at(x, y, "hand", 26)
            else:
                drawing += button(x, y, 8)
                drawing += hole_at(x - 16, y, "machine", 18)
    return drawing


def placket_note(label: str, total: int, fastened: int, double: bool, hidden: bool) -> str:
    lab = label.lower()
    if hidden:
        return f"Hidden front. {total} buttons sit under the placket edge, so they do not show."
    if "safari" in lab:
        return "Safari front. Five buttons and a bellows pocket."
    if double:
        return f"Double breasted. {total} buttons in two columns, with {fastened} fastened at the waist. The ones above are left open under the lapel."
    if fastened < total:
        return f"Single breasted, {total} buttons, {fastened} fastened. The top button sits under the roll and is left open."
    return f"Single breasted, {total} button{'s' if total != 1 else ''}, all fastened."


def hem_close(shape: str) -> str:
    if shape == "square":
        edge = "M28 40 H150 V200 H28 Z"
        feature = path("M118 150 H156 V196", stroke=GOLD, sw=3)
    elif shape == "big":
        edge = "M28 40 H150 V120 Q110 210 28 150 Z"
        feature = path("M150 120 Q100 200 36 150", stroke=GOLD, sw=3)
    elif shape == "straight":
        edge = "M24 40 H168 V168 H24 Z"
        feature = path("M24 168 H168", stroke=GOLD, sw=3.2)
    elif shape == "sharp":
        edge = "M40 30 H150 V120 L95 200 L40 120 Z"
        feature = path("M150 120 L95 200 L40 120", stroke=GOLD, sw=3)
    elif shape == "sharp-slant":
        edge = "M40 30 H150 L168 150 L100 210 L20 150 Z"
        feature = path("M150 40 L168 150", stroke=GOLD, sw=3)
    elif shape == "straight-slant":
        edge = "M28 36 H160 L176 168 H20 Z"
        feature = path("M160 36 L176 168", stroke=GOLD, sw=3)
    else:
        edge = "M28 40 H150 V160 Q100 196 28 168 Z"
        feature = path("M150 160 Q100 196 28 168", stroke=GOLD, sw=3)
    return path(edge, CREAM, INK, 2.4) + feature


def hem_note(shape: str) -> str:
    return {
        "square": "Square front. The hem corner is a right angle.",
        "big": "Deep round hem. The front corner sweeps up in a long curve.",
        "round": "Standard round hem. A gentle curve at the front corner.",
        "straight": "Straight hem. The edge runs level.",
        "sharp": "Pointed front. The hem comes to a point on the centre.",
        "sharp-slant": "Pointed hem with a slanted button line.",
        "straight-slant": "Straight hem with a slanted button line.",
    }.get(shape, "Hem shape.")


def stitch_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    cm = cm_value(label) or 0.4
    gap = {0.15: "1.4 1.3", 0.6: "5 3.5", 0.9: "9 6"}.get(cm, "4 3")
    cloth = path("M20 20 H150 V214 H20 Z", CREAM, INK, 2.4)
    edge = path("M78 28 Q92 80 70 200", stroke=INK, sw=2.6)
    if "no stitch" in lab:
        return cloth + edge, "No pick stitch. The lapel edge is left plain."
    color = GOLD
    rows = ""
    if "sewing" in lab:
        offset = 8 + cm * 28
        rows = path(f"M{70+offset:.0f} 32 Q{84+offset:.0f} 84 {62+offset:.0f} 198", stroke=color, sw=2.4)
        note = f"Machine sewing, set about {cm:g} cm back from the lapel edge. A solid line, not a hand pick."
    else:
        rows = stitch("M86 32 Q100 84 78 198", gap, 1.8, color)
        note = f"Pick stitch about {cm:g} cm apart. The dashes show the spacing."
    if "double" in lab:
        rows += stitch("M96 36 Q110 88 86 196", gap, 1.6, color)
        note = "Two rows of pick stitch, side by side."
    if lab.startswith("all") or "all " in lab:
        rows += stitch("M36 150 H120", gap, 1.5, color)
        note = "Pick stitch on the lapel and continued along the pocket and hem, in the cloth colour."
    return cloth + edge + rows, note


def satin_close(label: str) -> str:
    lab = label.lower()
    cloth = path("M18 20 H168 V214 H18 Z", CREAM, INK, 2.3)
    regions = {
        "lapel": "M70 40 L140 78 L86 168 L48 120 Z",
        "collar": "M28 28 L86 20 L78 52 L30 48 Z",
        "piping": "M40 150 H130 V162 H40 Z",
        "breast": "M108 78 H148 V92 H108 Z",
        "cuff": "M18 180 H70 V210 H18 Z",
    }
    drawing = cloth
    for name, d in regions.items():
        on = (
            (name == "lapel" and "lapel" in lab)
            or (name == "collar" and "collar" in lab)
            or (name == "piping" and "piping" in lab)
            or (name == "breast" and "breasted" in lab)
            or (name == "cuff" and "cuff" in lab)
        )
        if on:
            drawing += path(d, GOLD, GOLD, 1.6, opacity=0.62)
        else:
            drawing += path(d, "none", SEAM, 1)
    return drawing


def satin_note(label: str) -> str:
    return f"Satin facing on: {label}. The gold cloth is the satin. The plain areas stay in the suiting."


def label_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M20 30 H170 V200 H20 Z", LINING, INK, 2.2)
    neck = path("M40 48 Q95 90 150 48 V78 Q95 112 40 78 Z", CREAM, INK, 1.8)
    drawing = cloth + neck
    if "nothing" in lab or lab.strip() == "no":
        return drawing, "No label. The inside of the collar is left plain."

    def tag(x: float, logo: bool, yours: bool) -> str:
        if logo:
            return f'<circle cx="{x:.0f}" cy="92" r="14" fill="{GOLD}" fill-opacity="0.85" stroke="{INK}" stroke-width="1.4"/>'
        if yours:
            return path(f"M{x-18:.0f} 76 H{x+18:.0f} V110 H{x-18:.0f} Z", GOLD, INK, 1.6, opacity=0.75)
        return path(f"M{x-14:.0f} 82 H{x+14:.0f} V104 H{x-14:.0f} Z", CREAM, INK, 1.6) + seam(f"M{x-10:.0f} 90 H{x+10:.0f} M{x-10:.0f} 96 H{x+6:.0f}")

    note_bits = []
    if "left your logo" in lab:
        drawing += tag(62, True, True)
        note_bits.append("your logo on the left")
    elif "left your label" in lab:
        drawing += tag(62, False, True)
        note_bits.append("your label on the left")
    if "right your logo" in lab:
        drawing += tag(128, True, True)
        note_bits.append("your logo on the right")
    elif "right your label" in lab:
        drawing += tag(128, False, True)
        note_bits.append("your label on the right")
    if "right fabric" in lab:
        drawing += tag(128, False, False)
        note_bits.append("the cloth label on the right")
    if "left fabric" in lab:
        drawing += tag(62, False, False)
        note_bits.append("the cloth label on the left")
    if not note_bits:
        drawing += tag(95, False, True)
        note_bits.append("a label at the neck")
    return drawing, "Inside the collar: " + " and ".join(note_bits) + "."


def sweat_close(label: str) -> str:
    lab = label.lower()
    cloth = path("M20 20 H170 V200 H20 Z", CREAM, INK, 2.2)
    arm = path("M30 30 Q90 80 40 190", stroke=INK, sw=2)
    fill = LINING if "lining" in lab else CREAM
    if "heart" in lab:
        pad = path("M70 90 Q70 60 95 78 Q120 60 120 90 Q120 130 95 156 Q70 130 70 90 Z", fill, GOLD, 2)
    elif "'u'" in lab or "u " in lab or lab.startswith("u"):
        pad = path("M64 70 H124 V150 H104 V100 H84 V150 H64 Z", fill, GOLD, 2)
    elif "half round" in lab or "half" in lab:
        pad = path("M60 80 H130 V120 Q95 170 60 120 Z", fill, GOLD, 2)
    else:
        pad = path("M66 78 H128 V150 H66 Z", fill, GOLD, 2)
    return cloth + arm + pad


def sweat_note(label: str) -> str:
    cloth = "lining" if "lining" in label.lower() else "the outer cloth"
    return f"Underarm shield in {cloth}. The gold outline is the shape of the pad: {label}."


def monogram_close(label: str, garment: str) -> str:
    lab = label.lower()
    if garment == "shirt":
        cloth = path("M20 20 H170 V210 H20 Z", CREAM, INK, 2.2)
    else:
        cloth = path("M20 24 H168 V208 H20 Z", LINING, INK, 2.2)
    mark = path("M92 78 V132 H118", stroke=GOLD, sw=3.4)
    if "small fabric" in lab or "below" in lab:
        cloth += path("M70 130 H140 V168 H70 Z", CREAM, INK, 1.5)
        x = 118 if "right" in lab else 86
        mark = path(f"M{x:.0f} 138 V160 H{x+22:.0f}", stroke=GOLD, sw=2.6)
    elif "felt" in lab or "collar" in lab:
        cloth += path("M30 36 H160 V78 H30 Z", CREAM, INK, 1.8)
        mark = path("M90 46 V70 H112", stroke=GOLD, sw=2.8)
    elif "french" in lab:
        cloth += path("M28 120 H168 V200 H28 Z", CREAM, INK, 2)
        side = 128 if "right" in lab else 48
        mark = path(f"M{side:.0f} 150 V186 H{side+36:.0f}", stroke=GOLD, sw=3.2)
    elif "sleeve" in lab:
        cloth += path("M108 24 H172 V208 H108 Z", CREAM, INK, 2) + stitch("M124 40 V190", "3 2", 1.2)
        mark = path("M132 150 V186 H160", stroke=GOLD, sw=3)
    elif "cuff" in lab:
        band = "M100 130 H184 V208 H100 Z" if "right" in lab else "M16 130 H100 V208 H16 Z"
        cloth += path(band, CREAM, INK, 2)
        x = 128 if "right" in lab else 40
        mark = path(f"M{x:.0f} 156 V190 H{x+30:.0f}", stroke=GOLD, sw=3)
    elif "chest" in lab:
        mark = path("M48 70 V118 H86", stroke=GOLD, sw=3.2)
    elif "belly" in lab:
        mark = path("M86 140 V190 H124", stroke=GOLD, sw=3.2)
    elif "sleeve" in lab:
        cloth += path("M110 30 H168 V200 H110 Z", CREAM, INK, 2)
        mark = path("M128 90 V140 H156", stroke=GOLD, sw=3)
    elif "right" in lab:
        mark = path("M118 90 V140 H150", stroke=GOLD, sw=3.2)
    elif "felt" in lab or "collar" in lab:
        cloth += path("M30 36 H160 V78 H30 Z", CREAM, INK, 1.8)
        mark = path("M90 46 V70 H112", stroke=GOLD, sw=2.8)
    elif "below" in lab or "small fabric" in lab:
        cloth += path("M70 130 H140 V168 H70 Z", CREAM, INK, 1.5)
        x = 92 if "left" in lab else 118
        mark = path(f"M{x:.0f} 138 V160 H{x+22:.0f}", stroke=GOLD, sw=2.6)
    return cloth + mark


def monogram_note(label: str) -> str:
    return f"Monogram place: {label}. The gold letter is the stitch, shown where it is sewn."


def letter_j(style: int) -> str:
    base = [
        "M78 40 H130 M104 40 V150 Q104 186 70 186",
        "M86 36 H132 M108 40 L96 150 Q96 184 64 180",
        "M70 70 Q90 20 120 48 Q140 70 110 90 Q80 110 96 160 Q110 190 70 176",
        "M72 36 H136 V58 H112 V168 H72 V146 H90 V58 H72 Z",
        "M76 38 H132 M100 38 V152 Q100 184 66 184 M84 38 V150 Q84 170 66 170",
        "M96 34 H122 M108 34 V160 Q108 190 78 190",
        "M60 46 H150 M100 46 V140 Q100 176 64 176",
        "M80 40 H128 M104 40 V148 Q104 180 72 168",
    ]
    extra = {
        21: "M78 44 H126 M102 44 V146 Q102 178 70 178 M70 178 L58 166",
        22: "M74 36 H134 V64 H118 V140 Q118 184 74 184 V160 Q96 160 96 140 V64 H74 Z",
        23: "M70 36 H138 V64 H114 V150 H138 V176 H70 V150 H92 V64 H70 Z",
        24: "M104 40 V150 M104 40 A22 22 0 1 1 104 84 M70 168 H120",
        25: "M76 40 H128 M102 40 V78 M102 96 V150 Q102 184 68 184",
        26: "M82 36 H134 M108 36 V152 Q108 188 66 186",
        27: "M80 48 Q104 28 126 48 M104 48 V150 Q104 184 74 176",
        28: "M74 46 Q104 20 134 52 M100 50 V156 Q100 188 66 176",
    }
    d = extra.get(style, base[(style - 1) % len(base)])
    sw = 6 if style in (4, 8, 23, 26) else 3.2
    return path("M30 24 H170 V210 H30 Z", CREAM, INK, 2) + path(d, stroke=INK, sw=sw)


def font_note(label: str) -> str:
    return f"Monogram style {label}. One letter, drawn in that hand, so the style can be compared at a glance."


def bartack_close(label: str) -> tuple[str, str]:
    cloth = path("M24 24 H168 V200 H24 Z", CREAM, INK, 2.2)
    corner = path("M40 70 H130 V168", stroke=INK, sw=2)
    lab = label.lower()
    if lab.strip() == "no":
        return cloth + corner, "No bartack. The pocket corner is left as a plain seam."
    if "hand" in lab:
        marks = "".join(path(f"M{108+i*3:.0f} 150 L{96+i*3:.0f} 168", stroke=GOLD, sw=1.3) for i in range(8))
        return cloth + corner + marks, "Handmade bartack. A fan of hand stitches locks the pocket corner."
    bar = path("M96 168 H132", stroke=GOLD, sw=5)
    return cloth + corner + bar, "Machine bartack. One dense bar of stitching across the pocket corner."


def inner_pocket_close(label: str) -> str:
    lab = label.lower()
    fill = LINING if "lining" in lab else CREAM
    cloth = path("M20 20 H172 V214 H20 Z", fill, INK, 2.2)
    big = path("M36 48 H150 V68 H36 Z", CREAM, INK, 1.8) + path("M36 78 H150 V98 H36 Z", CREAM, INK, 1.8)
    if "drop" in lab:
        pen = path("M36 112 H70 V150 Q53 176 36 150 Z", CREAM, GOLD, 2)
    else:
        pen = path("M36 116 H78 V132 H36 Z", CREAM, GOLD, 2)
    lower = ""
    if "lower" in lab:
        lower = path("M36 168 H140 V186 H36 Z", CREAM, INK, 1.8)
    return cloth + big + pen + lower


def inner_pocket_note(label: str) -> str:
    lab = label.lower()
    pen = "a drop-shaped pen pocket" if "drop" in lab else "a straight pen pocket"
    lower = ", plus a lower pocket" if "lower" in lab else ""
    lined = " The inside behind them is lined." if "lining" in lab else ""
    return f"Inside the facing: two large welt pockets and {pen}{lower}.{lined}"


def facing_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M20 20 H170 V214 H20 Z", CREAM, INK, 2.2)
    if "no facing" in lab and "patch" in lab:
        mark = path("M120 90 L148 110 L120 130 Z", GOLD, INK, 1.6, opacity=0.3)
        return cloth + mark, "No facing. A small pointed patch finishes the edge instead."
    if lab.strip() == "no facing" or lab.startswith("no facing"):
        return cloth + seam("M130 30 V200"), "No facing. The front edge is left without a facing piece."
    width = 36 if "small" in lab else 58
    if "half" in lab:
        edge = f"M{150-width:.0f} 30 H150 V120 Q{150-width//2:.0f} 150 {150-width:.0f} 130 Z"
        note = "Facing on the upper half only, with a curved end."
    elif "point" in lab:
        edge = f"M{150-width:.0f} 30 H150 V150 L{150-width//2:.0f} 190 L{150-width:.0f} 150 Z"
        note = "Facing that ends in a point."
    else:
        edge = f"M{150-width:.0f} 36 H150 V150 Q{150-width//2:.0f} 196 {150-width:.0f} 150 Z"
        note = "Curved facing along the front edge."
    drawing = cloth + path(edge, GOLD, INK, 1.8, opacity=0.18)
    if "pick" in lab or "stitch" in lab:
        drawing += stitch(f"M{156-width:.0f} 44 V150", "2.2 2", 1.3, GOLD)
        note = note[:-1] + ", with pick stitch along the edge."
    if "piping" in lab:
        drawing += path(f"M{146-width:.0f} 40 V160", stroke=GOLD, sw=3.4)
        note = "Curved facing with pick stitch and a piping cord along the edge."
    if "normal" in lab:
        note = "Standard facing. A usual width, with a plain edge."
    return drawing, note


def waistband_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    band = path("M16 70 H184 V130 H16 Z", CREAM, INK, 2.4)
    cloth = path("M16 130 H184 V210 H16 Z", CREAM, SEAM, 1.2)
    inch = inch_value(label) or 1.6
    height = 16 + inch * 8
    if "gurkha" in lab:
        overlap = path("M16 78 H120 L108 122 H16 Z", GOLD, INK, 1.6, opacity=0.2)
        buckle = path("M124 86 H158 V114 H124 Z", CREAM, INK, 2) + path("M134 100 H148", stroke=INK, sw=2)
        extra = ""
        note = "Gurkha waist. The waistband crosses over itself and closes with a buckle."
        if "extend" in lab or "left" in lab:
            extra = path("M16 130 H46 V168 H16 Z", GOLD, INK, 1.4, opacity=0.25)
            note = "Gurkha waist with an extension on each side."
        return band + cloth + overlap + buckle + extra, note
    if "elastic" in lab:
        gathers = "".join(path(f"M{30+i*12} 78 Q{36+i*12} 100 {30+i*12} 122", stroke=GOLD, sw=1.3) for i in range(12))
        return band + cloth + gathers, "Hidden elastic. The waistband is smooth outside and gathered on the elastic inside."
    if "adjust" in lab:
        tab_w = 70 + inch * 10
        tab = path(f"M20 78 H{tab_w:.0f} V122 H20 Z", GOLD, INK, 1.6, opacity=0.22)
        buckle = path(f"M{tab_w-28:.0f} 88 H{tab_w-6:.0f} V112 H{tab_w-28:.0f} Z", CREAM, INK, 1.8)
        note = f"Side adjuster, about {inch:g} in deep. A tab and buckle replace the belt loops."
        if "extansion" in lab or "extension" in lab or "right 2" in lab:
            tab += path("M150 130 H184 V170 H150 Z", GOLD, INK, 1.3, opacity=0.3)
            note = "Side adjusters, plus an extension tab on the right."
        return band + cloth + tab + buckle, note
    if "special" in lab:
        return photo_mount("trouser")
    # belt loops are the default waistband when this field says belt loops
    loops = ""
    for x in (28, 58, 88, 118, 148):
        loops += path(f"M{x} 62 H{x+10} V138 H{x} Z", CREAM, INK, 1.5)
    return band + cloth + loops, "Belt loops on a plain waistband."


def extension_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    band = path("M16 80 H120 V140 H16 Z", CREAM, INK, 2.3)
    if "no " in lab:
        return band + path("M120 80 V140", stroke=GOLD, sw=3), "No extension. The waistband ends flush."
    if "square" in lab:
        tab = path("M120 86 H176 V134 H120 Z", GOLD, INK, 1.8, opacity=0.25)
        note = "Square waistband extension."
    elif "round" in lab:
        tab = path("M120 86 H160 Q184 110 160 134 H120 Z", GOLD, INK, 1.8, opacity=0.25)
        note = "Rounded waistband extension."
    else:
        tab = path("M120 86 H158 L176 110 L158 134 H120 Z", GOLD, INK, 1.8, opacity=0.25)
        note = "Pointed waistband extension."
    return band + tab, note


def loops_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    band = path("M12 78 H188 V128 H12 Z", CREAM, INK, 2.2)
    if "no " in lab:
        return band, "No belt loops. The waistband is left plain."
    count = 6
    match = re.search(r"(\d+)", lab)
    if match:
        count = int(match.group(1))
    drawing = band
    if count == 1:
        drawing += path("M90 60 H112 V146 H90 Z", CREAM, GOLD, 2.2)
        return drawing, "A single belt loop."
    span = 170
    for i in range(count):
        x = 16 + i * (span / count)
        drawing += path(f"M{x:.0f} 64 H{x+8:.0f} V142 H{x:.0f} Z", CREAM, INK, 1.5)
    return drawing, f"{count} belt loops, spaced around the waistband."


def pleat_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M20 36 H180 V214 H20 Z", CREAM, INK, 2.3)
    band = path("M20 36 H180 V70 H20 Z", CREAM, INK, 2)
    fly = path("M100 70 V130", stroke=INK, sw=2) + button(100, 52, 5)
    drawing = cloth + band + fly
    if "no pleat" in lab:
        drawing += seam("M78 78 V200 M122 78 V200")
        return drawing, "Flat front. No pleat, only the crease."
    outward = "outward" in lab or "out ward" in lab
    inward = "inward" in lab or "in ward" in lab
    face = "face" in lab or "point" in lab
    count = 2 if "double" in lab else 1
    folds = []
    if face:
        folds = [(70, 1), (130, -1)]
        note = "Pleats that face each other across the fly."
    else:
        direction = -1 if inward else 1
        xs = [78, 64] if count == 2 else [74]
        folds = [(x, direction) for x in xs] + [(200 - x, -direction) for x in xs]
        way = "toward the fly" if inward else "away from the fly"
        note = f"{'Double' if count == 2 else 'Single'} pleat, folding {way}."
    for x, sign in folds:
        drawing += path(f"M{x} 70 L{x+sign*14} 200 L{x+sign*4} 200 L{x} 70 Z", GOLD, INK, 1.3, opacity=0.22)
        drawing += path(f"M{x} 70 L{x+sign*8} 200", stroke=GOLD, sw=1.8)
    return drawing, note


def trouser_pocket_note(style: str, label: str) -> str:
    _style, note = pocket_style(label)
    return note


def back_pocket_close(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M16 30 H184 V200 H16 Z", CREAM, INK, 2.3)
    seat = seam("M100 40 V190")
    if "no pocket" in lab:
        return cloth + seat, "No back pockets."
    left = "left" in lab and "right" not in lab.split("left")[-1][:12]
    # simpler flags
    only_left = lab.startswith("only left") or lab.startswith("left double") or lab.startswith("left ")
    only_right = "only right" in lab or lab.startswith("right ")
    show_l = not only_right
    show_r = not only_left
    if "no left" in lab:
        show_l = False
    if "no right" in lab:
        show_r = False
    flap = "flap" in lab
    buttoned = "no button" not in lab and "button" in lab
    double = "double" in lab or "peach" in lab

    def one(x: float) -> str:
        body = path(f"M{x:.0f} 70 H{x+48:.0f} V82 H{x:.0f} Z", CREAM, INK, 1.6)
        if double:
            body += path(f"M{x:.0f} 86 H{x+48:.0f} V98 H{x:.0f} Z", CREAM, INK, 1.6)
        if flap:
            body += path(f"M{x:.0f} 48 H{x+48:.0f} L{x+40:.0f} 70 H{x+8:.0f} Z", GOLD, INK, 1.5, opacity=0.25)
        if buttoned:
            body += button(x + 24, 60 if flap else 64, 4.5)
        return body

    drawing = cloth + seat
    if show_l:
        drawing += one(28)
    if show_r:
        drawing += one(112)
    side = "both sides" if show_l and show_r else "the left only" if show_l else "the right only"
    mouth = "two welts" if double else "one welt"
    extra = ", with a flap" if flap else ""
    extra += " and a button" if buttoned else ""
    return drawing, f"Back pocket on {side}: {mouth}{extra}."


def leg_lining(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M50 20 H150 L160 220 H40 Z", CREAM, INK, 2.3)
    if "no lining" in lab:
        return cloth, "No trouser lining. The leg is cloth only."
    if lab.startswith("full") or "full lining" in lab:
        return cloth + path("M58 30 H142 L150 210 H48 Z", LINING, SEAM, 1.1), "Full lining. The lining runs the whole leg."
    if "front & back" in lab or "front and back" in lab:
        inner = path("M58 30 H142 L138 120 H52 Z", LINING, SEAM, 1.1)
        return cloth + inner, "Half lining on the front and the back, stopping around the knee."
    inner = path("M58 30 H100 L96 120 H54 Z", LINING, SEAM, 1.1)
    return cloth + inner, "Lining on the front half of the leg only."


def cuff_hem(label: str) -> tuple[str, str]:
    lab = label.lower()
    leg = path("M48 16 H152 L164 200 H36 Z", CREAM, INK, 2.4)
    if "unfinished" in lab:
        return leg + stitch("M36 200 H164", "2 3", 1.6, GOLD), "Unfinished hem. The cloth is left raw, with no turn-up."
    if "horseshoe" in lab:
        curve = path("M36 150 Q100 210 164 150", stroke=GOLD, sw=3)
        return leg + curve, "Horseshoe hem. The front rises and the back drops, so the hem clears the shoe."
    if "inner" in lab:
        turn = path("M44 120 H156 V168 H44 Z", LINING, GOLD, 1.8)
        return leg + turn + seam("M44 168 H156"), "Inner hem. The turn-up is on the inside, about 6 cm, so the outside stays plain."
    depth = 34 if "4cm" in lab.replace(" ", "") or "4 cm" in lab else 52
    turn = path(f"M36 {200-depth:.0f} H164 V200 H36 Z", LINING, INK, 1.8)
    note = "Turned-up cuff, about 4 cm deep." if depth < 50 else "Turned-up cuff, about 5 cm deep."
    return leg + turn, note


def brace_close(yes: bool) -> tuple[str, str]:
    band = path("M20 70 H180 V150 H20 Z", LINING, INK, 2.2)
    if not yes:
        return band, "No suspender buttons inside the waistband."
    marks = "".join(button(x, 110, 8) for x in (40, 70, 130, 160))
    return band + marks, "Suspender buttons sewn inside the waistband."


def side_tab(yes: bool) -> tuple[str, str]:
    hip = path("M30 20 H160 V210 H30 Z", CREAM, INK, 2.2) + seam("M70 20 V210")
    if not yes:
        return hip, "No side adjuster. The side seam is plain."
    tab = path("M70 80 H130 L122 110 H70 Z", GOLD, INK, 1.6, opacity=0.25) + button(108, 95, 4)
    return hip + tab, "Side adjuster. A tab and button on the side seam."


def shirt_collar(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M16 80 H184 V214 H16 Z", CREAM, INK, 2)
    band = path("M28 86 H172 V118 H28 Z", CREAM, INK, 2)
    if "stand" in lab and "button" not in lab:
        return cloth + path("M36 40 H164 V108 H36 Z", GOLD, INK, 2, opacity=0.15) + stitch("M44 52 H156", "2.5 2", 1), "Stand collar. A band only, with no collar leaf."
    if "wing" in lab:
        wings = path("M20 70 L70 90 L60 40 Z", CREAM, GOLD, 2) + path("M180 70 L130 90 L140 40 Z", CREAM, GOLD, 2)
        return cloth + band + wings, "Wing collar. Small stiff wings stand up for a bow tie."
    if "club" in lab:
        leaves = path("M20 100 Q40 40 78 90 L70 120 Z", CREAM, INK, 2) + path("M180 100 Q160 40 122 90 L130 120 Z", CREAM, INK, 2)
        return cloth + band + leaves + path("M40 78 Q50 58 70 86", stroke=GOLD, sw=2.4), "Club collar. The points are rounded."
    if "wide spread" in lab:
        left = path("M8 108 L64 96 L86 78 L20 90 Z", CREAM, INK, 2)
        right = path("M192 108 L136 96 L114 78 L180 90 Z", CREAM, INK, 2)
        return cloth + band + left + right + path("M8 108 L64 96 M192 108 L136 96", stroke=GOLD, sw=2.6), "Wide spread. Short points set very far apart."
    if "cutaway" in lab:
        left = path("M10 96 L86 100 L90 76 L16 84 Z", CREAM, INK, 2)
        right = path("M190 96 L114 100 L110 76 L184 84 Z", CREAM, INK, 2)
        return cloth + band + left + right + path("M10 96 L86 100", stroke=GOLD, sw=2.6), "Cutaway. The points are cut almost level, so the opening is wide and low."
    if "spread" in lab:
        left = path("M18 130 L74 100 L84 78 L30 96 Z", CREAM, INK, 2)
        right = path("M182 130 L126 100 L116 78 L170 96 Z", CREAM, INK, 2)
        return cloth + band + left + right + path("M18 130 L74 100", stroke=GOLD, sw=2.6), "Spread collar. The points are set wider than a classic collar."
    if "button-down" in lab or "button down" in lab:
        left = path("M24 150 L76 102 L86 78 L36 96 Z", CREAM, INK, 2)
        right = path("M176 150 L124 102 L114 78 L164 96 Z", CREAM, INK, 2)
        hidden = "hidden" in lab
        buttons = ""
        if hidden:
            buttons = stitch("M48 140 H62 M138 140 H152", "1.5 1.5", 1.4, GOLD)
            note = "Hidden button-down. The buttons that hold the points sit on the underside."
        else:
            buttons = button(52, 142, 5) + button(148, 142, 5)
            note = "Button-down. A button holds each collar point down to the shirt."
        return cloth + band + left + right + buttons, note
    # classic
    left = path("M28 168 L80 104 L88 76 L40 96 Z", CREAM, INK, 2.1)
    right = path("M172 168 L120 104 L112 76 L160 96 Z", CREAM, INK, 2.1)
    return cloth + band + left + right + path("M28 168 L80 104", stroke=GOLD, sw=2.4), "Classic collar. A moderate point and a moderate spread."


def shirt_placket(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M20 16 H180 V220 H20 Z", CREAM, INK, 2.2)
    if "french" in lab:
        drawing = cloth + seam("M100 24 V210")
        for y in (50, 90, 130, 170):
            drawing += button(100, y, 6)
        return drawing, "French placket. No extra strip. The buttons sit on the folded front."
    if "cover" in lab:
        drawing = cloth + path("M78 20 H122 V214 H78 Z", GOLD, INK, 1.6, opacity=0.16)
        drawing += stitch("M86 28 V206 M114 28 V206", "3 2.2", 1)
        return drawing, "Covered placket. A wide band hides the buttons."
    drawing = cloth + path("M86 20 H114 V214 H86 Z", CREAM, INK, 2)
    drawing += stitch("M90 28 V206 M110 28 V206", "2.4 2", 1)
    for y in (48, 88, 128, 168):
        drawing += button(100, y, 6)
    return drawing, "Attached placket, about 3 cm wide, stitched on both edges with the buttons on the strip."


def shirt_cuff(label: str) -> tuple[str, str]:
    lab = label.lower()
    if "short" in lab:
        sleeve = path("M40 20 H160 L150 150 H50 Z", CREAM, INK, 2.4)
        return sleeve + stitch("M54 140 H146", "3 2", 1.2), "Short sleeve. The sleeve ends above the elbow with a plain hem."
    sleeve = path("M46 16 H154 L170 150 H30 Z", CREAM, INK, 2.3)
    french = "french" in lab
    buttons = 2 if "2 button" in lab else 1
    if "round" in lab:
        cuff = path("M24 150 H176 V210 Q100 176 24 210 Z", CREAM, INK, 2.2)
        corner = "a round corner"
    elif "square" in lab:
        cuff = path("M24 150 H176 V214 H24 Z", CREAM, INK, 2.2)
        corner = "a square corner"
    else:
        cuff = path("M24 150 H176 L160 214 H40 Z", CREAM, INK, 2.2)
        corner = "an angled corner"
    drawing = sleeve + cuff
    if french:
        drawing += path("M24 168 H176", stroke=GOLD, sw=2)
        drawing += hole_at(70, 190, "hand", 22) + hole_at(130, 190, "hand", 22)
        return drawing, f"French cuff, {corner}. It folds back and takes cufflinks instead of buttons."
    if "turn" in lab:
        drawing += path("M30 160 H170 V200 H30 Z", LINING, GOLD, 1.6)
        return drawing, "Turn-back cuff. The cuff is folded once so the inside shows."
    xs = [100] if buttons == 1 else [78, 122]
    for x in xs:
        drawing += button(x, 186, 7)
    return drawing, f"{buttons} button cuff with {corner}."


def shirt_back(label: str) -> tuple[str, str]:
    lab = label.lower()
    cloth = path("M30 36 H170 L160 214 H40 Z", CREAM, INK, 2.3)
    yoke = path("M36 36 H164 L156 78 H44 Z", GOLD, INK, 1.4, opacity=0.12)
    drawing = cloth + yoke
    note = "Plain back. No pleat and no dart."
    if "center pleat" in lab or "centre pleat" in lab:
        drawing += path("M92 78 H108 L100 200 Z", GOLD, INK, 1.3, opacity=0.25)
        note = "A box pleat down the centre back."
    if "side pleat" in lab:
        drawing += path("M58 78 L70 200 M142 78 L130 200", stroke=GOLD, sw=2.2)
        note = "A pleat on each side of the back."
    if "dart" in lab:
        drawing += seam("M78 90 L88 180 M122 90 L112 180")
        note = note[:-1] + ", with two darts to shape the waist." if "pleat" in lab else "Two darts, and no pleat."
    if "center" in lab and "dart" in lab:
        note = "A centre pleat and two darts."
    if "side" in lab and "dart" in lab:
        note = "Side pleats and two darts."
    return drawing, note


def shirt_hem(label: str) -> tuple[str, str]:
    if "straight" in label.lower():
        return path("M24 40 H176 V168 H24 Z", CREAM, INK, 2.4) + path("M24 168 H176", stroke=GOLD, sw=3), "Straight shirt hem."
    return path("M24 40 H176 V120 Q100 200 24 120 Z", CREAM, INK, 2.4) + path("M176 120 Q100 200 24 120", stroke=GOLD, sw=3), "Rounded shirt tail. The hem curves down at the sides."


def shirt_pocket(label: str) -> tuple[str, str]:
    cloth = path("M16 20 H170 V200 H16 Z", CREAM, INK, 2.2)
    lab = label.lower()
    if "no" in lab:
        return cloth + seam("M40 40 V180"), "No chest pocket."
    if "round" in lab:
        pocket = path("M48 60 H140 V130 Q94 160 48 130 Z", CREAM, GOLD, 2)
        note = "Chest pocket with a round bottom."
    elif "miter" in lab or "mitre" in lab:
        pocket = path("M48 60 H140 V120 L94 156 L48 120 Z", CREAM, GOLD, 2)
        note = "Mitered chest pocket. The bottom comes to a shallow point."
    else:
        pocket = path("M48 60 H140 L124 150 H64 Z", CREAM, GOLD, 2)
        note = "Pointed chest pocket."
    return cloth + pocket + stitch("M56 70 H132", "2.4 2", 1), note


def contrast_close(label: str) -> tuple[str, str]:
    body = path("M40 70 H160 L150 214 H50 Z", CREAM, INK, 2)
    collar = path("M28 78 Q100 30 172 78 L160 108 Q100 70 40 108 Z", GOLD, GOLD, 1.4, opacity=0.55)
    drawing = body + collar
    if "cuff" in label.lower():
        drawing += path("M18 170 H55 V214 H18 Z", GOLD, GOLD, 1.2, opacity=0.55)
        drawing += path("M145 170 H182 V214 H145 Z", GOLD, GOLD, 1.2, opacity=0.55)
        return drawing, "Contrast cloth on the collar and both cuffs. The gold is the second cloth."
    return drawing, "Contrast cloth on the collar only."


def fused_collar(label: str) -> tuple[str, str]:
    lab = label.lower()
    collar = path("M24 70 Q100 24 176 70 V120 H24 Z", CREAM, INK, 2.3)
    if "no " in lab:
        return collar + stitch("M40 84 Q100 56 160 84", "3 2", 1), "Collar with no fuse. The leaf stays soft, with no glue."
    gap = 8 if "strong" in lab else 14
    return collar + dots(40, 78, 120, 36, gap), (
        "Strong fuse. Glue dots sit close together so the collar stays stiff."
        if "strong" in lab
        else "Regular fuse. A lighter scatter of glue holds the collar."
    )


def tape(x1: float, y1: float, x2: float, y2: float) -> str:
    dx, dy = x2 - x1, y2 - y1
    length = (dx * dx + dy * dy) ** 0.5 or 1
    px, py = -dy / length * 9, dx / length * 9
    return (
        f'<path d="M{x1:.1f} {y1:.1f} L{x2:.1f} {y2:.1f}" stroke="{GOLD}" stroke-width="4" fill="none" stroke-linecap="round"/>'
        f'<path d="M{x1-px:.1f} {y1-py:.1f} L{x1+px:.1f} {y1+py:.1f}" stroke="{INK}" stroke-width="1.8"/>'
        f'<path d="M{x2-px:.1f} {y2-py:.1f} L{x2+px:.1f} {y2+py:.1f}" stroke="{INK}" stroke-width="1.8"/>'
        f'<circle cx="{x1:.1f}" cy="{y1:.1f}" r="5" fill="{GOLD}" stroke="{INK}" stroke-width="1.2"/>'
        f'<circle cx="{x2:.1f}" cy="{y2:.1f}" r="5" fill="{GOLD}" stroke="{INK}" stroke-width="1.2"/>'
    )


def dressed(garment: str, view: str) -> str:
    """One proportioned figure in the garment being measured. Same body every time."""
    head = f'<circle cx="100" cy="28" r="14" fill="{CREAM}" stroke="{INK}" stroke-width="2"/>'
    if view == "side":
        torso = path(
            "M96 44 C88 58 84 78 88 104 C90 126 82 140 86 168 L80 222 L104 222 L110 168 C120 150 142 136 146 108 C150 80 138 58 124 46 C114 40 104 42 96 44 Z",
            CREAM, INK, 2.2,
        )
        arm = path("M124 58 C146 78 158 110 154 148 L142 152 L132 110 L120 78 Z", CREAM, INK, 1.8)
        return head.replace('cx="100"', 'cx="112"') + torso + arm
    if view == "back":
        body = path(
            "M54 58 Q100 40 146 58 L156 92 L132 118 L138 158 L118 222 L108 222 L112 164 L88 164 L92 222 L82 222 L62 158 L68 118 L44 92 Z",
            CREAM, INK, 2.2,
        )
        seam_line = seam("M100 52 V160")
        return f'<circle cx="100" cy="26" r="13" fill="{CREAM}" stroke="{INK}" stroke-width="2"/>' + body + seam_line
    # front, arm slightly away so a sleeve tape has somewhere to sit
    body = path(
        "M52 56 Q100 40 148 56 L160 96 L136 122 L140 160 L120 224 L106 224 L110 166 L90 166 L94 224 L80 224 L60 160 L64 122 L40 96 Z",
        CREAM, INK, 2.2,
    )
    arm = path("M148 58 L176 78 L184 150 L170 156 L164 96 L140 70 Z", CREAM, INK, 1.8)
    if garment == "trouser":
        garment_ink = path("M62 108 H138 V122 H62 Z", CREAM, INK, 2) + seam("M86 122 V220 M114 122 V220")
    elif garment == "vest":
        garment_ink = path("M78 52 L62 150 L88 168 L100 176 L112 168 L138 150 L122 52 Z", "none", INK, 1.8)
    elif garment == "shirt":
        garment_ink = seam("M100 50 V200") + path("M70 46 Q100 64 130 46", stroke=INK, sw=1.6)
    else:
        hem = 208 if garment == "coat" else 158
        garment_ink = (
            path(f"M70 50 L92 70 L100 150 L108 70 L130 50", stroke=INK, sw=1.5)
            + path(f"M64 118 H90 L86 {hem-20:.0f} H68 Z", GOLD, INK, 1.1, opacity=0.15)
            + button(100, 96, 3.2)
            + button(100, 114, 3.2)
        )
    return head + body + arm + garment_ink


def measure_drawing(garment: str, part: str) -> tuple[str, str]:
    name = part.lower()
    view = "front"
    if "back length" in name or name == "full shoulder":
        view = "back"
    if any(word in name for word in ("stomach", "belly", "sleeve", "outseam", "crotch", "thigh", "knee", "calf")):
        view = "side"
    body = dressed(garment, view)
    note = "The gold line is the tape. The dots are where it starts and where it stops."
    if "front length" in name:
        line = tape(78, 52, 78, 176 if garment == "vest" else (208 if garment == "coat" else 160))
        note = "Front length. From the side of the neck, at the shoulder seam, straight down to the hem."
    elif "back length" in name:
        end = 176 if garment == "vest" else (210 if garment == "coat" else 162)
        line = tape(100, 42, 100, end)
        note = "Back length. From the bone at the nape of the neck down to the hem."
    elif "full shoulder" in name:
        line = tape(52, 56, 148, 56)
        note = "Shoulder width. From the end of one shoulder seam to the end of the other, across the back."
    elif "sleeve" in name:
        line = tape(124, 56, 154, 150)
        note = "Sleeve length. From the shoulder point, where the sleeve meets the body, down to the wrist bone."
    elif name == "chest":
        line = tape(48, 84, 152, 84)
        note = "Chest. Around the fullest part, the tape level and just under the arms."
    elif "stomach" in name:
        line = tape(90, 104, 142, 104)
        note = "Stomach. The smaller measure at the natural waist, above the belly."
    elif "belly" in name:
        line = tape(84, 126, 148, 126)
        note = "Belly. Around the fullest part of the stomach, below the waist."
    elif "hip" in name:
        y = 150 if view == "front" else 148
        line = tape(58, y, 142, y) if view == "front" else tape(82, 150, 140, 150)
        if garment == "trouser":
            body = dressed("trouser", "front")
            line = tape(56, 132, 144, 132)
        note = "Hips. Around the fullest part of the seat."
    elif "bicep" in name:
        line = tape(164, 96, 184, 110)
        note = "Biceps. Around the fullest part of the upper arm, with the arm relaxed."
    elif "wrist" in name:
        line = tape(168, 148, 184, 156)
        note = "Wrist. Around the wrist bone, where the cuff will sit."
    elif "neck" in name:
        line = tape(78, 40, 122, 40)
        note = "Neck. Around the base of the neck, where a collar band sits."
    elif "outseam" in name or "pant length" in name:
        body = dressed("trouser", "side")
        line = tape(86, 78, 80, 220)
        note = "Outseam. From the top of the waistband down the outside of the leg to the hem."
    elif name == "waist":
        body = dressed("trouser", "front")
        line = tape(60, 100, 140, 100)
        note = "Waist. Around the waist where the trousers will sit, over the waistband position."
    elif name == "crotch":
        body = dressed("trouser", "side")
        line = tape(100, 78, 124, 150)
        note = "Crotch rise. From the top of the waistband through the crotch."
    elif "thigh" in name:
        body = dressed("trouser", "side")
        line = tape(86, 156, 132, 156)
        note = "Thigh. Around the fullest part of the thigh."
    elif "knee" in name:
        body = dressed("trouser", "side")
        line = tape(84, 186, 120, 186)
        note = "Knee. Around the knee, with the leg straight."
    elif "calf" in name:
        body = dressed("trouser", "side")
        line = tape(82, 206, 114, 206)
        note = "Calf. Around the fullest part of the calf."
    elif "cuff" in name or "ankle" in name:
        body = dressed("trouser", "side")
        line = tape(80, 222, 108, 222)
        note = "Ankle. Around the ankle, where the trouser hem will finish."
    elif name == "bottom":
        body = dressed("vest", "front")
        line = tape(62, 176, 138, 176)
        note = "Vest bottom. Across the hem of the vest."
    else:
        line = tape(70, 80, 130, 80)
        note = f"{part}. The gold line is the tape."
    return body + line, note


def body_drawing(field: str, label: str) -> tuple[str, str]:
    fid = field.lower()
    lab = label.lower()
    unsure = "unsure" in lab
    regular = lab.strip() == "regular" or lab.strip() == "normal"
    amount = 0 if unsure or regular else degree(label)
    sign = -1 if any(word in lab for word in ("back", "concave", "flat", "thin", "down", "slop", "low")) and "upturn" not in lab else 1
    if "backward" in lab or "backword" in lab:
        sign = -1
    if any(word in lab for word in ("forward", "outward", "convex", "thick", "fat", "athletic", "square", "high", "upturn", "hunched", "round", "big")):
        sign = 1
    if "down" in lab:
        sign = -1
    if lab.startswith("up ") or lab.startswith("up"):
        sign = 1
    view = "side"
    if any(word in fid for word in ("shoulder blade", "left shoulder", "right shoulder")) and "forward" not in fid:
        view = "back" if "blade" in fid or "shoulder" in fid else "front"
    if fid.strip() in ("left shoulder", "right shoulder"):
        view = "front"
    if "thigh" in fid or "hip" in fid and "upturn" not in lab and "low" not in lab and "flat" not in lab:
        view = "front"
    if "body shape" in fid or fid.strip() == "chest" or "stomach" in fid:
        view = "side" if "stomach" in fid or "body" in fid else "side"
    figure = dressed("jacket", "front" if view == "front" else ("back" if view == "back" else "side"))
    if unsure:
        return (
            path("M14 12 H186 V228 H14 Z", "none", SEAM, 1.2, dash="5 4") + figure,
            f"{field}: not judged. The figure is the regular shape, inside a dashed frame.",
        )
    mark = ""
    note = f"{field}: {label}."
    amp = amount * 8
    if "body shape" in fid:
        # redraw a wider or narrower torso hint in gold
        extra = amp * 3 * (1 if any(w in lab for w in ("fat", "athletic")) else -1 if "thin" in lab else 0)
        if regular or extra == 0:
            mark = stitch("M70 80 H130", "4 3", 1.4, GOLD)
            note = "Regular body. No extra ease and no suppression beyond the standard."
        else:
            mark = path(f"M{88-extra/4:.0f} 70 Q{150+extra:.0f} 110 {100} 160", stroke=GOLD, sw=3)
            note = "A heavier build. The side is fuller through the chest and waist." if extra > 0 and "athletic" not in lab else note
            if "athletic" in lab:
                note = "Athletic build. Broader in the chest and shoulder, narrower at the waist."
                mark = path("M70 64 Q150 78 132 120 Q110 150 96 160", stroke=GOLD, sw=3)
            if "thin" in lab:
                note = "A narrow build. The side is pulled in through the chest and waist."
    elif "posture" in fid or fid.strip() == "posture":
        lean = sign * amp
        mark = path(f"M112 30 L{112+lean:.0f} 150", stroke=GOLD, sw=3)
        note = "Posture. The gold line shows how far the body leans forward or back."
    elif fid.strip() == "head":
        shift = sign * amp
        mark = f'<circle cx="{112+shift:.0f}" cy="28" r="16" fill="none" stroke="{GOLD}" stroke-width="2.4"/>'
        note = "Head position. The gold circle shows the head carried forward or back of the usual place."
    elif fid.strip() == "neck":
        w = 8 + sign * amount * 4
        mark = path(f"M{100-w:.0f} 40 H{100+w:.0f} V56 H{100-w:.0f} Z", "none", GOLD, 2.4)
        note = "Neck size. The gold band is the thickness of the neck."
    elif "left shoulder" in fid or "right shoulder" in fid:
        x = 52 if "left" in fid else 148
        drop = sign * amp * -1
        # sloping drops the shoulder point; square raises it
        if "slop" in lab:
            drop = amp
            note = "Sloping shoulder. That shoulder point sits lower."
        elif "square" in lab or "high" in lab:
            drop = -amp
            note = "Square shoulder. That shoulder point sits higher and flatter."
        else:
            note = "Regular shoulder. The line is the usual slope."
            drop = 0
        mark = path(f"M100 48 L{x:.0f} {56+drop:.0f}", stroke=GOLD, sw=3.2)
        figure = dressed("jacket", "front")
    elif "forward shoulder" in fid:
        shift = sign * amp
        mark = path(f"M120 60 L{146+shift:.0f} 78", stroke=GOLD, sw=3)
        note = "Shoulder point carried forward or back. The gold line is the shoulder seam."
    elif "arm forward" in fid:
        shift = sign * amp
        mark = path(f"M124 70 Q{160+shift:.0f} 110 {150+shift:.0f} 150", stroke=GOLD, sw=3)
        note = "Arm carried forward or back of the side seam."
    elif fid.strip() == "chest":
        bulge = sign * amp
        mark = path(f"M96 70 Q{150+bulge:.0f} 96 120 130", stroke=GOLD, sw=3)
        note = "Chest profile. Outward is a fuller chest. Concave pulls the chest in."
        if "athletic" in lab:
            note = "Athletic chest. Full across the front, shown on the side."
    elif "hunch" in fid:
        mark = path(f"M96 48 Q{70-amp:.0f} 80 90 110", stroke=GOLD, sw=3)
        note = "Upper back. A hunch rounds the spine between the shoulders."
    elif "round/concave" in fid or "round" in fid:
        if "concave" in lab:
            mark = path(f"M100 70 Q{120+amp:.0f} 110 96 150", stroke=GOLD, sw=3)
            note = "A straighter, hollow back."
        else:
            mark = path(f"M100 70 Q{70-amp:.0f} 110 96 150", stroke=GOLD, sw=3)
            note = "Round back. The spine bows outward."
    elif "blade" in fid or "scapula" in fid:
        x = 74 if "left" in fid else 126
        mark = path(f"M{x-12:.0f} 80 Q{x:.0f} {68-amp:.0f} {x+14:.0f} 92", stroke=GOLD, sw=3)
        figure = dressed("jacket", "back")
        note = "Shoulder blade. The gold curve is how far that scapula stands out."
    elif "stomach" in fid:
        mark = path(f"M110 108 Q{150+amp*2:.0f} 132 120 160", stroke=GOLD, sw=3.2)
        note = "Stomach. The gold curve is the belly, from slight to large."
    elif "armhole" in fid:
        figure = path("M20 20 H150 V200 H20 Z", CREAM, INK, 2.2) + path("M36 40 Q80 30 120 70 L100 160 L40 120 Z", CREAM, INK, 2)
        shift = -amount * 7 if sign > 0 else amount * 7
        if regular:
            shift = 0
        mark = path(f"M48 {90+shift:.0f} Q90 {70+shift:.0f} 118 {96+shift:.0f}", stroke=GOLD, sw=3.2)
        note = "Armhole depth. The gold curve is the armhole. Up sits higher toward the shoulder. Down sits lower."
        return frame(figure + mark, "jacket"), note
    elif "concave back waist" in fid:
        tuck = amp
        mark = path(f"M96 100 Q{80-tuck:.0f} 128 94 156", stroke=GOLD, sw=3)
        note = "Back waist. The gold curve shows how much the waist is hollowed."
    elif fid.strip() == "hips":
        if "upturn" in lab:
            mark = path(f"M70 140 Q100 {120-amp:.0f} 130 140", stroke=GOLD, sw=3)
            note = "Upturned hips. The seat sits higher."
        elif "low" in lab:
            mark = path(f"M70 150 Q100 {168+amp:.0f} 130 150", stroke=GOLD, sw=3)
            note = "Low hips. The seat drops."
        elif "flat" in lab:
            mark = path("M78 146 H122", stroke=GOLD, sw=3.4)
            note = "Flat seat. Little curve through the hips."
        else:
            mark = path("M64 146 Q100 132 136 146", stroke=GOLD, sw=2.4)
            note = "Regular hips."
        figure = dressed("jacket", "back")
    elif "thigh" in fid:
        extra = sign * amp
        mark = path(f"M{80-extra:.0f} 150 H{140+extra:.0f}", stroke=GOLD, sw=3.4)
        figure = dressed("trouser", "front")
        note = "Thigh width. The gold line is the fullest part of the thigh."
    else:
        mark = stitch("M70 100 H130", "3 2", 1.5, GOLD)
    if regular and "regular" not in note.lower() and "usual" not in note.lower():
        note = f"Regular {field.lower()}. The gold mark shows the place, at its usual size."
    if label.lower() not in note.lower():
        note = f"{label}. {note}"
    return figure + mark, note


def gallery_vest(index: int) -> tuple[str, str]:
    necks = ("v", "u", "shawl", "notch", "peak", "shawl-point")
    neck = necks[index % 6]
    buttons_n = 3 + (index % 5)
    double = index % 4 == 0
    pocket = ("welt", "flap", "none", "patch")[index % 4]
    cloth = path("M48 28 L28 200 L78 214 L100 224 L122 214 L172 200 L152 28 Q100 48 48 28 Z", CREAM, INK, 2.2)
    drawing = cloth + lapel_close(neck, 0.8).replace('translate(160,194)', 'translate(400,400)')
    # lapel_close includes a full panel; don't nest it. Draw the neck gold only.
    drawing = cloth
    drawing += path({"v": "M100 40 L62 150", "u": "M100 48 Q60 90 70 150", "peak": "M86 48 L60 28 L78 140", "notch": "M84 52 V78 H68", "shawl": "M70 46 Q120 80 86 150", "shawl-point": "M70 46 Q120 70 100 120 L130 150"}.get(neck, "M100 40 L62 150"), stroke=GOLD, sw=2.6)
    xs = (86, 114) if double else (100,)
    for i in range(min(buttons_n, 6)):
        for x in xs:
            drawing += button(x, 78 + i * 18, 4.2)
    if pocket == "flap":
        drawing += path("M40 150 H78 L74 166 H44 Z", GOLD, INK, 1.2, opacity=0.3)
    elif pocket == "welt":
        drawing += path("M42 156 H76 V164 H42 Z", CREAM, INK, 1.3)
    elif pocket == "patch":
        drawing += path("M40 146 H80 V176 H40 Z", CREAM, INK, 1.4)
    note = f"Vest style {index+1}. {neck.replace('-', ' ')} neck, {'double' if double else 'single'} breasted, {buttons_n} buttons, {pocket} pocket."
    return drawing, note


def gallery_coat_front(index: int) -> tuple[str, str]:
    collars = ("notch", "peak", "half-peak", "shawl", "trench", "stand", "turndown")
    collar = collars[index % 7]
    total = 1 + (index % 6)
    double = index % 3 == 0
    belt = index % 2 == 0
    drawing = jacket_outline(hem=228, fit="regular", lapel=None)
    drawing += path({"notch": "M78 56 V78 H92", "peak": "M80 52 L62 34", "half-peak": "M82 54 L70 44", "shawl": "M76 58 Q100 90 92 130", "trench": "M40 48 Q100 30 160 48", "stand": "M60 48 H140 V70 H60 Z", "turndown": "M50 60 Q100 96 150 60"}.get(collar, "M78 56 V78"), stroke=GOLD, sw=2.4)
    if belt:
        drawing += path("M48 150 H152 V164 H48 Z", GOLD, INK, 1.3, opacity=0.3) + button(140, 157, 3)
    note = f"Overcoat front {index+1}. {collar.replace('-', ' ')} collar, {'double' if double else 'single'} breasted, {total} buttons{', with a belt' if belt else ''}."
    # buttons over the outline
    xs = (88, 112) if double else (100,)
    for i in range(min(total, 6)):
        for x in xs:
            drawing += button(x, 100 + i * 16, 3.4)
    return drawing, note


def gallery_coat_back(index: int) -> tuple[str, str]:
    styles = (
        ("single", "Centre vent."),
        ("none", "No vent. The skirt is closed."),
        ("half-belt", "Half belt across the back, with a vent below."),
        ("full-belt", "A full belt around the coat."),
        ("pleat", "An inverted pleat in the centre."),
        ("side-pleat", "A pleat on each side."),
        ("tails", "Swallow tails. The skirt splits into two tails."),
        ("belt", "A belt and a centre vent."),
        ("buttons", "A short vent closed with buttons."),
        ("wrap", "A wrap belt, tied rather than buckled."),
        ("none", "A plain skirt, hem only."),
    )
    style, sentence = styles[index % len(styles)]
    return vent_close(style), f"Coat back. {sentence}"


# --- routers -------------------------------------------------------------------

def draw_option(garment: str, field: str, label: str) -> tuple[str, str]:
    fid = field.lower()
    lab = label.lower().strip()
    kind = kind_of(garment)
    if "special design" in lab or "sepcial" in lab:
        return photo_mount(kind)

    if "fit requirement" in fid or fid.strip() == "fit requirements":
        name = fit_name(label)
        if garment == "shirt" and lab in ("fit", "fit."):
            name = "fitted"
        hem = 228 if garment == "coat" else 208
        if garment == "shirt":
            body = shirt_shell(name if name in FIT else "regular")
        elif garment == "trouser":
            body = ""  # trousers have no fit field
        else:
            body = jacket_outline(hem=hem, fit=name if name in FIT else "regular", lapel="notch")
        notes = {
            "tight": "Tight fit. Close through the chest and strongly suppressed at the waist.",
            "slim": "Slim fit. Some shape at the waist, without being tight.",
            "fitted": "Fitted. Shaped, but a touch easier than the tight cut.",
            "regular": "Regular fit. Easy through the chest and the waist, with only light suppression.",
            "loose": "Loose fit. Little or no waist suppression, and a wider sleeve.",
        }
        return body, notes.get(name, label)

    if "craftsmanship" in fid:
        return frame(canvas_close(*_craft_args(lab)), kind), craft_note(label)

    if "canvas structured" in fid:
        return frame(canvas_close(*_layer_args(lab)), kind), _layer_note(label)

    if "lining style" in fid:
        mode = "full"
        if "half" in lab:
            mode = "half"
        elif "nothing" in lab or "no sleeve" in lab:
            mode = "bare"
        elif "no lining" in lab:
            mode = "facing"
        elif "regular unstructured" in lab:
            mode = "regular-unstructured"
        return frame(lining_close(mode), kind), lining_note(mode)

    if fid.strip() == "shoulder" or fid.startswith("4.shoulder") or "4.shoulder" in fid:
        pad = 0.8
        match = re.search(r"([0-9.]+)\s*cm", lab)
        if match:
            pad = float(match.group(1))
        if "no padded" in lab or "no pad" in lab or "natural" in lab and "0.2" not in lab and "lightly padded" not in lab:
            if "lightly padded" not in lab and "0.2" not in lab and "0.5" not in lab and "0.8" not in lab and "1.2" not in lab:
                pad = 0
        if "natural" in lab and "padded" not in lab and "0." not in lab:
            pad = 0
        natural = "natural" in lab
        pleat = "pleat" in lab and "no pleat" not in lab
        rope = "rope" in lab
        belt = "belt" in lab
        if "no padded" in lab or "no pad" in lab:
            pad = 0.0
        body = shoulder_close(pad, pleat, rope, belt)
        if natural and not rope:
            body += path("M20 96 Q70 70 118 86", stroke=GOLD, sw=2.2)
        elif "thin" in lab:
            body += path("M48 70 H130", stroke=GOLD, sw=2)
        return frame(body, kind), shoulder_note(label, pad, pleat, rope)

    if "lapel style" in fid or fid.strip() == "collar styles":
        if garment == "shirt" or "collar" in fid:
            drawing, note = shirt_collar(label)
            return frame(drawing, "shirt"), note
        key = lapel_kind(label)
        return frame(lapel_close(key), kind), lapel_note(key, label)

    if "pick stitch" in fid or "stitching" in fid and "lapel" not in fid:
        drawing, note = stitch_close(label)
        return frame(drawing, kind), note

    if "lapel width" in fid or fid.strip() == "lapel width":
        if "no lapel" in lab or lab.strip() == "no":
            return frame(lapel_close("none"), kind), "No lapel. The width is zero. Only a collar band remains."
        inches = inch_value(label) or 3
        scale = max(0.55, min(1.7, inches / 3.2))
        return frame(lapel_close("notch", scale), kind), f"Lapel width about {label}. The blade is drawn at that width."

    if "chest pocket" in fid:
        if garment == "shirt":
            drawing, note = shirt_pocket(label)
            return frame(drawing, "shirt"), note
        style, note = pocket_style(label)
        return frame(pocket_close(style), kind), "Chest pocket. " + note

    if "buttonhole" in fid:
        where = "lapel buttonhole" if "lapel" in fid else "sleeve buttonhole" if "sleeve" in fid else "buttonhole"
        key = hole_kind(label)
        if "sleeve buttonhole" in fid and "style" not in fid:
            return _sleeve_buttons(label, kind)
        if "sleeve" in fid:
            cloth = path("M28 64 H172 V176 H28 Z", CREAM, INK, 2.4) + stitch("M48 80 V160", "3 2", 1.1)
            spot, rot, length = (108, 118), 0, 78
        elif "lapel" in fid:
            cloth = path("M20 36 L156 64 L128 196 L24 160 Z", CREAM, INK, 2.3)
            spot, rot, length = (92, 118), -16, 72
        else:
            cloth = path("M76 16 H124 V220 H76 Z", CREAM, INK, 2.4)
            spot, rot, length = (100, 112), 90, 70
        if key == "none":
            drawing = cloth + seam(f"M{spot[0]-30:.0f} {spot[1]:.0f} H{spot[0]+30:.0f}")
        else:
            drawing = cloth + hole_at(spot[0], spot[1], key, length, rot) + button(spot[0], spot[1] + 42, 9)
        return frame(drawing, kind), hole_note(key, where)

    if "placket" in fid and "button" not in fid:
        if garment == "shirt":
            drawing, note = shirt_placket(label)
            return frame(drawing, "shirt"), note
        nums = [int(n) for n in re.findall(r"\d+", label)]
        if "roll" in lab and len(nums) >= 2:
            total, fastened = nums[0], nums[1]
        elif nums:
            total, fastened = nums[0], nums[0]
        else:
            total, fastened = 2, 2
        double = "double" in lab
        hidden = "hidden" in lab
        safari = "safari" in lab
        note = placket_note(label, total, fastened, double, hidden)
        if "slant" in lab:
            note = "Double breasted, with the button line slanting down toward the side."
        return frame(placket_close(total, fastened, double, hidden, safari, "slant" in lab), kind), note

    if fid.startswith("11.bottom") or fid.strip() == "bottom" or "vest bottom" in fid:
        shape = "round"
        if "square" in lab:
            shape = "square"
        elif "big round" in lab:
            shape = "big"
        elif "straight" in lab and "slant" in lab:
            shape = "straight-slant"
        elif "sharp" in lab and "slant" in lab:
            shape = "sharp-slant"
        elif "sharp" in lab:
            shape = "sharp"
        elif "straight" in lab:
            shape = "straight"
        return frame(hem_close(shape), kind), hem_note(shape)

    if "slanted" in fid or "straight flap" in fid:
        style, note = pocket_style(label if "pocket" in lab or "slant" in lab else label)
        if "straight" in lab and "slant" not in lab:
            style, note = "flap", "Straight flap. The pocket mouth is level."
        return frame(pocket_close(style), kind), note

    if "front pocket" in fid or "side pocket" in fid:
        style, note = pocket_style(label)
        return frame(pocket_close(style), kind), note

    if "vent" in fid:
        style, note = vent_from_label(label)
        return frame(vent_close(style), kind), note

    if "sleeve buttonhole" in fid or (fid.startswith("17.") and "sleeve" in fid):
        return _sleeve_buttons(label, kind)

    if "satin" in fid or "tuxedo" in fid:
        return frame(satin_close(label), kind), satin_note(label)

    if "sleeve lining" in fid:
        if "dark" in lab:
            swatch = path("M30 30 H150 V200 H30 Z", NAVY, INK, 2.2)
            note = "Sleeve lining in a dark anti-static cloth."
        elif "light" in lab:
            swatch = path("M30 30 H150 V200 H30 Z", CREAM, INK, 2.2) + dots(40, 40, 100, 140, 16)
            note = "Sleeve lining in a light anti-static cloth."
        else:
            swatch = path("M30 30 H150 V200 H30 Z", LINING, INK, 2.2)
            note = "Sleeve lining in the same cloth as the body lining."
        swatch += seam("M40 40 V190 M140 40 V190")
        return frame(swatch, kind), note

    if "label" in fid:
        drawing, note = label_close(label)
        return frame(drawing, kind), note

    if "flap" in fid and "height" in fid:
        cm = cm_value(label)
        if cm is None:
            return frame(pocket_close("double"), kind), "No flap. The pocket is a welt only."
        return frame(flap_height_close(cm), kind), f"Flap depth about {label}. Taller flaps cover more of the pocket."

    if "sweat" in fid:
        return frame(sweat_close(label), kind), sweat_note(label)

    if "monogram position" in fid:
        return frame(monogram_close(label, garment), kind), monogram_note(label)

    if "font" in fid:
        number = 1
        match = re.search(r"(\d+)", label)
        if match:
            number = int(match.group(1))
        return letter_j(number), font_note(label)

    if "bartack" in fid:
        drawing, note = bartack_close(label)
        return frame(drawing, kind), note

    if "inner pocket" in fid:
        return frame(inner_pocket_close(label), kind), inner_pocket_note(label)

    if "inner facing" in fid:
        drawing, note = facing_close(label)
        return frame(drawing, kind), note

    if "pleat" in fid and garment == "trouser":
        drawing, note = pleat_close(label)
        return frame(drawing, "trouser"), note

    if "waistband style" in fid:
        if "special" in lab:
            return photo_mount("trouser")
        drawing, note = waistband_close(label)
        return frame(drawing, "trouser"), note

    if "waistband extension" in fid or "extension" in fid:
        drawing, note = extension_close(label)
        return frame(drawing, "trouser"), note

    if "belt loop" in fid:
        drawing, note = loops_close(label)
        return frame(drawing, "trouser"), note

    if "watch pocket" in fid:
        style, note = pocket_style(label)
        return frame(pocket_close(style), "trouser"), note

    if "pants lining" in fid or ("lining" in fid and garment == "trouser"):
        drawing, note = leg_lining(label)
        return frame(drawing, "trouser"), note

    if "back pocket" in fid:
        drawing, note = back_pocket_close(label)
        return frame(drawing, "trouser"), note

    if "inner waist" in fid:
        cloth = path("M16 60 H184 V170 H16 Z", LINING, INK, 2.2)
        if "black" in lab:
            cloth += path("M28 86 H172 V112 H28 Z", INK, INK, 1)
            note = "Black anti-slip tape inside the waistband."
        elif "white" in lab:
            cloth += path("M28 86 H172 V112 H28 Z", CREAM, INK, 1.6)
            note = "White anti-slip tape inside the waistband."
        elif "stiff" in lab:
            cloth += path("M28 78 H172 V124 H28 Z", GOLD, INK, 1.3, opacity=0.28)
            note = "Cloth waistband with a stiff interlining behind it."
        else:
            cloth += seam("M28 100 H172")
            note = "Waistband faced in the trouser cloth, with no tape."
        return frame(cloth, "trouser"), note

    if "pants bottom" in fid:
        drawing, note = cuff_hem(label)
        return frame(drawing, "trouser"), note

    if "suspender" in fid:
        drawing, note = brace_close("yes" in lab)
        return frame(drawing, "trouser"), note

    if "side adjuster" in fid:
        drawing, note = side_tab("yes" in lab)
        return frame(drawing, "trouser"), note

    if "back material" in fid:
        fill = LINING if "lining" in lab else CREAM
        body = path("M40 30 H160 L170 200 H30 Z", fill, INK, 2.3)
        note = "Vest back in the lining cloth." if fill == LINING else "Vest back in the outer cloth."
        return frame(body, "vest"), note

    if "back belt" in fid:
        body = path("M36 30 H164 L174 210 H26 Z", CREAM, INK, 2.2)
        if "no" in lab:
            return frame(body, "vest"), "No back belt. The vest back is plain."
        body += path("M48 120 H152 V140 H48 Z", GOLD, INK, 1.5, opacity=0.3) + button(140, 130, 4)
        return frame(body, "vest"), "A belt across the back of the vest, with a buckle, to cinch the waist."

    if garment == "shirt" and "cuff" in fid:
        drawing, note = shirt_cuff(label)
        return frame(drawing, "shirt"), note

    if "back pleat" in fid or "pleat&dart" in fid or "pleat" in fid and garment == "shirt":
        drawing, note = shirt_back(label)
        return frame(drawing, "shirt"), note

    if garment == "shirt" and fid.strip() == "bottom":
        drawing, note = shirt_hem(label)
        return frame(drawing, "shirt"), note

    if "contrast" in fid:
        drawing, note = contrast_close(label)
        return frame(drawing, "shirt"), note

    if "fused" in fid or "collar fused" in fid:
        drawing, note = fused_collar(label)
        return frame(drawing, "shirt"), note

    # Last resort: a close crop titled by the label's first distinctive word, still a real swatch.
    return frame(cloth_panel() + path("M40 80 H130", stroke=GOLD, sw=3), kind), f"{label}. The gold line marks the part this option changes."


def _craft_args(lab: str):
    if "unstructured" in lab or "no canvas" in lab:
        extent, layers = "none", 0
    elif "fused" in lab:
        extent, layers = "fused", 0
    elif "full canvas" in lab:
        extent, layers = "full", 0
    else:
        extent, layers = "half", 0
    if "half handmade" in lab:
        hand = "half"
    elif "handmade" in lab or "full handmade" in lab:
        hand = "full"
    else:
        hand = ""
    soft = "soft" in lab
    basting = 2 if "second basted" in lab else (1 if "trial" in lab or "fitting" in lab or "basted" in lab else 0)
    if "quick" in lab:
        basting = 1
    fabric = "with fabric" in lab
    return extent, hand, layers, soft, basting, fabric


def _layer_args(lab: str):
    match = re.search(r"([0-9.]+)\s*layer", lab)
    layers = float(match.group(1)) if match else 0
    if "no canvas" in lab or "unstructured" in lab:
        return "none", "", 0, True, 0, False
    soft = "soft" in lab and "normal" not in lab
    return "full", "mixed" if "normal" in lab and "soft" in lab else "", layers, soft, 0, False


def _layer_note(label: str) -> str:
    lab = label.lower()
    if "no canvas" in lab or "unstructured" in lab:
        return "No canvas. The front has no haircloth and no layers."
    match = re.search(r"([0-9.]+)", label)
    count = match.group(1) if match else "the usual"
    feel = "soft, with the layers drawn further apart" if "soft" in lab else "firm"
    if "normal&soft" in lab or "normal & soft" in lab:
        feel = "a firm layer and a soft layer together"
    return f"Canvas build, {count} layers, {feel}. Each line at the bottom is one layer."


def _sleeve_buttons(label: str, kind: str) -> tuple[str, str]:
    lab = label.lower()
    shape = "buttons"
    if "round" in lab:
        shape = "round"
    elif "square" in lab:
        shape = "square"
    elif "point" in lab and "safari" in lab:
        shape = "safari-point"
    elif "safari" in lab:
        shape = "safari"
    elif "belt" in lab:
        shape = "belt"
    elif "no button" in lab:
        shape = "none"
    count = 4
    match = re.search(r"(\d+)", lab)
    if match and shape == "buttons":
        count = int(match.group(1))
    drawing = cuff_close(count, "stacked" in lab, "slant" in lab, shape)
    return frame(drawing, kind), cuff_note(label)


def draw_body(field: str, label: str) -> tuple[str, str]:
    shirt_fields = {"shoulder", "chest", "stomach", "hips", "posture"}
    if field.lower().strip() in shirt_fields and label.lower() in ("square", "slopping", "sloping", "normal", "husky", "muscular", "rounded", "flat", "hunched"):
        return _shirt_body(field, label)
    return body_drawing(field, label)


def _shirt_body(field: str, label: str) -> tuple[str, str]:
    lab = label.lower()
    figure = dressed("shirt", "side" if field.lower() in ("stomach", "posture", "chest") else "front")
    if field.lower() == "shoulder":
        if "slop" in lab:
            mark = path("M100 50 L52 78", stroke=GOLD, sw=3)
            note = "Sloping shoulders. The shoulder point drops."
        else:
            mark = path("M100 50 L52 52", stroke=GOLD, sw=3)
            note = "Square shoulders. The shoulder line stays level."
        return dressed("shirt", "front") + mark, note
    if field.lower() == "chest":
        if "husky" in lab:
            mark = path("M90 70 Q158 100 120 140", stroke=GOLD, sw=3)
            note = "Husky chest. Full through the front."
        elif "muscular" in lab:
            mark = path("M96 66 Q152 88 130 124", stroke=GOLD, sw=3)
            note = "Muscular chest. Broad and high."
        else:
            mark = path("M100 72 Q140 96 118 130", stroke=GOLD, sw=2)
            note = "Normal chest."
        return figure + mark, note
    if field.lower() == "stomach":
        if "round" in lab:
            return figure + path("M112 110 Q156 136 122 162", stroke=GOLD, sw=3), "Rounded stomach."
        return figure + path("M112 112 Q136 128 120 150", stroke=GOLD, sw=2), "Normal stomach."
    if field.lower() == "hips":
        fig = dressed("shirt", "front")
        if "flat" in lab:
            return fig + path("M70 150 H130", stroke=GOLD, sw=3), "Flat hips. The hip line stays straight, with little curve at the side."
        return fig + path("M62 148 Q100 136 138 148", stroke=GOLD, sw=2.4), "Normal hips. The usual curve through the seat."
    if "hunch" in lab:
        return figure + path("M96 50 Q68 78 90 108", stroke=GOLD, sw=3), "Hunched posture. The upper back rounds."
    return figure + seam("M112 40 V160"), "Normal posture."


def draw_measure(garment: str, part: str) -> tuple[str, str]:
    return measure_drawing(garment, part)


def draw_gallery(kind: str, index: int, label: str) -> tuple[str, str]:
    if kind == "vest":
        return gallery_vest(index)
    if kind == "front":
        return gallery_coat_front(index)
    return gallery_coat_back(index)
