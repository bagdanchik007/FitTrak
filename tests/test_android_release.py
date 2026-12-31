from io import BytesIO
from subprocess import CompletedProcess
from zipfile import ZipFile

import pytest

from scripts.check_android_release import verify_native, verify_startup


@pytest.mark.parametrize("prefix", ["", "base/"])
@pytest.mark.parametrize("fault", [None, "only64", "mislabeled", "partial", "empty"])
def test_arm_libraries(prefix, fault):
    with ZipFile(BytesIO(), "w") as archive:
        for abi, kind, machine in [("armeabi-v7a", 1, 40), ("arm64-v8a", 2, 183)]:
            if fault == "empty" or (fault == "only64" and kind == 1):
                continue
            for name in ["reactnative", "hermesvm", "appmodules", "camera"]:
                if fault == "partial" and kind == 1 and name == "camera":
                    continue
                header = bytearray(20)
                header[:4] = b"\x7fELF"
                header[4] = kind
                header[5] = 1
                header[18] = 183 if fault == "mislabeled" else machine
                archive.writestr(f"{prefix}lib/{abi}/lib{name}.so", header)
        if fault:
            with pytest.raises(ValueError):
                verify_native(archive, prefix)
        else:
            verify_native(archive, prefix)


@pytest.mark.parametrize(
    "signature",
    ["", ".method public constructor <init>(I)V", ".method public constructor <init>()V"],
)
def test_room_constructor_in_release(monkeypatch, tmp_path, signature):
    def analyze(args, **kwargs):
        assert args[1:5] == ["dex", "code", "--class", "androidx.work.impl.WorkDatabase_Impl"]
        return CompletedProcess(
            args,
            0,
            stdout=f".class public final Landroidx/work/impl/WorkDatabase_Impl;\n{signature}\n",
        )

    monkeypatch.setattr("scripts.check_android_release.subprocess.run", analyze)
    if signature.endswith("()V"):
        verify_startup(tmp_path / "test.apk")
    else:
        with pytest.raises(ValueError, match="WorkManager"):
            verify_startup(tmp_path / "test.apk")
