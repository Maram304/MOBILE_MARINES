// =============================================================================
// mock.ts — Fausse API utilisée quand VITE_USE_MOCK=true.
//
// Pourquoi ? Le backend (.NET) est développé en parallèle par un autre membre
// de l'équipe. Ce fichier permet de développer et de tester le frontend dès
// maintenant, avec des données réalistes. Il renvoie EXACTEMENT les mêmes
// types que la vraie API (voir types.ts), donc basculer sur le vrai backend
// ne demande que VITE_USE_MOCK=false dans le fichier .env.
//
// Comptes de démo : un email qui commence par "admin" => rôle Admin,
// sinon rôle User. N'importe quel mot de passe d'au moins 4 caractères.
// =============================================================================
import type { Alert, Location, LocationInput, LoginResponse, Period, ReadingStats, SensorReading } from './types';

/** Simule la latence réseau pour voir les états "chargement" de l'interface. */
const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

/** Durée de chaque période en heures. */
export const PERIOD_HOURS: Record<Period, number> = { '24h': 24, '7d': 24 * 7, '30d': 24 * 30 };

const LOCATIONS: Location[] = [
  {
    id: 1, name: 'Entrepôt Sfax', description: 'Stockage produits frais',
    latitude: 34.7406, longitude: 10.7603, radiusMeters: 150,
    minTemp: 2, maxTemp: 8, minHumidity: 40, maxHumidity: 70, createdAt: '2026-10-01T08:00:00Z',
  },
  {
    id: 2, name: 'Salle serveurs ENET\'Com', description: 'Baie informatique',
    latitude: 34.7270, longitude: 10.7350, radiusMeters: 50,
    minTemp: 18, maxTemp: 27, minHumidity: 30, maxHumidity: 60, createdAt: '2026-10-05T08:00:00Z',
  },
  {
    id: 3, name: 'Serre Agricole Thyna', description: 'Culture sous serre',
    latitude: 34.6700, longitude: 10.7000, radiusMeters: 300,
    minTemp: 15, maxTemp: 32, minHumidity: 55, maxHumidity: 85, createdAt: '2026-10-10T08:00:00Z',
  },
];

/**
 * Génère une série de mesures pour un site : une valeur de base au milieu des
 * seuils + une variation jour/nuit (sinus) + un peu de bruit, avec de temps en
 * temps un pic qui dépasse le seuil (pour avoir des alertes à afficher).
 */
function generateReadings(location: Location, period: Period): SensorReading[] {
  const hours = PERIOD_HOURS[period];
  // 24h => une mesure toutes les 30 min ; 7j/30j => on espace pour garder ~150-180 points.
  const stepMinutes = period === '24h' ? 30 : period === '7d' ? 60 : 240;
  const points = Math.floor((hours * 60) / stepMinutes);
  const baseT = (location.minTemp + location.maxTemp) / 2;
  const baseH = (location.minHumidity + location.maxHumidity) / 2;
  const ampT = (location.maxTemp - location.minTemp) / 3;
  const now = Date.now();
  const readings: SensorReading[] = [];

  for (let i = points; i >= 0; i--) {
    const t = now - i * stepMinutes * 60_000;
    const dayCycle = Math.sin((t / 3_600_000 / 24) * 2 * Math.PI); // cycle de 24h
    // Pseudo-aléatoire déterministe (même résultat à chaque rechargement).
    const noise = Math.sin(i * 12.9898 + location.id * 78.233) * 0.5;
    const spike = i % 37 === 0 ? ampT * 2.2 : 0; // pic ponctuel => dépassement
    readings.push({
      id: location.id * 100_000 + i,
      locationId: location.id,
      temperature: round(baseT + dayCycle * ampT + noise + spike),
      humidity: round(baseH - dayCycle * 8 + noise * 3),
      sourceLat: location.latitude,
      sourceLon: location.longitude,
      recordedAt: new Date(t).toISOString(),
    });
  }
  return readings;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Calcule min / moyenne / max d'une liste de nombres. */
function stats(values: number[]) {
  const sum = values.reduce((a, b) => a + b, 0);
  return { avg: round(sum / values.length), min: Math.min(...values), max: Math.max(...values) };
}

// ----------------------------------------------------------------------------
// Fonctions exportées : mêmes signatures que celles de services.ts
// ----------------------------------------------------------------------------

export async function mockLogin(email: string, password: string): Promise<LoginResponse> {
  await delay();
  if (!email.includes('@') || password.length < 4) {
    throw new Error('Email ou mot de passe incorrect');
  }
  const role = email.toLowerCase().startsWith('admin') ? 'Admin' : 'User';
  // Faux JWT (header.payload.signature) avec une expiration dans 8 h,
  // pour que le décodage de l'expiration fonctionne aussi en mode démo.
  const payload = btoa(JSON.stringify({ email, role, exp: Math.floor(Date.now() / 1000) + 8 * 3600 }));
  return { token: `mock.${payload}.signature`, role, email };
}

export async function mockGetLocations(): Promise<Location[]> {
  await delay(250);
  return [...LOCATIONS]; // copie : React détecte ainsi le changement de tableau
}

// --- CRUD des sites (en mémoire : les changements disparaissent au F5) ------

export async function mockCreateLocation(input: LocationInput): Promise<Location> {
  await delay();
  // Simule l'auto-incrément de la clé primaire fait par SQL Server.
  const id = Math.max(0, ...LOCATIONS.map((l) => l.id)) + 1;
  const created: Location = { ...input, id, createdAt: new Date().toISOString() };
  LOCATIONS.push(created);
  return created;
}

export async function mockUpdateLocation(id: number, input: LocationInput): Promise<Location> {
  await delay();
  const index = LOCATIONS.findIndex((l) => l.id === id);
  if (index === -1) throw new Error('Site introuvable'); // équivalent d'un 404
  LOCATIONS[index] = { ...LOCATIONS[index], ...input };
  return LOCATIONS[index];
}

export async function mockDeleteLocation(id: number): Promise<void> {
  await delay();
  const index = LOCATIONS.findIndex((l) => l.id === id);
  if (index !== -1) LOCATIONS.splice(index, 1);
}

export async function mockGetReadings(locationId: number, period: Period): Promise<SensorReading[]> {
  await delay();
  const location = LOCATIONS.find((l) => l.id === locationId);
  return location ? generateReadings(location, period) : [];
}

export async function mockGetStats(locationId: number, period: Period): Promise<ReadingStats> {
  const readings = await mockGetReadings(locationId, period);
  return {
    locationId,
    period,
    count: readings.length,
    temperature: stats(readings.map((r) => r.temperature)),
    humidity: stats(readings.map((r) => r.humidity)),
  };
}

export async function mockGetRecentAlerts(locationId?: number): Promise<Alert[]> {
  await delay(300);
  const now = Date.now();
  const all: Alert[] = [
    { id: 1, locationId: 1, locationName: 'Entrepôt Sfax', sensorReadingId: 1, metric: 'Temp', value: 11.4, threshold: 8, createdAt: new Date(now - 25 * 60_000).toISOString(), isRead: false },
    { id: 2, locationId: 2, locationName: 'Salle serveurs ENET\'Com', sensorReadingId: 2, metric: 'Temp', value: 29.1, threshold: 27, createdAt: new Date(now - 3 * 3_600_000).toISOString(), isRead: false },
    { id: 3, locationId: 3, locationName: 'Serre Agricole Thyna', sensorReadingId: 3, metric: 'Hum', value: 51.2, threshold: 55, createdAt: new Date(now - 9 * 3_600_000).toISOString(), isRead: false },
    { id: 4, locationId: 1, locationName: 'Entrepôt Sfax', sensorReadingId: 4, metric: 'Hum', value: 74.8, threshold: 70, createdAt: new Date(now - 30 * 3_600_000).toISOString(), isRead: true },
  ];
  return all.filter((a) => !a.isRead && (locationId === undefined || a.locationId === locationId));
}
