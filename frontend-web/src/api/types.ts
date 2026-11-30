// =============================================================================
// types.ts — Types TypeScript qui reflètent les DTO JSON de l'API ASP.NET Core.
// Ils correspondent au modèle de données du projet (User, Location,
// SensorReading, Alert). Si le backend change un nom de champ, on le change ici.
// =============================================================================

/** Les deux rôles gérés par ASP.NET Identity. */
export type Role = 'Admin' | 'User';

/** Corps envoyé à POST /api/auth/login. */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Réponse de POST /api/auth/login : le JWT signé + le rôle de l'utilisateur. */
export interface LoginResponse {
  token: string;
  role: Role;
  email: string;
}

/** Un site surveillé (entité Location). */
export interface Location {
  id: number;
  name: string;
  description?: string;
  latitude: number;
  longitude: number;
  radiusMeters: number; // rayon de tolérance GPS
  minTemp: number;
  maxTemp: number;
  minHumidity: number;
  maxHumidity: number;
  createdAt: string; // date ISO 8601
}

/**
 * Corps envoyé pour CRÉER (POST) ou MODIFIER (PUT) un site : c'est un Location
 * sans les champs générés par le serveur (id et createdAt).
 */
export type LocationInput = Omit<Location, 'id' | 'createdAt'>;

/** Une mesure envoyée par un capteur (entité SensorReading). */
export interface SensorReading {
  id: number;
  locationId: number;
  temperature: number;
  humidity: number;
  sourceLat: number;
  sourceLon: number;
  recordedAt: string; // date ISO 8601
}

/** Les trois périodes proposées par le filtre du dashboard. */
export type Period = '24h' | '7d' | '30d';

/** Statistiques agrégées min / moyenne / max d'une métrique. */
export interface MetricStats {
  avg: number;
  min: number;
  max: number;
}

/** Réponse de GET /api/readings/stats?locationId=..&period=.. */
export interface ReadingStats {
  locationId: number;
  period: Period;
  count: number; // nombre de mesures prises en compte
  temperature: MetricStats;
  humidity: MetricStats;
}

/** Une alerte créée quand une mesure dépasse un seuil (entité Alert). */
export interface Alert {
  id: number;
  locationId: number;
  locationName?: string; // pratique pour l'affichage (jointure côté API)
  sensorReadingId: number;
  metric: 'Temp' | 'Hum';
  value: number; // valeur mesurée
  threshold: number; // seuil dépassé
  createdAt: string;
  isRead: boolean;
}

/** Un compte utilisateur (entité User, qui hérite d'IdentityUser). */
export interface UserAccount {
  id: string; // les clés d'IdentityUser sont des chaînes (GUID)
  email: string;
  role: Role;
}

/** Corps envoyé à POST /api/users (création d'un compte par l'Admin). */
export interface CreateUserRequest {
  email: string;
  password: string;
  role: Role;
}
