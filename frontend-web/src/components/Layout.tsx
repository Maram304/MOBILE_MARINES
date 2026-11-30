// =============================================================================
// Layout.tsx — Squelette commun des pages connectées : barre latérale avec le
// menu + en-tête avec l'utilisateur, puis la page courante (<Outlet />).
// Le lien "Alertes" affiche un badge avec le nombre d'alertes non lues.
// Le lien "Utilisateurs" n'apparaît que pour le rôle Admin.
// =============================================================================
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { ALERTS_CHANGED_EVENT, alertService } from '../api/services';
import { useAuth } from '../auth/useAuth';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  // Nombre d'alertes non lues pour le badge du menu. Recalculé :
  //  - à chaque changement de page (location.pathname),
  //  - quand une page signale qu'une alerte a été marquée lue (événement).
  useEffect(() => {
    const refresh = () =>
      alertService
        .getRecent()
        .then((list) => setUnreadCount(list.length))
        .catch(() => {}); // le badge n'est pas essentiel : on ignore l'erreur
    refresh();
    window.addEventListener(ALERTS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(ALERTS_CHANGED_EVENT, refresh);
  }, [location.pathname]);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-dot" aria-hidden />
          Monitoring IoT
        </div>
        <nav>
          {/* NavLink ajoute la classe "active" sur le lien de la page courante */}
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/sites">Sites &amp; seuils</NavLink>
          <NavLink to="/alertes">
            Alertes
            {unreadCount > 0 && (
              <span className="nav-badge" aria-label={`${unreadCount} non lues`}>{unreadCount}</span>
            )}
          </NavLink>
          {/* Menu masqué si User : le lien n'est rendu que pour un Admin.
              (La route est aussi protégée, et l'API refuse avec 403.) */}
          {isAdmin && <NavLink to="/utilisateurs">Utilisateurs</NavLink>}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <span className="muted">{user?.email}</span>
          <span className={`role-badge ${user?.role === 'Admin' ? 'admin' : ''}`}>{user?.role}</span>
          <button className="btn-ghost" onClick={handleLogout}>Déconnexion</button>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
