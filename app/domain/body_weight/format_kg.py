"""Format kg values for display."""

from decimal import ROUND_HALF_UP, Decimal


def format_kg(value: float | None, *, digits: int = 1) -> str:
    if value is None:
        return "—"
    quantum = Decimal(1).scaleb(-digits)
    rounded = Decimal(str(value)).quantize(quantum, rounding=ROUND_HALF_UP)
    return f"{rounded:.{digits}f} kg"
