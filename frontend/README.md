# LearnClassRoom — Frontend

Application React 19 + TypeScript + Vite connectée à l'API Node/Express du dossier `../backend`.

## Démarrage

```bash
cp .env.example .env
npm install
npm run dev
```

Le backend doit tourner sur `http://localhost:3000` (CORS autorise `http://localhost:5173`).
La variable `VITE_API_URL` pointe vers le préfixe `/api` (il n'existe pas de `/api/v1`).

## Scripts

| Script | Commande | Rôle |
| --- | --- | --- |
| `npm run dev` | Vite | Serveur de développement |
| `npm run build` | `tsc -b && vite build` | Build de production |
| `npm run typecheck` | `tsc --noEmit` | Vérification des types (mode strict) |
| `npm run lint` | ESLint | Qualité du code |
| `npm run preview` | Vite preview | Prévisualisation du build |

## Architecture

```
src/
├── entities/          Types du contrat backend (api, auth, user, course, enrollment)
├── services/          Client HTTP unique + services par domaine
├── contexts/          AuthProvider (session, refresh, déconnexion)
├── components/
│   ├── ui/            Design system : Button, Input, Modal, Toast, Table, etc.
│   └── layout/        Navbar, Footer, Sidebar, Brand, ThemeToggle
├── layouts/           PublicLayout, AuthLayout, DashboardLayout
├── router/            Routes, guards (RequireAuth, GuestOnly, RequireRole), rôles
├── hooks/             useToast, useDebouncedValue
├── pages/
│   ├── public/        Accueil, catalogue, détail cours, à propos
│   ├── auth/          Login, Register, mot de passe, email, profil, sessions
│   ├── learner/       Tableau de bord et mes cours
│   ├── teacher/       Tableau de bord, gestion et édition des formations
│   └── admin/         Tableau de bord et gestion des utilisateurs
└── styles/            Tokens, reset, composants UI et layouts
```

## Règles d'intégration backend

- **Préfixe** : `/api`. **Auth** : `Authorization: Bearer <access_token>` (aucun cookie).
- **Enveloppe succès** : `{ success: true, data, "request-id" }`.
- **Enveloppe erreur** : `{ success: false, error: { code, message, details? }, request_id }`.
- **Rôles** : `admin`, `teacher`, `learner`. L'inscription crée toujours `learner`.
- **Refresh** : le client (`src/services/apiClient.ts`) tente automatiquement `/auth/refresh` sur 401, avec déduplication des appels concurrents, puis redirige vers la connexion si la session est révoquée.
- **Pagination** : `meta` pour `GET /users`, `data.pagination` pour les cours et inscriptions.
- **Email vérifié** : obligatoire côté backend pour toutes les routes `/users` et `/demo/verified`.
- Les tokens sont conservés dans `sessionStorage` (clé `learnclassroom_session`).

## Fonctionnalités

- Visiteur : accueil, catalogue filtrable/recherchable, détail d'un cours, création de compte, connexion, mot de passe oublié/réinitialisation, vérification d'email.
- Apprenant : inscription à un cours, progression des leçons, tableau de bord, mes cours.
- Enseignant : création/édition/suppression de cours, modules et leçons, publication, archivage.
- Administrateur : statistiques, gestion des utilisateurs (rôle, statut, sessions, événements de sécurité), gestion des formations.
- Commun : profil, sécurité des sessions, changement de mot de passe et d'email, thème clair/sombre, responsive, notifications toast, page 404.
