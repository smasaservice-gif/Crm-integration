import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  InputAdornment,
  Stack,
  Tabs,
  Tab
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Refresh,
  Warning,
  CheckCircle,
  Schedule,
  Search,
  FilterList,
  Clear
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
  LabelList
} from 'recharts';
import { api } from '../../services/api';
import HotspotAnalysis from './HotspotAnalysis';
import WardMap from './WardMap';
import ComprehensiveAnalytics from './ComprehensiveAnalytics';
import CampaignIntelligence from '../Campaigns/CampaignIntelligence';

interface AnalyticsData {
  // KPI Metrics
  kpis: {
    totalComplaints: number;
    slaMetPercentage: number;
    averageResolutionTime: number;
    openVsClosed: {
      open: number;
      closed: number;
    };
  };
  // Trend Data
  dailyTrend: Array<{
    date: string;
    complaints: number;
    resolved: number;
  }>;
  // Category Analysis
  topCategories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  // Department Resolution Rate Performance
  resolutionByDepartment: Array<{
    department: string;
    closedComplaints: number;
    totalComplaints: number;
    resolutionRate: number;
  }>;
  // Channel Analysis
  channelMix: Array<{
    channel: string;
    count: number;
    percentage: number;
  }>;
  // Area/Ward Analysis
  complaintsByArea: Array<{
    areaOfficialName: string;
    areaPropertyName: string;
    complaintCount: number;
    topCategory: string;
  }>;
  // Monthly comparison
  monthlyComparison: Array<{
    month: string;
    count: number;
    previousMonthCount: number;
    percentageChange: number;
  }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export const DataAnalytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('12m');
  const [selectedDataSource, setSelectedDataSource] = useState<string>('all');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedChannel, setSelectedChannel] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dataSources, setDataSources] = useState<Array<{
    id: string;
    name: string;
    type: string;
    recordCount: number;
    status: string;
    uploadedAt: string;
    uploadedBy: {
      firstName: string;
      lastName: string;
      email: string;
    };
  }>>([]);
  const [activeTab, setActiveTab] = useState(0);

  const fetchDataSources = async () => {
    try {
      const response = await api.get('/data/sources');
      if (response.data.success) {
        setDataSources(response.data.data.sources);
      }
    } catch (err: any) {
      console.error('Failed to fetch data sources:', err);
    }
  };

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (period) params.append('period', period);
      if (selectedDataSource && selectedDataSource !== 'all') {
        params.append('sourceId', selectedDataSource);
      }
      if (selectedArea) params.append('area', selectedArea);
      if (selectedDepartment && selectedDepartment !== 'all') params.append('department', selectedDepartment);
      if (selectedCategory && selectedCategory !== 'all') params.append('category', selectedCategory);
      if (selectedChannel && selectedChannel !== 'all') params.append('channel', selectedChannel);
      if (searchTerm) params.append('search', searchTerm);
      
      const response = await api.get(`/analytics/detailed?${params.toString()}`);
      if (response.data.success) {
        setAnalyticsData(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDataSources();
  }, []);

  useEffect(() => {
    fetchAnalyticsData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, selectedDataSource, selectedArea, selectedDepartment, selectedCategory, selectedChannel, searchTerm]);

  const clearFilters = () => {
    setSelectedArea(null);
    setSelectedDepartment('all');
    setSelectedCategory('all');
    setSelectedChannel('all');
    setSearchTerm('');
  };

  const hasActiveFilters = selectedArea || selectedDepartment !== 'all' || selectedCategory !== 'all' || selectedChannel !== 'all' || searchTerm;

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <LinearProgress />
        <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
          Loading analytics data...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" action={
          <IconButton color="inherit" size="small" onClick={fetchAnalyticsData}>
            <Refresh />
          </IconButton>
        }>
          {error}
        </Alert>
      </Box>
    );
  }

  if (!analyticsData) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          No analytics data available. Upload some files to see detailed analytics.
        </Alert>
      </Box>
    );
  }

  const formatPercentage = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(1)}%`;
  };

  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp color="error" />;
    if (value < 0) return <TrendingDown color="success" />;
    return <TrendingUp color="disabled" />;
  };

  const getTrendColor = (value: number) => {
    if (value > 0) return 'error';
    if (value < 0) return 'success';
    return 'default';
  };

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexShrink: 0 }}>
        <Typography 
          variant="h4" 
          sx={{ 
            color: 'primary.main',
            fontWeight: 600, // Semi-bold per SMAAS guide
            letterSpacing: '-0.02em', // tracking-tight
            lineHeight: 1.25, // leading-snug
            fontFamily: '"Inter", ui-sans-serif, system-ui',
          }}
        >
          Complaint Analytics
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Data Source</InputLabel>
            <Select
              value={selectedDataSource}
              label="Data Source"
              onChange={(e) => setSelectedDataSource(e.target.value)}
            >
              <MenuItem value="all">All Data Sources</MenuItem>
              {dataSources.map((source) => (
                <MenuItem key={source.id} value={source.id}>
                  {source.name} ({source.recordCount} records)
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Period</InputLabel>
            <Select
              value={period}
              label="Period"
              onChange={(e) => setPeriod(e.target.value)}
            >
              <MenuItem value="3m">Last 3 months</MenuItem>
              <MenuItem value="6m">Last 6 months</MenuItem>
              <MenuItem value="12m">Last 12 months</MenuItem>
              <MenuItem value="2y">Last 2 years</MenuItem>
            </Select>
          </FormControl>
          <IconButton onClick={fetchAnalyticsData} title="Refresh">
            <Refresh />
          </IconButton>
        </Box>
      </Box>

      {/* Global Filters */}
      <Card sx={{ mb: 3, borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <FilterList />
            Filters
            {hasActiveFilters && (
              <Chip
                label="Clear All"
                onClick={clearFilters}
                onDelete={clearFilters}
                color="primary"
                variant="outlined"
                size="small"
                icon={<Clear />}
              />
            )}
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Search Areas"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Department</InputLabel>
                <Select
                  value={selectedDepartment}
                  label="Department"
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                >
                  <MenuItem value="all">All Departments</MenuItem>
                  {(analyticsData?.resolutionByDepartment || []).map((dept) => (
                    <MenuItem key={dept.department} value={dept.department}>
                      {dept.department}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Category</InputLabel>
                <Select
                  value={selectedCategory}
                  label="Category"
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <MenuItem value="all">All Categories</MenuItem>
                  {(analyticsData?.topCategories || []).map((cat) => (
                    <MenuItem key={cat.category} value={cat.category}>
                      {cat.category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Channel</InputLabel>
                <Select
                  value={selectedChannel}
                  label="Channel"
                  onChange={(e) => setSelectedChannel(e.target.value)}
                >
                  <MenuItem value="all">All Channels</MenuItem>
                  {(analyticsData?.channelMix || []).map((channel) => (
                    <MenuItem key={channel.channel} value={channel.channel}>
                      {channel.channel}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Tabs Navigation */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, flexShrink: 0 }}>
        <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value)}>
          <Tab label="Overview" />
          <Tab label="Comprehensive Analytics" />
          <Tab label="Campaign Intelligence" />
          <Tab label="Hotspot Analysis" />
          <Tab label="Ward Map" />
          <Tab label="Performance Trends" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {activeTab === 1 && (
        <ComprehensiveAnalytics />
      )}

      {activeTab === 2 && (
        <CampaignIntelligence />
      )}

      {activeTab === 3 && (
        <HotspotAnalysis />
      )}

      {activeTab === 4 && (
        <WardMap />
      )}

      {activeTab === 5 && (
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Performance Trends
          </Typography>
          <Typography color="text.secondary">
            Performance trend analysis and forecasting will be available in future versions.
          </Typography>
        </Box>
      )}

      {activeTab === 0 && (
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* KPI Tiles */}
      <Grid container spacing={2} sx={{ mb: 2, flexShrink: 0 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ color: 'text.secondary', fontSize: '14px' }}>
                Total Complaints
              </Typography>
              <Typography variant="h3" color="primary" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                {analyticsData.kpis?.totalComplaints?.toLocaleString() || '0'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {selectedArea ? `in ${selectedArea}` : 'across all areas'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ color: 'text.secondary', fontSize: '14px' }}>
                SLA % Met
              </Typography>
              <Typography variant="h3" color="success.main" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                {analyticsData.kpis?.slaMetPercentage?.toFixed(1) || '0.0'}%
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <CheckCircle color="success" fontSize="small" />
                <Typography variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>
                  On-time resolution
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ color: 'text.secondary', fontSize: '14px' }}>
                Avg Resolution Time
              </Typography>
              <Typography variant="h3" color="warning.main" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                {analyticsData.kpis?.averageResolutionTime?.toFixed(1) || '0.0'}h
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <Schedule color="warning" fontSize="small" />
                <Typography variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>
                  Average hours
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ color: 'text.secondary', fontSize: '14px' }}>
                Open vs Closed
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="h4" color="error.main" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                    {analyticsData.kpis?.openVsClosed?.open || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">Open</Typography>
                </Box>
                <Box>
                  <Typography variant="h4" color="success.main" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                    {analyticsData.kpis?.openVsClosed?.closed || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">Closed</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Charts Section */}
      <Grid container spacing={2} sx={{ mb: 2, flex: 1 }}>
        {/* Daily Trend Chart */}
        <Grid item xs={12} lg={8}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Daily Complaints Trend
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={analyticsData.dailyTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 12 }}
                    stroke="#666"
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    stroke="#666"
                  />
                  <RechartsTooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="complaints" 
                    stackId="1"
                    stroke="#2563eb" 
                    fill="#2563eb"
                    fillOpacity={0.6}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="resolved" 
                    stackId="1"
                    stroke="#16a34a" 
                    fill="#16a34a"
                    fillOpacity={0.6}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Top Categories */}
        <Grid item xs={12} lg={4}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Top Categories
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analyticsData.topCategories?.slice(0, 8) || []} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} stroke="#666" />
                  <YAxis 
                    type="category" 
                    dataKey="category" 
                    tick={{ fontSize: 12 }} 
                    stroke="#666"
                    width={100}
                  />
                  <RechartsTooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Bar dataKey="count" fill="#2563eb" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* SLA Performance and Channel Analysis */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Resolution Rate by Department
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analyticsData.resolutionByDepartment || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="department" 
                    tick={{ fontSize: 12 }}
                    stroke="#666"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    stroke="#666"
                    domain={[0, 100]}
                  />
                  <RechartsTooltip 
                    formatter={(value: any) => [`${value.toFixed(1)}%`, 'Resolution Rate']}
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Bar dataKey="resolutionRate" fill="#10b981" radius={[4, 4, 0, 0]}>
                    <LabelList 
                      dataKey="resolutionRate" 
                      position="top" 
                      formatter={(value: number) => `${Number(value || 0).toFixed(1)}%`}
                      fontSize={10}
                      fill="#333"
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Channel Mix
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analyticsData.channelMix || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="channel" 
                    tick={{ fontSize: 12 }}
                    stroke="#666"
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    stroke="#666"
                  />
                  <RechartsTooltip 
                    formatter={(value: any, name: any, props: any) => [
                      `${value.toLocaleString()} (${props.payload?.percentage?.toFixed(1)}%)`, 
                      'Complaints'
                    ]}
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]}>
                    <LabelList 
                      dataKey="percentage" 
                      position="top" 
                      formatter={(value: number) => `${Number(value || 0).toFixed(1)}%`}
                      fontSize={10}
                      fill="#333"
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Area Analysis Table */}
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Complaints by Area
              </Typography>
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                      <TableCell sx={{ fontWeight: 600 }}>Area Official Name</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Area Property Name</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>Complaint Count</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600 }}>Top Category</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600 }}>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(analyticsData.complaintsByArea || []).map((area, index) => (
                      <TableRow 
                        key={`${area.areaOfficialName}-${area.areaPropertyName}`}
                        hover
                        onClick={() => setSelectedArea(selectedArea === area.areaOfficialName ? null : area.areaOfficialName)}
                        sx={{ 
                          cursor: 'pointer',
                          backgroundColor: selectedArea === area.areaOfficialName ? '#f0f9ff' : 'inherit'
                        }}
                      >
                        <TableCell component="th" scope="row" sx={{ fontWeight: 500 }}>
                          {area.areaOfficialName}
                        </TableCell>
                        <TableCell>
                          {area.areaPropertyName}
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>
                            {area.complaintCount.toLocaleString()}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={area.topCategory}
                            size="small"
                            variant="outlined"
                            color="primary"
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={area.complaintCount > 50 ? 'High' : area.complaintCount > 20 ? 'Medium' : 'Low'}
                            color={area.complaintCount > 50 ? 'error' : area.complaintCount > 20 ? 'warning' : 'success'}
                            size="small"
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
        </Box>
      )}

    </Box>
  );
};
