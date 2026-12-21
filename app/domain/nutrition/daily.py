def maintenance(weight, height, age, sex, activity):
    resting = 10 * weight + 6.25 * height - 5 * age + (5 if sex == "m" else -161)
    return round(max(0, resting) * {"low": 1.2, "medium": 1.5, "high": 1.75}[activity])


def nutrients(meals):
    return {
        key: round(sum(getattr(m, key) for m in meals), 2)
        for key in ("kcal", "protein", "carbs", "fat")
    }
