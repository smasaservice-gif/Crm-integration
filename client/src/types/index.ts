// User Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  ANALYST = 'ANALYST',
  VIEWER = 'VIEWER'
}

// Auth Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
}

// Data Source Types
export interface DataSource {
  id: string;
  name: string;
  description?: string;
  type: DataSourceType;
  filePath?: string;
  fileName?: string;
  fileSize?: number;
  recordCount?: number;
  processedRecordCount?: number;
  status: DataSourceStatus;
  config?: any;
  createdAt: string;
  updatedAt: string;
  uploadedBy: string;
  uploader?: User;
}

export enum DataSourceType {
  CSV = 'CSV',
  EXCEL = 'EXCEL',
  API = 'API',
  DATABASE = 'DATABASE'
}

export enum DataSourceStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ERROR = 'ERROR'
}

// Campaign Types
export interface Campaign {
  id: string;
  name: string;
  description?: string;
  type: CampaignType;
  targetAudience?: any;
  channels: string[];
  content: any;
  timing?: any;
  budget?: any;
  objectives: string[];
  successMetrics: string[];
  status: CampaignStatus;
  activatedAt?: string;
  pausedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  creator?: User;
}

export enum CampaignType {
  PREVENTIVE = 'PREVENTIVE',
  EDUCATIONAL = 'EDUCATIONAL',
  SERVICE_UPDATE = 'SERVICE_UPDATE',
  MAINTENANCE_NOTICE = 'MAINTENANCE_NOTICE'
}

export enum CampaignStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

// Social Media Types
export interface SocialMediaPost {
  id: string;
  platform: SocialMediaPlatform;
  content: any;
  scheduling?: any;
  targeting?: any;
  status: SocialMediaPostStatus;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  campaignId?: string;
  creator?: User;
  campaign?: Campaign;
}

export enum SocialMediaPlatform {
  FACEBOOK = 'FACEBOOK',
  TWITTER = 'TWITTER',
  INSTAGRAM = 'INSTAGRAM',
  LINKEDIN = 'LINKEDIN'
}

export enum SocialMediaPostStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  PUBLISHED = 'PUBLISHED',
  FAILED = 'FAILED'
}

// Integration Types
export interface Integration {
  id: string;
  name: string;
  type: IntegrationType;
  description?: string;
  config: any;
  dataMapping?: any;
  syncSettings?: any;
  status: IntegrationStatus;
  lastTested?: string;
  lastSyncAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  creator?: User;
}

export enum IntegrationType {
  SALESFORCE = 'SALESFORCE',
  ZENDESK = 'ZENDESK',
  SERVICENOW = 'SERVICENOW',
  CUSTOM = 'CUSTOM'
}

export enum IntegrationStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ERROR = 'ERROR'
}

// Analytics Types
export interface AnalyticsOverview {
  overview: {
    totalDataSources: number;
    totalCampaigns: number;
    activeCampaigns: number;
    totalUsers: number;
  };
  campaignMetrics: Array<{
    type: string;
    count: number;
  }>;
  dataSourceMetrics: Array<{
    type: string;
    count: number;
  }>;
}

export interface PerformanceMetrics {
  performanceMetrics: {
    totalCampaigns: number;
    activeCampaigns: number;
    completedCampaigns: number;
    averageActivationTime: number;
    successRate: number;
  };
  campaignPerformance: Campaign[];
  wardPerformance: Array<{
    ward: string;
    totalRequests: number;
    resolvedRequests: number;
    averageResolutionTime: number;
    satisfactionScore: number;
  }>;
}

export interface HotspotData {
  geographicHotspots: Array<{
    ward: string;
    suburb: string;
    issueTypes: string[];
    frequency: number;
    severity: string;
    trend: string;
    affectedResidents: number;
    averageResolutionTime: number;
    recurrenceRate: number;
    lastIncident: string;
  }>;
  serviceHotspots: Array<{
    serviceType: string;
    category: string;
    frequency: number;
    averageResolutionTime: number;
    recurrenceRate: number;
    affectedWards: string[];
    peakTimes: string[];
    seasonalPatterns: string[];
    rootCauses: string[];
  }>;
  temporalHotspots: Array<{
    timeOfDay: number;
    dayOfWeek: number;
    frequency: number;
    serviceTypes: string[];
    averageResolutionTime: number;
    severity: string;
  }>;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    message: string;
    stack?: string;
  };
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Form Types
export interface FileUpload {
  file: File;
  name: string;
  description?: string;
}

// Chart Types
export interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string | string[];
    borderWidth?: number;
  }>;
}

// Map Types
export interface MapMarker {
  id: string;
  position: [number, number];
  title: string;
  description?: string;
  type?: string;
  severity?: string;
}

// Filter Types
export interface FilterOptions {
  search?: string;
  status?: string;
  type?: string;
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  page?: number;
  limit?: number;
}

// Notification Types
export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

// Socket Types
export interface SocketEvent {
  type: string;
  data: any;
  timestamp: string;
}

// Utility Types
export type LoadingState = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface AsyncState<T = any> {
  data: T | null;
  loading: LoadingState;
  error: string | null;
}
