"""Workout template pure helpers."""


def normalize_template_name(name: str) -> str:
    cleaned = " ".join(name.strip().split())
    return cleaned[:120] if cleaned else "Untitled template"


def sorted_items(template):
    return sorted(template.items, key=lambda item: item.sort_order)


def total_target_sets(template) -> int:
    return sum(max(0, item.target_sets) for item in template.items)
