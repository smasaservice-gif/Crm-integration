/**
 * SMAAS CRM SDI - Metrics Engine v1.0
 * Implements standardized metrics as defined in Smaas_CRM_SDI_Enhancements_v1.0.md
 */

const { CanonicalComplaint } = require('../dataModels/CanonicalComplaintSchema');

/**
 * SDI Metrics Engine
 * Calculates: Volumes, Responsiveness, Reliability, Recurrence Index, Hotspots
 */
class SDIMetricsEngine {
  constructor() {
    this.metricsCache = new Map();
    this.hotspotAlgorithms = {
      dbscan: this.dbscanHotspots.bind(this),
      grid: this.gridDensityHotspots.bind(this)
    };
  }

  /**
   * Calculate comprehensive metrics for a date range
   */
  calculateMetrics(complaints, options = {}) {
    const {
      from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Default: last 30 days
      to = new Date(),
      tenant_id = 'default',
      ward_code = null,
      department = null,
      category = null
    } = options;

    // Filter complaints by date range and optional filters
    const filteredComplaints = complaints.filter(complaint => {
      const complaintDate = new Date(complaint.created_at);
      return complaintDate >= from && complaintDate <= to &&
             (!ward_code || complaint.ward_code === ward_code) &&
             (!department || complaint.department === department) &&
             (!category || complaint.category === category);
    });

    return {
      volumes: this.calculateVolumes(filteredComplaints, from, to),
      responsiveness: this.calculateResponsiveness(filteredComplaints),
      reliability: this.calculateReliability(filteredComplaints),
      recurrence: this.calculateRecurrenceIndex(filteredComplaints),
      hotspots: this.calculateHotspots(filteredComplaints, options)
    };
  }

  /**
   * Volumes: New (period), Open, Closed (period)
   */
  calculateVolumes(complaints, from, to) {
    const newComplaints = complaints.filter(c => {
      const created = new Date(c.created_at);
      return created >= from && created <= to;
    });

    const closedComplaints = complaints.filter(c => {
      if (!c.closed_at) return false;
      const closed = new Date(c.closed_at);
      return closed >= from && closed <= to;
    });

    const openComplaints = complaints.filter(c => {
      return c.status === 'open' || c.status === 'in_progress';
    });

    return {
      new: newComplaints.length,
      open: openComplaints.length,
      closed: closedComplaints.length,
      total_processed: newComplaints.length + closedComplaints.length
    };
  }

  /**
   * Responsiveness: First Response Time (FRT), Time-to-Resolution (TTR p50/p90)
   */
  calculateResponsiveness(complaints) {
    const firstResponseTimes = [];
    const resolutionTimes = [];

    complaints.forEach(complaint => {
      const metrics = complaint.metrics || {};
      
      if (metrics.first_response_time_minutes) {
        firstResponseTimes.push(metrics.first_response_time_minutes);
      }
      
      if (metrics.time_to_resolution_minutes) {
        resolutionTimes.push(metrics.time_to_resolution_minutes);
      }
    });

    const calculatePercentile = (arr, p) => {
      if (arr.length === 0) return 0;
      const sorted = arr.sort((a, b) => a - b);
      const index = Math.ceil((p / 100) * sorted.length) - 1;
      return sorted[Math.max(0, index)];
    };

    return {
      first_response_time: {
        avg: firstResponseTimes.length > 0 ? firstResponseTimes.reduce((a, b) => a + b) / firstResponseTimes.length : 0,
        median: calculatePercentile(firstResponseTimes, 50),
        p90: calculatePercentile(firstResponseTimes, 90)
      },
      time_to_resolution: {
        avg: resolutionTimes.length > 0 ? resolutionTimes.reduce((a, b) => a + b) / resolutionTimes.length : 0,
        median: calculatePercentile(resolutionTimes, 50),
        p90: calculatePercentile(resolutionTimes, 90)
      },
      sample_size: {
        first_response: firstResponseTimes.length,
        resolution: resolutionTimes.length
      }
    };
  }

  /**
   * Reliability: SLA on-time %, Reopen %
   ';
   */
  calculateReliability(complaints) {
    const slaThresholdMinutes = 24 * 60; // 24 hours default SLA
    const reopenThresholdDays = 7; // Reopen within 7 days

    let slaCompliant = 0;
    let reopenedTickets = 0;
    let potentiallyReopened = new Set();

    complaints.forEach(complaint => {
      const metrics = complaint.metrics || {};
      
      // SLA compliance (closed within SLA threshold)
      if (metrics.time_to_resolution_minutes && metrics.time_to_resolution_minutes <= slaThresholdMinutes) {
        slaCompliant++;
      }

      // Reopen detection (simplified - looking for multiple tickets at same location)
      const street = complaint.street;
      const created = new Date(complaint.created_at);
      
      if (street) {
        // Check for previous tickets at same street within reopen threshold
        const previousTickets = complaints.filter(c => 
          c.street === street && 
          new Date(c.created_at) < created &&
          (created - new Date(c.created_at)) / (1000 * 60 * 60 * 24) <= reopenThresholdDays
        );
        
        if (previousTickets.length > 0) {
          reopenedTickets++;
          potentiallyReopened.add(street);
        }
      }
    });

    const closedComplaints = complaints.filter(c => c.status === 'closed');
    const slaPercentage = closedComplaints.length > 0 ? (slaCompliant / closedComplaints.length) * 100 : 0;
    const reopenPercentage = complaints.length > 0 ? (reopenedTickets / complaints.length) * 100 : 0;

    return {
      sla_on_time_percentage: slaPercentage,
      sla_threshold_minutes: slaThresholdMinutes,
      reopen_percentage: reopenPercentage,
      reopened_tickets: reopenedTickets,
      sla_compliant: slaCompliant,
      total_closed: closedComplaints.length
    };
  }

  /**
   * Recurrence Index: repeated tickets at same street/asset within N days
   */
  calculateRecurrenceIndex(complaints) {
    const recurrenceThresholdDays = 30;
    const locationGroups = new Map();

    // Group complaints by location
    complaints.forEach(complaint => {
      const locationKey = complaint.street || complaint.ward_code || 'unknown';
      const date = new Date(complaint.created_at);
      
      if (!locationGroups.has(locationKey)) {
        locationGroups.set(locationKey, []);
      }
      
      locationGroups.get(locationKey).push(date);
    });

    let recurrentLocations = 0;
    let totalRecurrences = 0;
    const recurrenceDetails = [];

    // Calculate recurrence for each location
    locationGroups.forEach((dates, location) => {
      const sortedDates = dates.sort((a, b) => a - b);
      const recurrences = this.findRecurrences(sortedDates, recurrenceThresholdDays);
      
      if (recurrences.length > 0) {
        recurrentLocations++;
        totalRecurrences += recurrences.length;
        recurrenceDetails.push({
          location,
          count: sortedDates.length,
          recurrences: recurrences.length,
          dates: sortedDates
        });
      }
    });

    const recurrenceIndex = locationGroups.size > 0 ? (recurrentLocations / locationGroups.size) : 0;

    return {
      recurrence_index: recurrenceIndex,
      recurrent_locations: recurrentLocations,
      total_locations: locationGroups.size,
      total_recurrences: totalRecurrences,
      threshold_days: recurrenceThresholdDays,
      details: recurrenceDetails
    };
  }

  /**
   * Hotspots: ≥M tickets within R meters over a rolling W-hour window
   */
  calculateHotspots(complaints, options = {}) {
    const {
      minTickets = 5,
      radiusMeters = 500,
      timeWindowHours = 24,
      algorithm = 'dbscan'
    } = options;

    const geoComplaints = complaints.filter(c => c.lat && c.lon);
    
    if (geoComplaints.length === 0) {
      return {
        hotspots: [],
        algorithm,
        parameters: { minTickets, radiusMeters, timeWindowHours },
        total_processed: 0
      };
    }

    const hotspotAlgorithm = this.hotspotAlgorithms[algorithm] || this.hotspotAlgorithms.dbscan;
    const hotspots = hotspotAlgorithm(geoComplaints, { minTickets, radiusMeters, timeWindowHours });

    return {
      hotspots,
      algorithm,
      parameters: { minTickets, radiusMeters, timeWindowHours },
      total_processed: geoComplaints.length,
      hotspots_found: hotspots.length
    };
  }

  /**
   * DBSCAN algorithm for hotspot detection
   */
  dbscanHotspots(points, options) {
    const { minTickets, radiusMeters, timeWindowHours } = options;
    const clusters = [];
    const processed = new Set();

    points.forEach((point, index) => {
      if (processed.has(index)) return;

      const neighbors = this.findNeighbors(points, point, radiusMeters, index);
      const timeFilteredNeighbors = this.filterByTimeWindow(neighbors, point.created_at, timeWindowHours);

      if (timeFilteredNeighbors.length >= minTickets) {
        const cluster = {
          id: `hotspot_${clusters.length + 1}`,
          center: {
            lat: point.lat,
            lon: point.lon
          },
          radius: radiusMeters,
          ticket_count: timeFilteredNeighbors.length,
          time_window_hours: timeWindowHours,
          complaints: timeFilteredNeighbors,
          ward_code: point.ward_code,
          category: this.getDominantCategory(timeFilteredNeighbors),
          department: this.getDominantDepartment(timeFilteredNeighbors),
          created_at: new Date().toISOString()
        };

        clusters.push(cluster);
        
        // Mark all points in cluster as processed
        timeFilteredNeighbors.forEach(neighbor => {
          processed.add(points.indexOf(neighbor.point));
        });
      }
    });

    return clusters;
  }

  /**
   * Grid-based density hotspot detection
   */
  gridDensityHotspots(points, options) {
    const { minTickets, radiusMeters, timeWindowHours } = options;
    const gridSize = radiusMeters / 1000; // Convert to km for grid
    const gridCells = new Map();

    // Create grid cells
    points.forEach(point => {
      const gridKey = `${Math.floor(point.lat / gridSize)}_${Math.floor(point.lon / gridSize)}`;
      
      if (!gridCells.has(gridKey)) {
        gridCells.set(gridKey, []);
      }
      
      gridCells.get(gridKey).push(point);
    });

    const hotspots = [];
    
    gridCells.forEach((cellPoints, gridKey) => {
      const [gridLat, gridLon] = gridKey.split('_').map(Number);
      const centerLat = gridLat * gridSize + gridSize / 2;
      const centerLon = gridLon * gridSize + gridSize / 2;
      
      // Filter by time window
      const latestDate = new Date(Math.max(...cellPoints.map(p => new Date(p.created_at))));
      const timeFilteredPoints = cellPoints.filter(p => {
        const pointDate = new Date(p.created_at);
        const hoursDiff = (latestDate - pointDate) / (1000 * 60 * 60);
        return hoursDiff <= timeWindowHours;
      });

      if (timeFilteredPoints.length >= minTickets) {
        hotspots.push({
          id: `hotspot_grid_${hotspots.length + 1}`,
          center: { lat: centerLat, lon: centerLon },
          radius: radiusMeters,
          ticket_count: timeFilteredPoints.length,
          time_window_hours: timeWindowHours,
          complaints: timeFilteredPoints,
          ward_code: this.getDominantWard(timeFilteredPoints),
          category: this.getDominantCategory(timeFilteredPoints),
          department: this.getDominantDepartment(timeFilteredPoints),
          created_at: new Date().toISOString()
        });
      }
    });

    return hotspots;
  }

  /**
   * Helper methods
   */
  findNeighbors(points, centerPoint, radiusMeters, excludeIndex) {
    const neighbors = [];
    
    points.forEach((point, index) => {
      if (index === excludeIndex) return;
      
      const distance = this.calculateDistance(
        centerPoint.lat, centerPoint.lon,
        point.lat, point.lon
      );
      
      if (distance <= radiusMeters) {
        neighbors.push({ point, distance });
      }
    });
    
    return neighbors;
  }

  filterByTimeWindow(neighbors, centerTime, timeWindowHours) {
    const centerDate = new Date(centerTime);
    
    return neighbors.filter(({ point }) => {
      const pointDate = new Date(point.created_at);
      const hoursDiff = Math.abs(centerDate - pointDate) / (1000 * 60 * 60);
      return hoursDiff <= timeWindowHours;
    });
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  toRadians(degrees) {
    return degrees * (Math.PI/180);
  }

  getDominantCategory(complaints) {
    const categories = {};
    complaints.forEach(c => {
      categories[c.category] = (categories[c.category] || 0) + 1;
    });
    
    return Object.keys(categories).reduce((a, b) => 
      categories[a] > categories[b] ? a : b, 'General');
  }

  getDominantDepartment(complaints) {
    const departments = {};
    complaints.forEach(c => {
      departments[c.department] = (departments[c.department] || 0) + 1;
    });
    
    return Object.keys(departments).reduce((a, b) => 
      departments[a] > departments[b] ? a : b, 'General Services');
  }

  getDominantWard(complaints) {
    const wards = {};
    complaints.forEach(c => {
      if (c.ward_code) {
        wards[c.ward_code] = (wards[c.ward_code] || 0) + 1;
      }
    });
    
    return Object.keys(wards).reduce((a, b) => 
      wards[a] > wards[b] ? a : b, null);
  }

  findRecurrences(dates, thresholdDays) {
    const recurrences = [];
    
    for (let i = 0; i < dates.length - 1; i++) {
      const current = dates[i];
      const next = dates[i + 1];
      const daysDiff = (next - current) / (1000 * 60 * 60 * 24);
      
      if (daysDiff <= thresholdDays) {
        recurrences.push({
          from: current,
          to: next,
          days_apart: daysDiff
        });
      }
    }
    
    return recurrences;
  }
}

module.exports = {
  SDIMetricsEngine
};
