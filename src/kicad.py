#!/usr/bin/env python3
"""Export native KiCad projects to revisioned brepjs models, schematics, and placement maps."""
import argparse
import base64
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
CAD = Path(__file__).resolve().parents[1]
from pcb import EXPORT_FORMAT, export_placement_project, export_project, historical_project, project_board, revision, run, source_files, source_hashes


def board_record(folder):
    path = folder / 'geometry.ts'
    if path.exists():
        for line in path.read_text().splitlines():
            if line.startswith('export const board = await snapshot('):
                return json.loads(line.split('snapshot(', 1)[1].removesuffix(')'))
    return None


def write_revision(archive, destination, *, update=False, keep_geometry=False, refresh_details=False):
    """Keep authored models and other native component snapshots in the same folder."""
    archive, destination = Path(archive), Path(destination)
    with zipfile.ZipFile(archive) as source:
        brep = source.read('geometry.brep')
        metadata = json.loads(source.read('metadata.json'))
    checksum = hashlib.sha256(brep).hexdigest()
    if checksum != metadata['geometry_sha256']:
        raise ValueError('PCB geometry checksum mismatch')
    old = board_record(destination)
    provenance = metadata.get('kicad', {})
    excluded = metadata.get('excluded_components') or []
    preserve_surfaces = bool(old and refresh_details and (old.get('source', {}).get('kicad', {}).get('preserved_geometry') or old.get('source', {}).get('excluded_components')))
    if old and old.get('source', {}).get('excluded_components') not in (None, excluded) and not (keep_geometry or preserve_surfaces):
        raise ValueError('Revision contains separately fitted components; use --keep-geometry to preserve the split assembly')
    if old:
        previous = old.get('source', {})
        same = previous.get('geometry_sha256') == checksum
        if not same and not keep_geometry:
            previous_source = previous.get('kicad', {})
            same_source = (previous_source.get('ref') == provenance.get('ref')) if provenance.get('ref') else previous_source.get('sources') == provenance.get('sources')
            representation_only = refresh_details and same_source
            if previous_source.get('ref') and not representation_only:
                raise ValueError('Historical revision is immutable: ' + str(destination))
            if previous_source.get('preserved_geometry') and not (update or representation_only):
                raise ValueError('Assembly geometry is pinned; export a new revision')
            if not (update or representation_only):
                raise ValueError('Revision exists; use --update for an active draft')
    elif keep_geometry:
        raise ValueError('--keep-geometry needs an existing PCB snapshot')
    colors = []
    for material in metadata['materials']:
        r, g, b, a = material['pbrMetallicRoughness']['baseColorFactor']
        colors.append([12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055 for v in (r, g, b)] + [a])
    record = dict(gzip=base64.b64encode(gzip.compress(brep, mtime=0)).decode(), colors=colors,
                  faces=metadata['face_materials'], source=dict(geometry_sha256=checksum, kicad=provenance))
    if excluded:
        record['source']['excluded_components'] = excluded
    if preserve_surfaces:
        from pcb_surfaces import refresh_surfaces
        record = refresh_surfaces(old, brep, metadata)
    if keep_geometry:
        record = old
        record['source']['kicad'] = dict(provenance, preserved_geometry=True, datum='saved assembly datum')
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.kicad-', dir=destination.parent) as temp:
        stage = Path(temp) / destination.name
        if destination.exists():
            shutil.copytree(destination, stage, ignore=shutil.ignore_patterns('build'))
        else:
            stage.mkdir()
        helper = os.path.relpath(CAD / 'src/import.ts', destination).replace(os.sep, '/')
        if not helper.startswith('.'):
            helper = './' + helper
        path = stage / 'geometry.ts'
        text = path.read_text() if path.exists() else f'import {{ snapshot }} from {json.dumps(helper)}\n\n'
        lines = []
        for line in text.splitlines():
            if line.startswith('export const board = await snapshot('):
                continue
            match = re.fullmatch(r'export const (\w+) = await snapshot\((.+)\)', line)
            if refresh_details and match and not any(word in match[1] for word in ('Flex', 'Polarity')):
                from pcb_surfaces import refresh_surfaces
                saved = json.loads(match[2])
                saved = refresh_surfaces(saved, brep, metadata)
                line = 'export const ' + match[1] + ' = await snapshot(' + json.dumps(saved, separators=(',', ':')) + ')'
            lines.append(line)
        path.write_text('\n'.join(lines).rstrip() + '\n\nexport const board = await snapshot(' + json.dumps(record, separators=(',', ':')) + ')\n')
        model = stage / 'model.ts'
        if not model.exists():
            model.write_text("export const kind = 'pcb'\nimport { init } from 'brepjs'\n" + f'import {{ importGeometry }} from {json.dumps(helper)}\n' +
                             "import * as geometry from './geometry.ts'\nawait init()\n\n" +
                             'export function component(name: keyof typeof geometry) { return importGeometry(geometry[name]) }\n' +
                             "export default function build() { return component('board') }\n")
        schematic = archive.parent / 'schematic'
        if not list(schematic.glob('*.svg')):
            raise ValueError('KiCad exported no schematic images')
        if (stage / 'schematic').exists():
            shutil.rmtree(stage / 'schematic')
        drawings = sorted(schematic.glob('*.svg'))
        if len(drawings) != 1:
            raise ValueError('Expected one schematic sheet for this PCB')
        shutil.copyfile(drawings[0], stage / 'schematic.svg')
        placement = archive.parent / 'placement.svg'
        if not placement.is_file():
            raise ValueError('KiCad exported no placement map')
        shutil.copyfile(placement, stage / 'placement.svg')
        backup = Path(temp) / 'previous'
        if destination.exists():
            destination.rename(backup)
        try:
            stage.rename(destination)
        except BaseException:
            if destination.exists():
                shutil.rmtree(destination)
            if backup.exists():
                backup.rename(destination)
            raise
    print('Exported:', destination)


def write_placement(placement, destination):
    """Replace only placement.svg inside an existing PCB revision folder."""
    placement, destination = Path(placement), Path(destination)
    if not destination.is_dir():
        raise ValueError('--placement-only needs an existing PCB revision: ' + str(destination))
    with tempfile.NamedTemporaryFile(prefix='.placement-', suffix='.svg', dir=destination, delete=False) as temp:
        temp_path = Path(temp.name)
    try:
        shutil.copyfile(placement, temp_path)
        os.replace(temp_path, destination / 'placement.svg')
    except BaseException:
        temp_path.unlink(missing_ok=True)
        raise
    print('Exported placement:', destination / 'placement.svg')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', type=Path)
    parser.add_argument('--out', type=Path, help='Component folder; revisions are created inside it')
    parser.add_argument('--ref', help='Saved KiCad Git revision')
    parser.add_argument('--history', action='store_true', help='Include earlier revision tags')
    parser.add_argument('--update', action='store_true', help='Refresh an active draft revision')
    parser.add_argument('--keep-geometry', action='store_true', help='Attach schematics and placement maps while preserving assembly geometry')
    parser.add_argument('--placement-only', action='store_true', help='Refresh only placement.svg in an existing revision without altering geometry.ts')
    parser.add_argument('--refresh-details', action='store_true', help='Refresh rendering details from the same immutable native source')
    parser.add_argument('--exclude', action='append', default=[], metavar='REF', help='Leave out the 3D model of a separately fitted component; repeat for several')
    args = parser.parse_args()
    board = project_board(args.project, check_revision=not args.ref)
    name = (board.parent.name if board.stem.startswith(board.parent.name + '-') else board.stem).removeprefix('v0-')
    folder = args.out.resolve() if args.out else CAD / name
    if not args.out and (folder / 'pcb').is_dir():
        folder = folder / 'pcb'
    name = folder.parent.name if folder.name == 'pcb' else folder.name
    if not re.fullmatch('[a-z0-9][a-z0-9-]*', name):
        parser.error('Component folder must use lowercase letters, digits, and hyphens')
    if args.ref and args.history:
        parser.error('Choose --ref or --history')
    refs = []
    if args.history:
        patterns = sorted({board.stem + '-rev-?', board.parent.name + '-rev-?', 'v0-' + name + '-rev-?'})
        tags = run(['git', '-C', ROOT / 'kicad', 'tag', '--list', *patterns], capture_output=True).stdout.splitlines()
        refs = [tag for tag in tags if tag.rsplit('-rev-', 1)[-1] < revision(board)]
    refs.append(args.ref)
    for ref in refs:
        if args.placement_only:
            with tempfile.TemporaryDirectory(prefix='asius-kicad-placement-') as temp:
                exported = export_placement_project(board, name=name, output=Path(temp), ref=ref)
                write_placement(exported / 'placement.svg', folder / exported.name)
            continue
        # Skip unchanged revisions before the expensive native STEP export.
        if ref and '-rev-' in ref:
            letter = ref.rsplit('-rev-', 1)[-1]
            rev_folder = folder / ('rev-' + letter.lower())
            existing = board_record(rev_folder)
            commit = run(['git', '-C', ROOT / 'kicad', 'rev-parse', '--verify', ref + '^{commit}'], capture_output=True).stdout.strip()
            unchanged = existing and existing['source'].get('kicad', {}).get('ref') == ref + '@' + commit and (rev_folder / 'placement.svg').is_file()
        elif not ref:
            rev_folder = folder / ('rev-' + revision(board).lower())
            existing = board_record(rev_folder)
            sources, _ = source_files(board, ROOT)
            unchanged = existing and existing['source'].get('kicad', {}).get('sources') == source_hashes(sources, ROOT) and (rev_folder / 'placement.svg').is_file()
        else:
            unchanged = False
        if unchanged and not (args.refresh_details and existing['source'].get('kicad', {}).get('export_format') != EXPORT_FORMAT):
            print('Unchanged:', folder, ref or revision(board))
            continue
        with tempfile.TemporaryDirectory(prefix='asius-kicad-') as temp:
            options = dict(name=name, output=Path(temp), exclude=tuple(args.exclude))
            exported = historical_project(board, ref, **options) if ref else export_project(board, **options)
            write_revision(exported / 'board.brep.zip', folder / exported.name,
                           update=args.update, keep_geometry=args.keep_geometry, refresh_details=args.refresh_details)


if __name__ == '__main__':
    main()
