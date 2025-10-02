import { PrismaClient } from '@prisma/client';
import { RedisClient } from 'redis';
import { Logger } from 'winston';
import {
  GeographicAnalyzer,
  WardHotspot,
  SuburbHotspot,
  ServicePattern,
  SeverityScore,
  TemporalAnalyzer,
  TimePattern,
  SeasonalTrend,
  PeakPeriod,
  ForecastResult,
  ServiceRequestData,
  ComplaintData,
  CustomerData
} from '../../types/integration';

export interface HotspotAnalysisService {
  analyzeWardHotspots(data: ServiceRequestData[]): Promise<WardHotspot[]>;
  analyzeSuburbHotspots(data: ServiceRequestData[]): Promise<SuburbHotspot[]>;
  analyzeServicePatterns(data: ServiceRequestData[]): Promise<ServicePattern[]>;
  calculateSeverityScores(hotspots: any[]): Promise<SeverityScore[]>;
  analyzeTimePatterns(data: ServiceRequestData[]): Promise<TimePattern[]>;
  detectSeasonalTrends(data: ServiceRequestData[]): Promise<SeasonalTrend[]>;
  identifyPeakPeriods(data: ServiceRequestData[]): Promise<PeakPeriod[]>;
  forecastFutureTrends(data: ServiceRequestData[]): Promise<ForecastResult[]>;
  generateHotspotReport(ward?: string, timeRange?: TimeRange): Promise<HotspotReport>;
}

export interface TimeRange {
  startDate: Date;
  endDate: Date;
}

export interface HotspotReport {
  id: string;
  generatedAt: Date;
  timeRange: TimeRange;
  ward?: string;
  summary: HotspotSummary;
  wardHotspots: WardHotspot[];
  suburbHotspots: SuburbHotspot[];
  servicePatterns: ServicePattern[];
  timePatterns: TimePattern[];
  seasonalTrends: SeasonalTrend[];
  peakPeriods: PeakPeriod[];
  forecasts: ForecastResult[];
  recommendations: HotspotRecommendation[];
}

export interface HotspotSummary {
  totalHotspots: number;
  criticalHotspots: number;
  highPriorityHotspots: number;
  mediumPriorityHotspots: number;
  lowPriorityHotspots: number;
  mostAffectedWards: string[];
  mostCommonServiceTypes: string[];
  averageResolutionTime: number;
  totalAffectedResidents: number;
}

export interface HotspotRecommendation {
  type: 'preventive' | 'reactive' | 'optimization';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  targetWard?: string;
  targetServiceType?: string;
  expectedImpact: string;
  implementationEffort: 'low' | 'medium' | 'high';
  estimatedCost: number;
  timeline: string;
}

export class HotspotAnalysisServiceImpl implements HotspotAnalysisService {
  constructor(
    private prisma: PrismaClient,
    private redis: RedisClient,
    private logger: Logger
  ) {}

  async analyzeWardHotspots(data: ServiceRequestData[]): Promise<WardHotspot[]> {
    try {
      this.logger.info('Analyzing ward hotspots', { dataCount: data.length });

      // Group data by ward
      const wardData = this.groupByWard(data);
      const hotspots: WardHotspot[] = [];

      for (const [ward, requests] of Object.entries(wardData)) {
        const hotspot = await this.analyzeWardHotspot(ward, requests);
        hotspots.push(hotspot);
      }

      // Sort by severity and frequency
      hotspots.sort((a, b) => {
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        if (severityOrder[a.severity] !== severityOrder[b.severity]) {
          return severityOrder[b.severity] - severityOrder[a.severity];
        }
        return b.frequency - a.frequency;
      });

      this.logger.info('Ward hotspot analysis completed', { 
        totalHotspots: hotspots.length,
        criticalHotspots: hotspots.filter(h => h.severity === 'critical').length
      });

      return hotspots;
    } catch (error) {
      this.logger.error('Ward hotspot analysis failed', { error });
      throw error;
    }
  }

  async analyzeSuburbHotspots(data: ServiceRequestData[]): Promise<SuburbHotspot[]> {
    try {
      this.logger.info('Analyzing suburb hotspots', { dataCount: data.length });

      // Group data by suburb
      const suburbData = this.groupBySuburb(data);
      const hotspots: SuburbHotspot[] = [];

      for (const [suburb, requests] of Object.entries(suburbData)) {
        const hotspot = await this.analyzeSuburbHotspot(suburb, requests);
        hotspots.push(hotspot);
      }

      // Sort by severity and frequency
      hotspots.sort((a, b) => {
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        if (severityOrder[a.severity] !== severityOrder[b.severity]) {
          return severityOrder[b.severity] - severityOrder[a.severity];
        }
        return b.frequency - a.frequency;
      });

      this.logger.info('Suburb hotspot analysis completed', { 
        totalHotspots: hotspots.length,
        criticalHotspots: hotspots.filter(h => h.severity === 'critical').length
      });

      return hotspots;
    } catch (error) {
      this.logger.error('Suburb hotspot analysis failed', { error });
      throw error;
    }
  }

  async analyzeServicePatterns(data: ServiceRequestData[]): Promise<ServicePattern[]> {
    try {
      this.logger.info('Analyzing service patterns', { dataCount: data.length });

      // Group data by service type
      const serviceData = this.groupByServiceType(data);
      const patterns: ServicePattern[] = [];

      for (const [serviceType, requests] of Object.entries(serviceData)) {
        const pattern = await this.analyzeServicePattern(serviceType, requests);
        patterns.push(pattern);
      }

      // Sort by frequency
      patterns.sort((a, b) => b.frequency - a.frequency);

      this.logger.info('Service pattern analysis completed', { 
        totalPatterns: patterns.length,
        mostFrequentService: patterns[0]?.serviceType
      });

      return patterns;
    } catch (error) {
      this.logger.error('Service pattern analysis failed', { error });
      throw error;
    }
  }

  async calculateSeverityScores(hotspots: any[]): Promise<SeverityScore[]> {
    try {
      this.logger.info('Calculating severity scores', { hotspotCount: hotspots.length });

      const scores: SeverityScore[] = [];

      for (const hotspot of hotspots) {
        const score = await this.calculateSeverityScore(hotspot);
        scores.push(score);
      }

      // Sort by score (highest first)
      scores.sort((a, b) => b.score - a.score);

      this.logger.info('Severity score calculation completed', { 
        totalScores: scores.length,
        highestScore: scores[0]?.score
      });

      return scores;
    } catch (error) {
      this.logger.error('Severity score calculation failed', { error });
      throw error;
    }
  }

  async analyzeTimePatterns(data: ServiceRequestData[]): Promise<TimePattern[]> {
    try {
      this.logger.info('Analyzing time patterns', { dataCount: data.length });

      const patterns: TimePattern[] = [];

      // Analyze by hour of day
      const hourlyPatterns = this.analyzeHourlyPatterns(data);
      patterns.push(...hourlyPatterns);

      // Analyze by day of week
      const dailyPatterns = this.analyzeDailyPatterns(data);
      patterns.push(...dailyPatterns);

      // Sort by frequency
      patterns.sort((a, b) => b.frequency - a.frequency);

      this.logger.info('Time pattern analysis completed', { 
        totalPatterns: patterns.length,
        peakHour: patterns.find(p => p.timeOfDay !== undefined)?.timeOfDay,
        peakDay: patterns.find(p => p.dayOfWeek !== undefined)?.dayOfWeek
      });

      return patterns;
    } catch (error) {
      this.logger.error('Time pattern analysis failed', { error });
      throw error;
    }
  }

  async detectSeasonalTrends(data: ServiceRequestData[]): Promise<SeasonalTrend[]> {
    try {
      this.logger.info('Detecting seasonal trends', { dataCount: data.length });

      // Group data by month
      const monthlyData = this.groupByMonth(data);
      const trends: SeasonalTrend[] = [];

      for (const [month, requests] of Object.entries(monthlyData)) {
        const trend = await this.analyzeSeasonalTrend(parseInt(month), requests);
        trends.push(trend);
      }

      // Sort by month
      trends.sort((a, b) => a.month - b.month);

      this.logger.info('Seasonal trend detection completed', { 
        totalTrends: trends.length,
        peakMonth: trends.reduce((max, trend) => trend.frequency > max.frequency ? trend : max).month
      });

      return trends;
    } catch (error) {
      this.logger.error('Seasonal trend detection failed', { error });
      throw error;
    }
  }

  async identifyPeakPeriods(data: ServiceRequestData[]): Promise<PeakPeriod[]> {
    try {
      this.logger.info('Identifying peak periods', { dataCount: data.length });

      const peakPeriods: PeakPeriod[] = [];

      // Identify peak hours
      const hourlyData = this.groupByHour(data);
      const peakHours = this.identifyPeakHours(hourlyData);
      peakPeriods.push(...peakHours);

      // Identify peak days
      const dailyData = this.groupByDayOfWeek(data);
      const peakDays = this.identifyPeakDays(dailyData);
      peakPeriods.push(...peakDays);

      // Identify peak months
      const monthlyData = this.groupByMonth(data);
      const peakMonths = this.identifyPeakMonths(monthlyData);
      peakPeriods.push(...peakMonths);

      // Sort by intensity
      peakPeriods.sort((a, b) => b.intensity - a.intensity);

      this.logger.info('Peak period identification completed', { 
        totalPeakPeriods: peakPeriods.length,
        highestIntensity: peakPeriods[0]?.intensity
      });

      return peakPeriods;
    } catch (error) {
      this.logger.error('Peak period identification failed', { error });
      throw error;
    }
  }

  async forecastFutureTrends(data: ServiceRequestData[]): Promise<ForecastResult[]> {
    try {
      this.logger.info('Forecasting future trends', { dataCount: data.length });

      const forecasts: ForecastResult[] = [];

      // Forecast by service type
      const serviceForecasts = await this.forecastServiceTrends(data);
      forecasts.push(...serviceForecasts);

      // Forecast by ward
      const wardForecasts = await this.forecastWardTrends(data);
      forecasts.push(...wardForecasts);

      // Forecast by time
      const timeForecasts = await this.forecastTimeTrends(data);
      forecasts.push(...timeForecasts);

      // Sort by confidence
      forecasts.sort((a, b) => b.confidence - a.confidence);

      this.logger.info('Future trend forecasting completed', { 
        totalForecasts: forecasts.length,
        averageConfidence: forecasts.reduce((sum, f) => sum + f.confidence, 0) / forecasts.length
      });

      return forecasts;
    } catch (error) {
      this.logger.error('Future trend forecasting failed', { error });
      throw error;
    }
  }

  async generateHotspotReport(ward?: string, timeRange?: TimeRange): Promise<HotspotReport> {
    try {
      this.logger.info('Generating hotspot report', { ward, timeRange });

      // Get data based on filters
      const data = await this.getServiceRequestData(ward, timeRange);

      // Perform all analyses
      const [
        wardHotspots,
        suburbHotspots,
        servicePatterns,
        timePatterns,
        seasonalTrends,
        peakPeriods,
        forecasts
      ] = await Promise.all([
        this.analyzeWardHotspots(data),
        this.analyzeSuburbHotspots(data),
        this.analyzeServicePatterns(data),
        this.analyzeTimePatterns(data),
        this.detectSeasonalTrends(data),
        this.identifyPeakPeriods(data),
        this.forecastFutureTrends(data)
      ]);

      // Generate summary
      const summary = this.generateHotspotSummary(wardHotspots, suburbHotspots, servicePatterns);

      // Generate recommendations
      const recommendations = this.generateRecommendations(wardHotspots, suburbHotspots, servicePatterns);

      const report: HotspotReport = {
        id: this.generateReportId(),
        generatedAt: new Date(),
        timeRange: timeRange || this.getDefaultTimeRange(),
        ward,
        summary,
        wardHotspots,
        suburbHotspots,
        servicePatterns,
        timePatterns,
        seasonalTrends,
        peakPeriods,
        forecasts,
        recommendations
      };

      // Store report in database
      await this.storeHotspotReport(report);

      this.logger.info('Hotspot report generated successfully', { 
        reportId: report.id,
        totalHotspots: summary.totalHotspots
      });

      return report;
    } catch (error) {
      this.logger.error('Hotspot report generation failed', { error });
      throw error;
    }
  }

  private async analyzeWardHotspot(ward: string, requests: ServiceRequestData[]): Promise<WardHotspot> {
    const issueTypes = [...new Set(requests.map(r => r.serviceType))];
    const frequency = requests.length;
    const severity = this.calculateSeverity(frequency, requests);
    const trend = this.calculateTrend(requests);
    const affectedResidents = this.calculateAffectedResidents(requests);
    const averageResolutionTime = this.calculateAverageResolutionTime(requests);
    const recurrenceRate = this.calculateRecurrenceRate(requests);
    const lastIncident = this.getLastIncident(requests);

    // Analyze suburb hotspots within this ward
    const suburbHotspots = await this.analyzeSuburbHotspots(requests);

    return {
      ward,
      issueTypes,
      frequency,
      severity,
      trend,
      affectedResidents,
      averageResolutionTime,
      recurrenceRate,
      lastIncident,
      hotspots: suburbHotspots
    };
  }

  private async analyzeSuburbHotspot(suburb: string, requests: ServiceRequestData[]): Promise<SuburbHotspot> {
    const issueTypes = [...new Set(requests.map(r => r.serviceType))];
    const frequency = requests.length;
    const severity = this.calculateSeverity(frequency, requests);
    const trend = this.calculateTrend(requests);
    const affectedResidents = this.calculateAffectedResidents(requests);
    const averageResolutionTime = this.calculateAverageResolutionTime(requests);
    const recurrenceRate = this.calculateRecurrenceRate(requests);
    const lastIncident = this.getLastIncident(requests);

    return {
      suburb,
      issueTypes,
      frequency,
      severity,
      trend,
      affectedResidents,
      averageResolutionTime,
      recurrenceRate,
      lastIncident
    };
  }

  private async analyzeServicePattern(serviceType: string, requests: ServiceRequestData[]): Promise<ServicePattern> {
    const category = requests[0]?.category || 'Unknown';
    const frequency = requests.length;
    const averageResolutionTime = this.calculateAverageResolutionTime(requests);
    const recurrenceRate = this.calculateRecurrenceRate(requests);
    const affectedWards = [...new Set(requests.map(r => r.ward))];
    const peakTimes = this.analyzePeakTimes(requests);
    const seasonalPatterns = this.analyzeSeasonalPatterns(requests);
    const rootCauses = this.analyzeRootCauses(requests);

    return {
      serviceType,
      category,
      frequency,
      averageResolutionTime,
      recurrenceRate,
      affectedWards,
      peakTimes,
      seasonalPatterns,
      rootCauses
    };
  }

  private async calculateSeverityScore(hotspot: any): Promise<SeverityScore> {
    const frequency = hotspot.frequency || 0;
    const affectedResidents = hotspot.affectedResidents || 0;
    const averageResolutionTime = hotspot.averageResolutionTime || 0;
    const recurrenceRate = hotspot.recurrenceRate || 0;

    // Calculate composite score (0-100)
    const frequencyScore = Math.min(frequency * 2, 40); // Max 40 points
    const residentsScore = Math.min(affectedResidents / 10, 30); // Max 30 points
    const resolutionScore = Math.min(averageResolutionTime / 10, 20); // Max 20 points
    const recurrenceScore = Math.min(recurrenceRate * 10, 10); // Max 10 points

    const score = frequencyScore + residentsScore + resolutionScore + recurrenceScore;

    return {
      id: hotspot.id || this.generateId(),
      hotspotId: hotspot.id,
      hotspotType: hotspot.ward ? 'ward' : 'suburb',
      score: Math.round(score),
      factors: {
        frequency: frequencyScore,
        affectedResidents: residentsScore,
        resolutionTime: resolutionScore,
        recurrence: recurrenceScore
      },
      calculatedAt: new Date()
    };
  }

  private analyzeHourlyPatterns(data: ServiceRequestData[]): TimePattern[] {
    const hourlyData = this.groupByHour(data);
    const patterns: TimePattern[] = [];

    for (const [hour, requests] of Object.entries(hourlyData)) {
      patterns.push({
        timeOfDay: parseInt(hour),
        dayOfWeek: undefined,
        frequency: requests.length,
        serviceTypes: [...new Set(requests.map(r => r.serviceType))],
        averageResolutionTime: this.calculateAverageResolutionTime(requests),
        severity: this.calculateSeverity(requests.length, requests)
      });
    }

    return patterns;
  }

  private analyzeDailyPatterns(data: ServiceRequestData[]): TimePattern[] {
    const dailyData = this.groupByDayOfWeek(data);
    const patterns: TimePattern[] = [];

    for (const [day, requests] of Object.entries(dailyData)) {
      patterns.push({
        timeOfDay: undefined,
        dayOfWeek: parseInt(day),
        frequency: requests.length,
        serviceTypes: [...new Set(requests.map(r => r.serviceType))],
        averageResolutionTime: this.calculateAverageResolutionTime(requests),
        severity: this.calculateSeverity(requests.length, requests)
      });
    }

    return patterns;
  }

  private async analyzeSeasonalTrend(month: number, requests: ServiceRequestData[]): Promise<SeasonalTrend> {
    const season = this.getSeason(month);
    const frequency = requests.length;
    const serviceTypes = [...new Set(requests.map(r => r.serviceType))];
    const weatherCorrelation = this.calculateWeatherCorrelation(month, requests);
    const trendDirection = this.calculateTrendDirection(requests);

    return {
      month,
      season,
      frequency,
      serviceTypes,
      weatherCorrelation,
      trendDirection
    };
  }

  private identifyPeakHours(hourlyData: Record<string, ServiceRequestData[]>): PeakPeriod[] {
    const periods: PeakPeriod[] = [];
    const totalRequests = Object.values(hourlyData).reduce((sum, requests) => sum + requests.length, 0);
    const averageRequests = totalRequests / 24;

    for (const [hour, requests] of Object.entries(hourlyData)) {
      if (requests.length > averageRequests * 1.5) {
        periods.push({
          type: 'hourly',
          startTime: parseInt(hour),
          endTime: parseInt(hour) + 1,
          intensity: requests.length / averageRequests,
          serviceTypes: [...new Set(requests.map(r => r.serviceType))],
          affectedWards: [...new Set(requests.map(r => r.ward))]
        });
      }
    }

    return periods;
  }

  private identifyPeakDays(dailyData: Record<string, ServiceRequestData[]>): PeakPeriod[] {
    const periods: PeakPeriod[] = [];
    const totalRequests = Object.values(dailyData).reduce((sum, requests) => sum + requests.length, 0);
    const averageRequests = totalRequests / 7;

    for (const [day, requests] of Object.entries(dailyData)) {
      if (requests.length > averageRequests * 1.3) {
        periods.push({
          type: 'daily',
          startTime: parseInt(day),
          endTime: parseInt(day) + 1,
          intensity: requests.length / averageRequests,
          serviceTypes: [...new Set(requests.map(r => r.serviceType))],
          affectedWards: [...new Set(requests.map(r => r.ward))]
        });
      }
    }

    return periods;
  }

  private identifyPeakMonths(monthlyData: Record<string, ServiceRequestData[]>): PeakPeriod[] {
    const periods: PeakPeriod[] = [];
    const totalRequests = Object.values(monthlyData).reduce((sum, requests) => sum + requests.length, 0);
    const averageRequests = totalRequests / 12;

    for (const [month, requests] of Object.entries(monthlyData)) {
      if (requests.length > averageRequests * 1.2) {
        periods.push({
          type: 'monthly',
          startTime: parseInt(month),
          endTime: parseInt(month) + 1,
          intensity: requests.length / averageRequests,
          serviceTypes: [...new Set(requests.map(r => r.serviceType))],
          affectedWards: [...new Set(requests.map(r => r.ward))]
        });
      }
    }

    return periods;
  }

  private async forecastServiceTrends(data: ServiceRequestData[]): Promise<ForecastResult[]> {
    const forecasts: ForecastResult[] = [];
    const serviceData = this.groupByServiceType(data);

    for (const [serviceType, requests] of Object.entries(serviceData)) {
      const forecast = this.calculateServiceForecast(serviceType, requests);
      forecasts.push(forecast);
    }

    return forecasts;
  }

  private async forecastWardTrends(data: ServiceRequestData[]): Promise<ForecastResult[]> {
    const forecasts: ForecastResult[] = [];
    const wardData = this.groupByWard(data);

    for (const [ward, requests] of Object.entries(wardData)) {
      const forecast = this.calculateWardForecast(ward, requests);
      forecasts.push(forecast);
    }

    return forecasts;
  }

  private async forecastTimeTrends(data: ServiceRequestData[]): Promise<ForecastResult[]> {
    const forecasts: ForecastResult[] = [];
    
    // Forecast hourly trends
    const hourlyForecast = this.calculateTimeForecast('hourly', data);
    forecasts.push(hourlyForecast);

    // Forecast daily trends
    const dailyForecast = this.calculateTimeForecast('daily', data);
    forecasts.push(dailyForecast);

    // Forecast monthly trends
    const monthlyForecast = this.calculateTimeForecast('monthly', data);
    forecasts.push(monthlyForecast);

    return forecasts;
  }

  private calculateServiceForecast(serviceType: string, requests: ServiceRequestData[]): ForecastResult {
    // Simple linear regression for forecasting
    const sortedRequests = requests.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const timeSeries = sortedRequests.map((r, index) => ({ time: index, value: 1 }));
    
    const slope = this.calculateSlope(timeSeries);
    const intercept = this.calculateIntercept(timeSeries, slope);
    
    // Forecast next 30 days
    const futureValue = slope * (timeSeries.length + 30) + intercept;
    const confidence = this.calculateConfidence(timeSeries, slope, intercept);

    return {
      id: this.generateId(),
      type: 'service',
      target: serviceType,
      forecastValue: Math.max(0, Math.round(futureValue)),
      confidence: Math.min(100, Math.max(0, confidence)),
      timeHorizon: 30, // days
      method: 'linear_regression',
      factors: ['historical_trend', 'seasonality'],
      calculatedAt: new Date()
    };
  }

  private calculateWardForecast(ward: string, requests: ServiceRequestData[]): ForecastResult {
    // Similar to service forecast but for wards
    const sortedRequests = requests.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const timeSeries = sortedRequests.map((r, index) => ({ time: index, value: 1 }));
    
    const slope = this.calculateSlope(timeSeries);
    const intercept = this.calculateIntercept(timeSeries, slope);
    
    const futureValue = slope * (timeSeries.length + 30) + intercept;
    const confidence = this.calculateConfidence(timeSeries, slope, intercept);

    return {
      id: this.generateId(),
      type: 'ward',
      target: ward,
      forecastValue: Math.max(0, Math.round(futureValue)),
      confidence: Math.min(100, Math.max(0, confidence)),
      timeHorizon: 30,
      method: 'linear_regression',
      factors: ['historical_trend', 'ward_characteristics'],
      calculatedAt: new Date()
    };
  }

  private calculateTimeForecast(type: string, data: ServiceRequestData[]): ForecastResult {
    // Forecast based on time patterns
    const patterns = type === 'hourly' ? this.analyzeHourlyPatterns(data) :
                    type === 'daily' ? this.analyzeDailyPatterns(data) :
                    this.detectSeasonalTrends(data);

    const averageFrequency = patterns.reduce((sum, p) => sum + p.frequency, 0) / patterns.length;
    const confidence = 75; // Default confidence for time-based forecasts

    return {
      id: this.generateId(),
      type: 'temporal',
      target: type,
      forecastValue: Math.round(averageFrequency),
      confidence,
      timeHorizon: 7, // days
      method: 'pattern_analysis',
      factors: ['time_patterns', 'historical_data'],
      calculatedAt: new Date()
    };
  }

  // Helper methods
  private groupByWard(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const ward = request.ward || 'Unknown';
      if (!groups[ward]) groups[ward] = [];
      groups[ward].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);
  }

  private groupBySuburb(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const suburb = request.suburb || 'Unknown';
      if (!groups[suburb]) groups[suburb] = [];
      groups[suburb].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);
  }

  private groupByServiceType(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const serviceType = request.serviceType || 'Unknown';
      if (!groups[serviceType]) groups[serviceType] = [];
      groups[serviceType].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);
  }

  private groupByHour(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const hour = request.createdAt.getHours().toString();
      if (!groups[hour]) groups[hour] = [];
      groups[hour].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);
  }

  private groupByDayOfWeek(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const day = request.createdAt.getDay().toString();
      if (!groups[day]) groups[day] = [];
      groups[day].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);
  }

  private groupByMonth(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const month = request.createdAt.getMonth().toString();
      if (!groups[month]) groups[month] = [];
      groups[month].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);
  }

  private calculateSeverity(frequency: number, requests: ServiceRequestData[]): 'low' | 'medium' | 'high' | 'critical' {
    if (frequency >= 100) return 'critical';
    if (frequency >= 50) return 'high';
    if (frequency >= 20) return 'medium';
    return 'low';
  }

  private calculateTrend(requests: ServiceRequestData[]): 'increasing' | 'stable' | 'decreasing' {
    if (requests.length < 10) return 'stable';
    
    const sortedRequests = requests.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const firstHalf = sortedRequests.slice(0, Math.floor(sortedRequests.length / 2));
    const secondHalf = sortedRequests.slice(Math.floor(sortedRequests.length / 2));
    
    const firstHalfAvg = firstHalf.length / 2;
    const secondHalfAvg = secondHalf.length / 2;
    
    if (secondHalfAvg > firstHalfAvg * 1.2) return 'increasing';
    if (secondHalfAvg < firstHalfAvg * 0.8) return 'decreasing';
    return 'stable';
  }

  private calculateAffectedResidents(requests: ServiceRequestData[]): number {
    // Estimate based on unique customer IDs
    const uniqueCustomers = new Set(requests.map(r => r.customerId));
    return uniqueCustomers.size;
  }

  private calculateAverageResolutionTime(requests: ServiceRequestData[]): number {
    const resolvedRequests = requests.filter(r => r.resolutionTime > 0);
    if (resolvedRequests.length === 0) return 0;
    
    const totalTime = resolvedRequests.reduce((sum, r) => sum + r.resolutionTime, 0);
    return totalTime / resolvedRequests.length;
  }

  private calculateRecurrenceRate(requests: ServiceRequestData[]): number {
    const customerRequests = requests.reduce((groups, request) => {
      if (!groups[request.customerId]) groups[request.customerId] = [];
      groups[request.customerId].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);

    const recurringCustomers = Object.values(customerRequests).filter(requests => requests.length > 1);
    return recurringCustomers.length / Object.keys(customerRequests).length;
  }

  private getLastIncident(requests: ServiceRequestData[]): Date {
    return new Date(Math.max(...requests.map(r => r.createdAt.getTime())));
  }

  private analyzePeakTimes(requests: ServiceRequestData[]): any[] {
    // Analyze peak times for this service type
    return [];
  }

  private analyzeSeasonalPatterns(requests: ServiceRequestData[]): any[] {
    // Analyze seasonal patterns for this service type
    return [];
  }

  private analyzeRootCauses(requests: ServiceRequestData[]): any[] {
    // Analyze root causes for this service type
    return [];
  }

  private getSeason(month: number): 'spring' | 'summer' | 'autumn' | 'winter' {
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    if (month >= 8 && month <= 10) return 'autumn';
    return 'winter';
  }

  private calculateWeatherCorrelation(month: number, requests: ServiceRequestData[]): number {
    // Placeholder for weather correlation calculation
    return 0.5;
  }

  private calculateTrendDirection(requests: ServiceRequestData[]): 'increasing' | 'decreasing' | 'stable' {
    return this.calculateTrend(requests);
  }

  private calculateSlope(timeSeries: { time: number; value: number }[]): number {
    const n = timeSeries.length;
    const sumX = timeSeries.reduce((sum, point) => sum + point.time, 0);
    const sumY = timeSeries.reduce((sum, point) => sum + point.value, 0);
    const sumXY = timeSeries.reduce((sum, point) => sum + point.time * point.value, 0);
    const sumXX = timeSeries.reduce((sum, point) => sum + point.time * point.time, 0);
    
    return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  }

  private calculateIntercept(timeSeries: { time: number; value: number }[], slope: number): number {
    const n = timeSeries.length;
    const sumY = timeSeries.reduce((sum, point) => sum + point.value, 0);
    const sumX = timeSeries.reduce((sum, point) => sum + point.time, 0);
    
    return (sumY - slope * sumX) / n;
  }

  private calculateConfidence(timeSeries: { time: number; value: number }[], slope: number, intercept: number): number {
    // Simple confidence calculation based on R-squared
    const n = timeSeries.length;
    const sumY = timeSeries.reduce((sum, point) => sum + point.value, 0);
    const meanY = sumY / n;
    
    const ssRes = timeSeries.reduce((sum, point) => {
      const predicted = slope * point.time + intercept;
      return sum + Math.pow(point.value - predicted, 2);
    }, 0);
    
    const ssTot = timeSeries.reduce((sum, point) => {
      return sum + Math.pow(point.value - meanY, 2);
    }, 0);
    
    const rSquared = 1 - (ssRes / ssTot);
    return Math.max(0, Math.min(100, rSquared * 100));
  }

  private generateHotspotSummary(wardHotspots: WardHotspot[], suburbHotspots: SuburbHotspot[], servicePatterns: ServicePattern[]): HotspotSummary {
    const totalHotspots = wardHotspots.length + suburbHotspots.length;
    const criticalHotspots = [...wardHotspots, ...suburbHotspots].filter(h => h.severity === 'critical').length;
    const highPriorityHotspots = [...wardHotspots, ...suburbHotspots].filter(h => h.severity === 'high').length;
    const mediumPriorityHotspots = [...wardHotspots, ...suburbHotspots].filter(h => h.severity === 'medium').length;
    const lowPriorityHotspots = [...wardHotspots, ...suburbHotspots].filter(h => h.severity === 'low').length;

    const mostAffectedWards = wardHotspots
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 5)
      .map(h => h.ward);

    const mostCommonServiceTypes = servicePatterns
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 5)
      .map(p => p.serviceType);

    const averageResolutionTime = servicePatterns.reduce((sum, p) => sum + p.averageResolutionTime, 0) / servicePatterns.length;
    const totalAffectedResidents = [...wardHotspots, ...suburbHotspots].reduce((sum, h) => sum + h.affectedResidents, 0);

    return {
      totalHotspots,
      criticalHotspots,
      highPriorityHotspots,
      mediumPriorityHotspots,
      lowPriorityHotspots,
      mostAffectedWards,
      mostCommonServiceTypes,
      averageResolutionTime,
      totalAffectedResidents
    };
  }

  private generateRecommendations(wardHotspots: WardHotspot[], suburbHotspots: SuburbHotspot[], servicePatterns: ServicePattern[]): HotspotRecommendation[] {
    const recommendations: HotspotRecommendation[] = [];

    // Generate recommendations based on critical hotspots
    const criticalHotspots = [...wardHotspots, ...suburbHotspots].filter(h => h.severity === 'critical');
    
    for (const hotspot of criticalHotspots) {
      recommendations.push({
        type: 'reactive',
        priority: 'urgent',
        title: `Address Critical Hotspot in ${hotspot.ward || hotspot.suburb}`,
        description: `High frequency of ${hotspot.issueTypes.join(', ')} issues requiring immediate attention`,
        targetWard: hotspot.ward,
        expectedImpact: 'Reduce service request volume by 30-50%',
        implementationEffort: 'medium',
        estimatedCost: 50000,
        timeline: '2-4 weeks'
      });
    }

    // Generate preventive recommendations
    const highFrequencyServices = servicePatterns.filter(p => p.frequency > 50);
    
    for (const service of highFrequencyServices) {
      recommendations.push({
        type: 'preventive',
        priority: 'high',
        title: `Preventive Maintenance for ${service.serviceType}`,
        description: `Implement preventive measures to reduce ${service.serviceType} service requests`,
        targetServiceType: service.serviceType,
        expectedImpact: 'Prevent 20-30% of future service requests',
        implementationEffort: 'high',
        estimatedCost: 100000,
        timeline: '6-8 weeks'
      });
    }

    return recommendations;
  }

  private async getServiceRequestData(ward?: string, timeRange?: TimeRange): Promise<ServiceRequestData[]> {
    // Get data from database based on filters
    const whereClause: any = {};
    
    if (ward) {
      whereClause.ward = ward;
    }
    
    if (timeRange) {
      whereClause.createdAt = {
        gte: timeRange.startDate,
        lte: timeRange.endDate
      };
    }

    const requests = await this.prisma.serviceRequest.findMany({
      where: whereClause,
      include: {
        customer: true
      }
    });

    return requests.map(request => ({
      id: request.id,
      requestId: request.id,
      customerId: request.customerId,
      serviceType: request.type,
      category: request.category,
      priority: request.priority as any,
      status: request.status as any,
      description: request.description,
      location: {
        latitude: 0, // Would be extracted from address
        longitude: 0,
        address: request.customer?.address || '',
        ward: request.ward || '',
        suburb: request.suburb || ''
      },
      ward: request.ward || '',
      suburb: request.suburb || '',
      createdAt: request.createdAt,
      resolvedAt: request.resolvedAt,
      resolutionTime: request.resolutionTime || 0,
      assignedTo: request.assignedTo,
      recurrenceCount: 0 // Would be calculated
    }));
  }

  private getDefaultTimeRange(): TimeRange {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 6); // Last 6 months
    
    return { startDate, endDate };
  }

  private async storeHotspotReport(report: HotspotReport): Promise<void> {
    // Store report in database
    await this.prisma.hotspotReport.create({
      data: {
        id: report.id,
        generatedAt: report.generatedAt,
        timeRange: report.timeRange,
        ward: report.ward,
        summary: report.summary,
        wardHotspots: report.wardHotspots,
        suburbHotspots: report.suburbHotspots,
        servicePatterns: report.servicePatterns,
        timePatterns: report.timePatterns,
        seasonalTrends: report.seasonalTrends,
        peakPeriods: report.peakPeriods,
        forecasts: report.forecasts,
        recommendations: report.recommendations,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  }

  private generateReportId(): string {
    return `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateId(): string {
    return `hotspot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

