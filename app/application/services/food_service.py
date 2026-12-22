from datetime import UTC, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert

from app.infrastructure.database.models.daily import FoodModel
from app.infrastructure.open_food_facts import lookup
from app.schemas.food import Food


def as_food(row):
    return Food(id=row.id, version=row.updated_at.isoformat(), **row.product)


async def by_barcode(db, barcode):
    row = await db.scalar(select(FoodModel).where(FoodModel.barcode == barcode))
    if row and row.updated_at > datetime.now(UTC) - timedelta(days=1):
        return as_food(row)
    product = await lookup("product", barcode)
    stmt = insert(FoodModel).values(barcode=product.barcode, product=product.model_dump())
    stmt = stmt.on_conflict_do_update(
        index_elements=["barcode"],
        set_={"product": stmt.excluded.product, "updated_at": func.now()},
    ).returning(FoodModel)
    return as_food(await db.scalar(stmt.execution_options(populate_existing=True)))


async def by_id(db, food_id):
    row = await db.get(FoodModel, food_id)
    if not row:
        raise HTTPException(404, "Produkt nicht gefunden")
    return as_food(row)
