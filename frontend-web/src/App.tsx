// =============================================================================
// App.tsx — Définition des routes de l'application (React Router).
//
//   /login       -> page publique de connexion
//   /dashboard   -> protégée (User ou Admin), affichée dans le Layout
//   /sites       -> CRUD des sites et seuils (User ou Admin)
//   /            -> redirige vers /dashboard
//   toute autre  -> redirige vers /dashboard
//
// Les prochaines pages (sites, alertes, utilisateurs) s'ajouteront ici.
// =============================================================================
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import LocationsPage from './pages/LocationsPage';
import LoginPage from './pages/LoginPage';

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
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
