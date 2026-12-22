from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Path, Query

from app.application.services.food_service import by_barcode, by_id
from app.core.dependencies import CurrentUserId, DbSession
from app.infrastructure.open_food_facts import lookup
from app.schemas.food import Food, Product

router = APIRouter(prefix="/foods", tags=["Lebensmittel"])


@router.get("/search")
async def search(
    user_id: CurrentUserId, q: Annotated[str, Query(min_length=2, max_length=100)]
) -> list[Product]:
    term = " ".join(q.split()).casefold()
    if len(term) < 2:
        raise HTTPException(422, "Suchbegriff zu kurz")
    return await lookup("search", term)


@router.get("/barcode/{barcode}")
async def barcode_lookup(
    user_id: CurrentUserId,
    db: DbSession,
    barcode: Annotated[str, Path(pattern=r"^(?:[0-9]{8}|[0-9]{12,14})$")],
) -> Food:
    return await by_barcode(db, barcode)


@router.get("/{food_id}")
async def detail(food_id: UUID, user_id: CurrentUserId, db: DbSession) -> Food:
    return await by_id(db, food_id)
