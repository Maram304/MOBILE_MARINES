// =============================================================================
// LoginPage.tsx — Page 1 : Connexion (publique).
// Formulaire Email + Mot de passe -> POST /api/auth/login -> JWT & Rôle,
// puis redirection vers le dashboard (ou vers la page demandée avant).
// =============================================================================
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';

import { USE_MOCK } from '../api/client';
import { useAuth } from '../auth/AuthContext';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // État du formulaire ("composants contrôlés" : React possède la valeur).
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Page d'origine mémorisée par ProtectedRoute (sinon : le dashboard).
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  // Déjà connecté ? Inutile d'afficher le formulaire.
  if (isAuthenticated) return <Navigate to={from} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); // empêche le rechargement de la page par le navigateur
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit} noValidate>
        <div className="login-brand">
          <span className="brand-dot" aria-hidden />
          <h1>Monitoring IoT</h1>
        </div>
        <p className="muted">Température &amp; humidité multi-sites</p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          placeholder="nom@exemple.tn"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Mot de passe</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {/* role="alert" : le message est lu par les lecteurs d'écran */}
        {error && <p className="form-error" role="alert">{error}</p>}

        <button type="submit" className="btn-primary" disabled={loading || !email || !password}>
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>

        {USE_MOCK && (
          <p className="demo-hint">
            Mode démo : <code>admin@demo.tn</code> (Admin) ou <code>user@demo.tn</code> (User),
            mot de passe libre (4 caractères min.).
          </p>
        )}
      </form>
    </div>
  );
}

/** Transforme une erreur (axios ou autre) en message lisible pour l'utilisateur. */
function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'API injoignable. Vérifiez que le backend est démarré.';
    if (err.response.status === 401 || err.response.status === 400) return 'Email ou mot de passe incorrect.';
    return `Erreur serveur (${err.response.status}).`;
  }
  return err instanceof Error ? err.message : 'Erreur inconnue.';
}
