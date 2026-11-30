# frontend-web — Application web React

Interface web du projet **Monitoring IoT Température & Humidité Multi-Sites** :
piloter les sites, consulter les statistiques périodiques, surveiller les alertes
et (Admin) gérer les utilisateurs.

Stack : **React 19 + TypeScript + Vite**, React Router, Axios, Recharts.

## Lancer le projet

```bash
cd frontend-web
npm install
cp .env.example .env      # puis adapter VITE_API_URL si besoin
npm run dev               # http://localhost:5173
```

### Mode démo (sans backend)
Avec `VITE_USE_MOCK=true` dans `.env`, l'application utilise des données simulées
(`src/api/mock.ts`). Les modifications (sites, alertes lues) sont gardées en mémoire
et disparaissent au rechargement de la page (F5). Comptes de démo :

| Email | Rôle | Mot de passe |
|---|---|---|
| `admin@demo.tn` | Admin | libre (4 caractères min.) |
| `user@demo.tn` | User | libre (4 caractères min.) |

Pour utiliser le vrai backend ASP.NET Core : `VITE_USE_MOCK=false` et
`VITE_API_URL=https://localhost:<port>/api`. Le backend doit autoriser l'origine
`http://localhost:5173` dans sa politique **CORS**.

## Pages réalisées

| # | Page | Accès | Contenu |
|---|---|---|---|
| 1 | Connexion (`/login`) | Public | Email + mot de passe → JWT & rôle |
| 2 | Dashboard périodique (`/dashboard`) | User / Admin | Filtres site + période (24h/7j/30j), cartes KPI temp./humidité moy/min/max, courbes temporelles avec seuils, bandeau des alertes récentes |
| 3 | Sites & seuils (`/sites`) | User / Admin | Tableau (nom, GPS lat/lon, rayon, seuils actifs), recherche, modale Ajout/Édition validée (GPS + limites temp. & humidité), suppression avec confirmation |
| 4 | Historique des alertes (`/alertes`) | User / Admin | Tableau (site, métrique, valeur mesurée vs seuil + écart, date, statut), filtres site / non lues, « Marquer lu » et « Tout marquer lu », pagination ; badge du nombre d'alertes non lues dans le menu |

## Structure

```
src/
├── api/
│   ├── types.ts        # Types des DTO JSON (Location, SensorReading, Alert…)
│   ├── client.ts       # Instance Axios : URL de base + en-tête Bearer JWT automatique + gestion du 401
│   ├── services.ts     # Une fonction par appel d'API (les pages n'appellent que ça)
│   └── mock.ts         # Fausse API pour développer sans backend
├── auth/
│   ├── AuthContext.tsx # Session globale (JWT, rôle), login(), logout(), useAuth()
│   └── ProtectedRoute.tsx # Garde de route : non connecté → /login, mauvais rôle → /dashboard
├── components/
│   ├── Layout.tsx      # Menu latéral + barre du haut (email, rôle, déconnexion)
│   ├── KpiCard.tsx     # Carte moyenne / min / max
│   ├── ReadingsChart.tsx # Courbe Recharts + lignes de seuil
│   ├── AlertsBanner.tsx  # Bandeau des alertes non lues
│   └── LocationFormModal.tsx # Modale Ajout / Édition d'un site (avec validation)
├── pages/
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx
│   ├── LocationsPage.tsx
│   └── AlertsPage.tsx
├── App.tsx             # Routes
├── main.tsx            # Point d'entrée
└── index.css           # Styles (thème clair/sombre automatique)
```

## Contrat d'API attendu (à valider avec l'équipe backend)

| Méthode | Route | Réponse |
|---|---|---|
| POST | `/api/auth/login` `{ email, password }` | `{ token, role, email }` |
| GET | `/api/locations` | `Location[]` |
| POST | `/api/locations` (corps : site sans `id`/`createdAt`) | `Location` créé (201) |
| PUT | `/api/locations/{id}` (même corps) | `Location` modifié |
| DELETE | `/api/locations/{id}` | 204 No Content |
| GET | `/api/readings?locationId=1&period=24h` | `SensorReading[]` (courbes) |
| GET | `/api/readings/stats?locationId=1&period=24h` | `{ locationId, period, count, temperature: {avg,min,max}, humidity: {avg,min,max} }` |
| GET | `/api/alerts?unreadOnly=true&locationId=1` (paramètres optionnels) | `Alert[]` triées de la plus récente à la plus ancienne, avec `locationName` |
| PUT | `/api/alerts/{id}/read` | 204 No Content (passe `IsRead` à `true`) |

`period` vaut `24h`, `7d` ou `30d`. Toutes les routes sauf `/auth/login` attendent
l'en-tête `Authorization: Bearer <JWT>` (ajouté automatiquement par `client.ts`).
Les noms de champs JSON sont en camelCase (comportement par défaut d'ASP.NET Core).
