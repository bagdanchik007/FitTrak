from uuid import uuid4

from app.api.v1.live import _user_from_token
from app.core.security import create_access_token, create_refresh_token


def test_live_access():
    uid = str(uuid4())
    assert _user_from_token(create_access_token(uid)) == uid
    assert _user_from_token(create_refresh_token(uid)) is None
