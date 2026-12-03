"""KiCad 3D export inputs, including local and installed component models."""
import json
import os
from pathlib import Path
import re

STANDARD_MODELS = Path('/usr/share/kicad/3dmodels')


def model_inputs(board, root):
    sources = {board}
    variables = dict(os.environ)
    config = Path.home() / '.config/kicad/10.0/kicad_common.json'
    if config.is_file():
        variables.update(json.loads(config.read_text()).get('environment', {}).get('vars') or {})
    project = board.with_suffix('.kicad_pro')
    if project.is_file():
        variables.update(json.loads(project.read_text()).get('text_variables') or {})
        sources.add(project)
    variables['KIPRJMOD'] = str(board.parent)
    references = re.findall(r'\(model\s+("(?:[^"\\]|\\.)*")', board.read_text())
    definitions = {}
    missing = []
    for reference in references:
        original = json.loads(reference)
        resolved = original
        for _ in range(10):
            def expand(match):
                name = match[1]
                if re.fullmatch(r'KICAD\d+_3DMODEL_DIR', name) and name not in variables:
                    variables[name] = str(STANDARD_MODELS)
                if name in variables:
                    definitions[name] = str(variables[name])
                return definitions.get(name, match[0])
            expanded = re.sub(r'\$\{([^}]+)\}', expand, resolved)
            if expanded == resolved:
                break
            resolved = expanded
        file = (board.parent / resolved).resolve()
        allowed = file.is_relative_to(root.resolve()) or file.is_relative_to(STANDARD_MODELS.resolve())
        if not allowed or '${' in resolved or file.suffix.lower() not in {'.wrl', '.step', '.stp', '.iges', '.igs', '.stpz'}:
            raise ValueError('A component model is outside the supported model folders: ' + original)
        sources.add(file)
        # KiCad may use a matching VRML/STEP companion from the same library.
        for suffix in ('.wrl', '.step', '.stp'):
            sources.add(file.with_suffix(suffix))
        if not file.is_file():
            missing.append(original)
    return sorted(sources), definitions, sorted(set(missing))
