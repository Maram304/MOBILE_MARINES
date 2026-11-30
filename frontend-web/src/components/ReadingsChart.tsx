// =============================================================================
// ReadingsChart.tsx — Courbe temporelle d'UNE métrique (température OU
// humidité) avec les seuils min/max du site en lignes pointillées.
// Bibliothèque : Recharts (composants React pour les graphiques SVG).
// =============================================================================
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { Period, SensorReading } from '../api/types';

interface Props {
  title: string;
  readings: SensorReading[];
  metric: 'temperature' | 'humidity'; // champ de SensorReading à tracer
  unit: string;
  color: string;
  period: Period;
  limits: { min: number; max: number };
}

/** Format de l'axe X : l'heure pour 24h, le jour/mois pour 7j et 30j. */
function formatTick(iso: string, period: Period): string {
  const d = new Date(iso);
  return period === '24h'
    ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

export default function ReadingsChart({ title, readings, metric, unit, color, period, limits }: Props) {
  return (
    <section className="chart-card">
      <h3>{title}</h3>
      {/* ResponsiveContainer adapte le graphique à la largeur de la carte */}
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={readings} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis
            dataKey="recordedAt"
            tickFormatter={(v: string) => formatTick(v, period)}
            minTickGap={40}
            tick={{ fontSize: 12, fill: 'var(--muted)' }}
            stroke="var(--border)"
          />
          <YAxis
            unit={unit}
            tick={{ fontSize: 12, fill: 'var(--muted)' }}
            stroke="var(--border)"
            // On élargit l'axe pour que les lignes de seuil soient toujours visibles.
            domain={[
              (dataMin: number) => Math.floor(Math.min(dataMin, limits.min) - 2),
              (dataMax: number) => Math.ceil(Math.max(dataMax, limits.max) + 2),
            ]}
          />
          <Tooltip
            // Couleurs du thème (clair/sombre) au lieu du fond blanc par défaut
            contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}
            labelStyle={{ color: 'var(--muted)' }}
            labelFormatter={(v) => new Date(String(v)).toLocaleString('fr-FR')}
            formatter={(v) => [`${v} ${unit}`, title]}
          />
          {/* Seuils du site (Location.MinTemp/MaxTemp ou MinHumidity/MaxHumidity) */}
          <ReferenceLine y={limits.max} stroke="var(--danger)" strokeDasharray="5 4" label={{ value: `max ${limits.max}`, fill: 'var(--danger)', fontSize: 11, position: 'insideTopRight' }} />
          <ReferenceLine y={limits.min} stroke="var(--danger)" strokeDasharray="5 4" label={{ value: `min ${limits.min}`, fill: 'var(--danger)', fontSize: 11, position: 'insideBottomRight' }} />
          <Line
            type="monotone"
            dataKey={metric}
            stroke={color}
            strokeWidth={2}
            dot={false} // trop de points pour afficher chaque mesure
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </section>
  );
}
