import { Router, Request, Response } from 'express';
import { CampaignIntelligenceService } from '../services/campaign/CampaignIntelligenceService';
import { asyncHandler } from '../middleware/errorHandler';
import { z } from 'zod';

const router = Router();
const campaignService = new CampaignIntelligenceService();

// Validation schemas
const HotspotDataSchema = z.object({
  id: z.string(),
  type: z.enum(['geographic', 'service', 'temporal']),
  title: z.string(),
  severity: z.number().min(0).max(10),
  areas: z.array(z.string()),
  attributes: z.object({
    geographic: z.object({
      ward: z.string(),
      suburb: z.string(),
      coordinates: z.object({
        lat: z.number(),
        lng: z.number()
      })
    }).optional(),
    service: z.object({
      serviceType: z.string(),
      category: z.string(),
      resolutionTime: z.number()
    }).optional(),
    temporal: z.object({
      season: z.string(),
      peakPeriods: z.array(z.string()),
      patterns: z.any()
    }).optional()
  }).optional()
});

const CampaignContextSchema = z.object({
  hotspots: z.array(HotspotDataSchema),
  wardPerformance: z.array(z.any()).optional(),
  demographics: z.array(z.any()).optional(),
  seasonality: z.array(z.any()).optional(),
  budget: z.number().min(0),
  timeframe: z.object({
    from: z.coerce.date(),
    to: z.coerce.date()
  })
});

/**
 * Generate campaign opportunities from hotspot data
 * POST /api/v1/campaigns/opportunities
 */
router.post('/opportunities', asyncHandler(async (req: Request, res: Response) => {
  const { hotspots } = HotspotDataSchema.array().parse(req.body);
  
  try {
    const opportunities = await campaignService.analyzeHotspotOpportunities(hotspots);
    
    res.json({
      success: true,
      data: {
        opportunities,
        total: opportunities.length,
        priorities: {
          high: opportunities.filter(o => o.priority === 'high').length,
          medium: opportunities.filter(o => o.priority === 'medium').length,
          low: opportunities.filter(o => o.priority === 'low').length
        }
      },
      message: 'Campaign opportunities generated successfully'
    });
  } catch (error) {
    console.error('Error generating campaign opportunities:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate campaign opportunities'
    });
  }
}));

/**
 * Generate specific campaign interventions
 * POST /api/v1/campaigns/interventions
 */
router.post('/interventions', asyncHandler(async (req: Request, res: Response) => {
  const context = CampaignContextSchema.parse(req.body);
  
  try {
    const interventions = await campaignService.generateCampaignInterventions(context);
    
    // Group interventions by type
    const groupedInterventions = {
      emergency: interventions.filter(i => i.type === 'emergency'),
      reactive: interventions.filter(i => i.type === 'reactive'),
      educational: interventions.filter(i => i.type === 'educational'),
      proactive: interventions.filter(i => i.type === 'proactive')
    };
    
    res.json({
      success: true,
      data: {
        interventions,
        total: interventions.length,
        budgetBreakdown: interventions.reduce((acc, intervention) => {
          acc[intervention.type] = (acc[intervention.type] || 0) + intervention.budget.estimated;
          return acc;
        }, {} as Record<string, number>),
        timeline: interventions.reduce((acc, intervention) => {
          const totalDays = intervention.timeline.phases.reduce((sum, phase) => sum + phase.duration, 0);
          acc[intervention.type] = Math.max(acc[intervention.type] || 0, totalDays);
          return acc;
        }, {} as Record<string, number>),
        groupedInterventions
      },
      message: 'Campaign interventions generated successfully'
    });
  } catch (error) {
    console.error('Error generating campaign interventions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate campaign interventions'
    });
  }
}));

/**
 * Generate comprehensive campaign proposals
 * POST /api/v1/campaigns/proposals
 */
router.post('/proposals', asyncHandler(async (req: Request, res: Response) => {
  const { opportunities, context } = z.object({
    opportunities: z.array(z.any()),
    context: CampaignContextSchema
  }).parse(req.body);
  
  try {
    const proposals = await campaignService.generateCampaignProposals(opportunities, context);
    
    res.json({
      success: true,
      data: {
        proposals,
        total: proposals.length,
        summary: {
          totalBudget: proposals.reduce((sum, p) => sum + p.budget, 0),
          avgROI: proposals.reduce((sum, p) => sum + (p.roi?.expected || 0), 0) / proposals.length,
          riskLevel: proposals.reduce((acc, p) => {
            const risk = p.riskAssessment?.technical || 'low';
            acc[risk] = (acc[risk] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        }
      },
      message: 'Campaign proposals generated successfully'
    });
  } catch (error) {
    console.error('Error generating campaign proposals:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate campaign proposals'
    });
  }
}));

/**
 * Get campaign recommendations for specific ward
 * GET /api/v1/campaigns/recommendations/:wardId
 */
router.get('/recommendations/:wardId', asyncHandler(async (req: Request, res: Response) => {
  const wardId = req.params.wardId;
  
  try {
    // Mock data for demonstration - in production, this would fetch real hotspot data
    const mockHotspots = [
      {
        id: 'hotspot-1',
        type: 'geographic',
        title: `${wardId} Service Complaints`,
        severity: 6.5,
        areas: [wardId],
        attributes: {
          geographic: {
            ward: wardId,
            suburb: `Ward ${wardId} Area`,
            coordinates: { lat: -26.2041, lng: 28.0473 }
          }
        }
      },
      {
        id: 'hotspot-2',
        type: 'service',
        title: 'Water Service Issues',
        severity: 4.2,
        areas: [wardId],
        attributes: {
          service: {
            serviceType: 'Water Services',
            category: 'Infrastructure',
            resolutionTime: 36
          }
        }
      },
      {
        id: 'hotspot-3',
        type: 'temporal',
        title: 'Seasonal Demand Peak',
        severity: 3.8,
        areas: [wardId],
        attributes: {
          temporal: {
            season: 'Summer',
            peakPeriods: ['December', 'January'],
            patterns: { temperature: 'high', demand: 'peak' }
          }
        }
      }
    ];
    
    const context = {
      hotspots: mockHotspots,
      budget: 50000,
      timeframe: {
        from: new Date(),
        to: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 90 days
      }
    };
    
    const interventions = await campaignService.generateCampaignInterventions(context);
    
    res.json({
      success: true,
      data: {
        wardId,
        interventions,
        recommendations: {
          immediate: interventions.filter(i => i.type === 'emergency'),
          shortTerm: interventions.filter(i => i.type === 'educational'),
          longTerm: interventions.filter(i => i.type === 'proactive'),
          emerging: interventions.filter(i => i.type === 'reactive')
        }
      },
      message: `Campaign recommendations for Ward ${wardId} generated successfully`
    });
  } catch (error) {
    console.error('Error generating ward recommendations:', error);
    res.status(500).json({
      success:<｜tool▁sep｜>
        message: 'Failed to generate ward recommendations'
      });
  }
}));

/**
 * Analyze campaign effectiveness metrics
 * GET /api/v1/campaigns/analytics
 */
router.get('/analytics', asyncHandler(async (req: Request, res: Response) => {
  try {
    // Mock analytics data - in production, this would fetch from database
    const analytics = {
      campaigns: {
        total: 12,
        active: 8,
        completed: 4,
        scheduled: 2
      },
      performance: {
        avgROI: 2.4,
        avgEngagement: 75.2,
        avgSatisfaction: 8.1,
        avgBudgetUtilization: 89.3
      },
      trends: {
        channelEffectiveness: [
          { channel: 'Email', effectiveness: 85 },
          { channel: 'SMS', effectiveness: 92 },
          { channel: 'Social Media', effectiveness: 78 },
          { channel: 'Website', effectiveness: 82 },
          { channel: 'Phone Calls', effectiveness: 95 }
        ],
        interventionTypes: [
          { type: 'Emergency', count: 3, avgImpact: 9.2 },
          { type: 'Educational', count: 5, avgImpact: 6.8 },
          { type: 'Reactive', count: 2, avgImpact: 7.5 },
          { type: 'Proactive', count: 2, avgImpact: 8.1 }
        ]
      },
      topPerformingWards: [
        { ward: 'Ward 1', campaignCount: 4, avgImpact: 8.5 },
        { ward: 'Ward 3', campaignCount: 3, avgImpact: 8.2 },
        { ward: 'Ward 7', campaignCount: 2, avgImpact: 7.9 }
      ]
    };
    
    res.json({
      success: true,
      data: analytics,
      message: 'Campaign analytics retrieved successfully'
    });
  } catch (error: any) {
    console.error('Error retrieving campaign analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve campaign analytics'
    });
  }
}));

/**
 * Get campaign strategy insights
 * GET /api/v1/campaigns/insights
 */
router.get('/insights', asyncHandler(async (req: Request, res: Response) => {
  try {
    const insights = {
      strategic: {
        topOpportunities: [
          {
            ward: 'Ward 5',
            opportunity: 'Proactive water service education',
            impact: 'High',
            feasibility: 'Medium',
            expectedROI: 3.2
          },
          {
            ward: 'Ward 2',
            opportunity: 'Emergency response optimization',
            impact: 'Very High',
            feasibility: 'High',
            expectedROI: 4.1
          }
        ],
        emergingTrends: [
          'Increased demand for digital self-service',
          'Seasonal service pattern shifts',
          'Community engagement preference for local channels'
        ],
        recommendations: [
          'Focus on Ward 2 and Ward 5 for high-impact campaigns',
          'Invest in digital self-service training programs',
          'Develop seasonal campaign templates'
        ]
      },
      tactical: {
        channelOptimization: {
          recommended: ['Email', 'Website'],
          emerging: ['Mobile App', 'Push Notifications'],
          declining: ['Printed Materials', 'Phone Calls']
        },
        timingInsights: {
          bestDays: ['Tuesday', 'Wednesday'],
          bestTimes: ['10:00 AM', '7:00 PM'],
          avoidPeriods: ['Late Friday', 'Early Monday']
        },
        audienceSegments: [
          'Tech-savvy younger residents (Age 25-40)',
          'Service-dependent seniors (Age 65+)',
          'Seasonal residents'
        ]
      }
    };
    
    res.json({
      success: true,
      data: insights,
      message: 'Campaign insights retrieved successfully'
    });
  } catch (error: any) {
    console.error('Error retrieving campaign insights:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve campaign insights'
    });
  }
}));

export default router;
