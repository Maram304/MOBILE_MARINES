// =============================================================================
// LocationsPage.tsx — Page 3 : CRUD Sites & Seuils (User / Admin).
//
//   C (Create) : bouton "Ajouter un site"      -> modale vide   -> POST
//   R (Read)   : tableau de tous les sites     -> GET
//   U (Update) : bouton "Modifier" d'une ligne -> modale remplie -> PUT
//   D (Delete) : bouton "Supprimer"            -> confirmation  -> DELETE
//
// Colonnes : Nom, GPS (Lat/Lon), Rayon (m), Seuils actifs (temp. et humidité).
// =============================================================================
import { useCallback, useEffect, useState } from 'react';

import { locationService } from '../api/services';
import type { Location, LocationInput } from '../api/types';
import LocationFormModal from '../components/LocationFormModal';

/**
 * État de la modale :
 *  - closed            : fermée
 *  - { mode: 'create' }: ouverte pour un nouveau site
 *  - { mode: 'edit' }  : ouverte pour modifier "location"
 */
type ModalState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; location: Location };

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[] | null>(null); // null = chargement
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' });
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null); // message de confirmation

  // --- READ : chargement de la liste au montage de la page ---------------
  useEffect(() => {
    locationService
      .getAll()
      .then(setLocations)
      .catch(() => setError('Impossible de charger les sites.'));
  }, []);

  /** Affiche un petit message de succès qui disparaît après 3 secondes. */
  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  }

  // useCallback : la même fonction est gardée entre les rendus, ce qui évite
  // de relancer l'effet "touche Échap" de la modale à chaque frappe.
  const closeModal = useCallback(() => setModal({ mode: 'closed' }), []);

  // --- CREATE / UPDATE : appelée par la modale avec les données validées --
  async function handleSubmit(input: LocationInput) {
    if (modal.mode === 'edit') {
      const updated = await locationService.update(modal.location.id, input);
      // On remplace l'ancien site par la version renvoyée par l'API.
      setLocations((list) => list?.map((l) => (l.id === updated.id ? updated : l)) ?? null);
      showToast(`Site « ${updated.name} » modifié.`);
    } else {
      const created = await locationService.create(input);
      setLocations((list) => [...(list ?? []), created]);
      showToast(`Site « ${created.name} » ajouté.`);
    }
    closeModal();
  }

  // --- DELETE : après confirmation de l'utilisateur ----------------------
  async function handleDelete(location: Location) {
    const ok = window.confirm(
      `Supprimer le site « ${location.name} » ?\nSes mesures et alertes associées seront aussi supprimées côté serveur.`,
    );
    if (!ok) return;
    try {
      await locationService.remove(location.id);
      setLocations((list) => list?.filter((l) => l.id !== location.id) ?? null);
      showToast(`Site « ${location.name} » supprimé.`);
    } catch {
      setError('La suppression a échoué.');
    }
  }

  // Filtre de recherche par nom ou description (insensible à la casse).
  const visible = (locations ?? []).filter((l) =>
    `${l.name} ${l.description ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Sites &amp; seuils</h1>
          <p className="muted">
            {locations ? `${locations.length} site${locations.length > 1 ? 's' : ''} surveillé${locations.length > 1 ? 's' : ''}` : 'Chargement…'}
          </p>
        </div>
        <div className="filters">
          <input
            type="search"
            placeholder="Rechercher un site…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher un site"
          />
          <button className="btn-primary" onClick={() => setModal({ mode: 'create' })}>
            + Ajouter un site
          </button>
        </div>
      </div>

      {error && <div className="banner banner-alert" role="alert">{error}</div>}

      {/* ---------------- Tableau des sites ---------------- */}
      <div className="table-card">
        <table className="table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>GPS (Lat / Lon)</th>
              <th className="num">Rayon</th>
              <th>Température</th>
              <th>Humidité</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {locations === null &&
              // Lignes "squelettes" pendant le chargement
              [1, 2, 3].map((i) => (
                <tr key={i}>
                  <td colSpan={6}><div className="skeleton" style={{ height: 20 }} /></td>
                </tr>
              ))}

            {locations !== null && visible.length === 0 && (
              <tr>
                <td colSpan={6} className="empty">
                  {search ? 'Aucun site ne correspond à la recherche.' : 'Aucun site. Cliquez sur « Ajouter un site ».'}
                </td>
              </tr>
            )}

            {visible.map((l) => (
              <tr key={l.id}>
                <td>
                  <strong>{l.name}</strong>
                  {l.description && <div className="muted small">{l.description}</div>}
                </td>
                <td className="mono">
                  {/* Lien Google Maps pratique pour vérifier la position */}
                  <a
                    href={`https://www.google.com/maps?q=${l.latitude},${l.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Voir sur la carte"
                  >
                    {l.latitude.toFixed(4)}, {l.longitude.toFixed(4)}
                  </a>
                </td>
                <td className="num">{l.radiusMeters} m</td>
                <td><span className="chip chip-temp">{l.minTemp} – {l.maxTemp} °C</span></td>
                <td><span className="chip chip-hum">{l.minHumidity} – {l.maxHumidity} %</span></td>
                <td className="actions">
                  <button className="btn-ghost" onClick={() => setModal({ mode: 'edit', location: l })}>Modifier</button>
                  <button className="btn-ghost btn-danger" onClick={() => handleDelete(l)}>Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---------------- Modale Ajout / Édition ---------------- */}
      {modal.mode !== 'closed' && (
        <LocationFormModal
          // "key" force une modale neuve à chaque ouverture (formulaire réinitialisé)
          key={modal.mode === 'edit' ? modal.location.id : 'new'}
          location={modal.mode === 'edit' ? modal.location : null}
          onClose={closeModal}
          onSubmit={handleSubmit}
        />
      )}

      {/* aria-live : le message est annoncé par les lecteurs d'écran */}
      <div className="toast" aria-live="polite">{toast}</div>
    </div>
  );
}
