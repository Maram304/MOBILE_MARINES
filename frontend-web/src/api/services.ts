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
//   POST /api/locations          (LocationInput)  -> Location créé (201)
//   PUT  /api/locations/{id}     (LocationInput)  -> Location modifié
//   DELETE /api/locations/{id}                    -> 204 No Content
//   GET  /api/readings?locationId=1&period=24h    -> SensorReading[]  (courbes)
//   GET  /api/readings/stats?locationId=1&period=24h -> ReadingStats  (cartes KPI)
//   GET  /api/alerts?unreadOnly=true&locationId=1 -> Alert[]  (bandeau + historique)
//   PUT  /api/alerts/{id}/read                    -> 204 No Content (marquer lu)
//   GET  /api/users                 [Admin]       -> UserAccount[]
//   POST /api/users                 [Admin]       -> UserAccount créé (201)
//   PUT  /api/users/{id}/role { role } [Admin]    -> 204 No Content
//   DELETE /api/users/{id}          [Admin]       -> 204 No Content
// =============================================================================
import { api, USE_MOCK } from './client';
import * as mock from './mock';
import type {
  Alert,
  CreateUserRequest,
  Location,
  LocationInput,
  LoginResponse,
  Period,
  ReadingStats,
  Role,
  SensorReading,
  UserAccount,
} from './types';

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

  /** Crée un site (POST). Le serveur renvoie le site avec son id et createdAt. */
  async create(input: LocationInput): Promise<Location> {
    if (USE_MOCK) return mock.mockCreateLocation(input);
    const { data } = await api.post<Location>('/locations', input);
    return data;
  },

  /** Modifie un site existant (PUT : on envoie l'objet complet). */
  async update(id: number, input: LocationInput): Promise<Location> {
    if (USE_MOCK) return mock.mockUpdateLocation(id, input);
    const { data } = await api.put<Location>(`/locations/${id}`, input);
    return data;
  },

  /** Supprime un site (DELETE). */
  async remove(id: number): Promise<void> {
    if (USE_MOCK) return mock.mockDeleteLocation(id);
    await api.delete(`/locations/${id}`);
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

  /** Historique complet des alertes (actives et passées), avec filtres optionnels. */
  async getAll(filters: { locationId?: number; unreadOnly?: boolean } = {}): Promise<Alert[]> {
    if (USE_MOCK) return mock.mockGetAlerts(filters);
    // axios n'envoie pas les paramètres "undefined" : ?locationId=.. seulement si défini.
    const { data } = await api.get<Alert[]>('/alerts', { params: filters });
    return data;
  },

  /** Marque une alerte comme lue (IsRead = true côté base). */
  async markAsRead(id: number): Promise<void> {
    if (USE_MOCK) return mock.mockMarkAlertAsRead(id);
    await api.put(`/alerts/${id}/read`);
  },
};

/**
 * Gestion des comptes : routes protégées côté API par [Authorize(Roles = "Admin")].
 * Un User qui appellerait ces routes recevrait 403 Forbidden.
 */
export const userService = {
  /** Liste de tous les comptes. */
  async getAll(): Promise<UserAccount[]> {
    if (USE_MOCK) return mock.mockGetUsers();
    const { data } = await api.get<UserAccount[]>('/users');
    return data;
  },

  /** Crée un compte (l'API utilise UserManager.CreateAsync + AddToRoleAsync). */
  async create(req: CreateUserRequest): Promise<UserAccount> {
    if (USE_MOCK) return mock.mockCreateUser(req);
    const { data } = await api.post<UserAccount>('/users', req);
    return data;
  },

  /** Change le rôle d'un compte (Admin <-> User). */
  async changeRole(id: string, role: Role): Promise<void> {
    if (USE_MOCK) return mock.mockChangeUserRole(id, role);
    await api.put(`/users/${id}/role`, { role });
  },

  /** Supprime un compte. */
  async remove(id: string): Promise<void> {
    if (USE_MOCK) return mock.mockDeleteUser(id);
    await api.delete(`/users/${id}`);
  },
};

/**
 * Petit "bus d'événements" : quand une alerte est marquée lue, on prévient le
 * reste de l'application (ex. le badge du menu) pour qu'il se mette à jour.
 */
export const ALERTS_CHANGED_EVENT = 'alerts:changed';
export const notifyAlertsChanged = () => window.dispatchEvent(new Event(ALERTS_CHANGED_EVENT));
