// ─── NASA DONKI API Models ────────────────────────────────────────────────────

export interface SolarFlare {
  flrID: string;
  instruments: Instrument[];
  beginTime: string;
  peakTime: string;
  endTime: string;
  classType: string; // X, M, C, B
  sourceLocation: string;
  activeRegionNum: number;
  linkedEvents: LinkedEvent[] | null;
  link: string;
}

export interface CME {
  activityID: string;
  catalog: string;
  startTime: string;
  sourceLocation: string;
  activeRegionNum: number;
  link: string;
  note: string;
  instruments: Instrument[];
  cmeAnalyses: CMEAnalysis[] | null;
  linkedEvents: LinkedEvent[] | null;
}

export interface CMEAnalysis {
  time21_5: string;
  latitude: number;
  longitude: number;
  halfAngle: number;
  speed: number;
  type: string;
  isMostAccurate: boolean;
  note: string;
  levelOfData: number;
  link: string;
  enlilList: ENLILSimulation[] | null;
}

export interface ENLILSimulation {
  au: number;
  modelCompletionTime: string;
  estimatedShockArrivalTime: string | null;
  estimatedDuration: number | null;
  rmin_re: number | null;
  kp_18: number | null;
  kp_90: number | null;
  kp_135: number | null;
  kp_180: number | null;
  isEarthGB: boolean;
  link: string;
  impactList: ImpactList[] | null;
}

export interface ImpactList {
  isGlancingBlow: boolean;
  location: string;
  arrivalTime: string;
}

export interface GeomagneticStorm {
  gstID: string;
  startTime: string;
  allKpIndex: KpIndex[];
  linkedEvents: LinkedEvent[] | null;
  link: string;
}

export interface KpIndex {
  observedTime: string;
  kpIndex: number;
  source: string;
}

export interface SolarEnergeticParticle {
  sepID: string;
  eventTime: string;
  instruments: Instrument[];
  linkedEvents: LinkedEvent[] | null;
  link: string;
}

export interface Instrument {
  displayName: string;
}

export interface LinkedEvent {
  activityID: string;
}

// ─── EPIC API Models ───────────────────────────────────────────────────────────

export interface EPICImage {
  identifier: string;
  caption: string;
  image: string;
  version: string;
  centroid_coordinates: { lat: number; lon: number };
  dscovr_j2000_position: Vector3D;
  lunar_j2000_position: Vector3D;
  sun_j2000_position: Vector3D;
  attitude_quaternions: Quaternion;
  date: string;
  coords: EPICCoords;
}

export interface Vector3D { x: number; y: number; z: number; }
export interface Quaternion { q0: number; q1: number; q2: number; q3: number; }
export interface EPICCoords {
  centroid_coordinates: { lat: number; lon: number };
  dscovr_j2000_position: Vector3D;
  lunar_j2000_position: Vector3D;
  sun_j2000_position: Vector3D;
  attitude_quaternions: Quaternion;
}

// ─── App-level models ─────────────────────────────────────────────────────────

export type FlareClass = 'X' | 'M' | 'C' | 'B' | 'A';

export interface CosmicEvent {
  id: string;
  type: 'SOLAR_FLARE' | 'CME' | 'GEOMAGNETIC_STORM' | 'SEP';
  title: string;
  startTime: Date;
  severity: 'EXTREME' | 'SEVERE' | 'STRONG' | 'MODERATE' | 'MINOR';
  severityScore: number; // 0-100
  data: SolarFlare | CME | GeomagneticStorm | SolarEnergeticParticle;
  isBookmarked: boolean;
  /** Convenience passthroughs so consumers don't need to type-narrow `data` for simple checks */
  classType?: string;       // present when type === 'SOLAR_FLARE' (mirrors data.classType)
  maxKpIndex?: number;      // present when type === 'GEOMAGNETIC_STORM' (mirrors max of data.allKpIndex)
  isEarthbound?: boolean;   // present when type === 'CME'
}

export interface SpaceWeatherSummary {
  solarFlareCount: number;
  activeCMEs: number;
  geomagneticStorms: number;
  maxKpIndex: number;
  solarWindSpeed: number; // estimated
  overallThreatLevel: 'CALM' | 'ACTIVE' | 'STORM' | 'EXTREME';
}

export interface ParticleConfig {
  count: number;
  speed: number;
  size: number;
  color: string;
  lifetime: number;
}
