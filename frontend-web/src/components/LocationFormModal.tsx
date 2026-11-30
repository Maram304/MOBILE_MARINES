// =============================================================================
// LocationFormModal.tsx — Modale d'AJOUT ou d'ÉDITION d'un site.
//
// - location = null      -> mode "Ajouter" (formulaire vide)
// - location = un site   -> mode "Modifier" (formulaire pré-rempli)
//
// Champs : nom, description, coordonnées GPS (lat/lon), rayon de tolérance,
// limites de température et d'humidité. Le formulaire est validé AVANT
// l'envoi (le backend doit aussi valider : ne jamais faire confiance au client).
// =============================================================================
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';

import type { Location, LocationInput } from '../api/types';

interface Props {
  location: Location | null; // null = création
  onClose: () => void;
  /** Appelée avec les données validées ; doit renvoyer une Promise (appel API). */
  onSubmit: (input: LocationInput) => Promise<void>;
}

/**
 * Dans un <input>, la valeur est toujours une CHAÎNE. On garde donc un état
 * "texte" pour chaque champ, et on convertit en nombres seulement à l'envoi.
 */
type FormState = Record<keyof LocationInput, string>;

/** Valeurs de départ : vides en création, celles du site en édition. */
function toFormState(l: Location | null): FormState {
  return {
    name: l?.name ?? '',
    description: l?.description ?? '',
    latitude: l ? String(l.latitude) : '',
    longitude: l ? String(l.longitude) : '',
    radiusMeters: l ? String(l.radiusMeters) : '100',
    minTemp: l ? String(l.minTemp) : '',
    maxTemp: l ? String(l.maxTemp) : '',
    minHumidity: l ? String(l.minHumidity) : '',
    maxHumidity: l ? String(l.maxHumidity) : '',
  };
}

/**
 * Règles de validation. Renvoie un objet { champ: message } ; vide = valide.
 * On compare aussi min < max pour les seuils.
 */
function validate(f: FormState): Partial<Record<keyof LocationInput, string>> {
  const errors: Partial<Record<keyof LocationInput, string>> = {};
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s));

  if (f.name.trim().length < 2) errors.name = 'Le nom doit contenir au moins 2 caractères.';

  const lat = num(f.latitude);
  if (Number.isNaN(lat) || lat < -90 || lat > 90) errors.latitude = 'Latitude entre -90 et 90.';
  const lon = num(f.longitude);
  if (Number.isNaN(lon) || lon < -180 || lon > 180) errors.longitude = 'Longitude entre -180 et 180.';

  const radius = num(f.radiusMeters);
  if (Number.isNaN(radius) || radius <= 0) errors.radiusMeters = 'Rayon > 0 m.';

  const minT = num(f.minTemp);
  const maxT = num(f.maxTemp);
  if (Number.isNaN(minT)) errors.minTemp = 'Obligatoire.';
  if (Number.isNaN(maxT)) errors.maxTemp = 'Obligatoire.';
  else if (!Number.isNaN(minT) && minT >= maxT) errors.maxTemp = 'Doit être supérieur au minimum.';

  const minH = num(f.minHumidity);
  const maxH = num(f.maxHumidity);
  if (Number.isNaN(minH) || minH < 0 || minH > 100) errors.minHumidity = 'Entre 0 et 100 %.';
  if (Number.isNaN(maxH) || maxH < 0 || maxH > 100) errors.maxHumidity = 'Entre 0 et 100 %.';
  else if (!Number.isNaN(minH) && minH >= maxH) errors.maxHumidity = 'Doit être supérieur au minimum.';

  return errors;
}

export default function LocationFormModal({ location, onClose, onSubmit }: Props) {
  const isEdit = location !== null;
  const [form, setForm] = useState<FormState>(() => toFormState(location));
  const [touched, setTouched] = useState(false); // afficher les erreurs après le 1er envoi
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const firstInput = useRef<HTMLInputElement>(null);

  const errors = validate(form);
  const isValid = Object.keys(errors).length === 0;

  // À l'ouverture : focus sur le premier champ + fermeture avec la touche Échap.
  useEffect(() => {
    firstInput.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey); // nettoyage
  }, [onClose]);

  /** Met à jour UN champ du formulaire (fonction générique pour tous les inputs). */
  const set = (field: keyof FormState) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!isValid) return; // les messages d'erreur s'affichent sous les champs

    setSaving(true);
    setServerError(null);
    try {
      // Conversion texte -> nombres au format attendu par l'API.
      await onSubmit({
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radiusMeters: Number(form.radiusMeters),
        minTemp: Number(form.minTemp),
        maxTemp: Number(form.maxTemp),
        minHumidity: Number(form.minHumidity),
        maxHumidity: Number(form.maxHumidity),
      });
      // En cas de succès, c'est la page parente qui ferme la modale.
    } catch {
      setServerError('Échec de l’enregistrement. Réessayez.');
      setSaving(false);
    }
  }

  /** Affiche un champ numérique avec son libellé et son erreur (appelée comme une fonction, pas comme un composant, pour ne pas perdre le focus à chaque frappe). */
  const numberField = ({ field, label, step = 'any' }: { field: keyof FormState; label: string; step?: string }) => (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        inputMode="decimal"
        value={form[field]}
        onChange={set(field)}
        aria-invalid={touched && !!errors[field]}
      />
      {touched && errors[field] && <small className="field-error">{errors[field]}</small>}
    </label>
  );

  return (
    // Clic sur le fond sombre = fermer ; clic dans la boîte = ne rien faire.
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} noValidate>
          <header className="modal-header">
            <h2 id="location-modal-title">{isEdit ? `Modifier « ${location.name} »` : 'Ajouter un site'}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
          </header>

          <div className="modal-body">
            {/* ----- Identité du site ----- */}
            <label className="field">
              <span>Nom du site</span>
              <input ref={firstInput} value={form.name} onChange={set('name')} aria-invalid={touched && !!errors.name} />
              {touched && errors.name && <small className="field-error">{errors.name}</small>}
            </label>
            <label className="field">
              <span>Description <em className="muted">(optionnel)</em></span>
              <input value={form.description} onChange={set('description')} />
            </label>

            {/* ----- Coordonnées GPS ----- */}
            <fieldset>
              <legend>Coordonnées GPS</legend>
              <div className="field-grid three">
                {numberField({ field: 'latitude', label: 'Latitude' })}
                {numberField({ field: 'longitude', label: 'Longitude' })}
                {numberField({ field: 'radiusMeters', label: 'Rayon (m)', step: '1' })}
              </div>
              <p className="hint">
                Le rayon est la tolérance GPS : une mesure est rattachée à ce site si le capteur
                se trouve à moins de cette distance (formule de Haversine côté API).
              </p>
            </fieldset>

            {/* ----- Seuils ----- */}
            <fieldset>
              <legend>Limites de température (°C)</legend>
              <div className="field-grid">
                {numberField({ field: 'minTemp', label: 'Minimum' })}
                {numberField({ field: 'maxTemp', label: 'Maximum' })}
              </div>
            </fieldset>
            <fieldset>
              <legend>Limites d’humidité (%)</legend>
              <div className="field-grid">
                {numberField({ field: 'minHumidity', label: 'Minimum' })}
                {numberField({ field: 'maxHumidity', label: 'Maximum' })}
              </div>
            </fieldset>

            {serverError && <p className="form-error" role="alert">{serverError}</p>}
          </div>

          <footer className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Ajouter'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
