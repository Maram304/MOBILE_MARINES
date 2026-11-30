// =============================================================================
// useAuth.ts — Le Context d'authentification + le hook useAuth().
//
// Pourquoi un fichier séparé de AuthContext.tsx ? Le "Fast Refresh" de Vite
// (rechargement à chaud pendant le développement) ne fonctionne bien que si un
// fichier .tsx exporte UNIQUEMENT des composants. On met donc ici le contexte
// et le hook, et le composant <AuthProvider> reste seul dans AuthContext.tsx.
// =============================================================================
import { createContext, useContext } from 'react';

import type { Role } from '../api/types';

/** Ce qu'on garde en mémoire pour l'utilisateur connecté. */
export interface Session {
  token: string;
  role: Role;
  email: string;
}

/** Ce que le contexte expose aux composants via useAuth(). */
export interface AuthContextValue {
  user: Session | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

/** Le contexte lui-même (rempli par <AuthProvider>). */
export const AuthContext = createContext<AuthContextValue | null>(null);

/** Hook à utiliser dans les composants : const { user, logout } = useAuth(); */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé à l’intérieur de <AuthProvider>');
  return ctx;
}
