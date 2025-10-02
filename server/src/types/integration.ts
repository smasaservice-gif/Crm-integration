// CRM Integration Types
export interface CRMDataConnector {
  systemType: 'Salesforce' | 'Zendesk' | 'ServiceNow' | 'Custom';
  connectionConfig: ConnectionConfig;
  dataMapping: DataMapping;
  syncStrategy: SyncStrategy;
  authentication: AuthenticationConfig;
  rateLimiting: RateLimitConfig;
  retryPolicy: RetryPolicy;
}

export interface ConnectionConfig {
  apiEndpoint: string;
  apiVersion: string;
  authentication: AuthConfig;
  rateLimits: RateLimitConfig;
  retryPolicy: RetryPolicy;
  webhookSupport: boolean;
  realTimeSync: boolean;
}

export interface DataMapping {
  sourceFields: FieldMapping[];
  targetFields: FieldMapping[];
  transformations: Transformation[];
  validations: ValidationRule[];
  relationships: RelationshipMapping[];
}

export interface FieldMapping {
  sourceField: string;
  targetField: string;
  dataType: DataType;
  required: boolean;
  defaultValue?: any;
  transformation?: Transformation;
}

export interface Transformation {
  type: 'format' | 'convert' | 'calculate' | 'lookup' | 'conditional';
  config: any;
  description: string;
}

export interface ValidationRule {
  field: string;
  type: 'required' | 'format' | 'range' | 'custom';
  config: any;
  message: string;
}

export interface RelationshipMapping {
  sourceEntity: string;
  targetEntity: string;
  relationshipType: 'one-to-one' | 'one-to-many' | 'many-to-many';
  keyFields: string[];
}

export interface SyncStrategy {
  mode: 'realtime' | 'batch' | 'hybrid';
  frequency: SyncFrequency;
  dataTransform: DataTransform;
  qualityChecks: QualityCheck[];
  conflictResolution: ConflictResolution;
  auditTrail: AuditTrail;
}

export interface SyncFrequency {
  realtime: boolean;
  batchInterval: number; // minutes
  fullSyncSchedule: string; // cron expression
  incrementalSync: boolean;
  deltaSync: boolean;
}

export interface DataTransform {
  rules: TransformRule[];
  validation: ValidationConfig;
  normalization: NormalizationConfig;
  enrichment: EnrichmentConfig;
}

export interface TransformRule {
  sourceField: string;
  targetField: string;
  transformation: Transformation;
  conditions?: Condition[];
}

export interface QualityCheck {
  type: 'completeness' | 'accuracy' | 'consistency' | 'timeliness' | 'validity';
  config: any;
  threshold: number;
  action: 'warn' | 'error' | 'skip';
}

export interface ConflictResolution {
  strategy: 'source_wins' | 'target_wins' | 'manual' | 'timestamp';
  resolutionRules: ResolutionRule[];
  notificationConfig: NotificationConfig;
}

export interface ResolutionRule {
  condition: Condition;
  action: 'source_wins' | 'target_wins' | 'manual' | 'merge';
  priority: number;
}

export interface AuditTrail {
  enabled: boolean;
  retentionDays: number;
  logLevel: 'minimal' | 'standard' | 'detailed';
  includeData: boolean;
}

export interface AuthenticationConfig {
  type: 'oauth2' | 'api_key' | 'basic' | 'bearer' | 'custom';
  config: any;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface AuthConfig {
  type: 'oauth2' | 'api_key' | 'basic' | 'bearer' | 'custom';
  credentials: any;
  scopes?: string[];
  redirectUri?: string;
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerHour: number;
  requestsPerDay: number;
  burstLimit: number;
  backoffStrategy: 'linear' | 'exponential' | 'fixed';
}

export interface RetryPolicy {
  maxRetries: number;
  retryDelay: number; // milliseconds
  backoffMultiplier: number;
  maxRetryDelay: number;
  retryableErrors: string[];
}

export interface DataType {
  type: 'string' | 'number' | 'boolean' | 'date' | 'datetime' | 'email' | 'phone' | 'address' | 'json';
  format?: string;
  constraints?: any;
}

export interface Condition {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'starts_with' | 'ends_with' | 'greater_than' | 'less_than' | 'in' | 'not_in';
  value: any;
  logicalOperator?: 'AND' | 'OR';
}

export interface ValidationConfig {
  strict: boolean;
  skipInvalid: boolean;
  logErrors: boolean;
  customValidators: CustomValidator[];
}

export interface CustomValidator {
  name: string;
  function: string;
  message: string;
}

export interface NormalizationConfig {
  caseSensitive: boolean;
  trimWhitespace: boolean;
  removeSpecialChars: boolean;
  standardizeFormats: boolean;
}

export interface EnrichmentConfig {
  enabled: boolean;
  sources: EnrichmentSource[];
  fallbackValues: Record<string, any>;
}

export interface EnrichmentSource {
  name: string;
  type: 'api' | 'database' | 'file';
  config: any;
  priority: number;
}

export interface NotificationConfig {
  enabled: boolean;
  channels: NotificationChannel[];
  templates: NotificationTemplate[];
}

export interface NotificationChannel {
  type: 'email' | 'sms' | 'webhook' | 'slack';
  config: any;
  enabled: boolean;
}

export interface NotificationTemplate {
  name: string;
  subject: string;
  body: string;
  variables: string[];
}

// File Processing Types (Approach 1)
export interface FileProcessingService {
  uploadFile(file: File, config: UploadConfig): Promise<UploadResult>;
  validateFile(file: File): Promise<ValidationResult>;
  parseFile(file: File, format: FileFormat): Promise<ParsedData>;
  processData(data: ParsedData, mapping: FieldMapping): Promise<ProcessedData>;
}

export interface UploadConfig {
  maxFileSize: number; // 50MB default
  allowedFormats: string[]; // ['csv', 'xlsx', 'xls', 'tsv']
  validationRules: ValidationRule[];
  processingMode: 'immediate' | 'scheduled';
}

export interface UploadResult {
  success: boolean;
  fileId: string;
  fileName: string;
  fileSize: number;
  uploadTime: Date;
  errors?: string[];
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  fileInfo: FileInfo;
}

export interface ValidationError {
  type: 'format' | 'size' | 'structure' | 'content';
  message: string;
  line?: number;
  column?: string;
  value?: any;
}

export interface ValidationWarning {
  type: 'format' | 'content' | 'performance';
  message: string;
  suggestion?: string;
}

export interface FileInfo {
  name: string;
  size: number;
  type: string;
  lastModified: Date;
  encoding?: string;
  delimiter?: string;
  hasHeader: boolean;
  rowCount: number;
  columnCount: number;
}

export interface ParsedData {
  headers: string[];
  rows: any[][];
  metadata: FileMetadata;
  errors: ParseError[];
}

export interface FileMetadata {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  emptyRows: number;
  duplicateRows: number;
  processingTime: number;
}

export interface ParseError {
  row: number;
  column: string;
  message: string;
  value: any;
}

export interface ProcessedData {
  records: ProcessedRecord[];
  summary: ProcessingSummary;
  errors: ProcessingError[];
}

export interface ProcessedRecord {
  id: string;
  data: Record<string, any>;
  status: 'valid' | 'invalid' | 'warning';
  errors: string[];
  warnings: string[];
}

export interface ProcessingSummary {
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  warningRecords: number;
  processingTime: number;
  averageProcessingTime: number;
}

export interface ProcessingError {
  recordId: string;
  field: string;
  message: string;
  value: any;
  severity: 'error' | 'warning';
}

export type FileFormat = 'csv' | 'xlsx' | 'xls' | 'tsv' | 'json';

// Municipal Data Types
export interface CustomerData {
  id: string;
  customerId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: Address;
  ward: string;
  suburb: string;
  serviceHistory: ServiceHistory[];
  complaintHistory: ComplaintHistory[];
  satisfactionScores: SatisfactionScore[];
}

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}

export interface ServiceHistory {
  id: string;
  serviceType: string;
  date: Date;
  status: string;
  description: string;
  resolutionTime: number;
  satisfaction: number;
}

export interface ComplaintHistory {
  id: string;
  category: string;
  date: Date;
  status: string;
  description: string;
  resolutionTime: number;
  satisfaction: number;
}

export interface SatisfactionScore {
  id: string;
  score: number;
  date: Date;
  category: string;
  comments?: string;
}

export interface ServiceRequestData {
  id: string;
  requestId: string;
  customerId: string;
  serviceType: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  description: string;
  location: GeoLocation;
  ward: string;
  suburb: string;
  createdAt: Date;
  resolvedAt: Date | null;
  resolutionTime: number; // hours
  assignedTo: string | null;
  recurrenceCount: number;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
  address: string;
  ward: string;
  suburb: string;
  accuracy?: number;
}

export interface ComplaintData {
  id: string;
  complaintId: string;
  customerId: string;
  category: string;
  subcategory: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'submitted' | 'investigating' | 'resolved' | 'closed';
  description: string;
  location: GeoLocation;
  ward: string;
  suburb: string;
  submittedAt: Date;
  resolvedAt: Date | null;
  resolutionTime: number; // hours
  satisfactionRating: number | null;
  rootCause: string | null;
}

// Integration Status Types
export interface IntegrationStatus {
  id: string;
  name: string;
  type: 'crm' | 'file' | 'api';
  status: 'active' | 'inactive' | 'error' | 'syncing';
  lastSync: Date | null;
  nextSync: Date | null;
  recordsProcessed: number;
  recordsFailed: number;
  errorCount: number;
  lastError?: string;
  configuration: any;
  health: HealthStatus;
}

export interface HealthStatus {
  status: 'healthy' | 'warning' | 'error';
  lastCheck: Date;
  responseTime: number;
  errorRate: number;
  uptime: number;
  details: HealthDetail[];
}

export interface HealthDetail {
  component: string;
  status: 'healthy' | 'warning' | 'error';
  message: string;
  timestamp: Date;
}

// Sync Job Types
export interface SyncJob {
  id: string;
  integrationId: string;
  type: 'full' | 'incremental' | 'delta';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  startedAt: Date | null;
  completedAt: Date | null;
  recordsProcessed: number;
  recordsFailed: number;
  errorCount: number;
  errors: SyncError[];
  progress: number; // 0-100
  estimatedCompletion: Date | null;
}

export interface SyncError {
  id: string;
  recordId: string;
  field: string;
  message: string;
  value: any;
  severity: 'error' | 'warning';
  timestamp: Date;
}

// Data Quality Types
export interface DataQualityReport {
  id: string;
  integrationId: string;
  generatedAt: Date;
  overallScore: number; // 0-100
  dimensions: QualityDimension[];
  issues: QualityIssue[];
  recommendations: QualityRecommendation[];
}

export interface QualityDimension {
  name: string;
  score: number; // 0-100
  weight: number;
  details: QualityDetail[];
}

export interface QualityDetail {
  metric: string;
  value: number;
  threshold: number;
  status: 'pass' | 'warning' | 'fail';
  description: string;
}

export interface QualityIssue {
  type: 'completeness' | 'accuracy' | 'consistency' | 'timeliness' | 'validity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  count: number;
  percentage: number;
  description: string;
  examples: QualityIssueExample[];
}

export interface QualityIssueExample {
  recordId: string;
  field: string;
  value: any;
  expectedValue?: any;
  message: string;
}

export interface QualityRecommendation {
  type: 'data_cleaning' | 'validation_rule' | 'transformation' | 'monitoring';
  priority: 'low' | 'medium' | 'high';
  description: string;
  action: string;
  impact: string;
  effort: 'low' | 'medium' | 'high';
}

