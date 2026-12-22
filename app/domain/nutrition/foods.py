"""Normalize OFF's search and v3 product representations."""

import math
import re
from decimal import ROUND_HALF_UP, Decimal

from app.schemas.daily import Meal
from app.schemas.food import Portion, Product

KEYS = {
    "kcal": "energy-kcal",
    "protein": "proteins",
    "carbs": "carbohydrates",
    "fat": "fat",
    "sugar": "sugars",
    "salt": "salt",
    "fiber": "fiber",
    "saturated": "saturated-fat",
}
CORE = ("kcal", "protein", "carbs", "fat")


def value(raw, limit):
    if isinstance(raw, bool):
        return None
    try:
        number = float(raw)
    except (ValueError, TypeError, OverflowError):
        return None
    return round(number, 5) if math.isfinite(number) and 0 <= number <= limit else None


def normalize(p: dict) -> Product:
    agg = (p.get("nutrition") or {}).get("aggregated_set") or {}
    basis = agg.get("per") or p.get("nutrition_data_per")
    pack = p.get("product_quantity_unit")
    unit = {"100ml": "ml", "100g": "g"}.get(basis)
    # Older OFF records use the suffix 100g for both liquids and solids.
    confirm = unit == "g" and pack == "ml"
    if confirm:
        unit = "ml"
    nutrients = agg.get("nutrients") or {}

    def read(key, expected, limit):
        if agg:
            item = nutrients.get(key) or {}
            if (
                item.get("unit") != expected
                or item.get("source") == "estimate"
                or item.get("modifier") in ("<", ">")
            ):
                return None
            return value(item.get("value"), limit)
        return value((p.get("nutriments") or {}).get(key + "_100g"), limit)

    data = {
        name: read(key, "kcal" if name == "kcal" else "g", 1000 if name == "kcal" else 100)
        for name, key in KEYS.items()
    }
    if data["kcal"] is None:
        kj = read("energy-kj", "kJ", 4184)
        if kj is not None:
            data["kcal"] = round(kj / 4.184, 5)
    warning = None
    if not unit:
        warning = "Bezugsmenge unklar. Bitte Packung prüfen und manuell eintragen."
    elif any(data[k] is None for k in CORE):
        warning = "Kalorien oder Makros fehlen. Bitte manuell eintragen."
    elif (
        (unit == "g" and sum(data[k] for k in CORE[1:]) > 102)
        or (data["sugar"] or 0) > data["carbs"] + 1
        or (data["saturated"] or 0) > data["fat"] + 1
        or (data["kcal"] == 0 and sum(data[k] for k in CORE[1:]) > 1)
    ):
        warning = "Widersprüchliche Nährwerte. Bitte Packung prüfen."
    brand = p.get("brands")
    if isinstance(brand, list):
        brand = ", ".join(re.sub("^[a-z]{2}:", "", s) for s in brand if isinstance(s, str))
    image = p.get("image_front_small_url") or p.get("image_front_url") or p.get("image_url")
    name = next(
        (
            v.strip()
            for k in ("product_name_de", "product_name", "product_name_en", "generic_name")
            if isinstance(v := p.get(k), str) and v.strip()
        ),
        None,
    )
    if not name:
        raise ValueError("Kein Produktname")
    return Product(
        barcode=str(p["code"]),
        name=name[:250],
        brand=brand or None,
        unit=unit,
        confirm_unit=confirm,
        warning=warning,
        image_url=image
        if isinstance(image, str) and image.startswith("https://images.openfoodfacts.org/")
        else None,
        **data,
    )


def portion(product: Product, body: Portion) -> Meal:
    if (
        product.warning
        or body.quantity_unit != product.unit
        or (product.confirm_unit and not body.confirmed)
    ):
        raise ValueError("Ungeeignete Bezugsmenge")

    def scale(key):
        n = Decimal(str(getattr(product, key))) * Decimal(str(body.quantity)) / 100
        return float(n.quantize(Decimal("1" if key == "kcal" else "0.01"), rounding=ROUND_HALF_UP))

    label = product.name + (" · " + product.brand if product.brand else "")
    return Meal(name=label[:120], meal_type=body.meal_type, **{k: scale(k) for k in CORE})
