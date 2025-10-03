import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  CircularProgress,
  Badge,
  Tooltip,
  Switch,
  FormControlLabel,
  Divider,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  ListItemIcon,
  Avatar,
  Stack,
  CardActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow
} from '@mui/material';
import {
  Campaign,
  PlayArrow,
  Pause,
  CheckCircle,
  Cancel,
  Edit,
  Visibility,
  Schedule,
  TrendingUp,
  People,
  Map,
  Settings,
  Refresh,
  Download,
  Upload,
  Add,
  ExpandMore,
  Warning,
  CheckCircleOutline,
  ErrorOutline,
  InfoOutlined,
  Autorenew,
  ContentCopy,
  Share,
  Analytics,
  LocationOn,
  Public,
  FilterList,
  Search
} from '@mui/icons-material';
import { api } from '../../services/api';

// Campaign Interfaces
interface CampaignTemplate {
  id: string;
  name: string;
  description: string;
  type: 'alert' | 'update' | 'assurance';
  priority: 'high' | 'medium' | 'low';
  channels: string[];
  languages: string[];
  estimatedDuration: string;
  contentFields: string[];
}

interface RunningCampaign {
  id: string;
  title: string;
  status: 'active' | 'paused' | 'completed' | 'failed';
  startDate: string;
  endDate: string | null;
  targetAudience: {
    ward: string;
    estimatedReach: number;
    demographics: string[];
  };
  channels: {
    platform: string;
    status: string;
    messagesSent: number;
    responseRate: number;
  }[];
  metrics: {
    reach: number;
    engagement: number;
    conversions: number;
    effectiveness: number;
  };
  template: CampaignTemplate;
  customizations: any;
}

interface CampaignSuggestion {
  id: string;
  title: string;
  reason: any;
  context: {
    ward: string;
    category: string;
    streets: string[];
  };
  recommended: {
    templates: string[];
    priority: string;
    estimated_reach: number;
    languages: string[];
  };
}

interface CampaignPerformance {
  campaignId: string;
  name: string;
  period: {
    start_date: string;
    end_date: string;
  };
  metrics: {
    reach: number;
    engagement_rate: number;
    conversion_rate: number;
    effectiveness_score: number;
  };
}

const CampaignManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [suggestions, setSuggestions] = useState<CampaignSuggestion[]>([]);
  const [runningCampaigns, setRunningCampaigns] = useState<RunningCampaign[]>([]);
  const [templates] = useState<CampaignTemplate[]>([
    {
      id: 'alert_water',
      name: 'Water Service Alert',
      description: 'Alert residents about water service interruptions',
      type: 'alert',
      priority: 'high',
      channels: ['sms', 'email', 'social'],
      languages: ['English', 'Afrikaans', 'Xhosa'],
      estimatedDuration: 'Immediate notification',
      contentFields: ['area', 'duration', 'alternatives']
    },
    {
      id: 'update_progress',
      name: 'Service Update',
      description: 'Update residents on service progress',
      type: 'update',
      priority: 'medium',
      channels: ['email', 'social'],
      languages: ['English', 'Afrikaans'],
      estimatedDuration: 'On-going updates',
      contentFields: ['progress', 'next_steps', 'timeline']
    },
    {
      id: 'assurance_sla',
      name: 'SLA Compliance Assurance',
      description: 'Assure compliance with service level agreements',
      type: 'assurance',
      priority: 'medium',
      channels: ['email', 'social'],
      languages: ['English'],
      estimatedDuration: 'Regular intervals',
      contentFields: ['sla_status', 'performance', 'commitments']
    }
  ]);
  const [performanceData, setPerformanceData] = useState<CampaignPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState(0);

  // Dialog states
  const [approveDialog, setApproveDialog] = useState<CampaignSuggestion | null>(null);
  const [customizeDialog, setCustomizeDialog] = useState<CampaignSuggestion | null>(null);
  const [newCampaignDialog, setNewCampaignDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<CampaignTemplate | null>(null);

  const fetchCampaignData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch campaign suggestions
      const suggestionsResponse = await api.get('/sdi/campaign-suggestions');
      if (suggestionsResponse.data.success) {
        setSuggestions(suggestionsResponse.data.data.suggestions || []);
      }

      // Fetch campaign performance
      const performanceResponse = await api.get('/analytics/campaign-performance');
      if (performanceResponse.data.success) {
        setPerformanceData(performanceResponse.data.data);
      }

      // Mock running campaigns data
      setRunningCampaigns([
        {
          id: 'camp-001',
          title: 'Water Service Alert - Ward 12',
          status: 'active',
          startDate: '2024-01-15T08:00:00Z',
          endDate: null,
          targetAudience: {
            ward: 'Ward 12',
            estimatedReach: 15000,
            demographics: ['All residents']
          },
          channels: [
            { platform: 'SMS', status: 'active', messagesSent: 12450, responseRate: 12.5 },
            { platform: 'Email', status: 'active', messagesSent: 8900, responseRate: 8.2 },
            { platform: 'Social', status: 'active', messagesSent: 5670, responseRate: 15.3 }
          ],
          metrics: {
            reach: 12450,
            engagement: 12.5,
            conversions: 1560,
            effectiveness: 85.2
          },
          template: templates[0],
          customizations: {}
        } as RunningCampaign
      ]);

    } catch (error) {
      console.error('Error fetching campaign data:', error);
      setError('Failed to load campaign data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaignData();
  }, []);

  const handleApproveCampaign = async (suggestion: CampaignSuggestion) => {
    try {
      const response = await api.post(`/sdi/campaigns/${suggestion.id}/accept`, {
        approved: true,
        customizations: approveDialog?.recommended || {}
      });

      if (response.data.success) {
        setSuccess('Campaign approved and scheduled successfully!');
        setApproveDialog(null);
        fetchCampaignData();
      }
    } catch (error) {
      console.error('Error approving campaign:', error);
      setError('Failed to approve campaign. Please try again.');
    }
  };

  const handleRejectCampaign = async (suggestionId: string) => {
    try {
      const response = await api.post(`/sdi/campaigns/${suggestionId}/accept`, {
        approved: false
      });

      if (response.data.success) {
        setSuccess('Campaign suggestion rejected.');
        fetchCampaignData();
      }
    } catch (error) {
      console.error('Error rejecting campaign:', error);
      setError('Failed to reject campaign. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'paused': return 'warning';
      case 'completed': return 'info';
      case 'failed': return 'error';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  if (loading ? !runningCampaigns.length : false) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Loading Campaign Management...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main', fontFamily: 'Inter, system-ui, sans-serif' }}>
          🎯 Campaign Management Center
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Tooltip title="Refresh Campaign Data">
            <IconButton onClick={fetchCampaignData} disabled={loading}>
              <Refresh />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setNewCampaignDialog(true)}
            sx={{ borderRadius: 2 }}
          >
            Create New Campaign
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Tab Navigation */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <div style={{ display: 'flex', gap: '24px' }}>
          <Button
            variant={selectedTab === 0 ? 'contained' : 'text'}
            onClick={() => setSelectedTab(0)}
            startIcon={<Autorenew />}
            sx={{ mb: 2 }}
          >
            Suggestions ({suggestions.length})
          </Button>
          <Button
            variant={selectedTab === 1 ? 'contained' : 'text'}
            onClick={() => setSelectedTab(1)}
            startIcon={<PlayArrow />}
            sx={{ mb: 2 }}
          >
            Active Campaigns ({runningCampaigns.length})
          </Button>
          <Button
            variant={selectedTab === 2 ? 'contained' : 'text'}
            onClick={() => setSelectedTab(2)}
            startIcon={<Analytics />}
            sx={{ mb: 2 }}
          >
            Performance
          </Button>
          <Button
            variant={selectedTab === 3 ? 'contained' : 'text'}
            onClick={() => setSelectedTab(3)}
            startIcon={<Autorenew />}
            sx={{ mb: 2 }}
          >
            Templates
          </Button>
        </div>
      </Box>

      {/* Campaign Suggestions Tab */}
      {selectedTab === 0 && (
        <Box>
          {suggestions.length === 0 ? (
            <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
              <Campaign sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                No campaign suggestions available
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                New suggestions will appear here when hotspot analysis identifies opportunities
              </Typography>
            </Card>
          ) : (
            <Grid container spacing={3}>
              {suggestions.map((suggestion) => (
                <Grid item xs={12} md={6} lg={4} key={suggestion.id}>
                  <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Typography variant="h6" fontWeight="bold" sx={{ flexGrow: 1 }}>
                          {suggestion.title}
                        </Typography>
                        <Chip 
                          label={suggestion.recommended.priority}
                          color={getPriorityColor(suggestion.recommended.priority) as any}
                          size="small"
                        />
                      </Box>
                      
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        <strong>Ward:</strong> {suggestion.context.ward}</Typography>
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        <strong>Category:</strong> {suggestion.context.category}
                      </Typography>
                      
                      <Box sx={{ mb: 2 }}>
                        <Avatar sx={{ width: '100%', height: 120, mb: 2, bgcolor: 'primary.main' }}>
                          <Map sx={{ fontSize: 40 }} />
                        </Avatar>
                        <Typography variant="body2">
                          <strong>Target Streets:</strong> {suggestion.context.streets.slice(0, 3).join(', ')}
                          {suggestion.context.streets.length > 3 && '...'}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2">
                          <strong>Suggested Templates:</strong>
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                          {suggestion.recommended.templates.map((template, index) => (
                            <Chip key={index} label={template} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </Box>
                      
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2">
                          <strong>Estimated Reach:</strong> {suggestion.recommended.estimated_reach.toLocaleString()} residents
                        </Typography>
                      </Box>
                      
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2">
                          <strong>Languages:</strong> {suggestion.recommended.languages.join(', ')}
                        </Typography>
                      </Box>
                    </CardContent>
                    
                    <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                      <Stack spacing={1}>
                        <Button 
                          variant="contained" 
                          size="small" 
                          color="primary"
                          onClick={() => {
                            setApproveDialog(suggestion);
                            handleApproveCampaign(suggestion);
                          }}
                          disabled={loading}
                        >
                          Approve
                        </Button>
                        <Button 
                          variant="outlined" 
                          size="small"
                          onClick={() => setCustomizeDialog(suggestion)}
                        >
                          Customize
                        </Button>
                      </Stack>
                      <Button 
                        variant="text" 
                        size="small" 
                        color="error"
                        onClick={() => handleRejectCampaign(suggestion.id)}
                        disabled={loading}
                      >
                        Reject
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      )}

      {/* Active Campaigns Tab */}
      {selectedTab === 1 && (
        <Grid container spacing={3}>
          {runningCampaigns.map((campaign) => (
            <Grid item xs={12} lg={6} key={campaign.id}>
              <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                    <Typography variant="h6" fontWeight="bold" sx={{ flexGrow: 1 }}>
                      {campaign.title}
                    </Typography>
                    <Chip 
                      label={campaign.status}
                      color={getStatusColor(campaign.status) as any}
                      size="small"
                    />
                  </Box>

                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={6}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="h5" fontWeight="bold" color="primary.main">
                          {campaign.metrics.reach.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Reach
                        </Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={6}>
                      <Paper sx={{ p: 2, textAlign: 'center' }}>
                        <Typography variant="h5" fontWeight="bold" color="success.main">
                          {campaign.metrics.effectiveness}%
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Effectiveness
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>

                  <Typography variant="subtitle2" sx={{ mb: 2 }}>
                    Channel Performance:
                  </Typography>
                  
                  {campaign.channels.map((channel, index) => (
                    <Box key={index} sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {channel.platform}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {channel.responseRate}% response rate
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="caption" color="text.secondary">
                          Messages: {channel.messagesSent.toLocaleString()}
                        </Typography>
                        <Chip 
                          label={channel.status} 
                          size="small" 
                          color={channel.status === 'active' ? 'success' : 'default'}
                          variant="outlined"
                        />
                      </Box>
                    </Box>
                  ))}

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="body2" color="text.secondary">
                    <strong>Target:</strong> {campaign.targetAudience.ward} ({campaign.targetAudience.estimatedReach.toLocaleString()} residents)
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Started:</strong> {new Date(campaign.startDate).toLocaleDateString()}
                  </Typography>
                </CardContent>

                <CardActions sx={{ justifyContent: 'space-between', px: 2 }}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <IconButton color="primary" size="small">
                      <Visibility />
                    </IconButton>
                    <IconButton color="primary" size="small">
                      <Edit />
                    </IconButton>
                    <IconButton color="secondary" size="small">
                      <Analytics />
                    </IconButton>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    {campaign.status === 'active' ? (
                      <IconButton color="warning" size="small">
                        <Pause />
                      </IconButton>
                    ) : (
                      <IconButton color="success" size="small">
                        <PlayArrow />
                      </IconButton>
                    )}
                    <IconButton color="error" size='small'>
                      <Cancel />
                    </IconButton>
                  </Box>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Performance Tab */}
      {selectedTab === 2 && (
        <Box>
          <Typography variant="h6" sx={{ mb: 3 }}>
            Campaign Performance Analytics
          </Typography>
          
          <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Campaign</TableCell>
                  <TableCell>Period</TableCell>
                  <TableCell>Reach</TableCell>
                  <TableCell>Engagement</TableCell>
                  <TableCell>Conversion</TableCell>
                  <TableCell>Effectiveness</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {performanceData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} sx={{ textAlign: 'center', py: 4 }}>
                      <Typography color="text.secondary">
                        No performance data available
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  performanceData.map((performance) => (
                    <TableRow key={performance.campaignId}>
                      <TableCell>{performance.name}</TableCell>
                      <TableCell>
                        {new Date(performance.period.start_date).toLocaleDateString()} - 
                        {new Date(performance.period.end_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{performance.metrics.reach.toLocaleString()}</TableCell>
                      <TableCell>{performance.metrics.engagement_rate}%</TableCell>
                      <TableCell>{performance.metrics.conversion_rate}%</TableCell>
                      <TableCell>
                        <Chip 
                          label={`${performance.metrics.effectiveness_score}%`}
                          color={performance.metrics.effectiveness_score >= 80 ? 'success' : 
                                performance.metrics.effectiveness_score >= 60 ? 'warning' : 'error'}
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {/* Templates Tab */}
      {selectedTab === 3 && (
        <Grid container spacing={3}>
          {templates.map((template) => (
            <Grid item xs={12} md={6} lg={4} key={template.id}>
              <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h6" fontWeight="bold">
                      {template.name}
                    </Typography>
                    <Chip 
                      label={template.type}
                      color={template.type === 'alert' ? 'error' : template.type === 'update' ? 'warning' : 'info'}
                      size="small"
                    />
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    {template.description}
                  </Typography>

                  <Accordion>
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Typography variant="subtitle2">Channel Details</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Typography variant="body2" sx={{ mb: 1 }}><strong>Platforms:</strong> {template.channels.join(', ')}</Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}><strong>Languages:</strong> {template.languages.join(', ')}</Typography>
                      <Typography variant="body2"><strong>Duration:</strong> {template.estimatedDuration}</Typography>
                    </AccordionDetails>
                  </Accordion>

                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Required Content Fields:
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {template.contentFields.map((field, index) => (
                        <Chip key={index} label={field} size="small" variant="outlined" />
                      ))}
                    </Box>
                  </Box>
                </CardContent>

                <CardActions>
                  <Button 
                    variant="contained" 
                    fullWidth
                    onClick={() => {
                      setSelectedTemplate(template);
                      setNewCampaignDialog(true);
                    }}
                  >
                    Use Template
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Approve Campaign Dialog */}
      <Dialog open={!!approveDialog} onClose={() => setApproveDialog(null)} maxWidth="md" fullWidth>
        <DialogTitle>Approve Campaign Suggestion</DialogTitle>
        <DialogContent>
          {approveDialog && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                {approveDialog.title}
              </Typography>
              <Typography variant="body2" sx={{ mb: 3 }}>
                This campaign will be automatically generated and scheduled based on the suggested template.
              </Typography>
              
              <Box sx={{ backgroundColor: 'grey.100', p: 2, borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Campaign Details:
                </Typography>
                <Typography variant="body2">Ward: {approveDialog.context.ward}</Typography>
                <Typography variant="body2">Category: {approveDialog.context.category}</Typography>
                <Typography variant="body2">Estimated Reach: {approveDialog.recommended.estimated_reach.toLocaleString()} residents</Typography>
                <Typography variant="body2">Priority: {approveDialog.recommended.priority}</Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApproveDialog(null)}>Cancel</Button>
          <Button onClick={() => handleApproveCampaign(approveDialog!)} variant="contained">
            Approve & Deploy
          </Button>
        </DialogActions>
      </Dialog>

      {/* Customize Campaign Dialog */}
      <Dialog open={!!customizeDialog} onClose={() => setCustomizeDialog(null)} maxWidth="md" fullWidth>
        <DialogTitle>Customize Campaign</DialogTitle>
        <DialogContent>
          {customizeDialog && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" sx={{ mb: 3 }}>
                Customize the campaign parameters before approving.
              </Typography>
              
              <TextField
                label="Campaign Title"
                defaultValue={customizeDialog.title}
                fullWidth
                sx={{ mb: 2 }}
              />
              
              <TextField
                label="Description"
                multiline
                rows={3}
                fullWidth
                sx={{ mb: 2 }}
              />

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Priority</InputLabel>
                <Select
                  value={customizeDialog.recommended.priority}
                  label="Priority"
                >
                  <MenuItem value="high">High</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="low">Low</MenuItem>
                </Select>
              </FormControl>

              <TextField
                label="Estimated Reach"
                type="number"
                defaultValue={customizeDialog.recommended.estimated_reach}
                fullWidth
                sx={{ mb: 2 }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCustomizeDialog(null)}>Cancel</Button>
          <Button variant="contained">Save Customizations</Button>
        </DialogActions>
      </Dialog>

      {/* New Campaign Dialog */}
      <Dialog open={newCampaignDialog} onClose={() => setNewCampaignDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Campaign</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" sx={{ mb: 3 }}>
              Create a new campaign from templates or custom specifications.
            </Typography>
            
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Template</InputLabel>
              <Select
                value={selectedTemplate?.id || ''}
                label="Template"
                onChange={(e) => {
                  const template = templates.find(t => t.id === e.target.value);
                  setSelectedTemplate(template || null);
                }}
              >
                {templates.map((template) => (
                  <MenuItem key={template.id} value={template.id}>
                    {template.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {selectedTemplate && (
              <>
                <TextField
                  label="Campaign Title"
                  fullWidth
                  sx={{ mb: 2 }}
                />
                
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Target Ward</InputLabel>
                  <Select label="Target Ward">
                    <MenuItem value="ward-12">Ward 12</MenuItem>
                    <MenuItem value="ward-25">Ward 25</MenuItem>
                    <MenuItem value="ward-31">Ward 31</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  label="Estimated Reach"
                  type="number"
                  fullWidth
                  sx={{ mb: 2 }}
                />
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNewCampaignDialog(false)}>Cancel</Button>
          <Button variant="contained">Create Campaign</Button>
        </DialogActions>
      </Dialog>

      {/* Success/Error Snackbars */}
      <Snackbar open={!!success} autoHideDuration={6000} onClose={() => setSuccess(null)}>
        <Alert onClose={() => setSuccess(null)} severity="success" variant="filled">
          {success}
        </Alert>
      </Snackbar>

      <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError(null)}>
        <Alert onClose={() => setError(null)} severity="error" variant="filled">
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CampaignManagement;
