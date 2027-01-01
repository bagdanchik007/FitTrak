import httpx
import pytest

from scripts.check_deployment import API, SITE, verify


@pytest.mark.parametrize("failure", ["", "db", "auth", "cors", "spa", "asset"])
def test_deployment(failure):
    def handle(request):
        assert request.method in {"GET", "OPTIONS"}
        url = str(request.url)
        if url == API + "/health":
            return httpx.Response(200, json={"status": "healthy"})
        if url == API + "/health/ready":
            return httpx.Response(200, json={"status": "down" if failure == "db" else "ready"})
        if url == API + "/notifications":
            return httpx.Response(200 if failure == "auth" else 401)
        if url == API + "/auth/login":
            assert request.method == "OPTIONS" and request.headers["origin"] == SITE
            origin = "*" if failure == "cors" else SITE
            return httpx.Response(200, headers={"access-control-allow-origin": origin})
        if url == SITE + "/assets/app.js":
            return httpx.Response(200, text="localhost" if failure == "asset" else API)
        assert url in {SITE + "/", SITE + "/login"}
        if url.endswith("/login") and failure == "spa":
            return httpx.Response(200, text="")
        return httpx.Response(200, text='<script src="/assets/app.js"></script>')

    with httpx.Client(transport=httpx.MockTransport(handle)) as client:
        if failure:
            with pytest.raises(RuntimeError):
                verify(client)
        else:
            verify(client)
