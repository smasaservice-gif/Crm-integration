/**
 * SMAAS CRM SDI - Campaign Suggestion Engine v1.0
 * Implements automatic campaign suggestions as defined in Smaas_CRM_SDI_Enhancements_v1.0.md
 */

const { v4: uuidv4 } = require('uuid');

/**
 * Campaign Suggestion Engine
 * Triggers: Hotspot spike, Recurrence, Performance degradation
 */
class CampaignSuggestionEngine {
  constructor() {
    this.suggestions = [];
    this.triggers = {
      hotspot_spike: this.detectHotspotSpike.bind(this),
      recurrence: this.detectRecurrence.bind(this),
      performance: this.detectPerformanceIssue.bind(this)
    };
    this.templates = {
      Alert: this.createAlertTemplate,
      Update: this.createUpdateTemplate,
      Assurance: this.createAssuranceTemplate
    };
  }

  /**
   * Generate campaign suggestions from SDI metrics
   */
  generateSuggestions(sdiMetrics, options = {}) {
    const {
      tenant_id = 'default',
      configurable_rules = this.getDefaultRules()
    } = options;

    const suggestions = [];

    // Check all trigger types
    Object.keys(this.triggers).forEach(triggerType => {
      const triggerConfig = configurable_rules[triggerType];
      if (triggerConfig && triggerConfig.enabled) {
        const newSuggestions = this.triggers[triggerType](sdiMetrics, triggerConfig);
        suggestions.push(...newSuggestions.map(suggestion => ({
          ...suggestion,
          tenant_id,
          generated_at: new Date().toISOString(),
          trigger_type: triggerType
        })));
      }
    });

    // Store suggestions for acceptance workflow
    this.suggestions.push(...suggestions);
    
    return suggestions;
  }

  /**
   * Hotspot spike detection: ≥M in W hours, within R meters (ward-scoped)
   */
  detectHotspotSpike(sdiMetrics, config) {
    const suggestions = [];
    const {
      min_spike_volume = 10,
      time_window_hours = 24,
      min_hotspot_score = 5
    } = config;

    if (sdiMetrics.hotspots && sdiMetrics.hotspots.hotspots) {
      sdiMetrics.hotspots.hotspots.forEach(hotspot => {
        if (hotspot.ticket_count >= min_spike_volume) {
          const suggestion = this.createSuggestion({
            trigger: 'hotspot_spike',
            hotspot,
            config,
            title: `Ward ${hotspot.ward_code?.replace('WARD_', '') || 'Unknown'} ${hotspot.category || 'Service'} Spike`,
            reason: {
              volume: hotspot.ticket_count,
              window_hours: time_window_hours,
              sla_on_time: 0, // To be calculated below
              ttr_p90: 0 // To be calculated below
            },
            context: {
              ward: hotspot.ward_code,
              category: hotspot.category,
              streets: hotspot.complaints?.map(c => c.street).filter(s => s) || []
            }
          });

          // Calculate performance metrics for context
          if (hotspot.complaints) {
            const resolutionTimes = hotspot.complaints
              .filter(c => c.metrics && c.metrics.time_to_resolution_minutes)
              .map(c => c.metrics.time_to_resolution_minutes)
              .sort((a, b) => a - b);
            
            const slaCompliant = hotspot.complaints
              .filter(c => c.metrics && c.metrics.time_to_resolution_minutes && 
                          c.metrics.time_to_resolution_minutes <= (24 * 60)) // 24 hours SLA
              .length;

            suggestion.reason.ttr_p90 = resolutionTimes.length > 0 ? 
              resolutionTimes[Math.floor(resolutionTimes.length * 0.9)] : 0;
            suggestion.reason.sla_on_time = hotspot.complaints.length > 0 ? 
              (slaCompliant / hotspot.complaints.length) * 100 : 0;
          }

          suggestions.push(suggestion);
        }
      });
    }

    return suggestions;
  }

  /**
   * Recurrence detection: same street/asset ≥R in 30 days
   */
  detectRecurrence(sdiMetrics, config) {
    const suggestions = [];
    const {
      min_recurrences = 3,
      time_window_days = 30,
      streets_only = true
    } = config;

    if (sdiMetrics.recurrence && sdiMetrics.recurrence.details) {
      sdiMetrics.recurrence.details.forEach(recurrence => {
        if (recurrence.recurrences >= min_recurrences) {
          const suggestion = this.createSuggestion({
            trigger: 'recurrence',
            recurrence,
            config,
            title: `${recurrence.location} - Recurring Issues`,
            reason: {
              volume: recurrence.count,
              window_hours: time_window_days * 24,
              sla_on_time: 0,
              ttr_p90: 0,
              recurrence_count: recurrence.recurrences
            },
            context: {
              ward: this.extractWardFromLocation(recurrence.location),
              category: 'Recurring Issues',
              streets: [recurrence.location]
            }
          });

          suggestions.push(suggestion);
        }
      });
    }

    return suggestions;
  }

  /**
   * Performance detection: Dept SLA on-time < T% for Z days, or TTR p90 above threshold
   */
  detectPerformanceIssue(sdiMetrics, config) {
    const suggestions = [];
    const {
      sla_threshold_percentage = 70,
      sla_breach_days = 3,
      ttr_threshold_minutes = 48 * 60, // 48 hours
      min_complaints = 10
    } = config;

    // This would typically be calculated over time series data
    // For now, we'll use current metrics as proxy
    if (sdiMetrics.reliability) {
      const { reliability } = sdiMetrics;
      
      if (reliability.sla_on_time_percentage < sla_threshold_percentage && 
          reliability.total_closed >= min_complaints) {
        
        const suggestion = this.createSuggestion({
          trigger: 'performance',
          performance_issue: reliability,
          config,
          title: `SLA Performance Alert - Department Impact`,
          reason: {
            volume: reliability.total_closed,
            window_hours: sla_breach_days * 24,
            sla_on_time: reliability.sla_on_time_percentage,
            ttr_p90: 0 // Would need time series data
          },
          context: {
            ward: null, // Department-wide issue
            category: 'Performance',
            streets: []
          }
        });

        suggestions.push(suggestion);
      }
    }

    return suggestions;
  }

  /**
   * Create standardized suggestion object
   */
  createSuggestion(params) {
    const {
      trigger,
      title,
      reason,
      context,
      config
    } = params;

    return {
      id: `sug_${uuidv4().substring(0, 8)}`,
      title,
      trigger_type: trigger,
      reason,
      context,
      recommended: {
        templates: this.getRecommendedTemplates(context, config),
        cadence_times: ['07:30', '12:00', '17:30'],
        languages: ['en', 'zu', 'xh', 'af'],
        priority: this.determinePriority(reason),
        estimated_reach: this.estimateReach(context),
        department_impact: context.category || 'General'
      },
      status: 'pending',
      created_at: new Date().toISOString(),
      config_used: config
    };
  }

  /**
   * Get recommended templates based on context
   */
  getRecommendedTemplates(context, config) {
    const templates = [];
    
    if (context.category === 'Water' || context.category === 'Power') {
      templates.push('Alert', 'Update');
    } else if (context.category === 'Infrastructure' || context.category === 'Roads') {
      templates.push('Update', 'Assurance');
    } else {
      templates.push('Alert', 'Update', 'Assurance');
    }

    return templates;
  }

  /**
   * Determine campaign priority based on metrics
   */
  determinePriority(reason) {
    if (reason.volume >= 50 || reason.recurrence_count >= 5) {
      return 'high';
    } else if (reason.volume >= 20 || reason.sla_on_time < 50) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  /**
   * Estimate campaign reach based on ward/category
   */
  estimateReach(context) {
    // Simplified reach estimation
    const wardMultiplier = context.ward ? 500 : 1000; // Ward vs department-wide
    const categoryMultiplier = {
      'Water': 1.5,
      'Power': 1.3,
      'Infrastructure': 1.1,
      'Default': 1.0
    }[context.category] || 1.0;

    return Math.floor(wardMultiplier * categoryMultiplier);
  }

  /**
   * Extract ward from location string
   */
  extractWardFromLocation(location) {
    const wardMatch = location.match(/ward\s*(\d+)/i);
    return wardMatch ? `WARD_${wardMatch[1].padStart(2, '0')}` : null;
  }

  /**
   * Template generators
   */
  createAlertTemplate(suggestion) {
    return {
      type: 'Alert',
      title: `${suggestion.title} - Immediate Alert`,
      content: `High volume of ${suggestion.context.category || 'service'} issues detected in ${suggestion.context.ward || 'the area'}. Our teams are responding urgently.`,
      urgency: 'high',
      channels: ['sms', 'app', 'web']
    };
  }

  createUpdateTemplate(suggestion) {
    return {
      type: 'Update',
      title: `${suggestion.title} - Status Update`,
      content: `Update on ${suggestion.context.category || 'service'} issues in ${suggestion.context.ward || 'the area'}: We have ${suggestion.reason.volume} complaints being addressed. Progress update follows.`,
      urgency: 'medium',
      channels: ['email', 'app', 'web']
    };
  }

  createAssuranceTemplate(suggestion) {
    return {
      type: 'Assurance',
      title: `${suggestion.title} - Assurance`,
      content: `We acknowledge the ${suggestion.context.category || 'service'} challenges in ${suggestion.context.ward || 'the area'} and assure residents we're working to resolve these issues systematically.`,
      urgency: 'medium',
      channels: ['email', 'web', 'social']
    };
  }

  /**
   * Accept suggestion and create campaign draft
   */
  acceptSuggestion(suggestionId, acceptanceData = {}) {
    const suggestion = this.suggestions.find(s => s.id === suggestionId);
    
    if (!suggestion) {
      throw new Error(`Suggestion ${suggestionId} not found`);
    }

    // Create campaign draft
    const campaignDraft = {
      id: `campaign_${suggestion.id}`,
      title: suggestion.title,
      description: this.generateCampaignDescription(suggestion),
      status: 'draft',
      source_suggestion: suggestion.id,
      acceptance_data: acceptanceData,
      templates: suggestion.recommended.templates.map(templateType => 
        this.templates[templateType]?.(suggestion) || this.templates.Alert(suggestion)
      ),
      target_audience: {
        ward: suggestion.context.ward,
        category: suggestion.context.category,
        languages: suggestion.recommended.languages,
        estimated_reach: suggestion.recommended.estimated_reach
      },
      scheduling: {
        cadence_times: suggestion.recommended.cadence_times,
        preferred_channels: ['email', 'app', 'web'],
        start_date: new Date(),
        duration_days: this.calculateDuration(suggestion)
      },
      created_at: new Date().toISOString(),
      status: 'pending_planner_review'
    };

    // Update suggestion status
    suggestion.status = 'accepted';
    suggestion.accepted_at = new Date().toISOString();
    suggestion.acceptance_data = acceptanceData;

    return campaignDraft;
  }

  /**
   * Generate campaign description from suggestion
   */
  generateCampaignDescription(suggestion) {
    return `Campaign generated from ${suggestion.trigger_type} detection. ` +
           `Volume: ${suggestion.reason.volume}, SLA: ${suggestion.reason.sla_on_time?.toFixed(1)}% on-time. ` +
           `Ward: ${suggestion.context.ward || 'Department-wide'}, Category: ${suggestion.context.category}.`;
  }

  /**
   * Calculate campaign duration based on severity
   */
  calculateDuration(suggestion) {
    const priority = suggestion.recommended.priority;
    
    switch (priority) {
      case 'high': return 7; // 1 week
      case 'medium': return 14; // 2 weeks
      case 'low': return 21; // 3 weeks
      default: return 14;
    }
  }

  /**
   * Get default trigger rules configuration
   */
  getDefaultRules() {
    return {
      hotspot_spike: {
        enabled: true,
        min_spike_volume: 10,
        time_window_hours: 24,
        min_hotspot_score: 5
      },
      recurrence: {
        enabled: true,
        min_recurrences: 3,
        time_window_days: 30,
        streets_only: true
      },
      performance: {
        enabled: true,
        sla_threshold_percentage: 70,
        sla_breach_days: 3,
        ttr_threshold_minutes: 48 * 60,
        min_complaints: 10
      }
    };
  }

  /**
   * Get suggestions by status or criteria
   */
  getSuggestions(filters = {}) {
    let filteredSuggestions = [...this.suggestions];
    
    if (filters.status) {
      filteredSuggestions = filteredSuggestions.filter(s => s.status === filters.status);
    }
    
    if (filters.trigger_type) {
      filteredSuggestions = filteredSuggestions.filter(s => s.trigger_type === filters.trigger_type);
    }
    
    if (filters.ward) {
      filteredSuggestions = filteredSuggestions.filter(s => s.context.ward === filters.ward);
    }
    
    return filteredSuggestions.slice(filters.offset || 0, filters.limit ? (filters.offset || 0) + filters.limit : undefined);
  }
}

module.exports = {
  CampaignSuggestionEngine
};
