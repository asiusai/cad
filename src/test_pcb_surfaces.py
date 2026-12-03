"""Native exporter checks: uv run --project src --frozen python -m unittest discover -s src -p 'test_pcb_*.py'."""
import base64
import gzip
import io
import unittest
from OCP.BRep import BRep_Builder
from OCP.BRepTools import BRepTools
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.BRepGProp import BRepGProp
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakeFace, BRepBuilderAPI_MakePolygon
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox, BRepPrimAPI_MakePrism
from OCP.GProp import GProp_GProps
from OCP.TopoDS import TopoDS_Compound, TopoDS_Iterator
from OCP.gp import gp_Pnt, gp_Vec
from pcb_surfaces import bounds, face_map, read_brep, refresh_surfaces, repair_copper, exposed_copper


def encoded(shape):
    stream = io.BytesIO(); BRepTools.Write_s(shape, stream)
    return stream.getvalue()


class SurfacesTest(unittest.TestCase):
    def test_only_exposed_outer_copper_survives_without_buried_faces(self):
        def rectangle(x1, y1, x2, y2, z, reverse=False):
            polygon = BRepBuilderAPI_MakePolygon()
            points = [(x1,y1),(x2,y1),(x2,y2),(x1,y2)]
            for x,y in reversed(points) if reverse else points: polygon.Add(gp_Pnt(x,y,z))
            polygon.Close(); return polygon.Wire()
        mask = BRepBuilderAPI_MakeFace(rectangle(0,0,10,10,1.1))
        mask.Add(rectangle(3,4,5,7,1.1,True))
        bottom = BRepBuilderAPI_MakeFace(rectangle(0,0,10,10,-.1)).Face()
        copper = BRepPrimAPI_MakeBox(gp_Pnt(0,0,1),10,10,.035).Shape()
        result = exposed_copper(copper, [mask.Face(), bottom])
        self.assertTrue(BRepCheck_Analyzer(result).IsValid())
        self.assertEqual(face_map(result).Extent(), 1)
        for actual, expected in zip(bounds(result), [3,4,1.035,5,7,1.035]):
            self.assertAlmostEqual(actual, expected)
        mass = GProp_GProps(); BRepGProp.SurfaceProperties_s(result,mass)
        self.assertAlmostEqual(mass.Mass(),6)
        with self.assertRaisesRegex(ValueError,'Soldermask is required'):
            exposed_copper(copper,[])

    def test_surface_refresh_preserves_the_saved_body_and_does_not_accumulate_layers(self):
        old = BRepPrimAPI_MakeBox(gp_Pnt(-12, -10, 4), 24, 20, 1.6).Shape()
        old_record = dict(gzip=base64.b64encode(gzip.compress(encoded(old))).decode(),
                          colors=[[.2, .4, .2, 1]], faces=[0]*6, source={'excluded_components': ['J3']})
        native = BRepPrimAPI_MakeBox(gp_Pnt(100, 200, 0), 24, 20, 1.49).Shape()
        top = BRepPrimAPI_MakeBox(gp_Pnt(100, 200, 1.54), 24, 20, .02).Shape()
        bottom = BRepPrimAPI_MakeBox(gp_Pnt(100, 200, -.07), 24, 20, .02).Shape()
        builder = BRep_Builder(); whole = TopoDS_Compound(); builder.MakeCompound(whole)
        for shape in [native, top, bottom]: builder.Add(whole, shape)
        metadata = dict(board_bounds=bounds(native), face_layers=['body']*6+['silkscreen']*12,
                        materials=[{'pbrMetallicRoughness': {'baseColorFactor': [.9, .9, .9, 1]}}],
                        face_materials=[0]*18, kicad={'export_format': 'test'})
        current = refresh_surfaces(old_record, encoded(whole), metadata)
        again = refresh_surfaces(current, encoded(whole), metadata)
        self.assertEqual(len(current['faces']), 18)
        self.assertEqual(len(again['faces']), 18)
        self.assertEqual(again['source']['excluded_components'], ['J3'])
        result = read_brep(gzip.decompress(base64.b64decode(again['gzip'])))
        base = TopoDS_Iterator(result).Value()
        self.assertEqual(face_map(base).Extent(), 6)
        self.assertEqual(bounds(base), bounds(old))
        self.assertAlmostEqual(bounds(result)[2], 3.93)
        self.assertAlmostEqual(bounds(result)[5], 5.67)
        self.assertTrue(BRepCheck_Analyzer(result).IsValid())

    def test_overlapping_copper_voids_count_their_shared_area_once(self):
        def rectangle(x1, y1, x2, y2, reverse=False):
            polygon = BRepBuilderAPI_MakePolygon()
            points = [(x1,y1),(x2,y1),(x2,y2),(x1,y2)]
            for x,y in reversed(points) if reverse else points: polygon.Add(gp_Pnt(x,y,0))
            polygon.Close(); return polygon.Wire()
        face = BRepBuilderAPI_MakeFace(rectangle(0, 0, 20, 20))
        face.Add(rectangle(4, 4, 10, 10, True))
        face.Add(rectangle(8, 4, 14, 10, True))
        invalid = BRepPrimAPI_MakePrism(face.Face(), gp_Vec(0,0,.035)).Shape()
        self.assertFalse(BRepCheck_Analyzer(invalid).IsValid())
        repaired = repair_copper(invalid)
        self.assertTrue(BRepCheck_Analyzer(repaired).IsValid())
        mass = GProp_GProps(); BRepGProp.VolumeProperties_s(repaired, mass)
        self.assertAlmostEqual(mass.Mass(), (400 - (36 + 36 - 12)) * .035)
        self.assertEqual(bounds(repaired), bounds(invalid))
