import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  CircularProgress,
  Alert,
  Button,
  Chip,
  IconButton,
  Tooltip,
  Paper,
  LinearProgress,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel
} from '@mui/material';
import {
  Refresh,
  Settings,
  Download,
  Timeline,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Warning,
  Error,
  Info,
  Map,
  Campaign,
  Analytics,
  People,
  Schedule
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  PolarRadiusAxis,
  PolarGrid
} from 'recharts';
import { api } from '../../services/api';

// SDI Data Interfaces
interface SDIVolumes {
  new: number;
  open: number;
  closed: number;
  total_processed: number;
}

interface SDIResponsiveness {
  first_response_time: {
    avg: number;
    median: number;
    p90: number;
  };
  time_to_resolution: {
    avg: number;
    median: number;
    p90: number;
  };
  sample_size: {
    first_response: number;
    resolution: number;
  };
}

interface SDIReliability {
  sla_on_time_percentage: number;
  sla_threshold_minutes: number;
  reopen_percentage: number;
  reopened_tickets: number;
  sla_compliant: number;
  total_closed: number;
}

interface SDIRecurrence {
  recurrence_index: number;
  recurrent_locations: number;
  total_locations: number;
  total_recurrences: number;
}

interface SDITimeframe {
  from: string;
  to: string;
}

interface SDIData {
  timeframe: SDITimeframe;
  volumes: SDIVolumes;
  responsiveness: SDIResponsiveness;
  reliability: SDIReliability;
  recurrence: SDIRecurrence;
  generated_at: string;
}

interface HotspotData {
  id: string;
  description?: string;
  properties: {
    ward: string;
    coordinates: [number, number];
    severity: "high" | "medium" | "low";
    complaint_count: number;
    categories: string[];
    alg: string;
    index: number;
    area?: number;
  };
  geometry: {
    type: string;
    coordinates: number[][];
  };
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

// Chart Colors
const COLORS = ['#1976d2', '#dc004e', '#2e7d32', '#ed6c02', '#9c27b0', '#00acc1'];

const SDIDashboard: React.FC = () => {
  const [sdiData, setSDIData] = useState<SDIData | null>(null);
  const [hotspots, setHotspots] = useState<HotspotData[]>([]);
  const [campaignSuggestions, setCampaignSuggestions] = useState<CampaignSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('24h');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Fetch SDI data
  const fetchSDIData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch SDI KPIs
      const sdiResponse = await api.get('/sdi/kpis');
      if (sdiResponse.data.success) {
        setSDIData(sdiResponse.data.data);
      }

      // Fetch hotspots
      const hotspotResponse = await api.get('/sdi/map/hotspots');
      if (hotspotResponse.data.success) {
        setHotspots(hotspotResponse.data.data.features || []);
      }

      // Fetch campaign suggestions
      const campaignResponse = await api.get('/sdi/campaign-suggestions');
      if (campaignResponse.data.success) {
        setCampaignSuggestions(campaignResponse.data.data.suggestions || []);
      }

      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error fetching SDI data:', error);
      setError('Failed to load SDI data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Auto refresh effect
  useEffect(() => {
    fetchSDIData();

    let intervalId: NodeJS.Timeout | null = null;
    if (autoRefresh) {
      intervalId = setInterval(fetchSDIData, 5 * 60 * 1000); // 5 minutes
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [autoRefresh]);

  // Metric Card Component
  const MetricCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    color: string;
    trend?: number;
    loading?: boolean;
  }> = ({ title, value, subtitle, icon, color, trend, loading = false }) => (
    <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
      <CardContent>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
              {title}
            </Typography>
            {loading ? (
              <CircularProgress size={24} />
            ) : (
              <>
                <Typography variant="h4" fontWeight="bold" color={color}>
                  {value}
                </Typography>
                {subtitle && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {subtitle}
                  </Typography>
                )}
                {trend !== undefined && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                    {trend >= 0 ? (
                      <TrendingUp sx={{ fontSize: 16, color: trend > 0 ? '#2e7d32' : '#757575' }} />
                    ) : (
                      <TrendingDown sx={{ fontSize: 16, color: '#dc004e' }} />
                    )}
                    <Typography variant="caption" sx={{ ml: 0.5 }}>
                      {Math.abs(trend).toFixed(1)}% from previous period
                    </Typography>
                  </Box>
                )}
              </>
            )}
          </div>
          <Box sx={{ color: color, opacity: 0.7 }}>
            {icon}
          </Box>
        </div>
      </CardContent>
    </Card>
  );

  // SLA Compliance Gauge
  const SLAComplianceGauge: React.FC<{ value: number; threshold: number; title: string }> = ({ value, threshold, title }) => {
    const data = [
      {
        name: 'SLA Compliance',
        value: Math.min(value, 100),
        fill: value >= threshold ? '#2e7d32' : value >= threshold * 0.8 ? '#ed6c02' : '#dc004e'
      }
    ];

    return (
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
          {title}
        </Typography>
        <ResponsiveContainer width="100%" height={150}>
          <RadialBarChart cx="50%" cy="50%" innerRadius={40} outerRadius={80} barSize={10} data={data} startAngle={90} endAngle={-270}>
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar label={{ position: "insideStart", fill: "#fff" }} background dataKey="value" />
          </RadialBarChart>
        </ResponsiveContainer>
        <Typography variant="body2" color="text.secondary">
          Target: {threshold}%
        </Typography>
      </Box>
    );
  };

  // Hotspots Severity Stats
  const hotspotStats = hotspots.reduce((acc, hotspot) => {
    const severity = hotspot.properties.severity;
    acc[severity] = (acc[severity] || 0) + 1;
    acc.total = (acc.total || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (loading && !sdiData) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Loading SDI Dashboard...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main', fontFamily: 'Inter, system-ui, sans-serif' }}>
          📊 Service Delivery Intelligence (SDI) Dashboard
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </Typography>
          <FormControl size="small">
            <InputLabel>Timeframe</InputLabel>
            <Select
              value={selectedTimeframe}
              label="Timeframe"
              onChange={(e) => setSelectedTimeframe(e.target.value)}
            >
              <MenuItem value="1h">Last Hour</MenuItem>
              <MenuItem value="24h">Last 24 Hours</MenuItem>
              <MenuItem value="7d">Last 7 Days</MenuItem>
              <MenuItem value="30d">Last 30 Days</MenuItem>
            </Select>
          </FormControl>
          <FormControlLabel
            control={
              <Switch checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} />
            }
            label="Auto-refresh"
          />
          <Tooltip title="Refresh Now">
            <IconButton onClick={fetchSDIData} disabled={loading}>
              <Refresh />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Executive KPI Overview */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="New Complaints"
            value={sdiData?.volumes.new || 0}
            subtitle="24 hour period"
            icon={<Timeline sx={{ fontSize: 40 }} />}
            color="#1976d2"
            trend={+12.5}
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="Currently Open"
            value={sdiData?.volumes.open || 0}
            subtitle="Active complaints"
            icon={<Warning sx={{ fontSize: 40 }} />}
            color="#ed6c02"
            trend={-3.2}
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="Recent Closed"
            value={sdiData?.volumes.closed || 0}
            subtitle="24 hour period"
            icon={<CheckCircle sx={{ fontSize: 40 }} />}
            color="#2e7d32"
            trend={+8.7}
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="Active Hotspots"
            value={hotspotStats.total || 0}
            subtitle="Geographic clusters"
            icon={<Map sx={{ fontSize: 40 }} />}
            color="#dc004e"
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Metrics Analysis Row */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
            <CardContent>
              <SLAComplianceGauge
                value={sdiData?.reliability.sla_on_time_percentage || 0}
                threshold={80}
                title="SLA Compliance Rate"
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                Target: 1440 minutes (24h)
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Average Response Time
              </Typography>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" fontWeight="bold" color="primary.main">
                  {Math.round(sdiData?.responsiveness.first_response_time.avg || 0)}m
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  First Response
                </Typography>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" display="block">
                    Median: {Math.round(sdiData?.responsiveness.first_response_time.median || 0)}m
                  </Typography>
                  <Typography variant="caption" display="block">
                    P90: {Math.round(sdiData?.responsiveness.first_response_time.p90 || 0)}m
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Resolution Time
              </Typography>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" fontWeight="bold" color="success.main">
                  {Math.round(sdiData?.responsiveness.time_to_resolution.avg || 0)}h
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Time to Resolution
                </Typography>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" display="block">
                    Median: {Math.round(sdiData?.responsiveness.time_to_resolution.median || 0)}h
                  </Typography>
                  <Typography variant="caption" display="block">
                    P90: {Math.round(sdiData?.responsiveness.time_to_resolution.p90 || 0)}h
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                Recurrence Index
              </Typography>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h3" fontWeight="bold" color="warning.main">
                  {Number(sdiData?.recurrence.recurrence_index || 0).toFixed(1)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Recurring Issues Score
                </Typography>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" display="block">
                    Locations: {sdiData?.recurrence.recurrent_locations || 0}
                  </Typography>
                  <Typography variant="caption" display="block">
                    Recurrences: {sdiData?.recurrence.total_recurrences || 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Detailed Analytics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Responsiveness Analysis */}
        <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                  ⚡ Service Responsiveness Analysis
                </Typography>
                <Box sx={{ height: 300, mt: 2 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      {
                        metric: 'First Response',
                        avg: sdiData?.responsiveness.first_response_time?.avg || 0,
                        median: sdiData?.responsiveness.first_response_time?.median || 0,
                        p90: sdiData?.responsiveness.first_response_time?.p90 || 0
                      },
                      {
                        metric: 'Resolution',
                        avg: sdiData?.responsiveness.time_to_resolution?.avg || 0,
                        median: sdiData?.responsiveness.time_to_resolution?.median || 0,
                        p90: sdiData?.responsiveness.time_to_resolution?.p90 || 0
                      }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="metric" />
                      <YAxis />
                      <RechartsTooltip />
                      <Bar dataKey="avg" fill="#1976d2" name="Average" />
                      <Bar dataKey="median" fill="#dc004e" name="Median" />
                      <Bar dataKey="p90" fill="#ed6c02" name="P90" />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Sample Size: {sdiData?.responsiveness.sample_size.first_response || 0} first responses, {sdiData?.responsiveness.sample_size.resolution || 0} resolutions
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

        {/* Hotspots Overview */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                🗺️ Geographic Hotspots Distribution
              </Typography>
              <Box sx={{ height: 300, mt: 2 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'High Severity', value: hotspotStats.high || 0, fill: '#dc2626' },
                        { name: 'Medium Severity', value: hotspotStats.medium || 0, fill: '#f59e0b' },
                        { name: 'Low Severity', value: hotspotStats.low || 0, fill: '#10b981' }
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {[hotspotStats.high || 0, hotspotStats.medium || 0, hotspotStats.low || 0].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={[COLORS[index], '#f59e0b', '#10b981'][index]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              <Box sx={{ mt: 2 }}>
                <Typography variant="caption" color="text.secondary">
                  Total hotspots: {hotspotStats.total || 0} clusters detected
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Reliability Analytics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                🎯 Service Reliability Metrics
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Box sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2">SLA Compliance</Typography>
                    <Typography variant="body2">{sdiData?.reliability.sla_on_time_percentage || 0}%</Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={sdiData?.reliability.sla_on_time_percentage || 0}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: '#f5f5f5',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 4,
                        backgroundColor: (sdiData?.reliability.sla_on_time_percentage || 0) >= 80 ? '#2e7d32' : '#dc004e'
                      }
                    }}
                  />
                </Box>
                
                <Box sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2">Reopen Rate</Typography>
                    <Typography variant="body2">{sdiData?.reliability.reopen_percentage || 0}%</Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={sdiData?.reliability.reopen_percentage || 0}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: '#f5f5f5',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 4,
                        backgroundColor: (sdiData?.reliability.reopen_percentage || 0) <= 20 ? '#2e7d32' : '#dc004e'
                      }
                    }}
                  />
                </Box>

                <Grid container spacing={2} sx={{ mt: 2 }}>
                  <Grid item xs={6}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h6" fontWeight="bold" color="primary.main">
                        {sdiData?.reliability.sla_compliant || 0}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        SLA Compliant
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={6}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h6" fontWeight="bold" color="warning.main">
                        {sdiData?.reliability.reopened_tickets || 0}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Reopened Tickets
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                🔄 Recurrence Intelligence
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Typography variant="h2" fontWeight="bold" color="warning.main">
                    {Number(sdiData?.recurrence.recurrence_index || 0).toFixed(1)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Recurrence Score (0-10 scale)
                  </Typography>
                </Box>

                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h6" fontWeight="bold">
                        {sdiData?.recurrence.recurrent_locations || 0}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Recurrent Locations
                      </Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={6}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h6" fontWeight="bold">
                        {sdiData?.recurrence.total_recurrences || 0}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Total Recurrences
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 2 }} />

                <Typography variant="body2" color="text.secondary">
                  Threshold: 30 days detection window
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total locations analyzed: {sdiData?.recurrence.total_locations || 0}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Campaign Suggestions */}
      {campaignSuggestions.length > 0 && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              💡 Auto-Generated Campaign Suggestions
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {campaignSuggestions.length} intelligent campaigns ready for review
            </Typography>
            
            <Grid container spacing={2}>
              {campaignSuggestions.map((suggestion) => (
                <Grid item xs={12} md={6} key={suggestion.id}>
                  <Paper sx={{ p: 3, height: '100%' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="h6" fontWeight="bold">
                        {suggestion.title}
                      </Typography>
                      <Chip 
                        label={suggestion.recommended.priority}
                        color={suggestion.recommended.priority === 'high' ? 'error' : suggestion.recommended.priority === 'medium' ? 'warning' : 'success'}
                        size="small"
                      />
                    </Box>
                    
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      <strong>Ward:</strong> {suggestion.context.ward}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      <strong>Category:</strong> {suggestion.context.category}
                    </Typography>
                    
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2">
                        <strong>Templates:</strong> {suggestion.recommended.templates.join(', ')}
                      </Typography>
                    </Box>
                    
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2">
                        <strong>Estimated Reach:</strong> {suggestion.recommended.estimated_reach.toLocaleString()} residents
                      </Typography>
                    </Box>
                    
                    <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                      <Button variant="contained" size="small" color="primary">
                        Approve
                      </Button>
                      <Button variant="outlined" size="small">
                        Customize
                      </Button>
                      <Button variant="text" size="small" color="error">
                        Reject
                      </Button>
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Data Quality Information */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
            📋 Data Quality & System Status
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
                Analysis Timeframe
              </Typography>
              <Typography variant="body2" color="text.secondary">
                From: {sdiData?.timeframe?.from ? new Date(sdiData.timeframe.from).toLocaleString() : 'N/A'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                To: {sdiData?.timeframe?.to ? new Date(sdiData.timeframe.to).toLocaleString() : 'N/A'}
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
                Last Update
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {sdiData?.generated_at ? new Date(sdiData.generated_at).toLocaleString() : 'N/A'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Auto-refresh: {autoRefresh ? 'Enabled' : 'Disabled'}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

export default SDIDashboard;
