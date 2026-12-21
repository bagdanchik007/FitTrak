"""Pagination clamp helpers."""

from dataclasses import dataclass

from app.core.limits import DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE


def clamp_limit(limit: int | None, default: int = DEFAULT_PAGE_SIZE) -> int:
    if limit is None or limit <= 0:
        return default
    return max(1, min(int(limit), MAX_PAGE_SIZE))


def clamp_skip(skip: int | None) -> int:
    if skip is None or skip < 0:
        return 0
    return int(skip)


@dataclass(slots=True)
class PageParams:
    skip: int = 0
    limit: int = DEFAULT_PAGE_SIZE

    def __post_init__(self) -> None:
        self.skip = clamp_skip(self.skip)
        self.limit = clamp_limit(self.limit)
