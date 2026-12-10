"""Fashion technical flats for the JANKS order illustrations.

One viewBox (0 0 200 240). Charcoal cloth, gold only for the detail
that changes. Sleeves run to the wrist. A jacket shows its lapel,
roll line, buttoning point, pockets, darts and hem quarters.
"""
from __future__ import annotations

INK = "#1C1C1C"
GOLD = "#C9A962"

# Half-widths from the centre. Waist suppression is what makes the fits differ.
FIT = {
    "tight": {"sh": 50, "chest": 34, "waist": 18, "hip": 24, "sleeve": 16},
    "slim": {"sh": 52, "chest": 38, "waist": 26, "hip": 30, "sleeve": 18},
    "regular": {"sh": 54, "chest": 42, "waist": 34, "hip": 38, "sleeve": 20},
    "loose": {"sh": 56, "chest": 50, "waist": 48, "hip": 50, "sleeve": 24},
    "fitted": {"sh": 51, "chest": 36, "waist": 22, "hip": 27, "sleeve": 17},
}


def ink(d: str, sw: float = 1.6) -> str:
    return f'<path d="{d}" stroke="{INK}" stroke-width="{sw}" fill="none"/>'


def gold(d: str, sw: float = 2.15) -> str:
    return f'<path d="{d}" stroke="{GOLD}" stroke-width="{sw}" fill="none"/>'


def stroke(d: str, color: str, sw: float = 1.6) -> str:
    return f'<path d="{d}" stroke="{color}" stroke-width="{sw}" fill="none"/>'


def circ(x: float, y: float, r: float = 3.1, color: str = INK) -> str:
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="none" stroke="{color}" stroke-width="1.5"/>'


def dot(x: float, y: float, r: float = 3.1) -> str:
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{GOLD}" stroke="{INK}" stroke-width="0.6"/>'


def L(w: float) -> float:
    return 100 - w


def R(w: float) -> float:
    return 100 + w


def fit_name(label: str) -> str:
    lab = label.lower()
    if "tight" in lab:
        return "tight"
    if "slim" in lab or lab.strip() == "fit" or lab.startswith("fit "):
        return "slim"
    if "loose" in lab:
        return "loose"
    return "regular"


def _lapel_geometry(kind: str, sy: float, button_y: float) -> list[str]:
    """Real gorge geometry. Notch steps down. Peak points up. Shawl is one curve."""
    if kind == "peak":
        return [
            f"M86 {sy+2:.0f} L72 {sy-12:.0f} L96 {button_y-8:.0f}",
            f"M114 {sy+2:.0f} L128 {sy-12:.0f} L104 {button_y-8:.0f}",
            f"M90 {sy+6:.0f} Q96 {sy+18:.0f} 98 {button_y-6:.0f}",
            f"M110 {sy+6:.0f} Q104 {sy+18:.0f} 102 {button_y-6:.0f}",
        ]
    if kind == "peak-straight":
        return [
            f"M86 {sy+4:.0f} L68 {sy-2:.0f} L97 {button_y-6:.0f}",
            f"M114 {sy+4:.0f} L132 {sy-2:.0f} L103 {button_y-6:.0f}",
            f"M92 {sy+8:.0f} L98 {button_y-6:.0f}",
            f"M108 {sy+8:.0f} L102 {button_y-6:.0f}",
        ]
    if kind == "peak-wide":
        return [
            f"M88 {sy+2:.0f} L58 {sy-16:.0f} L94 {button_y-4:.0f}",
            f"M112 {sy+2:.0f} L142 {sy-16:.0f} L106 {button_y-4:.0f}",
            f"M92 {sy+8:.0f} Q98 {sy+22:.0f} 99 {button_y-4:.0f}",
            f"M108 {sy+8:.0f} Q102 {sy+22:.0f} 101 {button_y-4:.0f}",
        ]
    if kind == "half-peak":
        return [
            f"M86 {sy+4:.0f} L74 {sy-4:.0f} L96 {button_y-8:.0f}",
            f"M114 {sy+4:.0f} L126 {sy-4:.0f} L104 {button_y-8:.0f}",
            f"M90 {sy+8:.0f} Q97 {sy+16:.0f} 98 {button_y-8:.0f}",
            f"M110 {sy+8:.0f} Q103 {sy+16:.0f} 102 {button_y-8:.0f}",
        ]
    if kind in {"shawl", "shawl-wide", "shawl-narrow"}:
        out = 78 if kind == "shawl-narrow" else 64 if kind == "shawl-wide" else 72
        return [
            f"M100 {sy-2:.0f} Q{out} {sy+18:.0f} 94 {button_y:.0f}",
            f"M100 {sy-2:.0f} Q{200-out} {sy+18:.0f} 106 {button_y:.0f}",
            f"M100 {sy+4:.0f} Q{out+10} {sy+24:.0f} 97 {button_y:.0f}",
            f"M100 {sy+4:.0f} Q{190-out} {sy+24:.0f} 103 {button_y:.0f}",
        ]
    if kind == "stand":
        return [
            f"M84 {sy+6:.0f} L84 {sy-14:.0f} L116 {sy-14:.0f} L116 {sy+6:.0f}",
            f"M100 {sy-14:.0f} L100 {sy+8:.0f}",
        ]
    if kind == "stand-round":
        return [
            f"M86 {sy+4:.0f} L86 {sy-8:.0f} Q100 {sy-22:.0f} 114 {sy-8:.0f} L114 {sy+4:.0f}",
            f"M100 {sy-16:.0f} L100 {sy+6:.0f}",
        ]
    if kind == "spread":
        return [
            f"M100 {sy:.0f} L68 {sy+28:.0f} L92 {sy+22:.0f}",
            f"M100 {sy:.0f} L132 {sy+28:.0f} L108 {sy+22:.0f}",
            f"M92 {sy+6:.0f} L100 {sy+18:.0f} L108 {sy+6:.0f}",
        ]
    if kind == "cuban":
        return [
            f"M100 {sy+2:.0f} L70 {sy+36:.0f} L88 {sy+30:.0f} L100 {sy+16:.0f} L112 {sy+30:.0f} L130 {sy+36:.0f} Z",
        ]
    if kind == "trench":
        return [
            f"M78 {sy+6:.0f} L52 {sy+28:.0f} L70 {sy+40:.0f} L100 {sy+18:.0f} L130 {sy+40:.0f} L148 {sy+28:.0f} L122 {sy+6:.0f}",
        ]
    if kind == "turndown":
        return [
            f"M100 {sy:.0f} L74 {sy+32:.0f} L100 {sy+22:.0f} L126 {sy+32:.0f} Z",
        ]
    if kind == "classic":
        return [
            f"M88 {sy+6:.0f} L70 {sy+16:.0f} L96 {button_y-6:.0f}",
            f"M112 {sy+6:.0f} L130 {sy+16:.0f} L104 {button_y-6:.0f}",
            f"M92 {sy+10:.0f} Q98 {sy+20:.0f} 99 {button_y-6:.0f}",
            f"M108 {sy+10:.0f} Q102 {sy+20:.0f} 101 {button_y-6:.0f}",
        ]
    if kind == "v":
        return [f"M100 {sy+8:.0f} L76 {sy+70:.0f} L100 {button_y+48:.0f} L124 {sy+70:.0f} Z"]
    if kind == "u":
        return [f"M74 {sy+28:.0f} Q100 {sy+78:.0f} 126 {sy+28:.0f}"]
    # notch: collar end, gorge sloping out, step down to the lapel point, edge to the button
    return [
        f"M88 {sy+2:.0f} L78 {sy+12:.0f} L70 {sy+22:.0f} L96 {button_y:.0f}",
        f"M112 {sy+2:.0f} L122 {sy+12:.0f} L130 {sy+22:.0f} L104 {button_y:.0f}",
        f"M86 {sy+6:.0f} L78 {sy+14:.0f}",
        f"M114 {sy+6:.0f} L122 {sy+14:.0f}",
        f"M92 {sy+10:.0f} Q98 {sy+28:.0f} 99 {button_y:.0f}",
        f"M108 {sy+10:.0f} Q102 {sy+28:.0f} 101 {button_y:.0f}",
    ]


def cloth(d: str, sw: float = 2.35) -> str:
    return f'<path d="{d}" fill="#FAF9F7" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>'


def seam(d: str) -> str:
    return f'<path d="{d}" fill="none" stroke="#6B6B6B" stroke-width="1"/>'


def stitch(d: str) -> str:
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="0.85" stroke-dasharray="2.2 1.8"/>'


def jacket_outline(hem: float = 208, scale: float = 1.0, shoulder: float = 0, fit: str = "regular", lapel: str | None = "notch", lapel_color: str | None = None) -> str:
    """Single-breasted jacket flat. scale is accepted so older callers still work; fit wins."""
    if scale <= 0.88:
        fit = "tight"
    elif scale <= 0.94:
        fit = "slim"
    elif scale >= 1.08:
        fit = "loose"
    f = FIT[fit]
    sh, ch, wa, hi, sl = f["sh"], f["chest"], f["waist"], f["hip"], f["sleeve"]
    sy = 46 + shoulder
    uy = 84
    wy = 126
    hy = 164
    cuff = 176
    parts: list[str] = []

    def sleeve(sign: int) -> str:
        # sign -1 is image left
        outer = 100 + sign * (sh + sl)
        inner = 100 + sign * (sh - 4)
        shoulder = 100 + sign * sh
        armhole = 100 + sign * ch
        return (
            f"M{shoulder:.1f} {sy:.1f} "
            f"C{shoulder + sign * 6:.1f} {sy+18:.1f} {outer + sign * 2:.1f} {uy+16:.1f} {outer:.1f} {cuff-14:.1f} "
            f"L{outer - sign * 14:.1f} {cuff:.1f} "
            f"L{inner:.1f} {cuff-8:.1f} "
            f"C{inner - sign * 2:.1f} {uy+24:.1f} {armhole + sign * 2:.1f} {uy+6:.1f} {armhole:.1f} {uy:.1f}"
        )

    body = (
        f"M{L(sh):.1f} {sy:.1f} "
        f"L{L(26):.1f} {sy-10:.1f} Q100 {sy-18:.1f} {R(26):.1f} {sy-10:.1f} "
        f"L{R(sh):.1f} {sy:.1f} "
        f"{sleeve(1)[sleeve(1).index('C'):]} "
        f"L{R(wa):.1f} {wy:.1f} "
        f"C{R(wa+1):.1f} {hy-8:.1f} {R(hi):.1f} {hy:.1f} {R(hi):.1f} {hem-18:.1f} "
        f"Q{R(hi-6):.1f} {hem:.1f} {R(16):.1f} {hem-12:.1f} "
        f"Q{R(10):.1f} {hem-22:.1f} {R(8):.1f} {wy+16:.1f} "
        f"L{R(6):.1f} {uy+28:.1f} "
        f"L{L(6):.1f} {uy+28:.1f} "
        f"L{L(8):.1f} {wy+16:.1f} "
        f"Q{L(10):.1f} {hem-22:.1f} {L(16):.1f} {hem-12:.1f} "
        f"Q{L(hi-6):.1f} {hem:.1f} {L(hi):.1f} {hem-18:.1f} "
        f"C{L(hi):.1f} {hy:.1f} {L(wa+1):.1f} {hy-8:.1f} {L(wa):.1f} {wy:.1f} "
        f"L{L(ch):.1f} {uy:.1f} "
        f"{sleeve(-1)[2:]}"
    )
    # The sleeve() for the left side is appended in reverse by construction above and is fragile.
    # Draw sleeves as their own closed shapes so the set-in sleeve is unmistakable.
    parts.append(cloth(
        f"M{L(sh):.1f} {sy:.1f} "
        f"Q{L(26):.1f} {sy+6:.1f} 100 {sy+2:.1f} "
        f"Q{R(26):.1f} {sy+6:.1f} {R(sh):.1f} {sy:.1f} "
        f"C{R(ch+2):.1f} {uy-6:.1f} {R(ch):.1f} {uy:.1f} {R(ch):.1f} {uy+2:.1f} "
        f"L{R(wa):.1f} {wy:.1f} "
        f"C{R(hi-2):.1f} {hy:.1f} {R(hi):.1f} {hy+8:.1f} {R(hi-1):.1f} {hem-14:.1f} "
        f"Q{R(12):.1f} {hem+4:.1f} {R(8):.1f} {hem-16:.1f} "
        f"L{R(7):.1f} {wy+8:.1f} "
        f"L{L(7):.1f} {wy+8:.1f} "
        f"L{L(8):.1f} {hem-16:.1f} "
        f"Q{L(12):.1f} {hem+4:.1f} {L(hi-1):.1f} {hem-14:.1f} "
        f"C{L(hi):.1f} {hy+8:.1f} {L(hi-2):.1f} {hy:.1f} {L(wa):.1f} {wy:.1f} "
        f"L{L(ch):.1f} {uy+2:.1f} "
        f"C{L(ch):.1f} {uy:.1f} {L(ch+2):.1f} {uy-6:.1f} {L(sh):.1f} {sy:.1f} Z"
    ))
    parts.append(_sleeve(L(sh), sy, L(ch), uy, L(sh + sl), cuff_y=174))
    parts.append(_sleeve(R(sh), sy, R(ch), uy, R(sh + sl), cuff_y=174, flip=True))

    # Darts and centre front sit lighter than the garment outline.
    button_y = wy - 8
    parts.append(seam(f"M100 {button_y+16:.0f} L100 {hem-20:.0f}"))
    parts.append(seam(f"M{L(max(wa-6, 10)):.0f} {uy+16:.0f} L{L(max(wa-2, 12)):.0f} {hy-6:.0f}"))
    parts.append(seam(f"M{R(max(wa-6, 10)):.0f} {uy+16:.0f} L{R(max(wa-2, 12)):.0f} {hy-6:.0f}"))

    # Chest welt and hip flaps, sitting on the fronts.
    if True:
        parts.append(ink(f"M{R(10):.0f} {uy+14:.0f} L{R(28):.0f} {uy+14:.0f}"))
        for side in (L, R):
            x0 = side(wa - 4)
            x1 = side(8) if side is L else side(wa - 16)
            # normalise so x0 < x1
            a, b = sorted((side(4), side(max(wa - 8, 16))))
            yf = hy - 4
            parts.append(
                f'<path d="M{a:.0f} {yf:.0f} L{b:.0f} {yf:.0f} L{b-2:.0f} {yf+12:.0f} L{a+2:.0f} {yf+12:.0f} Z" fill="{GOLD}" fill-opacity="0.16" stroke="{INK}" stroke-width="1.4"/>'
            )
            parts.append(stitch(f"M{a+3:.0f} {yf+3:.0f} L{b-4:.0f} {yf+3:.0f}"))

    # Buttons. Charcoal, because they belong to the base jacket. Option drawers add gold when the count is the subject.
    parts.append(circ(100, button_y - 6, 3.3))
    parts.append(circ(100, button_y + 14, 3.3))

    color = lapel_color or INK
    if lapel:
        sw = 2.15 if color == GOLD else 1.6
        for d in _lapel_geometry(lapel, sy, button_y):
            parts.append(stroke(d, color, sw))
    # Collar band so the neck is not a t-shirt crew.
    parts.append(ink(f"M{L(18):.0f} {sy-6:.0f} Q100 {sy+8:.0f} {R(18):.0f} {sy-6:.0f}"))
    return "".join(parts)


def _sleeve(sx: float, sy: float, ax: float, ay: float, ox: float, cuff_y: float = 174, flip: bool = False) -> str:
    """Set-in sleeve from shoulder point to a wrist cuff with four buttons."""
    direction = 1 if ox > sx else -1
    cuff_outer = ox
    cuff_inner = ox - direction * 16
    d = (
        f"M{sx:.1f} {sy:.1f} "
        f"C{sx + direction * 4:.1f} {sy+22:.1f} {cuff_outer + direction * 2:.1f} {(sy+cuff_y)/2:.1f} {cuff_outer:.1f} {cuff_y-12:.1f} "
        f"L{cuff_outer - direction * 2:.1f} {cuff_y:.1f} "
        f"L{cuff_inner:.1f} {cuff_y-6:.1f} "
        f"C{cuff_inner + direction * 4:.1f} {(ay+cuff_y)/2:.1f} {ax:.1f} {ay+8:.1f} {ax:.1f} {ay:.1f} "
        f"C{(ax+sx)/2:.1f} {sy+10:.1f} {sx:.1f} {sy+4:.1f} {sx:.1f} {sy:.1f} Z"
    )
    placket = stitch(
        f"M{cuff_outer - direction * 5:.1f} {cuff_y-40:.1f} L{cuff_outer - direction * 5:.1f} {cuff_y-4:.1f}"
    )
    buttons = ""
    for i in range(4):
        by = cuff_y - 34 - i * 8
        bx = cuff_outer - direction * 8
        buttons += circ(bx, by, 2.1)
        buttons += seam(f"M{bx - direction * 7:.1f} {by:.1f} L{bx - 1.5 * direction:.1f} {by:.1f}")
    return cloth(d) + placket + buttons


def lapel_paths(kind: str, scale: float = 1.0) -> str:
    del scale
    button_y = 118
    sy = 46
    return "".join(gold(d) for d in _lapel_geometry(kind, sy, button_y))


def trouser_shell() -> str:
    """Waistband, fly, slant pockets, crease and plain hem."""
    return "".join([
        ink("M62 36 L138 36 L142 52 L128 52 L126 214 L106 214 L102 78 L98 78 L94 214 L74 214 L72 52 L58 52 Z"),
        ink("M62 36 L62 52 M138 36 L138 52"),  # waistband
        ink("M100 52 L100 92"),  # fly
        ink("M78 54 L96 86"),  # side pocket
        ink("M122 54 L104 86"),
        ink("M88 92 L88 208"),  # crease
        ink("M112 92 L112 208"),
        circ(96, 58, 1.8),  # waist button
    ])


def vest_shell() -> str:
    """V front, five-button stance as the base, welt pockets. Back adjuster is a separate view."""
    return "".join([
        ink("M100 40 L74 58 L58 176 L86 196 L100 208 L114 196 L142 176 L126 58 Z"),
        ink("M100 48 L82 96 L100 168"),
        ink("M100 48 L118 96 L100 168"),
        "".join(circ(100, 78 + i * 16, 2.8) for i in range(5)),
        ink("M70 132 L92 132 L90 142 L72 142 Z"),
        ink("M108 132 L130 132 L128 142 L110 142 Z"),
    ])


def vest_back() -> str:
    return "".join([
        ink("M70 48 L130 48 L140 188 L60 188 Z"),
        ink("M78 118 L122 118"),
        circ(122, 118, 2.6),
        ink("M70 118 L78 112 M70 118 L78 124"),
    ])


def shirt_shell(fit: str = "regular") -> str:
    f = FIT[fit]
    ch, wa = f["chest"] + 4, f["waist"] + 6
    return "".join([
        ink(
            f"M{L(f['sh']):.0f} 58 "
            f"L{L(24):.0f} 46 Q100 58 {R(24):.0f} 46 "
            f"L{R(f['sh']):.0f} 58 "
            f"L{R(ch):.0f} 96 L{R(wa):.0f} 140 L{R(ch-2):.0f} 210 "
            f"L{L(ch-2):.0f} 210 L{L(wa):.0f} 140 L{L(ch):.0f} 96 Z"
        ),
        _sleeve(L(f["sh"]), 58, L(ch), 96, L(f["sh"] + f["sleeve"] - 4), 168),
        _sleeve(R(f["sh"]), 58, R(ch), 96, R(f["sh"] + f["sleeve"] - 4), 168, flip=True),
        ink("M100 52 L100 210"),
        ink(f"M{L(16):.0f} 50 Q100 66 {R(16):.0f} 50"),
        "".join(circ(100, 78 + i * 22, 2.2) for i in range(5)),
    ])


def back_jacket(hem: float = 208, fit: str = "regular") -> str:
    f = FIT[fit]
    sh, ch, wa, hi = f["sh"], f["chest"], f["waist"], f["hip"]
    sy, uy, wy = 46, 84, 126
    body = ink(
        f"M{L(sh):.0f} {sy:.0f} Q100 {sy-12:.0f} {R(sh):.0f} {sy:.0f} "
        f"C{R(ch):.0f} {uy:.0f} {R(ch):.0f} {uy+4:.0f} {R(wa):.0f} {wy:.0f} "
        f"L{R(hi):.0f} {hem-12:.0f} L{L(hi):.0f} {hem-12:.0f} "
        f"L{L(wa):.0f} {wy:.0f} C{L(ch):.0f} {uy+4:.0f} {L(ch):.0f} {uy:.0f} {L(sh):.0f} {sy:.0f} Z"
    )
    neck = ink(f"M{L(14):.0f} {sy-4:.0f} Q100 {sy+6:.0f} {R(14):.0f} {sy-4:.0f}")
    seam = ink(f"M100 {sy+2:.0f} L100 {hem-28:.0f}")
    sleeves = _sleeve(L(sh), sy, L(ch), uy, L(sh + f["sleeve"]), 174) + _sleeve(R(sh), sy, R(ch), uy, R(sh + f["sleeve"]), 174, True)
    return body + neck + seam + sleeves


def figure(view: str = "front", tweaks: dict | None = None) -> str:
    """One proportioned figure, about seven heads, filling the card. Same body for every measurement."""
    t = tweaks or {}
    shoulder = t.get("shoulder", 0)
    belly = t.get("belly", 0)
    head_x = t.get("head", 0)
    round_back = t.get("round", 0)
    thin = t.get("thin", 0)
    w = 1 - thin * 0.04
    parts: list[str] = []
    if view == "side":
        hx = 108 + head_x
        parts.append(f'<circle cx="{hx:.0f}" cy="32" r="13" stroke="{INK}" stroke-width="1.6" fill="none"/>')
        parts.append(ink(f"M{hx-2:.0f} 45 L{hx-4:.0f} 58"))
        back_x = 92 - round_back
        front_x = 118 + belly
        parts.append(ink(
            f"M{hx-4:.0f} 58 "
            f"C{back_x:.0f} 70 {back_x-4:.0f} 100 {96-round_back:.0f} 128 "
            f"L{94-round_back*0.4:.0f} 214 "
            f"M{hx:.0f} 58 "
            f"C{front_x:.0f} 78 {front_x+8:.0f} 108 {112+belly:.0f} 132 "
            f"L{108+belly*0.3:.0f} 214"
        ))
        parts.append(ink(f"M{hx:.0f} 66 C{hx+8:.0f} 90 {hx+22:.0f} 110 {hx+18:.0f} 150"))
        parts.append(ink(f"M{100-round_back:.0f} 128 L96 214 M{112+belly:.0f} 132 L110 214"))
    elif view == "back":
        parts.append('<circle cx="100" cy="30" r="13" stroke="#1C1C1C" stroke-width="1.6" fill="none"/>')
        sy = 56 + shoulder
        sw = 42 * w
        parts.append(ink(
            f"M100 43 L100 52 "
            f"M{100-sw:.0f} {sy:.0f} Q100 {sy-8:.0f} {100+sw:.0f} {sy:.0f} "
            f"L{100+sw-4:.0f} 86 L{100+(28-thin)*w:.0f} 112 "
            f"L{100+34*w+t.get('hip', 0):.0f} 140 "
            f"L{100+18*w:.0f} 222 "
            f"L{100+8*w:.0f} 222 L{100+10*w:.0f} 150 "
            f"L{100-10*w:.0f} 150 L{100-8*w:.0f} 222 L{100-18*w:.0f} 222 "
            f"L{100-34*w:.0f} 140 L{100-(28-thin)*w:.0f} 112 "
            f"L{100-sw+4:.0f} 86 Z"
        ))
        parts.append(ink("M100 58 L100 138"))
        if t.get("blade"):
            bx = 78 if t["blade"] == "left" else 122
            amt = t.get("blade_amt", 6)
            parts.append(gold(f"M{bx-10:.0f} 96 Q{bx:.0f} {88-amt:.0f} {bx+10:.0f} 102"))
    else:
        sy = 56 + shoulder
        sw = 44 * w
        chest = (36 + belly) * w
        waist = (28 + belly * 0.3) * w
        hip = (34 + t.get("hip", 0) * 0.2) * w
        hx = 100 + head_x
        parts.append(f'<circle cx="{hx:.0f}" cy="30" r="13" stroke="{INK}" stroke-width="1.6" fill="none"/>')
        parts.append(ink(f"M{hx:.0f} 43 L100 54"))
        parts.append(ink(
            f"M{100-sw:.0f} {sy:.0f} Q100 {sy-10:.0f} {100+sw:.0f} {sy:.0f} "
            f"C{100+sw+4:.0f} 72 {100+chest+6:.0f} 84 {100+chest:.0f} 96 "
            f"L{100+waist:.0f} 118 "
            f"L{100+hip:.0f} 142 "
            f"L{100+16*w:.0f} 224 "
            f"L{100+6*w:.0f} 224 L{100+8*w:.0f} 156 "
            f"L{100-8*w:.0f} 156 L{100-6*w:.0f} 224 L{100-16*w:.0f} 224 "
            f"L{100-hip:.0f} 142 L{100-waist:.0f} 118 "
            f"C{100-chest-6:.0f} 84 {100-sw-4:.0f} 72 {100-sw:.0f} {sy:.0f} Z"
        ))
        # Arms to the wrist, not the elbow.
        parts.append(ink(
            f"M{100-sw:.0f} {sy+2:.0f} Q{100-sw-14:.0f} 90 {100-sw-18:.0f} 118 "
            f"L{100-sw-12:.0f} 156"
        ))
        parts.append(ink(
            f"M{100+sw:.0f} {sy+2:.0f} Q{100+sw+14:.0f} 90 {100+sw+18:.0f} 118 "
            f"L{100+sw+12:.0f} 156"
        ))
    return "".join(parts)


def canvas_piece(bottom: float, layers: int) -> str:
    shape = f"M70 78 L64 96 L66 {bottom:.0f} L98 {bottom:.0f} L96 108 L86 78 Z"
    gap = 8 if layers <= 1 else 5 if layers == 2 else 3.5
    lines = []
    y = 82
    while y < bottom:
        lines.append(f'<path d="M68 {y:.0f} L96 {y+8:.0f}" stroke="{GOLD}" stroke-width="0.7"/>')
        y += gap
    inner = "".join(lines)
    return (
        f'<clipPath id="cv"><path d="{shape}"/></clipPath>'
        f'<g clip-path="url(#cv)">{inner}</g>'
        + gold(shape, 1.5)
    )


def fused_dots(y0: float, y1: float) -> str:
    parts = []
    y = y0
    while y < y1:
        x = 68
        while x < 98:
            parts.append(f'<circle cx="{x}" cy="{y:.0f}" r="0.85" fill="{GOLD}" stroke="none"/>')
            x += 5
        y += 5
    return "".join(parts)
