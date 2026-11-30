// =============================================================================
// AlertsPage.tsx — Page 4 : Historique des alertes (User / Admin).
//
// Tableau : Site, Métrique, Valeur mesurée vs Seuil, Date, Statut, action
// « Marquer lu ». Filtres par site et par statut (toutes / non lues),
// bouton « Tout marquer lu », et pagination (10 lignes par page).
//
// Rappel du flux : quand un capteur envoie une mesure hors seuil, l'API crée
// une ligne Alert (IsRead = false) et envoie un push FCM. Cette page affiche
// ces lignes et permet de les passer à IsRead = true (PUT).
// =============================================================================
import { useEffect, useState } from 'react';

import { alertService, locationService, notifyAlertsChanged } from '../api/services';
import type { Alert, Location } from '../api/types';

const PAGE_SIZE = 10;

/** Date lisible en français : "30/11/2026 14:05". */
const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[] | null>(null); // null = chargement
  const [locations, setLocations] = useState<Location[]>([]);
  const [error, setError] = useState<string | null>(null);

  // --- Filtres (envoyés à l'API comme paramètres de requête) ---------------
  const [locationId, setLocationId] = useState<number | undefined>(undefined); // undefined = tous les sites
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);

  // Liste des sites pour le filtre (une seule fois).
  useEffect(() => {
    locationService.getAll().then(setLocations).catch(() => {});
  }, []);

  // Rechargement des alertes à chaque changement de filtre.
  useEffect(() => {
    let cancelled = false; // ignore une réponse arrivée après un nouveau filtre
    alertService
      .getAll({ locationId, unreadOnly })
      .then((list) => {
        if (cancelled) return;
        setAlerts(list);
        setError(null);
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger les alertes.');
      });
    return () => {
      cancelled = true;
    };
  }, [locationId, unreadOnly]);

  /** Changer un filtre : retour à la page 1 et squelettes pendant le chargement. */
  function changeFilter(update: () => void) {
    setAlerts(null);
    setPage(1);
    update();
  }

  // --- Action « Marquer lu » ----------------------------------------------
  async function markAsRead(alert: Alert) {
    try {
      await alertService.markAsRead(alert.id);
      setAlerts((list) => {
        if (!list) return list;
        // Filtre "non lues" actif : l'alerte lue disparaît de la liste.
        // Sinon : on la garde en changeant seulement son statut.
        return unreadOnly
          ? list.filter((a) => a.id !== alert.id)
          : list.map((a) => (a.id === alert.id ? { ...a, isRead: true } : a));
      });
      notifyAlertsChanged(); // met à jour le badge du menu
    } catch {
      setError('Impossible de marquer l’alerte comme lue.');
    }
  }

  /** Marque toutes les alertes non lues affichées (une requête PUT par alerte). */
  async function markAllAsRead() {
    const unread = (alerts ?? []).filter((a) => !a.isRead);
    try {
      await Promise.all(unread.map((a) => alertService.markAsRead(a.id)));
      setAlerts((list) => (unreadOnly ? [] : list?.map((a) => ({ ...a, isRead: true })) ?? null));
      notifyAlertsChanged();
    } catch {
      setError('Certaines alertes n’ont pas pu être marquées comme lues.');
    }
  }

  const unreadCount = (alerts ?? []).filter((a) => !a.isRead).length;

  // --- Pagination côté client --------------------------------------------
  const total = alerts?.length ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageItems = (alerts ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Historique des alertes</h1>
          <p className="muted">
            {alerts ? `${total} alerte${total > 1 ? 's' : ''} · ${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` : 'Chargement…'}
          </p>
        </div>

        {/* ---------------- Filtres ---------------- */}
        <div className="filters">
          <label>
            Site
            <select
              value={locationId ?? ''}
              onChange={(e) => changeFilter(() => setLocationId(e.target.value ? Number(e.target.value) : undefined))}
            >
              <option value="">Tous les sites</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </label>
          <div className="segmented" role="group" aria-label="Statut">
            <button type="button" className={!unreadOnly ? 'active' : ''} aria-pressed={!unreadOnly} onClick={() => changeFilter(() => setUnreadOnly(false))}>
              Toutes
            </button>
            <button type="button" className={unreadOnly ? 'active' : ''} aria-pressed={unreadOnly} onClick={() => changeFilter(() => setUnreadOnly(true))}>
              Non lues
            </button>
          </div>
          <button className="btn-ghost" onClick={markAllAsRead} disabled={unreadCount === 0}>
            Tout marquer lu
          </button>
        </div>
      </div>

      {error && <div className="banner banner-alert" role="alert">{error}</div>}

      {/* ---------------- Tableau des alertes ---------------- */}
      <div className="table-card">
        <table className="table">
          <thead>
            <tr>
              <th>Site</th>
              <th>Métrique</th>
              <th>Valeur mesurée vs seuil</th>
              <th>Date</th>
              <th>Statut</th>
              <th aria-label="Action" />
            </tr>
          </thead>
          <tbody>
            {alerts === null &&
              [1, 2, 3, 4].map((i) => (
                <tr key={i}>
                  <td colSpan={6}><div className="skeleton" style={{ height: 20 }} /></td>
                </tr>
              ))}

            {alerts !== null && total === 0 && (
              <tr>
                <td colSpan={6} className="empty">
                  {unreadOnly ? '✓ Aucune alerte non lue.' : 'Aucune alerte pour ce filtre.'}
                </td>
              </tr>
            )}

            {pageItems.map((a) => {
              const isTemp = a.metric === 'Temp';
              const unit = isTemp ? '°C' : '%';
              // Dépassement du seuil MAX (valeur trop haute) ou du MIN (trop basse) ?
              const above = a.value > a.threshold;
              const gap = Math.abs(a.value - a.threshold).toFixed(1);
              return (
                // Les lignes non lues sont mises en évidence (classe "unread").
                <tr key={a.id} className={a.isRead ? '' : 'unread'}>
                  <td><strong>{a.locationName ?? `Site #${a.locationId}`}</strong></td>
                  <td>
                    <span className={`chip ${isTemp ? 'chip-temp' : 'chip-hum'}`}>
                      {isTemp ? 'Température' : 'Humidité'}
                    </span>
                  </td>
                  <td className="mono">
                    <strong className="danger">{a.value} {unit}</strong>
                    <span className="muted"> {above ? '>' : '<'} seuil {above ? 'max' : 'min'} {a.threshold} {unit}</span>
                    <div className="muted small">{above ? '+' : '−'}{gap} {unit} d’écart</div>
                  </td>
                  <td className="mono">{formatDate(a.createdAt)}</td>
                  <td>
                    {a.isRead ? <span className="status read">Lue</span> : <span className="status unread">● Non lue</span>}
                  </td>
                  <td className="actions">
                    {!a.isRead && (
                      <button className="btn-ghost" onClick={() => markAsRead(a)}>Marquer lu</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ---------------- Pagination ---------------- */}
      {pageCount > 1 && (
        <nav className="pagination" aria-label="Pagination">
          <button className="btn-ghost" onClick={() => setPage((p) => p - 1)} disabled={page === 1}>← Précédent</button>
          <span className="muted">Page {page} / {pageCount}</span>
          <button className="btn-ghost" onClick={() => setPage((p) => p + 1)} disabled={page === pageCount}>Suivant →</button>
        </nav>
      )}
    </div>
  );
}
