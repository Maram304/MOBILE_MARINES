// =============================================================================
// App.tsx — Définition des routes de l'application (React Router).
//
//   /login       -> page publique de connexion
//   /dashboard   -> protégée (User ou Admin), affichée dans le Layout
//   /sites       -> CRUD des sites et seuils (User ou Admin)
//   /alertes     -> historique des alertes + « Marquer lu » (User ou Admin)
//   /utilisateurs-> gestion des comptes (Admin SEULEMENT)
//   /            -> redirige vers /dashboard
//   toute autre  -> redirige vers /dashboard
// =============================================================================
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import AlertsPage from './pages/AlertsPage';
import LocationsPage from './pages/LocationsPage';
import LoginPage from './pages/LoginPage';
import UsersPage from './pages/UsersPage';

export default function App() {
  return (
    // AuthProvider englobe tout : chaque page peut appeler useAuth().
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Routes accessibles aux rôles User et Admin */}
          <Route element={<ProtectedRoute roles={['User', 'Admin']} />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/sites" element={<LocationsPage />} />
              <Route path="/alertes" element={<AlertsPage />} />

              {/* Garde supplémentaire, réservée au rôle Admin :
                  un User qui tape /utilisateurs est renvoyé vers /dashboard */}
              <Route element={<ProtectedRoute roles={['Admin']} />}>
                <Route path="/utilisateurs" element={<UsersPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
