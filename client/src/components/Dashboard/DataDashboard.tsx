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
  // Key metrics
  totalCalls: number;
  closedCalls: number;
  resolutionRate: number;
  
  // Performance by department
  performanceByDepartment: Array<{
    department: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }>;
  
  // Calls by ward
  callsByWard: Array<{
    ward: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }>;
  
  // Calls by type
  callsByType: Array<{
    type: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }>;
  
  // Top performers
  topWards: Array<{
    ward: string;
    callCount: number;
  }>;
  topTypes: Array<{
    type: string;
    callCount: number;
  }>;
  
  // Recent activity
  recentActivity: Array<{
    id: string;
    type: string;
    status: string;
    ward: string;
    createdAt: string;
  }>;
  
  // Data quality metrics
  dataQuality: {
    totalRecords: number;
    completeRecords: number;
    incompleteRecords: number;
    qualityScore: number;
    dataSources: number;
  };
  
  // Available data sources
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
      
      const response = await api.get(`/data/dashboard?${params.toString()}`);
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
    <Box sx={{ p: 3 }}>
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
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Phone sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="primary">
                    {dashboardData.totalCalls.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Calls
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CheckCircle sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="success.main">
                    {dashboardData.closedCalls.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Closed Calls
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <TrendingUp sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="info.main">
                    {dashboardData.resolutionRate.toFixed(1)}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Resolution Rate
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Storage sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="warning.main">
                    {dashboardData.dataQuality.dataSources}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Data Sources
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Performance Charts */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Calls by Ward
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dashboardData.callsByWard.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="ward" />
                  <YAxis />
                  <RechartsTooltip />
                  <Bar dataKey="totalCalls" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Calls by Type
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={dashboardData.callsByType}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="totalCalls"
                  >
                    {dashboardData.callsByType.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Performance by Department */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Performance by Department
              </Typography>
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Department</TableCell>
                      <TableCell align="right">Total Calls</TableCell>
                      <TableCell align="right">Closed Calls</TableCell>
                      <TableCell align="right">Resolution Rate</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dashboardData.performanceByDepartment.map((dept) => (
                      <TableRow key={dept.department}>
                        <TableCell>{dept.department}</TableCell>
                        <TableCell align="right">{dept.totalCalls}</TableCell>
                        <TableCell align="right">{dept.closedCalls}</TableCell>
                        <TableCell align="right">
                          <Chip 
                            label={`${dept.resolutionRate.toFixed(1)}%`}
                            color={dept.resolutionRate >= 80 ? 'success' : dept.resolutionRate >= 60 ? 'warning' : 'error'}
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

      {/* Data Quality */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Data Quality Metrics
              </Typography>
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Overall Quality Score</Typography>
                  <Typography variant="body2">{dashboardData.dataQuality.qualityScore}%</Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={dashboardData.dataQuality.qualityScore}
                  sx={{ mb: 2 }}
                />
              </Box>
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Complete Records</Typography>
                  <Typography variant="body2">{dashboardData.dataQuality.completeRecords}</Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={(dashboardData.dataQuality.completeRecords / dashboardData.dataQuality.totalRecords) * 100}
                  sx={{ mb: 2 }}
                />
              </Box>
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Total Records</Typography>
                  <Typography variant="body2">{dashboardData.dataQuality.totalRecords}</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Activity
              </Typography>
              <List>
                {dashboardData.recentActivity.map((activity, index) => (
                  <ListItem key={activity.id} divider={index < dashboardData.recentActivity.length - 1}>
                    <ListItemIcon>
                      {activity.status === 'closed' || activity.status === 'resolved' ? (
                        <CheckCircle color="success" />
                      ) : (
                        <Error color="warning" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={`${activity.type} - ${activity.ward}`}
                      secondary={
                        <Box>
                          <Typography variant="body2" component="span">
                            Status: {activity.status}
                          </Typography>
                          <Box sx={{ mt: 0.5 }}>
                            <Chip
                              label={activity.status}
                              size="small"
                              color={activity.status === 'closed' || activity.status === 'resolved' ? 'success' : 'warning'}
                            />
                            <Chip
                              label={new Date(activity.createdAt).toLocaleDateString()}
                              size="small"
                              variant="outlined"
                              sx={{ ml: 1 }}
                            />
                          </Box>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Data Sources Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            All Data Sources
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Records</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Uploaded</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dashboardData.dataSources.map((source) => (
                  <TableRow key={source.id}>
                    <TableCell>{source.name}</TableCell>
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
