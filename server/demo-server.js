// Simple demo server for CRM platform
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    message: 'CRM Platform Demo Server is running'
  });
});

// Demo API routes
app.get('/api/v1/auth/me', (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: 'demo-user-1',
        email: 'admin@crmplatform.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN'
      }
    }
  });
});

app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Demo credentials
  const demoUsers = {
    'admin@crmplatform.com': { password: 'admin123', role: 'ADMIN' },
    'manager@crmplatform.com': { password: 'manager123', role: 'MANAGER' },
    'analyst@crmplatform.com': { password: 'analyst123', role: 'ANALYST' },
    'viewer@crmplatform.com': { password: 'viewer123', role: 'VIEWER' }
  };

  if (demoUsers[email] && demoUsers[email].password === password) {
    res.json({
      success: true,
      data: {
        token: 'demo-jwt-token',
        user: {
          id: 'demo-user-1',
          email: email,
          firstName: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
          lastName: 'User',
          role: demoUsers[email].role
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

// Demo integrations
app.get('/api/v1/integrations', (req, res) => {
  res.json({
    success: true,
    data: {
      integrations: [
        {
          id: 'demo-integration-1',
          name: 'Demo Salesforce CRM',
          type: 'SALESFORCE',
          status: 'ACTIVE',
          description: 'Demo Salesforce integration',
          createdAt: new Date().toISOString()
        },
        {
          id: 'demo-integration-2',
          name: 'Demo Zendesk Support',
          type: 'ZENDESK',
          status: 'INACTIVE',
          description: 'Demo Zendesk integration',
          createdAt: new Date().toISOString()
        }
      ],
      pagination: {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
        hasNext: false,
        hasPrev: false
      }
    }
  });
});

// Demo analytics
app.get('/api/v1/analytics/hotspots', (req, res) => {
  res.json({
    success: true,
    data: {
      hotspots: [
        {
          id: 'hotspot-1',
          ward: 'Ward 1',
          issueTypes: ['Water Leak', 'Street Light'],
          frequency: 45,
          severity: 'HIGH',
          trend: 'increasing',
          affectedResidents: 120,
          averageResolutionTime: 24.5,
          lastIncident: new Date().toISOString()
        },
        {
          id: 'hotspot-2',
          ward: 'Ward 2',
          issueTypes: ['Pothole', 'Garbage Collection'],
          frequency: 32,
          severity: 'MEDIUM',
          trend: 'stable',
          affectedResidents: 85,
          averageResolutionTime: 18.2,
          lastIncident: new Date().toISOString()
        }
      ]
    }
  });
});

// Demo performance scores
app.get('/api/v1/analytics/performance', (req, res) => {
  res.json({
    success: true,
    data: {
      overallScore: {
        overallScore: 78,
        serviceDeliveryScore: 82,
        responseTimeScore: 75,
        resolutionRateScore: 80,
        satisfactionScore: 75,
        performanceLevel: 'good',
        trend: 'improving'
      },
      wardScores: [
        {
          ward: 'Ward 1',
          overallScore: 85,
          serviceDeliveryScore: 88,
          responseTimeScore: 82,
          resolutionRateScore: 85,
          satisfactionScore: 85
        },
        {
          ward: 'Ward 2',
          overallScore: 72,
          serviceDeliveryScore: 75,
          responseTimeScore: 70,
          resolutionRateScore: 75,
          satisfactionScore: 68
        }
      ]
    }
  });
});

// Demo campaigns
app.get('/api/v1/campaigns', (req, res) => {
  res.json({
    success: true,
    data: {
      campaigns: [
        {
          id: 'campaign-1',
          name: 'Water Conservation Campaign',
          type: 'EDUCATIONAL',
          status: 'ACTIVE',
          description: 'Educational campaign about water conservation',
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'campaign-2',
          name: 'Road Maintenance Notice',
          type: 'MAINTENANCE_NOTICE',
          status: 'DRAFT',
          description: 'Notice about upcoming road maintenance',
          startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
        }
      ]
    }
  });
});

// Demo data upload
app.post('/api/v1/data/upload', (req, res) => {
  res.json({
    success: true,
    data: {
      fileId: 'demo-file-1',
      fileName: 'sample-data.csv',
      fileSize: 1024,
      uploadTime: new Date().toISOString(),
      status: 'PROCESSING'
    }
  });
});

// Demo social media
app.get('/api/v1/social-media/posts', (req, res) => {
  res.json({
    success: true,
    data: {
      posts: [
        {
          id: 'post-1',
          platform: 'FACEBOOK',
          content: 'Water conservation tips for residents',
          status: 'PUBLISHED',
          publishedAt: new Date().toISOString()
        },
        {
          id: 'post-2',
          platform: 'TWITTER',
          content: 'Road maintenance schedule update',
          status: 'SCHEDULED',
          publishedAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        }
      ]
    }
  });
});

// Serve static files (if needed)
app.use(express.static(path.join(__dirname, '../client/build')));

// Catch all handler for React app
app.get('*', (req, res) => {
  res.json({
    success: false,
    message: 'API endpoint not found',
    availableEndpoints: [
      'GET /health',
      'POST /api/v1/auth/login',
      'GET /api/v1/auth/me',
      'GET /api/v1/integrations',
      'GET /api/v1/analytics/hotspots',
      'GET /api/v1/analytics/performance',
      'GET /api/v1/campaigns',
      'POST /api/v1/data/upload',
      'GET /api/v1/social-media/posts'
    ]
  });
});

app.listen(PORT, () => {
  console.log(`🚀 CRM Platform Demo Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔐 Demo login: admin@crmplatform.com / admin123`);
  console.log(`📱 Frontend should be running on http://localhost:3000`);
});

