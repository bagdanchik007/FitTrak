"""Read-only Open Food Facts client. One rate budget per application process."""

import asyncio
from collections import OrderedDict, deque
from time import monotonic

import httpx
from fastapi import HTTPException

from app.domain.nutrition.foods import normalize

AGENT = "FitTrack/2.4 (https://github.com/bagdanchik007/FitTrak)"
SEARCH = "https://search.openfoodfacts.org/search"
PRODUCT = "https://world.openfoodfacts.org/api/v3.6/product/"
FIELDS = "code,product_name,product_name_de,product_name_en,generic_name,brands,image_front_small_url,image_front_url,image_url,product_quantity_unit,nutrition_data_per,nutriments"
_cache = OrderedDict()
_calls = {"search": deque(), "product": deque()}
_locks = {k: asyncio.Lock() for k in _calls}


async def fetch(url, params):
    async with httpx.AsyncClient(headers={"User-Agent": AGENT}, timeout=9) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        return response.json()


async def lookup(kind, key):
    async with _locks[kind]:
        now = monotonic()
        cache_key = (kind, key)
        cached = _cache.get(cache_key)
        if cached and now < cached[0]:
            return cached[1]
        calls = _calls[kind]
        while calls and calls[0] <= now - 60:
            calls.popleft()
        if len(calls) >= (10 if kind == "search" else 15):
            raise HTTPException(429, "Suchlimit erreicht")
        calls.append(now)
        try:
            if kind == "search":
                data = await fetch(
                    SEARCH, {"q": key, "page_size": 16, "langs": "de,en", "fields": FIELDS}
                )
                if data.get("timed_out") or not isinstance(data.get("hits"), list):
                    raise ValueError()
                found = {}
                for item in data["hits"]:
                    try:
                        product = normalize(item)
                    except (ValueError, TypeError, KeyError, AttributeError):
                        continue
                    found[product.barcode] = product
                if data["hits"] and not found:
                    raise ValueError()
                result = list(found.values())
            else:
                data = await fetch(PRODUCT + key, {"fields": FIELDS + ",nutrition", "lc": "de"})
                if (data.get("result") or {}).get("id") == "product_not_found":
                    raise HTTPException(404, "Produkt nicht gefunden")
                result = normalize(data["product"])
                if result.barcode.lstrip("0") != key.lstrip("0"):
                    raise ValueError()
        except httpx.HTTPStatusError as exc:
            code = exc.response.status_code
            raise HTTPException(
                code if code in (404, 429) else 503, "Open Food Facts nicht verfügbar"
            ) from exc
        except (httpx.HTTPError, ValueError, TypeError, KeyError, AttributeError) as exc:
            raise HTTPException(503, "Keine verwertbare Antwort von Open Food Facts") from exc
        _cache[cache_key] = (now + 900, result)
        if len(_cache) > 256:
            _cache.popitem(last=False)
        return result
