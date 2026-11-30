// =============================================================================
// AlertsBanner.tsx — Bandeau des alertes récentes non lues.
// Vert si aucune alerte, rouge avec la liste sinon.
// =============================================================================
import type { Alert } from '../api/types';

/** Affiche "il y a 25 min", "il y a 3 h"... à partir d'une date ISO. */
function timeAgo(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  return `il y a ${Math.round(hours / 24)} j`;
}

export default function AlertsBanner({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) {
    return <div className="banner banner-ok">✓ Aucune alerte récente : toutes les mesures sont dans les seuils.</div>;
  }

  return (
    <div className="banner banner-alert" role="status">
      <strong>
        ⚠ {alerts.length} alerte{alerts.length > 1 ? 's' : ''} non lue{alerts.length > 1 ? 's' : ''}
      </strong>
      <ul>
        {alerts.slice(0, 3).map((a) => {
          const unit = a.metric === 'Temp' ? '°C' : '%';
          // La valeur est-elle au-dessus du seuil max ou en dessous du seuil min ?
          const direction = a.value > a.threshold ? '>' : '<';
          return (
            <li key={a.id}>
              <b>{a.locationName ?? `Site #${a.locationId}`}</b> —{' '}
              {a.metric === 'Temp' ? 'Température' : 'Humidité'} {a.value} {unit} {direction} seuil{' '}
              {a.threshold} {unit} <span className="muted">({timeAgo(a.createdAt)})</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
