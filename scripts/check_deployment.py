"""Read-only checks for the public FitTrack deployment. No test accounts."""

import re
import time

import httpx

SITE = "https://fittrak-bagdanchik007.pages.dev"
API = "https://fittrak-api-bagdanchik007.onrender.com/api/v1"


def verify(client: httpx.Client) -> None:
    start = time.monotonic()
    for path, state in [("/health", "healthy"), ("/health/ready", "ready")]:
        response = client.get(API + path)
        response.raise_for_status()
        if response.json().get("status") != state:
            raise RuntimeError(f"Unexpected response from {path}")
        print(f"{path} OK after {time.monotonic() - start:.2f}s")

    if client.get(API + "/notifications").status_code != 401:
        raise RuntimeError("Unexpected response for anonymous notification request")
    cors = client.options(
        API + "/auth/login",
        headers={
            "Origin": SITE,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,authorization",
        },
    )
    cors.raise_for_status()
    if cors.headers.get("access-control-allow-origin") != SITE:
        raise RuntimeError("CORS origin mismatch")
    print("Notifications and CORS OK")

    index = client.get(SITE + "/").raise_for_status().text
    script = re.search(r'<script[^>]+src="(/assets/[a-zA-Z0-9_.-]+[.]js)"', index)
    if not script or script.group(1) not in client.get(SITE + "/login").raise_for_status().text:
        raise RuntimeError("Inconsistent Pages entry point")
    if API not in client.get(SITE + script.group(1)).raise_for_status().text:
        raise RuntimeError("Web build targets a different API")
    print("Pages routing and API URL OK")


if __name__ == "__main__":
    with httpx.Client(timeout=95, follow_redirects=False) as live:
        verify(live)
