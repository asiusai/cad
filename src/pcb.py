"""Read-only KiCad exports and historical source capture, without a modeling framework."""
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from kicad_models import model_inputs
from placement import generate_placement_svg

EXPORT_FORMAT = 'cad-exposed-finishes-v1'


def run(command, **kwargs):
    return subprocess.run([str(value) for value in command], check=True, text=True, **kwargs)


def revision(path):
    match = re.search(r'\(rev\s+"([A-Z])"\)', path.read_text())
    if not match:
        raise ValueError(f'Missing single-letter revision: {path}')
    return match[1]


def project_board(path, check_revision=True):
    path = Path(path).resolve()
    if path.is_dir():
        boards = sorted(path.glob('*.kicad_pcb'))
        if len(boards) != 1:
            raise ValueError('Expected exactly one PCB in ' + str(path))
        path = boards[0]
    else:
        path = path.with_suffix('.kicad_pcb')
    if not path.is_file():
        raise ValueError('PCB does not exist: ' + str(path))
    if check_revision and revision(path) != revision(path.with_suffix('.kicad_sch')):
        raise ValueError('PCB and schematic revisions differ')
    return path


def source_files(board, root):
    models, definitions, missing = model_inputs(board, root)
    for model in models:
        if not model.is_file() and model.suffix.lower() not in {'.wrl', '.step', '.stp'}:
            raise ValueError('Missing model: ' + str(model))
    for reference in missing:
        # KiCad substitutes the STEP companion for a missing VRML model.
        candidate = reference.replace('${KIPRJMOD}', str(board.parent))
        for key, value in definitions.items():
            candidate = candidate.replace('${' + key + '}', value)
        candidate = board.parent / candidate
        if not any(candidate.with_suffix(ext).is_file() for ext in ('.step', '.stp')):
            raise ValueError('Missing model: ' + reference)
    files = {path for path in models if path.is_file()}
    for path in board.parent.rglob('*'):
        if any(part.startswith('.') or part in {'outputs', 'build', 'node_modules'} for part in path.relative_to(board.parent).parts):
            continue
        if path.is_file() and (path.suffix.startswith('.kicad_') or path.name in {'sym-lib-table', 'fp-lib-table'}):
            files.add(path)
    return sorted(files), definitions


def source_hashes(files, root):
    return {str(path.relative_to(root)) if path.is_relative_to(root) else str(path): hashlib.sha256(path.read_bytes()).hexdigest()
            for path in files}


def step_archive(step, archive, provenance, exclude=()):
    """Preserve STEP instance placements and face colors in a compact BREP archive.
    `exclude` lists reference designators whose 3D models stay out, for parts fitted separately."""
    from OCP.BRep import BRep_Builder
    from OCP.BRepCheck import BRepCheck_Analyzer
    from OCP.BRepTools import BRepTools
    from OCP.BRepGProp import BRepGProp
    from OCP.GProp import GProp_GProps
    from OCP.IFSelect import IFSelect_RetDone
    from OCP.Quantity import Quantity_ColorRGBA
    from OCP.ShapeFix import ShapeFix_Shape
    from OCP.STEPCAFControl import STEPCAFControl_Reader
    from OCP.TCollection import TCollection_ExtendedString
    from OCP.TDataStd import TDataStd_Name
    from OCP.TDF import TDF_Label, TDF_LabelSequence
    from OCP.TDocStd import TDocStd_Document
    from OCP.TopAbs import TopAbs_FACE
    from OCP.TopExp import TopExp
    from OCP.TopLoc import TopLoc_Location
    from OCP.TopoDS import TopoDS, TopoDS_Compound
    from OCP.TopTools import TopTools_IndexedMapOfShape
    from OCP.XCAFDoc import XCAFDoc_DocumentTool, XCAFDoc_ColorSurf, XCAFDoc_ColorGen

    def faces(shape):
        found = TopTools_IndexedMapOfShape()
        TopExp.MapShapes_s(shape, TopAbs_FACE, found)
        return [TopoDS.Face_s(found.FindKey(index)) for index in range(1, found.Extent() + 1)]

    def volume(shape):
        props = GProp_GProps(); BRepGProp.VolumeProperties_s(shape, props)
        return props.Mass()

    doc = TDocStd_Document(TCollection_ExtendedString('XCAF'))
    reader = STEPCAFControl_Reader(); reader.SetColorMode(True)
    if reader.ReadFile(str(step)) != IFSelect_RetDone or not reader.Transfer(doc):
        raise ValueError('Cannot read STEP: ' + str(step))
    shapes = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
    colors = XCAFDoc_DocumentTool.ColorTool_s(doc.Main())
    root = TopoDS_Compound(); builder = BRep_Builder(); builder.MakeCompound(root)
    palette, material_by_face, face_layers = [], [], []
    board_bounds = None

    # KiCad STEP uses neutral gray for board copper, including ENIG lands.
    # Match the native surface finish without recoloring component models.
    finish_color = None
    if (provenance.get('copper_finish') or '').upper() == 'ENIG':
        finish_color = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
                        for v in (.83, .68, .21)] + [1]

    def board_layer(label):
        name = TDataStd_Name()
        if label.FindAttribute(TDataStd_Name.GetID_s(), name):
            if name.Get().ToExtString() == provenance.get('project', '') + '_PCB':
                return 'body'
            for layer in ('copper', 'pad', 'soldermask', 'silkscreen'):
                if name.Get().ToExtString() == provenance.get('project', '') + '_' + layer:
                    return layer
        return None

    def color(shape, default):
        rgba = Quantity_ColorRGBA()
        for kind in (XCAFDoc_ColorSurf, XCAFDoc_ColorGen):
            if colors.GetColor(shape, kind, rgba):
                rgb = rgba.GetRGB()
                return [rgb.Red(), rgb.Green(), rgb.Blue(), rgba.Alpha()]
        return default

    leaves, excluded = [], set()

    def collect(label, frame):
        name = TDataStd_Name()
        if exclude and label.FindAttribute(TDataStd_Name.GetID_s(), name) and name.Get().ToExtString() in exclude:
            excluded.add(name.Get().ToExtString())
            return
        frame = frame * shapes.GetLocation_s(label)
        target = label
        if shapes.IsReference_s(label):
            target = TDF_Label(); shapes.GetReferredShape_s(label, target)
        if shapes.IsAssembly_s(target):
            children = TDF_LabelSequence(); shapes.GetComponents_s(target, children)
            for index in range(1, children.Length() + 1):
                collect(children.Value(index), frame)
        else:
            leaves.append((target, frame))

    roots = TDF_LabelSequence(); shapes.GetFreeShapes(roots)
    for index in range(1, roots.Length() + 1):
        collect(roots.Value(index), TopLoc_Location())
    if excluded != set(exclude):
        raise ValueError('Excluded components not in the STEP export: ' + ', '.join(sorted(set(exclude) - excluded)))
    masks = [shapes.GetShape_s(target).Moved(frame) for target, frame in leaves if board_layer(target) == 'soldermask']

    def walk(target, frame):
        nonlocal board_bounds
        raw = shapes.GetShape_s(target)
        original_faces = faces(raw)
        layer = board_layer(target)
        if layer == 'body':
            from OCP.Bnd import Bnd_Box
            from OCP.BRepBndLib import BRepBndLib
            bounds = Bnd_Box(); BRepBndLib.AddOptimal_s(raw.Moved(frame), bounds, False, False)
            board_bounds = list(bounds.Get())
        override = finish_color if layer in ('copper', 'pad') else None

        def surface_color(face):
            if layer == 'silkscreen':
                return [((v + .055) / 1.055) ** 2.4 for v in (.97, .97, .955)] + [1]
            value = override or color(face, color(raw, [.6, .6, .6, 1]))
            # STEP's translucent mask/ink is a KiCad viewing aid. Opaque coatings
            # occlude covered copper and keep text readable in the CAD viewer.
            return value[:3] + [1] if layer in ('soldermask', 'silkscreen') else value

        face_colors = [surface_color(face) for face in original_faces]
        if not BRepCheck_Analyzer(raw).IsValid():
            fixer = ShapeFix_Shape(raw); fixer.Perform(); fixed = fixer.Shape()
            planar_copper = not BRepCheck_Analyzer(fixed).IsValid() and layer == 'copper' and all(value == face_colors[0] for value in face_colors)
            if planar_copper:
                from pcb_surfaces import repair_copper
                fixed = repair_copper(raw)
                repaired_colors = [face_colors[0]] * len(faces(fixed))
            else:
                replacements = [(fixer.Context().Apply(face), value) for face, value in zip(original_faces, face_colors)]
                repaired_colors = [next((value for old, value in replacements if old.IsSame(face)), surface_color(raw)) for face in faces(fixed)]
            if not BRepCheck_Analyzer(fixed).IsValid() or (not planar_copper and abs(volume(raw) - volume(fixed)) > 1e-6):
                name = TDataStd_Name(); target.FindAttribute(TDataStd_Name.GetID_s(), name)
                raise ValueError(f'STEP geometry {name.Get().ToExtString()} cannot be repaired without changing volume: {volume(raw)} -> {volume(fixed)}, valid={BRepCheck_Analyzer(fixed).IsValid()}')
            face_colors = repaired_colors
            raw = fixed
        positioned = raw.Moved(frame)
        if layer in ('copper', 'pad'):
            from pcb_surfaces import exposed_copper
            positioned = exposed_copper(positioned, masks)
            face_colors = [override or surface_color(raw)] * len(faces(positioned))
        builder.Add(root, positioned)
        for value in face_colors:
            if value not in palette:
                palette.append(value)
            material_by_face.append(palette.index(value))
            face_layers.append(layer)

    for target, frame in leaves:
        walk(target, frame)
    if len(faces(root)) != len(material_by_face) or not material_by_face:
        raise ValueError('STEP face colors do not match the assembled geometry')
    if not BRepCheck_Analyzer(root).IsValid():
        raise ValueError('Invalid assembled PCB geometry')
    with tempfile.TemporaryDirectory() as temp:
        brep_path = Path(temp) / 'board.brep'; BRepTools.Write_s(root, str(brep_path)); brep = brep_path.read_bytes()
    metadata = dict(geometry_sha256=hashlib.sha256(brep).hexdigest(), face_materials=material_by_face,
                    materials=[{'pbrMetallicRoughness': {'baseColorFactor': value}} for value in palette], kicad=provenance,
                    face_layers=face_layers, board_bounds=board_bounds, excluded_components=sorted(exclude))
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED) as output:
        output.writestr('geometry.brep', brep)
        output.writestr('metadata.json', json.dumps(metadata))


def export_project(board, *, name, output, source_root=ROOT, ref=None, exclude=()):
    board = project_board(board)
    files, _ = source_files(board, source_root)
    hashes = source_hashes(files, source_root)
    folder = output / name / ('rev-' + revision(board).lower())
    folder.mkdir(parents=True, exist_ok=True)
    run([ROOT / 'kicad/kicad-helper', 'export', board, '--cad-only', '--output', folder])
    generate_placement_svg(board, folder / 'placement.svg', name=name, rev=revision(board))
    if source_hashes(files, source_root) != hashes:
        raise ValueError('Native sources changed during export')
    finish = re.search(r'\(copper_finish\s+"([^"\n]+)"\)', board.read_text())
    provenance = dict(revision=revision(board), project=board.stem, ref=ref, sources=hashes,
                      export_format=EXPORT_FORMAT, copper_finish=finish[1] if finish else None, preserved_geometry=False,
                      kicad_version=run(['kicad-cli', '--version'], capture_output=True).stdout.strip(),
                      datum='KiCad absolute XY, Z at PCB bottom')
    step_archive(folder / 'board.step', folder / 'board.brep.zip', provenance, exclude)
    return folder


def _extract_historical(board, ref, destination):
    repo = ROOT / 'kicad'
    commit = run(['git', '-C', repo, 'rev-parse', '--verify', ref + '^{commit}'], capture_output=True).stdout.strip()
    canonical = lambda value: re.sub(r'-v\d+$', '', value.removeprefix('v0-'))
    paths = run(['git', '-C', repo, 'ls-tree', '-r', '--name-only', commit], capture_output=True).stdout.splitlines()
    candidates = [Path(path) for path in paths if path.endswith('.kicad_pcb')
                  and canonical(Path(path).stem) == canonical(board.stem)
                  and not any(part.startswith(('.', '_')) or part in {'backup', 'backups', 'build', 'outputs'}
                              for part in Path(path).parts[:-1])]
    # A numbered design such as panda-v6 is a different PCB, not a revision of panda.
    exact = [path for path in candidates if path.stem.removeprefix('v0-') == board.stem.removeprefix('v0-')]
    if exact:
        candidates = exact
    if len(candidates) != 1:
        raise ValueError('Cannot identify the historical PCB uniquely')
    path = candidates[0]
    archive = subprocess.run(['git', '-C', str(repo), 'archive', '--format=zip', commit, str(path.parent)], check=True, capture_output=True).stdout
    with zipfile.ZipFile(io.BytesIO(archive)) as source:
        for entry in source.infolist():
            target = (destination / entry.filename).resolve()
            if not target.is_relative_to(destination) or (entry.external_attr >> 16) & 0o170000 == 0o120000:
                raise ValueError('Unsafe historical source path')
        source.extractall(destination)
    return destination / path, commit


def historical_project(board, ref, *, name, output, exclude=()):
    with tempfile.TemporaryDirectory(prefix='asius-kicad-history-') as temp:
        root = Path(temp); destination = root / 'kicad'; destination.mkdir()
        extracted, commit = _extract_historical(board, ref, destination)
        return export_project(extracted, name=name, output=output, source_root=root, ref=ref + '@' + commit, exclude=exclude)


def export_placement_project(board, *, name, output, ref=None):
    """Export only placement.svg from a current or tagged native KiCad PCB."""
    if ref:
        with tempfile.TemporaryDirectory(prefix='asius-kicad-history-') as temp:
            destination = Path(temp) / 'kicad'; destination.mkdir()
            extracted, _ = _extract_historical(board, ref, destination)
            rev = revision(extracted)
            folder = output / name / ('rev-' + rev.lower())
            folder.mkdir(parents=True, exist_ok=True)
            generate_placement_svg(extracted, folder / 'placement.svg', name=name, rev=rev)
            return folder
    board = project_board(board)
    rev = revision(board)
    folder = output / name / ('rev-' + rev.lower())
    folder.mkdir(parents=True, exist_ok=True)
    generate_placement_svg(board, folder / 'placement.svg', name=name, rev=rev)
    return folder
