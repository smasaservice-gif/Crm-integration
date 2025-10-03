import React, { useEffect, useState } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Paper,
  Chip,
  LinearProgress,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Storage,
  Campaign,
  Analytics,
  People,
  TrendingUp,
  TrendingDown,
  Dashboard as DashboardIcon,
} from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { DataDashboard } from '../../components/Dashboard/DataDashboard';

interface DashboardStats {
  overview: {
    totalComplaints: number;
    resolutionRate: number;
    averageResolutionTime: number;
    openVsClosed: {
      open: number;
      closed: number;
    };
  };
  campaignMetrics: Array<{
    type: string;
    count: number;
  }>;
  dataSourceMetrics: Array<{
    type: string;
    count: number;
  }>;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await api.get('/analytics/overview');
      return response.data;
    },
  });

  useEffect(() => {
    if (data?.success) {
      setStats(data.data);
    }
  }, [data]);

  if (isLoading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  if (error) {
    return (
      <Box p={3}>
        <Typography color="error">Failed to load dashboard data</Typography>
      </Box>
    );
  }

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    icon: React.ReactNode;
    color: string;
    trend?: number;
  }> = ({ title, value, icon, color, trend }) => (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="text.secondary" gutterBottom>
              {title}
            </Typography>
            <Typography variant="h4" component="div">
              {typeof value === 'number' ? value.toLocaleString() : value}
            </Typography>
            {trend !== undefined && (
              <Box display="flex" alignItems="center" mt={1}>
                {trend > 0 ? (
                  <TrendingUp color="success" fontSize="small" />
                ) : (
                  <TrendingDown color="error" fontSize="small" />
                )}
                <Typography
                  variant="body2"
                  color={trend > 0 ? 'success.main' : 'error.main'}
                  sx={{ ml: 0.5 }}
                >
                  {Math.abs(trend)}%
                </Typography>
              </Box>
            )}
          </Box>
          <Box
            sx={{
              backgroundColor: color,
              borderRadius: '50%',
              p: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 'none' }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Welcome to the CRM Data Integration Platform
      </Typography>

      <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
        <Tab icon={<DashboardIcon />} label="Overview" />
        <Tab icon={<Storage />} label="Data Analytics" />
      </Tabs>

      {activeTab === 0 && stats && (
        <>
          {/* Overview Stats */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                title="Total Complaints"
                value={stats.overview.totalComplaints || 0}
                icon={<Storage sx={{ color: 'white' }} />}
                color="#1976d2"
                trend={12}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                title="Resolution Rate"
                value={`${(stats.overview.resolutionRate || 0).toFixed(1)}%`}
                icon={<Campaign sx={{ color: 'white' }} />}
                color="#10b981"
                trend={8}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                title="Avg Resolution Time"
                value={`${(stats.overview.averageResolutionTime || 0).toFixed(1)} days`}
                icon={<Analytics sx={{ color: 'white' }} />}
                color="#2e7d32"
                trend={-3}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <StatCard
                title="Open Complaints"
                value={stats.overview.openVsClosed.open || 0}
                icon={<People sx={{ color: 'white' }} />}
                color="#ed6c02"
                trend={5}
              />
            </Grid>
          </Grid>

          {/* Campaign Metrics */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Campaign Types
                  </Typography>
                  <Box sx={{ mt: 2 }}>
                    {stats.campaignMetrics.map((metric, index) => (
                      <Box key={metric.type} sx={{ mb: 2 }}>
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" color="text.secondary">
                            {metric.type}
                          </Typography>
                          <Chip label={metric.count} size="small" />
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={(metric.count / Math.max(...stats.campaignMetrics.map(m => m.count))) * 100}
                          sx={{ mt: 1 }}
                        />
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Data Source Types
                  </Typography>
                  <Box sx={{ mt: 2 }}>
                    {stats.dataSourceMetrics.map((metric, index) => (
                      <Box key={metric.type} sx={{ mb: 2 }}>
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" color="text.secondary">
                            {metric.type}
                          </Typography>
                          <Chip label={metric.count} size="small" />
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={(metric.count / Math.max(...stats.dataSourceMetrics.map(m => m.count))) * 100}
                          sx={{ mt: 1 }}
                        />
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Quick Actions */}
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Quick Actions
                  </Typography>
                  <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper
                        sx={{
                          p: 2,
                          textAlign: 'center',
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' },
                        }}
                      >
                        <Storage color="primary" sx={{ fontSize: 40, mb: 1 }} />
                        <Typography variant="body2">Upload Data</Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper
                        sx={{
                          p: 2,
                          textAlign: 'center',
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' },
                        }}
                      >
                        <Campaign color="primary" sx={{ fontSize: 40, mb: 1 }} />
                        <Typography variant="body2">Create Campaign</Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper
                        sx={{
                          p: 2,
                          textAlign: 'center',
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' },
                        }}
                      >
                        <Analytics color="primary" sx={{ fontSize: 40, mb: 1 }} />
                        <Typography variant="body2">View Analytics</Typography>
                      </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper
                        sx={{
                          p: 2,
                          textAlign: 'center',
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' },
                        }}
                      >
                        <People color="primary" sx={{ fontSize: 40, mb: 1 }} />
                        <Typography variant="body2">Manage Users</Typography>
                      </Paper>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}

      {activeTab === 1 && <DataDashboard />}
    </Box>
  );
};

export default Dashboard;

