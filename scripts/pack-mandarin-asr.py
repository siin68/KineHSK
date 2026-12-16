"""Pack the pinned Vosk Mandarin model for vosk-browser. No network at build time."""
import gzip
import hashlib
import io
from pathlib import Path
import sys
import tarfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
NAME = "vosk-model-small-cn-0.22"
HASH = "3af8b0e7e0f835ae9d414ce5df580237a3cfb08d586c9fbbb0f7ff29ad5b14ba"
source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != HASH:
    raise SystemExit("Unexpected model digest")
dest = ROOT / "public" / "speech" / (NAME + ".tar.gz")
dest.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(source) as archive, gzip.GzipFile(str(dest), "wb", mtime=0, compresslevel=6) as output:
    with tarfile.open(fileobj=output, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        for item in sorted(archive.namelist()):
            data = archive.read(item)
            meta = tarfile.TarInfo("model/" + item.removeprefix(NAME + "/"))
            meta.mtime = 1640995200
            if item.endswith("/"):
                meta.type = tarfile.DIRTYPE
                meta.mode = 0o755
            meta.size = len(data)
            tar.addfile(meta, io.BytesIO(data))
print(dest.name, dest.stat().st_size, hashlib.sha256(dest.read_bytes()).hexdigest())
