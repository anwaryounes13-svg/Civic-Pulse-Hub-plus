export type ReportCategory =
  | 'water'
  | 'lighting'
  | 'waste'
  | 'education'
  | 'infrastructure'
  | 'social_support';

export type ReportPriority = 'critical' | 'high' | 'medium' | 'low';

export type ReportStatus = 'open' | 'verifying' | 'in_progress' | 'closed';

export type DistrictId =
  | 'salam'
  | 'east'
  | 'university'
  | 'downtown'
  | 'west'
  | 'south';

export type DemoRole = 'coordinator' | 'citizen' | 'initiative_lead' | 'admin';

export type PageRoute =
  | 'dashboard'
  | 'radar'
  | 'reports'
  | 'journey'
  | 'ai-analysis'
  | 'initiatives'
  | 'coordination'
  | 'analytics'
  | 'pitch-deck'
  | 'about';

export interface ReportAttachment {
  name: string;
  sizeBytes: number;
  mimeType: string;
  previewDataUrl?: string;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  stage: 'intake' | 'analysis' | 'verification' | 'matching' | 'coordination' | 'closure';
  title: string;
  note: string;
  actorLabel: string;
}

export interface ClosureVerification {
  verifiedByLabel: string;
  verifiedAt: string;
  satisfactionRating: 1 | 2 | 3 | 4 | 5;
  beforeSummary: string;
  afterSummary: string;
  note: string;
}

export interface CivicReport {
  id: string;
  code: string;
  title: string;
  description: string;
  category: ReportCategory;
  district: DistrictId;
  locationText: string;
  /** Schematic coordinates on the 0..100 experimental radar grid */
  coords: { x: number; y: number };
  priority: ReportPriority;
  status: ReportStatus;
  assignedTeam?: string;
  linkedInitiativeId?: string;
  linkedResourceIds: string[];
  duplicateOfId?: string;
  attachment?: ReportAttachment;
  closureVerification?: ClosureVerification;
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEvent[];
  isDemo: true;
}

export interface Initiative {
  id: string;
  code: string;
  title: string;
  description: string;
  category: ReportCategory;
  district: DistrictId;
  leadEntity: string;
  status: 'active' | 'planning' | 'completed';
  beneficiariesTarget: number;
  progressPercent: number;
  linkedReportIds: string[];
  createdAt: string;
  isDemo: true;
}

export interface CivicResource {
  id: string;
  name: string;
  category: ReportCategory;
  district: DistrictId;
  providerEntity: string;
  quantityAvailable: number;
  unitLabel: string;
  availability: 'available' | 'partial' | 'allocated';
  notes: string;
  isDemo: true;
}

export interface ParticipatingEntity {
  id: string;
  name: string;
  type: 'municipal_unit' | 'volunteer_team' | 'charity_partner' | 'community_committee';
  districtsCovered: DistrictId[];
  focusCategories: ReportCategory[];
  activeAssignments: number;
  isDemo: true;
}

export interface AnalysisResult {
  suggestedCategory: ReportCategory;
  suggestedPriority: ReportPriority;
  confidenceScore: number; // 0 to 100, presented strictly as advisory heuristic
  keywords: string[];
  categoryReason: string;
  priorityReason: string;
  providerMode: 'local_heuristic';
}

export interface DuplicateCandidate {
  pairKey: string;
  primaryReportId: string;
  candidateReportId: string;
  similarityScore: number; // 0 to 100
  textSimilarity: number;
  sameCategory: boolean;
  sameDistrict: boolean;
  locationOverlap: boolean;
  reason: string;
  status: 'pending' | 'confirmed' | 'dismissed';
}

export interface ResourceMatchSuggestion {
  id: string;
  reportId: string;
  resourceId: string;
  initiativeId?: string;
  matchScore: number; // 0 to 100
  reason: string;
  alreadyLinked: boolean;
}

export interface DistrictMeta {
  id: DistrictId;
  nameAr: string;
  zonePolygon: string;
  center: { x: number; y: number };
  populationBand: string;
}

/**
 * Architectural extension contracts for post-hackathon production wiring
 */
export interface DataRepository {
  mode: 'local_browser_demo' | 'postgresql_supabase';
  loadState(): {
    reports: CivicReport[];
    initiatives: Initiative[];
    resources: CivicResource[];
    entities: ParticipatingEntity[];
    duplicateDecisions: Record<string, 'confirmed' | 'dismissed'>;
  };
  saveState(state: {
    reports: CivicReport[];
    initiatives: Initiative[];
    resources: CivicResource[];
    entities: ParticipatingEntity[];
    duplicateDecisions: Record<string, 'confirmed' | 'dismissed'>;
  }): void;
  resetToSeed(): void;
}

export interface LlmClassifierAdapter {
  providerId: string;
  isExternalConnected: boolean;
  analyze(title: string, description: string, locationText: string): Promise<AnalysisResult> | AnalysisResult;
}

export interface MapProviderAdapter {
  providerId: 'experimental_schematic_svg' | 'mapbox_gl' | 'google_maps';
  isLiveGeoConnected: boolean;
  descriptionAr: string;
}
