"""Editorial drafts shared by movement, keyed by stable catalog keys."""

from app.domain.exercise.academy import LESSONS

_ADVANCED = {
    "Enges Bankdrücken",
    "Barbell Row",
    "Frontkniebeuge",
    "Squat",
    "Pull-Up",
    "Overhead Press",
    "Schrägbankdrücken",
    "Bench Press",
    "Deadlift",
    "Schulterdrücken im Sitzen",
    "Schulterliegestütz",
}
_GROUPS = [
    (
        ["Bench Press", "Kurzhantel-Bankdrücken", "Enges Bankdrücken", "Schrägbankdrücken"],
        "Füße stabil aufstellen und Schulterblätter auf der Bank ablegen.",
        "Gewicht kontrolliert zur Brust führen und hochdrücken.",
        "Gewicht stabilisieren und sicher ablegen.",
        "Gewicht federt von der Brust ab",
        "Last reduzieren und den Richtungswechsel kontrollieren.",
    ),
    (
        [
            "Squat",
            "Kniebeuge ohne Gewicht",
            "Goblet-Kniebeuge",
            "Frontkniebeuge",
            "Kniebeuge am Kabel",
        ],
        "Im stabilen Stand die ganze Fußsohle belasten.",
        "Hüfte und Knie gemeinsam beugen.",
        "Über den ganzen Fuß wieder aufrichten.",
        "Fersen heben ab",
        "Tiefe reduzieren und Fußkontakt halten.",
    ),
    (
        ["Deadlift"],
        "Die Stange über dem Mittelfuß greifen und den Rumpf anspannen.",
        "Die Stange nah am Körper anheben.",
        "Aufrecht stehen und die Last kontrolliert absetzen.",
        "Die Stange driftet nach vorn",
        "Gewicht reduzieren und die Stange nah an den Beinen führen.",
    ),
    (
        [
            "Overhead Press",
            "Schulterdrücken mit Kurzhanteln",
            "Schulterpresse am Gerät",
            "Schulterdrücken im Sitzen",
        ],
        "Griff auf Schulterhöhe und Rumpf stabil halten.",
        "Gewicht nach oben drücken.",
        "Zur Schulterhöhe zurückkehren.",
        "Starkes Hohlkreuz",
        "Last senken und den Rumpf stabilisieren.",
    ),
    (
        ["Barbell Row", "Einarmiges Rudern", "Rudern am Kabel", "Rudern mit Band"],
        "Ausgangsposition mit stabilem Rumpf einnehmen.",
        "Ellenbogen nach hinten führen.",
        "Arme langsam wieder strecken.",
        "Oberkörper schwingt mit",
        "Widerstand reduzieren und den Oberkörper ruhig halten.",
    ),
    (
        ["Pull-Up"],
        "Stange sicher greifen.",
        "Ohne Schwung hochziehen.",
        "Kontrolliert absenken.",
        "Beine schwingen",
        "Eine unterstützte Variante wählen.",
    ),
    (
        [
            "Dumbbell Curl",
            "Langhantel-Curls",
            "Bizepsbeugen am Kabel",
            "Hammerbeugen",
            "Hammerbeugen am Seil",
        ],
        "Oberarme locker am Rumpf halten.",
        "Ellenbogen beugen.",
        "Gewicht langsam zurückführen.",
        "Schwung aus dem Rücken",
        "Weniger Gewicht nutzen und Oberarme ruhig halten.",
    ),
    (
        ["Tricep Pushdown", "Trizepsstrecken"],
        "Oberarme in der angegebenen Position stabilisieren.",
        "Ellenbogen gegen den Widerstand strecken.",
        "Kontrolliert zurückbeugen.",
        "Oberarme wandern",
        "Widerstand verringern und Bewegung im Ellenbogen führen.",
    ),
    (
        ["Liegestütz", "Breiter Liegestütz", "Schulterliegestütz", "Enge Liegestütze"],
        "Hände sicher aufstützen.",
        "Arme kontrolliert beugen.",
        "Boden wegdrücken und die Ausgangshaltung wiederherstellen.",
        "Körper fällt unkontrolliert ab",
        "Bewegungsweg verkürzen und langsamer absenken.",
    ),
    (
        ["Ausfallschritte", "Gehende Ausfallschritte mit Hanteln"],
        "Aufrecht und stabil starten.",
        "Vorwärts treten und beide Knie beugen.",
        "Über den vorderen Fuß aufrichten.",
        "Gleichgewicht geht verloren",
        "Kürzer treten und zuerst ohne Gewicht üben.",
    ),
    (
        ["Rückenheben in Bauchlage", "Bauchpressen", "Beinheben im Liegen", "Beckenheben"],
        "Auf der Matte einrichten und den Nacken entspannen.",
        "Die beschriebene Hebebewegung langsam ausführen.",
        "Kontrolliert zur Matte zurückkehren.",
        "Schwung statt Kontrolle",
        "Mit kleinerem Bewegungsradius beginnen.",
    ),
    (
        ["Diagonales Arm- und Beinheben", "Käferübung"],
        "Rumpf und Becken stabil halten.",
        "Arm und gegenüberliegendes Bein ausstrecken.",
        "Zur Mitte zurückkehren und wechseln.",
        "Das Becken dreht mit",
        "Die Reichweite verringern.",
    ),
    (
        ["Fliegende mit Kurzhanteln", "Butterfly am Gerät"],
        "Schultern stabilisieren und Arme leicht gebeugt halten.",
        "Arme vor der Brust zusammenführen.",
        "Arme kontrolliert öffnen.",
        "Starkes Überdehnen",
        "Nur im angenehmen Bewegungsbereich öffnen.",
    ),
    (
        ["Seitheben", "Seitheben am Kabel"],
        "Arme neben dem Körper halten.",
        "Mit leicht gebeugten Armen seitlich anheben.",
        "Langsam absenken.",
        "Schultern ziehen zu den Ohren",
        "Leichtere Last wählen und Nacken entspannen.",
    ),
    (
        ["Brustpresse am Kabel", "Brustdrücken mit Band"],
        "Griffe auf Brusthöhe halten und Stand stabilisieren.",
        "Beide Hände nach vorn drücken.",
        "Gegen den Zug kontrolliert zurückführen.",
        "Oberkörper kippt",
        "Widerstand reduzieren und Stand prüfen.",
    ),
    (
        ["Dips an der Bank"],
        "Bank gegen Verrutschen sichern und Hände aufstützen.",
        "Ellenbogen vorsichtig beugen.",
        "Zurück in den Stütz drücken.",
        "Schulterbeschwerden in der Tiefe",
        "Abbrechen und eine schmerzfreie Alternative wählen.",
    ),
    (
        ["Schulterheben mit Kurzhanteln", "Schulterheben mit Langhantel"],
        "Gewicht mit langen Armen halten.",
        "Schultern gerade anheben.",
        "Langsam senken.",
        "Schulterkreisen",
        "Die Bewegung senkrecht führen.",
    ),
    (
        ["Wadenheben"],
        "Füße stabil aufsetzen.",
        "Fersen langsam anheben.",
        "Kontrolliert absenken.",
        "Federn",
        "Mit einer festen Stütze langsam arbeiten.",
    ),
]
TECHNIQUE = {
    key: {
        "steps": [start, move, finish],
        "mistake": mistake,
        "correction": fix,
        "level": "Fortgeschritten" if key in _ADVANCED else "Grundlagen",
    }
    for names, start, move, finish, mistake, fix in _GROUPS
    for key in names
}

TECHNIQUE.update(
    {
        k: {
            "steps": [v.start, v.move, v.finish],
            "mistake": v.mistake,
            "correction": v.correction,
            "level": "Fortgeschritten"
            if v.source in {"bar-dip", "romanian-deadlift", "hanging-leg-raise"}
            else "Grundlagen",
        }
        for k, v in LESSONS.items()
    }
)
