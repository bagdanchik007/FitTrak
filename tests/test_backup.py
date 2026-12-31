from types import SimpleNamespace

import pytest

from scripts import backup


@pytest.mark.parametrize("fail_at", [None, "pg_dump", "pg_restore"])
def test_backup_tls_and_partial_files(tmp_path, monkeypatch, fail_at):
    monkeypatch.setattr(
        backup,
        "get_settings",
        lambda: SimpleNamespace(
            database_url="postgresql+asyncpg://tester@db.example/fittrack?ssl=verify-full"
        ),
    )

    def call(args, **kwargs):
        if args[0] == "pg_dump":
            assert kwargs["env"]["PGSSLMODE"] == "verify-full"
            kwargs["stdout"].write(b"test archive")
        if args[0] == fail_at:
            raise OSError("failure")

    monkeypatch.setattr(backup.subprocess, "run", call)
    if fail_at:
        with pytest.raises(OSError):
            backup.backup(tmp_path)
        assert not list(tmp_path.iterdir())
    else:
        backup.backup(tmp_path)
        assert next(tmp_path.glob("*.dump")).read_bytes() == b"test archive"
