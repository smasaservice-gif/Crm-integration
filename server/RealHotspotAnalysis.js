/**
 * Real Hotspot Analysis Service
 * Analyzes actual complaint data to identify hotspots and campaign opportunities
 */

class RealHotspotAnalysisService {
  constructor() {
    this.thresholds = {
      geographic: { minComplaints: 5, radiusKm: 2 },
      temporal: { peakThreshold: 1.5, seasonalThreshold: 1.3 },
      service: { departmentThreshold: 20, categoryThreshold: 15 }
    };
  }

  /**
   * Analyze geographic hotspots based on ward coordinates and complaint density
   */
  analyzeGeographicHotspots(data) {
    const wardPerformance = {};
    
    // Group complaints by ward
    data.forEach(record => {
      const ward = `Ward ${record['Ward No']}`;
      const category = record['Call Category'];
      const status = record['Call Status'];
      
      if (!wardPerformance[ward]) {
        wardPerformance[ward] = {
          totalComplaints: 0,
          openComplaints: 0,
          categories: {},
          coordinates: {
            lat: record['Latitude'],
            lng: record['Longitute'] // Note: typo in original data
          },
          departments: {},
          avgResolutionTime: [],
          slaViolations: 0,
          hotspotScore: 0
        };
      }
      
      wardPerformance[ward].totalComplaints++;
      
      if (status === 'Open') {
        wardPerformance[ward].openComplaints++;
      }
      
      // Track categories
      if (!wardPerformance[ward].categories[category]) {
        wardPerformance[ward].categories[category] = 0;
      }
      wardPerformance[ward].categories[category]++;
      
      // Track departments
      const dept = record['Department name'];
      if (!wardPerformance[ward].departments[dept]) {
        wardPerformance[ward].departments[dept] = 0;
      }
      wardPerformance[ward].departments[dept]++;
      
      // Track resolution time
      if (record['Resolution Hours'] && !isNaN(record['Resolution Hours'])) {
        wardPerformance[ward].avgResolutionTime.push(record['Resolution Hours']);
        
        // Track SLA violations (48-hour SLA)
        if (record['Resolution Hours'] > 48) {
          wardPerformance[ward].slaViolations++;
        }
      }
    });
    
    // Calculate hotspot scores and identify hotspots
    const hotspots = [];
    const wardEntries = Object.entries(wardPerformance);
    
    wardEntries.forEach(([ward, stats]) => {
      // Calculate hotspot score based on multiple factors
      const complaintDensity = stats.totalComplaints;
      const openRatio = stats.openComplaints / stats.totalComplaints;
      const avgResolution = stats.avgResolutionTime.length > 0 
        ? stats.avgResolutionTime.reduce((sum, t) => sum + t, 0) / stats.avgResolutionTime.length 
        : 0;
      const slaViolationRate = stats.slaViolations / stats.avgResolutionTime.length || 0;
      
      // Hotspot scoring algorithm
      let hotspotScore = 0;
      hotspotScore += complaintDensity * 0.3; // Base complaint volume
      hotspotScore += openRatio * 100 * 0.2; // Open complaint ratio
      hotspotScore += avgResolution * 0.3; // Resolution time impact
      hotspotScore += slaViolationRate * 50 * 0.2; // SLA violation impact
      
      stats.hotspotScore = hotspotScore;
      
      // Determine severity level
      let severity = 'low';
      if (hotspotScore > 60) severity = 'critical';
      else if (hotspotScore > 40) severity = 'high';
      else if (hotspotScore > 25) severity = 'medium';
      
      // Identify hotspots
      if (complaintDensity >= this.thresholds.geographic.minComplaints) {
        const topCategory = Object.entries(stats.categories)
          .sort(([,a], [,b]) => b - a)[0];
        
        const topDepartment = Object.entries(stats.departments)
          .sort(([,a], [,b]) => b - a)[0];
        
        hotspots.push({
          id: `geo-${ward.toLowerCase().replace(' ', '-')}`,
          type: 'geographic',
          title: `${ward} Service Issues`,
          severity: severity,
          severityScore: hotspotScore,
          areas: [ward],
          complaintCount: complaintDensity,
          openComplaints: stats.openComplaints,
          categories: Object.keys(stats.categories),
          topCategory: topCategory ? topCategory[0] : 'Unknown',
          topDepartment: topDepartment ? topDepartment[0] : 'Unknown',
          avgResolutionHours: avgResolution,
          slaViolationRate: slaViolationRate,
          trend: this.calculateTrend(wardEntries, ward),
          coordinates: stats.coordinates,
          attributes: {
            geographic: {
              ward: ward,
              coordinates: stats.coordinates,
              complaintDensity: complaintDensity,
              openRatio: openRatio
            },
            service: {
              serviceType: topCategory ? topCategory[0] : 'Unknown',
              category: topCategory ? topCategory[0] : 'Unknown',
              resolutionTime: avgResolution,
              slaMet: slaViolationRate < 0.2
            }
          },
          lastUpdated: new Date().toISOString(),
          campaignPriority: hotspotScore > 40 ? 'high' : hotspotScore > 25 ? 'medium' : 'low'
        });
      }
    });
    
    return {
      wardPerformance,
      geographicHotspots: hotspots.sort((a, b) => b.severityScore - a.severityScore),
      totalHotspots: hotspots.length,
      criticalHotspots: hotspots.filter(h => h.severity === 'critical').length,
      highHotspots: hotspots.filter(h => h.severity === 'high').length
    };
  }
  
  /**
   * Analyze temporal patterns in complaint data
   */
  analyzeTemporalHotspots(data) {
    const temporalPatterns = {
      daily: {},  // Day of week patterns
      monthly: {}, // Month patterns
      seasonal: {}, // Seasonal trends
      hourly: {}   // Hour patterns
    };
    
    data.forEach(record => {
      const reportedDate = new Date(record['Reported date (date complaint was logged)']);
      if (isNaN(reportedDate.getTime())) return;
      
      const dayOfWeek = reportedDate.getDay();
      const month = reportedDate.getMonth();
      const hour = reportedDate.getHours();
      
      // Daily patterns
      if (!temporalPatterns.daily[dayOfWeek]) {
        temporalPatterns.daily[dayOfWeek] = {
          count: 0,
          categories: {},
          departments: {}
        };
      }
      temporalPatterns.daily[dayOfWeek].count++;
      
      // Monthly patterns
      if (!temporalPatterns.monthly[month]) {
        temporalPatterns.monthly[month] = {
          count: 0,
          categories: {},
          departments: {}
        };
      }
      temporalPatterns.monthly[month].count++;
      
      // Hourly patterns (if we had time data)
      if (!temporalPatterns.hourly[hour]) {
        temporalPatterns.hourly[hour] = { count: 0 };
      }
      temporalPatterns.hourly[hour].count++;
      
      // Track categories and departments for each pattern
      const category = record['Call Category'];
      const department = record['Department name'];
      
      if (!temporalPatterns.daily[dayOfWeek].categories[category]) {
        temporalPatterns.daily[dayOfWeek].categories[category] = 0;
      }
      temporalPatterns.daily[dayOfWeek].categories[category]++;
      
      if (!temporalPatterns.monthly[month].categories[category]) {
        temporalPatterns.monthly[month].categories[category] = 0;
      }
      temporalPatterns.monthly[month].categories[category]++;
    });
    
    // Identify temporal hotspots
    const temporalHotspots = [];
    
    // Daily hotspots
    const dailyAverages = Object.values(temporalPatterns.daily)
      .reduce((sum, day) => sum + day.count, 0) / 7;
    
    Object.entries(temporalPatterns.daily).forEach(([dayOfWeek, stats]) => {
      if (stats.count > dailyAverages * this.thresholds.temporal.peakThreshold) {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        
        temporalHotspots.push({
          id: `temporal-daily-${dayOfWeek}`,
          type: 'temporal',
          title: `${dayNames[dayOfWeek]} Peak Complaints`,
          severity: stats.count > dailyAverages * 2 ? 'high' : 'medium',
          severityScore: (stats.count / dailyAverages),
          peakPeriod: dayNames[dayOfWeek],
          complaintCount: stats.count,
          averageReference: dailyAverages,
          excessCount: stats.count - dailyAverages,
          categories: Object.keys(stats.categories),
          trend: 'stable', // Would need historical data to calculate
          attributes: {
            temporal: {
              season: dayNames[dayOfWeek],
              peakPeriods: [dayNames[dayOfWeek]],
              patterns: {
                days: dayNames[dayOfWeek],
                count: stats.count,
                average: dailyAverages,
                categories: stats.categories
              }
            }
          },
          lastUpdated: new Date().toISOString(),
          campaignPriority: stats.count > dailyAverages * 2 ? 'high' : 'medium'
        });
      }
    });
    
    // Monthly hotspots
    const monthlyAverages = Object.values(temporalPatterns.monthly)
      .reduce((sum, month) => sum + month.count, 0) / 12;
    
    Object.entries(temporalPatterns.monthly).forEach(([month, stats]) => {
      if (stats.count > monthlyAverages * this.thresholds.temporal.seasonalThreshold) {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
        const seasonMonths = {
          'Spring': [8, 9, 10], // September, October, November
          'Summer': [11, 0, 1], // December, January, February  
          'Autumn': [2, 3, 4],  // March, April, May
          'Winter': [5, 6, 7]   // June, July, August
        };
        
        let season = 'Unknown';
        Object.entries(seasonMonths).forEach(([seasonName, months]) => {
          if (months.includes(parseInt(month))) {
            season = seasonName;
          }
        });
        
        temporalHotspots.push({
          id: `temporal-monthly-${month}`,
          type: 'temporal',
          title: `${monthNames[month]} Seasonal Peak`,
          severity: stats.count > monthlyAverages * 2 ? 'high' : 'medium',
          severityScore: (stats.count / monthlyAverages),
          peakPeriod: monthNames[month],
          season: season,
          complaintCount: stats.count,
          averageReference: monthlyAverages,
          excessCount: stats.count - monthlyAverages,
          categories: Object.keys(stats.categories),
          trend: 'seasonal',
          attributes: {
            temporal: {
              season: season,
              peakPeriods: [monthNames[month]],
              patterns: {
                month: monthNames[month],
                season: season,
                count: stats.count,
                average: monthlyAverages,
                categories: stats.categories
              }
            }
          },
          lastUpdated: new Date().toISOString(),
          campaignPriority: stats.count > monthlyAverages * 2 ? 'high' : 'medium'
        });
      }
    });
    
    return {
      temporalPatterns,
      temporalHotspots: temporalHotspots.sort((a, b) => b.severityScore - a.severityScore),
      totalTemporalHotspots: temporalHotspots.length,
      peakDays: temporalHotspots.filter(h => h.attributes.temporal.season !== 'Unknown').length,
      seasonalTrends: temporalHotspots.filter(h => h.trend === 'seasonal').length
    };
  }
  
  /**
   * Analyze service-specific hotspots based on department and category performance
   */
  analyzeServiceHotspots(data) {
    const departmentStats = {};
    const categoryStats = {};
    
    data.forEach(record => {
      const department = record['Department name'];
      const category = record['Call Category'];
      const status = record['Call Status'];
      const resolutionHours = record['Resolution Hours'];
      
      // Department analysis
      if (!departmentStats[department]) {
        departmentStats[department] = {
          totalComplaints: 0,
          openComplaints: 0,
          categories: {},
          avgResolutionTime: [],
          slaViolations: 0,
          wards: {}
        };
      }
      
      departmentStats[department].totalComplaints++;
      if (status === 'Open') {
        departmentStats[department].openComplaints++;
      }
      
      if (!departmentStats[department].categories[category]) {
        departmentStats[department].categories[category] = 0;
      }
      departmentStats[department].categories[category]++;
      
      // Track resolution performance
      if (resolutionHours && !isNaN(resolutionHours)) {
        departmentStats[department].avgResolutionTime.push(resolutionHours);
        if (resolutionHours > 48) {
          departmentStats[department].slaViolations++;
        }
      }
      
      // Track ward performance
      const ward = `Ward ${record['Ward No']}`;
      if (!departmentStats[department].wards) {
        departmentStats[department].wards = {};
      }
      if (!departmentStats[department].wards[ward]) {
        departmentStats[department].wards[ward] = 0;
      }
      departmentStats[department].wards[ward]++;
      
      // Category analysis
      if (!categoryStats[category]) {
        categoryStats[category] = {
          totalComplaints: 0,
          openComplaints: 0,
          departments: {},
          avgResolutionTime: [],
          slaViolations: 0,
          wards: {}
        };
      }
      
      categoryStats[category].totalComplaints++;
      if (status === 'Open') {
        categoryStats[category].openComplaints++;
      }
      
      if (!categoryStats[category].departments[department]) {
        categoryStats[category].departments[department] = 0;
      }
      categoryStats[category].departments[department]++;
      
      // Track resolution performance for categories
      if (resolutionHours && !isNaN(resolutionHours)) {
        categoryStats[category].avgResolutionTime.push(resolutionHours);
        if (resolutionHours > 48) {
          categoryStats[category].slaViolations++;
        }
      }
      
      // Track ward performance for categories
      if (!categoryStats[category].wards) {
        categoryStats[category].wards = {};
      }
      if (!categoryStats[category].wards[ward]) {
        categoryStats[category].wards[ward] = 0;
      }
      categoryStats[category].wards[ward]++;
    });
    
    // Generate service hotspots
    const serviceHotspots = [];
    
    // Department hotspots
    Object.entries(departmentStats).forEach(([department, stats]) => {
      if (stats.totalComplaints >= this.thresholds.service.departmentThreshold) {
        const avgResolution = stats.avgResolutionTime.length > 0 
          ? stats.avgResolutionTime.reduce((sum, t) => sum + t, 0) / stats.avgResolutionTime.length 
          : 0;
        const slaViolationRate = stats.slaViolations / stats.avgResolutionTime.length || 0;
        const openRatio = stats.openComplaints / stats.totalComplaints;
        
        // Service performance score
        let performanceScore = 0;
        performanceScore += stats.totalComplaints * 0.2; // Complaint volume
        performanceScore += openRatio * 50 * 0.3; // Open ratio impact
        performanceScore += avgResolution * 0.3; // Resolution time
        performanceScore += slaViolationRate * 30 * 0.2; // SLA violations
        
        const severity = performanceScore > 50 ? 'critical' : 
                        performanceScore > 30 ? 'high' : 
                        performanceScore > 15 ? 'medium' : 'low';
        
        const topCategory = Object.entries(stats.categories)
          .sort(([,a], [,b]) => b - a)[0];
        
        serviceHotspots.push({
          id: `service-dept-${department.toLowerCase().replace(/\s+/g, '-')}`,
          type: 'service',
          title: `${department} Performance Issues`,
          severity: severity,
          severityScore: performanceScore,
          areas: Object.keys(stats.wards),
          complaintCount: stats.totalComplaints,
          openComplaints: stats.openComplaints,
          categories: Object.keys(stats.categories),
          topCategory: topCategory ? topCategory[0] : 'Unknown',
          topDepartment: department,
          avgResolutionHours: avgResolution,
          slaViolationRate: slaViolationRate,
          targetDepartment: department,
          affectedWards: Object.keys(stats.wards),
          trend: 'stable', // Would need historical data
          attributes: {
            service: {
              serviceType: department,
              category: topCategory ? topCategory[0] : 'Unknown',
              resolutionTime: avgResolution,
              slaMet: slaViolationRate < 0.2
            }
          },
          lastUpdated: new Date().toISOString(),
          campaignPriority: performanceScore > 30 ? 'high' : performanceScore > 15 ? 'medium' : 'low'
        });
      }
    });
    
    // Category hotspots
    Object.entries(categoryStats).forEach(([category, stats]) => {
      if (stats.totalComplaints >= this.thresholds.service.categoryThreshold) {
        const avgResolution = stats.avgResolutionTime.length > 0 
          ? stats.avgResolutionTime.reduce((sum, t) => sum + t, 0) / stats.avgResolutionTime.length 
          : 0;
        const slaViolationRate = stats.slaViolations / stats.avgResolutionTime.length || 0;
        const openRatio = stats.openComplaints / stats.totalComplaints;
        
        // Category performance score
        let performanceScore = 0;
        performanceScore += stats.totalComplaints * 0.2;
        performanceScore += openRatio * 50 * 0.3;
        performanceScore += avgResolution * 0.3;
        performanceScore += slaViolationRate * 30 * 0.2;
        
        const severity = performanceScore > 50 ? 'critical' : 
                        performanceScore > 30 ? 'high' : 
                        performanceScore > 15 ? 'medium' : 'low';
        
        const topDepartment = Object.entries(stats.departments)
          .sort(([,a], [,b]) => b - a)[0];
        
        serviceHotspots.push({
          id: `service-cat-${category.toLowerCase().replace(/\s+/g, '-')}`,
          type: 'service',
          title: `${category} Service Issues`,
          severity: severity,
          severityScore: performanceScore,
          areas: Object.keys(stats.wards),
          complaintCount: stats.totalComplaints,
          openComplaints: stats.openComplaints,
          categories: [category],
          topCategory: category,
          topDepartment: topDepartment ? topDepartment[0] : 'Unknown',
          avgResolutionHours: avgResolution,
          slaViolationRate: slaViolationRate,
          targetCategory: category,
          affectedWards: Object.keys(stats.wards),
          trend: 'stable',
          attributes: {
            service: {
              serviceType: category,
              category: category,
              resolutionTime: avgResolution,
              slaMet: slaViolationRate < 0.2
            }
          },
          lastUpdated: new Date().toISOString(),
          campaignPriority: performanceScore > 30 ? 'high' : performanceScore > 15 ? 'medium' : 'low'
        });
      }
    });
    
    return {
      departmentStats,
      categoryStats,
      serviceHotspots: serviceHotspots.sort((a, b) => b.severityScore - a.severityScore),
      totalServiceHotspots: serviceHotspots.length,
      underperformingDepartments: serviceHotspots.filter(h => h.severity === 'critical' || h.severity === 'high').length,
      criticalCategories: serviceHotspots.filter(h => h.severity === 'critical').length
    };
  }
  
  /**
   * Generate comprehensive hotspot analysis
   */
  analyzeAllHotspots(data) {
    console.log('Starting comprehensive hotspot analysis for', data.length, 'records');
    
    const geographic = this.analyzeGeographicHotspots(data);
    const temporal = this.analyzeTemporalHotspots(data);
    const service = this.analyzeServiceHotspots(data);
    
    const allHotspots = [
      ...geographic.geographicHotspots,
      ...temporal.temporalHotspots,
      ...service.serviceHotspots
    ];
    
    // Rank all hotspots by priority
    const rankedHotspots = allHotspots.sort((a, b) => {
      const aPriority = a.campaignPriority === 'high' ? 3 : a.campaignPriority === 'medium' ? 2 : 1;
      const bPriority = b.campaignPriority === 'high' ? 3 : b.campaignPriority === 'medium' ? 2 : 1;
      return bPriority - aPriority || b.severityScore - a.severityScore;
    });
    
    const summary = {
      totalHotspots: allHotspots.length,
      criticalHotspots: rankedHotspots.filter(h => h.severity === 'critical').length,
      highHotspots: rankedHotspots.filter(h => h.severity === 'high').length,
      mediumHotspots: rankedHotspots.filter(h => h.severity === 'medium').length,
      lowHotspots: rankedHotspots.filter(h => h.severity === 'low').length,
      
      geographic: geographic.totalHotspots,
      temporal: temporal.totalTemporalHotspots,
      service: service.totalServiceHotspots,
      
      topCriticalWards: geographic.geographicHotspots
        .filter(h => h.severity === 'critical')
        .map(h => h.areas[0])
        .slice(0, 3),
      
        urgentDepartments: service.serviceHotspots
          .filter(h => h.severity === 'critical' || h.severity === 'high')
          .map(h => h.topDepartment)
          .slice(0, 3),
        
      peakTimes: temporal.temporalHotspots
        .filter(h => h.severity === 'high')
        .map(h => h.peakPeriod)
        .slice(0, 3)
    };
    
    return {
      hotspots: rankedHotspots,
      summary,
      geography: geographic,
      temporal: temporal,
      service: service,
      generatedAt: new Date().toISOString(),
      analysisMetadata: {
        totalRecordsAnalyzed: data.length,
        analysisTime: new Date().toISOString(),
        thresholds: this.thresholds
      }
    };
  }
  
  /**
   * Calculate trend direction (simplified - would need historical data for accuracy)
   */
  calculateTrend(wardEntries, currentWard) {
    // Simplified trend calculation - in real implementation would compare historical data
    return 'stable';
  }
}

module.exports = RealHotspotAnalysisService;
