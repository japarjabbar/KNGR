export interface TrackingData {
  id?: string; // Added for editing/deleting
  timestamp?: string;
  tanggal: string;
  team: string;
  nama: string;
  jarak: number | string; // API might return string
  eg: number | string; // API might return string
  linkstrava?: string;
}

export interface Period {
  label: string;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
}

export interface TeamsMap {
  [teamName: string]: string[];
}

export interface InformationData {
  judul: string;
  isi: string;
  periode_label: string;
  periode_detail: string;
  header_image?: string; // Added dynamic header image
}

export interface Sponsor {
  name: string;
  logoUrl: string;
  website?: string;
}

export interface ChallengeRules {
  individual: { distance: number; elevation: number; minSubmissions: number };
  team: { distance: number; elevation: number };
}

export interface APIResponse {
  data: TrackingData[];
  teams: TeamsMap;
  periods: Period[];
  information?: InformationData;
  sponsors?: Sponsor[]; // Added sponsors
  challengeRules?: ChallengeRules; // Added dynamic rules
  error?: string;
}

export interface AggregatedMember {
  rank: number;
  name: string;
  team: string;
  jarak: number;
  eg: number;
  score: number; // Added for sorting logic (Dist + Elev/100)
  activityCount: number;
  lastSubmit?: TrackingData;
}

export interface AggregatedTeam {
  rank: number;
  name: string;
  jarak: number;
  eg: number;
  score: number; // Added for sorting logic (Dist + Elev/100)
}

export interface ChallengeStatus {
  passed: boolean;
  distanceMet: boolean;
  elevationMet: boolean;
  submissionsMet: boolean;
  distancePercent: string;
  elevationPercent: string;
  submissionCount: number;
}

export interface EliminationStatus {
  isEliminated: boolean;
  eliminatedPeriod?: string;
  reason?: string;
}

export interface ProcessedPeriod {
  label: string;
  start: string;
  end: string;
  teams: AggregatedTeam[];
}