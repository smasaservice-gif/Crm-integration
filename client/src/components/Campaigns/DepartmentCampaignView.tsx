import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  Collapse,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Stepper,
  Step,
  StepLabel,
  Badge,
  Stack,
  Divider
} from '@mui/material';
import {
  ExpandMore,
  ExpandLess,
  BusinessCenter,
  DashboardCustomize,
  Warning,
  Schedule,
  AttachMoney,
  LocationOn,
  TrendingUp,
  AssessmentOutlined,
  KeyboardArrowDown,
  KeyboardArrowRight
} from '@mui/icons-material';

interface DepartmentCampaignViewProps {
  interventions?: any[];
  departmentView?: {
    departments: Array<{
      department: string;
      totalCampaigns: number;
      totalBudget: number;
      severityGroups: {
        Critical: { count: number; campaigns: any[]; totalBudget: number };
        Urgent: { count: number; campaigns: any[]; totalBudget: number };
        Minor: { count: number; campaigns: any[]; totalBudget: number };
      };
    }>;
    summary: {
      totalDepartments: number;
      totalCampaigns: number;
      totalBudget: number;
      criticalCount: number;
      urgentCount: number;
      minorCount: number;
    };
  };
}

const DepartmentCampaignView: React.FC<DepartmentCampaignViewProps> = ({ 
  interventions = [], 
  departmentView = {
    departments: [],
    summary: {
      totalDepartments: 0,
      totalCampaigns: 0,
      totalBudget: 0,
      criticalCount: 0,
      urgentCount: 0,
      minorCount: 0
    }
  }
}) => {
  const [expandedDepartment, setExpandedDepartment] = useState<string | null>(null);
  const [expandedSeverity, setExpandedSeverity] = useState<{ dept: string; severity: string } | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<any>(null);

  // Add safety checks for departmentView and summary
  if (!departmentView || !departmentView.summary) {
    return (
      <Card sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          Department view data not available
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Please generate campaign interventions first
        </Typography>
      </Card>
    );
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'error';
      case 'Urgent': return 'warning';
      case 'Minor': return 'success';
      default: return 'default';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'Critical': return <Warning sx={{ color: 'error.main' }} />;
      case 'Urgent': return <Schedule sx={{ color: 'warning.main' }} />;
      case 'Minor': return <TrendingUp sx={{ color: 'success.main' }} />;
      default: return <AssessmentOutlined />;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount);
  };

  const toggleDepartment = (department: string) => {
    if (expandedDepartment === department) {
      setExpandedDepartment(null);
      setExpandedSeverity(null);
    } else {
      setExpandedDepartment(department);
      setExpandedSeverity(null);
    }
  };

  const toggleSeverity = (department: string, severity: string) => {
    const key = `${department}-${severity}`;
    if (expandedSeverity && expandedSeverity.dept === department && expandedSeverity.severity === severity) {
      setExpandedSeverity(null);
    } else {
      setExpandedSeverity({ dept: department, severity });
    }
  };

  return (
    <Box sx={{ mb: 4 }}>
      {/* Summary Header */}
      <Card sx={{ mb: 3, borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <CardContent>
          <Typography variant="h5" fontWeight="bold" gutterBottom sx={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
            Campaign Overview by Department
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={2}>
              <Box textAlign="center">
                <BusinessCenter fontSize="large" color="primary" />
                <Typography variant="h6" fontWeight="bold" color="primary">
                  {departmentView.summary.totalDepartments}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Departments
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Box textAlign="center">
                <DashboardCustomize fontSize="large" color="info" />
                <Typography variant="h6" fontWeight="bold" color="info.main">
                  {departmentView.summary.totalCampaigns}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Campaigns
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Box textAlign="center">
                <AttachMoney fontSize="large" color="success" />
                <Typography variant="h6" fontWeight="bold" color="success.main">
                  {formatCurrency(departmentView.summary.totalBudget)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Budget
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Box textAlign="center">
                <Badge badgeContent={departmentView.summary.criticalCount} color="error">
                  <Warning fontSize="large" color="error" />
                </Badge>
                <Typography variant="body1" fontWeight="bold" color="error">
                  Critical
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Box textAlign="center">
                <Badge badgeContent={departmentView.summary.urgentCount} color="warning">
                  <Schedule fontSize="large" color="warning" />
                </Badge>
                <Typography variant="body1" fontWeight="bold" color="warning.main">
                  Urgent
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Box textAlign="center">
                <Badge badgeContent={departmentView.summary.minorCount} color="success">
                  <TrendingUp fontSize="large" color="success" />
                </Badge>
                <Typography variant="body1" fontWeight="bold" color="success.main">
                  Minor
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Department Cards */}
      <Grid container spacing={3}>
        {departmentView.departments.map((dept) => (
          <Grid item xs={12} key={dept.department}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
              <CardContent>
                {/* Department Header */}
                  <Box 
                    sx={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      '&:hover': { backgroundColor: 'action.hover' }
                    }}
                    onClick={() => toggleDepartment(dept.department)}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <BusinessCenter color="primary" />
                    <Box>
                      <Typography variant="h6" fontWeight="bold">
                        {dept.department}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {dept.totalCampaigns} campaigns • {formatCurrency(dept.totalBudget)}
                      </Typography>
                    </Box>
                  </Box>
                  <IconButton>
                    {expandedDepartment === dept.department ? <ExpandLess /> : <ExpandMore />}
                  </IconButton>
                </Box>

                {/* Expandable Content */}
                <Collapse in={expandedDepartment === dept.department}>
                  <Box sx={{ mt: 2 }}>
                    <Grid container spacing={2}>
                      {/* Critical Issues */}
                      {dept.severityGroups.Critical.count > 0 && (
                        <Grid item xs={12}>
                          <Card sx={{ border: '2px solid', borderColor: 'error.main', backgroundColor: 'error.light' }}>
                            <CardContent>
                              <Box 
                                sx={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'space-between',
                                  cursor: 'pointer'
                                }}
                                onClick={() => toggleSeverity(dept.department, 'Critical')}
                              >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    {getSeverityIcon('Critical')}
                                    <Typography variant="h6" fontWeight="bold" color="error">
                                      Critical Issues
                                    </Typography>
                                    <Chip 
                                      label={dept.severityGroups.Critical.count} 
                                      size="small" 
                                      color="error" 
                                      variant="filled"
                                    />
                                  </Box>
                                  <Typography variant="body2" color="text.secondary">
                                    {formatCurrency(dept.severityGroups.Critical.totalBudget)}
                                  </Typography>
                                </Box>
                                <IconButton>
                                  {expandedSeverity && expandedSeverity.dept === dept.department && expandedSeverity.severity === 'Critical' 
                                    ? <KeyboardArrowDown /> : <KeyboardArrowRight />}
                                </IconButton>
                              </Box>
                              
                              <Collapse in={!!(expandedSeverity && expandedSeverity.dept === dept.department && expandedSeverity.severity === 'Critical')}>
                                <TableContainer component={Paper} sx={{ mt: 2 }}>
                                  <Table size="small">
                                    <TableHead>
                                      <TableRow>
                                        <TableCell sx={{ fontWeight: 600 }}>Campaign</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Issue Type</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Complaints</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Budget</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Wards</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {dept.severityGroups.Critical.campaigns.map((campaign) => (
                                        <TableRow key={campaign.id}>
                                        <TableCell>
                                          <Typography variant="body2" fontWeight="bold">
                                            {campaign.title}
                                          </Typography>
                                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                            Department: {campaign.department || 'General Services'}
                                          </Typography>
                                        </TableCell>
                                        <TableCell>
                                          <Chip label={campaign.type} size="small" color="error" variant="outlined" />
                                        </TableCell>
                                          <TableCell>
                                            <Typography variant="body2">
                                              {campaign.complaintMetrics?.totalComplaints || 'N/A'} complaints
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Typography variant="body2" fontWeight="bold">
                                              {formatCurrency(campaign.budget?.estimated || 0)}
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Typography variant="body2">
                                              {(campaign.targetWards || []).join(', ')}
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Button 
                                              size="small" 
                                              variant="outlined"
                                              onClick={() => setSelectedCampaign(campaign)}
                                            >
                                              View Details
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </TableContainer>
                              </Collapse>
                            </CardContent>
                          </Card>
                        </Grid>
                      )}

                      {/* Urgent Issues */}
                      {dept.severityGroups.Urgent.count > 0 && (
                        <Grid item xs={12}>
                          <Card sx={{ border: '2px solid', borderColor: 'warning.main', backgroundColor: 'warning.light' }}>
                            <CardContent>
                              <Box 
                                sx={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'space-between',
                                  cursor: 'pointer'
                                }}
                                onClick={() => toggleSeverity(dept.department, 'Urgent')}
                              >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    {getSeverityIcon('Urgent')}
                                    <Typography variant="h6" fontWeight="bold" color="warning.main">
                                      Urgent Issues
                                    </Typography>
                                    <Chip 
                                      label={dept.severityGroups.Urgent.count} 
                                      size="small" 
                                      color="warning" 
                                      variant="filled"
                                    />
                                  </Box>
                                  <Typography variant="body2" color="text.secondary">
                                    {formatCurrency(dept.severityGroups.Urgent.totalBudget)}
                                  </Typography>
                                </Box>
                                <IconButton>
                                  {expandedSeverity && expandedSeverity.dept === dept.department && expandedSeverity.severity === 'Urgent' 
                                    ? <KeyboardArrowDown /> : <KeyboardArrowRight />}
                                </IconButton>
                              </Box>
                              
                              <Collapse in={!!(expandedSeverity && expandedSeverity.dept === dept.department && expandedSeverity.severity === 'Urgent')}>
                                <TableContainer component={Paper} sx={{ mt: 2 }}>
                                  <Table size="small">
                                    <TableHead>
                                      <TableRow>
                                        <TableCell sx={{ fontWeight: 600 }}>Campaign</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Issue Type</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Complaints</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Budget</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Wards</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {dept.severityGroups.Urgent.campaigns.map((campaign) => (
                                        <TableRow key={campaign.id}>
                                        <TableCell>
                                          <Typography variant="body2" fontWeight="bold">
                                            {campaign.title}
                                          </Typography>
                                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                            Department: {campaign.department || 'General Services'}
                                          </Typography>
                                        </TableCell>
                                        <TableCell>
                                          <Chip label={campaign.type} size="small" color="warning" variant="outlined" />
                                        </TableCell>
                                          <TableCell>
                                            <Typography variant="body2">
                                              {campaign.complaintMetrics?.totalComplaints || 'N/A'} complaints
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Typography variant="body2" fontWeight="bold">
                                              {formatCurrency(campaign.budget?.estimated || 0)}
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Typography variant="body2">
                                              {(campaign.targetWards || []).join(', ')}
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Button 
                                              size="small" 
                                              variant="outlined"
                                              onClick={() => setSelectedCampaign(campaign)}
                                            >
                                              View Details
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </TableContainer>
                              </Collapse>
                            </CardContent>
                          </Card>
                        </Grid>
                      )}

                      {/* Minor Issues */}
                      {dept.severityGroups.Minor.count > 0 && (
                        <Grid item xs={12}>
                          <Card sx={{ border: '2px solid', borderColor: 'success.main', backgroundColor: 'success.light' }}>
                            <CardContent>
                              <Box 
                                sx={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'space-between',
                                  cursor: 'pointer'
                                }}
                                onClick={() => toggleSeverity(dept.department, 'Minor')}
                              >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    {getSeverityIcon('Minor')}
                                    <Typography variant="h6" fontWeight="bold" color="success.main">
                                      Minor Issues
                                    </Typography>
                                    <Chip 
                                      label={dept.severityGroups.Minor.count} 
                                      size="small" 
                                      color="success" 
                                      variant="filled"
                                    />
                                  </Box>
                                  <Typography variant="body2" color="text.secondary">
                                    {formatCurrency(dept.severityGroups.Minor.totalBudget)}
                                  </Typography>
                                </Box>
                                <IconButton>
                                  {expandedSeverity && expandedSeverity.dept === dept.department && expandedSeverity.severity === 'Minor' 
                                    ? <KeyboardArrowDown /> : <KeyboardArrowRight />}
                                </IconButton>
                              </Box>
                              
                              <Collapse in={!!(expandedSeverity && expandedSeverity.dept === dept.department && expandedSeverity.severity === 'Minor')}>
                                <TableContainer component={Paper} sx={{ mt: 2 }}>
                                  <Table size="small">
                                    <TableHead>
                                      <TableRow>
                                        <TableCell sx={{ fontWeight: 600 }}>Campaign</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Issue Type</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Complaints</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Budget</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Wards</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {dept.severityGroups.Minor.campaigns.map((campaign) => (
                                        <TableRow key={campaign.id}>
                                        <TableCell>
                                          <Typography variant="body2" fontWeight="bold">
                                            {campaign.title}
                                          </Typography>
                                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                            Department: {campaign.department || 'General Services'}
                                          </Typography>
                                        </TableCell>
                                        <TableCell>
                                          <Chip label={campaign.type} size="small" color="success" variant="outlined" />
                                        </TableCell>
                                          <TableCell>
                                            <Typography variant="body2">
                                              {campaign.complaintMetrics?.totalComplaints || 'N/A'} complaints
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Typography variant="body2" fontWeight="bold">
                                              {formatCurrency(campaign.budget?.estimated || 0)}
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Typography variant="body2">
                                              {(campaign.targetWards || []).join(', ')}
                                            </Typography>
                                          </TableCell>
                                          <TableCell>
                                            <Button 
                                              size="small" 
                                              variant="outlined"
                                              onClick={() => setSelectedCampaign(campaign)}
                                            >
                                              View Details
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </TableContainer>
                              </Collapse>
                            </CardContent>
                          </Card>
                        </Grid>
                      )}
                    </Grid>
                  </Box>
                </Collapse>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default DepartmentCampaignView;
