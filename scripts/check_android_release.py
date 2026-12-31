"""Check the self-contained FitTrack 32- and 64-bit ARM build before signing or publishing."""

import argparse
import os
import re
import subprocess
from base64 import b64decode
from pathlib import Path
from zipfile import ZipFile

ASSETS = Path(__file__).resolve().parents[1] / "frontend" / "public"


# ELF class and e_machine, both Android ARM variants are little-endian.
ARM = {"armeabi-v7a": (1, 40), "arm64-v8a": (2, 183)}


def verify_native(archive: ZipFile, prefix: str) -> None:
    binaries = {abi: set() for abi in ARM}
    for path in archive.namelist():
        if not path.startswith(prefix + "lib/") or not path.endswith(".so"):
            continue
        _, abi, name = path.removeprefix(prefix).split("/")
        if abi not in ARM or name in binaries[abi]:
            raise ValueError(f"Unexpected native library {path}")
        with archive.open(path) as file:
            header = file.read(20)
        if (
            len(header) < 20
            or header[:4] != b"\x7fELF"
            or header[5] != 1
            or (header[4], int.from_bytes(header[18:20], "little")) != ARM[abi]
        ):
            raise ValueError(f"Incorrect architecture for {path}")
        binaries[abi].add(name)
    missing = binaries["arm64-v8a"] ^ binaries["armeabi-v7a"]
    if missing:
        raise ValueError(f"Missing ARM counterparts: {sorted(missing)}")
    if not {"libreactnative.so", "libhermesvm.so", "libappmodules.so"} <= binaries["arm64-v8a"]:
        raise ValueError("Missing native runtime")
    print(f"{len(binaries['arm64-v8a'])} shared libraries per ARM architecture")


def verify_startup(path: Path) -> None:
    """Check the final DEX, since R8 can remove a constructor used only by Room."""
    tool = "apkanalyzer.bat" if os.name == "nt" else "apkanalyzer"
    home = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
    if home:
        tool = str(Path(home) / "cmdline-tools" / "latest" / "bin" / tool)
    result = subprocess.run(
        [
            tool,
            "dex",
            "code",
            "--class",
            "androidx.work.impl.WorkDatabase_Impl",
            str(path.resolve()),
        ],
        capture_output=True,
        check=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if not re.search(r"^\.method public (?:\w+ )*<init>\(\)V\s*$", result.stdout, re.MULTILINE):
        raise ValueError("WorkManager cannot start: missing WorkDatabase_Impl() in APK")
    print("WorkManager database constructor OK")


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
        verify_native(archive, prefix)
        if any(
            Path(name).name.startswith(".env") or name.endswith((".p12", ".jks", ".keystore"))
            for name in archive.namelist()
        ):
            raise ValueError("Unexpected configuration or signing file")
    if path.suffix == ".apk":
        verify_startup(path)
    print(f"{path.name} OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api", required=True)
    parser.add_argument("packages", nargs="+", type=Path)
    args = parser.parse_args()
    for package in args.packages:
        verify(package, args.api)
