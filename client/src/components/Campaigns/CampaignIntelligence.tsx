import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Stepper,
  Step,
  StepLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Campaign,
  TrendingUp,
  Warning,
  Info,
  CheckCircle,
  Schedule,
  LocationOn,
  AttachMoney,
  ExpandMore,
  Add,
  PlayArrow,
  Assessment,
  Lightbulb,
  ViewList,
  BusinessCenter
} from '@mui/icons-material';
import DepartmentCampaignView from './DepartmentCampaignView';
import { api } from '../../services/api';

interface HotspotData {
  id: string;
  type: 'geographic' | 'service' | 'temporal';
  title: string;
  severity: number;
  areas: string[];
  attributes?: {
    geographic?: { ward: string; suburb: string; coordinates: { lat: number; lng: number } };
    service?: { serviceType: string; category: string; resolutionTime: number };
    temporal?: { season: string; peakPeriods: string[]; patterns: any };
  };
}

interface CampaignIntervention {
  id: string;
  type: 'proactive' | 'reactive' | 'educational' | 'emergency';
  title: string;
  description: string;
  department?: string; // Add department property
  targetWards: string[];
  channels: string[];
  budget: {
    estimated: number;
    breakdown: Array<{ category: string; amount: number; percentage: number }>;
  };
  timeline: {
    phases: Array<{
      id: string;
      name: string;
      duration: number;
      objectives: string[];
      activities: string[];
      deliverables: string[];
    }>;
  };
  expectedImpact: {
    shortTerm: { metrics: string[] };
    longTerm: { metrics: string[] };
    kpis: string[];
  };
  implementation: {
    prerequisites: string[];
    resources: string[];
    timeline: { planning: number; execution: number; evaluation: number };
    risks: Array<{ risk: string; probability: string; impact: string; mitigation: string }>;
  };
}

interface CampaignProposal {
  id: string;
  title: string;
  campaignId: string;
  executiveSummary: string;
  objectives: string[];
  strategy: any;
  budget: number;
  roi: { expected: number; investment: number; expectedGains: number };
  timeline: number;
  expectedOutcomes: any;
  successMetrics: string[];
  riskAssessment: any;
  status: 'draft' | 'approved' | 'in-progress' | 'completed' | 'cancelled';
  createdAt: string;
}

interface CampaignAnalytics {
  campaigns: { total: number; active: number; completed: number; scheduled: number };
  performance: { avgROI: number; avgEngagement: number; avgSatisfaction: number; avgBudgetUtilization: number };
  trends: {
    channelEffectiveness: Array<{ channel: string; effectiveness: number }>;
    interventionTypes: Array<{ type: string; count: number; avgImpact: number }>;
  };
  topPerformingWards: Array<{ ward: string; campaignCount: number; avgImpact: number }>;
}

const CampaignIntelligence: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [hotspots, setHotspots] = useState<HotspotData[]>([]);
  const [interventions, setInterventions] = useState<CampaignIntervention[]>([]);
  const [proposals, setProposals] = useState<CampaignProposal[]>([]);
  const [analytics, setAnalytics] = useState<CampaignAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedWard, setSelectedWard] = useState('all');
  const [budget, setBudget] = useState(50000);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedIntervention, setSelectedIntervention] = useState<CampaignIntervention | null>(null);
  const [currentView, setCurrentView] = useState<'standard' | 'department'>('standard');
  const [campaignData, setCampaignData] = useState<any>(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  useEffect(() => {
    if (selectedWard !== 'all') {
      loadWardRecommendations();
    }
  }, [selectedWard]);

  const loadAnalytics = async () => {
    try {
      const response = await api.get('/campaigns/analytics');
      if (response.data.success) {
        setAnalytics(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load campaign analytics:', error);
    }
  };

  const loadWardRecommendations = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/campaigns/recommendations/${selectedWard}`);
      if (response.data.success) {
        setInterventions(response.data.data.interventions || []);
      }
    } catch (error) {
      console.error('Failed to load ward recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateInterventions = async () => {
    setLoading(true);
    try {
      // Fetch real hotspot data first
      const hotspotResponse = await api.get('/analytics/hotspots');
      let hotspots = [];
      
      if (hotspotResponse.data.success) {
        hotspots = hotspotResponse.data.data.hotspots || [];
        console.log('Using', hotspots.length, 'real hotspots for campaign generation');
      } else {
        // Fallback to basic mock if hotspot analysis fails
        hotspots = [
          {
            id: 'hs-1',
            type: 'geographic',
            title: 'High Complaint Ward',
            severity: 7.2,
            areas: [selectedWard],
            attributes: {
              geographic: {
                ward: selectedWard,
                suburb: `Ward ${selectedWard} Area`,
                coordinates: { lat: -26.2041, lng: 28.0473 }
              }
            }
          }
        ];
        console.log('Using fallback mock hotspots due to analysis error');
      }

      const context = {
        hotspots: hotspots,
        budget,
        timeframe: {
          from: new Date(),
          to: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
        }
      };

      const response = await api.post('/campaigns/interventions', context);
      if (response.data.success) {
        setInterventions(response.data.data.interventions);
        setHotspots(hotspots);
        setCampaignData(response.data.data);
        setCurrentView('department'); // Switch to department view after generation
        console.log('Generated', response.data.data.interventions.length, 'campaign interventions');
      }
    } catch (error) {
      console.error('Failed to generate interventions:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateProposals = async () => {
    setLoading(true);
    try {
      const opportunities = (hotspots || []).map(hotspot => ({
        id: `opportunity-${hotspot.id}`,
        type: hotspot.type === 'geographic' ? 'prevention' : 'improvement',
        title: hotspot.title,
        description: `Campaign to address ${hotspot.title}`,
        priority: hotspot.severity > 6 ? 'high' : 'medium',
        impact: hotspot.severity > 7 ? 'high' : 'medium',
        feasibility: 'medium'
      }));

      const context = {
        hotspots,
        budget,
        timeframe: {
          from: new Date(),
          to: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
        }
      };

      const response = await api.post('/campaigns/proposals', {
        opportunities,
        context
      });

      if (response.data.success) {
        setProposals(response.data.data.proposals);
      }
    } catch (error) {
      console.error('Failed to generate proposals:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInterventionIcon = (type: string) => {
    switch (type) {
      case 'emergency': return <Warning color="error" />;
      case 'reactive': return <Schedule color="warning" />;
      case 'educational': return <Info color="info" />;
      case 'proactive': return <CheckCircle color="success" />;
      default: return <Campaign />;
    }
  };

  const getInterventionColor = (type: string) => {
    switch (type) {
      case 'emergency': return 'error';
      case 'reactive': return 'warning';
      case 'educational': return 'info';
      case 'proactive': return 'success';
      default: return 'default';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount);
  };

  return (
    <Box sx={{ width: '100%' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography 
          variant="h4" 
          sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 1,
            color: 'primary.main',
            fontWeight: 600, // Semi-bold per SMAAS guide
            letterSpacing: '-0.02em', // tracking-tight
            lineHeight: 1.25, // leading-snug
            fontFamily: '"Inter", ui-sans-serif, system-ui',
          }}
        >
          <Campaign />
          Campaign Intelligence
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Ward</InputLabel>
            <Select
              value={selectedWard}
              label="Ward"
              onChange={(e) => setSelectedWard(e.target.value)}
            >
              <MenuItem value="all">All Wards</MenuItem>
              <MenuItem value="1">Ward 1</MenuItem>
              <MenuItem value="2">Ward 2</MenuItem>
              <MenuItem value="3">Ward 3</MenuItem>
              <MenuItem value="4">Ward 4</MenuItem>
              <MenuItem value="5">Ward 5</MenuItem>
            </Select>
          </FormControl>
          
          <TextField
            size="small"
            label="Budget (ZAR)"
            type="number"
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            sx={{ width: 150 }}
          />
          
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={generateInterventions}
            disabled={loading}
          >
            Generate Interventions
          </Button>
        </Box>
      </Box>

      {/* Campaign Analytics Overview */}
      {analytics && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                <Typography variant="h6" color="primary" gutterBottom>
                  Active Campaigns
                </Typography>
                <Typography variant="h4" fontWeight="bold">
                  {analytics.campaigns.active}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  of {analytics.campaigns.total} total
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                <Typography variant="h6" color="success.main" gutterBottom>
                  Avg ROI
                </Typography>
                <Typography variant="h4" fontWeight="bold">
                  {analytics.performance.avgROI.toFixed(1)}x
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                  <TrendingUp color="success" fontSize="small" />
                  <Typography variant="body2" color="success.main" sx={{ ml: 0.5 }}>
                    +12% this quarter
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                <Typography variant="h6" color="info.main" gutterBottom>
                  Engagement
                </Typography>
                <Typography variant="h4" fontWeight="bold">
                  {analytics.performance.avgEngagement.toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Campaign engagement rate
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                <Typography variant="h6" color="warning.main" gutterBottom>
                  Budget Utilization
                </Typography>
                <Typography variant="h4" fontWeight="bold">
                  {analytics.performance.avgBudgetUtilization.toFixed(1)}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Average budget efficiency
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Tab Navigation */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value)}>
          <Tab label="Campaign Interventions" />
          <Tab label="Campaign Proposals" />
          <Tab label="Channel Analysis" />
          <Tab label="Performance Insights" />
        </Tabs>
      </Box>

      {/* Loading State */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', p: 4 }}>
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Generating campaign intelligence...</Typography>
        </Box>
      )}

      {/* Tab Content */}
      {activeTab === 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Lightbulb />
                Generated Campaign Interventions
              </Typography>
              
              {interventions.length > 0 && (
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant={currentView === 'standard' ? 'contained' : 'outlined'}
                    size="small"
                    startIcon={<ViewList />}
                    onClick={() => setCurrentView('standard')}
                  >
                    Standard View
                  </Button>
                  <Button
                    variant={currentView === 'department' ? 'contained' : 'outlined'}
                    size="small"
                    startIcon={<BusinessCenter />}
                    onClick={() => setCurrentView('department')}
                  >
                    Department View
                  </Button>
                </Box>
              )}
            </Box>
            
            {interventions.length === 0 ? (
              <Alert severity="info">
                No interventions generated yet. Select a ward and click "Generate Interventions" to begin.
              </Alert>
            ) : currentView === 'department' ? (
              <DepartmentCampaignView 
                interventions={interventions} 
                departmentView={campaignData?.departmentView} 
              />
            ) : (
              <Grid container spacing={2}>
                {(interventions || []).map((intervention) => (
                  <Grid item xs={12} md={6} key={intervention.id}>
                    <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box>
                            <Typography variant="h6" fontWeight="bold">
                              {intervention.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 'medium' }}>
                              Department: {intervention.department || 'General Services'}
                            </Typography>
                          </Box>
                          <Chip
                            icon={getInterventionIcon(intervention.type)}
                            label={intervention.type.charAt(0).toUpperCase() + intervention.type.slice(1)}
                            color={getInterventionColor(intervention.type) as any}
                            size="small"
                          />
                        </Box>
                        
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                          {intervention.description}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <LocationOn fontSize="small" color="action" />
                            <Typography variant="body2">
                              Wards: {(intervention.targetWards || []).join(', ')}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <AttachMoney fontSize="small" color="action" />
                            <Typography variant="body2" fontWeight="bold">
                              {formatCurrency(intervention.budget?.estimated || 0)}
                            </Typography>
                          </Box>
                        </Box>
                        
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" fontWeight="bold" gutterBottom>
                            Channels:
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                            {(intervention.channels || []).map((channel, index) => (
                              <Chip
                                key={index}
                                label={channel}
                                size="small"
                                variant="outlined"
                              />
                            ))}
                          </Box>
                        </Box>
                        
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => {
                              setSelectedIntervention(intervention);
                              setDialogOpen(true);
                            }}
                          >
                            View Details
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<PlayArrow />}
                          >
                            Launch Campaign
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Grid>
        </Grid>
      )}

      {activeTab === 1 && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              Campaign Proposals
            </Typography>
            
            {proposals.length === 0 ? (
              <Alert severity="info">
                Generate interventions first to create campaign proposals.
              </Alert>
            ) : (
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                      <TableCell sx={{ fontWeight: 600 }}>Proposal</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Budget</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>ROI</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Timeline</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Risk Level</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(proposals || []).map((proposal) => (
                      <TableRow key={proposal.id}>
                        <TableCell>
                          <Typography variant="body1" fontWeight="bold">
                            {proposal.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {proposal.executiveSummary.substring(0, 100)}...
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body1" fontWeight="bold">
                            {formatCurrency(proposal.budget)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <TrendingUp color="success" />
                            <Typography variant="body1" fontWeight="bold" color="success.main">
                              {proposal.roi.expected.toFixed(1)}x
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body1">
                            {proposal.timeline} days
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={proposal.riskAssessment.technical || 'Low'}
                            size="small"
                            color={proposal.riskAssessment.technical === 'high' ? 'error' : 'success'}
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Assessment />}
                          >
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Grid>
        </Grid>
      )}

      {activeTab === 2 && analytics && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Channel Effectiveness
                </Typography>
                <Box sx={{ mt: 2 }}>
                  {(analytics?.trends?.channelEffectiveness || []).map((channel, index) => (
                    <Box key={channel.channel} sx={{ mb: 2 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                        <Typography variant="body2">
                          {channel.channel}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                          {channel.effectiveness}%
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          width: '100%',
                          height: 8,
                          backgroundColor: '#e0e0e0',
                          borderRadius: 1,
                          overflow: 'hidden'
                        }}
                      >
                        <Box
                          sx={{
                            width: `${channel.effectiveness}%`,
                            height: '100%',
                            backgroundColor: `hsl(${(channel.effectiveness * 1.2)}, 70%, 45%)`,
                            transition: 'width 0.3s ease'
                          }}
                        />
                      </Box>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Top Performing Wards
                </Typography>
                <TableContainer sx={{ mt: 2 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Ward</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>Campaigns</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>Impact Score</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(analytics?.topPerformingWards || []).map((ward) => (
                        <TableRow key={ward.ward}>
                          <TableCell>{ward.ward}</TableCell>
                          <TableCell align="right">{ward.campaignCount}</TableCell>
                          <TableCell align="right">
                            <Chip
                              label={ward.avgImpact.toFixed(1)}
                              size="small"
                              color={ward.avgImpact > 8 ? 'success' : ward.avgImpact > 7 ? 'warning' : 'error'}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {activeTab === 3 && (
        <Typography variant="h6" color="text.secondary">
          Performance insights and detailed analytics coming soon...
        </Typography>
      )}

      {/* Intervention Details Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedIntervention?.title}
          <Chip
            label={selectedIntervention?.type}
            color={getInterventionColor(selectedIntervention?.type || '') as any}
            size="small"
            sx={{ ml: 2 }}
          />
        </DialogTitle>
        <DialogContent>
          {selectedIntervention && (
            <>
              <Typography variant="body1" sx={{ mb: 3 }}>
                {selectedIntervention.description}
              </Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Budget Breakdown</Typography>
                  {(selectedIntervention?.budget?.breakdown || []).map((item, index) => (
                    <Box key={index} sx={{ mb: 1 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2">{item.category}</Typography>
                        <Typography variant="body2" fontWeight="bold">
                          {formatCurrency(item.amount)} ({item.percentage}%)
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Implementation Timeline</Typography>
                  <Stepper orientation="vertical" sx={{ mt: 2 }}>
                    {(selectedIntervention?.timeline?.phases || []).map((phase, index) => (
                      <Step key={phase.id} active>
                        <StepLabel>
                          {phase.name} ({phase.duration} days)
                        </StepLabel>
                      </Step>
                    ))}
                  </Stepper>
                </Grid>
                
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Expected Impact</Typography>
                  <Accordion>
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Typography variant="body1" fontWeight="bold">Short-term Metrics</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <ul>
                        {(selectedIntervention?.expectedImpact?.shortTerm?.metrics || []).map((metric, index) => (
                          <li key={index}>{metric}</li>
                        ))}
                      </ul>
                    </AccordionDetails>
                  </Accordion>
                  
                  <Accordion>
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Typography variant="body1" fontWeight="bold">Long-term Metrics</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <ul>
                        {(selectedIntervention?.expectedImpact?.longTerm?.metrics || []).map((metric, index) => (
                          <li key={index}>{metric}</li>
                        ))}
                      </ul>
                    </AccordionDetails>
                  </Accordion>
                </Grid>
              </Grid>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
          <Button variant="contained" color="primary">
            Launch Campaign
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CampaignIntelligence;
