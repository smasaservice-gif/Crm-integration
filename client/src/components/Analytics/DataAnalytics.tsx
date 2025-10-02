import React, { useState, useEffect } from 'react';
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
  Paper
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Refresh,
  Warning,
  CheckCircle,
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
  Cell
} from 'recharts';
import { api } from '../../services/api';

interface AnalyticsData {
  complaints: {
    monthlyCount: Array<{
      month: string;
      count: number;
      previousMonthCount: number;
      percentageChange: number;
    }>;
    totalComplaints: number;
    currentMonthComplaints: number;
    previousMonthComplaints: number;
    percentageChange: number;
  };
  departmentResolution: Array<{
    department: string;
    totalLogged: number;
    totalResolved: number;
    averageResolutionTime: number;
    resolutionRate: number;
  }>;
  complaintsByCategory: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  complaintsByWard: Array<{
    ward: string;
    count: number;
    percentage: number;
  }>;
  resolutionByDepartment: Array<{
    department: string;
    logged: number;
    closed: number;
    resolutionRate: number;
    averageTime: number;
  }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export const DataAnalytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('12m');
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

  const fetchAnalyticsData = async () => {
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
  }, [period, selectedDataSource]);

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
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Data Analytics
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

      {/* Complaints Overview */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Total Complaints
              </Typography>
              <Typography variant="h3" color="primary">
                {analyticsData.complaints.totalComplaints.toLocaleString()}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                {getTrendIcon(analyticsData.complaints.percentageChange)}
                <Chip
                  label={formatPercentage(analyticsData.complaints.percentageChange)}
                  color={getTrendColor(analyticsData.complaints.percentageChange)}
                  size="small"
                  sx={{ ml: 1 }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                  vs previous month
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Current Month
              </Typography>
              <Typography variant="h3" color="primary">
                {analyticsData.complaints.currentMonthComplaints.toLocaleString()}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Previous Month
              </Typography>
              <Typography variant="h3" color="primary">
                {analyticsData.complaints.previousMonthComplaints.toLocaleString()}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Monthly Complaints Trend */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Complaints Trend (Monthly)
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analyticsData.complaints.monthlyCount}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <RechartsTooltip 
                    formatter={(value: any, name: string) => [
                      value.toLocaleString(), 
                      name === 'count' ? 'Complaints' : 'Previous Month'
                    ]}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="count" 
                    stroke="#8884d8" 
                    strokeWidth={2}
                    name="Current Month"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="previousMonthCount" 
                    stroke="#82ca9d" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    name="Previous Month"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Complaints by Category
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analyticsData.complaintsByCategory}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ category, percentage }) => `${category} (${percentage.toFixed(1)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {analyticsData.complaintsByCategory.map((entry, index) => (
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

      {/* Complaints by Ward and Department Resolution */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} lg={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Complaints by Ward
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analyticsData.complaintsByWard}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="ward" />
                  <YAxis />
                  <RechartsTooltip formatter={(value: any) => [value.toLocaleString(), 'Complaints']} />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} lg={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Resolution Rate by Department
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analyticsData.resolutionByDepartment}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="department" />
                  <YAxis />
                  <RechartsTooltip formatter={(value: any) => [`${value.toFixed(1)}%`, 'Resolution Rate']} />
                  <Bar dataKey="resolutionRate" fill="#00C49F" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Department Performance Table */}
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Department Performance Analysis
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Department</TableCell>
                      <TableCell align="right">Total Logged</TableCell>
                      <TableCell align="right">Total Resolved</TableCell>
                      <TableCell align="right">Resolution Rate</TableCell>
                      <TableCell align="right">Avg. Resolution Time</TableCell>
                      <TableCell align="center">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {analyticsData.departmentResolution.map((dept) => (
                      <TableRow key={dept.department}>
                        <TableCell component="th" scope="row">
                          {dept.department}
                        </TableCell>
                        <TableCell align="right">
                          {dept.totalLogged.toLocaleString()}
                        </TableCell>
                        <TableCell align="right">
                          {dept.totalResolved.toLocaleString()}
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                            <Typography variant="body2" sx={{ mr: 1 }}>
                              {dept.resolutionRate.toFixed(1)}%
                            </Typography>
                            {dept.resolutionRate >= 80 ? (
                              <CheckCircle color="success" fontSize="small" />
                            ) : dept.resolutionRate >= 60 ? (
                              <Schedule color="warning" fontSize="small" />
                            ) : (
                              <Warning color="error" fontSize="small" />
                            )}
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          {dept.averageResolutionTime.toFixed(1)} days
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={dept.resolutionRate >= 80 ? 'Excellent' : dept.resolutionRate >= 60 ? 'Good' : 'Needs Improvement'}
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
    </Box>
  );
};
