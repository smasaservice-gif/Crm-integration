interface WardBoundary {
  id: string;
  name: string;
  officialName: string;
  coordinates: [number, number][];
  properties: {
    complaintCount: number;
    resolutionRate: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    population: number;
    areaSize: number;
    demographics: {
      income: 'low' | 'medium' | 'high';
      ageDistribution: 'young' | 'mixed' | 'elderly';
      housingType: 'residential' | 'commercial' | 'mixed';
    };
  };
}

interface Hotspot {
  id: string;
  type: 'geographic' | 'service' | 'temporal';
  severity: 'low' | 'medium' | 'high' | 'critical';
  coordinates: [number, number];
  radius: number;
  description: string;
  complaintCount: number;
  categories: string[];
  trend: 'increasing' | 'decreasing' | 'stable';
  lastUpdated: string;
}

interface SpatialAnalysis {
  hotspots: Hotspot[];
  clusters: Array<{
    id: string;
    center: [number, number];
    radius: number;
    density: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    affectedWards: string[];
  }>;
  correlations: Array<{
    factor1: string;
    factor2: string;
    correlation: number;
    significance: 'weak' | 'moderate' | 'strong';
  }>;
}

interface WardIntelligence {
  wardId: string;
  riskScore: number;
  performanceMetrics: {
    avgResponseTime: number;
    resolutionRate: number;
    qualityScore: number;
    citizenSatisfaction: number;
  };
  challenges: Array<{
    category: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    impact: number;
    mitigation: string[];
  }>;
  opportunities: Array<{
    category: string;
    potential: 'low' | 'medium' | 'high';
    description: string;
    roi: number;
    implementation: string[];
  }>;
}

class WardIntelligenceService {
  // Analyze uploaded complaint data for hotspot patterns
  analyzeHotspots(data: any[]): SpatialAnalysis {
    const hotspots: Hotspot[] = [];
    const clusters: any[] = [];
    const correlations: any[] = [];

    // Group data by geographic location for hotspot detection
    const locationGroups = this.groupByLocation(data);
    
    // Identify high-density complaint areas
    Object.entries(locationGroups).forEach(([location, complaints]: [string, any[]]) => {
      if (complaints.length >= 5) { // Threshold for hotspot
        const severity = this.calculateSeverity(complaints.length);
        const avgCoord = this.calculateCentroid(complaints.map(c => c.coordinates));
        
        hotspots.push({
          id: `hotspot-${location.toLowerCase().replace(/\s+/g, '-')}`,
          type: 'geographic',
          severity,
          coordinates: avgCoord,
          radius: this.calculateRadius(complaints.length),
          description: `${location} complaint cluster`,
          complaintCount: complaints.length,
          categories: [...new Set(complaints.map(c => c.category))],
          trend: this.calculateTrend(complaints.map(c => new Date(c.date))),
          lastUpdated: new Date().toISOString()
        });
      }
    });

    // Analyze seasonal and temporal patterns
    const temporalPatterns = this.analyzeTemporalPatterns(data);
    temporalPatterns.forEach(pattern => {
      hotspots.push({
        id: `temporal-${pattern.period}`,
        type: 'temporal',
        severity: pattern.severity,
        coordinates: [0, 0], // Global temporal hotspot
        radius: 0,
        description: pattern.description,
        complaintCount: pattern.count,
        categories: pattern.categories,
        trend: pattern.trend,
        lastUpdated: new Date().toISOString()
      });
    });

    return {
      hotspots,
      clusters,
      correlations
    };
  }

  // Calculate ward risk scores based on complaint patterns
  calculateWardRisk(wardData: any[], demographics: any): WardIntelligence {
    const baseMetrics = this.calculateBaseMetrics(wardData);
    const riskFactors = this.identifyRiskFactors(wardData, demographics);
    const score = this.computeRiskScore(baseMetrics, riskFactors);
    
    return {
      wardId: wardData[0]?.wardId || 'unknown',
      riskScore: score,
      performanceMetrics: baseMetrics,
      challenges: this.identifyChallenges(wardData, score),
      opportunities: this.identifyOpportunities(wardData, demographics, score)
    };
  }

  // Generate ward-specific insights and recommendations
  generateWardInsights(intelligence: WardIntelligence, wardBoundaries: WardBoundary[]): any {
    const ward = wardBoundaries.find(w => w.id === intelligence.wardId);
    if (!ward) return null;

    return {
      wardName: ward.name,
      summary: this.generateSummary(intelligence),
      priorityActions: this.getPriorityActions(intelligence),
      resourceAllocation: this.recommendResourceAllocation(intelligence),
      interventionStrategies: this.suggestInterventions(intelligence, ward.properties),
      successMetrics: this.defineSuccessMetrics(intelligence)
    };
  }

  // Private helper methods
  private groupByLocation(data: any[]): Record<string, any[]> {
    const groups: Record<string, any[]> = {};
    
    data.forEach(record => {
      const location = record.areaOfficialName || record.ward || 'Unknown';
      if (!groups[location]) {
        groups[location] = [];
      }
      groups[location].push(record);
    });
    
    return groups;
  }

  private calculateSeverity(complaintCount: number): 'low' | 'medium' | 'high' | 'critical' {
    if (complaintCount >= 50) return 'critical';
    if (complaintCount >= 25) return 'high';
    if (complaintCount >= 10) return 'medium';
    return 'low';
  }

  private calculateCentroid(coordinates: [number, number][]): [number, number] {
    if (!coordinates.length) return [0, 0];
    
    const centerLat = coordinates.reduce((sum, coord) => sum + coord[0], 0) / coordinates.length;
    const centerLng = coordinates.reduce((sum, coord) => sum + coord[1], 0) / coordinates.length;
    
    return [centerLat, centerLng];
  }

  private calculateRadius(complaintCount: number): number {
    // Radius based on complaint density (meters)
    return Math.min(100 + (complaintCount * 10), 1000);
  }

  private calculateTrend(dates: Date[]): 'increasing' | 'decreasing' | 'stable' {
    if (dates.length < 2) return 'stable';
    
    const sorted = dates.sort((a, b) => a.getTime() - b.getTime());
    const recent = sorted.slice(-dates.length * 0.3);
    const earlier = sorted.slice(0, dates.length * 0.3);
    
    const recentAvg = recent.length;
    const earlierAvg = earlier.length;
    
    const change = (recentAvg - earlierAvg) / earlierAvg;
    
    if (change > 0.2) return 'increasing';
    if (change < -0.2) return 'decreasing';
    return 'stable';
  }

  private analyzeTemporalPatterns(data: any[]): any[] {
    const patterns: any[] = [];
    
    // Group by time periods (hour, day, month)
    const hourlyGroups = this.groupByTime(data, 'hour');
    const dailyGroups = this.groupByTime(data, 'day');
    const monthlyGroups = this.groupByTime(data, 'month');
    
    // Find peak periods
    Object.entries(hourlyGroups).forEach(([hour, complaints]: [string, any[]]) => {
      if (complaints.length >= 10) {
        patterns.push({
          period: `Hour ${hour}`,
          severity: this.calculateSeverity(complaints.length),
          description: `High complaint activity during hour ${hour}`,
          count: complaints.length,
          categories: [...new Set(complaints.map(c => c.category))],
          trend: 'stable'
        });
      }
    });
    
    return patterns;
  }

  private groupByTime(data: any[], interval: 'hour' | 'day' | 'month'): Record<string, any[]> {
    const groups: Record<string, any[]> = {};
    
    data.forEach(record => {
      const date = new Date(record.date || record.createdAt);
      let key: string;
      
      switch (interval) {
        case 'hour':
          key = date.getHours().toString();
          break;
        case 'day':
          key = date.toISOString().split('T')[0];
          break;
        case 'month':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
      }
      
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(record);
    });
    
    return groups;
  }

  private calculateBaseMetrics(data: any[]): any {
    if (!data.length) {
      return {
        avgResponseTime: 0,
        resolutionRate: 0,
        qualityScore: 0,
        citizenSatisfaction: 0
      };
    }

    const resolved = data.filter(d => d.status === 'Closed');
    const avgResolutionTime = resolved.length ? 
      resolved.reduce((sum, r) => sum + (this.getResolutionTime(r)), 0) / resolved.length : 0;
    
    return {
      avgResponseTime: avgResolutionTime,
      resolutionRate: (resolved.length / data.length) * 100,
      qualityScore: this.calculateQualityScore(data),
      citizenSatisfaction: this.calculateSatisfactionScore(data)
    };
  }

  private getResolutionTime(record: any): number {
    const start = new Date(record.createdAt || record.reportedDate);
    const end = new Date(record.closedAt || record.dateClosed);
    return (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24); // days
  }

  private calculateQualityScore(data: any[]): number {
    // Simplified quality score based on completeness
    const fields = ['description', 'category', 'priority', 'department'];
    let totalScore = 0;
    
    data.forEach(record => {
      const completeness = fields.filter(field => record[field] && record[field].trim()).length / fields.length;
      totalScore += completeness;
    });
    
    return (totalScore / data.length) * 100;
  }

  private calculateSatisfactionScore(data: any[]): number {
    // Mock satisfaction calculation based on resolution time and status
    const avgResolutionTime = data.filter(d => d.status === 'Closed')
      .reduce((sum, r) => sum + this.getResolutionTime(r), 0) / data.filter(d => d.status === 'Closed').length || 0;
    
    // Higher satisfaction for quicker resolutions
    return Math.max(0, Math.min(100, 100 - (avgResolutionTime * 5)));
  }

  private identifyRiskFactors(data: any[], demographics: any): any[] {
    const factors = [];
    
    // High complaint volume
    if (data.length > 50) {
      factors.push({
        type: 'volume',
        severity: 'high',
        impact: 'Administrative overload'
      });
    }
    
    // Infrastructure concerns
    const infrastructureComplaints = data.filter(d => 
      d.category === 'Infrastructure' || d.insightType?.includes('Infrastructure')
    );
    if (infrastructureComplaints.length / data.length > 0.3) {
      factors.push({
        type: 'infrastructure',
        severity: 'high',
        impact: 'Public safety risk'
      });
    }
    
    // Environmental issues
    const envComplaints = data.filter(d => 
      d.category === 'Environment' || d.insightType?.includes('Environment')
    );
    if (envComplaints.length / data.length > 0.2) {
      factors.push({
        type: 'environment',
        severity: 'medium',
        impact: 'Health concerns'
      });
    }
    
    return factors;
  }

  private computeRiskScore(baseMetrics: any, riskFactors: any[]): number {
    let score = 0;
    
    // Base score from metrics (0-50 points)
    score += (100 - baseMetrics.resolutionRate) * 0.3;
    score += baseMetrics.avgResponseTime * 2;
    score += (100 - baseMetrics.qualityScore) * 0.2;
    score += (100 - baseMetrics.citizenSatisfaction) * 0.2;
    
    // Risk factors (0-50 points)
    riskFactors.forEach(factor => {
      switch (factor.type) {
        case 'volume':
          score += 15;
          break;
        case 'infrastructure':
          score += 20;
          break;
        case 'environment':
          score += 10;
          break;
      }
    });
    
    return Math.min(Math.max(score, 0), 100);
  }

  private identifyChallenges(data: any[], riskScore: number): any[] {
    const challenges = [];
    
    if (riskScore > 70) {
      challenges.push({
        category: 'Capacity',
        priority: 'critical',
        description: 'Overwhelmed complaint management system',
        impact: 8.5,
        mitigation: ['Increase staffing', 'Automate routine tasks', 'Improve response protocols']
      });
    }
    
    if (riskScore > 60) {
      challenges.push({
        category: 'Infrastructure',
        priority: 'high',
        description: 'Deteriorating infrastructure requiring attention',
        impact: 7.2,
        mitigation: ['Infrastructure audit', 'Preventive maintenance', 'Proactive replacement']
      });
    }
    
    const urgentComplaints = data.filter(d => d.priority === 'High' || d.priority === 'Critical');
    if (urgentComplaints.length / data.length > 0.2) {
      challenges.push({
        category: 'Emergency Response',
        priority: 'high',
        description: 'High volume of urgent complaints',
        impact: 6.8,
        mitigation: ['24/7 response team', 'Emergency protocols', 'Escalation procedures']
      });
    }
    
    return challenges;
  }

  private identifyOpportunities(data: any[], demographics: any, riskScore: number): any[] {
    const opportunities = [];
    
    if (demographics.ageDistribution === 'young' && riskScore < 50) {
      opportunities.push({
        category: 'Digital Engagement',
        potential: 'high',
        description: 'High tech-savvy population for digital citizen services',
        roi: 85,
        implementation: ['Mobile app', 'Digital surveys', 'Online tracking']
      });
    }
    
    if (demographics.income === 'high' && riskScore < 60) {
      opportunities.push({
        category: 'Public-Private Partnerships',
        potential: 'medium',
        description: 'Engage affluent residents in community improvement',
        roi: 70,
        implementation: ['Corporate sponsorships', 'Volunteer programs', 'Crowdfunding']
      });
    }
    
    const communityComplaints = data.filter(d => 
      d.category === 'Community' || d.insightType?.includes('Community')
    );
    if (communityComplaints.length / data.length > 0.3) {
      opportunities.push({
        category: 'Community Engagement',
        potential: 'high',
        description: 'Strong community involvement indicates engagement potential',
        roi: 90,
        implementation: ['Community forums', 'Citizen committees', 'Town hall meetings']
      });
    }
    
    return opportunities;
  }

  private generateSummary(intelligence: WardIntelligence): string {
    if (intelligence.riskScore > 80) {
      return `${intelligence.wardId} faces critical challenges requiring immediate intervention. High complaint volumes and infrastructure concerns dominate the risk profile.`;
    } else if (intelligence.riskScore > 60) {
      return `${intelligence.wardId} shows elevated risk levels with specific challenges that need attention. Performance metrics indicate room for improvement.`;
    } else if (intelligence.riskScore > 40) {
      return `${intelligence.wardId} operates at moderate risk with some challenges but strong foundation for improvement.`;
    } else {
      return `${intelligence.wardId} demonstrates low risk levels with strong performance across metrics. Opportunities for enhancement exist.`;
    }
  }

  private getPriorityActions(intelligence: WardIntelligence): any[] {
    const actions = [];
    
    intelligence.challenges
      .filter(c => c.priority === 'critical')
      .forEach(challenge => {
        actions.push({
          action: `Address ${challenge.category} challenges`,
          timeframe: '30 days',
          resources: 'High',
          impact: challenge.impact
        });
      });
    
    intelligence.opportunities
      .filter(o => o.potential === 'high')
      .forEach(opportunity => {
        actions.push({
          action: `Implement ${opportunity.category} initiatives`,
          timeframe: '90 days',
          resources: 'Medium',
          impact: opportunity.roi / 100
        });
      });
    
    return actions.slice(0, 5); // Top 5 actions
  }

  private recommendResourceAllocation(intelligence: any): any {
    const allocation = {
      humanResources: 0,
      infrastructure: 0,
      technology: 0,
      community: 0
    };
    
    // Allocate based on challenges and opportunities
    intelligence.challenges.forEach((challenge: any) => {
      switch (challenge.category) {
        case 'Capacity':
          allocation.humanResources += challenge.impact * 10;
          break;
        case 'Infrastructure':
          allocation.infrastructure += challenge.impact * 15;
          break;
        case 'Emergency Response':
          allocation.technology += challenge.impact * 8;
          break;
      }
    });
    
    intelligence.opportunities.forEach((opportunity: any) => {
      switch (opportunity.category) {
        case 'Digital Engagement':
          allocation.technology += opportunity.roi * 0.5;
          break;
        case 'Community Engagement':
          allocation.community += opportunity.roi * 0.3;
          break;
        case 'Public-Private Partnerships':
          allocation.community += opportunity.roi * 0.4;
          break;
      }
    });
    
    // Normalize percentages
    const total = Object.values(allocation).reduce((sum, val) => sum + val, 0);
    if (total > 0) {
      Object.keys(allocation).forEach(key => {
        allocation[key] = Math.round((allocation[key] / total) * 100);
      });
    }
    
    return allocation;
  }

  private suggestInterventions(intelligence: any, wardProperties: any): any {
    return {
      immediate: intelligence.challenges
        .filter((c: any) => c.priority === 'critical')
        .map((c: any) => c.mitigation[0])
        .slice(0, 3),
      
      shortTerm: intelligence.challenges
        .filter((c: any) => c.priority === 'high')
        .flatMap((c: any) => c.mitigation)
        }.slice(0, 5),
      
      longTerm: intelligence.opportunities
        .filter((o: any) => o.potential === 'high')
        .flatMap((o: any) => o.implementation)
        .slice(0, 3)
    };
  }

  private defineSuccessMetrics(intelligence: WardIntelligence): any {
    return {
      resolutionRate: { target: 90, current: intelligence.performanceMetrics.resolutionRate },
      responseTime: { target: 7, current: intelligence.performanceMetrics.avgResponseTime },
      satisfaction: { target: 80, current: intelligence.performanceMetrics.citizenSatisfaction },
      riskReduction: { target: 20, current: intelligence.riskScore }
    };
  }
}

export default WardIntelligenceService;
