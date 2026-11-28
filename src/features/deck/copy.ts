export type DeckLanguage = "en" | "es" | "de" | "fr";

interface DeckSlide {
  nav: string;
  title: string;
  body: string;
  panelTitle: string;
  rows: { label: string; value: string }[];
  note: string;
}

interface DeckCopy {
  deck: string;
  back: string;
  next: string;
  previous: string;
  language: string;
  slide: string;
  print: string;
  team: string;
  benchmarkLink: string;
  slides: DeckSlide[];
}

export const deckCopy: Record<DeckLanguage, DeckCopy> = {
  en: {
    team: "Kaggle team",
    benchmarkLink: "Benchmark details (demo sign-in)",
    print: "Print slides",
    deck: "ARCA for Galaxus",
    back: "Back to ARCA",
    next: "Next",
    previous: "Previous",
    language: "Language",
    slide: "Slide",
    slides: [
      {
        nav: "The gallery",
        title: "Which photo should shoppers see first?",
        body: "A product can arrive with a front view, a detail shot and a photo of the box. They share a catalogue entry, but each answers a different question.",
        panelTitle: "Three questions in one gallery",
        rows: [
          { label: "What am I buying?", value: "Full product" },
          { label: "Will this connector fit?", value: "Detail close-up" },
          { label: "How is it packaged?", value: "Packaging" },
        ],
        note: "ARCA gives Galaxus editors a way to find the view they need.",
      },
      {
        nav: "The labels",
        title: "Six labels describe one photograph.",
        body: "Picture a front-facing speaker on white with its dimensions written in German. The Galaxus vocabulary captures both the view and the information printed over it.",
        panelTitle: "An example annotation",
        rows: [
          { label: "Subject", value: "Full product" },
          { label: "Background", value: "White" },
          { label: "Perspective", value: "Front, head-on" },
          { label: "People", value: "None" },
          { label: "Overlay type", value: "Technical specifications" },
          { label: "Text language", value: "German" },
        ],
        note: "Illustrative labels for a hypothetical image.",
      },
      {
        nav: "The review",
        title: "Keep the original image beside the decision.",
        body: "Oblique gives Apertus v1.5 8B the photo and a fixed vocabulary of 41 classes. A single model pass scores the permitted answer tokens for each of the six fields. The editor sees the original suggestion and can correct it in their own session.",
        panelTitle: "A catalogue review",
        rows: [
          { label: "Inspect", value: "Original image and product context" },
          { label: "Classify", value: "Six proposed labels" },
          { label: "Review", value: "Editor’s decision and corrections" },
        ],
        note: "Keeping the proposal and the correction makes disagreements inspectable.",
      },
      {
        nav: "Local evidence",
        title: "What do we lose with fewer training photos?",
        body: "We fitted classifiers on a frozen DINOv2 image encoder. The full set scored higher than a 30% sample selected to preserve rare labels. Both faced the same 1,455 held-out products.",
        panelTitle: "Mean macro F1 across six fields",
        rows: [
          { label: "Full set · 9,487 images", value: "0.57243" },
          { label: "Rare-class sample · 2,846 images", value: "0.55105" },
        ],
        note: "Local DINOv2 experiment. Official Apertus performance requires a separate evaluation.",
      },
      {
        nav: "Original vs. augmented",
        title: "Does mirroring change the baseline?",
        body: "We added 404 mirrored training views and swapped the left and right perspective labels. Both runs used the same 2,382 untouched images from 1,455 held-out products.",
        panelTitle: "Mean macro F1 · product-type control",
        rows: [
          {
            label: "Original · 9,487 fitting views",
            value: "0.378198",
          },
          {
            label: "Augmented · 9,891 fitting views",
            value: "0.378980",
          },
        ],
        note: "This control predicts from product type alone. Its small gain cannot establish that the image model improved.",
      },
      {
        nav: "The pilot",
        title: "Test Oblique in a catalogue review pilot.",
        body: "Start with a small, supervised queue. Measure which labels editors correct and how long a review takes before choosing what to automate.",
        panelTitle: "Pilot milestones",
        rows: [
          {
            label: "Benchmark",
            value: "Evaluate Apertus on held-out products",
          },
          { label: "Review", value: "Log corrections by label and image type" },
          {
            label: "Decide",
            value: "Use measured errors to set review thresholds",
          },
        ],
        note: "The catalogue team defines which decisions require an editor.",
      },
    ],
  },
  es: {
    team: "Equipo de Kaggle",
    benchmarkLink: "Detalles del resultado (acceso de demostración)",
    print: "Imprimir diapositivas",
    deck: "ARCA para Galaxus",
    back: "Volver a ARCA",
    next: "Siguiente",
    previous: "Anterior",
    language: "Idioma",
    slide: "Diapositiva",
    slides: [
      {
        nav: "La galería",
        title: "¿Qué foto debería ver primero quien compra?",
        body: "Un producto puede llegar con una vista frontal, una foto de detalle y otra de la caja. Comparten ficha de catálogo, pero cada una responde a una pregunta distinta.",
        panelTitle: "Tres preguntas en una galería",
        rows: [
          { label: "¿Qué voy a comprar?", value: "Producto completo" },
          { label: "¿Encaja este conector?", value: "Detalle en primer plano" },
          { label: "¿Cómo viene embalado?", value: "Embalaje" },
        ],
        note: "ARCA ayuda al equipo de catálogo de Galaxus a encontrar la vista que necesita.",
      },
      {
        nav: "Las etiquetas",
        title: "Seis etiquetas describen una fotografía.",
        body: "Imagina un altavoz de frente sobre fondo blanco, con sus medidas en alemán. El vocabulario de Galaxus recoge tanto la vista como la información superpuesta.",
        panelTitle: "Ejemplo de anotación",
        rows: [
          { label: "Sujeto", value: "Producto completo" },
          { label: "Fondo", value: "Blanco" },
          { label: "Perspectiva", value: "De frente" },
          { label: "Personas", value: "Ninguna" },
          {
            label: "Tipo de texto superpuesto",
            value: "Especificaciones técnicas",
          },
          { label: "Idioma del texto", value: "Alemán" },
        ],
        note: "Etiquetas ilustrativas para una imagen hipotética.",
      },
      {
        nav: "La revisión",
        title: "La imagen original acompaña a la decisión.",
        body: "Oblique entrega a Apertus v1.5 8B la foto y un vocabulario fijo de 41 clases. En una sola pasada, el modelo puntúa los códigos permitidos de cada uno de los seis campos. El equipo puede consultar y corregir la propuesta original en su propia sesión.",
        panelTitle: "Revisión de catálogo",
        rows: [
          {
            label: "Inspeccionar",
            value: "Imagen original y contexto del producto",
          },
          { label: "Clasificar", value: "Seis etiquetas propuestas" },
          { label: "Revisar", value: "Decisión y correcciones del equipo" },
        ],
        note: "Conservar la propuesta y la corrección permite estudiar las discrepancias.",
      },
      {
        nav: "Prueba local",
        title: "¿Qué perdemos si entrenamos con menos fotos?",
        body: "Entrenamos clasificadores con un codificador visual DINOv2 congelado. El conjunto completo superó a una muestra del 30 % que conservaba las etiquetas raras. Ambos se evaluaron con los mismos 1455 productos reservados.",
        panelTitle: "Media del macro-F1 de los seis campos",
        rows: [
          { label: "Conjunto completo · 9487 imágenes", value: "0.57243" },
          {
            label: "Muestra con clases raras · 2846 imágenes",
            value: "0.55105",
          },
        ],
        note: "Experimento local con DINOv2. El rendimiento oficial de Apertus requiere otra evaluación.",
      },
      {
        nav: "Original y ampliado",
        title: "¿Qué cambia al reflejar las fotos?",
        body: "Añadimos 404 vistas de entrenamiento reflejadas e invertimos las etiquetas de perspectiva izquierda y derecha. Las dos pruebas usaron las mismas 2382 imágenes sin modificar de 1455 productos reservados.",
        panelTitle: "Media del macro-F1 · control por tipo de producto",
        rows: [
          {
            label: "Original · 9487 vistas de entrenamiento",
            value: "0.378198",
          },
          {
            label: "Ampliado · 9891 vistas de entrenamiento",
            value: "0.378980",
          },
        ],
        note: "El control solo usa el tipo de producto. Esta pequeña diferencia no demuestra que el modelo visual haya mejorado.",
      },
      {
        nav: "El piloto",
        title: "Probar Oblique en la revisión del catálogo.",
        body: "Empezamos con un pequeño lote supervisado. Medimos qué etiquetas se corrigen y cuánto tarda la revisión antes de elegir qué automatizar.",
        panelTitle: "Hitos del piloto",
        rows: [
          { label: "Evaluar", value: "Medir Apertus con productos reservados" },
          {
            label: "Revisar",
            value: "Registrar correcciones por etiqueta y tipo de imagen",
          },
          {
            label: "Decidir",
            value: "Fijar umbrales de revisión según los errores observados",
          },
        ],
        note: "El equipo de catálogo decide cuándo hace falta una revisión humana.",
      },
    ],
  },
  de: {
    team: "Kaggle-Team",
    benchmarkLink: "Messwerte öffnen (Demo-Anmeldung)",
    print: "Folien drucken",
    deck: "ARCA für Galaxus",
    back: "Zurück zu ARCA",
    next: "Weiter",
    previous: "Zurück",
    language: "Sprache",
    slide: "Folie",
    slides: [
      {
        nav: "Die Galerie",
        title: "Welches Foto soll die Kundschaft zuerst sehen?",
        body: "Zu einem Produkt gibt es oft eine Frontansicht, eine Detailaufnahme und ein Foto der Verpackung. Sie gehören zum selben Katalogeintrag und beantworten unterschiedliche Fragen.",
        panelTitle: "Drei Fragen an eine Galerie",
        rows: [
          { label: "Was kaufe ich?", value: "Gesamtes Produkt" },
          { label: "Passt dieser Stecker?", value: "Detailaufnahme" },
          { label: "Wie ist es verpackt?", value: "Verpackung" },
        ],
        note: "Mit ARCA findet das Galaxus-Katalogteam die passende Ansicht.",
      },
      {
        nav: "Die Merkmale",
        title: "Sechs Merkmale beschreiben ein Foto.",
        body: "Ein Lautsprecher ist frontal vor weissem Hintergrund abgebildet. Seine Masse stehen auf Deutsch im Bild. Das Galaxus-Vokabular erfasst die Ansicht und den eingeblendeten Text.",
        panelTitle: "Eine Beispielannotation",
        rows: [
          { label: "Motiv", value: "Gesamtes Produkt" },
          { label: "Hintergrund", value: "Weiss" },
          { label: "Perspektive", value: "Frontalansicht" },
          { label: "Personen", value: "Keine" },
          { label: "Art der Texteinblendung", value: "Technische Angaben" },
          { label: "Textsprache", value: "Deutsch" },
        ],
        note: "Beispielwerte für ein hypothetisches Foto.",
      },
      {
        nav: "Die Prüfung",
        title: "Das Originalbild bleibt neben dem Vorschlag sichtbar.",
        body: "Oblique übergibt Apertus v1.5 8B das Foto und ein festes Vokabular mit 41 Klassen. In einem Durchlauf bewertet das Modell die zulässigen Antworttokens für jedes der sechs Felder. Die Redaktion kann den ursprünglichen Vorschlag in der eigenen Sitzung korrigieren.",
        panelTitle: "Ablauf der Katalogprüfung",
        rows: [
          { label: "Sichten", value: "Originalbild und Produktkontext" },
          { label: "Klassifizieren", value: "Sechs vorgeschlagene Merkmale" },
          { label: "Prüfen", value: "Entscheid und Korrekturen der Redaktion" },
        ],
        note: "Vorschlag und Korrektur bleiben für die spätere Auswertung erhalten.",
      },
      {
        nav: "Lokaler Versuch",
        title: "Was kosten uns weniger Trainingsbilder?",
        body: "Wir trainierten Klassifikatoren auf den Bildmerkmalen eines eingefrorenen DINOv2-Modells. Der volle Datensatz schlug eine 30-Prozent-Stichprobe mit seltenen Klassen. Für beide nutzten wir dieselben 1’455 zurückgehaltenen Produkte.",
        panelTitle: "Mittlerer Makro-F1 über sechs Felder",
        rows: [
          { label: "Voller Datensatz · 9’487 Bilder", value: "0.57243" },
          {
            label: "Stichprobe mit seltenen Klassen · 2’846 Bilder",
            value: "0.55105",
          },
        ],
        note: "Lokaler DINOv2-Versuch. Das offizielle Apertus-Ergebnis erfordert eine eigene Auswertung.",
      },
      {
        nav: "Original und erweitert",
        title: "Was ändern gespiegelte Fotos?",
        body: "Wir ergänzten 404 gespiegelte Trainingsansichten und tauschten die Perspektivmerkmale links und rechts. Beide Durchläufe nutzten dieselben 2’382 unveränderten Bilder von 1’455 zurückgehaltenen Produkten.",
        panelTitle: "Mittlerer Makro-F1 · Kontrolle nach Produkttyp",
        rows: [
          {
            label: "Original · 9’487 Trainingsansichten",
            value: "0.378198",
          },
          {
            label: "Erweitert · 9’891 Trainingsansichten",
            value: "0.378980",
          },
        ],
        note: "Die Kontrolle verwendet nur den Produkttyp. Der kleine Unterschied belegt keine Verbesserung des Bildmodells.",
      },
      {
        nav: "Der Pilot",
        title: "Oblique in der Katalogredaktion erproben.",
        body: "Ein kleiner, betreuter Pilot erfasst die Korrekturen je Merkmal und die Prüfdauer. Auf dieser Basis entscheidet das Team, welche Schritte es automatisiert.",
        panelTitle: "Etappen des Piloten",
        rows: [
          {
            label: "Messen",
            value: "Apertus an zurückgehaltenen Produkten testen",
          },
          {
            label: "Prüfen",
            value: "Korrekturen nach Merkmal und Bildtyp erfassen",
          },
          {
            label: "Entscheiden",
            value: "Prüfschwellen aus beobachteten Fehlern ableiten",
          },
        ],
        note: "Das Katalogteam legt fest, welche Fälle eine Person prüfen muss.",
      },
    ],
  },
  fr: {
    team: "Équipe Kaggle",
    benchmarkLink: "Détail des mesures (connexion démo)",
    print: "Imprimer les diapositives",
    deck: "ARCA pour Galaxus",
    back: "Retour à ARCA",
    next: "Suivante",
    previous: "Précédente",
    language: "Langue",
    slide: "Diapositive",
    slides: [
      {
        nav: "La galerie",
        title: "Quelle photo présenter en premier ?",
        body: "Un produit peut être livré avec une vue de face, un gros plan et une photo de sa boîte. Ces images figurent sur la même fiche, mais chacune répond à une question différente.",
        panelTitle: "Trois questions dans une galerie",
        rows: [
          { label: "Qu’est-ce que j’achète ?", value: "Produit entier" },
          {
            label: "Cette prise est-elle compatible ?",
            value: "Gros plan sur un détail",
          },
          { label: "Comment est-il emballé ?", value: "Emballage" },
        ],
        note: "ARCA aide l’équipe catalogue de Galaxus à trouver la vue adaptée.",
      },
      {
        nav: "Les étiquettes",
        title: "Six étiquettes décrivent une photographie.",
        body: "Imaginez une enceinte vue de face sur fond blanc, avec ses dimensions indiquées en allemand. Le vocabulaire Galaxus décrit la prise de vue et les informations en surimpression.",
        panelTitle: "Un exemple d’annotation",
        rows: [
          { label: "Sujet", value: "Produit entier" },
          { label: "Arrière-plan", value: "Blanc" },
          { label: "Perspective", value: "De face" },
          { label: "Personnes", value: "Aucune" },
          {
            label: "Type de texte superposé",
            value: "Caractéristiques techniques",
          },
          { label: "Langue du texte", value: "Allemand" },
        ],
        note: "Étiquettes données à titre d’exemple pour une image fictive.",
      },
      {
        nav: "La vérification",
        title: "Garder l’original sous les yeux pour décider.",
        body: "Oblique transmet à Apertus v1.5 8B la photo et un vocabulaire fixe de 41 classes. En un seul passage, le modèle note les codes autorisés pour chacun des six champs. L’équipe peut consulter et corriger la proposition initiale dans sa propre session.",
        panelTitle: "Vérification au catalogue",
        rows: [
          { label: "Examiner", value: "Image originale et contexte produit" },
          { label: "Classer", value: "Six étiquettes proposées" },
          { label: "Vérifier", value: "Décision et corrections de l’équipe" },
        ],
        note: "Conserver la proposition et sa correction permet d’examiner les désaccords.",
      },
      {
        nav: "Essai local",
        title: "Que perd-on avec moins de photos d’entraînement ?",
        body: "Nous avons entraîné des classifieurs sur un encodeur visuel DINOv2 gelé. Le jeu complet devance un échantillon de 30 % préservant les classes rares. Les deux ont été évalués sur les mêmes 1 455 produits réservés.",
        panelTitle: "Moyenne des macro-F1 des six champs",
        rows: [
          { label: "Jeu complet · 9 487 images", value: "0.57243" },
          {
            label: "Échantillon avec classes rares · 2 846 images",
            value: "0.55105",
          },
        ],
        note: "Essai local avec DINOv2. Le résultat officiel d’Apertus nécessite une évaluation distincte.",
      },
      {
        nav: "Original et augmenté",
        title: "Quel effet ont les vues en miroir ?",
        body: "Nous avons ajouté 404 vues en miroir à l’entraînement en inversant les étiquettes de perspective gauche et droite. Les deux essais ont utilisé les mêmes 2 382 images intactes de 1 455 produits réservés.",
        panelTitle: "Moyenne des macro-F1 · contrôle par type de produit",
        rows: [
          {
            label: "Original · 9 487 vues d’entraînement",
            value: "0.378198",
          },
          {
            label: "Augmenté · 9 891 vues d’entraînement",
            value: "0.378980",
          },
        ],
        note: "Le contrôle utilise uniquement le type de produit. Ce faible écart ne démontre pas que le modèle visuel a progressé.",
      },
      {
        nav: "Le pilote",
        title: "Mettre Oblique à l’épreuve du catalogue.",
        body: "Commençons par un petit lot supervisé. Les étiquettes corrigées et le temps de vérification guideront le choix des tâches à automatiser.",
        panelTitle: "Étapes du pilote",
        rows: [
          {
            label: "Évaluer",
            value: "Tester Apertus sur des produits réservés",
          },
          {
            label: "Vérifier",
            value: "Consigner les corrections par étiquette et type d’image",
          },
          {
            label: "Décider",
            value:
              "Fixer les seuils de vérification selon les erreurs observées",
          },
        ],
        note: "L’équipe catalogue définit les cas qui nécessitent une intervention humaine.",
      },
    ],
  },
};
