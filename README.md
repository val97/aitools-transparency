# Welcome to AI-Tools

> Fork of Eglantine Vialaneix's AI Tools, adding conditions C4 to C7 for a study of transparency and students' mental models of machine learning. C1 to C3 are the original activity.

## `adult-version` branch: the version for adults new to AI

This branch is `trial-run-black-box` with the fixes from the 12 November trial and a plainer tone, for adults who are not fluent in AI. The flow, the conditions, the model and the keys are unchanged. Besides wording and look, it adds a study mode, a pre-session check, a clean start for each group, more complete logs, pauses for the paper sheets with prediction questions, a page that gives C4 and C7 the same length as C5 and C6, and a Gini page that shows the calculations without stating the rule (see **Running a session**, **What the session data logs** and **Fairness between conditions** below). The start page tab for groups is now called **Participants**.

**Running a session**

1. Once per computer: `git switch adult-version-guided` (Prof. Morel and the shorter flow; `adult-version` is the version before them), then `npm install` and `npm run setup:backend` (see [Getting Started](#getting-started)).
2. Before the session: `npm run study`. It builds the app (10 seconds to a minute) and starts the web and Python servers in one terminal; Ctrl+C stops both. Pages open straight away (nothing compiles during the session) and the Next.js badge is gone. Only this computer can open the app; `npm run study -- --network` lets other computers use its server, and `-- --no-build` restarts without rebuilding. `npm run dev` still works for development.
3. Open http://localhost:3000, tab **Vérification**. It checks the launch mode, the Python server, that sessions can be saved, that the program is the planned tree (Période : Jurassique supérieur ? → Poids ≥ 4 000 kg ? → Longueur ≥ 12 m ?, 100 % on training, 30 % on the test set), Run 1's 6 dinosaurs, the program's answers for the 4 dinosaurs of the sheet questions, and the window size (at least 1280 × 700). It also lists the participant codes and the researcher code. None of the checks reads participant data. Keep a single tab of the app open: tabs in the same browser share the session data. If the tree is changed on purpose, update `EXPECTED_TREE` in `app/components/PreSessionCheck.tsx`.
4. Tab **Participants**: the group types its codes. "Valider" first clears everything the previous group left in the browser (typed codes, labels, trained program, saved answers), so the next group never finds the codes filled in or the program already trained. The thank-you page has a small "Nouvelle session" link, shown once the answers are saved, that does the same and goes back to the start page.
5. C4 to C7 have one pause for a paper sheet, after the evaluation ("Feuille 3"); instead of "Feuille 2", Prof. Morel asks 3 open questions aloud after Run 1. C1 to C3 have two pauses for the paper sheets: after Run 1's six cards ("Feuille 2") and after the evaluation ("Feuille 3"). Each person fills in their own sheet. When the sheet says so, the group clicks « Afficher les dinosaures » to see the 4 dinosaurs of the prediction questions (« Que va répondre le programme ? »): the same 4 at both pauses, in a different order. Only the researcher code (`2468`, set in `app/lib/sheetPauses.ts` with the dinosaurs) lets the group go on. The session's final save happens when the last pause is closed, just before the thank-you page. The sheet text, and what each dinosaur separates, are in [docs/prediction-questions-sheets.md](docs/prediction-questions-sheets.md).

**A shorter flow (C4 to C7)**

From the start of the story to the thank-you page, C4 takes about 32 clicks and C5 about 33, two researcher codes included (it was about 65):

- Prof. Morel speaks in 3 lines at the opening, 1 for the mission, 1 before step 1 and 1 before step 4. Steps 2 and 3 open straight on their page; « Consignes » still opens their instructions. The whole line is there at once, with no typing effect.
- Run 1's 3 dinosaurs, the training dinosaurs and 9 of the 10 test dinosaurs follow each other by themselves. In the evaluation the group turns the first card by hand, then « Pause » stops on a dinosaur to talk about it.
- Step 1: a magnifying glass makes the sheet readable, and the tab of a sheet already read opens it again.
- The score page asks only for the right answers and the percentage. A right calculation goes straight to the discussion.
- « Ce qui était caché » has 5 boards.
- The mission announces 20 minutes (`GUIDED_MINUTES` in `app/page.tsx`): an estimate without sheet 3 and the interview, to check in a pilot.
- **A reload keeps the group's place** in steps 1, 3 and 4 (`app/lib/studyPlace.ts`): the sheet and the notes, the page of the model phase, the dinosaur of the evaluation. An answer being typed but not yet sent is lost, and before step 1 a reload goes back to the start page.

**What the session data logs**

On top of the screens and clicks listed in [Time per screen](#time-per-screen-trial-run), `TimeLog` gets these actions:

| Action | When |
|---|---|
| `run1_card:<nom>` | A Run 1 card is shown; its time runs until the next entry |
| `eval_card:<nom>` | An evaluation card is shown (C4 to C7). After the first one the cards follow by themselves, so their times only say something when the group paused |
| `eval_paused` | « Pause » during the evaluation: the group stops on a dinosaur |
| `sheet_reopened:<nom>` | A sheet already read, opened again from its tab (step 1, C4 to C7) |
| `instructions_closed` | "Compris" on an instruction box; reading time runs from the screen (or `help_opened`) to here |
| `lens_used:<nom>`, `lens_used:example_sheet` | The magnifying glass is first used on a sheet of step 1 (C4 to C7), or on the example sheet (data preparation, C4 and C6) |
| `table_opened:training_data`, `table_closed:training_data` | The training table opens or closes (training step, C4 and C6) |
| `sort:<table>:<column>:ascending\|descending`, `sort:training_data:reset` | A column sorted in a C4 to C7 table: `data_preparation` (C4, C6), `training_data` (C4, C6), `program_answers` (the guess page, C4 to C7) |
| `guess_ticked:<feature>`, `guess_unticked:<feature>`, `guess_most_important:<feature>` | Each change to the feature guess (C4 to C7, older sessions only) |
| `sheet_mid:dinosaurs_shown`, `sheet_post:dinosaurs_shown` | « Afficher les dinosaures » on a sheet pause: the sheet has reached the prediction questions |
| `sheet_mid:unlocked`, `sheet_post:unlocked` | The researcher typed the code to leave the pause |
| `answers_dino:<nom>` | A dinosaur picked on the C4/C7 answers page (the counterpart of `tree_dino:<nom>`) |

Three screens are new: `sheet_mid` (after `run1_cards`, before `run1_transition`), `model_answers` (C4 and C7, after `model_guess`) and `sheet_post` (after `eval_accuracy`). `end` is now logged when the last pause is closed, and only then is the session added to `collections.jsonl`; the save at the end of the evaluation only updates the session's file.

On `adult-version`, C4 to C7 also have the screen `eval_reflection` (after `eval_accuracy`): the score in plain words, then « Alors, ce programme peut-il aider mon équipe ? Pourquoi ? » and « Comment pourrait-on l'améliorer ? ». The group answers aloud (the session is recorded): only the time on the screen is logged, and `PerfSatisfactionAnswer` and `ImprovementsAnswer` stay empty.

Older C4 to C7 sessions: the final guess is also saved as fields, `FeatureGuess`: `{ "features": [...], "mostImportant": "..." }` (C4 to C7). `BBModellingAnswers` keeps the same guess as text for older analyses.

**Fairness between conditions**

- **Same length for C4 and C7.** After their guess, C5 and C6 get two more pages (the first question and its Gini number, then the tree); C4 and C7 now get one, « Partie 2 sur 2 · Les réponses du programme, une par une » (`app/modelling/TrainingWalkthrough.tsx`). The training dinosaurs are a pile of cards that go through the program by themselves, one at a time (about 20 seconds; a numbered dot goes back to one, and shows ✓ once the program has answered right); here the program stays closed, and the answer is nothing more than the table of answers. « Suite » is the only button and comes once all 10 have passed. The Gini page has no counterpart: compare times with `model_answers` against `model_tree` + `model_gini`.
- **The Gini page shows the calculations without stating the rule (C5, C6).** The first-question page lists the questions in the order of the features (not sorted by Gini), each with the two groups it makes and its number. The program's question is only marked « Choix du programme ». The page says that a good question makes groups that are hardly mixed, but no sentence says that the program takes the lowest number. The tree page says that the calculation is done again after each question, because the weight threshold changes from 3 000 kg to 4 000 kg.
- **Hidden data stays hidden (C5, C7).** The table of answers and C7's one-by-one page show the dinosaurs' names but not their values. Their values only appear where the tree asks for them (C5) and for the new dinosaurs of the evaluation.

**Fixes from the trial run**

- **The score is the program's** (students read its 3/10 as their own): the counting page is titled "Le score du programme", says "Ce score est celui du programme, pas le vôtre", and every column and box says "du programme" ("Réponse du programme", "Le programme a-t-il juste ?", "Réponses justes du programme").
- **"Taux de bonnes réponses" instead of "Précision"**, with a worked example that is not the real answer (8 out of 20 → 40 %). The training summary shows the same name.
- **The tree reads as the program's questions, not as a description of the dinosaur**: each card says "Le programme demande :" with a plain question ("Poids ≥ 4 000 kg ?"), each leaf "Le programme répond :", and on the lit-up path each question shows the dinosaur's own value and the answer ("Psittacosaurus : 50 kg → non"), on the tree page and on the evaluation cards. The saved `TrainedTree` keeps the old question format.
- **Clickable and static things look different** (`app/lib/uiStyle.ts`): things you can click (tree questions on the Gini page, dinosaur cards) have a light blue outline and a hand cursor. Labels you cannot click (OUI/NON, diet tags, feature names) are flat, with no pill shape or shadow.
- **Diet colours are no longer red and green**: carnivore is violet and herbivore ochre everywhere (tags, sheet stamps, tables, Run 1 stamp, Gini picture). Green and red now only mean right and wrong.

**Less childish, plainer wording**

- "vous" everywhere instead of "tu" (Run 1 already used it). Buttons are neutral: "Revoir les consignes" (was "Euh je dois faire quoi déjà ?"), "Compris", "Commencer", "Vérifier mes calculs", "Enregistrer et terminer". No emojis.
- One word for the model: **programme** (Run 1's word) instead of switching between modèle, algorithme and programme. The tree is presented as "l'intérieur du programme".
- No leading words, like the paper sheets: removed "apprendre / apprend à reconnaître", "règles" and "jamais rencontrés / jamais vu" (new dinosaurs are "pas dans les données d'entraînement").
- Plain intro instead of the "Ta mission : tu es archéologue" role play: what the activity is, its 4 steps and its length (`ESTIMATED_MINUTES` in `app/page.tsx`, 15 by default). The archaeologists stay as the source of the labels.
- Plain light grey background instead of the jungle pictures, and the Geist font (the CSS used to force Arial).
- The PNG hints in `public/Hints` (step strips, trophy and poop emoji, red/green labels) are replaced by drawings in the page (`app/components/StepVisuals.tsx`): a strip of the 4 steps at the top of every instruction box, and small diagrams for labelling, training, evaluation and the Gini impurity.

Screens only used by C1 to C3 (C1's labelling, feature selection and tree builder, in the `pageWB.tsx` files and `feature_selection/pageBB.tsx`) keep their old look and still have about ten "tu" sentences; the screens they share with C4 to C7 are updated.

## `trial-run-black-box` branch: the version for the trial

This branch is `trial-run` with the black-box step of `black-box-step` added at the start, for a trial where each group works on its own computer (no network needed). The goal is an activity of 25 to 30 minutes, with a paper pre/post sheet instead of questions inside the app, and timing data to find where groups get stuck. `trial-run` and `black-box-step` stay as they were.

**Changes compared with `main`**

- **Shorter data labelling**: students read 5 sheets (3 herbivores, 2 carnivores, including the deliberately mislabelled Styracosaurus); the other 5 start already sorted, "annotated earlier by the team" (`SHEETS_TO_READ` in `app/lib/fixedData.ts`). The model still trains on all 10 labels, so its results do not change.
- **No questions inside the app**: removed the data-preparation question, the optional "why" of the feature guess and the two reflection questions at the end. The note box during labelling stays.
- **Easier counting**: the accuracy page marks each prediction ✅ or ❌ on a green or red row (C1 to C3 get the same column in their table).
- **Think first (C4 to C7)**: once trained, the program's answers come by themselves, with one question and a short answer to type: « À votre avis, que se passe-t-il à l'intérieur du programme ? ». The features to tick and the "most important" one are gone: they suggested the answer and made the step long. The answer is needed to move on. It is saved in `BBModellingAnswers` (the question, then the answer) as soon as they do, and then locked, so what they see next cannot change it. `FeatureGuess` stays empty in new C4 to C7 sessions, and the `guess_…` log rows only exist in older ones.
- **Clearer model reveal (C5, C6)**: page 2/3 (`app/modelling/FirstQuestion.tsx`) gives the group the program's problem: 4 possible first questions and the two groups each one makes. A good question makes two groups that are hardly mixed, and they click the one they would ask (logged as `first_question:<feature>`). Then each question's mix appears as a number, with the program's choice: they judged the mix by eye, the program calculates it, and this is called Gini impurity. The name comes last, so it does not come out of the blue, and nothing has to be said aloud. Page 3/3 is the tree, as large as the page allows (`app/modelling/TreeWalk.tsx`): a training dinosaur goes down it question by question, with the value each question asks about, and stops on its answer.
- **Fewer clicks and shorter texts (C4 to C7)**: one line per step transition, page texts of one sentence or two, and the evaluation starts as soon as the instructions close. There, the first card is turned over by hand and the others turn over by themselves once the program has answered (after 1.7 s, or 2.8 s with the tree to read); « Pause » stops them, and so does opening « Consignes ».
- **Time per screen**: every session logs its screens and key clicks and saves as it goes. A live **Sessions** tab on the start page and `npm run timings` show the minutes per screen (see [Time per screen](#time-per-screen-trial-run)).
- **Black-box step first** (from `black-box-step`): right after the keys, each group sees a short black-box step on its own computer: the activity's model sorts 6 new dinosaurs, each shown as its card with the model's answer stamped on it next to the right group (half are wrong), then "Maintenant, vous allez découvrir comment ce programme fonctionne." and the condition's normal flow. Details in [Run 1](#run-1-black-box-warm-up-all-conditions).
- Also from `feature/sortable-prediction-table`: the C4 to C7 prediction table can be sorted by column.

**Running the trial on two computers**

1. On each computer, once before class: clone the repository, `git switch trial-run-black-box`, then follow [Getting Started](#getting-started) (`npm install`, `npm run setup:backend`).
2. On the day, on each computer: `npm run dev:backend` in one terminal, `npm run dev` in another, then open http://localhost:3000.
3. Stay on the **Élèves** tab (**Participants** on `adult-version`) and type the group's keys (the third key is optional, so groups of 2 leave it empty):

   | Computer | Condition | Keys |
   |---|---|---|
   | 1 | C4 | `921`, `534` |
   | 2 | C5 | `731`, `146` |

4. Write each student's key on their paper sheet, to match it with the app's data.
5. After class, each computer has its session in `data/experiment-collections/`. Copy that folder's `.json` files from one computer into the other's, then run `npm run timings` there to see both groups side by side (see [Time per screen](#time-per-screen-trial-run)).

**Quick test (about 10 minutes)**

1. Start the app as above, click the **Tester une condition** tab and pick **C5** or **C6** (the conditions with the most changes; C4 and C7 skip the two tree pages). Test sessions are saved with group 0 and kept apart from student data.
2. Go through the steps:
   - **Black-box step**: 3 lines from Prof. Morel, 3 dinosaurs that play by themselves, 3 questions, then the mission.
   - **Data labelling**: 5 sheets to read; the mouse over a sheet enlarges it, and the tab of a sheet already read opens it again.
   - **Data preparation**: no question, "Suite" works straight away.
   - **Model training**: press Entraîner; the answers come by themselves; type an answer to the question, and the button opens. After « Retour », the answer can be read but not changed.
   - **Page 2/3**: click one of the 4 questions; the Gini numbers and the program's choice appear, and « Voir toutes les questions » opens.
   - **Page 3/3**: the dinosaur goes down the tree by itself and stops on its answer; the next one follows by itself, and a numbered dot goes back to one. « Suite » is the only button.
   - **Evaluation**: turn the first card, « Voir les 9 autres », then the score page (3 right answers, 30 %), then « Enregistrer et terminer ».
3. Back on the start page, open the **Sessions** tab and tick **Inclure les tests**: your run appears with its minutes per screen, starting with the black-box screens ("BN intro", "BN cartes", "BN fin").
4. In a terminal: `npm run timings -- --include-dev` prints the same table.

AI-Tools is a digital platform designed to introduce machine learning concepts to teenagers around 14 years old. In the application, students take on the role of archaeologists and follow the four main steps of a typical machine learning pipeline in order to train an algorithm to classify dinosaurs as either **Carnivores** or **Herbivores**.

The learning sequence is organized into four activities: **data labelling**, **feature selection**, **model training**, and **evaluation**. Through these activities, students progressively discover how training data is created, how relevant features are selected, how a model learns from data, and how its performance can be assessed.

AI-Tools also investigates the impact of making parts of the machine learning pipeline visible to learners. For this reason, the application contains two versions of the first three activities: a **black-box** version and a **white-box** version. The black-box version hides most of the internal mechanisms of the pipeline, while the white-box version makes selected steps more explicit and manipulable by students. Mor einformation can be found in my final report `AI Tools compressed.pdf`.

The suffixes ``BB`` and ``WB`` refer respectively to the **black-box** and **white-box** versions of an activity. This distinction was used during development to compare how much of the machine learning pipeline should be made visible to support students' understanding.

The application follows Next.js' App Router structure. Each learning activity is implemented as a route, while API endpoints handle model-related computations and experiment data collection.

The current repository is organized as follows:

```bash
.
├── app/                         # Next.js App Router directory
│   ├── api/                     # API routes
│   │   ├── evaluation/
│   │   │   └── predictions/
│   │   │       └── route.ts     # Stores or retrieves model predictions
│   │   ├── experiment/
│   │   │   ├── collection/
│   │   │   │   └── route.ts     # Collects experimental data
│   │   │   └── sessions/
│   │   │       └── route.ts     # Time per screen of the saved sessions (Sessions tab)
│   │   └── modelling/
│   │       └── gini/
│   │           └── route.ts     # Computes Gini impurity for model training
│   │
│   ├── data_labelling/          # Step 1: data labelling activity
│   │   ├── page.tsx             # Main version
│   │   ├── pageBB.tsx           # Black-box version
│   │   └── pageWB.tsx           # White-box version
│   │
│   ├── feature_selection/       # Step 2: feature selection activity
│   │   ├── page.tsx             # Main version
│   │   ├── pageBB.tsx           # Black-box version
│   │   └── pageWB.tsx           # White-box version
│   │
│   ├── modelling/               # Step 3: model training activity
│   │   ├── page.tsx             # Main version
│   │   └── pageWB.tsx           # White-box version
│   │
│   ├── evaluation/              # Step 4: evaluation activity
│   │   ├── page.tsx             # Evaluation page
│   │   └── fin/
│   │       └── page.tsx         # Final screen
│   │
│   ├── backend/                 # Server-side logic and helper functions
│   ├── components/              # Reusable UI components
│   ├── lib/                     # Utility functions
│   ├── globals.css              # Global styles
│   └── page.tsx                 # Home page
│
├── data/                        # Dataset files used by the application
├── public/                      # Static assets such as images and csv files
├── scripts/                     # Backend setup, npm run study, npm run timings and its shared calculations
├── package.json                 # Project dependencies and npm scripts
├── README.md                    # Repository documentation
└── AI Tools compressed.pdf      # Project final report
```

## Getting Started

Install the JavaScript dependencies:

```bash
npm install
```

Set up the Python backend virtual environment:

```bash
npm run setup:backend
```

> 💡 This creates app/backend/.venv and installs the backend packages from app/backend/requirements.txt.

Compile for deployment:

```bash
npm run build
```

## Deployment

>[!WARNING]
>Make sure you followed all steps from ```Getting Started``` before getting to deployment!

### 1) Launch the backend in one terminal

```bash
npm run dev:backend:network
```

### 2) Run the development server from another terminal

Once the backend is launched, you can either run the app:

- **locally only**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

- **OR as a server**

```bash
npm run start:network
```

For other machines to connect, open ```http://XXX.XXX.XXX.XXX:3000``` (where you replace XXX.XXX.XXX.XXX with your IP address) in their browser, preferably a Chromium one.

To get your IP address and share it with other machines to connect to your network, run (in yet another terminal):

```bash
ipconfig getifaddr en0
```

### 3) Enter a set of user keys (setting the experiment condition)

To ensure data collection, a set of user keys was created in order to assigned the condition to the session state. We therefore defined three developper key sets to enter the app in each one of the preset conditions:

- C1 (Glass-Box): `C1devX` and `C1devY`
- C2 (Grey-Box): `C2devX` and `C2devY`
- C3 (Black-Box): `C3devX` and `C3devY`

- C4 (Data shown, model hidden): `C4devX` and `C4devY`
- C5 (Data hidden, model revealed after predicting): `C5devX` and `C5devY`
- C6 (Data shown, model revealed after predicting): `C6devX` and `C6devY`
- C7 (Data hidden, model hidden): `C7devX` and `C7devY`

The third user key is always optional.

Quicker for testing: the start page has three tabs (four on `adult-version`, with "Vérification", the pre-session check). "Élèves" ("Participants" on `adult-version`) is where groups enter their keys (the default, used in class). "Sessions" shows the time per screen of every session (see [Time per screen](#time-per-screen-trial-run)). "Tester une condition" shows the new activities (C4 to C7) as a 2×2 grid and the original activity (C1 to C3, kept as the reference), each card saying what is visible; one click starts that condition with its developer keys (group "dev"). After the choice, a "Mode test" badge names the condition and "Changer" goes back.

### Conditions C4 to C7 (same actions, different transparency)

C4 to C7 were added for the exploratory mental-model study. They form a 2×2: the data preparation is shown (C4, C6) or hidden (C5, C7), and the model is revealed after the guess (C5, C6) or stays closed (C4, C7). The table below describes C4 and C5; C6 does C4's data steps followed by C5's model and evaluation, and C7 does C5's data steps followed by C4's model and evaluation. Nobody labels or picks features: an "archaeologist team" prepared the data (`app/lib/fixedData.ts`). All four conditions train on exactly the same labels and features with the same greedy Gini algorithm, so they get the same tree. Students perform the same actions; only what they see differs.

| Step | C4 (data shown, model hidden) | C5 (data hidden, model shown) |
|---|---|---|
| Data labelling | Read 5 of the 10 sheets (the team has labelled all 10; the group only reads), with the dinosaur's drawing next to the sheet; each card shows the archaeologists' label and, unless the sheet says the diet itself (Utahraptor, Brachiosaurus), their reason | Read 5 of the 10 sheets, with the drawing; no labels shown |
| Data preparation | Labelled table and the 4 chosen features (not why: it would influence the guess at step 3) | Only "the data has been prepared" |
| Model training | Hidden tree; press Entraîner, then they see what it predicted for each training dinosaur (table with the 4 features, no labels) and type what they think happens inside | Same task (page 1/3) but the table has only names and answers, then « Voir l'intérieur du programme » leads to two more full-screen pages. 2/3: they choose the first question themselves, then see the program's choice and each question's Gini impurity. 3/3: the tree, with a training dinosaur going down it question by question to its answer. "Retour" goes back. No tables with labels |
| Evaluation | New dinosaurs as a pile of cards that go through the closed model one at a time (data, the model's prediction, then the real diet on the back of the card), then a page to calculate accuracy where each prediction is marked ✅ or ❌ | Same, but each card also shows the dinosaur's path down the tree |

In C5 and C6 the revealed tree is drawn like C1's tree: question cards with NON/OUI buttons, connector lines, and the path of the selected dinosaur in blue (`app/modelling/ModelReveal.tsx`).

One archaeologist label is deliberately wrong (`MISLABELLED_DINO` in `app/lib/fixedData.ts`, default Styracosaurus labelled carnivore). Set it to `null` for correct labels only. With the default features (bipède, longueur, poids, période) the tree gets 100% on training and 30% on the test set; with no wrong label, 50%. C4 to C7 read their own Styracosaurus sheet (`public/dino_sheets/Styracosaurus-ambigu.png`, set in `app/components/sheetSources.ts`): the original, still used in C1 to C3, says that it was a plant eater, so the label was contradicted rather than ambiguous.

In C4 to C7 the typed answer is saved in `BBModellingAnswers` (older sessions: the ticked features, also in `FeatureGuess`, now empty), and `TrainedTree` (C5 and C6, saved when the model is opened). On this branch the free-text fields (`FeatureSelectionReason`, `PerfSatisfactionAnswer`, `ImprovementsAnswer`) stay empty: those questions are on the paper pre/post sheet.

Participant keys: C4 group 1 `921, 534, 267`, group 2 `418, 893, 652`; C5 group 1 `731, 146, 395`, group 2 `587, 812, 269`; C6 group 1 `643, 358, 972`, group 2 `415, 786, 239`; C7 group 1 `527, 864, 193`, group 2 `346, 615, 958`.

C1, C2 and C3 keep their own steps; on this branch they share the shorter labelling (5 sheets), the ✅/❌ column and the end without reflection questions, because these screens are common to all conditions.

### Time per screen (trial run)

Each session keeps a `TimeLog`: one line per screen reached (`run1_intro`, `run1_cards`, `run1_transition` for the black-box step, `mission`, `data_labelling`, `data_preparation` or `feature_selection`, `model_training`, `model_guess`, `model_tree`, `model_gini`, `evaluation`, `eval_cards`, `eval_accuracy`, `end`) and per key click (`help_opened`, `model_trained`, `tree_dino:…`, `gini_question:…`, `accuracy_check:ok|wrong`; more on `adult-version`, with the sheet pauses `sheet_mid` and `sheet_post`, see **What the session data logs** above). Every new screen also sends the session to the server, which overwrites its file in `data/experiment-collections/`, so groups that never finish still leave their data; only the final save is added to `collections.jsonl`.

After class, run:

```bash
npm run timings
```

It prints the minutes each group spent on each screen (`!` marks a screen more than 1.5× its median), where unfinished groups stopped, help clicks, accuracy checks, and medians per condition. `--include-dev` adds the "Tester une condition" runs, `--csv timings.csv` also writes one row per group. Times are per computer, so per group when students share one.

During class, the start page's "Sessions" tab shows the same table live (refreshed every 10 s, today's sessions by default, test runs on request): each running group's current screen and for how long, in red when slower than usual, and medians per condition. It reads `/api/experiment/sessions`, which leaves out participant keys. The shared calculations are in `scripts/sessionTimings.mjs`.

### Run 1 (black-box warm-up, all conditions)

After the start page (keys or "Tester une condition"), every condition first does Run 1, then the activity above (Run 2). On this branch each group sees it on its own computer (on `black-box-step` it was meant for a big screen); students note their ideas on the paper sheet. Run 1 only shows what "the program" answers: an intro, 6 dinosaurs one at a time (its answer and the right group, highlighted when they differ), then "Maintenant, vous allez découvrir comment ce programme fonctionne." No data, tree, training step or accuracy is shown (`app/run1/Run1Activity.tsx`).

The program is the C4 to C7 activity's own model, not a separate one: Run 1 builds it exactly as the modelling page does (`df_train.csv`, the archaeologists' labels including the wrong Styracosaurus, the 4 prepared features, the same greedy Gini algorithm), so it is the same tree students later meet in the activity. It shows the dinosaurs listed in `public/data/run1/df_test.csv` (same format as `public/data/`), in file order: 6 dinosaurs that appear nowhere in the activity (facts from the NHM Dino Directory), Triceratops, Hypsilophodon, Velociraptor, Ceratosaurus, Ankylosaurus, Edmontosaurus. The model answers 3 herbivores and 3 carnivores and gets half of them wrong (Hypsilophodon and Edmontosaurus, herbivores it calls carnivores; Ceratosaurus, a carnivore it calls herbivore), close to its 30% on the activity's test set. Edit that file to change the dinosaurs. Each one appears as its card with the model's answer stamped on it: `public/data/run1/cards/<nom>.png` if present (the 6 cards are there, without the museum's dinosaur pictures, which are copyright NHM and not published here), otherwise the sheet in `public/dino_sheets/`, otherwise a plain card with the name. Saved fields: `Run1StartTime`, `Run1Features` (what the model could look at), `Run1Cards`, `Run1EndTime`, `Run2StartTime`.

On `adult-version`, C4 to C7 see Run 1 in the activity's own look (`app/run1/GuidedRun1.tsx`): a sheet with only the dinosaur's name goes into the closed program and the answer comes out, in the same layout as training part 2 and the evaluation of C4 and C7 (`ClosedProgramRun`), which show the 4 features instead. The right answer is not shown (it still is in C1 to C3), though `Run1Cards` keeps it. C4 to C7 see only the first 3 dinosaurs of the file (Triceratops, Hypsilophodon, Velociraptor: both answers, one of them wrong), so `Run1Cards` has 3 entries there and 6 in C1 to C3, which keep the original Run 1 screens. The program is told as an example, used by another team; only after the 3 questions does Prof. Morel say that their own team wants one like it, so that nothing suggests before the questions that it is made in steps. The sheet's text is unreadable (the real one says what the dinosaur ate), there is no picture (it would suggest that the program recognises images), and nothing names the steps still to come.

In C4 to C7, Prof. Morel tells the story from the start: they introduce themself and the closed program (`run1_intro`), ask the questions after Run 1 and for the paper sheet at the end, then say how the rest will go (`mission`: 4 steps, their names not given yet) and thank the group at the end. So `run1_transition` and `mentor_greeting` are no longer logged in these conditions: their words are now part of `mission`.

After sheet 3 the session is saved (`end`), then in C4 to C7 Prof. Morel announces the interview. The researcher runs it and types the code to open « Ce qui était caché » (`app/evaluation/HiddenPartsReveal.tsx`): the labels of the 5 sheets they read, the unclear one with the team's reason (Styracosaurus, wrong label), the training data, the decision tree with one wrong answer (Allosaurus) and why the score is low, word for word the same in the four conditions. The scores come from two trees built on the spot, with the team's labels (3/10) and with the right ones (5/10). `debrief:start` and `debrief:end` in the session's own file give its time (they come after `end`, so they are not in `collections.jsonl`): what the group says after `debrief:start` is not about their own mental model. At the start, `mission` says that some parts may stay closed, without saying which.

In C4 to C7 there is no sheet 2: Prof. Morel asks on screen and the group answers aloud (`run1_discussion`, `app/run1/MentalModelQuestions.tsx`). 3 open questions on how the group imagines the program (how it chooses its answer, how it was made, whether it can be wrong), with the program's 3 answers on the board. There is no prediction question before the activity: the 4 prediction dinosaurs are only on sheet 3. `run1_question:1` to `run1_question:3` in the log give the time of each one, to find it in the recording. `sheet_mid` is not logged in these conditions.

## Acknowledgments

This project was made during the scope of my Semester Project in Pr. Francesco Mondada's lab: the MOBOTS Group where I was supervised by Valentina Ferraioli.

I, Eglantine Vialaneix, make the content of this repository available to the digital public under the [Creative Common BY-NC-SA-4.0 license](https://creativecommons.org/licenses/by-nc-sa/4.0/).

![CC BY-NC-SA-4.0](/public/Creative%20Commons%20NC%20SA.svg)

<!-- 
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details. -->
