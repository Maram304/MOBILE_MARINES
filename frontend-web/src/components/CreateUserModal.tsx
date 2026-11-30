// =============================================================================
// CreateUserModal.tsx — Modale de création d'un compte (page Admin).
//
// Champs : email, mot de passe (+ confirmation), rôle.
// Les règles du mot de passe reprennent celles d'ASP.NET Identity par défaut
// (6 caractères min., une majuscule, une minuscule, un chiffre, un caractère
// spécial) pour éviter un refus du backend après l'envoi.
// =============================================================================
import { useEffect, useRef, useState, type FormEvent } from 'react';

import type { CreateUserRequest, Role } from '../api/types';

interface Props {
  onClose: () => void;
  /** Appel API ; doit lever une erreur (avec message) si la création échoue. */
  onSubmit: (req: CreateUserRequest) => Promise<void>;
}

/** Règles du mot de passe : [libellé affiché, test]. */
const PASSWORD_RULES: [string, (p: string) => boolean][] = [
  ['6 caractères minimum', (p) => p.length >= 6],
  ['une majuscule', (p) => /[A-Z]/.test(p)],
  ['une minuscule', (p) => /[a-z]/.test(p)],
  ['un chiffre', (p) => /\d/.test(p)],
  ['un caractère spécial (!@#…)', (p) => /[^A-Za-z0-9]/.test(p)],
];

export default function CreateUserModal({ onClose, onSubmit }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState<Role>('User');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const firstInput = useRef<HTMLInputElement>(null);

  // Validation (recalculée à chaque rendu, c'est très rapide).
  const emailError = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'Adresse email invalide.';
  const passwordOk = PASSWORD_RULES.every(([, test]) => test(password));
  const confirmError = confirm === password ? null : 'Les mots de passe ne correspondent pas.';
  const isValid = !emailError && passwordOk && !confirmError;

  // Focus sur le premier champ + touche Échap pour fermer.
  useEffect(() => {
    firstInput.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!isValid) return;
    setSaving(true);
    setServerError(null);
    try {
      await onSubmit({ email: email.trim(), password, role });
    } catch (err) {
      // Message renvoyé par la page (ex. "Un compte existe déjà avec cet email.")
      setServerError(err instanceof Error ? err.message : 'Création impossible.');
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} noValidate>
          <header className="modal-header">
            <h2 id="user-modal-title">Créer un utilisateur</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer">✕</button>
          </header>

          <div className="modal-body">
            <label className="field">
              <span>Email</span>
              <input
                ref={firstInput}
                type="email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={touched && !!emailError}
              />
              {touched && emailError && <small className="field-error">{emailError}</small>}
            </label>

            <label className="field">
              <span>Mot de passe</span>
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={touched && !passwordOk}
              />
            </label>
            {/* Liste des règles : chaque règle devient verte quand elle est respectée */}
            <ul className="password-rules" aria-label="Règles du mot de passe">
              {PASSWORD_RULES.map(([label, test]) => (
                <li key={label} className={test(password) ? 'ok' : touched ? 'ko' : ''}>
                  {test(password) ? '✓' : '•'} {label}
                </li>
              ))}
            </ul>

            <label className="field">
              <span>Confirmer le mot de passe</span>
              <input
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-invalid={touched && !!confirmError}
              />
              {touched && confirmError && <small className="field-error">{confirmError}</small>}
            </label>

            <label className="field">
              <span>Rôle</span>
              <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="User">User — sites, dashboards, alertes</option>
                <option value="Admin">Admin — accès complet + gestion des comptes</option>
              </select>
            </label>

            {serverError && <p className="form-error" role="alert">{serverError}</p>}
          </div>

          <footer className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Création…' : 'Créer le compte'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
