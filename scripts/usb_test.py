"""Install the local FitTrack test APK on one authorized USB device."""

import hashlib
import os
import subprocess
import sys
import time
from pathlib import Path

import httpx

PACKAGE = "de.fittrak.fittrack.usb"
ROOT = Path(__file__).resolve().parents[1]


def verify(apk: Path, aapt: Path) -> None:
    with apk.open("rb") as stream:
        actual = hashlib.file_digest(stream, "sha256").hexdigest()
    if actual != apk.with_suffix(".sha256").read_text(encoding="ascii").strip().lower():
        raise ValueError("APK-Prüfsumme stimmt nicht.")
    info = subprocess.check_output([aapt, "dump", "badging", apk])
    if not info.startswith(f"package: name='{PACKAGE}'".encode()):
        raise ValueError("Keine FitTrack-USB-Version.")
    print("USB-Paket und Prüfsumme geprüft.")


def ready() -> bool:
    try:
        with httpx.Client(
            base_url="http://127.0.0.1:8000/api/v1/", trust_env=False, timeout=3
        ) as c:
            return c.get("health").json()["app"] == "FitTrack" and c.get("health/ready").is_success
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return False


def install(adb: Path, apk: Path) -> None:
    def run(*args):
        return subprocess.check_output([adb, "-d", *args], stderr=subprocess.STDOUT).strip()

    if run("get-state") != b"device":
        raise ValueError("Genau ein autorisiertes Android-Gerät per USB verbinden.")
    if b"arm64-v8a" not in run("shell", "getprop", "ro.product.cpu.abilist").split(b","):
        raise ValueError("Dieses Gerät unterstützt die ARM64-APK nicht.")
    if int(run("shell", "getprop", "ro.build.version.sdk")) < 26:
        raise ValueError("Android 8 oder neuer erforderlich.")
    process = None
    if not ready():
        process = subprocess.Popen(
            [
                sys.executable,
                "-m",
                "uvicorn",
                "app.main:app",
                "--host",
                "127.0.0.1",
                "--port",
                "8000",
                "--no-access-log",
            ],
            cwd=ROOT,
        )
    try:
        if process:
            for _ in range(60):
                if process.poll() is not None:
                    raise ValueError(
                        "Backendstart fehlgeschlagen. Port 8000 und PostgreSQL prüfen."
                    )
                if ready():
                    break
                time.sleep(0.5)
            else:
                raise ValueError("Backend ist nicht bereit.")
        run("install", "-r", str(apk))
        existing = run("reverse", "--list").splitlines()
        for row in existing:
            fields = row.split()
            if len(fields) >= 2 and fields[-2] == b"tcp:8000":
                if fields[-1] != b"tcp:8000":
                    raise ValueError("Geräteport 8000 wird bereits anderweitig verwendet.")
                break
        else:
            run("reverse", "--no-rebind", "tcp:8000", "tcp:8000")
        run("shell", "am", "start", "-n", PACKAGE + "/.MainActivity")
        print("FitTrack USB installiert. Start angefordert. Nur ein Testkonto verwenden.")
        if process:
            input("Zum Beenden des lokalen Backends Eingabe drücken. ")
    finally:
        if process and process.poll() is None:
            process.terminate()
            process.wait()


if __name__ == "__main__":
    try:
        sdk = Path(os.environ["ANDROID_HOME"])
        package = Path(os.environ["LOCALAPPDATA"]) / "FitTrack" / "APK" / "FitTrack-USB-arm64.apk"
        verify(package, sdk / "build-tools/37.0.0/aapt.exe")
        if "--check" not in sys.argv:
            install(sdk / "platform-tools/adb.exe", package)
    except subprocess.CalledProcessError:
        sys.exit(
            "Android-Befehl fehlgeschlagen. USB-Debugging, Freigabe und installierte Version prüfen."
        )
    except (OSError, KeyError, ValueError) as error:
        sys.exit(str(error))
