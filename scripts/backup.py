"""Run with python -m scripts.backup D:\\PrivateBackups and a matching pg_dump."""

import os
import subprocess
import sys
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy.engine import make_url

from app.core.config import get_settings


def backup(destination: Path):
    directory = destination.resolve()
    if directory.is_relative_to(Path(__file__).resolve().parents[1]):
        raise ValueError("Backups außerhalb des Projekts speichern")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    target = directory / datetime.now(UTC).strftime("fittrack-%Y%m%dT%H%M%S%fZ.dump")
    url = make_url(get_settings().database_url)
    env = dict(
        os.environ,
        PGUSER=url.username or "",
        PGHOST=url.host or "localhost",
        PGPORT=str(url.port or 5432),
        PGDATABASE=url.database or "",
        PGPASSWORD=url.password or "",
    )
    with target.open("xb") as stream:
        if os.name != "nt":
            os.fchmod(stream.fileno(), 0o600)
        subprocess.run(
            ["pg_dump", "-Fc", "--no-owner", "--no-acl"], env=env, stdout=stream, check=True
        )
    subprocess.run(["pg_restore", "--list", str(target)], stdout=subprocess.DEVNULL, check=True)
    print(target)


if __name__ == "__main__":
    backup(Path(sys.argv[1]))
