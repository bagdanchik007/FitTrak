"""Additional movement definitions. Technique copy is editorial, not medical advice."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Lesson:
    region: str
    equipment: str
    primary: str
    secondary: str
    assisting: str
    purpose: str
    start: str
    move: str
    finish: str
    mistake: str
    correction: str
    source: str


LESSONS = {
    "Rumänisches Kreuzheben": Lesson(
        "legs",
        "barbell",
        "hamstrings glutes",
        "spine",
        "Rückenstrecker",
        "Hüftstreckung mit der Langhantel.",
        "Aufrecht stehen, Stange vor den Oberschenkeln, Knie leicht gebeugt.",
        "Beim Einatmen die Hüfte nach hinten führen. Stange dicht am Bein senken, solange der Rumpf stabil bleibt.",
        "Hüfte strecken, ausatmen und aufrecht stehen.",
        "Stange driftet nach vorn",
        "Der längere Hebel erschwert die Kontrolle. Last reduzieren und die Stange nah am Bein führen.",
        "romanian-deadlift",
    ),
    "Dips am Barren": Lesson(
        "chest",
        "bodyweight",
        "chest triceps",
        "anterior",
        "Vordere Schulter",
        "Drücken im Stütz am Parallelbarren.",
        "Barren sicher greifen und den Stütz stabilisieren.",
        "Einatmen und mit gebeugten Ellenbogen nur so tief sinken, wie die Schultern stabil und schmerzfrei bleiben.",
        "Ausatmen und kontrolliert zurück in den Stütz drücken.",
        "Unkontrolliert absinken",
        "Schwung erschwert das Abbremsen. Bewegungsweg verkürzen und bei Bedarf Unterstützung nutzen.",
        "bar-dip",
    ),
    "Latziehen": Lesson(
        "back",
        "cable",
        "lats",
        "biceps traps",
        "Bizeps, oberer Rücken",
        "Vertikales Ziehen am Kabel.",
        "Sitz und Oberschenkelpolster einstellen. Stange sicher greifen.",
        "Ausatmen, Ellenbogen Richtung Hüfte führen und die Stange vor dem Kopf zur oberen Brust ziehen.",
        "Beim Einatmen die Arme kontrolliert wieder strecken.",
        "Mit dem Oberkörper Schwung holen",
        "Schwung verlagert die Arbeit. Leichter wählen und den Rumpf ruhig halten.",
        "lat-pulldown",
    ),
    "Beinpresse": Lesson(
        "legs",
        "machine",
        "quads glutes",
        "adductors",
        "Adduktoren",
        "Knie und Hüfte gegen die Plattform strecken.",
        "Rücken und Becken anlehnen. Füße vollständig aufsetzen und Sicherung prüfen.",
        "Einatmen, Knie und Hüfte beugen, bis kurz bevor sich das Becken ablöst.",
        "Mit dem ganzen Fuß drücken und ausatmen. Sicherung vor dem Aussteigen einrasten.",
        "Becken hebt vom Polster ab",
        "Die Position wird instabil. Tiefe verringern und Sitz anpassen.",
        "leg-press",
    ),
    "Beinstrecken": Lesson(
        "legs",
        "machine",
        "quads",
        "",
        "Keine weitere Zuordnung",
        "Gezielte Kniestreckung am Gerät.",
        "Knie an der Drehachse ausrichten. Polster oberhalb des Sprunggelenks anlegen.",
        "Ausatmen und Knie im angenehmen Bewegungsbereich strecken.",
        "Einatmen und langsam in die Beugung zurückkehren.",
        "Gewicht hochschleudern",
        "Schwung erschwert die Kontrolle. Gewicht verringern und gleichmäßig strecken.",
        "leg-extension",
    ),
    "Beinbeugen im Liegen": Lesson(
        "legs",
        "machine",
        "hamstrings",
        "calves",
        "Waden",
        "Kniebeugung gegen das Rollenpolster.",
        "In Bauchlage Knie an der Drehachse ausrichten, Rolle oberhalb der Fersen platzieren.",
        "Ausatmen und die Fersen Richtung Gesäß ziehen, solange das Becken aufliegt.",
        "Einatmen und Knie kontrolliert strecken.",
        "Hüfte hebt ab",
        "Das verändert den Bewegungsweg. Last reduzieren und Becken am Polster halten.",
        "lying-leg-curl",
    ),
    "Unterarmstütz": Lesson(
        "core",
        "bodyweight",
        "core",
        "glutes shoulders",
        "Gesäß, Schultern",
        "Rumpf gegen ein Durchhängen stabilisieren.",
        "Ellenbogen unter den Schultern aufsetzen und die Füße aufstellen.",
        "Körper anheben und stabil halten. Ruhig weiteratmen.",
        "Vor Verlust der Spannung Knie absetzen und lösen.",
        "Hüfte sinkt",
        "Die Rumpfspannung lässt nach. Haltezeit verkürzen oder auf den Knien stützen.",
        "plank",
    ),
    "Beinheben im Hang": Lesson(
        "core",
        "bodyweight",
        "hip core",
        "forearms",
        "Unterarme",
        "Hüfte im Hang beugen und das Becken einrollen.",
        "Eine feste Stange sicher greifen und den Hang stabilisieren.",
        "Beim Ausatmen die Beine ohne Schwung anheben und das Becken einrollen, soweit kontrollierbar.",
        "Einatmen und die Beine langsam bis zum ruhigen Hang senken.",
        "Pendeln",
        "Schwung erschwert die Kontrolle. Knie beugen und vor jeder Wiederholung ruhig hängen.",
        "hanging-leg-raise",
    ),
}


COACHING = {
    "Bench Press": {
        "reference": "https://www.strengthlog.com/bench-press/",
        "checks": [
            {
                "issue": "Schultern rollen nach vorn",
                "correction": "Die Auflage wird instabil. Richte die Schulterblätter vor dem Start auf der Bank ein.",
            },
            {
                "issue": "Handgelenke knicken ab",
                "correction": "Die Last liegt hinter dem Unterarm. Positioniere die Stange näher am Handballen über dem Unterarm.",
            },
            {
                "issue": "Stange schwankt",
                "correction": "Ein wechselnder Kontaktpunkt erschwert die Kontrolle. Nutze eine leichtere Last und einen reproduzierbaren Weg.",
            },
            {
                "issue": "Ellenbogen weichen unkontrolliert aus",
                "correction": "Seitliche Kräfte erschweren das Drücken. Passe Griff und Ellenbogen so an, dass die Unterarme die Last stabil tragen.",
            },
            {
                "issue": "Oberer Rücken verliert Kontakt",
                "correction": "Die Stange verliert ihre stabile Basis. Setze sie mit Hilfe sicher ab und richte dich neu ein.",
            },
        ],
    },
    "Deadlift": {
        "reference": "https://www.strengthlog.com/deadlift/",
        "checks": [
            {
                "issue": "Rückenposition verändert sich abrupt",
                "correction": "Die Last ist schwer zu kontrollieren. Verringere das Gewicht und stabilisiere den Rumpf vor dem Anheben.",
            },
            {
                "issue": "Hüfte schießt vor der Stange hoch",
                "correction": "Der Zug verlagert sich. Spanne den Körper vor und drücke mit den Füßen gegen den Boden.",
            },
            {
                "issue": "Fehlende Rumpfspannung",
                "correction": "Die Ausgangsposition geht verloren. Baue Spannung auf, bevor die Scheiben den Boden verlassen.",
            },
            {
                "issue": "Überstreckung am Ende",
                "correction": "Zurücklehnen verschiebt die Balance. Beende die Bewegung aufrecht mit gestreckter Hüfte.",
            },
            {
                "issue": "Last fällt unkontrolliert",
                "correction": "Die Stange kann abweichen. Schiebe zuerst die Hüfte zurück und beuge die Knie, sobald die Stange sie passiert.",
            },
        ],
    },
    "Squat": {
        "reference": "https://www.strengthlog.com/squat/",
        "checks": [
            {
                "issue": "Rumpf kippt plötzlich",
                "correction": "Die Balance verschiebt sich. Wähle eine kontrollierbare Tiefe und halte den Rumpf stabil.",
            },
            {
                "issue": "Knie weichen unkontrolliert aus",
                "correction": "Die Fußbelastung verändert sich. Reduziere die Last und führe die Knie stabil in Richtung der Zehen.",
            },
            {
                "issue": "Zu große Tiefe für die aktuelle Kontrolle",
                "correction": "Die Spannung geht verloren. Stoppe vor diesem Punkt und erweitere die Tiefe schrittweise.",
            },
            {
                "issue": "Stange rutscht",
                "correction": "Die Last wird instabil. Lege die Stange sicher ab und wähle eine feste muskuläre Auflage am oberen Rücken.",
            },
            {
                "issue": "Gleichgewicht geht verloren",
                "correction": "Die Last wandert zur Fußkante. Verringere das Gewicht und halte die ganze Fußsohle belastet.",
            },
        ],
    },
    "Liegestütz": {
        "reference": "https://www.strengthlog.com/push-up/",
        "checks": [
            {
                "issue": "Hüfte weicht nach oben aus",
                "correction": "Das verändert den Schwerpunkt. Halte Schultern, Hüfte und Füße in einer Linie oder stütze die Hände erhöht auf.",
            },
            {
                "issue": "Bewegung wird ungewollt kürzer",
                "correction": "Die Wiederholungen sind schwer vergleichbar. Wähle eine leichtere Variante mit kontrollierbarer Tiefe.",
            },
            {
                "issue": "Hände rutschen",
                "correction": "Die Stützfläche wird unsicher. Nutze einen festen Untergrund und eine stabile, angenehme Handbreite.",
            },
            {
                "issue": "Rumpf verdreht sich",
                "correction": "Eine Seite übernimmt mehr Arbeit. Halte Becken und Brust parallel zum Boden und drücke gleichmäßig.",
            },
        ],
    },
    "Pull-Up": {
        "reference": "https://www.strengthlog.com/pull-up/",
        "checks": [
            {
                "issue": "Bewegungsweg verkürzt sich ungewollt",
                "correction": "Die Wiederholungen sind schwer vergleichbar. Nutze Unterstützung für einen kontrollierten Bewegungsweg.",
            },
            {
                "issue": "Schultern verlieren beim Absenken die Kontrolle",
                "correction": "Die Last wirkt abrupt. Senke dich langsam ab und lasse die Schulterblätter kontrolliert mitbewegen.",
            },
            {
                "issue": "Beine geben Schwung",
                "correction": "Bei strikten Klimmzügen verdeckt Schwung die Zugleistung. Beginne jede Wiederholung aus einer ruhigen Position.",
            },
        ],
    },
}
