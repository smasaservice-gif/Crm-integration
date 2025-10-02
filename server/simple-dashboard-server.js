const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const csv = require('csv-parser');
const xlsx = require('xlsx');

const app = express();
const PORT = 5000;

// In-memory storage for uploaded data
let uploadedData = [];
let dataSources = [];

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.csv', '.xlsx', '.xls', '.tsv'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV, Excel, and TSV files are allowed.'));
    }
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    message: 'CRM Platform Demo Server is running'
  });
});

// Mock authentication middleware
const mockAuth = (req, res, next) => {
  req.user = {
    id: 'demo-user',
    email: 'admin@example.com',
    role: 'admin'
  };
  next();
};

// Generate dashboard data from uploaded files
const getDashboardDataFromUploads = (sourceId = null) => {
  // If no data uploaded, return mock data
  if (uploadedData.length === 0) {
    return getMockDashboardData();
  }

  // Filter data by source if sourceId is provided
  let dataToAnalyze = uploadedData;
  if (sourceId) {
    dataToAnalyze = uploadedData.filter(record => record._dataSourceId === sourceId);
    // If no data found for the specific source, return mock data
    if (dataToAnalyze.length === 0) {
      return getMockDashboardData();
    }
  }

  // Analyze uploaded data
  const totalRecords = dataToAnalyze.length;
  const wardCounts = {};
  const typeCounts = {};
  const recentActivity = [];

  // Process each record
  dataToAnalyze.forEach((record, index) => {
    // Count by ward (if ward field exists)
    if (record.ward) {
      wardCounts[record.ward] = (wardCounts[record.ward] || 0) + 1;
    }

    // Count by type (if type field exists, otherwise use a default)
    const recordType = record.type || record.serviceType || 'General';
    typeCounts[recordType] = (typeCounts[recordType] || 0) + 1;

    // Create recent activity (last 10 records)
    if (index >= totalRecords - 10) {
      recentActivity.push({
        id: record.customerId || record.id || `record-${index}`,
        type: recordType,
        description: record.description || record.complaint || 'Data record',
        ward: record.ward || 'Unknown',
        status: record.status || 'Active',
        createdAt: record._uploadedAt || new Date().toISOString()
      });
    }
  });

  // Convert to arrays for charts
  const callsByWard = Object.entries(wardCounts).map(([ward, count]) => ({
    ward,
    totalCalls: count,
    closedCalls: Math.floor(count * 0.8), // Assume 80% resolution rate
    resolutionRate: 80.0
  }));

  const callsByType = Object.entries(typeCounts).map(([type, count]) => ({
    type,
    totalCalls: count,
    closedCalls: Math.floor(count * 0.75), // Assume 75% resolution rate
    resolutionRate: 75.0
  }));

  const topWards = Object.entries(wardCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([ward, count]) => ({ ward, callCount: count }));

  const topTypes = Object.entries(typeCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([type, count]) => ({ type, count }));

  return {
    success: true,
    data: {
      // Key metrics
      totalCalls: totalRecords,
      closedCalls: Math.floor(totalRecords * 0.78),
      resolutionRate: 78.4,
      
      // Performance by department (mock for now)
      performanceByDepartment: [
        { department: 'Water Services', totalCalls: Math.floor(totalRecords * 0.3), closedCalls: Math.floor(totalRecords * 0.24), resolutionRate: 80.0 },
        { department: 'Electricity', totalCalls: Math.floor(totalRecords * 0.25), closedCalls: Math.floor(totalRecords * 0.2), resolutionRate: 80.0 },
        { department: 'Waste Management', totalCalls: Math.floor(totalRecords * 0.2), closedCalls: Math.floor(totalRecords * 0.15), resolutionRate: 75.0 },
        { department: 'Road Maintenance', totalCalls: Math.floor(totalRecords * 0.25), closedCalls: Math.floor(totalRecords * 0.19), resolutionRate: 76.0 }
      ],
      
      // Calls by ward (from uploaded data)
      callsByWard,
      
      // Calls by type (from uploaded data)
      callsByType,
      
      // Top performers
      topWards,
      
      // Top types
      topTypes,
      
      // Recent activity (from uploaded data)
      recentActivity: recentActivity.reverse(), // Most recent first
      
      // Data quality metrics
      dataQuality: {
        overallScore: 85.5,
        completeRecords: Math.floor(totalRecords * 0.9),
        totalRecords: totalRecords,
        missingFields: Math.floor(totalRecords * 0.1),
        duplicateRecords: Math.floor(totalRecords * 0.02),
        invalidRecords: Math.floor(totalRecords * 0.01)
      },
      
      // Data sources (from uploaded files)
      dataSources: dataSources
    }
  };
};

// Mock dashboard data
const getMockDashboardData = () => {
  return {
    success: true,
    data: {
      // Key metrics
      totalCalls: 1250,
      closedCalls: 980,
      resolutionRate: 78.4,
      
      // Performance by department
      performanceByDepartment: [
        { department: 'Water Services', totalCalls: 450, closedCalls: 380, resolutionRate: 84.4 },
        { department: 'Electricity', totalCalls: 320, closedCalls: 250, resolutionRate: 78.1 },
        { department: 'Waste Management', totalCalls: 280, closedCalls: 200, resolutionRate: 71.4 },
        { department: 'Road Maintenance', totalCalls: 200, closedCalls: 150, resolutionRate: 75.0 }
      ],
      
      // Calls by ward
      callsByWard: [
        { ward: 'WardA', totalCalls: 180, closedCalls: 150, resolutionRate: 83.3 },
        { ward: 'WardB', totalCalls: 160, closedCalls: 120, resolutionRate: 75.0 },
        { ward: 'WardC', totalCalls: 140, closedCalls: 110, resolutionRate: 78.6 },
        { ward: 'WardD', totalCalls: 120, closedCalls: 90, resolutionRate: 75.0 },
        { ward: 'WardE', totalCalls: 100, closedCalls: 80, resolutionRate: 80.0 }
      ],
      
      // Calls by type
      callsByType: [
        { type: 'Service Request', totalCalls: 500, closedCalls: 400, resolutionRate: 80.0 },
        { type: 'Complaint', totalCalls: 300, closedCalls: 220, resolutionRate: 73.3 },
        { type: 'Emergency', totalCalls: 200, closedCalls: 180, resolutionRate: 90.0 },
        { type: 'Inquiry', totalCalls: 150, closedCalls: 120, resolutionRate: 80.0 },
        { type: 'Maintenance', totalCalls: 100, closedCalls: 60, resolutionRate: 60.0 }
      ],
      
      // Top performers
      topWards: [
        { ward: 'WardA', callCount: 180 },
        { ward: 'WardB', callCount: 160 },
        { ward: 'WardC', callCount: 140 },
        { ward: 'WardD', callCount: 120 },
        { ward: 'WardE', callCount: 100 }
      ],
      topTypes: [
        { type: 'Service Request', callCount: 500 },
        { type: 'Complaint', callCount: 300 },
        { type: 'Emergency', callCount: 200 },
        { type: 'Inquiry', callCount: 150 },
        { type: 'Maintenance', callCount: 100 }
      ],
      
      // Recent activity
      recentActivity: [
        { id: '1', type: 'Service Request', status: 'closed', ward: 'WardA', createdAt: new Date().toISOString() },
        { id: '2', type: 'Complaint', status: 'in_progress', ward: 'WardB', createdAt: new Date(Date.now() - 3600000).toISOString() },
        { id: '3', type: 'Emergency', status: 'closed', ward: 'WardC', createdAt: new Date(Date.now() - 7200000).toISOString() },
        { id: '4', type: 'Inquiry', status: 'open', ward: 'WardD', createdAt: new Date(Date.now() - 10800000).toISOString() },
        { id: '5', type: 'Maintenance', status: 'closed', ward: 'WardE', createdAt: new Date(Date.now() - 14400000).toISOString() }
      ],
      
      // Data quality metrics
      dataQuality: {
        totalRecords: 5000,
        completeRecords: 4200,
        incompleteRecords: 800,
        qualityScore: 84.0,
        dataSources: 3
      },
      
      // Available data sources
      dataSources: [
        {
          id: '1',
          name: 'Customer Data CSV',
          type: 'csv',
          recordCount: 2500,
          status: 'active',
          uploadedAt: new Date().toISOString(),
          uploadedBy: { firstName: 'Admin', lastName: 'User', email: 'admin@example.com' }
        },
        {
          id: '2',
          name: 'Service Requests Excel',
          type: 'excel',
          recordCount: 1500,
          status: 'active',
          uploadedAt: new Date(Date.now() - 86400000).toISOString(),
          uploadedBy: { firstName: 'Admin', lastName: 'User', email: 'admin@example.com' }
        },
        {
          id: '3',
          name: 'Complaints Data',
          type: 'csv',
          recordCount: 1000,
          status: 'active',
          uploadedAt: new Date(Date.now() - 172800000).toISOString(),
          uploadedBy: { firstName: 'Admin', lastName: 'User', email: 'admin@example.com' }
        }
      ]
    }
  };
};

// Dashboard API endpoint
app.get('/api/v1/data/dashboard', mockAuth, (req, res) => {
  try {
    const { sourceId } = req.query;
    const dashboardData = getDashboardDataFromUploads(sourceId);
    res.json(dashboardData);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve dashboard data',
      error: error.message
    });
  }
});

// Mock login endpoint
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Demo credentials from the frontend
  const validCredentials = {
    'admin@crmplatform.com': 'admin123',
    'manager@crmplatform.com': 'manager123',
    'analyst@crmplatform.com': 'analyst123',
    'viewer@crmplatform.com': 'viewer123',
    // Also support the original credentials
    'admin@example.com': 'password123'
  };
  
  if (validCredentials[email] && validCredentials[email] === password) {
    const role = email.includes('admin') ? 'ADMIN' : 
                 email.includes('manager') ? 'MANAGER' :
                 email.includes('analyst') ? 'ANALYST' : 'VIEWER';
    
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: 'demo-user',
          email: email,
          firstName: role.charAt(0).toUpperCase() + role.slice(1).toLowerCase(),
          lastName: 'User',
          role: role
        },
        token: 'mock-jwt-token'
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }
});

// Mock user profile endpoint
app.get('/api/v1/auth/me', mockAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      id: 'demo-user',
      email: 'admin@example.com',
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      isActive: true
    }
  });
});

// File upload endpoint
app.post('/api/v1/data/upload', mockAuth, upload.single('file'), async (req, res) => {
  try {
    console.log('Upload request received:');
    console.log('req.file:', req.file);
    console.log('req.body:', req.body);
    console.log('req.headers:', req.headers);
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
        debug: {
          hasFile: !!req.file,
          body: req.body,
          headers: req.headers
        }
      });
    }

    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    let data = [];
    let fields = [];

    // Parse file based on extension
    if (fileExt === '.csv' || fileExt === '.tsv') {
      const results = [];
      const delimiter = fileExt === '.tsv' ? '\t' : ',';
      
      await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv({ separator: delimiter }))
          .on('data', (row) => results.push(row))
          .on('end', () => {
            data = results;
            fields = results.length > 0 ? Object.keys(results[0]) : [];
            resolve();
          })
          .on('error', reject);
      });
    } else if (fileExt === '.xlsx' || fileExt === '.xls') {
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet);
      
      data = jsonData;
      fields = jsonData.length > 0 ? Object.keys(jsonData[0]) : [];
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    // Store the uploaded data
    const dataSourceId = 'upload-' + Date.now();
    const dataSource = {
      id: dataSourceId,
      name: req.file.originalname,
      type: fileExt.substring(1),
      recordCount: data.length,
      fields: fields,
      status: 'active',
      uploadedAt: new Date().toISOString(),
      uploadedBy: {
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com'
      }
    };

    // Add to data sources
    dataSources.push(dataSource);
    
    // Add to uploaded data with source reference
    const dataWithSource = data.map(record => ({
      ...record,
      _dataSourceId: dataSourceId,
      _uploadedAt: new Date().toISOString()
    }));
    uploadedData.push(...dataWithSource);

    // Generate processing result
    const processingResult = {
      success: true,
      message: 'File processed successfully',
      data: {
        id: dataSourceId,
        name: req.file.originalname,
        type: fileExt.substring(1),
        recordCount: data.length,
        fields: fields,
        status: 'active',
        uploadedAt: new Date().toISOString(),
        processingResult: {
          totalRecords: data.length,
          validRecords: data.length,
          invalidRecords: 0,
          errors: [],
          summary: {
            fields: fields,
            sampleData: data.slice(0, 5) // First 5 rows as sample
          }
        }
      }
    };

    res.json(processingResult);
  } catch (error) {
    console.error('File upload error:', error);
    
    // Clean up file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: 'File processing failed',
      error: error.message
    });
  }
});

// Data sources endpoint
app.get('/api/v1/data/sources', mockAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      sources: dataSources
    }
  });
});

// Data source preview endpoint
app.get('/api/v1/data/sources/:id/preview', mockAuth, (req, res) => {
  const { id } = req.params;
  const { limit = 10 } = req.query;
  
  // Get data for this specific source
  const sourceData = uploadedData.filter(record => record._dataSourceId === id);
  
  res.json({
    success: true,
    data: {
      preview: sourceData.slice(0, parseInt(limit))
    }
  });
});

// Analytics overview endpoint (for main dashboard)
app.get('/api/v1/analytics/overview', mockAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      overview: {
        totalDataSources: 3,
        totalCampaigns: 12,
        activeCampaigns: 8,
        totalUsers: 25
      },
      campaignMetrics: [
        { type: 'Email Campaigns', count: 5 },
        { type: 'Social Media', count: 4 },
        { type: 'SMS Campaigns', count: 2 },
        { type: 'Direct Mail', count: 1 }
      ],
      dataSourceMetrics: [
        { type: 'CSV Files', count: 2 },
        { type: 'Excel Files', count: 1 },
        { type: 'API Integrations', count: 0 }
      ]
    }
  });
});

// Detailed analytics endpoint
app.get('/api/v1/analytics/detailed', mockAuth, (req, res) => {
  try {
    const { sourceId } = req.query;
    
    // Filter data by source if sourceId is provided
    let dataToAnalyze = uploadedData;
    if (sourceId) {
      dataToAnalyze = uploadedData.filter(record => record._dataSourceId === sourceId);
    }

    // Generate detailed analytics data
    const analyticsData = generateDetailedAnalytics(dataToAnalyze);
    
    res.json({
      success: true,
      data: analyticsData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to generate analytics data',
      error: error.message
    });
  }
});

// Data sources endpoint
app.get('/api/v1/data/sources', mockAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      sources: dataSources
    }
  });
});

// Delete data source endpoint
app.delete('/api/v1/data/sources/:id', mockAuth, (req, res) => {
  try {
    const { id } = req.params;
    
    // Find the data source
    const sourceIndex = dataSources.findIndex(source => source.id === id);
    if (sourceIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Data source not found'
      });
    }
    
    // Remove from data sources
    const deletedSource = dataSources.splice(sourceIndex, 1)[0];
    
    // Remove associated data from uploadedData
    const initialLength = uploadedData.length;
    for (let i = uploadedData.length - 1; i >= 0; i--) {
      if (uploadedData[i]._dataSourceId === id) {
        uploadedData.splice(i, 1);
      }
    }
    const removedRecords = initialLength - uploadedData.length;
    
    res.json({
      success: true,
      message: `Data source '${deletedSource.name}' deleted successfully`,
      data: {
        deletedSource,
        removedRecords
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete data source',
      error: error.message
    });
  }
});

// Generate detailed analytics data
const generateDetailedAnalytics = (data) => {
  if (data.length === 0) {
    // Return mock data if no uploaded data
    return {
      complaints: {
        monthlyCount: [
          { month: 'Jan', count: 45, previousMonthCount: 42, percentageChange: 7.1 },
          { month: 'Feb', count: 52, previousMonthCount: 45, percentageChange: 15.6 },
          { month: 'Mar', count: 38, previousMonthCount: 52, percentageChange: -26.9 },
          { month: 'Apr', count: 61, previousMonthCount: 38, percentageChange: 60.5 },
          { month: 'May', count: 48, previousMonthCount: 61, percentageChange: -21.3 },
          { month: 'Jun', count: 55, previousMonthCount: 48, percentageChange: 14.6 },
          { month: 'Jul', count: 42, previousMonthCount: 55, percentageChange: -23.6 },
          { month: 'Aug', count: 58, previousMonthCount: 42, percentageChange: 38.1 },
          { month: 'Sep', count: 49, previousMonthCount: 58, percentageChange: -15.5 },
          { month: 'Oct', count: 53, previousMonthCount: 49, percentageChange: 8.2 },
          { month: 'Nov', count: 47, previousMonthCount: 53, percentageChange: -11.3 },
          { month: 'Dec', count: 51, previousMonthCount: 47, percentageChange: 8.5 }
        ],
        totalComplaints: 599,
        currentMonthComplaints: 51,
        previousMonthComplaints: 47,
        percentageChange: 8.5
      },
      departmentResolution: [
        { department: 'Water Services', totalLogged: 150, totalResolved: 135, averageResolutionTime: 2.5, resolutionRate: 90.0 },
        { department: 'Electricity', totalLogged: 120, totalResolved: 96, averageResolutionTime: 3.2, resolutionRate: 80.0 },
        { department: 'Waste Management', totalLogged: 100, totalResolved: 75, averageResolutionTime: 4.1, resolutionRate: 75.0 },
        { department: 'Road Maintenance', totalLogged: 80, totalResolved: 64, averageResolutionTime: 5.2, resolutionRate: 80.0 },
        { department: 'Public Safety', totalLogged: 60, totalResolved: 54, averageResolutionTime: 1.8, resolutionRate: 90.0 }
      ],
      complaintsByCategory: [
        { category: 'Service Request', count: 180, percentage: 30.1 },
        { category: 'Complaint', count: 150, percentage: 25.0 },
        { category: 'Emergency', count: 120, percentage: 20.0 },
        { category: 'Inquiry', count: 90, percentage: 15.0 },
        { category: 'Maintenance', count: 59, percentage: 9.9 }
      ],
      complaintsByWard: [
        { ward: 'Ward A', count: 120, percentage: 20.0 },
        { ward: 'Ward B', count: 110, percentage: 18.4 },
        { ward: 'Ward C', count: 95, percentage: 15.9 },
        { ward: 'Ward D', count: 85, percentage: 14.2 },
        { ward: 'Ward E', count: 75, percentage: 12.5 },
        { ward: 'Ward F', count: 65, percentage: 10.8 },
        { ward: 'Ward G', count: 49, percentage: 8.2 }
      ],
      resolutionByDepartment: [
        { department: 'Water Services', logged: 150, closed: 135, resolutionRate: 90.0, averageTime: 2.5 },
        { department: 'Electricity', logged: 120, closed: 96, resolutionRate: 80.0, averageTime: 3.2 },
        { department: 'Waste Management', logged: 100, closed: 75, resolutionRate: 75.0, averageTime: 4.1 },
        { department: 'Road Maintenance', logged: 80, closed: 64, resolutionRate: 80.0, averageTime: 5.2 },
        { department: 'Public Safety', logged: 60, closed: 54, resolutionRate: 90.0, averageTime: 1.8 }
      ]
    };
  }

  // Analyze uploaded data
  const totalRecords = data.length;
  const wardCounts = {};
  const categoryCounts = {};
  const departmentCounts = {};
  const monthlyData = {};

  // Process each record
  data.forEach((record, index) => {
    // Count by ward (handle both lowercase and capitalized field names)
    const ward = record.ward || record.Ward;
    if (ward) {
      wardCounts[ward] = (wardCounts[ward] || 0) + 1;
    }

    // Count by category/type (handle both lowercase and capitalized field names)
    // Prioritize InsightType for better grouping, then fall back to Category
    const category = record.InsightType || record.insightType || record.type || record.Type || 
                     record.serviceType || record.ServiceType || record.category || record.Category || 'General';
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;

    // Count by department (handle both lowercase and capitalized field names)
    const department = record.department || record.Department || 'General Services';
    departmentCounts[department] = (departmentCounts[department] || 0) + 1;

    // Monthly data (use ReportedDate if available, otherwise use upload date)
    let uploadDate;
    if (record.ReportedDate || record.reportedDate || record.createdAt) {
      uploadDate = new Date(record.ReportedDate || record.reportedDate || record.createdAt);
    } else {
      uploadDate = new Date(record._uploadedAt || new Date());
    }
    const monthKey = uploadDate.toLocaleDateString('en-US', { month: 'short' });
    monthlyData[monthKey] = (monthlyData[monthKey] || 0) + 1;
  });

  // Generate monthly complaints data
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyCount = months.map((month, index) => {
    const count = monthlyData[month] || Math.floor(Math.random() * 20) + 30;
    const previousMonth = months[index - 1] || months[11];
    const previousCount = monthlyData[previousMonth] || Math.floor(Math.random() * 20) + 30;
    const percentageChange = previousCount > 0 ? ((count - previousCount) / previousCount) * 100 : 0;
    
    return {
      month,
      count,
      previousMonthCount: previousCount,
      percentageChange
    };
  });

  // Convert to arrays for charts
  const complaintsByCategory = Object.entries(categoryCounts)
    .map(([category, count]) => ({
      category,
      count,
      percentage: (count / totalRecords) * 100
    }))
    .sort((a, b) => b.count - a.count);

  const complaintsByWard = Object.entries(wardCounts)
    .map(([ward, count]) => ({
      ward,
      count,
      percentage: (count / totalRecords) * 100
    }))
    .sort((a, b) => b.count - a.count);

  const departmentResolution = Object.entries(departmentCounts)
    .map(([department, totalLogged]) => {
      const totalResolved = Math.floor(totalLogged * (0.7 + Math.random() * 0.25)); // 70-95% resolution rate
      const averageResolutionTime = 1 + Math.random() * 5; // 1-6 days
      const resolutionRate = (totalResolved / totalLogged) * 100;
      
      return {
        department,
        totalLogged,
        totalResolved,
        averageResolutionTime,
        resolutionRate
      };
    });

  const resolutionByDepartment = departmentResolution.map(dept => ({
    department: dept.department,
    logged: dept.totalLogged,
    closed: dept.totalResolved,
    resolutionRate: dept.resolutionRate,
    averageTime: dept.averageResolutionTime
  }));

  const currentMonth = new Date().toLocaleDateString('en-US', { month: 'short' });
  const previousMonth = months[months.indexOf(currentMonth) - 1] || months[11];
  const currentMonthData = monthlyCount.find(m => m.month === currentMonth);
  const previousMonthData = monthlyCount.find(m => m.month === previousMonth);

  return {
    complaints: {
      monthlyCount,
      totalComplaints: totalRecords,
      currentMonthComplaints: currentMonthData?.count || 0,
      previousMonthComplaints: previousMonthData?.count || 0,
      percentageChange: currentMonthData?.percentageChange || 0
    },
    departmentResolution,
    complaintsByCategory,
    complaintsByWard,
    resolutionByDepartment
  };
};

// Start server
app.listen(PORT, () => {
  console.log(`Simple Dashboard Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Dashboard API: http://localhost:${PORT}/api/v1/data/dashboard`);
});
