from collections import defaultdict


def schedule(options, exercises):
    pool = defaultdict(list)
    for ex in exercises:
        if ex.equipment in options.equipment and ex.muscle_group and ex.name != "Pull-Up":
            pool[ex.muscle_group].append(ex.id)
    sets = {"Einstieg": 2, "Geübt": 3, "Fortgeschritten": 4}[options.level]
    reps = {"Kraft": 5, "Muskelaufbau": 10, "Kraftausdauer": 15}[options.goal]
    groups = ["legs", "chest", "back", "core", "shoulders", "biceps", "triceps"]
    groups = [g for g in groups if pool[g]] or sorted(g for g in pool if pool[g])
    for i in range(options.days):
        # Alternate lower body / upper body if both have enough movements.
        split = [["legs", "core", "back"], ["chest", "shoulders", "triceps", "biceps"]]
        focus = [g for g in split[i % 2] if pool[g]] if options.days >= 4 else []
        selected = (
            focus if len(focus) >= 2 else groups[:3] + groups[3 + i % max(1, len(groups) - 3) :][:1]
        )
        yield [
            (pool[g][(i // 2 if len(focus) >= 2 else i) % len(pool[g])], sets, reps)
            for g in selected
        ]


def progression(rows):
    # Compare the top load and reps at that load on the last two training days.
    history = defaultdict(dict)
    for row in rows:
        day = history[row.exercise_id]
        performance = (row.weight_kg or 0, row.reps)
        day[row.performed_at] = max(performance, day.get(row.performed_at, (0, 0)))
    result = {}
    for key, days in history.items():
        dates = sorted(days, reverse=True)
        kg, reps = days[dates[0]]
        last = (
            f"{kg:g} kg × {reps}".replace(".", ",")
            if kg
            else f"{reps} Wiederholungen ohne Gewichtsangabe oder Zusatzlast"
        )
        if len(days) < 2:
            tip = "Erster Trainingstag. Wiederhole die Leistung als Vergleich."
        elif (kg, reps) < days[dates[1]]:
            tip = "Unter dem vorherigen Tagesbestwert. Festige zuerst die aktuelle Leistung."
        elif kg and reps >= 12:
            tip = "Mindestens 12 Wiederholungen und stabil. Bei sauberer Technik die kleinste Gewichtsstufe mehr versuchen."
        else:
            tip = "Leistung gehalten oder verbessert. Versuche bei sauberer Technik eine Wiederholung mehr."
        result[key] = f"Zuletzt {last}. {tip}"
    return result
