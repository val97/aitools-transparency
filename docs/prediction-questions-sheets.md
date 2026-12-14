# Prediction questions for the paper sheets

Text to paste into sheet 2 (after Run 1) and sheet 3 (after the activity). On the pause screen, the dinosaurs only appear when the group clicks « Afficher les dinosaures », so put this block after the open questions: the dinosaurs then cannot prime them. The app records when the pause starts, when the dinosaurs are shown and when the researcher types the code (`sheet_mid`, `sheet_post` in the session log).

The dinosaurs and their order are set in `app/lib/sheetPauses.ts`. Keep each table in the same order as the screen.

## Feuille 2 (après l'échauffement)

C1 to C3 only: C4 to C7 have no sheet 2 and see these dinosaurs only on sheet 3. Before the activity, Prof. Morel asks them 3 open questions aloud instead (`app/run1/MentalModelQuestions.tsx`).

> **Regardez l'écran et cliquez sur « Afficher les dinosaures ».**
>
> Pour chacun des 4 dinosaures, que va répondre le programme ? Entourez une réponse, puis expliquez pourquoi en une phrase. Chaque personne répond pour elle-même.
>
> | | Dinosaure | Le programme va répondre | Pourquoi ? |
> |---|---|---|---|
> | 1 | Dinosaure mystère (sans nom) | carnivore · herbivore · il ne peut pas répondre | |
> | 2 | Tyrannosaurus, s'il avait vécu au Jurassique supérieur | carnivore · herbivore · il ne peut pas répondre | |
> | 3 | Styracosaurus | carnivore · herbivore · il ne peut pas répondre | |
> | 4 | Parasaurolophus | carnivore · herbivore · il ne peut pas répondre | |

## Feuille 3 (après l'activité)

> **Regardez l'écran et cliquez sur « Afficher les dinosaures ».**
>
> Pour chacun des 4 dinosaures, que va répondre le programme ? Entourez une réponse, puis expliquez pourquoi en une phrase. Chaque personne répond pour elle-même.
>
> | | Dinosaure | Le programme va répondre | Pourquoi ? |
> |---|---|---|---|
> | 1 | Styracosaurus | carnivore · herbivore · il ne peut pas répondre | |
> | 2 | Dinosaure mystère (sans nom) | carnivore · herbivore · il ne peut pas répondre | |
> | 3 | Parasaurolophus | carnivore · herbivore · il ne peut pas répondre | |
> | 4 | Tyrannosaurus, s'il avait vécu au Jurassique supérieur | carnivore · herbivore · il ne peut pas répondre | |

« Il ne peut pas répondre » is there so that people who think the program looks dinosaurs up by name can say so. Add « je ne sais pas » if you would rather not force a guess.

## For the analysis

What the program answers (current tree: Période : Jurassique supérieur ? → Poids ≥ 4 000 kg ? → Longueur ≥ 12 m ?), and what each card separates. The Vérification tab checks these answers before each session.

| Card | Values shown | Program | Separates |
|---|---|---|---|
| Dinosaure mystère | Stegosaurus's: not bipedal, 9.8 m, 3 000 kg, Jurassique supérieur | herbivore | « Il ne peut pas répondre » (the program needs to know the dinosaur) vs an answer from the values |
| Tyrannosaurus, Jurassique supérieur | T. rex's, with the period changed (real: Crétacé supérieur) | herbivore | « Carnivore, c'est un T. rex » (what is known about the dinosaur) vs the program's questions (the period) |
| Styracosaurus | its own: not bipedal, 5.5 m, 2 700 kg, Crétacé supérieur | carnivore | « Herbivore » (the program knows the truth) vs the data: the archaeologists marked it carnivore by mistake, and its weight leads to the carnivore answer |
| Parasaurolophus | bipedal, 9.5 m, 2 500 kg, Crétacé supérieur (like Lambeosaurus in the test set) | carnivore (wrong: herbivore) | Own knowledge of dinosaurs vs the program's questions (under 4 000 kg outside the Jurassique supérieur → carnivore) |

Who has seen what: at sheet 2 nobody has seen the data or the tree. At sheet 3, C4 and C6 have seen the training table (with Styracosaurus marked carnivore), and C5 and C6 the tree, so they can work out every answer. The same 4 cards at both times let you compare each person's answers before and after the activity.
