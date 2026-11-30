// =============================================================================
// Layout.tsx — Squelette commun des pages connectées : barre latérale avec le
// menu + en-tête avec l'utilisateur, puis la page courante (<Outlet />).
// Les autres pages (Sites, Alertes, Utilisateurs) seront ajoutées au menu
// dans leurs propres branches.
// =============================================================================
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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
          {/* Prochaines branches : Alertes, et (Admin) Utilisateurs */}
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
