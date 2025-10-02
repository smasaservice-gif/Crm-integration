import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Alert,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Storage,
  People,
  TrendingUp,
  CheckCircle,
  Error,
  Refresh,
  Visibility,
  Phone
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { api } from '../../services/api';

interface DashboardData {
  kpis: {
    totalComplaints: number;
    slaMetPercentage: number;
    averageResolutionTime: number;
    openVsClosed: {
      open: number;
      closed: number;
    };
  };
  dailyTrend: Array<{
    date: string;
    complaints: number;
    resolved: number;
  }>;
  topCategories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  slaByDepartment: Array<{
    department: string;
    slaMet: number;
    slaTotal: number;
    slaPercentage: number;
  }>;
  channelMix: Array<{
    channel: string;
    count: number;
    percentage: number;
  }>;
  complaintsByArea: Array<{
    areaOfficialName: string;
    areaPropertyName: string;
    complaintCount: number;
    topCategory: string;
  }>;
  dataSources: Array<{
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
  }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export const DataDashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('30d');
  const [selectedDataSource, setSelectedDataSource] = useState<string>('all');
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

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (period) params.append('period', period);
      if (selectedDataSource && selectedDataSource !== 'all') {
        params.append('sourceId', selectedDataSource);
      }
      
      const response = await api.get(`/analytics/detailed?${params.toString()}`);
      if (response.data.success) {
        setDashboardData(response.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDataSources();
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [period, selectedDataSource]);

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <LinearProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading dashboard data...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" action={
          <IconButton color="inherit" size="small" onClick={fetchDashboardData}>
            <Refresh />
          </IconButton>
        }>
          {error}
        </Alert>
      </Box>
    );
  }

  if (!dashboardData) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          No data available. Upload some files to see dashboard insights.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 0, width: '100%', maxWidth: 'none' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Data Dashboard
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
              <MenuItem value="7d">Last 7 days</MenuItem>
              <MenuItem value="30d">Last 30 days</MenuItem>
              <MenuItem value="90d">Last 90 days</MenuItem>
              <MenuItem value="1y">Last year</MenuItem>
            </Select>
          </FormControl>
          <IconButton onClick={fetchDashboardData} title="Refresh">
            <Refresh />
          </IconButton>
        </Box>
      </Box>

      {/* Key Metrics Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Phone sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="primary" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                    {dashboardData.kpis?.totalComplaints?.toLocaleString() || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Complaints
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CheckCircle sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="success.main" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                    {dashboardData.kpis?.slaMetPercentage?.toFixed(1) || '0.0'}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    SLA Met
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <TrendingUp sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="info.main" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                    {dashboardData.kpis?.averageResolutionTime?.toFixed(1) || '0.0'}h
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Avg Resolution Time
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Storage sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="warning.main" sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 700 }}>
                    {dashboardData.kpis?.openVsClosed?.open || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Open Complaints
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Performance Charts */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Top Categories
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dashboardData.topCategories?.slice(0, 8) || []} layout="horizontal">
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
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Channel Mix
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dashboardData.channelMix || []}>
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
                    formatter={(value: any) => [value.toLocaleString(), 'Complaints']}
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* SLA Performance by Department */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                SLA Performance by Department
              </Typography>
              <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                      <TableCell sx={{ fontWeight: 600 }}>Department</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>SLA Met</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>Total</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>SLA %</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(dashboardData.slaByDepartment || []).map((dept) => (
                      <TableRow key={dept.department}>
                        <TableCell sx={{ fontWeight: 500 }}>{dept.department}</TableCell>
                        <TableCell align="right">{dept.slaMet}</TableCell>
                        <TableCell align="right">{dept.slaTotal}</TableCell>
                        <TableCell align="right">
                          <Chip 
                            label={`${dept.slaPercentage.toFixed(1)}%`}
                            color={dept.slaPercentage >= 80 ? 'success' : dept.slaPercentage >= 60 ? 'warning' : 'error'}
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

      {/* Complaints by Area */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
                Complaints by Area
              </Typography>
              <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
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
                    {(dashboardData.complaintsByArea || []).map((area, index) => (
                      <TableRow key={`${area.areaOfficialName}-${area.areaPropertyName}`}>
                        <TableCell sx={{ fontWeight: 500 }}>{area.areaOfficialName}</TableCell>
                        <TableCell>{area.areaPropertyName}</TableCell>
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

      {/* Data Sources Table */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 }}>
            All Data Sources
          </Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                  <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Type</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Records</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Uploaded</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(dashboardData.dataSources || []).map((source) => (
                  <TableRow key={source.id}>
                    <TableCell sx={{ fontWeight: 500 }}>{source.name}</TableCell>
                    <TableCell>
                      <Chip label={source.type.toUpperCase()} size="small" />
                    </TableCell>
                    <TableCell>{source.recordCount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Chip
                        label={source.status}
                        size="small"
                        color={source.status === 'active' ? 'success' : 'error'}
                      />
                    </TableCell>
                    <TableCell>{new Date(source.uploadedAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Tooltip title="Preview Data">
                        <IconButton size="small">
                          <Visibility />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
};
