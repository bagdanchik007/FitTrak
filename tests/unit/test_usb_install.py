import hashlib
from pathlib import Path

import pytest

from scripts import usb_test


def test_usb_package_check(monkeypatch, tmp_path):
    apk = tmp_path / "usb.apk"
    apk.write_bytes(b"test")
    digest = hashlib.sha256(apk.read_bytes()).hexdigest()
    apk.with_suffix(".sha256").write_text(digest)
    monkeypatch.setattr(
        usb_test.subprocess,
        "check_output",
        lambda args: b"package: name='de.fittrak.fittrack.usb' versionCode='40000'",
    )
    usb_test.verify(apk, Path("aapt"))
    apk.write_bytes(b"modified")
    with pytest.raises(ValueError, match="Prüfsumme"):
        usb_test.verify(apk, Path("aapt"))
    apk.write_bytes(b"test")
    monkeypatch.setattr(
        usb_test.subprocess, "check_output", lambda args: b"package: name='de.fittrak.fittrack'"
    )
    with pytest.raises(ValueError, match="Keine FitTrack"):
        usb_test.verify(apk, Path("aapt"))


@pytest.mark.parametrize("abi,success", [(b"arm64-v8a,armeabi-v7a", True), (b"x86_64", False)])
def test_usb_device(monkeypatch, abi, success):
    calls = []

    def command(cmd, **kwargs):
        assert cmd[1] == "-d"
        calls.append(cmd[2:])
        return {
            "get-state": b"device",
            "ro.product.cpu.abilist": abi,
            "ro.build.version.sdk": b"35",
        }.get(cmd[-1], b"")

    monkeypatch.setattr(usb_test, "ready", lambda: True)
    monkeypatch.setattr(usb_test.subprocess, "check_output", command)
    if success:
        usb_test.install(Path("adb"), Path("usb.apk"))
        assert ["install", "-r", "usb.apk"] in calls
        assert ["reverse", "--no-rebind", "tcp:8000", "tcp:8000"] in calls
        assert calls[-1][-1] == "de.fittrak.fittrack.usb/.MainActivity"
    else:
        with pytest.raises(ValueError, match="ARM64"):
            usb_test.install(Path("adb"), Path("usb.apk"))
        assert not any(c[0] == "install" for c in calls)
