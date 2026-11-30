// =============================================================================
// DashboardPage.tsx — Page 2 : Dashboard périodique (User / Admin).
//
//  ┌ Filtres : sélecteur de site + période (24h / 7j / 30j)
//  ├ Bandeau des alertes récentes non lues
//  ├ Cartes KPI : Température moy/min/max • Humidité moy/min/max
//  └ Courbes temporelles température et humidité (+ seuils du site)
//
// Flux de données :
//  1. Au montage : on charge la liste des sites et on sélectionne le premier.
//  2. À chaque changement de site OU de période : on recharge en parallèle
//     les stats, les mesures et les alertes de ce site.
// =============================================================================
import { useEffect, useState } from 'react';

import { alertService, locationService, readingService } from '../api/services';
import type { Alert, Location, Period, ReadingStats, SensorReading } from '../api/types';
import AlertsBanner from '../components/AlertsBanner';
import KpiCard from '../components/KpiCard';
import ReadingsChart from '../components/ReadingsChart';

const PERIODS: { value: Period; label: string }[] = [
  { value: '24h', label: '24 h' },
  { value: '7d', label: '7 jours' },
  { value: '30d', label: '30 jours' },
];

export default function DashboardPage() {
  // --- Filtres -------------------------------------------------------------
  const [locations, setLocations] = useState<Location[]>([]);
  const [locationId, setLocationId] = useState<number | null>(null);
  const [period, setPeriod] = useState<Period>('24h');

  // --- Données affichées ---------------------------------------------------
  const [stats, setStats] = useState<ReadingStats | null>(null);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [error, setError] = useState<string | null>(null);

  // 1. Chargement initial des sites (une seule fois : tableau de dépendances vide).
  useEffect(() => {
    locationService
      .getAll()
      .then((list) => {
        setLocations(list);
        if (list.length > 0) setLocationId(list[0].id);
      })
      .catch(() => setError('Impossible de charger la liste des sites.'));
  }, []);

  // 2. Rechargement des données à chaque changement de site ou de période.
  useEffect(() => {
    if (locationId === null) return;

    // "cancelled" évite d'afficher une réponse arrivée en retard si
    // l'utilisateur a déjà changé de filtre entre-temps.
    let cancelled = false;

    // Promise.all : les 3 requêtes partent en même temps (plus rapide).
    Promise.all([
      readingService.getStats(locationId, period),
      readingService.getReadings(locationId, period),
      alertService.getRecent(locationId),
    ])
      .then(([s, r, a]) => {
        if (cancelled) return;
        setStats(s);
        setReadings(r);
        setAlerts(a);
        setError(null);
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger les données du site.');
      });

    // Fonction de nettoyage : appelée quand les filtres changent à nouveau.
    return () => {
      cancelled = true;
    };
  }, [locationId, period]);

  // Changer un filtre remet les cartes en mode "chargement" (squelettes).
  function changeLocation(id: number) {
    setStats(null);
    setLocationId(id);
  }
  function changePeriod(p: Period) {
    setStats(null);
    setPeriod(p);
  }

  const site = locations.find((l) => l.id === locationId);

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1>Dashboard périodique</h1>
          {site && <p className="muted">{site.description} · rayon GPS {site.radiusMeters} m</p>}
        </div>

        {/* ---------------- Filtres ---------------- */}
        <div className="filters">
          <label>
            Site
            <select
              value={locationId ?? ''}
              onChange={(e) => changeLocation(Number(e.target.value))}
              disabled={locations.length === 0}
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </label>

          {/* Boutons segmentés pour la période */}
          <div className="segmented" role="group" aria-label="Période">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={period === p.value ? 'active' : ''}
                aria-pressed={period === p.value}
                onClick={() => changePeriod(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="banner banner-alert" role="alert">{error}</div>}

      {/* ---------------- Bandeau alertes ---------------- */}
      {!error && stats && <AlertsBanner alerts={alerts} />}

      {/* ---------------- Cartes KPI ---------------- */}
      <div className="kpi-grid">
        <KpiCard
          title="Température"
          unit="°C"
          stats={stats?.temperature ?? null}
          limits={site && { min: site.minTemp, max: site.maxTemp }}
        />
        <KpiCard
          title="Humidité"
          unit="%"
          stats={stats?.humidity ?? null}
          limits={site && { min: site.minHumidity, max: site.maxHumidity }}
        />
        <section className="kpi-card">
          <h3>Mesures reçues</h3>
          {stats ? (
            <>
              <p className="kpi-main">{stats.count}</p>
              <p className="kpi-label">sur la période ({PERIODS.find((p) => p.value === period)?.label})</p>
            </>
          ) : (
            <div className="skeleton" style={{ height: 110 }} />
          )}
        </section>
      </div>

      {/* ---------------- Courbes temporelles ---------------- */}
      {site && stats && (
        <div className="chart-grid">
          <ReadingsChart
            title="Température"
            readings={readings}
            metric="temperature"
            unit="°C"
            color="var(--temp)"
            period={period}
            limits={{ min: site.minTemp, max: site.maxTemp }}
          />
          <ReadingsChart
            title="Humidité"
            readings={readings}
            metric="humidity"
            unit="%"
            color="var(--hum)"
            period={period}
            limits={{ min: site.minHumidity, max: site.maxHumidity }}
          />
        </div>
      )}
    </div>
  );
}
