"""Generate Radxa-style Top/Bottom PCB component placement maps (placement.svg)."""
from __future__ import annotations

import math
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape

SVG_NS = 'http://www.w3.org/2000/svg'
ALLOWED_LAYERS = ('Edge.Cuts', 'F.Fab', 'F.SilkS', 'B.Fab', 'B.SilkS')
STRIP_TOP_LEVEL = frozenset({'segment', 'arc', 'via', 'zone'})
GRAPHIC_TAGS = frozenset({'fp_line', 'fp_rect', 'fp_poly', 'fp_circle', 'fp_arc'})
BOARD_GRAPHIC_TAGS = frozenset({'gr_line', 'gr_rect', 'gr_poly', 'gr_circle', 'gr_arc', 'gr_curve', 'gr_text', 'gr_text_box'})
TOKEN_RE = re.compile(r'"(?:\\.|[^"\\])*"|[()]|[^\s()]+')
PATH_NUM_RE = re.compile(r'[-+]?(?:\d+\.\d+|\d+|\.\d+)(?:[eE][-+]?\d+)?')
BOARD_TITLES = {
    'antenna': 'Antenna',
    'cam': 'Cam',
    'cam1-flex': 'Cam1 Flex',
    'cam23-flex': 'Cam23 Flex',
    'gnss': 'GNSS',
    'harness-box': 'Harness Box',
    'harness-j533': 'Harness J533',
    'harness-tester': 'Harness Tester',
    'hat': 'HAT',
    'lte': 'LTE',
    'usb-c': 'USB-C',
    'v1-main': 'V1 Main',
}


class Quoted(str):
    """String token originally quoted in a KiCad S-expression."""


def parse_sexpr(source: str) -> list:
    stack: list[list] = [[]]
    for token in TOKEN_RE.findall(source):
        if token == '(':
            node: list = []
            stack[-1].append(node)
            stack.append(node)
        elif token == ')':
            if len(stack) == 1:
                raise ValueError('Unexpected closing parenthesis in KiCad S-expression')
            stack.pop()
        elif token.startswith('"'):
            inner = token[1:-1].replace('\\"', '"').replace('\\\\', '\\').replace('\\n', '\n')
            stack[-1].append(Quoted(inner))
        else:
            stack[-1].append(token)
    if len(stack) != 1 or not stack[0]:
        raise ValueError('Incomplete KiCad S-expression')
    return stack[0][0]


def dump_sexpr(node) -> str:
    if isinstance(node, list):
        return '(' + ' '.join(dump_sexpr(child) for child in node) + ')'
    if isinstance(node, Quoted):
        escaped = str(node).replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n')
        return f'"{escaped}"'
    return str(node)


def child(node: list, tag: str) -> list | None:
    for item in node[1:]:
        if isinstance(item, list) and item and item[0] == tag:
            return item
    return None


def children(node: list, tag: str) -> list[list]:
    return [item for item in node[1:] if isinstance(item, list) and item and item[0] == tag]


def layer_of(node: list) -> str | None:
    found = child(node, 'layer')
    return str(found[1]) if found and len(found) > 1 else None


def footprint_ref(fp: list) -> str:
    for prop in children(fp, 'property'):
        if len(prop) >= 3 and str(prop[1]) == 'Reference':
            return str(prop[2]).strip()
    for text in children(fp, 'fp_text'):
        if len(text) >= 3 and str(text[1]) == 'reference':
            return str(text[2]).strip()
    return ''


def footprint_value(fp: list) -> str:
    for prop in children(fp, 'property'):
        if len(prop) >= 3 and str(prop[1]) == 'Value':
            return str(prop[2]).strip()
    for text in children(fp, 'fp_text'):
        if len(text) >= 3 and str(text[1]) == 'value':
            return str(text[2]).strip()
    return ''


def footprint_is_dnp(fp: list) -> bool:
    attr = child(fp, 'attr')
    if attr and any(str(item) == 'dnp' for item in attr[1:]):
        return True
    for prop in children(fp, 'property'):
        if len(prop) >= 2 and str(prop[1]).lower() == 'dnp':
            return True
    return False


def footprint_pose(fp: list) -> tuple[float, float, float]:
    at = child(fp, 'at')
    if not at or len(at) < 3:
        return 0.0, 0.0, 0.0
    x, y = float(at[1]), float(at[2])
    rot = float(at[3]) if len(at) > 3 else 0.0
    return x, y, rot


def to_board(fx: float, fy: float, rot_deg: float, lx: float, ly: float) -> tuple[float, float]:
    rad = math.radians(rot_deg)
    c, s = math.cos(rad), math.sin(rad)
    return fx + lx * c + ly * s, fy - lx * s + ly * c


def graphic_local_points(node: list) -> list[tuple[float, float]]:
    tag = str(node[0])
    pts: list[tuple[float, float]] = []
    if tag in ('fp_line', 'fp_rect', 'fp_arc'):
        for key in ('start', 'mid', 'end'):
            pt = child(node, key)
            if pt and len(pt) >= 3:
                pts.append((float(pt[1]), float(pt[2])))
    elif tag == 'fp_circle':
        center = child(node, 'center')
        end = child(node, 'end')
        if center and end and len(center) >= 3 and len(end) >= 3:
            cx, cy = float(center[1]), float(center[2])
            r = math.hypot(float(end[1]) - cx, float(end[2]) - cy)
            pts.extend([(cx - r, cy - r), (cx + r, cy + r)])
    elif tag == 'fp_poly':
        pts_node = child(node, 'pts')
        if pts_node:
            for xy in children(pts_node, 'xy'):
                if len(xy) >= 3:
                    pts.append((float(xy[1]), float(xy[2])))
    return pts


def pad_local_points(pad: list, fp_rot: float) -> list[tuple[float, float]]:
    at = child(pad, 'at')
    size = child(pad, 'size')
    if not at or len(at) < 3:
        return []
    px, py = float(at[1]), float(at[2])
    if size and len(size) >= 3:
        sw, sh = float(size[1]) / 2.0, float(size[2]) / 2.0
    else:
        drill = child(pad, 'drill')
        d = _drill_dims(drill)[0] if drill else 0.5
        sw = sh = d / 2.0
    pad_abs_rot = float(at[3]) if len(at) > 3 else fp_rot
    rel_rot = pad_abs_rot - fp_rot
    rad = math.radians(rel_rot)
    c, s = math.cos(rad), math.sin(rad)
    out = []
    for dx in (-sw, sw):
        for dy in (-sh, sh):
            out.append((px + dx * c + dy * s, py - dx * s + dy * c))
    return out


def _drill_dims(drill: list | None) -> tuple[float, float, bool]:
    if not drill or len(drill) < 2:
        return 0.0, 0.0, False
    if str(drill[1]) == 'oval' and len(drill) >= 4:
        return float(drill[2]), float(drill[3]), True
    try:
        d = float(drill[1])
        return d, d, False
    except ValueError:
        return 0.0, 0.0, False


def points_bbox(pts: list[tuple[float, float]]) -> tuple[float, float, float, float] | None:
    if not pts:
        return None
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def _inset_rect(box: tuple[float, float, float, float]) -> tuple[float, float, float, float]:
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    inset = min(0.14, 0.14 * min(w, h))
    if w - 2 * inset < 0.2 or h - 2 * inset < 0.2:
        return box
    return x0 + inset, y0 + inset, x1 - inset, y1 - inset


def _box_area(box: tuple[float, float, float, float] | None) -> float:
    if not box:
        return 0.0
    return max(0.0, box[2] - box[0]) * max(0.0, box[3] - box[1])


def _is_simple_box_graphics(graphics: list[list]) -> bool:
    if not graphics:
        return False
    if len(graphics) == 1 and str(graphics[0][0]) == 'fp_rect':
        return True
    if len(graphics) == 4 and all(str(g[0]) == 'fp_line' for g in graphics):
        return True
    return False


def _fab_needs_outline(fab_graphics: list[list], crtyd_graphics: list[list]) -> bool:
    if not fab_graphics:
        return True
    if not crtyd_graphics:
        return False
    # BGA ball arrays or pin-1 dots without a body perimeter need the courtyard outline.
    non_circle = [g for g in fab_graphics if str(g[0]) != 'fp_circle']
    if not non_circle:
        return True
    has_closed = any(str(g[0]) in ('fp_rect', 'fp_poly') for g in non_circle)
    if not has_closed and len(non_circle) < 3:
        return True
    fab_box = points_bbox([pt for g in fab_graphics for pt in graphic_local_points(g)])
    crt_box = points_bbox([pt for g in crtyd_graphics for pt in graphic_local_points(g)])
    if _box_area(crt_box) > 0 and _box_area(fab_box) < 0.45 * _box_area(crt_box):
        return True
    return False


def _make_fp_rect(box: tuple[float, float, float, float], layer: str, width: float = 0.1) -> list:
    x0, y0, x1, y1 = box
    return [
        'fp_rect',
        ['start', f'{x0:.4f}', f'{y0:.4f}'],
        ['end', f'{x1:.4f}', f'{y1:.4f}'],
        ['stroke', ['width', f'{width:.3f}'], ['type', 'solid']],
        ['fill', 'no'],
        ['layer', Quoted(layer)],
    ]


def _copy_graphic_to_layer(graphic: list, layer: str) -> list:
    copied = []
    for item in graphic:
        if isinstance(item, list) and item and item[0] == 'layer':
            copied.append(['layer', Quoted(layer)])
        elif isinstance(item, list) and item and item[0] == 'uuid':
            continue
        elif isinstance(item, list):
            copied.append(_copy_graphic_to_layer(item, layer))
        else:
            copied.append(item)
    return copied


def _keep_user_silk_text(item: list, side: str, ref: str, value: str) -> bool:
    if str(item[0]) != 'fp_text' or len(item) < 3 or str(item[1]) != 'user':
        return False
    if layer_of(item) != f'{side}.SilkS':
        return False
    if any(isinstance(sub, list) and sub and sub[0] == 'hide' and (len(sub) == 1 or str(sub[1]) == 'yes') for sub in item[1:]):
        return False
    if any(str(sub) == 'hide' for sub in item[1:] if not isinstance(sub, list)):
        return False
    txt = str(item[2]).strip()
    if not txt or '${REFERENCE}' in txt or '${VALUE}' in txt or txt in (ref, value):
        return False
    return True


def _is_display_ref(ref: str) -> bool:
    if not ref:
        return False
    upper = ref.upper()
    if upper in {'REF**', 'G***', 'LOGO', 'FID', 'FID1', 'FID2', 'FID3'}:
        return False
    if upper.startswith(('REF*', 'G*', 'LOGO')):
        return False
    return True


def extract_and_sanitize(tree: list) -> tuple[list, list[dict], list[dict]]:
    """Return (sanitized_tree_without_copper, components, mechanical_holes)."""
    all_refs = {
        footprint_ref(node)
        for node in tree[1:]
        if isinstance(node, list) and node and str(node[0]) in ('footprint', 'module')
    } - {''}

    sanitized = [tree[0]]
    components: list[dict] = []
    holes: list[dict] = []

    for node in tree[1:]:
        if not isinstance(node, list) or not node:
            sanitized.append(node)
            continue
        tag = str(node[0])
        # Strict zero-copper rule: never emit tracks, arcs, vias, or copper zones.
        if tag in STRIP_TOP_LEVEL:
            continue
        if tag in BOARD_GRAPHIC_TAGS:
            lyr = layer_of(node)
            if lyr not in ALLOWED_LAYERS:
                continue
            # Drop board-level Fab texts that duplicate footprint reference designators.
            if tag in ('gr_text', 'gr_text_box') and lyr in ('F.Fab', 'B.Fab') and len(node) > 1 and str(node[1]).strip() in all_refs:
                continue
            sanitized.append(node)
            continue
        if tag not in ('footprint', 'module'):
            sanitized.append(node)
            continue

        fp_layer = layer_of(node) or 'F.Cu'
        side = 'B' if fp_layer.startswith('B.') else 'F'
        fab_layer = f'{side}.Fab'
        crtyd_layer = f'{side}.CrtYd'
        silk_layer = f'{side}.SilkS'
        fx, fy, frot = footprint_pose(node)
        ref = footprint_ref(node)
        value = footprint_value(node)
        dnp = footprint_is_dnp(node)

        fab_graphics: list[list] = []
        crtyd_graphics: list[list] = []
        silk_graphics: list[list] = []
        cmts_circles: list[list] = []
        pads: list[list] = []

        new_fp = [node[0]]
        for item in node[1:]:
            if not isinstance(item, list) or not item:
                new_fp.append(item)
                continue
            itag = str(item[0])
            if itag == 'pad':
                pads.append(item)
                # Extract ONLY mechanical drill holes (no copper pads).
                pad_type = str(item[2]) if len(item) > 2 else ''
                drill = child(item, 'drill')
                if drill and pad_type in ('thru_hole', 'np_thru_hole'):
                    dw, dh, is_oval = _drill_dims(drill)
                    if dw > 0 and dh > 0:
                        pat = child(item, 'at')
                        lx = float(pat[1]) if pat and len(pat) > 1 else 0.0
                        ly = float(pat[2]) if pat and len(pat) > 2 else 0.0
                        pad_rot = float(pat[3]) if pat and len(pat) > 3 else frot
                        bx, by = to_board(fx, fy, frot, lx, ly)
                        holes.append(dict(
                            x=bx, y=by, w=dw, h=dh, rot=pad_rot,
                            oval=is_oval, npth=(pad_type == 'np_thru_hole'),
                        ))
                continue
            if itag == 'property':
                continue
            if itag == 'fp_text':
                if _keep_user_silk_text(item, side, ref, value):
                    new_fp.append(item)
                continue
            if itag in GRAPHIC_TAGS:
                glyr = layer_of(item)
                if glyr == fab_layer:
                    fab_graphics.append(item)
                    new_fp.append(item)
                elif glyr == silk_layer:
                    silk_graphics.append(item)
                    new_fp.append(item)
                elif glyr == crtyd_layer:
                    crtyd_graphics.append(item)
                elif glyr == 'Cmts.User' and itag == 'fp_circle':
                    cmts_circles.append(item)
                # Drop any graphic on *.Cu, *.Mask, *.Paste, etc.
                continue
            if itag in ('zone', 'model'):
                continue
            new_fp.append(item)

        # Synthesize/augment clean Fab body outline when EasyEDA/JLC footprints omit
        # a full Fab perimeter (e.g., BGA ball-only Fab, single-line Fab, or CrtYd-only).
        synth_local_box: tuple[float, float, float, float] | None = None
        need_outline = _fab_needs_outline(fab_graphics, crtyd_graphics)
        if need_outline:
            if crtyd_graphics:
                cpts = [pt for g in crtyd_graphics for pt in graphic_local_points(g)]
                cbox = points_bbox(cpts)
                if cbox and _is_simple_box_graphics(crtyd_graphics):
                    synth_local_box = _inset_rect(cbox)
                    new_fp.append(_make_fp_rect(synth_local_box, fab_layer))
                else:
                    for g in crtyd_graphics:
                        new_fp.append(_copy_graphic_to_layer(g, fab_layer))
                    synth_local_box = cbox
                for c in cmts_circles:
                    new_fp.append(_copy_graphic_to_layer(c, fab_layer))
            elif not fab_graphics:
                smd_pads = [p for p in pads if len(p) > 2 and str(p[2]) == 'smd']
                if smd_pads:
                    ppts = [pt for p in smd_pads for pt in pad_local_points(p, frot)]
                    pbox = points_bbox(ppts)
                    if pbox:
                        synth_local_box = pbox
                        new_fp.append(_make_fp_rect(pbox, fab_layer))

        sanitized.append(new_fp)

        if not _is_display_ref(ref):
            continue

        # Compute component bounding box in board coordinates for reference label sizing.
        local_pts: list[tuple[float, float]] = []
        if synth_local_box is not None:
            x0, y0, x1, y1 = synth_local_box
            local_pts = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        elif fab_graphics:
            local_pts = [pt for g in fab_graphics for pt in graphic_local_points(g)]
        elif crtyd_graphics:
            local_pts = [pt for g in crtyd_graphics for pt in graphic_local_points(g)]
        elif silk_graphics:
            local_pts = [pt for g in silk_graphics for pt in graphic_local_points(g)]
        if not local_pts and pads:
            local_pts = [pt for p in pads for pt in pad_local_points(p, frot)]

        if local_pts:
            board_pts = [to_board(fx, fy, frot, lx, ly) for lx, ly in local_pts]
            bbox = points_bbox(board_pts)
        else:
            bbox = (fx - 0.5, fy - 0.5, fx + 0.5, fy + 0.5)
        assert bbox is not None
        components.append(dict(
            ref=ref, side=side, x=fx, y=fy, rot=frot, dnp=dnp, bbox=bbox,
        ))

    return sanitized, components, holes


def _svg_layer_bounds(svg_path: Path) -> tuple[float, float, float, float] | None:
    if not svg_path.exists():
        return None
    root = ET.fromstring(svg_path.read_text(encoding='utf-8'))
    xs: list[float] = []
    ys: list[float] = []
    for elem in root.iter():
        tag = elem.tag.split('}')[-1]
        if tag == 'path':
            d = elem.attrib.get('d', '')
            # Parse M/L/A/H/V coordinates conservatively (A has 7 params: rx ry rot large sweep x y).
            tokens = re.findall(r'[MLHVZACSQTmlhvzacsqt]|[-+]?(?:\d+\.\d+|\d+|\.\d+)(?:[eE][-+]?\d+)?', d)
            i = 0
            cmd = ''
            cx = cy = 0.0
            while i < len(tokens):
                tok = tokens[i]
                if tok.isalpha():
                    cmd = tok
                    i += 1
                    continue
                if cmd in ('M', 'L', 'T') and i + 1 < len(tokens):
                    cx, cy = float(tokens[i]), float(tokens[i + 1])
                    xs.append(cx); ys.append(cy)
                    i += 2
                elif cmd == 'A' and i + 6 < len(tokens):
                    cx, cy = float(tokens[i + 5]), float(tokens[i + 6])
                    xs.append(cx); ys.append(cy)
                    i += 7
                elif cmd == 'H':
                    cx = float(tokens[i]); xs.append(cx); i += 1
                elif cmd == 'V':
                    cy = float(tokens[i]); ys.append(cy); i += 1
                elif cmd == 'C' and i + 5 < len(tokens):
                    for k in (0, 2, 4):
                        xs.append(float(tokens[i + k])); ys.append(float(tokens[i + k + 1]))
                    cx, cy = float(tokens[i + 4]), float(tokens[i + 5])
                    i += 6
                elif cmd == 'Q' and i + 3 < len(tokens):
                    for k in (0, 2):
                        xs.append(float(tokens[i + k])); ys.append(float(tokens[i + k + 1]))
                    cx, cy = float(tokens[i + 2]), float(tokens[i + 3])
                    i += 4
                else:
                    i += 1
        elif tag == 'circle':
            cx = float(elem.attrib['cx']); cy = float(elem.attrib['cy']); r = float(elem.attrib['r'])
            xs.extend([cx - r, cx + r]); ys.extend([cy - r, cy + r])
        elif tag == 'rect':
            x = float(elem.attrib['x']); y = float(elem.attrib['y'])
            w = float(elem.attrib['width']); h = float(elem.attrib['height'])
            xs.extend([x, x + w]); ys.extend([y, y + h])
        elif tag in ('polyline', 'polygon'):
            nums = [float(n) for n in PATH_NUM_RE.findall(elem.attrib.get('points', ''))]
            xs.extend(nums[0::2]); ys.extend(nums[1::2])
    if not xs:
        return None
    return min(xs), min(ys), max(xs), max(ys)


def _merge_boxes(boxes: list[tuple[float, float, float, float] | None]) -> tuple[float, float, float, float]:
    valid = [b for b in boxes if b is not None]
    if not valid:
        raise ValueError('No geometry found on PCB layers')
    return (
        min(b[0] for b in valid),
        min(b[1] for b in valid),
        max(b[2] for b in valid),
        max(b[3] for b in valid),
    )


def _style_is_filled(style: str, inherited: bool) -> bool:
    if not style:
        return inherited
    if 'fill:none' in style:
        return False
    if 'fill:#' in style and 'stroke:none' in style:
        return True
    if 'stroke:#' in style:
        return False
    return inherited


def _extract_svg_elements(svg_path: Path, *, stroke_color: str, fill_color: str, stroke_width: float, allow_fill: bool = True) -> str:
    """Extract plotted vector primitives from a kicad-cli single-layer SVG and restyle them."""
    if not svg_path.exists():
        return ''
    ET.register_namespace('', SVG_NS)
    root = ET.fromstring(svg_path.read_text(encoding='utf-8'))
    fragments: list[str] = []

    def clean_tag(elem: ET.Element) -> str:
        return elem.tag.split('}')[-1]

    def serialize(elem: ET.Element, filled_context: bool) -> str:
        tag = clean_tag(elem)
        if tag in ('title', 'desc', 'text', 'metadata', 'defs'):
            return ''
        style = elem.attrib.get('style', '')
        is_filled = allow_fill and _style_is_filled(style, filled_context)
        if tag == 'g':
            return ''.join(serialize(ch, is_filled) for ch in elem)
        if tag not in ('path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse'):
            return ''
        attrs = []
        for k, v in elem.attrib.items():
            if k in ('style', 'stroke', 'fill', 'stroke-width', 'stroke-opacity', 'fill-opacity'):
                continue
            if '}' in k:
                continue
            val = ' '.join(v.split()) if k == 'd' else v
            attrs.append(f'{k}="{escape(val)}"')
        if is_filled:
            attrs.append(f'fill="{fill_color}" stroke="none"')
        else:
            attrs.append(f'fill="none" stroke="{stroke_color}" stroke-width="{stroke_width:.3f}"')
        return f'<{tag} ' + ' '.join(attrs) + '/>'

    for child_elem in root:
        part = serialize(child_elem, False)
        if part:
            fragments.append(part)
    return '\n'.join(fragments)


def _render_holes(holes: list[dict]) -> str:
    lines: list[str] = []
    for h in holes:
        large = h['npth'] or max(h['w'], h['h']) >= 1.4
        stroke = '#1d3b72' if large else '#64748b'
        fill = '#f1f5f9' if large else '#ffffff'
        sw = 0.16 if large else 0.09
        if h['oval']:
            w, ht = h['w'], h['h']
            rx = min(w, ht) / 2.0
            tf = f'translate({h["x"]:.4f} {h["y"]:.4f})'
            if abs(h['rot']) > 1e-4:
                tf += f' rotate({-h["rot"]:.2f})'
            lines.append(
                f'<rect x="{-w / 2:.4f}" y="{-ht / 2:.4f}" width="{w:.4f}" height="{ht:.4f}" '
                f'rx="{rx:.4f}" transform="{tf}" fill="{fill}" stroke="{stroke}" stroke-width="{sw:.3f}"/>'
            )
        else:
            r = h['w'] / 2.0
            lines.append(
                f'<circle cx="{h["x"]:.4f}" cy="{h["y"]:.4f}" r="{r:.4f}" '
                f'fill="{fill}" stroke="{stroke}" stroke-width="{sw:.3f}"/>'
            )
    return '\n'.join(lines)


def _label_rect(cx: float, cy: float, ref: str, fs: float, vertical: bool, pad: float = 0.06) -> tuple[float, float, float, float]:
    tw = 0.60 * len(ref) * fs
    th = 0.92 * fs
    if vertical:
        w, h = th, tw
    else:
        w, h = tw, th
    return cx - w / 2 - pad, cy - h / 2 - pad, cx + w / 2 + pad, cy + h / 2 + pad


def _overlaps(a: tuple[float, float, float, float], b: tuple[float, float, float, float]) -> float:
    ox = min(a[2], b[2]) - max(a[0], b[0])
    if ox <= 0:
        return 0.0
    oy = min(a[3], b[3]) - max(a[1], b[1])
    if oy <= 0:
        return 0.0
    return ox * oy


def place_labels(
    components: list[dict],
    *,
    side: str,
    view_box: tuple[float, float, float, float],
    mirror: bool,
) -> list[dict]:
    """Compute crisp, non-overlapping SVG label placements for one side of the PCB."""
    vx0, vy0, vx1, vy1 = view_box
    board_diag = math.hypot(vx1 - vx0, vy1 - vy0)
    min_fs = 0.36
    max_fs = min(3.2, max(1.6, board_diag * 0.036))

    side_comps = [c for c in components if c['side'] == side]
    prepared = []
    for comp in side_comps:
        bx0, by0, bx1, by1 = comp['bbox']
        if mirror:
            lx0, lx1 = vx1 - bx1, vx1 - bx0
        else:
            lx0, lx1 = bx0 - vx0, bx1 - vx0
        ly0, ly1 = by0 - vy0, by1 - vy0
        w, h = max(0.2, lx1 - lx0), max(0.2, ly1 - ly0)
        cx, cy = (lx0 + lx1) / 2.0, (ly0 + ly1) / 2.0
        vertical = h > w * 1.25 and len(comp['ref']) >= 2
        long_dim, short_dim = (h, w) if vertical else (w, h)
        fs_len = (long_dim * 0.88) / (0.60 * max(len(comp['ref']), 1.35))
        fs_short = short_dim * 0.72
        fs = max(min_fs, min(max_fs, min(fs_len, fs_short)))
        prepared.append(dict(
            ref=comp['ref'],
            dnp=comp['dnp'],
            cx=cx, cy=cy,
            w=w, h=h,
            area=w * h,
            vertical=vertical,
            fs=fs,
        ))

    # Place smaller components first so dense passives claim their exact bodies cleanly.
    prepared.sort(key=lambda item: (item['area'], item['ref']))
    placed_boxes: list[tuple[float, float, float, float]] = []
    results: list[dict] = []

    vw, vh = vx1 - vx0, vy1 - vy0
    for item in prepared:
        cx, cy = item['cx'], item['cy']
        fs = item['fs']
        vertical = item['vertical']
        ref = item['ref']

        rect = _label_rect(cx, cy, ref, fs, vertical)
        if any(_overlaps(rect, other) > 0 for other in placed_boxes):
            # 1) Try slightly smaller font right at center (and flipped orientation if near-square).
            best = (sum(_overlaps(rect, o) for o in placed_boxes), cx, cy, fs, vertical, rect)
            for try_vert in ([vertical, not vertical] if 0.7 <= item['w'] / item['h'] <= 1.45 else [vertical]):
                for scale in (0.90, 0.80, 0.72):
                    try_fs = max(0.32, fs * scale)
                    r = _label_rect(cx, cy, ref, try_fs, try_vert)
                    ov = sum(_overlaps(r, o) for o in placed_boxes)
                    if ov < best[0]:
                        best = (ov, cx, cy, try_fs, try_vert, r)
                    if ov == 0:
                        break
                if best[0] == 0:
                    break
            # 2) If still colliding, nudge gently in concentric rings around the component center.
            if best[0] > 0:
                use_fs = best[3]
                use_vert = best[4]
                for step in (0.35, 0.65, 1.0, 1.45, 2.0):
                    for dx, dy in (
                        (0, -step), (0, step), (step, 0), (-step, 0),
                        (step * 0.7, -step * 0.7), (-step * 0.7, -step * 0.7),
                        (step * 0.7, step * 0.7), (-step * 0.7, step * 0.7),
                    ):
                        tx, ty = cx + dx, cy + dy
                        if tx < -0.5 or tx > vw + 0.5 or ty < -0.5 or ty > vh + 0.5:
                            continue
                        r = _label_rect(tx, ty, ref, use_fs, use_vert)
                        ov = sum(_overlaps(r, o) for o in placed_boxes)
                        if ov < best[0]:
                            best = (ov, tx, ty, use_fs, use_vert, r)
                        if ov == 0:
                            break
                    if best[0] == 0:
                        break
            _, cx, cy, fs, vertical, rect = best

        placed_boxes.append(rect)
        results.append(dict(
            ref=ref, x=cx, y=cy, fs=fs, vertical=vertical, dnp=item['dnp'],
        ))

    return results


def _render_labels(labels: list[dict]) -> str:
    lines: list[str] = []
    for lbl in labels:
        color = '#8b4545' if lbl['dnp'] else '#c81e1e'
        halo = max(0.08, lbl['fs'] * 0.24)
        tf = f' transform="rotate(-90 {lbl["x"]:.4f} {lbl["y"]:.4f})"' if lbl['vertical'] else ''
        lines.append(
            f'<text x="{lbl["x"]:.4f}" y="{lbl["y"]:.4f}"{tf} '
            f'font-size="{lbl["fs"]:.3f}" fill="{color}" stroke="#ffffff" '
            f'stroke-width="{halo:.3f}" paint-order="stroke" stroke-linejoin="round">'
            f'{escape(lbl["ref"])}</text>'
        )
    return '\n'.join(lines)


def format_board_title(name: str, rev: str) -> str:
    base = BOARD_TITLES.get(name, name.replace('-', ' ').title())
    return f'Asius {base} · Rev {rev}'


def generate_placement_svg(board: Path, output: Path, *, name: str | None = None, rev: str | None = None) -> Path:
    """Export a clean Radxa-style Top/Bottom component placement map (no copper)."""
    board = Path(board).resolve()
    output = Path(output)
    raw = board.read_text(encoding='utf-8')
    tree = parse_sexpr(raw)

    if rev is None:
        tb = child(tree, 'title_block')
        rev_node = child(tb, 'rev') if tb else None
        rev = str(rev_node[1]) if rev_node and len(rev_node) > 1 else '?'
    if name is None:
        name = (board.parent.name if board.stem.startswith(board.parent.name + '-') else board.stem).removeprefix('v0-')

    sanitized_tree, components, holes = extract_and_sanitize(tree)

    with tempfile.TemporaryDirectory(prefix='asius-placement-') as temp:
        temp_dir = Path(temp)
        clean_pcb = temp_dir / (board.stem + '.kicad_pcb')
        clean_pcb.write_text(dump_sexpr(sanitized_tree) + '\n', encoding='utf-8')
        svg_dir = temp_dir / 'layers'
        svg_dir.mkdir()
        subprocess.run([
            'kicad-cli', 'pcb', 'export', 'svg',
            '--mode-multi',
            '--layers', ','.join(ALLOWED_LAYERS),
            '--page-size-mode', '1',
            '--exclude-drawing-sheet',
            '--drill-shape-opt', '0',
            '--black-and-white',
            '--output', str(svg_dir),
            str(clean_pcb),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)

        stem = clean_pcb.stem
        edge_svg = svg_dir / f'{stem}-Edge_Cuts.svg'
        f_fab_svg = svg_dir / f'{stem}-F_Fab.svg'
        b_fab_svg = svg_dir / f'{stem}-B_Fab.svg'
        f_silk_svg = svg_dir / f'{stem}-F_Silkscreen.svg'
        b_silk_svg = svg_dir / f'{stem}-B_Silkscreen.svg'

        edge_box = _svg_layer_bounds(edge_svg)
        layer_boxes = [
            edge_box,
            _svg_layer_bounds(f_fab_svg),
            _svg_layer_bounds(b_fab_svg),
            _svg_layer_bounds(f_silk_svg),
            _svg_layer_bounds(b_silk_svg),
        ]
        for c in components:
            layer_boxes.append(c['bbox'])
        for h in holes:
            r = max(h['w'], h['h']) / 2.0
            layer_boxes.append((h['x'] - r, h['y'] - r, h['x'] + r, h['y'] + r))

        vx0, vy0, vx1, vy1 = _merge_boxes(layer_boxes)
        vw, vh = vx1 - vx0, vy1 - vy0
        if edge_box:
            dim_w, dim_h = edge_box[2] - edge_box[0], edge_box[3] - edge_box[1]
        else:
            dim_w, dim_h = vw, vh

        # Extract cleanly re-styled SVG layers.
        edge_width = max(0.16, min(0.26, max(vw, vh) * 0.0036))
        fab_width = max(0.09, min(0.14, max(vw, vh) * 0.0020))
        silk_width = max(0.08, min(0.13, max(vw, vh) * 0.0018))

        edge_el = _extract_svg_elements(edge_svg, stroke_color='#1d3b72', fill_color='#1d3b72', stroke_width=edge_width, allow_fill=False)
        f_fab_el = _extract_svg_elements(f_fab_svg, stroke_color='#d6459a', fill_color='#d6459a', stroke_width=fab_width)
        b_fab_el = _extract_svg_elements(b_fab_svg, stroke_color='#0891b2', fill_color='#0891b2', stroke_width=fab_width)
        f_silk_el = _extract_svg_elements(f_silk_svg, stroke_color='#475569', fill_color='#475569', stroke_width=silk_width)
        b_silk_el = _extract_svg_elements(b_silk_svg, stroke_color='#475569', fill_color='#475569', stroke_width=silk_width)
        holes_el = _render_holes(holes)

        top_labels = place_labels(components, side='F', view_box=(vx0, vy0, vx1, vy1), mirror=False)
        bot_labels = place_labels(components, side='B', view_box=(vx0, vy0, vx1, vy1), mirror=True)
        top_labels_el = _render_labels(top_labels)
        bot_labels_el = _render_labels(bot_labels)

        title = format_board_title(name, rev)
        meta = f'Component Placement Map · {dim_w:.1f} × {dim_h:.1f} mm · {len(top_labels)} top / {len(bot_labels)} bottom'

        # Layout: Top (left) and Bottom mirrored (right) side by side.
        ref_size = max(vw, vh)
        outer_pad = max(2.4, ref_size * 0.05)
        inner_pad = max(1.6, ref_size * 0.032)
        gap = max(3.2, ref_size * 0.06)
        panel_label_h = max(2.4, ref_size * 0.048)
        footer_h = max(2.2, ref_size * 0.042)

        panel_w = vw + 2 * inner_pad
        panel_h = vh + 2 * inner_pad + panel_label_h
        total_w = 2 * outer_pad + 2 * panel_w + gap
        content_w = total_w - 2 * outer_pad

        header_h = max(3.6, ref_size * 0.072)
        title_fs = max(1.4, min(3.4, header_h * 0.50))
        sub_fs = max(0.9, min(2.0, header_h * 0.30))
        est_header_w = len(title) * title_fs * 0.58 + len(meta) * sub_fs * 0.53 + header_h * 0.8
        stacked_header = est_header_w > content_w * 0.96
        if stacked_header:
            title_fs = min(title_fs, (content_w * 0.94) / max(1.0, len(title) * 0.58))
            sub_fs = min(sub_fs, (content_w * 0.94) / max(1.0, len(meta) * 0.53))
            header_h = max(header_h * 1.45, title_fs * 1.55 + sub_fs * 1.65)

        total_h = outer_pad + header_h + panel_h + footer_h + outer_pad * 0.7

        px_per_mm = max(12.0, min(42.0, 2200.0 / total_w))
        px_w = round(total_w * px_per_mm)
        px_h = round(total_h * px_per_mm)

        top_panel_x = outer_pad
        bot_panel_x = outer_pad + panel_w + gap
        panel_y = outer_pad + header_h
        board_y = panel_y + panel_label_h + inner_pad

        panel_fs = max(1.0, min(2.4, panel_label_h * 0.56))
        panel_sub_fs = min(panel_fs * 0.72, (panel_w - 2 * inner_pad) * 0.60 / max(1.0, 30 * 0.52))
        footer_fs = max(0.75, min(1.6, footer_h * 0.45))
        card_r = max(0.8, ref_size * 0.015)
        card_sw = max(0.10, ref_size * 0.002)

        # Footer legend items (fit within content_w)
        legend_items = [
            ('#1d3b72', 'Board outline'),
            ('#d6459a', 'Top parts'),
            ('#0891b2', 'Bottom parts'),
            ('#475569', 'Silkscreen'),
            ('#c81e1e', 'Reference designators'),
        ]
        unit_legend_w = sum(0.85 + 0.45 + len(lbl) * 0.56 + 1.4 for _, lbl in legend_items) - 1.4
        if unit_legend_w * footer_fs > content_w * 0.98:
            footer_fs = (content_w * 0.98) / unit_legend_w
        legend_y = panel_y + panel_h + footer_h * 0.68
        swatch = footer_fs * 0.85
        legend_svg = []
        lx = outer_pad
        for color, label_txt in legend_items:
            legend_svg.append(
                f'<rect x="{lx:.3f}" y="{legend_y - swatch * 0.78:.3f}" width="{swatch:.3f}" height="{swatch:.3f}" '
                f'rx="{swatch * 0.18:.3f}" fill="{color}"/>'
            )
            lx += swatch + footer_fs * 0.45
            legend_svg.append(
                f'<text x="{lx:.3f}" y="{legend_y:.3f}" font-size="{footer_fs:.3f}" '
                f'fill="#475569" text-anchor="start" dominant-baseline="auto">{escape(label_txt)}</text>'
            )
            lx += len(label_txt) * footer_fs * 0.56 + footer_fs * 1.4

        if stacked_header:
            header_svg = (
                f'  <text class="title" x="{outer_pad:.4f}" y="{outer_pad + title_fs * 0.95:.4f}" font-size="{title_fs:.3f}">{escape(title)}</text>\n'
                f'  <text class="meta" x="{outer_pad:.4f}" y="{outer_pad + title_fs * 1.15 + sub_fs * 1.15:.4f}" font-size="{sub_fs:.3f}">{escape(meta)}</text>\n'
                f'  <line x1="{outer_pad:.4f}" y1="{outer_pad + header_h * 0.84:.4f}" x2="{total_w - outer_pad:.4f}" y2="{outer_pad + header_h * 0.84:.4f}" stroke="#e2e8f0" stroke-width="{card_sw:.3f}"/>'
            )
        else:
            header_svg = (
                f'  <text class="title" x="{outer_pad:.4f}" y="{outer_pad + header_h * 0.52:.4f}" font-size="{title_fs:.3f}">{escape(title)}</text>\n'
                f'  <text class="meta" x="{total_w - outer_pad:.4f}" y="{outer_pad + header_h * 0.52:.4f}" font-size="{sub_fs:.3f}" text-anchor="end">{escape(meta)}</text>\n'
                f'  <line x1="{outer_pad:.4f}" y1="{outer_pad + header_h * 0.78:.4f}" x2="{total_w - outer_pad:.4f}" y2="{outer_pad + header_h * 0.78:.4f}" stroke="#e2e8f0" stroke-width="{card_sw:.3f}"/>'
            )

        svg_doc = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="{SVG_NS}" version="1.1" width="{px_w}" height="{px_h}" viewBox="0 0 {total_w:.4f} {total_h:.4f}">
  <title>{escape(title)} — Component Placement Map</title>
  <desc>Generated from native KiCad PCB without copper layers. Top view on left, mirrored Bottom view on right.</desc>
  <style>
    text {{ font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }}
    .title {{ font-weight: 700; fill: #0f172a; }}
    .meta {{ font-weight: 500; fill: #475569; }}
    .side-label {{ font-weight: 700; fill: #1e293b; }}
    .side-sub {{ font-weight: 500; fill: #64748b; }}
    .refs text {{ font-weight: 700; text-anchor: middle; dominant-baseline: central; }}
    .pcb-layer {{ stroke-linecap: round; stroke-linejoin: round; }}
  </style>
  <rect x="0" y="0" width="{total_w:.4f}" height="{total_h:.4f}" fill="#ffffff"/>

{header_svg}

  <!-- Top panel -->
  <rect x="{top_panel_x:.4f}" y="{panel_y:.4f}" width="{panel_w:.4f}" height="{panel_h:.4f}" rx="{card_r:.3f}" fill="#fafbfd" stroke="#cbd5e1" stroke-width="{card_sw:.3f}"/>
  <text class="side-label" x="{top_panel_x + inner_pad:.4f}" y="{panel_y + panel_label_h * 0.72:.4f}" font-size="{panel_fs:.3f}">Top</text>
  <text class="side-sub" x="{top_panel_x + panel_w - inner_pad:.4f}" y="{panel_y + panel_label_h * 0.72:.4f}" font-size="{panel_sub_fs:.3f}" text-anchor="end">Viewed from top</text>
  <g id="top-view" transform="translate({top_panel_x + inner_pad:.4f} {board_y:.4f})">
    <g class="pcb-layer" transform="translate({-vx0:.4f} {-vy0:.4f})">
      <g id="top-silk">{f_silk_el}</g>
      <g id="top-fab">{f_fab_el}</g>
      <g id="top-holes">{holes_el}</g>
      <g id="top-edge">{edge_el}</g>
    </g>
    <g id="top-refs" class="refs">{top_labels_el}</g>
  </g>

  <!-- Bottom panel (mirrored as viewed from bottom) -->
  <rect x="{bot_panel_x:.4f}" y="{panel_y:.4f}" width="{panel_w:.4f}" height="{panel_h:.4f}" rx="{card_r:.3f}" fill="#fafbfd" stroke="#cbd5e1" stroke-width="{card_sw:.3f}"/>
  <text class="side-label" x="{bot_panel_x + inner_pad:.4f}" y="{panel_y + panel_label_h * 0.72:.4f}" font-size="{panel_fs:.3f}">Bottom</text>
  <text class="side-sub" x="{bot_panel_x + panel_w - inner_pad:.4f}" y="{panel_y + panel_label_h * 0.72:.4f}" font-size="{panel_sub_fs:.3f}" text-anchor="end">Viewed from bottom (mirrored)</text>
  <g id="bottom-view" transform="translate({bot_panel_x + inner_pad:.4f} {board_y:.4f})">
    <g class="pcb-layer" transform="translate({vx1:.4f} {-vy0:.4f}) scale(-1 1)">
      <g id="bottom-silk">{b_silk_el}</g>
      <g id="bottom-fab">{b_fab_el}</g>
      <g id="bottom-holes">{holes_el}</g>
      <g id="bottom-edge">{edge_el}</g>
    </g>
    <g id="bottom-refs" class="refs">{bot_labels_el}</g>
  </g>

  <!-- Legend -->
  <g id="legend">
    {''.join(legend_svg)}
  </g>
</svg>
'''
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(svg_doc, encoding='utf-8')
    return output
