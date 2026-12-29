"""Local instructions and attribution for unmodified illustrations."""

from app.domain.exercise.academy import LESSONS

GUIDES = {
    "Bench Press": {
        "secondary": "Trizeps, vordere Schulter",
        "description": "Lege dich auf die Flachbank. Senke die Langhantel kontrolliert zur Brust und drücke "
        "sie wieder hoch.",
        "image": "/exercises/ex-68.png",
        "source": "https://wger.de/media/exercise-images/192/Bench-press-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Squat": {
        "secondary": "Gesäß, Rumpf",
        "description": "Lege die Stange auf dem oberen Rücken ab. Beuge Hüfte und Knie und richte dich über den "
        "ganzen Fuß auf.",
    },
    "Deadlift": {
        "secondary": "Gesäß, Beinrückseite",
        "description": "Führe die Langhantel dicht an den Beinen. Strecke Hüfte und Knie gemeinsam und setze sie "
        "kontrolliert ab.",
        "image": "/exercises/ex-145.png",
        "source": "https://wger.de/media/exercise-images/161/Dead-lifts-2.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Overhead Press": {
        "secondary": "Trizeps, Rumpf",
        "description": "Drücke die Stange im Stand von den Schultern über den Kopf. Halte den Rumpf "
        "stabil.",
    },
    "Barbell Row": {
        "secondary": "Bizeps, hintere Schulter",
        "description": "Neige den Oberkörper aus der Hüfte nach vorn. Ziehe die Stange zum Oberbauch und "
        "senke sie langsam.",
        "image": "/exercises/ex-84.png",
        "source": "https://wger.de/media/exercise-images/109/Barbell-rear-delt-row-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Pull-Up": {
        "secondary": "Bizeps, Unterarme",
        "description": "Greife eine feste Klimmzugstange. Ziehe den Körper ohne Schwung nach oben und senke ihn "
        "kontrolliert ab.",
    },
    "Dumbbell Curl": {
        "secondary": "Unterarme",
        "description": "Halte die Oberarme dicht am Körper und beuge die Ellenbogen. Senke die Hanteln "
        "langsam.",
        "image": "/exercises/ex-23.png",
        "source": "https://wger.de/media/exercise-images/81/Biceps-curl-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Tricep Pushdown": {
        "secondary": "Unterarme",
        "description": "Stelle dich an den hohen Kabelzug. Strecke die Ellenbogen nach unten, die "
        "Oberarme bleiben ruhig.",
    },
    "Liegestütz": {
        "secondary": "Trizeps, Rumpf",
        "description": "Halte Schultern, Hüfte und Füße in einer Linie. Senke die Brust zwischen die Hände und "
        "drücke dich hoch.",
    },
    "Breiter Liegestütz": {
        "secondary": "Schultern, Trizeps",
        "description": "Setze die Hände etwas breiter als die Schultern auf. Senke und hebe den Körper "
        "als Einheit.",
    },
    "Kniebeuge ohne Gewicht": {
        "secondary": "Gesäß, Rumpf",
        "description": "Stelle die Füße etwa schulterbreit. Beuge Hüfte und Knie und drücke dich "
        "wieder nach oben.",
    },
    "Ausfallschritte": {
        "secondary": "Gesäß, Rumpf",
        "description": "Mache einen Schritt vorwärts. Beuge beide Knie und drücke dich mit dem vorderen "
        "Fuß zurück.",
    },
    "Rückenheben in Bauchlage": {
        "secondary": "Gesäß, Rumpf",
        "description": "Lege dich auf den Bauch, Blick zur Matte. Hebe den Brustkorb leicht an "
        "und senke ihn wieder ab.",
    },
    "Diagonales Arm- und Beinheben": {
        "secondary": "Gesäß, Rumpf",
        "description": "Strecke im Vierfüßlerstand einen Arm und das gegenüberliegende "
        "Bein. Halte das Becken ruhig und wechsle.",
    },
    "Schulterliegestütz": {
        "secondary": "Trizeps",
        "description": "Schiebe im Stütz die Hüfte nach oben. Beuge die Arme und drücke den Boden "
        "wieder weg.",
    },
    "Enge Liegestütze": {
        "secondary": "Brust, Rumpf",
        "description": "Setze die Hände unter den Schultern auf. Führe die Ellenbogen eng am Körper "
        "entlang.",
    },
    "Bauchpressen": {
        "secondary": "Gerade Bauchmuskeln",
        "description": "Stelle in Rückenlage die Füße auf. Rolle den oberen Rücken von der Matte und langsam "
        "wieder ab.",
    },
    "Beinheben im Liegen": {
        "secondary": "Hüftbeuger",
        "description": "Hebe in Rückenlage beide Beine. Senke sie nur so weit, wie der Rücken stabil "
        "bleibt.",
        "image": "/exercises/ex-139.png",
        "source": "https://wger.de/media/exercise-images/125/Leg-raises-2.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Kurzhantel-Bankdrücken": {
        "secondary": "Trizeps, vordere Schulter",
        "description": "Drücke auf einer Flachbank die Kurzhanteln von Brusthöhe nach oben und "
        "führe sie kontrolliert zurück.",
        "image": "/exercises/ex-113.png",
        "source": "https://wger.de/media/exercise-images/97/Dumbbell-bench-press-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Fliegende mit Kurzhanteln": {
        "secondary": "Vordere Schulter",
        "description": "Öffne auf der Flachbank die leicht gebeugten Arme seitlich und führe "
        "die Hanteln über der Brust zusammen.",
    },
    "Einarmiges Rudern": {
        "secondary": "Bizeps, hintere Schulter",
        "description": "Stütze eine Hand auf der Bank ab. Ziehe die andere Hantel zur Hüfte und wechsle "
        "danach die Seite.",
    },
    "Goblet-Kniebeuge": {
        "secondary": "Gesäß, Rumpf",
        "description": "Halte eine Hantel vor der Brust. Gehe mit aufrechtem Oberkörper in die Knie und "
        "stehe wieder auf.",
    },
    "Schulterdrücken mit Kurzhanteln": {
        "secondary": "Trizeps",
        "description": "Sitze aufrecht auf einer Bank. Drücke die Hanteln von "
        "Schulterhöhe über den Kopf und senke sie langsam.",
        "image": "/exercises/ex-173.png",
        "source": "https://wger.de/media/exercise-images/123/dumbbell-shoulder-press-large-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Seitheben": {
        "secondary": "Seitliche Schulter",
        "description": "Hebe die leicht gebeugten Arme seitlich bis ungefähr auf Schulterhöhe. Vermeide "
        "Schwung.",
        "image": "/exercises/ex-177.png",
        "source": "https://wger.de/media/exercise-images/148/lateral-dumbbell-raises-large-2.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Trizepsstrecken": {
        "secondary": "Schultern",
        "description": "Halte eine Hantel mit beiden Händen über dem Kopf. Beuge und strecke nur die "
        "Ellenbogen.",
    },
    "Langhantel-Curls": {
        "secondary": "Unterarme",
        "description": "Greife die Stange von unten. Beuge die Arme ohne den Oberkörper nach hinten zu "
        "lehnen.",
        "image": "/exercises/ex-27.png",
        "source": "https://wger.de/media/exercise-images/74/Bicep-curls-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Frontkniebeuge": {
        "secondary": "Gesäß, Rumpf",
        "description": "Lege die Langhantel vorn auf den Schultern ab. Halte die Ellenbogen oben und beuge "
        "Hüfte und Knie.",
        "image": "/exercises/ex-149.png",
        "source": "https://wger.de/media/exercise-images/191/Front-squat-1-857x1024.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Enges Bankdrücken": {
        "secondary": "Brust, vordere Schulter",
        "description": "Greife die Stange auf der Flachbank etwa schulterbreit. Drücke mit körpernahen "
        "Ellenbogen.",
        "image": "/exercises/ex-107.png",
        "source": "https://wger.de/media/exercise-images/61/Close-grip-bench-press-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Rudern am Kabel": {
        "secondary": "Bizeps, hintere Schulter",
        "description": "Ziehe den Griff im Sitzen zum Bauch. Halte den Oberkörper ruhig und lasse die "
        "Arme wieder lang werden.",
    },
    "Brustpresse am Kabel": {
        "secondary": "Trizeps, vordere Schulter",
        "description": "Stelle dich zwischen zwei Kabelzüge. Drücke die Griffe auf Brusthöhe nach "
        "vorn und führe sie zurück.",
    },
    "Kniebeuge am Kabel": {
        "secondary": "Gesäß, Rumpf",
        "description": "Halte den tiefen Kabelgriff vor dem Körper. Beuge die Knie und stehe gegen den "
        "Zug wieder auf.",
    },
    "Seitheben am Kabel": {
        "secondary": "Seitliche Schulter",
        "description": "Hebe den Griff am tiefen Kabelzug seitlich bis Schulterhöhe. Wechsle nach dem "
        "Satz die Seite.",
    },
    "Bizepsbeugen am Kabel": {
        "secondary": "Unterarme",
        "description": "Fasse die Stange am tiefen Kabelzug von unten und beuge die Arme ohne "
        "Schwung.",
        "image": "/exercises/ex-19.png",
        "source": "https://wger.de/media/exercise-images/129/Standing-biceps-curl-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Hammerbeugen": {
        "secondary": "Unterarme",
        "description": "Halte die Handflächen zueinander und beuge beide Arme bei ruhigen Oberarmen.",
        "image": "/exercises/ex-47.png",
        "source": "https://wger.de/media/exercise-images/86/Bicep-hammer-curl-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Dips an der Bank": {
        "secondary": "Brust, Schultern",
        "description": "Stütze dich hinter dir auf einer stabilen Bank ab. Beuge die Arme in einem "
        "angenehmen Bereich und drücke dich hoch.",
        "image": "/exercises/ex-35.png",
        "source": "https://wger.de/media/exercise-images/83/Bench-dips-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Schulterheben mit Kurzhanteln": {
        "secondary": "Nacken",
        "description": "Halte die Hanteln seitlich. Hebe die Schultern gerade an und senke "
        "sie wieder.",
        "image": "/exercises/ex-39.png",
        "source": "https://wger.de/media/exercise-images/151/Dumbbell-shrugs-2.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Schulterheben mit Langhantel": {
        "secondary": "Nacken",
        "description": "Halte die Langhantel vor den Oberschenkeln. Hebe und senke die "
        "Schultern bei gestreckten Armen.",
        "image": "/exercises/ex-43.png",
        "source": "https://wger.de/media/exercise-images/150/Barbell-shrugs-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Butterfly am Gerät": {
        "secondary": "Vordere Schulter",
        "description": "Lege die Unterarme an die Polster. Führe sie vor der Brust zusammen und öffne "
        "langsam.",
        "image": "/exercises/ex-111.png",
        "source": "https://wger.de/media/exercise-images/98/Butterfly-machine-2.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Schrägbankdrücken": {
        "secondary": "Trizeps, vordere Schulter",
        "description": "Drücke die Langhantel auf der Schrägbank von der oberen Brust nach oben und "
        "senke sie kontrolliert ab.",
        "image": "/exercises/ex-129.png",
        "source": "https://wger.de/media/exercise-images/41/Incline-bench-press-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Gehende Ausfallschritte mit Hanteln": {
        "secondary": "Gesäß, Rumpf",
        "description": "Trage je eine Hantel seitlich und mache abwechselnd "
        "kontrollierte Ausfallschritte nach vorn.",
        "image": "/exercises/ex-121.png",
        "source": "https://wger.de/media/exercise-images/113/Walking-lunges-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Schulterpresse am Gerät": {
        "secondary": "Trizeps",
        "description": "Stelle den Sitz auf Schulterhöhe der Griffe ein. Drücke nach oben und "
        "kehre langsam zurück.",
        "image": "/exercises/ex-195.png",
        "source": "https://wger.de/media/exercise-images/53/Shoulder-press-machine-2.png",
        "author": "wger.de",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Hammerbeugen am Seil": {
        "secondary": "Unterarme",
        "description": "Halte beide Enden des Seils am tiefen Kabelzug. Beuge die Arme mit einander "
        "zugewandten Handflächen.",
        "image": "/exercises/ex-51.png",
        "source": "https://wger.de/media/exercise-images/138/Hammer-curls-with-rope-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Schulterdrücken im Sitzen": {
        "secondary": "Trizeps",
        "description": "Setze dich mit Rückenlehne auf die Bank. Drücke die Stange von den "
        "Schultern nach oben und senke sie wieder.",
        "image": "/exercises/ex-171.png",
        "source": "https://wger.de/media/exercise-images/119/seated-barbell-shoulder-press-large-1.png",
        "author": "Everkinetic",
        "license": "https://creativecommons.org/licenses/by-sa/3.0/",
    },
    "Wadenheben": {
        "secondary": "Waden",
        "description": "Hebe im Stand die Fersen und senke sie langsam. Nutze bei Bedarf eine feste Stütze.",
    },
    "Beckenheben": {
        "secondary": "Gesäß, Beinrückseite",
        "description": "Stelle in Rückenlage die Füße auf. Hebe das Becken bis zur Linie zwischen Schultern "
        "und Knien.",
    },
    "Käferübung": {
        "secondary": "Tiefe Bauchmuskeln",
        "description": "Strecke in Rückenlage einen Arm und das gegenüberliegende Bein aus. Halte den Rücken "
        "stabil und wechsle.",
    },
    "Rudern mit Band": {
        "secondary": "Bizeps",
        "description": "Fixiere ein Widerstandsband auf Brusthöhe. Ziehe beide Enden zum Körper und lasse "
        "langsam nach.",
    },
    "Brustdrücken mit Band": {
        "secondary": "Trizeps",
        "description": "Fixiere das Band hinter dir auf Brusthöhe. Drücke beide Enden nach vorne "
        "und führe sie zurück.",
    },
}

GUIDES.update({k: {"description": v.purpose, "secondary": v.assisting} for k, v in LESSONS.items()})
