// =============================================================================
// KpiCard.tsx — Carte KPI : moyenne en grand + min / max en dessous.
// Utilisée 2 fois sur le dashboard (Température et Humidité).
// =============================================================================
import type { MetricStats } from '../api/types';

interface Props {
  title: string;
  unit: string; // "°C" ou "%"
  stats: MetricStats | null; // null pendant le chargement
  /** Seuils du site : si min/max sortent de cette plage, on les colore en rouge. */
  limits?: { min: number; max: number };
}

export default function KpiCard({ title, unit, stats, limits }: Props) {
  // Une valeur est "hors seuil" si elle est en dehors de [limits.min, limits.max].
  const outOfRange = (v: number) => limits !== undefined && (v < limits.min || v > limits.max);

  return (
    <section className="kpi-card">
      <h3>{title}</h3>
      {stats ? (
        <>
          <p className="kpi-main">
            {stats.avg.toFixed(1)}
            <span className="kpi-unit">{unit}</span>
          </p>
          <p className="kpi-label">Moyenne</p>
          <div className="kpi-row">
            <div>
              <span className="kpi-label">Min</span>
              <strong className={outOfRange(stats.min) ? 'danger' : ''}>{stats.min.toFixed(1)} {unit}</strong>
            </div>
            <div>
              <span className="kpi-label">Max</span>
              <strong className={outOfRange(stats.max) ? 'danger' : ''}>{stats.max.toFixed(1)} {unit}</strong>
            </div>
          </div>
          {limits && (
            <p className="kpi-limits">Seuils : {limits.min} – {limits.max} {unit}</p>
          )}
        </>
      ) : (
        <div className="skeleton" style={{ height: 110 }} />
      )}
    </section>
  );
}
