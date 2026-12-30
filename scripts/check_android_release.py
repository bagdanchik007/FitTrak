"""Check the self-contained FitTrack ARM64 build before signing or publishing."""

import argparse
from base64 import b64decode
from pathlib import Path
from zipfile import ZipFile

ASSETS = Path(__file__).resolve().parents[1] / "frontend" / "public"


def verify(path: Path, api_url: str) -> None:
    prefix = "base/" if path.suffix == ".aab" else ""
    if not api_url.startswith("https://"):
        raise ValueError("Release requires an HTTPS API")
    with ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise ValueError("Damaged archive")
        bundle = archive.read(prefix + "assets/index.android.bundle")
        if api_url.encode() not in bundle:
            raise ValueError("Missing production API")
        for page, model in (("motion", "movements"), ("anatomy", "muscular-2026")):
            html = archive.read(prefix + f"assets/fittrack/{page}.html")
            data = html.partition(b'id="model">')[2].partition(b"<")[0]
            if b64decode(data, validate=True) != (ASSETS / f"{model}.glb").read_bytes():
                raise ValueError(f"Incorrect embedded {page} model")
        abis = {
            name.removeprefix(prefix).split("/")[1]
            for name in archive.namelist()
            if name.startswith(prefix + "lib/") and name.endswith(".so")
        }
        if abis != {"arm64-v8a"}:
            raise ValueError(f"Unexpected ABIs {abis}")
        if any(
            Path(name).name.startswith(".env") or name.endswith((".p12", ".jks", ".keystore"))
            for name in archive.namelist()
        ):
            raise ValueError("Unexpected configuration or signing file")
    print(f"{path.name} OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api", required=True)
    parser.add_argument("packages", nargs="+", type=Path)
    args = parser.parse_args()
    for package in args.packages:
        verify(package, args.api)
