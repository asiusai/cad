"""Placement map exporter checks: uv run --project src --frozen python -m unittest discover -s src -p 'test_pcb_*.py'."""
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET
from placement import extract_and_sanitize, generate_placement_svg, parse_sexpr, place_labels

CAD = Path(__file__).resolve().parents[1]

SAMPLE_PCB = """(kicad_pcb (version 20241229) (generator "test")
  (title_block (rev "B"))
  (layers
    (0 "F.Cu" signal)
    (1 "In1.Cu" signal)
    (2 "In2.Cu" signal)
    (31 "B.Cu" signal)
    (36 "B.SilkS" user)
    (37 "F.SilkS" user)
    (38 "B.CrtYd" user)
    (39 "F.CrtYd" user)
    (44 "Edge.Cuts" user)
    (48 "B.Fab" user)
    (49 "F.Fab" user)
  )
  (gr_rect (start 10 10) (end 50 40) (stroke (width 0.1) (type solid)) (fill no) (layer "Edge.Cuts"))
  (gr_text "Asius rev B" (at 20 14 0) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
  (segment (start 13.1234 17.5678) (end 44.8765 33.4321) (width 0.25) (layer "F.Cu") (net 1))
  (segment (start 14.1111 18.2222) (end 43.3333 34.4444) (width 0.25) (layer "In1.Cu") (net 1))
  (segment (start 15.5555 19.6666) (end 42.7777 35.8888) (width 0.25) (layer "B.Cu") (net 1))
  (arc (start 16.1234 20.5678) (mid 18.0 21.0) (end 20.1234 22.5678) (width 0.2) (layer "F.Cu") (net 1))
  (via (at 27.3141 25.2718) (size 0.6) (drill 0.3) (layers "F.Cu" "B.Cu") (net 1))
  (zone (net 1) (net_name "GND") (layer "In2.Cu")
    (polygon (pts (xy 11.1111 11.1111) (xy 48.8888 11.1111) (xy 48.8888 38.8888) (xy 11.1111 38.8888)))
    (filled_polygon (layer "In2.Cu") (pts (xy 11.2222 11.2222) (xy 48.7777 11.2222) (xy 48.7777 38.7777) (xy 11.2222 38.7777)))
  )
  (footprint "lib:IC_Top" (layer "F.Cu") (at 22 22 0)
    (property "Reference" "U1" (at 0 -3 0) (layer "F.SilkS") (hide yes))
    (fp_rect (start -2 -2) (end 2 2) (stroke (width 0.05) (type solid)) (fill no) (layer "F.CrtYd"))
    (pad "1" smd rect (at -1.5 0) (size 0.6 0.4) (layers "F.Cu" "F.Mask" "F.Paste"))
  )
  (footprint "lib:R_Bot" (layer "B.Cu") (at 34 26 90)
    (property "Reference" "R1" (at 0 -1.5 0) (layer "B.SilkS") (hide yes))
    (fp_rect (start -0.8 -0.4) (end 0.8 0.4) (stroke (width 0.1) (type solid)) (fill no) (layer "B.Fab"))
    (pad "1" smd rect (at -0.4 0 90) (size 0.5 0.5) (layers "B.Cu" "B.Mask" "B.Paste"))
  )
  (footprint "lib:Hole" (layer "F.Cu") (at 14 14 0)
    (property "Reference" "H1" (at 0 0 0) (layer "F.SilkS") (hide yes))
    (pad "" np_thru_hole circle (at 0 0) (size 2.2 2.2) (drill 2.2) (layers "*.Cu" "*.Mask"))
  )
)
"""


class PlacementTest(unittest.TestCase):
    def test_zero_copper_and_valid_top_bottom_svg(self):
        tree = parse_sexpr(SAMPLE_PCB)
        sanitized, comps, holes = extract_and_sanitize(tree)
        top_tags = [node[0] for node in sanitized[1:] if isinstance(node, list) and node]
        for forbidden in ('segment', 'arc', 'via', 'zone'):
            self.assertNotIn(forbidden, top_tags)
        for node in sanitized[1:]:
            if isinstance(node, list) and node and node[0] == 'footprint':
                fp_tags = [sub[0] for sub in node[1:] if isinstance(sub, list) and sub]
                self.assertNotIn('pad', fp_tags)
        self.assertEqual({c['ref'] for c in comps}, {'U1', 'R1', 'H1'})
        self.assertEqual(len(holes), 1)
        self.assertAlmostEqual(holes[0]['w'], 2.2)

        with tempfile.TemporaryDirectory() as temp:
            pcb_path = Path(temp) / 'demo.kicad_pcb'
            svg_path = Path(temp) / 'placement.svg'
            pcb_path.write_text(SAMPLE_PCB, encoding='utf-8')
            generate_placement_svg(pcb_path, svg_path, name='demo', rev='B')
            text = svg_path.read_text(encoding='utf-8')

        root = ET.fromstring(text)
        self.assertTrue(root.tag.endswith('svg'))
        self.assertIn('id="top-view"', text)
        self.assertIn('id="bottom-view"', text)
        self.assertIn('scale(-1 1)', text)
        self.assertIn('>U1<', text)
        self.assertIn('>R1<', text)
        self.assertIn('>H1<', text)
        # Verify none of the copper tracks, arcs, vias, or zone coordinates leaked into the SVG.
        for leaked in ('13.1234', '44.8765', '14.1111', '15.5555', '16.1234', '27.3141', '25.2718', '11.2222', '48.7777'):
            self.assertNotIn(leaked, text)

    def test_label_placement_rotates_tall_parts_and_avoids_overlaps(self):
        comps = [
            dict(ref='R1', side='F', x=10.0, y=10.0, rot=90, dnp=False, bbox=(9.7, 9.2, 10.3, 10.8)),
            dict(ref='TP1', side='F', x=20.0, y=20.0, rot=0, dnp=False, bbox=(19.7, 19.7, 20.3, 20.3)),
            dict(ref='TP2', side='F', x=20.1, y=20.1, rot=0, dnp=False, bbox=(19.8, 19.8, 20.4, 20.4)),
        ]
        labels = {item['ref']: item for item in place_labels(comps, side='F', view_box=(0, 0, 40, 40), mirror=False)}
        self.assertTrue(labels['R1']['vertical'])
        self.assertNotEqual((round(labels['TP1']['x'], 3), round(labels['TP1']['y'], 3)),
                            (round(labels['TP2']['x'], 3), round(labels['TP2']['y'], 3)))

    def test_published_pcb_revisions_include_valid_placement_maps(self):
        expected = [
            'antenna/rev-a',
            'cam/rev-a',
            'cam/rev-b',
            'cam1-flex/rev-a',
            'cam1-flex/rev-b',
            'cam23-flex/rev-a',
            'cam23-flex/rev-b',
            'gnss/pcb/rev-a',
            'harness-box/pcb/rev-a',
            'harness-j533/pcb/rev-a',
            'hat/rev-a',
            'hat/rev-b',
            'lte/rev-a',
            'usb-c/pcb/rev-a',
            'usb-c/pcb/rev-b',
        ]
        for rel in expected:
            svg_path = CAD / rel / 'placement.svg'
            self.assertTrue(svg_path.is_file(), f'Missing {svg_path}')
            text = svg_path.read_text(encoding='utf-8')
            root = ET.fromstring(text)
            self.assertTrue(root.tag.endswith('svg'))
            self.assertIn('id="top-view"', text)
            self.assertIn('id="bottom-view"', text)
            self.assertIn('scale(-1 1)', text)
        hat_b = (CAD / 'hat/rev-b/placement.svg').read_text(encoding='utf-8')
        for ref in ('LS1', 'U3', 'USBC1', 'J4', 'U23'):
            self.assertIn(f'>{ref}<', hat_b)
        cam_b = (CAD / 'cam/rev-b/placement.svg').read_text(encoding='utf-8')
        for ref in ('U1', 'CN1', 'LED1', 'U6'):
            self.assertIn(f'>{ref}<', cam_b)
