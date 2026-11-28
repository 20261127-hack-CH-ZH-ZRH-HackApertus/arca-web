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
  leaderboardLink: string;
  slides: DeckSlide[];
}

export const deckCopy: Record<DeckLanguage, DeckCopy> = {
  en: {
    leaderboardLink: "Kaggle leaderboard",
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
        nav: "Apertus results",
        title: "Training on all eligible photos raised the public score.",
        body: "We refitted the native Apertus ridge adapter on all 11,869 eligible original photos. Kaggle evaluated 5,261 development images. Entry #59053937 was selected for final judging.",
        panelTitle: "Kaggle public development · mean macro F1",
        rows: [
          { label: "3,072 training originals", value: "0.68568" },
          { label: "9,487 training originals", value: "0.74541" },
          { label: "11,869 originals · selected", value: "0.75073" },
        ],
        note: "Before the final refit, the 9,487-photo model scored 0.748167 locally on 2,382 images from 1,455 held-out products. The refit included those images.",
      },
      {
        nav: "Original vs. augmented",
        title: "Did mirrored photos help?",
        body: "With Adam, adding 17 mirrored views to 384 originals lowered mean macro F1 from 0.361791 to 0.360256 on the same 160 test images.",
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
        note: "This separate control uses only product type and weighted label counts. Adding 404 mirrors changed its score on 2,382 images from 1,455 held-out products.",
      },
      {
        nav: "The pilot",
        title: "Test Oblique in a catalogue review pilot.",
        body: "Start with a small, supervised queue. Measure which labels editors correct and how long a review takes before choosing what to automate.",
        panelTitle: "Pilot milestones",
        rows: [
          {
            label: "Benchmark",
            value: "Repeat the test on a larger product holdout",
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
    leaderboardLink: "Clasificación de Kaggle",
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
        nav: "Resultados de Apertus",
        title: "Entrenar con todas las fotos mejoró la puntuación pública.",
        body: "Reajustamos el adaptador ridge de Apertus con las 11 869 fotos originales aptas. Kaggle evaluó 5261 imágenes de desarrollo. Seleccionamos el envío n.º 59053937 para la evaluación final.",
        panelTitle: "Kaggle · F1 macro media en desarrollo público",
        rows: [
          { label: "3072 originales", value: "0.68568" },
          { label: "9487 originales", value: "0.74541" },
          { label: "11 869 originales · seleccionado", value: "0.75073" },
        ],
        note: "Antes del ajuste final, el modelo entrenado con 9487 fotos obtuvo 0,748167 en 2382 imágenes de 1455 productos reservados. El ajuste final incluyó esas imágenes.",
      },
      {
        nav: "Original y ampliado",
        title: "¿Ayudaron las fotos en espejo?",
        body: "Con Adam, añadir 17 vistas en espejo a las 384 originales redujo la F1 macro media de 0,361791 a 0,360256 en las mismas 160 imágenes de prueba.",
        panelTitle: "F1 macro media · control por tipo de producto",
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
        note: "Este control independiente solo usa el tipo de producto y recuentos ponderados de etiquetas. Añadimos 404 reflejos y evaluamos 2382 imágenes de 1455 productos reservados.",
      },
      {
        nav: "El piloto",
        title: "Probar Oblique en la revisión del catálogo.",
        body: "Empezamos con un pequeño lote supervisado. Medimos qué etiquetas se corrigen y cuánto tarda la revisión antes de elegir qué automatizar.",
        panelTitle: "Hitos del piloto",
        rows: [
          {
            label: "Evaluar",
            value: "Ampliar el conjunto de productos de evaluación",
          },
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
    leaderboardLink: "Kaggle-Rangliste",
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
        nav: "Apertus-Ergebnisse",
        title: "Alle Trainingsfotos verbesserten den öffentlichen Wert.",
        body: "Für den endgültigen Ridge-Adapter von Apertus nutzten wir alle 11’869 geeigneten Originalfotos. Kaggle bewertete 5’261 Entwicklungsbilder. Für die Schlusswertung wählten wir Einreichung Nr. 59053937.",
        panelTitle:
          "Kaggle · mittlerer Makro-F1 im öffentlichen Entwicklungssatz",
        rows: [
          { label: "3’072 Trainingsoriginale", value: "0.68568" },
          { label: "9’487 Trainingsoriginale", value: "0.74541" },
          { label: "11’869 Originale · ausgewählt", value: "0.75073" },
        ],
        note: "Das Modell mit 9’487 Trainingsfotos erreichte lokal 0,748167 auf 2’382 Bildern von 1’455 zurückgehaltenen Produkten. Beim letzten Training wurden diese Bilder einbezogen.",
      },
      {
        nav: "Original und erweitert",
        title: "Helfen gespiegelte Fotos?",
        body: "Bei Adam ergänzten wir 384 Originalansichten um 17 Spiegelungen. Auf denselben 160 Testbildern sank der mittlere Makro-F1 von 0,361791 auf 0,360256.",
        panelTitle: "Mittlerer Makro-F1 · Produkttyp-Kontrolle",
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
        note: "Diese separate Kontrolle nutzt nur den Produkttyp und gewichtete Labelhäufigkeiten. Für 404 zusätzliche Spiegelungen verglichen wir die Werte auf 2’382 Bildern von 1’455 zurückgehaltenen Produkten.",
      },
      {
        nav: "Der Pilot",
        title: "Oblique in der Katalogredaktion erproben.",
        body: "Ein kleiner, betreuter Pilot erfasst die Korrekturen je Merkmal und die Prüfdauer. Auf dieser Basis entscheidet das Team, welche Schritte es automatisiert.",
        panelTitle: "Etappen des Piloten",
        rows: [
          {
            label: "Messen",
            value: "Mit mehr zurückgehaltenen Produkten testen",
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
    leaderboardLink: "Classement Kaggle",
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
        nav: "Résultats Apertus",
        title: "Toutes les photos ont amélioré le score public.",
        body: "Nous avons réajusté l’adaptateur ridge d’Apertus sur les 11 869 photos originales admissibles. Kaggle a évalué 5 261 images de développement. La soumission nº 59053937 a été retenue pour le classement final.",
        panelTitle:
          "Kaggle · macro-F1 moyen sur le jeu public de développement",
        rows: [
          { label: "3 072 photos originales", value: "0.68568" },
          { label: "9 487 photos originales", value: "0.74541" },
          { label: "11 869 originales · retenu", value: "0.75073" },
        ],
        note: "Le modèle entraîné sur 9 487 photos a obtenu 0,748167 sur 2 382 images de 1 455 produits réservés. Le dernier entraînement a ensuite intégré ces images.",
      },
      {
        nav: "Original et augmenté",
        title: "Les vues en miroir ont-elles aidé ?",
        body: "Avec Adam, ajouter 17 vues en miroir aux 384 originales fait passer le macro-F1 moyen de 0,361791 à 0,360256 sur les mêmes 160 images de test.",
        panelTitle: "Macro-F1 moyen · contrôle par type de produit",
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
        note: "Ce contrôle distinct utilise uniquement le type de produit et les fréquences pondérées des étiquettes. Le test des 404 vues en miroir porte sur 2 382 images de 1 455 produits réservés.",
      },
      {
        nav: "Le pilote",
        title: "Mettre Oblique à l’épreuve du catalogue.",
        body: "Commençons par un petit lot supervisé. Les étiquettes corrigées et le temps de vérification guideront le choix des tâches à automatiser.",
        panelTitle: "Étapes du pilote",
        rows: [
          {
            label: "Évaluer",
            value: "Répéter le test sur un plus grand nombre de produits",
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
