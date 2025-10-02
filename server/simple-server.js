const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    message: 'CRM Platform Simple Server is running'
  });
});

// API routes
app.get('/api/auth/me', (req, res) => {
  res.json({
    user: {
      id: '1',
      email: 'admin@crm.com',
      role: 'admin',
      name: 'Admin User'
    }
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (email === 'admin@crm.com' && password === 'admin123') {
    res.json({
      user: {
        id: '1',
        email: 'admin@crm.com',
        role: 'admin',
        name: 'Admin User'
      },
      token: 'demo-token-123'
    });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

// Dashboard data
app.get('/api/dashboard/stats', (req, res) => {
  res.json({
    totalCustomers: 1250,
    activeCampaigns: 8,
    pendingRequests: 45,
    completedTasks: 156
  });
});

// CRM Integration endpoints
app.get('/api/integrations', (req, res) => {
  res.json({
    integrations: [
      {
        id: '1',
        name: 'Demo CRM',
        type: 'salesforce',
        status: 'active',
        lastSync: new Date().toISOString()
      }
    ]
  });
});

app.post('/api/integrations', (req, res) => {
  res.json({
    id: '2',
    name: req.body.name || 'New Integration',
    type: req.body.type || 'generic',
    status: 'pending',
    createdAt: new Date().toISOString()
  });
});

// Campaign endpoints
app.get('/api/campaigns', (req, res) => {
  res.json({
    campaigns: [
      {
        id: '1',
        name: 'Water Conservation Campaign',
        type: 'educational',
        status: 'active',
        targetAudience: 'All residents',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]
  });
});

// Data endpoints
app.get('/api/data/customers', (req, res) => {
  res.json({
    customers: [
      {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com',
        ward: 'Ward 1',
        suburb: 'Downtown',
        serviceType: 'Water',
        status: 'active'
      }
    ]
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`CRM Platform Simple Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

