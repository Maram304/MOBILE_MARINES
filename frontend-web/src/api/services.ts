// =============================================================================
// services.ts — Une fonction par appel d'API, utilisée par les pages.
//
// Les pages n'appellent JAMAIS axios directement : elles appellent ces
// fonctions. Avantage : si une route change côté backend, on ne modifie
// qu'ici. Chaque fonction choisit entre la vraie API et la fausse (mock.ts)
// selon VITE_USE_MOCK.
//
// Routes supposées (à valider avec l'équipe backend) :
//   POST /api/auth/login                          -> LoginResponse
//   GET  /api/locations                           -> Location[]
//   GET  /api/readings?locationId=1&period=24h    -> SensorReading[]  (courbes)
//   GET  /api/readings/stats?locationId=1&period=24h -> ReadingStats  (cartes KPI)
//   GET  /api/alerts?unreadOnly=true&locationId=1 -> Alert[]          (bandeau)
// =============================================================================
import { api, USE_MOCK } from './client';
import * as mock from './mock';
import type { Alert, Location, LoginResponse, Period, ReadingStats, SensorReading } from './types';

export const authService = {
  /** Envoie email + mot de passe, reçoit le JWT et le rôle. */
  async login(email: string, password: string): Promise<LoginResponse> {
    if (USE_MOCK) return mock.mockLogin(email, password);
    const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
    return data;
  },
};

export const locationService = {
  /** Liste de tous les sites (pour le sélecteur du dashboard). */
  async getAll(): Promise<Location[]> {
    if (USE_MOCK) return mock.mockGetLocations();
    const { data } = await api.get<Location[]>('/locations');
    return data;
  },
};

export const readingService = {
  /** Mesures horodatées d'un site sur une période (pour les courbes). */
  async getReadings(locationId: number, period: Period): Promise<SensorReading[]> {
    if (USE_MOCK) return mock.mockGetReadings(locationId, period);
    const { data } = await api.get<SensorReading[]>('/readings', { params: { locationId, period } });
    return data;
  },

  /** Statistiques min/moy/max calculées par l'API (pour les cartes KPI). */
  async getStats(locationId: number, period: Period): Promise<ReadingStats> {
    if (USE_MOCK) return mock.mockGetStats(locationId, period);
    const { data } = await api.get<ReadingStats>('/readings/stats', { params: { locationId, period } });
    return data;
  },
};

export const alertService = {
  /** Alertes non lues (optionnellement filtrées par site) pour le bandeau. */
  async getRecent(locationId?: number): Promise<Alert[]> {
    if (USE_MOCK) return mock.mockGetRecentAlerts(locationId);
    const { data } = await api.get<Alert[]>('/alerts', { params: { unreadOnly: true, locationId } });
    return data;
  },
};
