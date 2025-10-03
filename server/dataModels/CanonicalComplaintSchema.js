/**
 * SMAAS CRM SDI - Canonical Complaint Schema v1.0
 * Implements the standardized complaint schema as defined in Smaas_CRM_SDI_Enhancements_v1.0.md
 */

const { v4: uuidv4 } = require('uuid');

/**
 * Canonical Complaint Schema
 * Maps to: ticket_id, source_system, created_at, first_response_at?, closed_at?, updated_at,
 *          status (open|in_progress|closed), category, subcategory?, priority?,
 *          department, ward_code?, street?, lat?, lon?, channel (phone|app|walk_in|email|other)
 */
class CanonicalComplaint {
  constructor(rawData = {}) {
    // Required fields
    this.ticket_id = rawData.ticket_id || uuidv4();
    this.source_system = rawData.source_system || 'unknown';
    this.created_at = this.parseDate(rawData.created_at) || new Date();
    this.updated_at = this.parseDate(rawData.updated_at) || new Date();
    this.status = this.normalizeStatus(rawData.status);
    this.category = rawData.category || 'General';
    this.department = rawData.department || 'General Services';
    this.channel = this.normalizeChannel(rawData.channel || rawData['Reported By Channel']);

    // Optional fields
    this.first_response_at = this.parseDate(rawData.first_response_at);
    this.closed_at = this.parseDate(rawData.closed_at) || this.parseDate(rawData['Date Closed']);
    this.subcategory = rawData.subcategory || rawData.InsightType;
    this.priority = this.normalizePriority(rawData.priority || rawData.Priority);
    
    // Geographic fields
    this.ward_code = rawData.ward_code || this.extractWardCode(rawData);
    this.street = rawData.street || rawData['Area Property Name'] || rawData['Area Official Name'];
    this.lat = this.parseCoord(rawData.lat || rawData.latitude);
    this.lon = this.parseCoord(rawData.lon || rawData.longitude);

    // Original data reference for debugging
    this.original_data = rawData;
    
    // Generate metadata
    this.generated_at = new Date();
    this.schema_version = '1.0';
  }

  /**
   * Parse and normalize date fields
   */
  parseDate(dateValue) {
    if (!dateValue) return null;
    
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return null;
    
    // Normalize to UTC
    return date.toISOString();
  }

  /**
   * Normalize status to standard values
   */
  normalizeStatus(status) {
    const statusMap = {
      'open': 'open',
      'pending': 'open',
      'new': 'open',
      'in_progress': 'in_progress',
      'in progress': 'in_progress',
      'assigned': 'in_progress',
      'working': 'in_progress',
      'closed': 'closed',
      'resolved': 'closed',
      'completed': 'closed',
      'cancelled': 'closed'
    };
    
    return statusMap[status?.toLowerCase()] || 'open';
  }

  /**
   * Normalize channel values
   */
  normalizeChannel(channel) {
    const channelMap = {
      'phone': 'phone',
      'call': 'phone',
      'telephone': 'phone',
      'app': 'app',
      'mobile': 'app',
      'mobile app': 'app',
      'walk_in': 'walk_in',
      'walk in': 'walk_in',
      'office': 'walk_in',
      'in person': 'walk_in',
      'email': 'email',
      'web': 'email',
      'website': 'email',
      'online': 'email',
      'other': 'other',
      'postal': 'other',
      'fax': 'other'
    };
    
    return channelMap[channel?.toLowerCase()] || 'other';
  }

  /**
   * Normalize priority values
   */
  normalizePriority(priority) {
    const priorityMap = {
      'low': 'low',
      'medium': 'medium',
      'normal': 'medium',
      'standard': 'medium',
      'high': 'high',
      'urgent': 'high',
      'critical': 'high',
      'emergency': 'high'
    };
    
    return priorityMap[priority?.toLowerCase()] || 'medium';
  }

  /**
   * Extract ward code from area field
   */
  extractWardCode(data) {
    const areaField = data['Area Official Name'] || data['Area Property Name'] || data.area;
    if (!areaField) return null;
    
    // Extract ward number from area name (e.g., "Ward 12" -> "WARD_12")
    const wardMatch = areaField.match(/ward\s*(\d+)/i);
    if (wardMatch) {
      return `WARD_${wardMatch[1].padStart(2, '0')}`;
    }
    
    return null;
  }

  /**
   * Parse coordinate values
   */
  parseCoord(value) {
    if (!value) return null;
    
    const coord = parseFloat(value);
    return isNaN(coord) ? null : coord;
  }

  /**
   * Validate required fields
   */
  validate() {
    const errors = [];
    
    if (!this.ticket_id) errors.push('ticket_id is required');
    if (!this.source_system) errors.push('source_system is required');
    if (!this.created_at) errors.push('created_at is required');
    if (!this.status) errors.push('status is required');
    if (!this.category) errors.push('category is required');
    if (!this.department) errors.push('department is required');
    if (!this.channel) errors.push('channel is required');

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Calculate time metrics
   */
  calculateMetrics() {
    const metrics = {};
    
    if (this.first_response_at) {
      metrics.first_response_time_minutes = this.getMinutesDifference(this.created_at, this.first_response_at);
    }
    
    if (this.closed_at) {
      metrics.time_to_resolution_minutes = this.getMinutesDifference(this.created_at, this.closed_at);
      metrics.is_closed = true;
    } else {
      metrics.is_closed = false;
      metrics.age_minutes = this.getMinutesDifference(this.created_at, new Date());
    }

    return metrics;
  }

  /**
   * Calculate minutes difference between dates
   */
  getMinutesDifference(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return Math.floor((end - start) / (1000 * 60));
  }

  /**
   * Export to canonical format
   */
  toCanonical() {
    return {
      ticket_id: this.ticket_id,
      source_system: this.source_system,
      created_at: this.created_at,
      first_response_at: this.first_response_at,
      closed_at: this.closed_at,
      updated_at: this.updated_at,
      status: this.status,
      category: this.category,
      subcategory: this.subcategory,
      priority: this.priority,
      department: this.department,
      ward_code: this.ward_code,
      street: this.street,
      lat: this.lat,
      lon: this.lon,
      channel: this.channel,
      metrics: this.calculateMetrics()
    };
  }

  /**
   * Create from existing CRM data
   */
  static fromExistingRecord(record) {
    return new CanonicalComplaint(record);
  }
}

/**
 * Data Quality Validation Helper
 */
class DataQualityValidator {
  constructor() {
    this.validationRules = {
      required: ['ticket_id', 'source_system', 'created_at', 'status', 'category', 'department', 'channel'],
      formats: {
        ticket_id: /^[a-zA-Z0-9-_]+$/,
        status: /^(open|in_progress|closed)$/,
        channel: /^(phone|app|walk_in|email|other)$/
      },
      ranges: {
        priority: ['low', 'medium', 'high']
      }
    };
  }

  validateRecord(record) {
    const errors = [];
    const warnings = [];

    // Check required fields
    this.validationRules.required.forEach(field => {
      if (!record[field]) {
        errors.push(`Missing required field: ${field}`);
      }
    });

    // Check format validations
    Object.keys(this.validationRules.formats).forEach(field => {
      if (record[field] && !this.validationRules.formats[field].test(record[field])) {
        errors.push(`Invalid format for ${field}: ${record[field]}`);
      }
    });

    // Check range validations
    Object.keys(this.validationRules.ranges).forEach(field => {
      if (record[field] && !this.validationRules.ranges[field].includes(record[field])) {
        warnings.push(`Value out of expected range for ${field}: ${record[field]}`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      quality_score: errors.length === 0 ? (warnings.length === 0 ? 100 : 90) : 0
    };
  }
}

module.exports = {
  CanonicalComplaint,
  DataQualityValidator
};
