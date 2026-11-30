// =============================================================================
// UsersPage.tsx — Page 5 : Gestion des utilisateurs (ADMIN SEULEMENT).
//
//   - Liste des comptes (email, rôle)
//   - Création d'un utilisateur (modale)
//   - Changement de rôle (liste déroulante Admin / User sur chaque ligne)
//   - Suppression (avec confirmation)
//
// Protections :
//   * La route /utilisateurs est gardée par <ProtectedRoute roles={['Admin']}>
//     et le lien du menu est masqué pour un User (voir Layout.tsx).
//   * L'Admin connecté ne peut ni se supprimer ni retirer son propre rôle
//     Admin (sinon il perdrait l'accès à cette page).
//   * La vraie protection reste côté API : [Authorize(Roles = "Admin")].
// =============================================================================
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

import { userService } from '../api/services';
import type { CreateUserRequest, Role, UserAccount } from '../api/types';
import { useAuth } from '../auth/useAuth';
import CreateUserModal from '../components/CreateUserModal';

/**
 * Transforme une erreur en message lisible. ASP.NET Identity renvoie souvent
 * un tableau d'erreurs [{ code, description }] ; on affiche les descriptions.
 */
function apiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { description?: string }[] | { message?: string } | undefined;
    if (Array.isArray(data)) return data.map((e) => e.description).join(' ');
    if (data && 'message' in data && data.message) return data.message;
    if (err.response?.status === 403) return 'Accès refusé : réservé aux administrateurs.';
    return fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

export default function UsersPage() {
  const { user: me } = useAuth(); // l'Admin actuellement connecté
  const [users, setUsers] = useState<UserAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null); // ligne en cours de mise à jour

  // Chargement de la liste des comptes.
  useEffect(() => {
    userService
      .getAll()
      .then(setUsers)
      .catch((err) => setError(apiErrorMessage(err, 'Impossible de charger les utilisateurs.')));
  }, []);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  }

  const closeCreate = useCallback(() => setShowCreate(false), []);

  /** Est-ce le compte de l'Admin connecté ? (comparaison sur l'email du JWT) */
  const isMe = (u: UserAccount) => u.email.toLowerCase() === me?.email.toLowerCase();

  // --- Création -------------------------------------------------------------
  async function handleCreate(req: CreateUserRequest) {
    try {
      const created = await userService.create(req);
      setUsers((list) => [...(list ?? []), created]);
      setShowCreate(false);
      showToast(`Compte ${created.email} créé (${created.role}).`);
    } catch (err) {
      // On relance avec un message clair : la modale l'affichera.
      throw new Error(apiErrorMessage(err, 'Création impossible.'));
    }
  }

  // --- Changement de rôle -----------------------------------------------------
  async function handleRoleChange(u: UserAccount, role: Role) {
    setBusyId(u.id);
    try {
      await userService.changeRole(u.id, role);
      setUsers((list) => list?.map((x) => (x.id === u.id ? { ...x, role } : x)) ?? null);
      showToast(`${u.email} est maintenant ${role}.`);
    } catch (err) {
      setError(apiErrorMessage(err, 'Changement de rôle impossible.'));
    } finally {
      setBusyId(null);
    }
  }

  // --- Suppression ------------------------------------------------------------
  async function handleDelete(u: UserAccount) {
    if (!window.confirm(`Supprimer définitivement le compte ${u.email} ?`)) return;
    setBusyId(u.id);
    try {
      await userService.remove(u.id);
      setUsers((list) => list?.filter((x) => x.id !== u.id) ?? null);
      showToast(`Compte ${u.email} supprimé.`);
    } catch (err) {
      setError(apiErrorMessage(err, 'Suppression impossible.'));
    } finally {
      setBusyId(null);
    }
  }

  const adminCount = (users ?? []).filter((u) => u.role === 'Admin').length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Gestion des utilisateurs</h1>
          <p className="muted">
            {users ? `${users.length} comptes · ${adminCount} admin${adminCount > 1 ? 's' : ''}` : 'Chargement…'}
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>+ Créer un utilisateur</button>
      </div>

      {error && <div className="banner banner-alert" role="alert">{error}</div>}

      <div className="table-card">
        <table className="table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Rôle</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {users === null &&
              [1, 2, 3].map((i) => (
                <tr key={i}>
                  <td colSpan={3}><div className="skeleton" style={{ height: 20 }} /></td>
                </tr>
              ))}

            {users?.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.email}</strong>
                  {isMe(u) && <span className="you-tag">vous</span>}
                </td>
                <td>
                  {/* Liste déroulante : changer la valeur appelle l'API immédiatement.
                      Désactivée pour soi-même (on ne peut pas se retirer le rôle Admin). */}
                  <select
                    className="role-select"
                    value={u.role}
                    onChange={(e) => handleRoleChange(u, e.target.value as Role)}
                    disabled={isMe(u) || busyId === u.id}
                    aria-label={`Rôle de ${u.email}`}
                    title={isMe(u) ? 'Vous ne pouvez pas modifier votre propre rôle' : undefined}
                  >
                    <option value="User">User</option>
                    <option value="Admin">Admin</option>
                  </select>
                </td>
                <td className="actions">
                  <button
                    className="btn-ghost btn-danger"
                    onClick={() => handleDelete(u)}
                    disabled={isMe(u) || busyId === u.id}
                    title={isMe(u) ? 'Vous ne pouvez pas supprimer votre propre compte' : undefined}
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && <CreateUserModal onClose={closeCreate} onSubmit={handleCreate} />}

      <div className="toast" aria-live="polite">{toast}</div>
    </div>
  );
}
