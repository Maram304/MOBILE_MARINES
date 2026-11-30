// =============================================================================
// AuthContext.tsx — État d'authentification global (couche "Routage &
// AuthContext" de l'architecture).
//
// Un Context React rend une valeur accessible à TOUS les composants sans la
// passer de parent en enfant. Ici on partage : l'utilisateur connecté (email +
// rôle), son JWT, et les fonctions login() / logout().
//
// La session est aussi sauvegardée dans le localStorage pour rester connecté
// après un rafraîchissement de la page (F5).
// =============================================================================
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { SESSION_KEY } from '../api/client';
import { authService } from '../api/services';
import type { Role } from '../api/types';

/** Ce qu'on garde en mémoire pour l'utilisateur connecté. */
interface Session {
  token: string;
  role: Role;
  email: string;
}

/** Ce que le contexte expose aux composants via useAuth(). */
interface AuthContextValue {
  user: Session | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Lit la date d'expiration ("exp", en secondes) dans le payload du JWT.
 * Un JWT = header.payload.signature, chaque partie encodée en Base64URL.
 * On ne VÉRIFIE pas la signature ici (c'est le travail du backend), on lit
 * seulement "exp" pour ne pas garder une session déjà expirée.
 */
function isTokenExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return exp !== undefined && exp * 1000 < Date.now();
  } catch {
    return false; // format inattendu : on laisse le backend décider (401)
  }
}

/** Restaure la session depuis le localStorage au démarrage de l'application. */
function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  const session = JSON.parse(raw) as Session;
  if (isTokenExpired(session.token)) {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
  return session;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // L'initialisation "paresseuse" (fonction) lit le localStorage une seule fois.
  const [user, setUser] = useState<Session | null>(loadSession);

  const login = useCallback(async (email: string, password: string) => {
    // Appel POST /api/auth/login ; lève une erreur si les identifiants sont faux.
    const { token, role, email: userEmail } = await authService.login(email, password);
    const session: Session = { token, role, email: userEmail };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session)); // lu par l'intercepteur axios
    setUser(session);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  // useMemo évite de recréer l'objet (et de re-rendre les consommateurs)
  // tant que l'utilisateur ne change pas.
  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: user !== null, isAdmin: user?.role === 'Admin', login, logout }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Hook à utiliser dans les composants : const { user, logout } = useAuth(); */
// (Un fichier qui exporte un composant ET un hook déclenche un avertissement
// du "Fast Refresh" de Vite ; c'est sans conséquence ici.)
// eslint-disable-next-line react/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé à l’intérieur de <AuthProvider>');
  return ctx;
}
