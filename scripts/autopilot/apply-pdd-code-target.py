# Prompt: prompts/verification-runtime.prompt.md

"""Reversible, version-pinned PDD gate correction: code scenarios only."""
import json
import os
from pathlib import Path
from stat import S_IMODE
import sys
from tempfile import NamedTemporaryFile

OLD = b"[pddBin, 'test']"
NEW = b"[pddBin, 'test', '--target', 'code']"

def apply(package_root):
    root = Path(package_root).resolve(strict=True)
    manifest = root / 'package.json'
    if not manifest.resolve(strict=True).is_relative_to(root):
        raise ValueError('Manifest must remain inside the package')
    if json.loads(manifest.read_bytes()).get('version') != '0.1.57':
        raise ValueError('Refusing an unreviewed PDD version')
    target = root/'src/autopilot/verify-gate.mjs'
    if target.is_symlink() or not target.resolve(strict=True).is_relative_to(root):
        raise ValueError('Gate must be a regular file inside the package')
    source = target.read_bytes()
    patched = source.count(NEW) == 1 and OLD not in source
    if not patched and (source.count(OLD) != 1 or NEW in source):
        raise ValueError('Refusing an unrecognized gate shape')
    original = source.replace(NEW, OLD, 1) if patched else source
    backup = target.with_name(target.name + '.rugbynow-original')
    if backup.is_symlink() or (backup.exists() and backup.read_bytes() != original):
        raise ValueError('Original backup conflicts; manual review required')
    if patched:
        return False
    if not backup.exists():
        with backup.open('xb') as out:
            out.write(original)
    mode = S_IMODE(target.stat().st_mode)
    with NamedTemporaryFile(dir=target.parent, prefix=target.name + '.rugbynow-tmp-', delete=False) as out:
        temporary = Path(out.name)
        try:
            out.write(source.replace(OLD, NEW, 1))
            os.fchmod(out.fileno(), mode)
            out.close()
            os.replace(temporary, target)
        finally:
            temporary.unlink(missing_ok=True)
    return True

if __name__ == '__main__':
    if len(sys.argv) != 2:
        print('Usage: apply-pdd-code-target.py PACKAGE_ROOT',file=sys.stderr)
        raise SystemExit(2)
    try:
        print('Applied code-only gate correction' if apply(sys.argv[1]) else 'Code-only gate correction already present')
    except (OSError,ValueError) as error:
        print(str(error),file=sys.stderr)
        raise SystemExit(1)
