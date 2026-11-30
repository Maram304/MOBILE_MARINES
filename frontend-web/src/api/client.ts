// =============================================================================
// client.ts — Instance Axios partagée par toute l'application.
//
// Rôle de ce fichier (couche "Service API" de l'architecture du projet) :
//   1. Centraliser l'URL de base de l'API (lue dans le fichier .env).
//   2. Ajouter AUTOMATIQUEMENT l'en-tête "Authorization: Bearer <JWT>"
//      à chaque requête, pour que les pages n'aient jamais à s'en occuper.
//   3. Si l'API répond 401 (token expiré ou invalide), déconnecter l'utilisateur.
// =============================================================================
import axios from 'axios';

/** Clé utilisée pour ranger la session (token + rôle) dans le localStorage. */
export const SESSION_KEY = 'iot_session';

/** Mode démo : true => on n'appelle pas le backend, on utilise mock.ts. */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export const api = axios.create({
  // import.meta.env donne accès aux variables VITE_* du fichier .env
  baseURL: import.meta.env.VITE_API_URL ?? 'https://localhost:7269/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000, // 10 s max par requête
});

// --- Intercepteur de REQUÊTE : exécuté avant chaque appel HTTP -------------
api.interceptors.request.use((config) => {
  const raw = localStorage.getItem(SESSION_KEY);
  if (raw) {
    const { token } = JSON.parse(raw) as { token: string };
    // Le backend vérifie ce token grâce à [Authorize] + JwtBearer.
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Intercepteur de RÉPONSE : exécuté après chaque réponse ----------------
// Un 401 signifie que le JWT n'est plus valide : on vide la session et on
// renvoie vers la page de connexion. (On ignore le 401 de /auth/login lui-même,
// qui veut juste dire "mauvais mot de passe" et est géré par la page Login.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);
