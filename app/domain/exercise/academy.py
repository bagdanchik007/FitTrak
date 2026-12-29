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
