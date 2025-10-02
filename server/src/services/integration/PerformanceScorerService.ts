import { PrismaClient } from '@prisma/client';
import { RedisClient } from 'redis';
import { Logger } from 'winston';
import {
  PerformanceScorer,
  WardScore,
  ServiceScore,
  OverallScore,
  Benchmark,
  Challenge,
  Opportunity,
  PerformanceTrend,
  BenchmarkComparison,
  ServiceRequestData,
  ComplaintData
} from '../../types/integration';

export interface PerformanceScorerService {
  calculateWardScores(data: ServiceRequestData[]): Promise<WardScore[]>;
  calculateServiceScores(data: ServiceRequestData[]): Promise<ServiceScore[]>;
  calculateOverallPerformance(data: ServiceRequestData[]): Promise<OverallScore>;
  generateBenchmarks(data: ServiceRequestData[]): Promise<Benchmark[]>;
  generatePerformanceReport(ward?: string, timeRange?: TimeRange): Promise<PerformanceReport>;
  comparePerformance(ward1: string, ward2: string, timeRange?: TimeRange): Promise<PerformanceComparison>;
  identifyChallenges(data: ServiceRequestData[]): Promise<Challenge[]>;
  identifyOpportunities(data: ServiceRequestData[]): Promise<Opportunity[]>;
}

export interface TimeRange {
  startDate: Date;
  endDate: Date;
}

export interface PerformanceReport {
  id: string;
  generatedAt: Date;
  timeRange: TimeRange;
  ward?: string;
  overallScore: OverallScore;
  wardScores: WardScore[];
  serviceScores: ServiceScore[];
  benchmarks: Benchmark[];
  challenges: Challenge[];
  opportunities: Opportunity[];
  recommendations: PerformanceRecommendation[];
}

export interface PerformanceComparison {
  ward1: string;
  ward2: string;
  timeRange: TimeRange;
  comparison: {
    overallScore: { ward1: number; ward2: number; difference: number };
    serviceDelivery: { ward1: number; ward2: number; difference: number };
    responseTime: { ward1: number; ward2: number; difference: number };
    resolutionRate: { ward1: number; ward2: number; difference: number };
    satisfaction: { ward1: number; ward2: number; difference: number };
  };
  insights: string[];
  recommendations: string[];
}

export interface PerformanceRecommendation {
  type: 'improvement' | 'optimization' | 'prevention';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  targetWard?: string;
  targetService?: string;
  expectedImprovement: string;
  implementationEffort: 'low' | 'medium' | 'high';
  estimatedCost: number;
  timeline: string;
  successMetrics: string[];
}

export class PerformanceScorerServiceImpl implements PerformanceScorerService {
  private readonly SCORING_WEIGHTS = {
    serviceDelivery: 0.3,
    responseTime: 0.25,
    resolutionRate: 0.25,
    satisfaction: 0.2
  };

  private readonly BENCHMARK_THRESHOLDS = {
    excellent: 90,
    good: 75,
    average: 60,
    poor: 40
  };

  constructor(
    private prisma: PrismaClient,
    private redis: RedisClient,
    private logger: Logger
  ) {}

  async calculateWardScores(data: ServiceRequestData[]): Promise<WardScore[]> {
    try {
      this.logger.info('Calculating ward performance scores', { dataCount: data.length });

      // Group data by ward
      const wardData = this.groupByWard(data);
      const wardScores: WardScore[] = [];

      for (const [ward, requests] of Object.entries(wardData)) {
        const score = await this.calculateWardScore(ward, requests);
        wardScores.push(score);
      }

      // Sort by overall score (highest first)
      wardScores.sort((a, b) => b.overallScore - a.overallScore);

      this.logger.info('Ward performance scores calculated', { 
        totalWards: wardScores.length,
        highestScore: wardScores[0]?.overallScore,
        lowestScore: wardScores[wardScores.length - 1]?.overallScore
      });

      return wardScores;
    } catch (error) {
      this.logger.error('Ward performance score calculation failed', { error });
      throw error;
    }
  }

  async calculateServiceScores(data: ServiceRequestData[]): Promise<ServiceScore[]> {
    try {
      this.logger.info('Calculating service performance scores', { dataCount: data.length });

      // Group data by service type
      const serviceData = this.groupByServiceType(data);
      const serviceScores: ServiceScore[] = [];

      for (const [serviceType, requests] of Object.entries(serviceData)) {
        const score = await this.calculateServiceScore(serviceType, requests);
        serviceScores.push(score);
      }

      // Sort by overall score (highest first)
      serviceScores.sort((a, b) => b.overallScore - a.overallScore);

      this.logger.info('Service performance scores calculated', { 
        totalServices: serviceScores.length,
        highestScore: serviceScores[0]?.overallScore,
        lowestScore: serviceScores[serviceScores.length - 1]?.overallScore
      });

      return serviceScores;
    } catch (error) {
      this.logger.error('Service performance score calculation failed', { error });
      throw error;
    }
  }

  async calculateOverallPerformance(data: ServiceRequestData[]): Promise<OverallScore> {
    try {
      this.logger.info('Calculating overall performance score', { dataCount: data.length });

      // Calculate overall metrics
      const totalRequests = data.length;
      const resolvedRequests = data.filter(r => r.status === 'resolved' || r.status === 'closed');
      const averageResponseTime = this.calculateAverageResponseTime(data);
      const averageResolutionTime = this.calculateAverageResolutionTime(data);
      const resolutionRate = resolvedRequests.length / totalRequests;
      const averageSatisfaction = this.calculateAverageSatisfaction(data);

      // Calculate individual scores
      const serviceDeliveryScore = this.calculateServiceDeliveryScore(data);
      const responseTimeScore = this.calculateResponseTimeScore(averageResponseTime);
      const resolutionRateScore = this.calculateResolutionRateScore(resolutionRate);
      const satisfactionScore = this.calculateSatisfactionScore(averageSatisfaction);

      // Calculate overall score
      const overallScore = 
        serviceDeliveryScore * this.SCORING_WEIGHTS.serviceDelivery +
        responseTimeScore * this.SCORING_WEIGHTS.responseTime +
        resolutionRateScore * this.SCORING_WEIGHTS.resolutionRate +
        satisfactionScore * this.SCORING_WEIGHTS.satisfaction;

      // Determine performance level
      const performanceLevel = this.determinePerformanceLevel(overallScore);

      // Calculate trend
      const trend = this.calculatePerformanceTrend(data);

      const overall: OverallScore = {
        overallScore: Math.round(overallScore),
        serviceDeliveryScore: Math.round(serviceDeliveryScore),
        responseTimeScore: Math.round(responseTimeScore),
        resolutionRateScore: Math.round(resolutionRateScore),
        satisfactionScore: Math.round(satisfactionScore),
        performanceLevel,
        trend,
        totalRequests,
        resolvedRequests: resolvedRequests.length,
        averageResponseTime,
        averageResolutionTime,
        resolutionRate,
        averageSatisfaction,
        calculatedAt: new Date()
      };

      this.logger.info('Overall performance score calculated', { 
        overallScore: overall.overallScore,
        performanceLevel: overall.performanceLevel
      });

      return overall;
    } catch (error) {
      this.logger.error('Overall performance score calculation failed', { error });
      throw error;
    }
  }

  async generateBenchmarks(data: ServiceRequestData[]): Promise<Benchmark[]> {
    try {
      this.logger.info('Generating performance benchmarks', { dataCount: data.length });

      const benchmarks: Benchmark[] = [];

      // Overall performance benchmark
      const overallBenchmark = this.createOverallBenchmark(data);
      benchmarks.push(overallBenchmark);

      // Ward performance benchmarks
      const wardBenchmarks = this.createWardBenchmarks(data);
      benchmarks.push(...wardBenchmarks);

      // Service performance benchmarks
      const serviceBenchmarks = this.createServiceBenchmarks(data);
      benchmarks.push(...serviceBenchmarks);

      // Temporal benchmarks
      const temporalBenchmarks = this.createTemporalBenchmarks(data);
      benchmarks.push(...temporalBenchmarks);

      this.logger.info('Performance benchmarks generated', { 
        totalBenchmarks: benchmarks.length,
        benchmarkTypes: [...new Set(benchmarks.map(b => b.type))]
      });

      return benchmarks;
    } catch (error) {
      this.logger.error('Benchmark generation failed', { error });
      throw error;
    }
  }

  async generatePerformanceReport(ward?: string, timeRange?: TimeRange): Promise<PerformanceReport> {
    try {
      this.logger.info('Generating performance report', { ward, timeRange });

      // Get data based on filters
      const data = await this.getServiceRequestData(ward, timeRange);

      // Calculate all scores and metrics
      const [
        overallScore,
        wardScores,
        serviceScores,
        benchmarks,
        challenges,
        opportunities
      ] = await Promise.all([
        this.calculateOverallPerformance(data),
        this.calculateWardScores(data),
        this.calculateServiceScores(data),
        this.generateBenchmarks(data),
        this.identifyChallenges(data),
        this.identifyOpportunities(data)
      ]);

      // Generate recommendations
      const recommendations = this.generatePerformanceRecommendations(
        overallScore,
        wardScores,
        serviceScores,
        challenges,
        opportunities
      );

      const report: PerformanceReport = {
        id: this.generateReportId(),
        generatedAt: new Date(),
        timeRange: timeRange || this.getDefaultTimeRange(),
        ward,
        overallScore,
        wardScores,
        serviceScores,
        benchmarks,
        challenges,
        opportunities,
        recommendations
      };

      // Store report in database
      await this.storePerformanceReport(report);

      this.logger.info('Performance report generated successfully', { 
        reportId: report.id,
        overallScore: report.overallScore.overallScore
      });

      return report;
    } catch (error) {
      this.logger.error('Performance report generation failed', { error });
      throw error;
    }
  }

  async comparePerformance(ward1: string, ward2: string, timeRange?: TimeRange): Promise<PerformanceComparison> {
    try {
      this.logger.info('Comparing ward performance', { ward1, ward2, timeRange });

      // Get data for both wards
      const [ward1Data, ward2Data] = await Promise.all([
        this.getServiceRequestData(ward1, timeRange),
        this.getServiceRequestData(ward2, timeRange)
      ]);

      // Calculate scores for both wards
      const [ward1Score, ward2Score] = await Promise.all([
        this.calculateWardScore(ward1, ward1Data),
        this.calculateWardScore(ward2, ward2Data)
      ]);

      // Calculate comparison metrics
      const comparison = {
        overallScore: {
          ward1: ward1Score.overallScore,
          ward2: ward2Score.overallScore,
          difference: ward1Score.overallScore - ward2Score.overallScore
        },
        serviceDelivery: {
          ward1: ward1Score.serviceDeliveryScore,
          ward2: ward2Score.serviceDeliveryScore,
          difference: ward1Score.serviceDeliveryScore - ward2Score.serviceDeliveryScore
        },
        responseTime: {
          ward1: ward1Score.responseTimeScore,
          ward2: ward2Score.responseTimeScore,
          difference: ward1Score.responseTimeScore - ward2Score.responseTimeScore
        },
        resolutionRate: {
          ward1: ward1Score.resolutionRateScore,
          ward2: ward2Score.resolutionRateScore,
          difference: ward1Score.resolutionRateScore - ward2Score.resolutionRateScore
        },
        satisfaction: {
          ward1: ward1Score.satisfactionScore,
          ward2: ward2Score.satisfactionScore,
          difference: ward1Score.satisfactionScore - ward2Score.satisfactionScore
        }
      };

      // Generate insights
      const insights = this.generateComparisonInsights(comparison, ward1, ward2);

      // Generate recommendations
      const recommendations = this.generateComparisonRecommendations(comparison, ward1, ward2);

      const performanceComparison: PerformanceComparison = {
        ward1,
        ward2,
        timeRange: timeRange || this.getDefaultTimeRange(),
        comparison,
        insights,
        recommendations
      };

      this.logger.info('Ward performance comparison completed', { 
        ward1, 
        ward2, 
        scoreDifference: comparison.overallScore.difference 
      });

      return performanceComparison;
    } catch (error) {
      this.logger.error('Ward performance comparison failed', { error });
      throw error;
    }
  }

  async identifyChallenges(data: ServiceRequestData[]): Promise<Challenge[]> {
    try {
      this.logger.info('Identifying performance challenges', { dataCount: data.length });

      const challenges: Challenge[] = [];

      // Identify high-volume challenges
      const highVolumeChallenges = this.identifyHighVolumeChallenges(data);
      challenges.push(...highVolumeChallenges);

      // Identify slow resolution challenges
      const slowResolutionChallenges = this.identifySlowResolutionChallenges(data);
      challenges.push(...slowResolutionChallenges);

      // Identify recurring issue challenges
      const recurringChallenges = this.identifyRecurringChallenges(data);
      challenges.push(...recurringChallenges);

      // Identify satisfaction challenges
      const satisfactionChallenges = this.identifySatisfactionChallenges(data);
      challenges.push(...satisfactionChallenges);

      // Sort by priority and impact
      challenges.sort((a, b) => {
        const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
        return b.affectedResidents - a.affectedResidents;
      });

      this.logger.info('Performance challenges identified', { 
        totalChallenges: challenges.length,
        urgentChallenges: challenges.filter(c => c.priority === 'urgent').length
      });

      return challenges;
    } catch (error) {
      this.logger.error('Challenge identification failed', { error });
      throw error;
    }
  }

  async identifyOpportunities(data: ServiceRequestData[]): Promise<Opportunity[]> {
    try {
      this.logger.info('Identifying performance opportunities', { dataCount: data.length });

      const opportunities: Opportunity[] = [];

      // Identify efficiency opportunities
      const efficiencyOpportunities = this.identifyEfficiencyOpportunities(data);
      opportunities.push(...efficiencyOpportunities);

      // Identify prevention opportunities
      const preventionOpportunities = this.identifyPreventionOpportunities(data);
      opportunities.push(...preventionOpportunities);

      // Identify optimization opportunities
      const optimizationOpportunities = this.identifyOptimizationOpportunities(data);
      opportunities.push(...optimizationOpportunities);

      // Identify innovation opportunities
      const innovationOpportunities = this.identifyInnovationOpportunities(data);
      opportunities.push(...innovationOpportunities);

      // Sort by potential impact
      opportunities.sort((a, b) => b.expectedImpact - a.expectedImpact);

      this.logger.info('Performance opportunities identified', { 
        totalOpportunities: opportunities.length,
        highImpactOpportunities: opportunities.filter(o => o.expectedImpact > 50).length
      });

      return opportunities;
    } catch (error) {
      this.logger.error('Opportunity identification failed', { error });
      throw error;
    }
  }

  private async calculateWardScore(ward: string, requests: ServiceRequestData[]): Promise<WardScore> {
    // Calculate individual scores
    const serviceDeliveryScore = this.calculateServiceDeliveryScore(requests);
    const responseTimeScore = this.calculateResponseTimeScore(this.calculateAverageResponseTime(requests));
    const resolutionRateScore = this.calculateResolutionRateScore(this.calculateResolutionRate(requests));
    const satisfactionScore = this.calculateSatisfactionScore(this.calculateAverageSatisfaction(requests));

    // Calculate overall score
    const overallScore = 
      serviceDeliveryScore * this.SCORING_WEIGHTS.serviceDelivery +
      responseTimeScore * this.SCORING_WEIGHTS.responseTime +
      resolutionRateScore * this.SCORING_WEIGHTS.resolutionRate +
      satisfactionScore * this.SCORING_WEIGHTS.satisfaction;

    // Calculate trend
    const trend = this.calculatePerformanceTrend(requests);

    // Identify challenges and opportunities
    const challenges = await this.identifyWardChallenges(ward, requests);
    const opportunities = await this.identifyWardOpportunities(ward, requests);

    // Generate benchmark comparison
    const benchmarkComparison = this.generateBenchmarkComparison(overallScore, 'ward');

    return {
      ward,
      overallScore: Math.round(overallScore),
      serviceDeliveryScore: Math.round(serviceDeliveryScore),
      responseTimeScore: Math.round(responseTimeScore),
      resolutionRateScore: Math.round(resolutionRateScore),
      satisfactionScore: Math.round(satisfactionScore),
      trend,
      challenges,
      opportunities,
      benchmarkComparison
    };
  }

  private async calculateServiceScore(serviceType: string, requests: ServiceRequestData[]): Promise<ServiceScore> {
    // Calculate individual scores
    const serviceDeliveryScore = this.calculateServiceDeliveryScore(requests);
    const responseTimeScore = this.calculateResponseTimeScore(this.calculateAverageResponseTime(requests));
    const resolutionRateScore = this.calculateResolutionRateScore(this.calculateResolutionRate(requests));
    const satisfactionScore = this.calculateSatisfactionScore(this.calculateAverageSatisfaction(requests));

    // Calculate overall score
    const overallScore = 
      serviceDeliveryScore * this.SCORING_WEIGHTS.serviceDelivery +
      responseTimeScore * this.SCORING_WEIGHTS.responseTime +
      resolutionRateScore * this.SCORING_WEIGHTS.resolutionRate +
      satisfactionScore * this.SCORING_WEIGHTS.satisfaction;

    // Calculate trend
    const trend = this.calculatePerformanceTrend(requests);

    // Identify challenges and opportunities
    const challenges = await this.identifyServiceChallenges(serviceType, requests);
    const opportunities = await this.identifyServiceOpportunities(serviceType, requests);

    // Generate benchmark comparison
    const benchmarkComparison = this.generateBenchmarkComparison(overallScore, 'service');

    return {
      serviceType,
      overallScore: Math.round(overallScore),
      serviceDeliveryScore: Math.round(serviceDeliveryScore),
      responseTimeScore: Math.round(responseTimeScore),
      resolutionRateScore: Math.round(resolutionRateScore),
      satisfactionScore: Math.round(satisfactionScore),
      trend,
      challenges,
      opportunities,
      benchmarkComparison
    };
  }

  private calculateServiceDeliveryScore(requests: ServiceRequestData[]): number {
    if (requests.length === 0) return 0;

    const totalRequests = requests.length;
    const completedRequests = requests.filter(r => r.status === 'resolved' || r.status === 'closed').length;
    const completionRate = completedRequests / totalRequests;

    // Score based on completion rate
    return Math.min(100, completionRate * 100);
  }

  private calculateResponseTimeScore(averageResponseTime: number): number {
    if (averageResponseTime === 0) return 100;

    // Score based on response time (lower is better)
    if (averageResponseTime <= 2) return 100;
    if (averageResponseTime <= 4) return 80;
    if (averageResponseTime <= 8) return 60;
    if (averageResponseTime <= 24) return 40;
    return 20;
  }

  private calculateResolutionRateScore(resolutionRate: number): number {
    // Score based on resolution rate
    return Math.min(100, resolutionRate * 100);
  }

  private calculateSatisfactionScore(averageSatisfaction: number): number {
    if (averageSatisfaction === 0) return 50; // Default score if no satisfaction data

    // Score based on satisfaction rating (1-5 scale)
    return Math.min(100, (averageSatisfaction / 5) * 100);
  }

  private calculateAverageResponseTime(requests: ServiceRequestData[]): number {
    const requestsWithResponseTime = requests.filter(r => r.resolutionTime > 0);
    if (requestsWithResponseTime.length === 0) return 0;

    const totalTime = requestsWithResponseTime.reduce((sum, r) => sum + r.resolutionTime, 0);
    return totalTime / requestsWithResponseTime.length;
  }

  private calculateAverageResolutionTime(requests: ServiceRequestData[]): number {
    return this.calculateAverageResponseTime(requests);
  }

  private calculateResolutionRate(requests: ServiceRequestData[]): number {
    if (requests.length === 0) return 0;

    const resolvedRequests = requests.filter(r => r.status === 'resolved' || r.status === 'closed').length;
    return resolvedRequests / requests.length;
  }

  private calculateAverageSatisfaction(requests: ServiceRequestData[]): number {
    // Placeholder for satisfaction calculation
    // In a real implementation, this would come from customer feedback data
    return 3.5; // Default average satisfaction
  }

  private calculatePerformanceTrend(requests: ServiceRequestData[]): PerformanceTrend {
    if (requests.length < 10) return 'stable';

    const sortedRequests = requests.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const firstHalf = sortedRequests.slice(0, Math.floor(sortedRequests.length / 2));
    const secondHalf = sortedRequests.slice(Math.floor(sortedRequests.length / 2));

    const firstHalfScore = this.calculateOverallPerformanceScore(firstHalf);
    const secondHalfScore = this.calculateOverallPerformanceScore(secondHalf);

    const improvement = secondHalfScore - firstHalfScore;

    if (improvement > 5) return 'improving';
    if (improvement < -5) return 'declining';
    return 'stable';
  }

  private calculateOverallPerformanceScore(requests: ServiceRequestData[]): number {
    const serviceDeliveryScore = this.calculateServiceDeliveryScore(requests);
    const responseTimeScore = this.calculateResponseTimeScore(this.calculateAverageResponseTime(requests));
    const resolutionRateScore = this.calculateResolutionRateScore(this.calculateResolutionRate(requests));
    const satisfactionScore = this.calculateSatisfactionScore(this.calculateAverageSatisfaction(requests));

    return 
      serviceDeliveryScore * this.SCORING_WEIGHTS.serviceDelivery +
      responseTimeScore * this.SCORING_WEIGHTS.responseTime +
      resolutionRateScore * this.SCORING_WEIGHTS.resolutionRate +
      satisfactionScore * this.SCORING_WEIGHTS.satisfaction;
  }

  private determinePerformanceLevel(score: number): 'excellent' | 'good' | 'average' | 'poor' {
    if (score >= this.BENCHMARK_THRESHOLDS.excellent) return 'excellent';
    if (score >= this.BENCHMARK_THRESHOLDS.good) return 'good';
    if (score >= this.BENCHMARK_THRESHOLDS.average) return 'average';
    return 'poor';
  }

  private generateBenchmarkComparison(score: number, type: string): BenchmarkComparison {
    const level = this.determinePerformanceLevel(score);
    const percentile = this.calculatePercentile(score, type);

    return {
      level,
      percentile,
      comparison: {
        excellent: score >= this.BENCHMARK_THRESHOLDS.excellent,
        good: score >= this.BENCHMARK_THRESHOLDS.good,
        average: score >= this.BENCHMARK_THRESHOLDS.average,
        poor: score < this.BENCHMARK_THRESHOLDS.average
      },
      insights: this.generateBenchmarkInsights(score, level, percentile)
    };
  }

  private calculatePercentile(score: number, type: string): number {
    // Placeholder for percentile calculation
    // In a real implementation, this would compare against historical data
    if (score >= 90) return 95;
    if (score >= 75) return 80;
    if (score >= 60) return 60;
    if (score >= 40) return 40;
    return 20;
  }

  private generateBenchmarkInsights(score: number, level: string, percentile: number): string[] {
    const insights: string[] = [];

    if (level === 'excellent') {
      insights.push('Performance exceeds industry standards');
      insights.push('Consider sharing best practices with other wards');
    } else if (level === 'good') {
      insights.push('Performance is above average');
      insights.push('Focus on maintaining current standards');
    } else if (level === 'average') {
      insights.push('Performance meets basic requirements');
      insights.push('Opportunities for improvement identified');
    } else {
      insights.push('Performance below acceptable standards');
      insights.push('Immediate action required');
    }

    if (percentile >= 80) {
      insights.push(`Performance is in the top ${100 - percentile}%`);
    } else if (percentile <= 20) {
      insights.push(`Performance is in the bottom ${percentile}%`);
    }

    return insights;
  }

  private createOverallBenchmark(data: ServiceRequestData[]): Benchmark {
    const overallScore = this.calculateOverallPerformanceScore(data);
    
    return {
      id: this.generateId(),
      type: 'overall',
      name: 'Overall Performance',
      score: Math.round(overallScore),
      level: this.determinePerformanceLevel(overallScore),
      description: 'Overall municipal service performance',
      metrics: {
        totalRequests: data.length,
        averageResponseTime: this.calculateAverageResponseTime(data),
        resolutionRate: this.calculateResolutionRate(data),
        averageSatisfaction: this.calculateAverageSatisfaction(data)
      },
      calculatedAt: new Date()
    };
  }

  private createWardBenchmarks(data: ServiceRequestData[]): Benchmark[] {
    const wardData = this.groupByWard(data);
    const benchmarks: Benchmark[] = [];

    for (const [ward, requests] of Object.entries(wardData)) {
      const score = this.calculateOverallPerformanceScore(requests);
      
      benchmarks.push({
        id: this.generateId(),
        type: 'ward',
        name: `Ward ${ward} Performance`,
        score: Math.round(score),
        level: this.determinePerformanceLevel(score),
        description: `Performance benchmark for Ward ${ward}`,
        metrics: {
          totalRequests: requests.length,
          averageResponseTime: this.calculateAverageResponseTime(requests),
          resolutionRate: this.calculateResolutionRate(requests),
          averageSatisfaction: this.calculateAverageSatisfaction(requests)
        },
        calculatedAt: new Date()
      });
    }

    return benchmarks;
  }

  private createServiceBenchmarks(data: ServiceRequestData[]): Benchmark[] {
    const serviceData = this.groupByServiceType(data);
    const benchmarks: Benchmark[] = [];

    for (const [serviceType, requests] of Object.entries(serviceData)) {
      const score = this.calculateOverallPerformanceScore(requests);
      
      benchmarks.push({
        id: this.generateId(),
        type: 'service',
        name: `${serviceType} Service Performance`,
        score: Math.round(score),
        level: this.determinePerformanceLevel(score),
        description: `Performance benchmark for ${serviceType} services`,
        metrics: {
          totalRequests: requests.length,
          averageResponseTime: this.calculateAverageResponseTime(requests),
          resolutionRate: this.calculateResolutionRate(requests),
          averageSatisfaction: this.calculateAverageSatisfaction(requests)
        },
        calculatedAt: new Date()
      });
    }

    return benchmarks;
  }

  private createTemporalBenchmarks(data: ServiceRequestData[]): Benchmark[] {
    const benchmarks: Benchmark[] = [];

    // Monthly benchmarks
    const monthlyData = this.groupByMonth(data);
    for (const [month, requests] of Object.entries(monthlyData)) {
      const score = this.calculateOverallPerformanceScore(requests);
      
      benchmarks.push({
        id: this.generateId(),
        type: 'temporal',
        name: `Monthly Performance - ${month}`,
        score: Math.round(score),
        level: this.determinePerformanceLevel(score),
        description: `Performance benchmark for month ${month}`,
        metrics: {
          totalRequests: requests.length,
          averageResponseTime: this.calculateAverageResponseTime(requests),
          resolutionRate: this.calculateResolutionRate(requests),
          averageSatisfaction: this.calculateAverageSatisfaction(requests)
        },
        calculatedAt: new Date()
      });
    }

    return benchmarks;
  }

  private identifyHighVolumeChallenges(data: ServiceRequestData[]): Challenge[] {
    const challenges: Challenge[] = [];
    const serviceData = this.groupByServiceType(data);

    for (const [serviceType, requests] of Object.entries(serviceData)) {
      if (requests.length > 100) { // High volume threshold
        challenges.push({
          type: 'high_volume',
          description: `High volume of ${serviceType} service requests`,
          impact: 'high',
          frequency: requests.length,
          affectedResidents: this.calculateAffectedResidents(requests),
          suggestedActions: [
            'Increase staffing for this service type',
            'Implement automated solutions',
            'Review process efficiency'
          ],
          priority: 'high'
        });
      }
    }

    return challenges;
  }

  private identifySlowResolutionChallenges(data: ServiceRequestData[]): Challenge[] {
    const challenges: Challenge[] = [];
    const serviceData = this.groupByServiceType(data);

    for (const [serviceType, requests] of Object.entries(serviceData)) {
      const averageResolutionTime = this.calculateAverageResponseTime(requests);
      if (averageResolutionTime > 48) { // Slow resolution threshold (48 hours)
        challenges.push({
          type: 'slow_resolution',
          description: `Slow resolution time for ${serviceType} services`,
          impact: 'medium',
          frequency: requests.length,
          affectedResidents: this.calculateAffectedResidents(requests),
          suggestedActions: [
            'Review resolution process',
            'Increase resource allocation',
            'Implement priority queuing'
          ],
          priority: 'medium'
        });
      }
    }

    return challenges;
  }

  private identifyRecurringChallenges(data: ServiceRequestData[]): Challenge[] {
    const challenges: Challenge[] = [];
    const customerData = this.groupByCustomer(data);

    for (const [customerId, requests] of Object.entries(customerData)) {
      if (requests.length > 3) { // Recurring issue threshold
        const serviceTypes = [...new Set(requests.map(r => r.serviceType))];
        challenges.push({
          type: 'recurring_issues',
          description: `Recurring issues for customer ${customerId}`,
          impact: 'medium',
          frequency: requests.length,
          affectedResidents: 1,
          suggestedActions: [
            'Investigate root cause',
            'Implement preventive measures',
            'Assign dedicated case manager'
          ],
          priority: 'medium'
        });
      }
    }

    return challenges;
  }

  private identifySatisfactionChallenges(data: ServiceRequestData[]): Challenge[] {
    const challenges: Challenge[] = [];
    const serviceData = this.groupByServiceType(data);

    for (const [serviceType, requests] of Object.entries(serviceData)) {
      const averageSatisfaction = this.calculateAverageSatisfaction(requests);
      if (averageSatisfaction < 3.0) { // Low satisfaction threshold
        challenges.push({
          type: 'low_satisfaction',
          description: `Low satisfaction with ${serviceType} services`,
          impact: 'high',
          frequency: requests.length,
          affectedResidents: this.calculateAffectedResidents(requests),
          suggestedActions: [
            'Improve service quality',
            'Enhance communication',
            'Implement feedback system'
          ],
          priority: 'high'
        });
      }
    }

    return challenges;
  }

  private identifyEfficiencyOpportunities(data: ServiceRequestData[]): Opportunity[] {
    const opportunities: Opportunity[] = [];
    const serviceData = this.groupByServiceType(data);

    for (const [serviceType, requests] of Object.entries(serviceData)) {
      const averageResolutionTime = this.calculateAverageResponseTime(requests);
      if (averageResolutionTime > 24) { // Efficiency opportunity threshold
        opportunities.push({
          type: 'efficiency',
          description: `Improve efficiency for ${serviceType} services`,
          impact: 'medium',
          feasibility: 'high',
          expectedImprovement: 'Reduce resolution time by 30%',
          implementationEffort: 'medium',
          estimatedCost: 25000,
          timeline: '3-6 months'
        });
      }
    }

    return opportunities;
  }

  private identifyPreventionOpportunities(data: ServiceRequestData[]): Opportunity[] {
    const opportunities: Opportunity[] = [];
    const serviceData = this.groupByServiceType(data);

    for (const [serviceType, requests] of Object.entries(serviceData)) {
      if (requests.length > 50) { // Prevention opportunity threshold
        opportunities.push({
          type: 'prevention',
          description: `Implement preventive measures for ${serviceType}`,
          impact: 'high',
          feasibility: 'medium',
          expectedImprovement: 'Reduce service requests by 40%',
          implementationEffort: 'high',
          estimatedCost: 100000,
          timeline: '6-12 months'
        });
      }
    }

    return opportunities;
  }

  private identifyOptimizationOpportunities(data: ServiceRequestData[]): Opportunity[] {
    const opportunities: Opportunity[] = [];
    const wardData = this.groupByWard(data);

    for (const [ward, requests] of Object.entries(wardData)) {
      const score = this.calculateOverallPerformanceScore(requests);
      if (score < 70) { // Optimization opportunity threshold
        opportunities.push({
          type: 'optimization',
          description: `Optimize service delivery in Ward ${ward}`,
          impact: 'high',
          feasibility: 'high',
          expectedImprovement: 'Improve performance score by 20 points',
          implementationEffort: 'medium',
          estimatedCost: 50000,
          timeline: '4-8 months'
        });
      }
    }

    return opportunities;
  }

  private identifyInnovationOpportunities(data: ServiceRequestData[]): Opportunity[] {
    const opportunities: Opportunity[] = [];
    
    // Identify opportunities for digital transformation
    opportunities.push({
      type: 'innovation',
      description: 'Implement digital service delivery platform',
      impact: 'high',
      feasibility: 'medium',
      expectedImprovement: 'Improve overall efficiency by 50%',
      implementationEffort: 'high',
      estimatedCost: 200000,
      timeline: '12-18 months'
    });

    return opportunities;
  }

  private async identifyWardChallenges(ward: string, requests: ServiceRequestData[]): Promise<Challenge[]> {
    return this.identifyChallenges(requests);
  }

  private async identifyWardOpportunities(ward: string, requests: ServiceRequestData[]): Promise<Opportunity[]> {
    return this.identifyOpportunities(requests);
  }

  private async identifyServiceChallenges(serviceType: string, requests: ServiceRequestData[]): Promise<Challenge[]> {
    return this.identifyChallenges(requests);
  }

  private async identifyServiceOpportunities(serviceType: string, requests: ServiceRequestData[]): Promise<Opportunity[]> {
    return this.identifyOpportunities(requests);
  }

  private generatePerformanceRecommendations(
    overallScore: OverallScore,
    wardScores: WardScore[],
    serviceScores: ServiceScore[],
    challenges: Challenge[],
    opportunities: Opportunity[]
  ): PerformanceRecommendation[] {
    const recommendations: PerformanceRecommendation[] = [];

    // Overall performance recommendations
    if (overallScore.overallScore < 70) {
      recommendations.push({
        type: 'improvement',
        priority: 'high',
        title: 'Improve Overall Performance',
        description: 'Focus on key performance areas to achieve target scores',
        expectedImprovement: 'Increase overall score by 15-20 points',
        implementationEffort: 'high',
        estimatedCost: 150000,
        timeline: '6-12 months',
        successMetrics: ['Overall score > 80', 'Resolution rate > 90%', 'Satisfaction > 4.0']
      });
    }

    // Ward-specific recommendations
    const lowPerformingWards = wardScores.filter(ws => ws.overallScore < 60);
    for (const ward of lowPerformingWards) {
      recommendations.push({
        type: 'improvement',
        priority: 'high',
        title: `Improve Ward ${ward.ward} Performance`,
        description: `Address specific challenges in Ward ${ward.ward}`,
        targetWard: ward.ward,
        expectedImprovement: 'Increase ward score by 20 points',
        implementationEffort: 'medium',
        estimatedCost: 75000,
        timeline: '4-6 months',
        successMetrics: [`Ward ${ward.ward} score > 70`, 'Response time < 24 hours']
      });
    }

    // Service-specific recommendations
    const lowPerformingServices = serviceScores.filter(ss => ss.overallScore < 60);
    for (const service of lowPerformingServices) {
      recommendations.push({
        type: 'optimization',
        priority: 'medium',
        title: `Optimize ${service.serviceType} Services`,
        description: `Improve efficiency and quality of ${service.serviceType} services`,
        targetService: service.serviceType,
        expectedImprovement: 'Increase service score by 15 points',
        implementationEffort: 'medium',
        estimatedCost: 50000,
        timeline: '3-6 months',
        successMetrics: [`${service.serviceType} score > 75`, 'Resolution time < 48 hours']
      });
    }

    return recommendations;
  }

  private generateComparisonInsights(comparison: any, ward1: string, ward2: string): string[] {
    const insights: string[] = [];

    if (comparison.overallScore.difference > 10) {
      insights.push(`${ward1} significantly outperforms ${ward2} overall`);
    } else if (comparison.overallScore.difference < -10) {
      insights.push(`${ward2} significantly outperforms ${ward1} overall`);
    } else {
      insights.push(`${ward1} and ${ward2} have similar overall performance`);
    }

    if (comparison.responseTime.difference > 5) {
      insights.push(`${ward1} has faster response times than ${ward2}`);
    } else if (comparison.responseTime.difference < -5) {
      insights.push(`${ward2} has faster response times than ${ward1}`);
    }

    if (comparison.resolutionRate.difference > 0.1) {
      insights.push(`${ward1} has higher resolution rates than ${ward2}`);
    } else if (comparison.resolutionRate.difference < -0.1) {
      insights.push(`${ward2} has higher resolution rates than ${ward1}`);
    }

    return insights;
  }

  private generateComparisonRecommendations(comparison: any, ward1: string, ward2: string): string[] {
    const recommendations: string[] = [];

    if (comparison.overallScore.difference > 10) {
      recommendations.push(`Share best practices from ${ward1} with ${ward2}`);
      recommendations.push(`Investigate what makes ${ward1} more successful`);
    } else if (comparison.overallScore.difference < -10) {
      recommendations.push(`Share best practices from ${ward2} with ${ward1}`);
      recommendations.push(`Investigate what makes ${ward2} more successful`);
    }

    if (comparison.responseTime.difference > 5) {
      recommendations.push(`Implement ${ward1}'s response time strategies in ${ward2}`);
    } else if (comparison.responseTime.difference < -5) {
      recommendations.push(`Implement ${ward2}'s response time strategies in ${ward1}`);
    }

    return recommendations;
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

  private groupByServiceType(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const serviceType = request.serviceType || 'Unknown';
      if (!groups[serviceType]) groups[serviceType] = [];
      groups[serviceType].push(request);
      return groups;
    }, {} as Record<string, ServiceRequestData[]>);
  }

  private groupByCustomer(data: ServiceRequestData[]): Record<string, ServiceRequestData[]> {
    return data.reduce((groups, request) => {
      const customerId = request.customerId || 'Unknown';
      if (!groups[customerId]) groups[customerId] = [];
      groups[customerId].push(request);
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

  private calculateAffectedResidents(requests: ServiceRequestData[]): number {
    const uniqueCustomers = new Set(requests.map(r => r.customerId));
    return uniqueCustomers.size;
  }

  private async getServiceRequestData(ward?: string, timeRange?: TimeRange): Promise<ServiceRequestData[]> {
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
        latitude: 0,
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
      recurrenceCount: 0
    }));
  }

  private getDefaultTimeRange(): TimeRange {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 6);
    
    return { startDate, endDate };
  }

  private async storePerformanceReport(report: PerformanceReport): Promise<void> {
    await this.prisma.performanceReport.create({
      data: {
        id: report.id,
        generatedAt: report.generatedAt,
        timeRange: report.timeRange,
        ward: report.ward,
        overallScore: report.overallScore,
        wardScores: report.wardScores,
        serviceScores: report.serviceScores,
        benchmarks: report.benchmarks,
        challenges: report.challenges,
        opportunities: report.opportunities,
        recommendations: report.recommendations,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  }

  private generateReportId(): string {
    return `perf_report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateId(): string {
    return `perf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

