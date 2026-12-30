# Flow — Productivité & Révisions Étudiantes

Application web **local-first** (sans backend, persistance locale dans `localStorage` via Zustand) pensée pour organiser la vie universitaire et les révisions au quotidien, sur mobile comme sur desktop.

- **Démo en ligne** : https://flow-study-productivity.lovable.app

---

## Modules & Fonctionnalités

- **Accueil (`/`)** — Tableau de bord modulable avec widgets activables (`overview`, `streak`, `pomodoro`, `flashcard`, `freetime`), citations, suivi rapide de la journée et navigation par barre d'onglets personnalisable avec swipe latéral (`EdgeSwipe`).
- **Révisions (`/study`)** — 5 méthodes d'apprentissage : **Fiches**, **Flashcards**, **QCM**, **Textes à trous (Cloze)** et **Feynman**.
  - Tableau de bord par matière (nombre de leçons, score QCM, barre segmentée flashcards, % textes à trous, liens avec les examens).
  - **QCM (`Quiz.tsx`)** : file mélangée sans répétition, bilan détaillé en fin de session et persistance du score uniquement à la complétion.
  - **Import multiformat local (`study-import.ts`, `AddStudyContent.tsx`)** : création orientée format, collage structuré (`question :: réponse`, QCM avec réponses et explications), aperçu modifiable et validation par lot avant enregistrement (rejet des QCM ambigus jusqu'à correction).
- **Focus (`/focus`, `FocusClock.tsx`, `focus-timer.ts`)** — Minuteur Pomodoro et mode examen avec sélecteur heures/minutes, enchaînement automatique travail/pause configurable, alarmes sonores, lien avec une tâche ou un événement de l'agenda, et **persistance globale par échéance (`endAt` / `startAt`)** qui survit à la navigation et aux onglets suspendus avec rattrapage exact des cycles.
- **Agenda (`/agenda`)** — Vue emploi du temps avec types d'événements (`course`, `campus`, `event`, `birthday`), temps de trajet aller/retour pour calculer automatiquement les créneaux libres (`freeSlots`), déplacement par glisser-déposer (souris et tactile) et mise en avant des anniversaires.
- **Examens / Université (`/uni`)** — Gestion des examens et devoirs (matière, date relative, objectif de note `/20`, priorité) et **rétro-planning automatique** générant des sessions de révision à `J-14`, `J-7`, `J-3` et `J-1` dans l'agenda.
- **Tâches (`/tasks`)** — Statuts (`todo`, `progress`, `advanced`, `done`), matière associée, tâche prioritaire (« One Thing ») et raccourcis rapides.
- **Habitudes (`/habits`)** — Matrice hebdomadaire lundi–dimanche avec jours configurables par habitude et calcul de série (`streakOf`).
- **Notes & Dictée vocale (`/notes`, `DictationEditor.tsx`, `use-dictation.ts`)** — Prise de notes catégorisée (`Maison`, `Vie Perso`, `Université`), dictée vocale continue avec redémarrage automatique après silence et reprise immédiate au clavier (également disponible en mode Feynman).
- **Sons d'ambiance (`/sounds`, `AmbientPlayer.tsx`, `ambient-audio.ts`)** — Synthèse audio locale 100 % navigateur (WAV bouclables de 30 s : Bruit blanc, Bruit brun, Pluie, Café, Ondes alpha), mini-lecteur permanent monté à la racine (persistant pendant la navigation) avec support Web Audio (`GainNode`) et `MediaSession`.
- **Paramètres (`/settings`)** — Thème sombre/clair, ordre des onglets, matières, widgets, réglages du minuteur et lignes RATP favorites avec liens trafic officiels.

---

## Architecture & Choix Techniques

- **Stack** : React 19, TypeScript, Vite 8, TanStack Start / Router / Query, Tailwind CSS v4, Radix UI (shadcn/ui), Zustand, Vitest + Testing Library.
- **Approche local-first** : toutes les données résident dans un store Zustand unique persisté (`src/lib/store.ts`, clé `flow-v1` dans `localStorage`, réhydratation dans `src/routes/__root.tsx`). Aucune base de données ni secret côté client.

### Structure du code

| Dossier | Rôle |
| --- | --- |
| `src/routes/` | Pages de l'application (`index`, `study`, `focus`, `agenda`, `uni`, `tasks`, `habits`, `notes`, `sounds`, `settings`) et racine `__root.tsx` |
| `src/components/flow/` | Composants métier partagés (`AddStudyContent`, `AmbientPlayer`, `DictationEditor`, `EdgeSwipe`, `FocusClock`, `Quiz`, `StudyInsights`, `TabBar`, primitives `ui.tsx`) |
| `src/lib/` | Logique pure et persistance (`store.ts`, `study-import.ts`, `focus-timer.ts`, `ambient-audio.ts`, `insights.ts`) |
| `src/test/` | 6 suites de tests Vitest (`app-routing`, `dictation`, `flow-rules`, `import-timer`, `quiz`, `study-creation`) |

---

## Développement local & Tests

### Prérequis

- Node.js (et npm) **ou** [Bun](https://bun.sh) (`bun.lock` fourni).

### Commandes

```bash
npm install        # Installer les dépendances
npm run dev        # Lancer le serveur de développement (Vite)
npm run build      # Compiler pour la production
npm test           # Exécuter les tests Vitest
npm run lint       # Vérifier le code avec ESLint
```

Les 6 suites de tests Vitest couvrent le routage, la dictée vocale, les règles métier, l'import multiformat et le minuteur persistant, les sessions QCM ainsi que la création de leçons.

---

## Origine & Roadmap

Ce projet a été prototypé initialement avec [Lovable](https://lovable.dev) et continue d'évoluer sur cette base React / TanStack Start.

L'historique détaillé des raffinements et le seul point encore ouvert (alertes trafic RATP en direct, bloquées faute d'API publique sans clé exposée dans une app local-first) sont suivis dans [`roadmap.md`](roadmap.md).
