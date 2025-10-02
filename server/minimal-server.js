const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running!' });
});

// Mock login endpoint
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Demo credentials that match the frontend
  const validCredentials = [
    { email: 'admin@crmplatform.com', password: 'admin123', role: 'ADMIN' },
    { email: 'manager@crmplatform.com', password: 'manager123', role: 'MANAGER' },
    { email: 'analyst@crmplatform.com', password: 'analyst123', role: 'ANALYST' }
  ];
  
  const user = validCredentials.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token: 'demo-jwt-token-' + Date.now(),
        user: {
          id: '1',
          email: user.email,
          role: user.role,
          firstName: 'Demo',
          lastName: 'User'
        }
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }
});

// Mock dashboard endpoint
app.get('/api/v1/data/dashboard', (req, res) => {
  res.json({
    success: true,
    data: {
      totalCalls: 1250,
      closedCalls: 890,
      resolutionRate: 71.2,
      dataSources: 3,
      performanceByDepartment: [
        { department: 'Water', calls: 320, resolved: 280, rate: 87.5 },
        { department: 'Electricity', calls: 280, resolved: 210, rate: 75.0 },
        { department: 'Transport', calls: 200, resolved: 150, rate: 75.0 }
      ]
    }
  });
});

// Mock analytics overview endpoint for main dashboard
app.get('/api/v1/analytics/overview', (req, res) => {
  res.json({
    success: true,
    data: {
      overview: {
        totalDataSources: 3,
        totalCampaigns: 8,
        activeCampaigns: 5,
        totalUsers: 25
      },
      campaignMetrics: [
        { type: 'Proactive', count: 3 },
        { type: 'Reactive', count: 2 },
        { type: 'Educational', count: 2 },
        { type: 'Maintenance', count: 1 }
      ],
      dataSourceMetrics: [
        { type: 'CSV Files', count: 2 },
        { type: 'Excel Files', count: 1 },
        { type: 'API Integration', count: 0 }
      ]
    }
  });
});

// Mock analytics detailed endpoint for data dashboard
app.get('/api/v1/analytics/detailed', (req, res) => {
  res.json({
    success: true,
    data: {
      kpis: {
        totalComplaints: 1250,
        slaMetPercentage: 71.2,
        avgResolutionTime: 24.5,
        openVsClosed: { open: 360, closed: 890 }
      },
      dailyTrend: [
        { date: '2025-01-01', complaints: 45 },
        { date: '2025-01-02', complaints: 52 },
        { date: '2025-01-03', complaints: 38 },
        { date: '2025-01-04', complaints: 64 },
        { date: '2025-01-05', complaints: 41 }
      ],
      topCategories: [
        { category: 'Water Supply', count: 320, percentage: 25.6 },
        { category: 'Power Outage', count: 280, percentage: 22.4 },
        { category: 'Transport', count: 200, percentage: 16.0 }
      ],
      slaByDepartment: [
        { department: 'Water', met: 280, missed: 40, percentage: 87.5 },
        { department: 'Electricity', met: 210, missed: 70, percentage: 75.0 },
        { department: 'Transport', met: 150, missed: 50, percentage: 75.0 }
      ]
    }
  });
});

// Mock file upload endpoint
app.post('/api/v1/data/upload', (req, res) => {
  res.json({
    success: true,
    message: 'File uploaded successfully',
    data: {
      dataSourceId: 'demo-source-' + Date.now(),
      recordCount: 150,
      processedRecords: 148,
      errors: 2,
      summary: {
        fields: ['Complaint ID', 'Ward', 'Department', 'Status'],
        quality: 'Good'
      }
    }
  });
});

// Mock data sources endpoint
app.get('/api/v1/data/sources', (req, res) => {
  res.json({
    success: true,
    data: {
      sources: [
        {
          id: 'demo-source-1',
          name: 'Sample_Data.csv',
          type: 'CSV',
          uploadedAt: new Date().toISOString(),
          recordCount: 150
        },
        {
          id: 'demo-source-2', 
          name: 'Q4_2025_Data.xlsx',
          type: 'Excel',
          uploadedAt: new Date(Date.now() - 86400000).toISOString(),
          recordCount: 300
        }
      ]
    }
  });
});

// Mock comprehensive analytics endpoint
app.get('/api/v1/analytics/comprehensive', (req, res) => {
  const { ward, department, category, channel, status } = req.query;
  
  // Mock comprehensive analytics data
  const analytics = {
    kpis: {
      totalComplaints: 2847,
      resolutionRate: '78.5%',
      slaMetPercentage: 71.2,
      averageResolutionHours: 18.5,
      averageResolutionDays: 0.77,
      avgOpenAge: 3.2,
      openVsClosed: {
        open: 614,
        closed: 2233,
        total: 2847
      }
    },
    slaByDepartment: [
      {
        department: 'Water and Sanitation',
        totalComplaints: 1023,
        closedComplaints: 896,
        openComplaints: 127,
        slaMet: 876,
        slaMissed: 147,
        slaPercentage: 85.6
      },
      {
        department: 'Electricity Distribution',
        totalComplaints: 967,
        closedComplaints: 789,
        openComplaints: 178,
        slaMet: 692,
        slaMissed: 275,
        slaPercentage: 71.6
      },
      {
        department: 'Transport and Roads',
        totalComplaints: 642,
        closedComplaints: 412,
        openComplaints: 230,
        slaMet: 356,
        slaMissed: 256,
        slaPercentage: 55.5
      },
      {
        department: 'City Planning',
        totalComplaints: 215,
        closedComplaints: 136,
        openComplaints: 79,
        slaMet: 124,
        slaMissed: 89,
        slaPercentage: 57.7
      }
    ],
    topCategories: [
      { category: 'Water Supply Issue', count: 423, percentage: 14.9 },
      { category: 'Power Outage', count: 367, percentage: 12.9 },
      { category: 'Street Lighting', count: 312, percentage: 11.0 },
      { category: 'Road Maintenance', count: 289, percentage: 10.2 },
      { category: 'Traffic Signal', count: 234, percentage: 8.2 },
      { category: 'Sewer Blockage', count: 198, percentage: 7.0 },
      { category: 'Water Quality', count: 167, percentage: 5.9 },
      { category: 'Pothole Repair', count: 145, percentage: 5.1 }
    ],
    complaintsByWard: [
      { ward: '1', complaints: 289, closed: 234, open: 55, slaMet: 201, resolutionRate: 81.0 },
      { ward: '2', complaints: 367, closed: 298, open: 69, slaMet: 267, resolutionRate: 81.2 },
      { ward: '3', complaints: 234, closed: 189, open: 45, slaMet: 167, resolutionRate: 80.8 },
      { ward: '4', complaints: 456, closed: 356, open: 100, slaMet: 289, resolutionRate: 78.1 },
      { ward: '5', complaints: 312, closed: 267, open: 45, slaMet: 234, resolutionRate: 85.6 },
      { ward: '6', complaints: 198, closed: 167, open: 31, slaMet: 145, resolutionRate: 84.3 },
      { ward: '7', complaints: 423, closed: 356, open: 67, slaMet: 298, resolutionRate: 84.2 },
      { ward: '8', complaints: 167, closed: 145, open: 22, slaMet: 123, resolutionRate: 86.8 },
      { ward: '9', complaints: 267, closed: 234, open: 33, slaMet: 189, resolutionRate: 87.6 },
      { ward: '10', complaints: 345, closed: 289, open: 56, slaMet: 234, resolutionRate: 83.8 }
    ],
    channelMix: [
      { channel: 'Call Center', count: 1245, percentage: 43.7 },
      { channel: 'Mobile App', count: 892, percentage: 31.3 },
      { channel: 'Walk-in', count: 456, percentage: 16.0 },
      { channel: 'Email', count: 178, percentage: 6.3 },
      { channel: 'Social Media', count: 76, percentage: 2.7 }
    ],
    geographicMetrics: {
      topPerformingWards: [
        { ward: 'Ward 2', performance: 'Excellent', slaMet: '85%', resolutionTime: '14.5h' },
        { ward: 'Ward 1', performance: 'Excellent', slaMet: '82%', resolutionTime: '16.2h' },
        { ward: 'Ward 7', performance: 'Good', slaMet: '78%', resolutionTime: '18.4h' }
      ],
      challengingWards: [
        { ward: 'Ward 5', performance: 'Poor', slaMet: '45%', resolutionTime: '32.8h' },
        { ward: 'Ward 8', performance: 'Fair', slaMet: '58%', resolutionTime: '28.1h' },
        { ward: 'Ward 6', performance: 'Fair', slaMet: '62%', resolutionTime: '25.3h' }
      ]
    },
    geographic: {
      totalWards: 10,
      highActivityWards: 4,
      avgComplaintsPerWard: 284.7
    },
    performanceMetrics: {
      fastestResolution: 12.4,
      slowestResolution: 32.8,
      mostActiveChannel: 'Call Center',
      mostActiveWard: 'Ward 7',
      mostActiveCategory: 'Water Supply Issue',
      avgResolutionByChannel: [
        { channel: 'Mobile App', avgHours: 12.4 },
        { channel: 'Call Center', avgHours: 15.8 },
        { channel: 'Email', avgHours: 22.3 },
        { channel: 'Walk-in', avgHours: 18.7 },
        { channel: 'Social Media', avgHours: 25.6 }
      ],
      hourlyDistribution: Array.from({ length: 24 }, (_, i) => ({
        hour: i,
        complaints: Math.floor(Math.random() * 50) + 20
      })),
      monthlyTrend: [
        { month: 'Jan 2025', complaints: 267, closed: 234, slaMet: 189 },
        { month: 'Feb 2025', complaints: 289, closed: 256, slaMet: 201 },
        { month: 'Mar 2025', complaints: 312, closed: 289, slaMet: 234 },
        { month: 'Apr 2025', complaints: 298, closed: 267, slaMet: 223 },
        { month: 'May 2025', complaints: 345, closed: 312, slaMet: 256 },
        { month: 'Jun 2025', complaints: 398, closed: 356, slaMet: 289 },
        { month: 'Jul 2025', complaints: 423, closed: 378, slaMet: 312 },
        { month: 'Aug 2025', complaints: 456, closed: 398, slaMet: 345 },
        { month: 'Sep 2025', complaints: 412, closed: 378, slaMet: 298 },
        { month: 'Oct 2025', complaints: 289, closed: 267, slaMet: 234 },
        { month: 'Nov 2025', complaints: 267, closed: 245, slaMet: 201 },
        { month: 'Dec 2025', complaints: 198, closed: 189, slaMet: 156 }
      ]
    }
  };

  res.json({
    success: true,
    data: analytics,
    message: 'Comprehensive analytics retrieved successfully'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 CRM Platform Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔐 Login endpoint: http://localhost:${PORT}/api/v1/auth/login`);
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});
