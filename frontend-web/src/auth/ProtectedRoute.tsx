// =============================================================================
// ProtectedRoute.tsx — "Garde" de route côté frontend.
//
// - Pas connecté            -> redirection vers /login
// - Connecté mais mauvais rôle (ex. page Admin pour un User) -> retour au dashboard
// - Sinon                   -> on affiche la page demandée (<Outlet />)
//
// ⚠️ Ce n'est qu'un confort d'interface : la VRAIE sécurité est côté API
// avec [Authorize] et [Authorize(Roles = "Admin")].
// =============================================================================
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import type { Role } from '../api/types';
import { useAuth } from './AuthContext';

interface Props {
  /** Rôles autorisés. Si absent : tout utilisateur connecté est accepté. */
  roles?: Role[];
}

export default function ProtectedRoute({ roles }: Props) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    // On mémorise la page demandée pour y revenir après la connexion.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
