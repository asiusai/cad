"""Refresh PCB surface details while retaining a saved assembly and hand-fitted parts."""
import base64
import gzip
import hashlib
import io
from OCP.BRep import BRep_Builder
from OCP.BRepTools import BRepTools
from OCP.BRepBndLib import BRepBndLib
from OCP.Bnd import Bnd_Box
from OCP.BRepBuilderAPI import BRepBuilderAPI_GTransform, BRepBuilderAPI_Transform
from OCP.TopAbs import TopAbs_FACE, TopAbs_SOLID
from OCP.TopExp import TopExp, TopExp_Explorer
from OCP.TopTools import TopTools_IndexedMapOfShape
from OCP.TopoDS import TopoDS_Shape, TopoDS_Compound, TopoDS_Iterator
from OCP.gp import gp_GTrsf, gp_Trsf, gp_Vec


def exposed_copper(shape, masks):
    """Keep only outward copper faces visible through soldermask openings.

    Input STEP omits tracks, vias, and inner copper. Covered pads/zones and all
    buried/vertical copper faces are discarded, not hidden by viewer materials.
    """
    from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut
    from OCP.BRepCheck import BRepCheck_Analyzer
    if not masks:
        raise ValueError('Soldermask is required to remove covered copper')
    mask_faces = [face_map(mask).FindKey(i) for mask in masks for i in range(1, face_map(mask).Extent()+1)]
    mask_bounds = [bounds(face) for face in mask_faces]
    middle = (min(b[2] for b in mask_bounds) + max(b[5] for b in mask_bounds)) / 2
    outer = bounds(shape)
    builder = BRep_Builder(); output = TopoDS_Compound(); builder.MakeCompound(output)
    copper_faces = face_map(shape)
    for index in range(1, copper_faces.Extent()+1):
        face = copper_faces.FindKey(index); box = bounds(face)
        if box[5]-box[2] > 1e-6:
            continue
        top = box[2] > middle
        if abs(box[2] - outer[5 if top else 2]) > 1e-6:
            continue
        cover = TopoDS_Compound(); builder.MakeCompound(cover)
        count = 0
        for mask, mb in zip(mask_faces, mask_bounds):
            if mb[5]-mb[2] > 1e-6 or (mb[2] > middle) != top:
                continue
            position = gp_Trsf(); position.SetTranslation(gp_Vec(0, 0, box[2]-mb[2]))
            builder.Add(cover, BRepBuilderAPI_Transform(mask, position, True).Shape()); count += 1
        if not count:
            raise ValueError('Missing soldermask on one copper side')
        visible = BRepAlgoAPI_Cut(face, cover)
        visible.Build()
        if not visible.IsDone() or not BRepCheck_Analyzer(visible.Shape()).IsValid():
            raise ValueError('Cannot isolate exposed copper')
        result_faces = face_map(visible.Shape())
        for i in range(1, result_faces.Extent()+1):
            builder.Add(output, result_faces.FindKey(i))
    return output


def repair_copper(shape):
    """Rebuild an invalid planar copper extrusion from its unchanged wire contours.

    KiCad can export touching void wires in one copper face. A planar cut joins
    those voids correctly. Components never use this repair. Invalid faces count
    overlapping voids twice in their reported volume, so that mass is not a valid
    reference. The contour coordinates, body envelope, and thickness stay fixed.
    """
    from OCP.BRepCheck import BRepCheck_Analyzer, BRepCheck_InvalidImbricationOfWires, BRepCheck_IntersectingWires
    from OCP.BRepBuilderAPI import BRepBuilderAPI_MakeFace
    from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut
    from OCP.BRepPrimAPI import BRepPrimAPI_MakePrism
    from OCP.TopoDS import TopoDS
    from OCP.TopAbs import TopAbs_WIRE
    builder = BRep_Builder(); output = TopoDS_Compound(); builder.MakeCompound(output)
    solids = TopExp_Explorer(shape, TopAbs_SOLID)
    while solids.More():
        solid = solids.Current(); solids.Next()
        if BRepCheck_Analyzer(solid).IsValid():
            builder.Add(output, solid); continue
        box = bounds(solid)
        if not 0 < box[5] - box[2] < .1:
            raise ValueError('Invalid copper is not a thin XY extrusion')
        bottom = None; bad_faces = 0; faces = TopExp_Explorer(solid, TopAbs_FACE)
        while faces.More():
            face = TopoDS.Face_s(faces.Current()); faces.Next()
            b = bounds(face)
            check = BRepCheck_Analyzer(face)
            if not check.IsValid():
                if not set(check.Result(face).Status()) <= {BRepCheck_InvalidImbricationOfWires, BRepCheck_IntersectingWires} or b[5]-b[2] > 1e-8:
                    raise ValueError('Copper defect is not overlapping planar voids')
                bad_faces += 1
            if abs(b[2] - box[2]) < 1e-8 and abs(b[5] - box[2]) < 1e-8:
                if bottom is not None: raise ValueError('Copper extrusion has multiple bottom faces')
                bottom = face
        if bottom is None: raise ValueError('Copper extrusion has no planar bottom face')
        if bad_faces != 2: raise ValueError('Copper defect is not a two-face extrusion')
        outer = BRepTools.OuterWire_s(bottom)
        base = BRepBuilderAPI_MakeFace(outer, True).Face()
        holes = TopoDS_Compound(); builder.MakeCompound(holes)
        wires = TopExp_Explorer(bottom, TopAbs_WIRE)
        while wires.More():
            wire = TopoDS.Wire_s(wires.Current()); wires.Next()
            if not wire.IsSame(outer): builder.Add(holes, BRepBuilderAPI_MakeFace(wire, True).Face())
        # A compound of intersecting tools can itself be invalid. Subtract each
        # void from the remaining region so overlaps are counted only once.
        profile = base; iterator = TopoDS_Iterator(holes)
        while iterator.More():
            cut = BRepAlgoAPI_Cut(profile, iterator.Value()); cut.Build(); cut.SimplifyResult(True, True)
            profile = cut.Shape(); iterator.Next()
        if not BRepCheck_Analyzer(profile).IsValid(): raise ValueError('Copper contour repair failed')
        rebuilt = BRepPrimAPI_MakePrism(profile, gp_Vec(0, 0, box[5]-box[2])).Shape()
        if max(abs(a-b) for a,b in zip(bounds(rebuilt), box)) > 1e-7:
            raise ValueError('Copper repair changed its envelope')
        builder.Add(output, rebuilt)
    return output


def face_map(shape):
    found = TopTools_IndexedMapOfShape()
    TopExp.MapShapes_s(shape, TopAbs_FACE, found)
    return found


def read_brep(data):
    shape = TopoDS_Shape()
    BRepTools.Read_s(shape, io.BytesIO(data), BRep_Builder())
    return shape


def bounds(shape):
    box = Bnd_Box(); BRepBndLib.AddOptimal_s(shape, box, False, False)
    return list(box.Get())


def refresh_surfaces(old, fresh_brep, metadata):
    """Only replace previously added surface layers. Existing solids and placements stay intact."""
    native = metadata['board_bounds']
    if not native:
        raise ValueError('Native PCB body datum is missing')
    original = read_brep(gzip.decompress(base64.b64decode(old['gzip'])))
    faces = face_map(original)
    if faces.Extent() != len(old['faces']):
        raise ValueError('Saved PCB color map is invalid')
    candidates = []
    explorer = TopExp_Explorer(original, TopAbs_SOLID)
    while explorer.More():
        b = bounds(explorer.Current())
        if all(abs((b[i+3]-b[i]) - (native[i+3]-native[i])) < .02 for i in [0, 1]) and .1 < b[5]-b[2] < 4:
            candidates.append(b)
        explorer.Next()
    if len(candidates) != 1:
        raise ValueError('Cannot identify the saved PCB body datum uniquely: ' + str(candidates))
    saved = candidates[0]
    # Keep XY orientation and scale. Place copper and ink relative to the saved PCB faces.
    transform = gp_GTrsf()
    for i in range(3):
        scale = (saved[5]-saved[2])/(native[5]-native[2]) if i == 2 else 1
        transform.SetValue(i+1, i+1, scale)
        transform.SetValue(i+1, 4, saved[i] - native[i]*scale)
    fresh = read_brep(fresh_brep); native_faces = face_map(fresh)
    builder = BRep_Builder()
    # KiCad omits copper thickness from its board body. Keep each outer coating's
    # real thickness and analytic curves when adapting to the saved body thickness.
    # Scaling the whole layer converts circles to splines and bloats display meshes.
    groups = {}
    for side in ('top', 'bottom', 'through'):
        compound = TopoDS_Compound(); builder.MakeCompound(compound)
        groups[side] = (compound, [])
    middle = (native[2] + native[5]) / 2
    for i, layer in enumerate(metadata['face_layers']):
        if layer in ('copper', 'pad', 'soldermask', 'silkscreen'):
            face = native_faces.FindKey(i+1); box = bounds(face)
            side = 'top' if box[2] > middle else 'bottom' if box[5] < middle else 'through'
            builder.Add(groups[side][0], face); groups[side][1].append(i)
    coatings = TopoDS_Compound(); builder.MakeCompound(coatings)
    operations = []
    for side, (compound, indices) in groups.items():
        if not indices: continue
        if side == 'through':
            moved = BRepBuilderAPI_GTransform(compound, transform, True)
        else:
            position = gp_Trsf(); z = 5 if side == 'top' else 2
            position.SetTranslation(gp_Vec(saved[0]-native[0], saved[1]-native[1], saved[z]-native[z]))
            moved = BRepBuilderAPI_Transform(compound, position, True)
        builder.Add(coatings, moved.Shape()); operations.append((moved, indices))
    moved_faces = face_map(coatings)
    palette = old['colors'][:]
    native_palette = []
    for material in metadata['materials']:
        r,g,b,a = material['pbrMetallicRoughness']['baseColorFactor']
        native_palette.append([12.92*v if v <= .0031308 else 1.055*v**(1/2.4)-.055 for v in (r,g,b)]+[a])
    output = TopoDS_Compound(); builder.MakeCompound(output)
    previous_count = old.get('source', {}).get('surface_base_faces', len(old['faces']))
    # Existing base shapes are retained as topology; old added coatings are discarded by face index.
    if previous_count == len(old['faces']):
        builder.Add(output, original)
    else:
        children = TopoDS_Iterator(original)
        if not children.More(): raise ValueError('Saved surface base is missing')
        original = children.Value()
        if face_map(original).Extent() != previous_count: raise ValueError('Saved surface base changed')
        builder.Add(output, original)
    builder.Add(output, coatings)
    colors = old['faces'][:previous_count]
    added = [None] * moved_faces.Extent()
    for moved, indices in operations:
        for i in indices:
            index = moved_faces.FindIndex(moved.ModifiedShape(native_faces.FindKey(i+1)))
            if not index: raise ValueError('Surface transform lost a face')
            color = native_palette[metadata['face_materials'][i]]
            if color not in palette: palette.append(color)
            added[index-1] = palette.index(color)
    if any(v is None for v in added): raise ValueError('Surface colors are incomplete')
    colors += added
    if face_map(output).Extent() != len(colors): raise ValueError('Surface face order mismatch')
    stream=io.BytesIO();BRepTools.Write_s(output,stream);brep=stream.getvalue()
    source={**old['source'],'geometry_sha256':hashlib.sha256(brep).hexdigest(),
            'surface_base_faces':previous_count,
            'kicad':{**metadata['kicad'],'preserved_geometry':True,'datum':'saved assembly datum'}}
    return dict(gzip=base64.b64encode(gzip.compress(brep,mtime=0)).decode(),colors=palette,faces=colors,source=source)
