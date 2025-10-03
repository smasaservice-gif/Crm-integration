import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  LabelList
} from 'recharts';
import {
  Analytics,
  Warning,
  CheckCircle,
  Schedule,
  TrendingUp,
  LocationOn,
  Phone,
  Computer
} from '@mui/icons-material';
import { api } from '../../services/api';

interface ComprehensiveAnalyticsData {
  kpis: {
    totalComplaints: number;
    resolutionRate: number;
    averageResolutionTime: number;
    openVsClosed: {
      open: number;
      closed: number;
    };
  };
  resolutionByDepartment: Array<{
    department: string;
    closedComplaints: number;
    totalComplaints: number;
    resolutionRate: number;
  }>;
  topCategories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  complaintsByWard: Array<{
    ward: number;
    totalComplaints: number;
    closedComplaints: number;
    openComplaints: number;
    resolutionRate: number;
    avgResolutionHours: number;
  }>;
  channelMix: Array<{
    channel: string;
    count: number;
    percentage: number;
  }>;
  geographic: {
    totalWards: number;
    highActivityWards: number;
    avgComplaintsPerWard: number;
  };
  performanceMetrics: {
    fastestResolution: number;
    slowestResolution: number;
    mostActiveChannel: string;
    mostActiveWard: number;
    mostActiveCategory: string;
  };
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

const ComprehensiveAnalytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<ComprehensiveAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [dataSources, setDataSources] = useState<any[]>([]);

  useEffect(() => {
    fetchDataSources();
    fetchAnalyticsData();
  }, [selectedSource]);

  const fetchDataSources = async () => {
    try {
      const response = await api.get('/data/sources');
      // Ensure we set an array even if the response is unexpected
      const sources = Array.isArray(response.data.sources) ? response.data.sources : 
                     Array.isArray(response.data) ? response.data : [];
      setDataSources(sources);
    } catch (error) {
      console.error('Failed to fetch data sources:', error);
      setDataSources([]); // Set empty array on error
    }
  };

  const fetchAnalyticsData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const sourceId = selectedSource === 'all' ? undefined : selectedSource;
      const response = await api.get('/analytics/comprehensive', {
        params: sourceId ? { sourceId } : {}
      });
      
      setAnalyticsData(response.data.data);
    } catch (error) {
      console.error('Failed to fetch comprehensive analytics:', error);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  }, [selectedSource]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading comprehensive analytics...</Typography>
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!analyticsData) {
    return <Alert severity="warning">No analytics data available</Alert>;
  }

  return (
    <Box sx={{ width: '100%' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Analytics />
          Comprehensive Call Centre Analytics
        </Typography>
        
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel>Data Source</InputLabel>
          <Select
            value={selectedSource}
            label="Data Source"
            onChange={(e) => setSelectedSource(e.target.value)}
          >
            <MenuItem value="all">All Sources</MenuItem>
            {(dataSources || []).map((source) => (
              <MenuItem key={source.id} value={source.id}>
                {source.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* KPIs Row */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" color="primary" gutterBottom>
                Total Complaints
              </Typography>
              <Typography variant="h4" fontWeight="bold">
                {analyticsData?.kpis?.totalComplaints?.toLocaleString() || '0'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {analyticsData?.kpis?.openVsClosed?.open || 0} open, {analyticsData?.kpis?.openVsClosed?.closed || 0} closed
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" color="success.main" gutterBottom>
                Resolution Rate
              </Typography>
              <Typography variant="h4" fontWeight="bold">
                {analyticsData?.kpis?.resolutionRate || '0%'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Avg resolution: {analyticsData?.kpis?.averageResolutionTime || 0} days
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" color="warning.main" gutterBottom>
                Resolution Success
              </Typography>
              <Typography variant="h4" fontWeight="bold">
                {Number(analyticsData?.kpis?.resolutionRate || 0).toFixed(1)}%
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Calls successfully resolved
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" color="info.main" gutterBottom>
                Avg Resolution Time
              </Typography>
              <Typography variant="h4" fontWeight="bold">
                {Number(analyticsData?.kpis?.averageResolutionTime || 0).toFixed(1)} days
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Average time to resolution
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={3}>
        {/* Department Performance */}
        <Grid item xs={12} md={8}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <CheckCircle sx={{ mr: 1, verticalAlign: 'middle' }} />
                Resolution Rate by Department
              </Typography>
              
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analyticsData.resolutionByDepartment || []} margin={{ left: 20, right: 20, top: 20, bottom: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="department" 
                    angle={-45} 
                    textAnchor="end" 
                    height={100}
                    fontSize={10}
                    tickFormatter={(value) => value.length > 15 ? value.substring(0, 15) + '...' : value}
                  />
                  <YAxis fontSize={10} />
                  <Tooltip 
                    labelFormatter={(value) => (analyticsData.resolutionByDepartment || []).find(d => d.department === value)?.department || value}
                    formatter={(value: any, name: any) => [`${value}%`, 'Resolution Rate']}
                  />
                  <Bar dataKey="resolutionRate" fill="#10b981">
                    {/* Labels on top of bars */}
                    {(analyticsData.resolutionByDepartment || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill="#10b981" />
                    ))}
                  </Bar>
                  {/* Custom Label component to show percentages */}
                  <LabelList 
                    dataKey="resolutionRate" 
                    position="top" 
                    formatter={(value: number) => `${Number(value || 0).toFixed(1)}%`}
                    fontSize={10}
                    fill="#333"
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Channel Mix */}
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <Phone sx={{ mr: 1, verticalAlign: 'middle' }} />
                Channel Mix
              </Typography>
              
              <Box sx={{ display: 'flex', height: 250, overflow: 'hidden' }}>
                <Box sx={{ flex: '0 0 60%', minWidth: 0 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <Pie
                        data={analyticsData.channelMix || []}
                        cx="50%"
                        cy="50%"
                        outerRadius={60}
                        dataKey="count"
                      >
                        {(analyticsData.channelMix || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any, name: any) => [
                          `${value} (${((value || 0) / (analyticsData?.kpis?.totalComplaints || 1) * 100).toFixed(1)}%)`, 
                          'Count'
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
                
                {/* Legend */}
                <Box sx={{ flex: '0 0 40%', pl: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  {(analyticsData.channelMix || []).map((entry, index) => (
                    <Box key={entry.channel} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Box 
                        sx={{ 
                          width: 10, 
                          height: 10, 
                          bgcolor: COLORS[index % COLORS.length], 
                          borderRadius: '50%', 
                          fontSize: 10,
                          mr: 1 
                        }} 
                      />
                      <Typography variant="body2" sx={{ fontSize: '0.75rem', lineHeight: 1.2 }}>
                        {entry.channel}: {(entry.percentage || 0).toFixed(1)}%
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tables Row */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        {/* Top Categories */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Top Call Categories
              </Typography>
              
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Category</TableCell>
                      <TableCell align="right">Count</TableCell>
                      <TableCell align="right">%</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {analyticsData.topCategories.slice(0, 8).map((item) => (
                      <TableRow key={item.category}>
                        <TableCell>{item.category}</TableCell>
                        <TableCell align="right">{item.count}</TableCell>
                        <TableCell align="right">{(item.percentage || 0).toFixed(1)}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Ward Performance */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <LocationOn sx={{ mr: 1, verticalAlign: 'middle' }} />
                Performance by Ward
              </Typography>
              
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Ward</TableCell>
                      <TableCell align="right">Total</TableCell>
                      <TableCell align="right">Open</TableCell>
                      <TableCell align="right">Rate %</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {analyticsData.complaintsByWard.slice(0, 8).map((ward) => (
                      <TableRow key={ward.ward}>
                        <TableCell>Ward {ward.ward}</TableCell>
                        <TableCell align="right">{ward.totalComplaints}</TableCell>
                        <TableCell align="right">{ward.openComplaints}</TableCell>
                        <TableCell align="right">{(ward.resolutionRate || 0).toFixed(1)}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Performance Metrics */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <TrendingUp sx={{ mr: 1, verticalAlign: 'middle' }} />
                Performance Insights
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">Fastest Resolution</Typography>
                    <Typography variant="h6">{(analyticsData?.performanceMetrics?.fastestResolution || 0).toFixed(1)} hours</Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">Most Active Channel</Typography>
                    <Typography variant="h6">{analyticsData.performanceMetrics.mostActiveChannel}</Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">Most Active Ward</Typography>
                    <Typography variant="h6">Ward {analyticsData.performanceMetrics.mostActiveWard}</Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">Top Category</Typography>
                    <Typography variant="h6">{analyticsData.performanceMetrics.mostActiveCategory}</Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ComprehensiveAnalytics;
