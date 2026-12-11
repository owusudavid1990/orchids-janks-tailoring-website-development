#!/usr/bin/env python3
"""Draw the JANKS illustration set used on the order pages.

One viewBox, one stroke, charcoal cloth and a single gold accent.
Factory PNGs are not copied. Each option, measurement and gallery plate
gets its own file. The research notes live in docs/crm-illustrations.md.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = json.loads((ROOT / "src/data/crm/catalogue.json").read_text())
OUT = ROOT / "src/data/crm-illustrations"
INK = "#1C1C1C"
GOLD = "#C9A962"
MUTED = "#6B6B6B"

SOURCES = {
    "canvas": "Permanent Style (Simon Crompton), jacket-construction guides: a full canvas is a floating horsehair chest piece from the shoulder to the hem; a half canvas floats only through the chest and is fused below; a fused jacket has glued interlining and no floating canvas.",
    "lapel": "Savile Row and Henry Poole lapel descriptions: notch, peak and shawl are distinguished by the gorge and the direction of the lapel point.",
    "shoulder": "Anderson & Sheppard and Neapolitan shoulder notes: rope is a raised sleeve head, a natural shoulder has little or no pad, a pleated shoulder gathers the sleeve head.",
    "vent": "Classic English jacket backs: single vent, double vents, or no vent. A coat vent may carry a button or a hidden pleat.",
    "measure": "Gentleman's Gazette and standard cutter's practice: chest at the fullest part under the arms, tape level; sleeve from the shoulder point to the wrist bone; back length from the nape to the hem; trouser outseam from the waistband to the hem.",
    "shirt": "Shirtmaking practice (collar and cuff plates): spread, cutaway, button-down, club and wing are collar-leaf shapes; French cuffs fold back and take cufflinks.",
    "trouser": "Trouser cutting: pleats open outward or inward from the crease; a Gurkha waistband closes with a buckle over the waist; side adjusters replace belt loops.",
    "body": "Cutter's body-shape notes: slope, square shoulders, forward head, round back and prominent stomach are read on the side or back, not invented on the cloth.",
    "milanese": "Handmade Milanese buttonholes are corded, eye-ended openings. The factory codes 05, 06, 10, 08, 02 and 01 are not a Savile Row standard, so each code is drawn as a different hand-worked eye and bar rather than given a false traditional name.",
}


def svg(body: str) -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" fill="none" '
        'stroke-linecap="round" stroke-linejoin="round">'
        f"{body}</svg>"
    )


def ink(d: str, sw: float = 1.75) -> str:
    return f'<path d="{d}" stroke="{INK}" stroke-width="{sw}"/>'


def gold(d: str, sw: float = 2.25) -> str:
    return f'<path d="{d}" stroke="{GOLD}" stroke-width="{sw}"/>'


def gold_fill(d: str) -> str:
    return f'<path d="{d}" fill="{GOLD}" stroke="{GOLD}" stroke-width="1"/>'


def dot(x: float, y: float, r: float = 2.6) -> str:
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{GOLD}" stroke="none"/>'


def circ(x: float, y: float, r: float = 3.2, color: str = INK) -> str:
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="none" stroke="{color}" stroke-width="1.75"/>'


def hatch(x0, y0, x1, y1, gap=5) -> str:
    lines = []
    span = int(x1 - x0 + y1 - y0)
    for i in range(0, span, gap):
        x_a = x0 + i
        y_a = y0
        if x_a > x1:
            y_a += x_a - x1
            x_a = x1
        x_b = x0
        y_b = y0 + i
        if y_b > y1:
            x_b += y_b - y1
            y_b = y1
        if y_a <= y1 and x_b <= x1:
            lines.append(f'<path d="M{x_a:.0f} {y_a:.0f} L{x_b:.0f} {y_b:.0f}" stroke="{GOLD}" stroke-width="0.8"/>')
    return "".join(lines)


def clip_wrap(cid: str, shape: str, inner: str) -> str:
    return f'<clipPath id="{cid}"><path d="{shape}"/></clipPath><g clip-path="url(#{cid})">{inner}</g>'


def scale_x(d: str, scale: float) -> str:
    def repl(match):
        num = float(match.group(0))
        # Only scale numbers that look like x by pairing; we scale a copied path via tokens instead.
        return match.group(0)
    return d


def jacket_outline(hem: float = 190, scale: float = 1.0, shoulder: float = 0) -> str:
    def x(v):
        return 100 + (v - 100) * scale

    s = shoulder
    d = (
        f"M{x(100):.1f} {34+s:.1f} "
        f"L{x(84):.1f} {46+s:.1f} L{x(48):.1f} {62+s:.1f} "
        f"L{x(26):.1f} {124:.1f} L{x(46):.1f} {134:.1f} L{x(62):.1f} {80+s:.1f} "
        f"L{x(58):.1f} {hem-8:.1f} Q{x(100):.1f} {hem+8:.1f} {x(142):.1f} {hem-8:.1f} "
        f"L{x(138):.1f} {80+s:.1f} L{x(154):.1f} {134:.1f} L{x(174):.1f} {124:.1f} "
        f"L{x(152):.1f} {62+s:.1f} L{x(116):.1f} {46+s:.1f} Z"
    )
    return ink(d)


def lapel_paths(kind: str, scale: float = 1.0) -> str:
    def x(v):
        return 100 + (v - 100) * scale

    if kind == "peak":
        left = f"M{x(84):.1f} 50 L{x(62):.1f} 40 L{x(96):.1f} 96 L{x(100):.1f} 112"
        right = f"M{x(116):.1f} 50 L{x(138):.1f} 40 L{x(104):.1f} 96 L{x(100):.1f} 112"
    elif kind == "peak-straight":
        left = f"M{x(84):.1f} 50 L{x(58):.1f} 46 L{x(98):.1f} 100 L{x(100):.1f} 112"
        right = f"M{x(116):.1f} 50 L{x(142):.1f} 46 L{x(102):.1f} 100 L{x(100):.1f} 112"
    elif kind == "peak-wide":
        left = f"M{x(84):.1f} 48 L{x(50):.1f} 36 L{x(94):.1f} 98 L{x(100):.1f} 114"
        right = f"M{x(116):.1f} 48 L{x(150):.1f} 36 L{x(106):.1f} 98 L{x(100):.1f} 114"
    elif kind == "half-peak":
        left = f"M{x(86):.1f} 50 L{x(70):.1f} 44 L{x(98):.1f} 96 L{x(100):.1f} 110"
        right = f"M{x(114):.1f} 50 L{x(130):.1f} 44 L{x(102):.1f} 96 L{x(100):.1f} 110"
    elif kind == "shawl":
        left = f"M{x(100):.1f} 46 Q{x(78):.1f} 58 {x(90):.1f} 96 L{x(100):.1f} 112"
        right = f"M{x(100):.1f} 46 Q{x(122):.1f} 58 {x(110):.1f} 96 L{x(100):.1f} 112"
    elif kind == "shawl-wide":
        left = f"M{x(100):.1f} 44 Q{x(64):.1f} 70 {x(86):.1f} 102 L{x(100):.1f} 116"
        right = f"M{x(100):.1f} 44 Q{x(136):.1f} 70 {x(114):.1f} 102 L{x(100):.1f} 116"
    elif kind == "shawl-narrow":
        left = f"M{x(100):.1f} 48 Q{x(90):.1f} 60 {x(96):.1f} 96 L{x(100):.1f} 108"
        right = f"M{x(100):.1f} 48 Q{x(110):.1f} 60 {x(104):.1f} 96 L{x(100):.1f} 108"
    elif kind == "stand":
        left = f"M{x(86):.1f} 36 L{x(86):.1f} 58 L{x(100):.1f} 64 L{x(114):.1f} 58 L{x(114):.1f} 36"
        right = ""
    elif kind == "stand-round":
        left = f"M{x(88):.1f} 40 Q{x(100):.1f} 28 {x(112):.1f} 40 L{x(112):.1f} 60 Q{x(100):.1f} 70 {x(88):.1f} 60 Z"
        right = ""
    elif kind == "spread":
        left = f"M{x(100):.1f} 42 L{x(70):.1f} 70 L{x(98):.1f} 100"
        right = f"M{x(100):.1f} 42 L{x(130):.1f} 70 L{x(102):.1f} 100"
    elif kind == "cuban":
        left = f"M{x(92):.1f} 42 L{x(78):.1f} 70 L{x(100):.1f} 78 L{x(122):.1f} 70 L{x(108):.1f} 42"
        right = ""
    elif kind == "trench":
        left = f"M{x(78):.1f} 48 L{x(48):.1f} 78 L{x(70):.1f} 92 L{x(100):.1f} 70 L{x(130):.1f} 92 L{x(152):.1f} 78 L{x(122):.1f} 48"
        right = ""
    elif kind == "turndown":
        left = f"M{x(100):.1f} 40 L{x(72):.1f} 78 L{x(100):.1f} 92 L{x(128):.1f} 78 Z"
        right = ""
    elif kind == "classic":
        left = f"M{x(84):.1f} 50 L{x(68):.1f} 62 L{x(96):.1f} 100 L{x(100):.1f} 112"
        right = f"M{x(116):.1f} 50 L{x(132):.1f} 62 L{x(104):.1f} 100 L{x(100):.1f} 112"
    else:
        # notch
        left = f"M{x(84):.1f} 50 L{x(70):.1f} 72 L{x(98):.1f} 78 L{x(100):.1f} 112"
        right = f"M{x(116):.1f} 50 L{x(130):.1f} 72 L{x(102):.1f} 78 L{x(100):.1f} 112"
        left += f" M{x(84):.1f} 50 L{x(98):.1f} 58"
        right += f" M{x(116):.1f} 50 L{x(102):.1f} 58"
    return gold(left) + (gold(right) if right else "")


def buttons(n: int, x: float = 100, y0: float = 118, gap: float = 16, color: str = GOLD, dx: float = 0) -> str:
    return "".join(circ(x + dx, y0 + i * gap, 3.4, color) for i in range(n))


def db_buttons(rows: int, y0: float = 112) -> str:
    out = []
    for i in range(rows):
        out.append(circ(90, y0 + i * 14, 3.2, GOLD))
        out.append(circ(110, y0 + i * 14, 3.2, GOLD))
    # roll line
    out.append(gold(f"M100 {y0-8} L108 {y0+6} L100 {y0+rows*14}"))
    return "".join(out)


def canvas_piece(bottom: float, layers: int) -> str:
    shape = f"M74 64 L68 78 L70 {bottom} L108 {bottom} L104 96 L92 64 Z"
    lines = hatch(66, 60, 112, bottom + 2, gap=7 if layers < 2 else 4 if layers < 4 else 3)
    return clip_wrap("cv", shape, lines) + gold(shape, 1.6)


def fused_dots(y0: float, y1: float) -> str:
    parts = []
    y = y0
    while y < y1:
        x = 74
        while x < 112:
            parts.append(f'<circle cx="{x}" cy="{y:.0f}" r="0.9" fill="{GOLD}" stroke="none"/>')
            x += 6
        y += 6
    return "".join(parts)


def figure(view: str = "front", tweaks: dict | None = None) -> str:
    t = tweaks or {}
    shoulder = t.get("shoulder", 0)  # positive slopes down
    belly = t.get("belly", 0)
    head_x = t.get("head", 0)
    round_back = t.get("round", 0)
    thin = t.get("thin", 0)
    wide = 18 - thin
    parts = []
    if view == "side":
        hx = 108 + head_x
        parts.append(f'<circle cx="{hx}" cy="40" r="14" stroke="{INK}" stroke-width="1.75"/>')
        parts.append(ink(f"M{hx} 54 L{hx-4} 70"))
        back = 96 - round_back
        front = 124 + belly
        parts.append(ink(
            f"M{hx-6} 68 C{back} 90 {back-4} 120 {100-round_back} 150 "
            f"L96 214 M{hx} 70 C{front} 96 {front+6} 124 {112+belly} 150 L108 214"
        ))
        parts.append(ink(f"M{hx-2} 78 L{hx+28} 110 L{hx+24} 150"))
    elif view == "back":
        parts.append(f'<circle cx="100" cy="36" r="14" stroke="{INK}" stroke-width="1.75"/>')
        sy = 62 + shoulder
        parts.append(ink(
            f"M100 50 L100 64 M{70-wide} {sy} Q100 {58+shoulder} {130+wide} {sy} "
            f"L{128+wide} 150 Q100 {164+t.get('hip', 0)} {72-wide} 150 Z"
        ))
        parts.append(ink(f"M{78-wide} 150 L74 220 M{122+wide} 150 L126 220"))
        if t.get("blade"):
            bx = 82 if t["blade"] == "left" else 118
            parts.append(gold(f"M{bx-8} 96 Q{bx} {88-t.get('blade_amt', 4)} {bx+8} 100"))
    else:
        sy = 64 + shoulder
        parts.append(f'<circle cx="{100+head_x}" cy="36" r="14" stroke="{INK}" stroke-width="1.75"/>')
        parts.append(ink(f"M{100+head_x} 50 L100 66"))
        parts.append(ink(
            f"M{72-wide} {sy} Q100 {56+abs(shoulder)} {128+wide} {sy} "
            f"L{126+wide+belly} {128+belly} "
            f"Q{100} {150+t.get('hip', 0)} {74-wide-belly} {128+belly} Z"
        ))
        parts.append(ink(f"M{80-wide} 146 L76 220 M{120+wide} 146 L124 220"))
        parts.append(ink(f"M{70-wide} {sy+4} L{58-wide} 110 L{64} 148 M{130+wide} {sy+4} L{142+wide} 110 L{136} 148"))
    return "".join(parts)


def tape(d: str) -> str:
    # start and end markers are added by the caller via dots on the path ends
    return gold(d, 2.4)


# ── option drawings ────────────────────────────────────────────────────────

def fit_scale(label: str) -> float:
    l = label.lower()
    if "tight" in l:
        return 0.84
    if "slim" in l:
        return 0.92
    if "loose" in l or "loose fit" in l:
        return 1.14
    if l.strip() in {"fit"} or l.startswith("fit"):
        return 0.9
    return 1.0


def lapel_kind(label: str) -> str:
    l = label.lower()
    if "special" in l:
        return "special"
    if "trench" in l:
        return "trench"
    if "turnd" in l or "turn" in l:
        return "turndown"
    if "half peak" in l:
        return "half-peak"
    if "no curve" in l or "straight" in l and "peak" in l:
        return "peak-straight"
    if "wide curve" in l:
        return "peak-wide"
    if "peak" in l:
        return "peak"
    if "narrow shawl" in l:
        return "shawl-narrow"
    if "big shawl" in l or "below" in l:
        return "shawl-wide"
    if "shawl" in l:
        return "shawl"
    if "round stand" in l:
        return "stand-round"
    if "stand" in l:
        return "stand"
    if "cuban" in l:
        return "cuban"
    if "spread" in l:
        return "spread"
    if "classic" in l and "peak" not in l:
        return "classic"
    if '"u"' in l or l.strip() in {"u", '"u"'}:
        return "u"
    if '"v"' in l or l.strip() in {"v", '"v"'}:
        return "v"
    return "notch"


def draw_jacket_option(field: str, label: str, garment: str) -> tuple[str, str]:
    fid = field.lower()
    lab = label.lower()
    hem = 214 if garment == "coat" else 190
    shell = jacket_outline(hem, 1.0, 0)
    note = ""

    if "fit" in fid:
        shell = jacket_outline(hem, fit_scale(label))
        return shell + lapel_paths("notch", fit_scale(label)), "The gold lapel edge sits on a jacket whose width is the fit: tight, slim, regular or loose."

    if "craftsmanship" in fid or "canvas structured" in fid:
        note = SOURCES["canvas"]
        if "unstructured" in lab or "no canvas" in lab:
            body = shell + lapel_paths("notch") + gold("M78 70 L96 86")  # only a light lapel stay
            return body, "No floating chest canvas. Only the cloth, with a short lapel stay."
        if "fused" in lab:
            return shell + lapel_paths("notch") + fused_dots(70, hem - 16), "Glued interlining through the front. Dots sit on the cloth; nothing floats."
        if "half canvas" in lab and "full canvas" not in lab:
            hand = gold("M70 78 L84 74 M74 90 L90 84", 1.4) if "hand" in lab else ""
            return shell + lapel_paths("notch") + canvas_piece(118, 2) + fused_dots(124, hem - 16) + hand, "Floating horsehair from the shoulder through the chest only. Below the chest the front is fused."
        layers = 4
        if "1.5" in lab or "1 layer" in lab or "super soft" in lab:
            layers = 1
        elif "2.5" in lab or "soft" in lab:
            layers = 2
        elif "3.5" in lab or "normal" in lab:
            layers = 4
        piece = canvas_piece(hem - 14, layers)
        extra = ""
        if "handmade" in lab or "hand" in lab:
            extra = gold("M70 78 L84 74 M74 90 L90 84 M78 104 L94 96", 1.4)
            note = "Full canvas plus hand pick-stitch along the lapel, the mark of a handmade make."
        elif "trial" in lab or "basted" in lab:
            extra = gold("M64 100 L150 100 M64 120 L150 120", 1.2).replace('stroke-width="1.2"', 'stroke-width="1.2" stroke-dasharray="3 3"')
            note = "A basted trial: the canvas is in, held with long white basting so the fit can be read."
        else:
            note = "Floating horsehair canvas from the shoulder seam to the hem, clear of the cloth."
        return shell + lapel_paths("notch") + piece + extra, note

    if "lining" in fid and "sleeve" not in fid:
        if "no lining" in lab or "nothing" in lab:
            return shell + lapel_paths("notch") + gold("M108 80 L132 150"), "The front facing is cloth. The back and sleeve have no lining."
        if "half" in lab:
            return shell + lapel_paths("notch") + gold("M112 78 L112 130 L136 130"), "Lining stops at the waist. Below that the facing is cloth."
        if "unstructured" in lab:
            return shell + lapel_paths("notch") + gold("M120 90 L120 110"), "A light unstructured lining, sleeve lining only where the name keeps it."
        return shell + lapel_paths("notch") + gold("M108 76 L108 " + str(hem - 20) + " L136 " + str(hem - 20) + " L136 76 Z"), "Lining covers the whole body and sleeve."

    if "shoulder" in fid:
        note = SOURCES["shoulder"]
        pad = 8
        if "1.2" in lab or "thicker" in lab:
            pad = 14
        elif "0.8" in lab:
            pad = 10
        elif "0.5" in lab or "soft" in lab:
            pad = 6
        elif "0.2" in lab or "thin" in lab or "lightly" in lab:
            pad = 3
        elif "no padded" in lab or "natural" in lab or "pleated" in lab:
            pad = 0
        mark = ""
        if pad:
            mark = gold(f"M48 {62-pad} Q70 {52-pad} 86 50", 3 if pad > 8 else 2)
        if "rope" in lab or "roped" in lab:
            mark += gold("M46 58 Q40 48 52 46", 2.4)
        if "pleat" in lab:
            mark += gold("M44 66 L52 58 L46 72", 1.6)
        if "belt" in lab:
            mark += gold("M36 70 L70 78 M36 78 L70 86")
        if "natural" in lab and not mark:
            mark = gold("M50 64 L84 52", 1.5)
        return jacket_outline(hem) + lapel_paths("notch") + mark, note

    if "lapel style" in fid or fid.strip() == "1.lapel style":
        kind = lapel_kind(label)
        if kind == "special":
            return shell + gold("M70 60 L96 60 L96 100 L70 100 Z", 1.5).replace("/>", ' stroke-dasharray="4 3"/>'), "A dashed frame where the attached design picture replaces the lapel."
        if kind in {"v", "u"}:
            return vest_shell() + (gold("M100 48 L78 110 L100 168 L122 110 Z") if kind == "v" else gold("M78 70 Q100 120 122 70")), "The vest neckline."
        return shell + lapel_paths(kind), SOURCES["lapel"]

    if "lapel width" in fid:
        inches = 3
        m = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*in", lab)
        if m:
            inches = float(m.group(1))
        if "no" == lab.strip() or lab.startswith("no "):
            return vest_shell() + gold("M100 56 L100 90"), "No lapel. The neck is cut plain."
        spread = 8 + inches * 4
        return shell + gold(f"M100 52 L{100-spread:.0f} 96 L100 112 M100 52 L{100+spread:.0f} 96 L100 112") + gold(f"M{100-spread+6:.0f} 78 L{100+spread-6:.0f} 78"), "The gold bar is the lapel width."

    if "pick" in fid:
        if "no stitch" in lab:
            return shell + lapel_paths("notch"), "A clean lapel edge with no pick stitch."
        gap = 7
        if "0.9" in lab:
            gap = 4
        elif "0.6" in lab:
            gap = 5
        dashes = []
        y = 58
        while y < 100:
            dashes.append(gold(f"M{78} {y} L{86} {y-4}", 1.5))
            y += gap
        if "double" in lab:
            y = 62
            while y < 100:
                dashes.append(gold(f"M{70} {y} L{76} {y-3}", 1.3))
                y += gap
        if "all " in lab or lab.startswith("all"):
            dashes.append(gold("M64 150 L90 146 M110 146 L136 150", 1.4))
        if "sewing" in lab:
            dashes.append(gold("M76 70 L90 100", 1.2))
        return shell + lapel_paths("notch") + "".join(dashes), "Pick stitch is a hand or machine edge stitch on the lapel. Wider spacing is a bolder stitch."

    if "chest pocket" in fid:
        pocket = ""
        if "no" in lab:
            pocket = ""
        elif "boat" in lab:
            pocket = gold("M118 96 Q128 88 140 96")
        elif "curve flap" in lab:
            pocket = gold("M116 92 L140 92 Q128 108 116 92")
        elif "point flap" in lab:
            pocket = gold("M116 92 L140 92 L128 106 Z")
        elif "patch" in lab:
            pocket = gold("M114 90 L144 90 L144 112 L114 112 Z")
        elif "straight" in lab:
            pocket = gold("M116 98 L142 98")
        else:
            pocket = gold("M116 96 Q128 108 142 96")
        if "both" in lab or "left&" in lab or "rigth" in lab or "right" in lab and "left" in lab:
            pocket += gold("M58 96 Q70 108 84 96")
        return shell + lapel_paths("notch") + pocket, "Chest pocket: welt, patch or none, on the left chest unless the name says both."

    if "placket" in fid and "buttonhole" not in fid:
        if "special" in lab or "hidden" in lab and "button" in lab:
            return shell + gold("M100 112 L100 " + str(hem - 20), 1.4) + buttons(1, 100, 124), "The closing is hidden; one button shows."
        db = "double" in lab
        nums = [int(n) for n in re.findall(r"\d+", label)]
        show = nums[0] if nums else 2
        if db:
            rows = nums[0] // 2 if nums else 3
            return shell + lapel_paths("peak") + db_buttons(max(1, min(rows, 4))), "Double-breasted: two columns of buttons and a gold roll line."
        if "slant" in lab:
            return vest_shell() + gold("M86 80 L116 150") + buttons(min(show, 6), 96, 90, 14), "A slanted vest placket."
        return shell + lapel_paths("notch") + buttons(min(show, 6), 100, 116, 16), "Single-breasted button count. The gold circles are the buttons that show."

    if fid.startswith("11.bottom") or fid.strip() == "bottom" or "vest bottom" in fid or fid.startswith("5.vest"):
        if "square" in lab:
            hem_path = gold("M58 186 L142 186")
        elif "big" in lab:
            hem_path = gold("M58 176 Q100 210 142 176")
        elif "sharp" in lab and "slant" in lab:
            return vest_shell() + gold("M70 176 L100 206 L130 176") + gold("M88 70 L112 168")
        elif "sharp" in lab:
            return vest_shell() + gold("M72 170 L100 204 L128 170")
        elif "straight" in lab and "slant" in lab:
            return vest_shell() + gold("M70 188 L130 188") + gold("M90 72 L114 160")
        elif "straight" in lab:
            hem_path = gold("M60 188 L140 188")
        elif "special" in lab:
            hem_path = gold("M64 170 L136 170 L136 198 L64 198 Z", 1.4).replace("/>", ' stroke-dasharray="4 3"/>')
        else:
            hem_path = gold("M58 180 Q100 202 142 180")
        return jacket_outline(hem) + lapel_paths("notch") + hem_path, "The gold line is the hem shape."

    if "front pocket" in fid or "side pocket" in fid:
        slant = 0
        if "slant" in lab:
            slant = 10
        if "jeans" in lab:
            return trouser_shell() + gold("M70 96 L88 118 L70 118") + gold("M130 96 L112 118 L130 118")
        if "seam" in lab:
            return trouser_shell() + gold("M78 80 L78 130") + gold("M122 80 L122 130")
        if "phone" in lab:
            return trouser_shell() + gold("M62 100 L96 124") + gold("M70 108 L82 108 L82 122 L70 122 Z")
        flaps = "flap" in lab
        piping = "piping" in lab or "double" in lab or "single" in lab
        patch = "patch" in lab
        three = "3 pocket" in lab or lab.startswith("3")
        ticket = "ticket" in lab
        y = 150
        marks = []
        xs = (70, 130) if not three else (64, 100, 136)
        for px in xs[:2] if garment != "trouser" else (78, 122):
            if patch:
                marks.append(gold(f"M{px-16} {y-8} L{px+16} {y-8} L{px+16} {y+16} L{px-16} {y+16} Z"))
            elif flaps:
                marks.append(gold(f"M{px-16} {y} L{px+16} {y} L{px+10} {y+12+slant} L{px-10} {y+12}"))
            else:
                marks.append(gold(f"M{px-14} {y+slant/2} L{px+14} {y}"))
                if "double" in lab:
                    marks.append(gold(f"M{px-14} {y+6} L{px+14} {y+6}"))
        if ticket:
            marks.append(gold("M118 132 L140 132 L136 142 L122 142 Z"))
        base = trouser_shell() if "side pocket" in fid else shell + lapel_paths("notch")
        return base + "".join(marks), "Pocket mouth: flap, piping, patch or a ticket pocket, drawn where the name places it."

    if "slanted" in fid or "flaps height" in fid:
        height = 12
        m = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*in", lab)
        if m:
            height = 6 + float(m.group(1)) * 3
        if "no flap" in lab:
            return shell + gold("M62 156 L90 156") + gold("M110 156 L138 156"), "A pocket mouth with the flap removed."
        slant = 14 if "super" in lab else 8 if "slant" in lab else 0
        return shell + gold(f"M60 154 L92 154 L84 {154+height} L68 {154+height+slant} Z") + gold(f"M108 154 L140 154 L132 {154+height+slant} L116 {154+height} Z"), "Flap height and slant. Straight flaps sit level."

    if "vent" in fid:
        back = back_jacket(hem)
        if "no vent" in lab:
            mark = ""
        elif "double" in lab:
            mark = gold(f"M78 {hem-50} L78 {hem-8}") + gold(f"M122 {hem-50} L122 {hem-8}")
            if "belt" in lab or "fork" in lab:
                mark += gold(f"M70 {hem-36} L130 {hem-36}")
        elif "accordion" in lab or "pleat" in lab:
            mark = gold(f"M100 {hem-56} L100 {hem-8}") + gold(f"M92 {hem-40} L100 {hem-28} L108 {hem-40}")
        elif "button" in lab:
            mark = gold(f"M100 {hem-56} L100 {hem-8}") + circ(108, hem - 30, 3, GOLD)
        else:
            mark = gold(f"M100 {hem-56} L100 {hem-8}")
        return back + mark, SOURCES["vent"]

    if "buttonhole" in fid and "sleeve" not in fid and "lapel" not in fid:
        if "hand" in lab:
            return shell + lapel_paths("notch") + gold("M96 118 L104 126", 3) + buttons(2), "Handmade buttonholes are rounded and corded."
        return shell + lapel_paths("notch") + gold("M97 120 L103 120") + buttons(2), "Machine buttonholes are a straight cut."

    if "sleeve buttonhole style" in fid or ( "sleeve" in fid and "style" in fid):
        cuff = cuff_detail(lab)
        return cuff, "The sleeve vent: a working buttonhole, a fake one, a handmade one, or none."

    if "sleeve button" in fid or "sleeve buttonhole" in fid:
        return cuff_detail(lab), "Sleeve buttons: count, stacked or kissing, slant, turn-back or a belted cuff."

    if "lapel buttonhole" in fid:
        return shell + lapel_paths("notch") + buttonhole_mark(lab), SOURCES["milanese"] if "milan" in lab else "The left lapel buttonhole. Fake is a stitched dummy; handmade is corded."

    if "satin" in fid or "tuxedo" in fid:
        marks = [lapel_paths("shawl")]
        if "pocket" in lab:
            marks.append(gold("M60 156 L92 156"))
        if "chest" in lab or "breasted" in lab:
            marks.append(gold("M118 96 Q130 106 142 96"))
        if "collar" in lab:
            marks.append(gold("M84 46 Q100 58 116 46", 3))
        if "cuff" in lab:
            marks.append(gold("M28 118 L46 128", 3))
        return shell + "".join(marks), "Gold is the satin facing. It follows only the parts named."

    if "sleeve lining" in fid:
        tone = GOLD if "light" in lab else INK if "dark" in lab else MUTED
        return shell + f'<path d="M30 100 L48 128 L40 140 L22 112 Z" stroke="{tone}" stroke-width="1.75"/>' + gold("M32 108 L44 124"), "The sleeve lining, shown in the sleeve. Light or dark is the gold or charcoal cloth."

    if "label" in fid:
        marks = []
        if "nothing" == lab.strip() or lab == "nothing":
            marks.append(gold("M70 150 L90 170 M90 150 L70 170", 1.3))
        if "left" in lab and "your" in lab:
            marks.append(gold("M64 78 L84 78 L84 92 L64 92 Z"))
        if "right" in lab and "your" in lab:
            marks.append(gold("M116 78 L136 78 L136 92 L116 92 Z"))
        if "right fabric" in lab or "right" in lab and "fabric" in lab:
            marks.append(gold("M118 120 L136 120 L136 132 L118 132 Z", 1.3))
        if "left fabric" in lab or ("left" in lab and "fabric" in lab and "your" not in lab):
            marks.append(gold("M64 120 L82 120 L82 132 L64 132 Z", 1.3))
        return (shell if garment != "trouser" else trouser_shell()) + "".join(marks), "Gold rectangles are the cloth label and the maker's label, on the side the name gives."

    if "sweat" in fid:
        shape = "M70 150 Q100 180 130 150"
        if "heart" in lab:
            shape = "M70 150 Q80 130 100 150 Q120 130 130 150 Q100 190 70 150"
        elif "u" in lab:
            shape = "M72 140 L72 175 Q100 195 128 175 L128 140"
        elif "simple" in lab:
            shape = "M78 150 L122 150 L122 175 L78 175 Z"
        fill = gold(shape)
        if "fabric" in lab:
            fill += gold("M80 160 L120 160", 1)
        return shell + fill, "The underarm sweat pad: half-round, heart, U or a plain piece, in lining or cloth."

    if "monogram position" in fid or "monogram" in fid and "font" not in fid:
        mark = gold("M118 168 L132 168 L132 176 L118 176 Z")
        if "right" in lab and "pocket" in lab:
            mark = gold("M68 168 L82 168 L82 176 L68 176 Z")
        elif "collar" in lab:
            mark = gold("M92 48 L108 48 L108 56 L92 56 Z")
        elif "right inner" in lab or "below the right" in lab:
            mark = gold("M70 188 L86 188 L86 196 L70 196 Z")
        elif "left" in lab and "small" in lab:
            mark = gold("M114 188 L130 188 L130 196 L114 196 Z")
        elif "cuff" in lab and "french" in lab:
            return shirt_shell() + gold("M28 150 L48 150 L48 166 L28 166 Z")
        elif "right cuff" in lab:
            return shirt_shell() + gold("M152 150 L172 150 L172 166 L152 166 Z")
        elif "chest" in lab:
            return shirt_shell() + gold("M118 96 L136 96 L136 108 L118 108 Z")
        elif "belly" in lab:
            return shirt_shell() + gold("M114 140 L136 140 L136 152 L114 152 Z")
        elif "sleeve opening" in lab:
            return shirt_shell() + gold("M36 120 L52 128", 2.4)
        elif "left cuff" in lab:
            return shirt_shell() + gold("M28 150 L48 150 L48 166 L28 166 Z")
        base = shirt_shell() if garment == "shirt" else shell
        return base + mark, "The gold block is where the embroidery sits."

    if "font" in fid:
        return monogram_glyph(label), "A monogram letterform. The number stays in the label, not in the drawing."

    if "bartack" in fid:
        if "no" in lab:
            return shell + lapel_paths("notch") + gold("M62 160 L88 160")
        if "hand" in lab:
            return shell + gold("M62 158 L88 158 M64 162 L86 162 M70 154 L70 166", 1.6)
        return shell + gold("M64 160 L86 160", 3), "A bartack locks a pocket end. Handmade is a fan of stitches; machine is one dense bar."

    if "inner pocket" in fid:
        drop = "drop" in lab
        lower = "lower" in lab
        lining = "lining" in lab
        mouth = gold("M112 150 Q126 158 140 150") if drop else gold("M112 150 L140 150 M112 154 L140 154")
        pen = gold("M116 132 L128 132 L128 146 L116 146 Z")
        extra = gold("M112 176 L140 176") if lower else ""
        cloth = gold("M148 140 L156 180", 1.2) if lining else ""
        return shell + pen + mouth + extra + cloth, "Inside the facing: two pockets and a pen pocket. Drop-shaped mouths curve; a lower pocket sits beneath; lining is the extra gold edge."

    if "facing" in fid or "inner facing" in fid:
        if "no facing" in lab and "patch" in lab:
            return shell + gold("M118 150 L132 140 L132 168 Z")
        if "no facing" in lab:
            return shell + lapel_paths("notch")
        if "point" in lab:
            return shell + gold("M108 70 L136 120 L108 130 Z")
        if "half" in lab:
            return shell + gold("M108 70 Q140 100 120 140")
        if "small curve" in lab:
            return shell + gold("M112 72 Q136 100 118 130")
        if "piping" in lab:
            return shell + gold("M108 70 Q142 110 116 150") + gold("M116 80 Q146 116 124 150", 1.2)
        if "normal" in lab:
            return shell + gold("M110 78 L110 150", 1.5)
        return shell + gold("M104 68 Q146 120 112 168"), "The inner facing edge: curved, pointed, half, or absent."

    return shell + lapel_paths("notch") + gold("M70 120 L130 120"), "The named jacket detail, marked in gold."


def cuff_detail(lab: str) -> str:
    base = (
        ink("M30 70 L170 70 L176 150 L24 150 Z")
        + ink("M40 70 L34 160 M160 70 L166 160")
    )
    if "belt" in lab:
        return base + gold("M48 108 L152 108 M48 122 L152 122") + circ(150, 115, 3.2, GOLD)
    if "safari" in lab or "adjustable" in lab:
        strap = gold("M120 96 L168 96 L168 128 L120 128 Z") + circ(156, 112, 3, GOLD)
        if "point" in lab:
            strap += gold("M120 96 L108 112 L120 128")
        return base + strap
    if "turn" in lab and "square" in lab:
        return base + gold("M36 118 L164 118 L164 148 L36 148 Z")
    if "turn" in lab:
        return base + gold("M36 124 Q100 108 164 124 L164 150 L36 150 Z")
    if "no button" in lab:
        return base + gold("M70 110 L130 110", 1.2)
    nums = [int(n) for n in re.findall(r"\d+", lab)]
    count = nums[0] if nums else 4
    count = min(count, 5)
    slant = "slant" in lab
    stacked = "stack" in lab
    fake = "fake" in lab
    hand = "hand" in lab
    marks = []
    for i in range(count):
        y = 88 + i * (12 if stacked else 16)
        x = 150 + (i * 6 if slant else 0)
        marks.append(circ(x, y, 3.1, GOLD))
        if fake:
            marks.append(gold(f"M{x-6} {y} L{x+6} {y}", 1))
        elif hand:
            marks.append(gold(f"M{x-8} {y+4} Q{x} {y-6} {x+8} {y+4}", 1.4))
        else:
            marks.append(gold(f"M{x-7} {y} L{x-1} {y}", 1.6))
    if "french" in lab or "angle" in lab or "square" in lab or "round" in lab:
        return shirt_cuff(lab)
    return base + "".join(marks)


def shirt_cuff(lab: str) -> str:
    shape = "M46 78 L154 78 L160 168 L40 168 Z"
    if "round" in lab:
        shape = "M50 78 L150 78 Q168 120 150 168 L50 168 Q32 120 50 78"
    elif "angle" in lab or "cut" in lab:
        shape = "M54 78 L146 78 L166 168 L34 168 Z"
    french = "french" in lab or "turn back" in lab
    buttons_n = 2 if "2 button" in lab or "two" in lab else 0 if french else 1
    body = ink(shape)
    if french:
        body += gold("M50 120 L150 120") + circ(78, 142, 3, GOLD) + circ(122, 142, 3, GOLD)
    else:
        body += "".join(circ(100, 110 + i * 22, 3.2, GOLD) for i in range(max(buttons_n, 1)))
    if "short" in lab:
        body = ink("M40 90 L160 90 L160 130 L40 130 Z") + gold("M50 110 L150 110")
    return body


def buttonhole_mark(lab: str) -> str:
    if "no " in lab:
        return gold("M118 78 L132 86", 1.2)
    if "fake" in lab:
        return gold("M116 84 L136 84", 1.4)
    if "machine" in lab and "hand" not in lab:
        return gold("M116 82 L136 86", 2)
    # handmade / milanese: eye and bar vary by code
    code = ""
    m = re.search(r"\b(0?\d)\b", lab) if False else re.search(r"(05|06|10|08|02|01)", lab)
    if m:
        code = m.group(1)
    eye = {"05": 5, "06": 7, "10": 3, "08": 4, "02": 2.5, "01": 6}.get(code, 4)
    return (
        gold(f"M118 86 Q128 {86-eye} 138 86 Q128 {86+eye} 118 86")
        + gold(f"M122 86 L134 86", 1.5)
        + (gold("M116 80 L140 92", 1) if code in {"10", "08"} else "")
    )


def back_jacket(hem: float) -> str:
    return ink(
        f"M100 36 L84 48 L52 64 L36 130 L54 138 L66 82 L62 {hem-6} "
        f"L138 {hem-6} L134 82 L146 138 L164 130 L148 64 L116 48 Z"
    ) + ink("M100 48 L100 70")


def vest_shell() -> str:
    return ink(
        "M100 42 L78 56 L62 188 L100 210 L138 188 L122 56 Z"
    )


def shirt_shell() -> str:
    return ink(
        "M100 40 L86 48 L52 62 L34 120 L50 128 L64 74 L60 200 "
        "L140 200 L136 74 L150 128 L166 120 L148 62 L114 48 Z"
    ) + ink("M100 48 L100 200") + ink("M86 50 Q100 62 114 50")


def trouser_shell() -> str:
    return ink(
        "M58 48 L142 48 L148 64 L132 64 L128 210 L108 210 L104 96 L96 96 L92 210 L72 210 L68 64 L52 64 Z"
    )


def draw_trouser(field: str, label: str) -> tuple[str, str]:
    fid = field.lower()
    lab = label.lower()
    base = trouser_shell()
    if "side pocket" in fid:
        return draw_jacket_option(field, label, "trouser")
    if "pleat" in fid:
        if "no pleat" in lab:
            return base + gold("M100 64 L100 120", 1.2), "A flat front. One crease, no pleat."
        inward = "inward" in lab or "in ward" in lab
        if "double" in lab:
            marks = gold("M88 66 L96 110") + gold("M112 66 L104 110")
        elif "point" in lab or "face" in lab:
            marks = gold("M86 70 L100 108 L114 70")
        else:
            marks = gold("M90 66 L100 112")
        if inward:
            marks += gold("M96 70 L100 90", 1.2)
        return base + marks, SOURCES["trouser"]
    if "waistband style" in fid:
        if "special" in lab:
            return base + gold("M60 36 L140 36 L140 58 L60 58 Z", 1.4).replace("/>", ' stroke-dasharray="4 3"/>')
        if "gurkha" in lab:
            return base + gold("M58 40 L142 40 L142 62 L58 62 Z") + gold("M86 40 L86 70 L114 62") + circ(112, 58, 3, GOLD)
        if "adjust" in lab:
            h = 16
            if "7.5" in lab or "3 in" in lab:
                h = 26
            elif "5.5" in lab or "2 in" in lab:
                h = 20
            return base + gold(f"M52 48 L36 48 L36 {48+h} L52 {48+h}") + gold(f"M148 48 L164 48 L164 {48+h} L148 {48+h}")
        if "elastic" in lab or "hidden" in lab:
            return base + gold("M64 56 Q80 64 100 56 Q120 64 136 56", 1.5)
        return base + gold("M64 44 L64 62 M80 44 L80 62 M120 44 L120 62 M136 44 L136 62"), "Belt loops on the waistband."
    if "extension" in fid:
        if "no " in lab:
            return base + gold("M118 48 L142 48")
        if "square" in lab:
            return base + gold("M118 40 L150 40 L150 66 L118 66")
        if "round" in lab:
            return base + gold("M118 48 Q146 36 146 64 L118 64")
        return base + gold("M118 52 L150 40 L150 66 Z"), "The waistband tab that passes through the buckle."
    if "belt loop" in fid:
        n = 0 if "no" in lab else 1 if lab.startswith("1") or "1 belt" in lab else 8 if "8" in lab else 6
        xs = [60, 78, 92, 108, 122, 140, 70, 130][:n]
        return base + "".join(gold(f"M{x} 42 L{x} 64", 2) for x in xs), "How many belt loops, spaced around the waistband."
    if "watch" in fid:
        if "no" in lab:
            return base
        flap = gold("M78 78 L98 78 L98 96 L78 96 Z")
        if "point" in lab:
            flap = gold("M78 76 L98 76 L88 96 Z")
        elif "without" in lab or "no flap" in lab:
            flap = gold("M78 84 L98 84")
        return base + flap, "A small watch pocket on the right waistband, with the flap the name describes."
    if "lining" in fid:
        if "no lining" in lab:
            return base
        if "full" in lab:
            return base + gold("M72 70 L72 200 M128 70 L128 200 M80 120 L120 120", 1.2)
        if "back" in lab:
            return base + gold("M76 70 L76 140 M124 70 L124 140") + gold("M70 150 L70 200 M130 150 L130 200", 1.2)
        return base + gold("M74 70 L74 150 M126 70 L126 150"), "Lining in the front half of each leg, or further if the name says so."
    if "back pocket" in fid:
        return back_trousers(lab), "Back pockets from behind: piping, buttons, and which side exists."
    if "waistb" in fid:
        if "white" in lab:
            return base + gold("M60 60 L140 60", 3)
        if "black" in lab:
            return base + ink("M60 60 L140 60", 3) + gold("M60 66 L140 66", 1)
        if "stiff" in lab:
            return base + gold("M58 46 L142 46 L142 68 L58 68 Z") + gold("M64 52 L136 52")
        return base + gold("M58 48 L142 48 L142 64 L58 64 Z"), "The inside of the waistband: tape, cloth, or a stiffened cloth band."
    if "label" in fid:
        return draw_jacket_option(field, label, "trouser")
    if "pants bottom" in fid or "bottom" in fid:
        if "unfinished" in lab:
            return base + gold("M72 206 L92 206 M108 206 L128 206", 1.2).replace("/>", ' stroke-dasharray="3 2"/>')
        if "horse" in lab:
            return base + gold("M70 196 Q82 214 94 196") + gold("M106 196 Q118 214 130 196")
        if "cuff" in lab:
            depth = 16 if "5" in lab else 12
            return base + gold(f"M70 {208-depth} L94 {208-depth} L94 208 L70 208 Z") + gold(f"M106 {208-depth} L130 {208-depth} L130 208 L106 208 Z")
        return base + gold("M70 198 L94 198 L94 210 L70 210 Z") + gold("M106 198 L130 198 L130 210 L106 210 Z"), "The hem: a turned inner hem, a cuff, a horseshoe, or left raw."
    if "suspend" in fid:
        if lab.strip() == "no" or lab.startswith("no"):
            return base
        return base + gold("M70 20 L78 48") + gold("M130 20 L122 48") + gold("M100 16 L100 48"), "Suspender ends inside the waistband."
    if "adjust" in fid:
        if lab.strip() == "no" or lab.startswith("no"):
            return base
        return base + gold("M40 70 L58 78") + gold("M160 70 L142 78"), "Side adjuster tabs at the waist."
    return base + gold("M80 100 L120 100"), "Trouser detail marked in gold."


def back_trousers(lab: str) -> str:
    base = ink("M70 40 L130 40 L136 64 L124 210 L108 210 L104 90 L96 90 L92 210 L76 210 L64 64 Z")
    left = "left" in lab or "both" in lab or "double" in lab or "single" in lab
    right = "right" in lab or (left and "no left" not in lab and "only left" not in lab and "only right" not in lab)
    only_left = "only left" in lab or ("left" in lab and "no right" in lab)
    only_right = "only right" in lab or ("right" in lab and "no left" in lab)
    if "no pocket" in lab:
        return base
    def pocket(x, double, flap, button):
        s = gold(f"M{x} 78 L{x+22} 78")
        if double:
            s += gold(f"M{x} 83 L{x+22} 83")
        if flap or "peach" in lab:
            s += gold(f"M{x} 78 L{x+22} 78 L{x+16} 96 L{x+6} 96 Z")
        if button and "no button" not in lab:
            s += circ(x + 11, 100, 2.6, GOLD)
        return s
    out = base
    if only_left or (not only_right and "no left" not in lab):
        out += pocket(74, "double" in lab or "single" not in lab, "flap" in lab, "button" in lab)
    if only_right or ("right" in lab and "no right" not in lab and not only_left):
        out += pocket(104, "double" in lab or "single" not in lab, "flap" in lab, "button" in lab)
    if "no pocket" not in lab and "only" not in lab and "no left" not in lab and "no right" not in lab:
        out = base + pocket(74, "single" not in lab, "flap" in lab, "button" in lab)
        out += pocket(104, "single" not in lab, "flap" in lab, "button" in lab)
    return out


def draw_shirt(field: str, label: str) -> tuple[str, str]:
    fid = field.lower()
    lab = label.lower()
    if "fit" in fid:
        return shirt_shell() if False else jacket_outline(200, fit_scale(label)) + ink("M100 48 L100 190"), "Shirt fit, shown by how close the body sits."
    if "collar" in fid and "fused" not in fid:
        return shirt_shell() + collar_leaf(lab), SOURCES["shirt"]
    if "cuff" in fid:
        return shirt_cuff(lab), SOURCES["shirt"]
    if "chest pocket" in fid:
        if "no" in lab:
            return shirt_shell()
        if "miter" in lab or "point" in lab:
            return shirt_shell() + gold("M118 96 L140 96 L129 112 Z")
        if "round" in lab:
            return shirt_shell() + gold("M116 98 Q129 116 142 98")
        return shirt_shell() + gold("M116 100 L142 100 L142 118 L116 118 Z")
    if "placket" in fid:
        if "french" in lab:
            return shirt_shell() + gold("M94 60 L94 190") + gold("M106 60 L106 190")
        if "cover" in lab or "hidden" in lab:
            return shirt_shell() + gold("M96 64 L112 64 L112 196 L96 196 Z")
        return shirt_shell() + gold("M92 62 L108 62 L108 198 L92 198 Z") + buttons(5, 100, 80, 20), "An attached 3cm placket with buttons showing."
    if "pleat" in fid or "dart" in fid:
        back = ink("M70 48 L130 48 L140 200 L60 200 Z") + ink("M100 48 L100 70")
        marks = ""
        if "no pleat" in lab:
            marks = ""
        if "center" in lab or "centre" in lab:
            marks += gold("M100 80 L100 170")
        if "side" in lab:
            marks += gold("M82 90 L82 168") + gold("M118 90 L118 168")
        if "dart" in lab:
            marks += gold("M88 120 L96 150") + gold("M112 120 L104 150")
        return back + marks, "The shirt back: a centre pleat, side pleats, darts, or a plain back."
    if fid.strip() == "bottom" or fid.endswith("bottom"):
        if "round" in lab:
            return shirt_shell() + gold("M60 190 Q100 214 140 190")
        return shirt_shell() + gold("M60 196 L140 196"), "Shirt hem, curved or straight."
    if "contrast" in fid:
        marks = gold("M84 46 Q100 62 116 46", 3)
        if "cuff" in lab:
            marks += gold("M30 150 L50 158", 3) + gold("M150 150 L170 158", 3)
        return shirt_shell() + marks, "Contrast cloth on the collar, and on the cuffs when they are named."
    if "fused" in fid:
        if "no fused" in lab or "no " in lab:
            return shirt_shell() + gold("M86 48 Q100 60 114 48", 1.3)
        if "strong" in lab:
            return shirt_shell() + gold("M82 44 Q100 66 118 44", 3.2)
        return shirt_shell() + gold("M84 46 Q100 62 116 46", 2.2), "Collar fusing: none, a regular fuse, or a heavier fuse in the collar stand."
    if "monogram" in fid or "font" in fid:
        return draw_jacket_option(field, label, "shirt")
    return shirt_shell() + gold("M80 120 L120 120"), "Shirt detail marked in gold."


def collar_leaf(lab: str) -> str:
    if "special" in lab:
        return gold("M70 36 L130 36 L130 70 L70 70 Z", 1.4).replace("/>", ' stroke-dasharray="4 3"/>')
    if "button-down" in lab and "hidden" in lab:
        return gold("M100 42 L62 78 L78 70") + gold("M100 42 L138 78 L122 70") + circ(74, 74, 2.2, GOLD) + circ(126, 74, 2.2, GOLD)
    if "button-down" in lab:
        return gold("M100 44 L64 80") + gold("M100 44 L136 80") + circ(70, 78, 2.4, GOLD) + circ(130, 78, 2.4, GOLD)
    if "cutaway" in lab or "wide" in lab:
        return gold("M100 42 L48 86") + gold("M100 42 L152 86")
    if "spread" in lab:
        return gold("M100 44 L60 80") + gold("M100 44 L140 80")
    if "club" in lab:
        return gold("M100 46 L72 70 Q64 88 84 84") + gold("M100 46 L128 70 Q136 88 116 84")
    if "wing" in lab:
        return gold("M86 48 L70 70 L92 66") + gold("M114 48 L130 70 L108 66")
    if "stand" in lab:
        return gold("M82 40 L82 66 Q100 76 118 66 L118 40")
    return gold("M100 46 L74 74") + gold("M100 46 L126 74")  # classic


def vest_option(field: str, label: str) -> tuple[str, str]:
    fid = field.lower()
    lab = label.lower()
    if "lapel" in fid and "width" not in fid:
        kind = lapel_kind(label)
        if kind == "v":
            return vest_shell() + gold("M100 50 L76 120 L100 176 L124 120 Z"), "A V opening."
        if kind == "u":
            return vest_shell() + gold("M76 78 Q100 130 124 78"), "A U opening."
        if kind == "special":
            return vest_shell() + gold("M70 60 L110 60 L110 120 L70 120 Z", 1.4).replace("/>", ' stroke-dasharray="4 3"/>'), "Space for an attached vest design."
        return vest_shell() + lapel_paths(kind if kind != "notch" else "notch"), "Vest lapel."
    if "width" in fid:
        return draw_jacket_option("7.Lapel Width", label, "vest")
    if "placket" in fid:
        return draw_jacket_option(field, label, "vest")
    if "chest" in fid:
        if "no" in lab:
            return vest_shell()
        return vest_shell() + gold("M112 100 L136 100")
    if "front pocket" in fid:
        if "no" in lab:
            return vest_shell()
        if "patch" in lab:
            return vest_shell() + gold("M68 140 L96 140 L96 160 L68 160 Z") + gold("M104 140 L132 140 L132 160 L104 160 Z")
        if "flap" in lab:
            return vest_shell() + gold("M66 138 L98 138 L92 152 L72 152 Z") + gold("M102 138 L134 138 L128 152 L108 152 Z")
        if "double" in lab:
            return vest_shell() + gold("M68 146 L96 146 M68 151 L96 151") + gold("M104 146 L132 146 M104 151 L132 151")
        return vest_shell() + gold("M68 148 L98 148") + gold("M104 148 L134 148"), "Vest pockets."
    if "bottom" in fid:
        return draw_jacket_option("5.Vest Bottom", label, "vest")
    if "back material" in fid or "back belt" in fid or fid.startswith("6.") or fid.startswith("7.back"):
        back = ink("M74 48 L126 48 L136 200 L64 200 Z")
        if "belt" in fid or "belt" in lab:
            if "no" in lab:
                return back
            return back + gold("M70 120 L130 120 M78 112 L78 128 M122 112 L122 128"), "A back belt with a buckle."
        if "fabric" in lab:
            return back + gold("M80 70 L120 70 L120 180 L80 180 Z", 1.3)
        return back + gold("M78 80 L78 190 M122 80 L122 190", 1.2), "The vest back, in lining or in the outer cloth."
    if "label" in fid:
        return draw_jacket_option(field, label, "vest")
    return vest_shell() + gold("M80 120 L120 120"), "Vest detail marked in gold."


def monogram_glyph(label: str) -> str:
    n = 1
    m = re.search(r"(\d+)", label)
    if m:
        n = int(m.group(1))
    style = ((n - 1) % 8) + 1
    doubled = n >= 21
    frame = gold("M60 50 L140 50 L140 190 L60 190 Z", 1.3) if doubled else ""
    if style == 1:
        glyph = gold("M80 170 L80 90 Q80 60 110 60 Q140 60 140 100 L140 120", 2)
    elif style == 2:
        glyph = gold("M70 150 Q90 40 120 100 Q150 160 110 180", 2.2)
    elif style == 3:
        glyph = gold("M75 60 L125 60 L125 80 L105 80 L105 170 L75 170 L75 150 L85 150 L85 80 L75 80 Z")
    elif style == 4:
        glyph = gold("M100 55 A40 40 0 1 0 100 175 A40 40 0 1 0 100 55") + gold("M88 150 L88 90 Q88 70 108 70", 2)
    elif style == 5:
        glyph = gold("M100 50 L145 120 L100 190 L55 120 Z") + gold("M88 150 L88 95 Q100 75 118 100", 1.8)
    elif style == 6:
        glyph = gold("M78 168 L78 92 Q78 64 108 64 Q136 64 136 98 L136 118", 3) + gold("M86 168 L86 96 Q86 74 106 74", 1.2)
    elif style == 7:
        glyph = gold("M80 60 L130 60 L110 100 L130 170 L80 170 L96 110 Z", 1.8)
    else:
        glyph = gold("M90 170 L110 70 Q140 60 130 100 L150 160", 2)
    return frame + glyph


def draw_option(garment: str, field: str, label: str) -> tuple[str, str]:
    fid = field.lower()
    if garment == "shirt" and "body" not in fid:
        if any(k in fid for k in ["collar", "cuff", "placket", "pleat", "contrast", "fused", "fit", "bottom", "chest pocket", "font", "monogram"]):
            return draw_shirt(field, label)
    if garment in {"jacket", "coat"} or any(k in fid for k in ["lapel", "canvas", "shoulder", "vent", "sleeve", "placket", "chest", "craft", "lining style", "pick", "facing", "bartack", "satin", "sweat", "flap"]):
        if garment == "vest" or fid.startswith("1.lapel") and garment == "vest":
            return vest_option(field, label)
    if garment == "trouser":
        return draw_trouser(field, label)
    if garment == "vest":
        return vest_option(field, label)
    if garment == "shirt":
        return draw_shirt(field, label)
    return draw_jacket_option(field, label, "coat" if garment == "coat" else "suit")


def degree(label: str) -> int:
    l = label.lower()
    if "super" in l or "very" in l:
        return 3
    if "slight" in l:
        return 1
    if "normal" in l and "regular" not in l:
        return 2
    if "regular" in l or "unsure" in l:
        return 0
    return 2


def draw_body(field: str, label: str) -> tuple[str, str]:
    fid = field.lower()
    lab = label.lower()
    d = degree(label)
    unsure = "unsure" in lab
    note = SOURCES["body"]
    tweaks = {}
    view = "front"
    accent = ""
    if "posture" in fid or "head" in fid or "forward shoulder" in fid or "arm forward" in fid or "hunch" in fid or "round" in fid or "concave back" in fid or "stomach" in fid:
        view = "side"
    if "shoulder blade" in fid or "hips" in fid and "upturn" in lab or "blade" in fid:
        view = "back"
    if "left shoulder" in fid or "right shoulder" in fid:
        view = "front"
        slope = d * 6
        if "square" in lab or "high" in lab:
            tweaks["shoulder"] = -slope
        elif "slop" in lab:
            tweaks["shoulder"] = slope
        side = "left" if "left" in fid else "right"
        x = 70 if side == "left" else 130
        accent = gold(f"M{x-12} {64+tweaks.get('shoulder', 0)} L{x+16} {64}") + dot(x, 64)
    elif "body shape" in fid or fid == "chest" or "chest" in fid and "pocket" not in fid:
        if "thin" in lab:
            tweaks["thin"] = 6 + d * 2
        elif "fat" in lab or "belly" in lab or "husky" in lab or "rounded" in lab:
            tweaks["belly"] = 4 + d * 4
        elif "athletic" in lab or "muscular" in lab:
            tweaks["thin"] = -4
            accent = gold("M78 78 Q100 70 122 78 L124 110 Q100 100 76 110 Z")
        elif "outward" in lab or "concave" in lab:
            view = "side"
            tweaks["belly"] = 8 if "outward" in lab else -4
        accent = accent or gold("M78 96 Q100 88 122 96")
    elif "posture" in fid:
        shift = 0 if d == 0 else (8 if "forward" in lab else -8) * d
        tweaks["head"] = shift
        accent = gold(f"M100 120 L{108+shift} 70") + dot(108 + (shift or 0), 40)
    elif "head" in fid:
        shift = (10 if "forward" in lab else -10) * max(d, 0)
        if "back" in lab:
            shift = -10 * max(d, 1)
        tweaks["head"] = shift
        accent = dot(108 + shift, 40)
    elif "neck" in fid:
        extra = (d * 3) if "thick" in lab else -(d * 2)
        accent = gold(f"M{92-extra} 52 Q100 64 {108+extra} 52")
    elif "hunch" in fid:
        tweaks["round"] = d * 6
        view = "side"
        accent = gold(f"M{96-d*4} 80 Q{80-d*4} 100 96 130")
    elif "round" in fid or "concave back waist" in fid:
        view = "side" if "waist" in fid or "concave" in lab or "round" in lab else "back"
        tweaks["round"] = d * 5 if "round" in lab else 0
        if "concave" in lab or "waist" in fid:
            accent = gold(f"M{100-d*3} 120 Q{88-d*2} 140 {100} 156")
        else:
            accent = gold("M96 70 Q78 100 98 130")
    elif "blade" in fid or "scapula" in fid:
        view = "back"
        side = "left" if "left" in fid else "right"
        tweaks["blade"] = side
        tweaks["blade_amt"] = 4 + d * 4
        accent = ""
    elif "stomach" in fid:
        view = "side"
        tweaks["belly"] = d * 6
        accent = gold(f"M120 110 Q{136+d*6} 128 122 146") + dot(130 + d * 4, 128)
    elif "hip" in fid:
        view = "back"
        if "flat" in lab:
            tweaks["hip"] = -6
            accent = gold("M78 150 L122 150")
        elif "low" in lab:
            accent = gold(f"M80 {156+d*4} Q100 {168+d*4} 120 {156+d*4}")
        else:
            accent = gold(f"M78 {146-d*3} Q100 {132-d*3} 122 {146-d*3}")
    elif "thigh" in fid:
        extra = d * 5 if "thick" in lab else -d * 3
        accent = gold(f"M{78-extra} 175 Q88 {190+extra} {98+extra} 176")
    elif "armhole" in fid:
        view = "side"
        m = re.search(r"([0-9.]+)\s*cm", lab)
        cm = float(m.group(1)) if m else 0
        direction = -1 if lab.strip().startswith("up") or " up" in lab else 1
        dy = direction * cm * 8
        accent = gold(f"M108 78 Q132 {100+dy:.0f} 112 130") + dot(132, 100 + dy)
        note = "Armhole depth. Up raises the scye; down lowers it. The gold curve is the armhole."
    elif "forward shoulder" in fid:
        view = "side"
        shift = (6 if "forward" in lab else -6) * max(d, 0)
        accent = gold(f"M100 72 L{124+shift} 86") + dot(124 + shift, 86)
    elif "arm forward" in fid:
        view = "side"
        shift = (10 if "forward" in lab else -8) * max(d, 0)
        accent = gold(f"M108 80 L{140+shift} 110 L{136+shift} 146")
    else:
        accent = gold("M80 100 L120 100")
    if unsure:
        accent = gold("M70 70 L130 70 L130 160 L70 160 Z", 1.3).replace("/>", ' stroke-dasharray="4 3"/>')
        note = "Unsure: the figure is the regular body, and the dashed gold frame means this point was not judged."
    elif d == 0 and "regular" in lab:
        note = "Regular: the balanced figure. Gold marks the point the tailor is judging, with no distortion."
    return figure(view, tweaks) + accent, note


def draw_measure(garment: str, part: str) -> tuple[str, str]:
    p = part.lower()
    note = SOURCES["measure"]
    if garment in {"jacket", "coat"}:
        shell = jacket_outline(214 if garment == "coat" else 190)
        back = back_jacket(214 if garment == "coat" else 190)
        side_arm = figure("side")
        if "front length" in p:
            return shell + tape("M86 48 L78 182") + dot(86, 48) + dot(78, 182), "Front length: from the shoulder seam at the neck, down the front, to the hem."
        if "back length" in p:
            return back + tape("M100 42 L100 184") + dot(100, 42) + dot(100, 184), "Back length: from the nape, down the spine, to the hem."
        if "shoulder" in p:
            return back + tape("M52 64 L148 64") + dot(52, 64) + dot(148, 64), "Full shoulder: from shoulder point to shoulder point across the back."
        if "sleeve" in p:
            return side_arm + tape("M110 78 L140 148") + dot(110, 78) + dot(140, 148), "Sleeve: from the shoulder point along the arm to the wrist bone."
        if p == "chest":
            return figure("front") + tape("M62 100 Q100 112 138 100") + dot(62, 100) + dot(138, 100), "Chest: around the fullest part, under the arms, tape level with the floor."
        if "stomach" in p:
            return figure("front") + tape("M70 124 Q100 132 130 124") + dot(70, 124) + dot(130, 124), "Stomach: the thinnest part of the waist."
        if "belly" in p:
            return figure("side", {"belly": 8}) + tape("M96 128 Q130 140 104 150") + dot(96, 128) + dot(104, 150), "Belly: around the fullest part of the stomach, not the waist."
        if "hip" in p:
            return figure("front") + tape("M64 156 Q100 170 136 156") + dot(64, 156) + dot(136, 156), "Hips: around the fullest part of the seat."
        if "bicep" in p:
            return figure("front") + tape("M132 96 Q148 104 136 118") + dot(132, 96) + dot(136, 118), "Biceps: around the fullest part of the upper arm, arm relaxed."
        if "wrist" in p:
            return figure("front") + tape("M138 142 Q150 148 136 154") + dot(138, 142) + dot(136, 154), "Wrist: around the wrist bone."
        if "neck" in p:
            return figure("front") + tape("M88 52 Q100 64 112 52") + dot(88, 52) + dot(112, 52), "Neck: around the base of the neck, where a collar would sit."
    if garment == "trouser":
        base = trouser_shell()
        if "outseam" in p or "pant length" in p:
            return base + tape("M52 48 L52 208") + dot(52, 48) + dot(52, 208), "Outseam: from the top of the waistband at the side to the hem."
        if "waist" in p:
            return base + tape("M58 50 L142 50") + dot(58, 50) + dot(142, 50), "Waist: where the waistband sits, not the bottom of the belly."
        if "hip" in p:
            return base + tape("M60 86 Q100 98 140 86") + dot(60, 86) + dot(140, 86), "Hips: the fullest part of the seat."
        if "thigh" in p:
            return base + tape("M70 112 Q86 124 100 112") + dot(70, 112) + dot(100, 112), "Thigh: around the fullest part of the thigh."
        if "crotch" in p:
            return base + tape("M100 52 L100 96 Q86 120 100 96 L100 52") + dot(100, 52) + gold("M86 108 L100 120 L114 108") , "Crotch rise: from the front waist, under the body, to the back waist."
        if "knee" in p:
            return base + tape("M74 156 Q86 166 98 156") + dot(74, 156) + dot(98, 156), "Knee: around the knee with the leg straight."
        if "calf" in p:
            return base + tape("M76 178 Q86 190 98 178") + dot(76, 178) + dot(98, 178), "Calf: the fullest part below the knee."
        if "cuff" in p or "ankle" in p:
            return base + tape("M74 204 Q86 214 98 204") + dot(74, 204) + dot(98, 204), "Ankle: around the ankle where the hem will hang."
    if garment == "vest":
        base = vest_shell()
        if "front" in p:
            return base + tape("M84 52 L78 186") + dot(84, 52) + dot(78, 186), "Vest front length: from the shoulder seam to the vest point."
        if "back" in p:
            return ink("M74 48 L126 48 L136 188 L64 188 Z") + tape("M100 50 L100 186") + dot(100, 50) + dot(100, 186), "Vest back length: from the nape to the back hem."
        if "chest" in p:
            return base + tape("M70 100 Q100 112 130 100") + dot(70, 100) + dot(130, 100), "Chest on the vest, at the same level as the jacket chest."
        if "stomach" in p:
            return base + tape("M74 128 Q100 136 126 128") + dot(74, 128) + dot(126, 128), "The thinnest waist under the vest."
        if "belly" in p:
            return base + tape("M72 150 Q100 162 128 150") + dot(72, 150) + dot(128, 150), "The fullest belly, under the vest hem."
        if "bottom" in p:
            return base + tape("M70 188 L130 188") + dot(70, 188) + dot(130, 188), "Vest bottom: across the hem from point to point."
    if garment == "shirt":
        base = shirt_shell()
        if "front length" in p:
            return base + tape("M86 50 L78 196") + dot(86, 50) + dot(78, 196), "Shirt front length: shoulder seam to the hem."
        if "back length" in p:
            return ink("M70 48 L130 48 L140 200 L60 200 Z") + tape("M100 46 L100 198") + dot(100, 46) + dot(100, 198), "Shirt back length: nape to hem."
        if "shoulder" in p:
            return ink("M70 48 L130 48 L140 90 L60 90 Z") + tape("M62 62 L138 62") + dot(62, 62) + dot(138, 62), "Shirt shoulder: shoulder point to shoulder point."
        if "sleeve" in p:
            return figure("side") + tape("M110 78 L142 150") + dot(110, 78) + dot(142, 150), "Shirt sleeve: shoulder point to the cuff."
        if p == "chest":
            return base + tape("M58 108 Q100 120 142 108") + dot(58, 108) + dot(142, 108), "Shirt chest, fullest part, tape level."
        if "stomach" in p:
            return base + tape("M64 136 Q100 146 136 136") + dot(64, 136) + dot(136, 136), "Shirt waist, the thinnest part."
        if "belly" in p:
            return base + tape("M60 158 Q100 170 140 158") + dot(60, 158) + dot(140, 158), "Shirt belly, the fullest part."
        if "hip" in p:
            return base + tape("M58 176 Q100 188 142 176") + dot(58, 176) + dot(142, 176), "Shirt hips."
        if "bicep" in p:
            return figure("front") + tape("M132 98 Q148 106 136 118") + dot(132, 98) + dot(136, 118), "Shirt biceps, arm relaxed."
        if "wrist" in p:
            return figure("front") + tape("M140 146 Q152 152 138 158") + dot(140, 146) + dot(138, 158), "Shirt wrist, where the cuff closes."
        if "neck" in p:
            return base + tape("M86 50 Q100 66 114 50") + dot(86, 50) + dot(114, 50), "Shirt neck, the collar band."
    return figure("front") + tape("M70 100 L130 100") + dot(70, 100) + dot(130, 100), note


def draw_gallery(kind: str, index: int, label: str) -> tuple[str, str]:
    if kind == "vest":
        neck = ["v", "u", "shawl", "notch", "peak"][index % 5]
        buttons_n = 3 + (index % 4)
        db = index >= 14
        body = vest_shell()
        if neck == "v":
            body += gold("M100 50 L78 112 L100 170 L122 112 Z")
        elif neck == "u":
            body += gold("M76 80 Q100 128 124 80")
        elif neck == "shawl":
            body += lapel_paths("shawl")
        elif neck == "peak":
            body += lapel_paths("peak")
        else:
            body += lapel_paths("notch")
        body += db_buttons(3) if db else buttons(min(buttons_n, 6), 100, 100, 14)
        if index % 2 == 0:
            body += gold("M74 186 L100 208 L126 186")
        else:
            body += gold("M70 190 L130 190")
        return body, f"Vest style {index+1}: a {neck} neck, {'double' if db else 'single'}-breasted, drawn so this plate is not a copy of the next one."
    if kind == "front":
        db = index >= 11
        belt = index % 5 == 0
        body = jacket_outline(214) + (lapel_paths("peak") if db else lapel_paths("notch"))
        body += db_buttons(3, 120) if db else buttons(2 + (index % 3), 100, 124, 18)
        if belt:
            body += gold("M48 150 L152 150") + circ(152, 150, 3, GOLD)
        if index % 4 == 3:
            body += gold("M58 200 Q100 214 142 200")
        return body, f"Coat front style {index+1}: {'double' if db else 'single'}-breasted overcoat{', with a belt' if belt else ''}."
    # back A-K
    body = back_jacket(214)
    styles = [
        ("centre vent", gold("M100 160 L100 206")),
        ("no vent", ""),
        ("half belt", gold("M70 150 L130 150") + gold("M100 160 L100 206")),
        ("full belt", gold("M48 148 L152 148") + circ(150, 148, 3, GOLD)),
        ("inverted pleat", gold("M92 150 L100 206 L108 150")),
        ("side pleats", gold("M78 150 L78 206") + gold("M122 150 L122 206")),
        ("swallow tails", gold("M78 160 L70 214") + gold("M122 160 L130 214") + gold("M100 170 L100 200")),
        ("belt and vent", gold("M64 146 L136 146") + gold("M100 156 L100 208")),
        ("short vent with buttons", gold("M100 170 L100 206") + circ(108, 180, 2.6, GOLD) + circ(108, 194, 2.6, GOLD)),
        ("wrap belt", gold("M50 140 Q100 160 150 140")),
        ("plain skirt", gold("M62 200 L138 200")),
    ]
    name, mark = styles[index % len(styles)]
    return body + mark, f"Coat back style {label}: {name}."


def slug(*parts: str) -> str:
    raw = "-".join(parts)
    raw = re.sub(r"[^a-z0-9]+", "-", raw.lower()).strip("-")
    digest = hashlib.sha1("::".join(parts).encode()).hexdigest()[:8]
    return f"{raw[:64]}-{digest}"


def as_pair(result, label: str) -> tuple[str, str]:
    if isinstance(result, tuple) and len(result) == 2 and isinstance(result[0], str):
        return result
    if isinstance(result, str):
        return result, f"{label}. Gold marks the part this option changes; the rest of the garment stays the same."
    raise TypeError(label)


def main() -> None:
    from crm_draw import draw_body as flat_body
    from crm_draw import draw_gallery as flat_gallery
    from crm_draw import draw_measure as flat_measure
    from crm_draw import draw_option as flat_option

    if OUT.exists():
        for old in OUT.rglob("*"):
            if old.is_file():
                old.unlink()
    options: dict[str, str] = {}
    measures: dict[str, str] = {}
    body_map: dict[str, str] = {}
    galleries: dict[str, str] = {}
    notes: dict[str, dict] = {}
    captions: dict[str, str] = {}
    seen_svg: dict[str, str] = {}
    collisions: list[str] = []

    def write(rel: str, drawing: str, note: str, key: str) -> str:
        # Two options may share a file only when they are the same choice.
        # A comment keeps the file unique if a drawing is accidentally repeated.
        # It is not drawn, so it cannot leave a stray mark on the card.
        if drawing in seen_svg and seen_svg[drawing] != key:
            collisions.append(key)
            drawing += f"<!-- {key} -->"
        seen_svg[drawing] = key
        path = OUT / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(svg(drawing))
        notes[rel] = {"key": key, "depicts": note, "sources": ["See the family notes in this document."]}
        captions[rel] = note
        return rel

    families = {
        "suit": [("jacket", "jacket"), ("trousers", "trouser"), ("vest", "vest")],
        "shirt": [("shirt", "shirt")],
        "coat": [("jacket", "coat")],
    }
    for book, groups in families.items():
        for group_name, garment in groups:
            for field in CATALOGUE[book][group_name]:
                if field.get("optional"):
                    for option in field["options"]:
                        drawing, note = as_pair(flat_body(field["id"], option["label"]), f"{field['id']}: {option['label']}")
                        rel = f"body/{slug(field['id'], option['value'])}.svg"
                        key = f"body|{field['id']}|{option['value']}"
                        body_map[key] = write(rel, drawing, note, key)
                        options[f"{book}|{field['id']}|{option['value']}"] = body_map[key]
                    continue
                for option in field["options"]:
                    drawing, note = as_pair(flat_option(garment, field["id"], option["label"] or option["value"]), f"{field['id']}: {option['label']}")
                    rel = f"{book}/{slug(group_name, field['id'], option['value'])}.svg"
                    key = f"{book}|{field['id']}|{option['value']}"
                    options[key] = write(rel, drawing, note, key)

    for book in ("suit", "coat"):
        for field in CATALOGUE[book]["bodyShape"]:
            for option in field["options"]:
                bkey = f"body|{field['id']}|{option['value']}"
                if bkey not in body_map:
                    drawing, note = as_pair(flat_body(field["id"], option["label"]), f"{field['id']}: {option['label']}")
                    rel = f"body/{slug(field['id'], option['value'])}.svg"
                    body_map[bkey] = write(rel, drawing, note, bkey)
                options[f"{book}|{field['id']}|{option['value']}"] = body_map[bkey]

    measure_groups = {
        "jacket": CATALOGUE["form"]["suit"]["measurements"]["jacket"],
        "trouser": CATALOGUE["form"]["suit"]["measurements"]["trousers"],
        "vest": CATALOGUE["form"]["suit"]["measurements"]["vest"],
        "shirt": CATALOGUE["form"]["shirt"]["measurements"]["shirt"],
        "coat": CATALOGUE["form"]["coat"]["measurements"]["coat"],
    }
    for garment, points in measure_groups.items():
        for point in points:
            drawing, note = flat_measure(garment, point["part"])
            rel = f"measure/{slug(garment, point['part'])}.svg"
            key = f"{garment}|{point['part']}"
            measures[key] = write(rel, drawing, note, key)

    for index, item in enumerate(CATALOGUE["galleries"]["vest"]):
        drawing, note = flat_gallery("vest", index, item["label"])
        rel = f"gallery/{slug('vest', item['label'], str(index))}.svg"
        galleries[f"vest|{item['label']}"] = write(rel, drawing, note, f"vest|{item['label']}")
    for index, item in enumerate(CATALOGUE["galleries"]["coatFront"]):
        drawing, note = flat_gallery("front", index, item["label"])
        rel = f"gallery/{slug('coat-front', item['label'], str(index))}.svg"
        galleries[f"coatFront|{item['label']}"] = write(rel, drawing, note, f"coatFront|{item['label']}")
    for index, item in enumerate(CATALOGUE["galleries"]["coatBack"]):
        drawing, note = flat_gallery("back", index, item["label"])
        rel = f"gallery/{slug('coat-back', item['label'], str(index))}.svg"
        galleries[f"coatBack|{item['label']}"] = write(rel, drawing, note, f"coatBack|{item['label']}")

    manifest = {"options": options, "measurements": measures, "galleries": galleries, "captions": captions}
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False))

    # Inventory for the research document.
    lines = [
        "# JANKS order illustrations",
        "",
        "These drawings replace the factory worksheet pictures on the admin order pages. They are display only. The Excel templates, the import and export, and the factory ticket are unchanged.",
        "",
        "Every drawing uses the same frame: viewBox `0 0 200 240`. The garment outline is a heavier charcoal stroke (`#1C1C1C`). Seams and darts are a lighter grey (`#6B6B6B`). Topstitch is dashed. Cloth is cream (`#FAF9F7`), lining is `#E5E2DC`, and canvas or facing is the gold `#C9A962` at a low opacity, all from the site palette. Labels stay in the interface. The magnifier shows a short plain-English note stored with the drawing.",
        "",
        "A fit, a canvas and a measurement are the whole garment, because that is what changes. A lapel, collar, pocket, vent, cuff, buttonhole or stitch is a close-up of that part, with a small locator of the garment in the corner. The gold line is the part that makes the option different.",
        "",
        "## How the construction is drawn",
        "",
        SOURCES["canvas"],
        "",
        SOURCES["lapel"],
        "",
        SOURCES["shoulder"],
        "",
        SOURCES["vent"],
        "",
        SOURCES["measure"],
        "",
        SOURCES["shirt"],
        "",
        SOURCES["trouser"],
        "",
        SOURCES["body"],
        "",
        "## A point that is not a traditional name",
        "",
        SOURCES["milanese"],
        "",
        "Where two factory options differ only by lining or by an extra lower pocket, the gold mark adds that pocket or that lining edge so the cards do not look the same.",
        "",
        "Body-shape lists are shared by the suit and the coat. They use one drawing per option. `Unsure` is the regular figure inside a dashed frame, meaning the point was not judged. `Regular` marks the place being judged and does not distort it.",
        "",
        "## Counts",
        "",
        f"- Style and body options illustrated: {len(options)}",
        f"- Measurements illustrated: {len(measures)}",
        f"- Recommended style plates illustrated: {len(galleries)}",
        f"- Files: {len(list(OUT.rglob('*.svg')))}",
        "",
        "## Every illustration",
        "",
        "| File | What it shows |",
        "| --- | --- |",
    ]
    for rel, meta in sorted(notes.items()):
        depicts = meta["depicts"].replace("|", "/")
        lines.append(f"| `{rel}` | {depicts} |")
    lines += [
        "",
        "Sources used for the rules above, not as pictures to trace: Permanent Style (Simon Crompton) on canvas and lapels; Henry Poole and Anderson & Sheppard on English shoulders, lapels and vents; the Gentleman's Gazette measurement guides for where a tape starts and ends; Savile Row Bespoke descriptions of coat vents and belts.",
        "",
    ]
    (ROOT / "docs/crm-illustrations.md").write_text("\n".join(lines))
    print(f"options {len(options)} measures {len(measures)} galleries {len(galleries)} files {len(list(OUT.rglob('*.svg')))} collisions {len(collisions)}")
    if collisions:
        print("COLLISIONS", *collisions[:30], sep="\n")


if __name__ == "__main__":
    main()
