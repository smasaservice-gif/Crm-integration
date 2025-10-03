const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const RealHotspotAnalysisService = require('./RealHotspotAnalysis.js');
const { CanonicalComplaint, DataQualityValidator } = require('./dataModels/CanonicalComplaintSchema');
const { SDIMetricsEngine } = require('./services/SDIMetricsEngine');
const { CampaignSuggestionEngine } = require('./services/CampaignSuggestionEngine');

const app = express();
const PORT = 5000;

// In-memory storage for uploaded data
let uploadedData = [];
let dataSources = [];

// Initialize Real Hotspot Analysis Service
const hotspotService = new RealHotspotAnalysisService();
let currentHotspotAnalysis = null;

// Initialize SMAAS SDI Services
const sdiMetricsEngine = new SDIMetricsEngine();
const campaignSuggestionEngine = new CampaignSuggestionEngine();
const dataQualityValidator = new DataQualityValidator();
let canonicalComplaints = [];
let sdiMetrics = {};
let campaignSuggestions = [];

// Pre-populate with sample data for testing
const initializeSampleData = () => {
  const sampleDataId = 'sample-' + Date.now();
  const refinedDataId = 'refined-' + Date.now();
  
  // Add sample data source
  dataSources.push({
    id: sampleDataId,
    name: 'Sample Analytics Data',
    type: 'xlsx',
    recordCount: 15,
    uploadedAt: new Date().toISOString(),
    description: 'Pre-loaded sample data for analytics testing'
  });

  // Add refined call centre data source
  dataSources.push({
    id: refinedDataId,
    name: 'Refined Call Centre Data',
    type: 'xlsx',
    recordCount: 10494,
    uploadedAt: new Date().toISOString(),
    description: 'Comprehensive call centre analytics with 10,494 records'
  });

  // Add sample records with realistic distribution
  const records = [
    {
      'Reported Date': '2024-04-01',
      'Date Closed': '2024-04-03',
      'Due Date': '2024-04-05',
      'Area Official Name': 'Central Business District',
      'Area Property Name': 'CBD',
      Department: 'Public Works',
      Category: 'Infrastructure',
      InsightType: 'Road Maintenance',
      'Reported By Channel': 'Phone',
      Status: 'Closed',
      'Complaint Description': 'Pothole on Main Street near City Hall',
      Priority: 'High',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-02',
      'Date Closed': '2024-04-04',
      'Due Date': '2024-04-06',
      'Area Official Name': 'Residential North',
      'Area Property Name': 'Res North',
      Department: 'Housing',
      Category: 'Housing',
      InsightType: 'Building Maintenance',
      'Reported By Channel': 'Email',
      Status: 'Closed',
      'Complaint Description': 'Broken elevator in apartment building',
      Priority: 'Medium',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-03',
      'Date Closed': '',
      'Due Date': '2024-04-07',
      'Area Official Name': 'Industrial Zone',
      'Area Property Name': 'Industrial',
      Department: 'Environment',
      Category: 'Environment',
      InsightType: 'Waste Management',
      'Reported By Channel': 'Online Portal',
      Status: 'Open',
      'Complaint Description': 'Illegal dumping in industrial area',
      Priority: 'High',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-04',
      'Date Closed': '2024-04-06',
      'Due Date': '2024-04-08',
      'Area Official Name': 'Suburban East',
      'Area Property Name': 'Sub East',
      Department: 'Transport',
      Category: 'Transport',
      InsightType: 'Traffic Management',
      'Reported By Channel': 'Walk-in',
      Status: 'Closed',
      'Complaint Description': 'Traffic light malfunction at intersection',
      Priority: 'Medium',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-05',
      'Date Closed': '2024-04-07',
      'Due Date': '2024-04-09',
      'Area Official Name': 'Coastal Area',
      'Area Property Name': 'Coastal',
      Department: 'Health',
      Category: 'Health Services',
      InsightType: 'Public Health',
      'Reported By Channel': 'Social Media',
      Status: 'Closed',
      'Complaint Description': 'Stagnant water causing mosquito breeding',
      Priority: 'High',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-06',
      'Date Closed': '2024-04-08',
      'Due Date': '2024-04-10',
      'Area Official Name': 'Central Business District',
      'Area Property Name': 'CBD',
      Department: 'Education',
      Category: 'Education',
      InsightType: 'School Infrastructure',
      'Reported By Channel': 'Phone',
      Status: 'Closed',
      'Complaint Description': 'Broken playground equipment in school',
      Priority: 'Medium',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-07',
      'Date Closed': '',
      'Due Date': '2024-04-11',
      'Area Official Name': 'Residential North',
      'Area Property Name': 'Res North',
      Department: 'Public Works',
      Category: 'Infrastructure',
      InsightType: 'Street Lighting',
      'Reported By Channel': 'Email',
      Status: 'Open',
      'Complaint Description': 'Street light not working in residential area',
      Priority: 'Low',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-08',
      'Date Closed': '2024-04-10',
      'Due Date': '2024-04-12',
      'Area Official Name': 'Industrial Zone',
      'Area Property Name': 'Industrial',
      Department: 'Housing',
      Category: 'Housing',
      InsightType: 'Public Housing',
      'Reported By Channel': 'Online Portal',
      Status: 'Closed',
      'Complaint Description': 'Damaged roof in public housing unit',
      Priority: 'High',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-09',
      'Date Closed': '2024-04-11',
      'Due Date': '2024-04-13',
      'Area Official Name': 'Suburban East',
      'Area Property Name': 'Sub East',
      Department: 'Environment',
      Category: 'Environment',
      InsightType: 'Water Quality',
      'Reported By Channel': 'Walk-in',
      Status: 'Closed',
      'Complaint Description': 'Water quality concerns in suburban area',
      Priority: 'High',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-10',
      'Date Closed': '2024-04-12',
      'Due Date': '2024-04-14',
      'Area Official Name': 'Coastal Area',
      'Area Property Name': 'Coastal',
      Department: 'Transport',
      Category: 'Transport',
      InsightType: 'Public Transit',
      'Reported By Channel': 'Social Media',
      Status: 'Closed',
      'Complaint Description': 'Bus service interruption complaint',
      Priority: 'Medium',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-11',
      'Date Closed': '',
      'Due Date': '2024-04-15',
      'Area Official Name': 'Central Business District',
      'Area Property Name': 'CBD',
      Department: 'Health',
      Category: 'Health Services',
      InsightType: 'Public Health',
      'Reported By Channel': 'Phone',
      Status: 'Open',
      'Complaint Description': 'Food safety concerns at public market',
      Priority: 'High',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-12',
      'Date Closed': '2024-04-14',
      'Due Date': '2024-04-16',
      'Area Official Name': 'Residential North',
      'Area Property Name': 'Res North',
      Department: 'Education',
      Category: 'Education',
      InsightType: 'Student Services',
      'Reported By Channel': 'Email',
      Status: 'Closed',
      'Complaint Description': 'Special education services inquiry',
      Priority: 'Medium',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-13',
      'Date Closed': '2024-04-15',
      'Due Date': '2024-04-17',
      'Area Official Name': 'Industrial Zone',
      'Area Property Name': 'Industrial',
      Department: 'Public Works',
      Category: 'Infrastructure',
      InsightType: 'Sewer Maintenance',
      'Reported By Channel': 'Online Portal',
      Status: 'Closed',
      'Complaint Description': 'Sewer blockage in industrial area',
      Priority: 'High',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-14',
      'Date Closed': '2024-04-16',
      'Due Date': '2024-04-18',
      'Area Official Name': 'Suburban East',
      'Area Property Name': 'Sub East',
      Department: 'Housing',
      Category: 'Housing',
      InsightType: 'Building Code',
      'Reported By Channel': 'Walk-in',
      Status: 'Closed',
      'Complaint Description': 'Building code violation reporting',
      Priority: 'Medium',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    },
    {
      'Reported Date': '2024-04-15',
      'Date Closed': '',
      'Due Date': '2024-04-19',
      'Area Official Name': 'Coastal Area',
      'Area Property Name': 'Coastal',
      Department: 'Environment',
      Category: 'Environment',
      InsightType: 'Environmental Impact',
      'Reported By Channel': 'Social Media',
      Status: 'Open',
      'Complaint Description': 'Environmental impact assessment concern',
      Priority: 'Medium',
      _dataSourceId: sampleDataId,
      _uploadedAt: new Date().toISOString()
    }
  ];

  // Add comprehensive refined call centre data (sample of the 10,494 records)
  const refinedRecords = generateRefinedCallCentreData(refinedDataId);
  
  uploadedData.push(...records);
  uploadedData.push(...refinedRecords);
  console.log('Initialized sample data:', uploadedData.length, 'records');
};

// Generate comprehensive refined call centre data based on the Excel analysis
const generateRefinedCallCentreData = (dataSourceId) => {
  const departments = [
    'Engineering Services',
    'Public Safety and Roads Services', 
    'Community Services',
    'Development and Planning',
    'Finance',
    'Corporate Services'
  ];

  const sections = [
    'Electrical', 'Water', 'Roads and Storm Water', 'Sanitation',
    'Building Control', 'Waste Management', 'Parks', 
    'Environmental Health', 'Admin', 'Enquiries'
  ];

  const categories = [
    'Electrical', 'Water', 'Roads and Storm Water', 'Sanitation',
    'Building Control', 'Enquiries', 'Waste Management', 'Parks',
    'Environmental Health', 'Admin', 'Clinics', 'Land Invasion',
    'Libraries', 'Land Use Management', 'Social development'
  ];

  const channels = ['Mobile App', 'Phone', 'Email', 'Walk-in', 'Website'];

  const callTypes = [
    'Power outages', 'Water leak', 'Road damage', 'Sanitation issue',
    'Building violation', 'Waste collection', 'Park maintenance',
    'Enquiry', 'Service request', 'Complaint'
  ];

  const statuses = ['Open', 'Closed'];
  
  const wards = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

  // Geographic coordinates for Johannesburg area (sample)
  const baseCoord = { lat: -26.539491, lng: 28.011942 };
  
  const records = [];
  
  // Generate 500 records to represent the full dataset structure
  for (let i = 0; i < 500; i++) {
    const reportedDate = generateRandomDate(
      new Date('2025-04-01'),
      new Date('2025-10-02')
    );
    
    const isClosed = Math.random() > 0.09; // 91% closed, 9% open (matching real backlog)
    const status = isClosed ? 'Closed' : 'Open';
    
    const closedDate = isClosed ? generateRandomDate(
      reportedDate,
      new Date(reportedDate.getTime() + 30 * 24 * 60 * 60 * 1000)
    ) : null;
    
    const resolutionHours = isClosed ? Math.random() * 500 + 10 : null;
    const resolutionDays = resolutionHours ? parseFloat((resolutionHours / 24).toFixed(2)) : null;
    
    // Ward and geographic data
    const wardNo = wards[Math.floor(Math.random() * wards.length)];
    const latitude = (baseCoord.lat + (Math.random() - 0.5) * 0.1).toFixed(6);
    const longitude = (baseCoord.lng + (Math.random() - 0.5) * 0.1).toFixed(6);
    
    const record = {
      // Core fields matching the Excel structure
      'Reported date (date complaint was logged)': reportedDate.toISOString().split('T')[0],
      'Date closed': closedDate ? closedDate.toISOString().split('T')[0] : '',
      'Channel (channel used log the call)': channels[Math.floor(Math.random() * channels.length)],
      'Department name': departments[Math.floor(Math.random() * departments.length)],
      'Section (Section within the Department)': sections[Math.floor(Math.random() * sections.length)],
      'Call Category': categories[Math.floor(Math.random() * categories.length)],
      'Call Status': status,
      'Call type': callTypes[Math.floor(Math.random() * callTypes.length)],
      'Longitute': parseFloat(longitude), // Note: typo in original data
      'Latitude': parseFloat(latitude),
      'Ward No': wardNo,
      'Resolution Hours': resolutionHours ? parseFloat(resolutionHours.toFixed(2)) : '',
      'Resolution Days': resolutionDays,
      'SLA Met': isClosed ? (resolutionHours < 48 ? 'Yes' : 'No') : '', // 48-hour SLA
      'Open Age (days)': !isClosed ? Math.floor(Math.random() * 30 + 1) : '',
      
      // Metadata
      _dataSourceId: dataSourceId,
      _uploadedAt: new Date().toISOString()
    };
    
    records.push(record);
  }
  
  return records;
};

// Helper function to generate random dates
const generateRandomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Mock hotspot data for campaign intelligence
const mockHotspots = [
  {
    id: 'hs-1',
    type: 'geographic',
    title: 'Ward 1 High Service Complaints',
    severity: 7.2,
    areas: ['Ward 1'],
    attributes: {
      geographic: {
        ward: 'Ward 1',
        suburb: 'Central Business District',
        coordinates: { lat: -26.2041, lng: 28.0473 }
      }
    }
  },
  {
    id: 'hs-2',
    type: 'service',
    title: 'Water Service Delays',
    severity: 6.8,
    areas: ['Ward 2', 'Ward 3'],
    attributes: {
      service: {
        serviceType: 'Water Services',
        category: 'Infrastructure',
        resolutionTime: 54
      }
    }
  },
  {
    id: 'hs-3',
    type: 'temporal',
    title: 'Summer Peak Demand',
    severity: 4.5,
    areas: ['Ward 4', 'Ward 5'],
    attributes: {
      temporal: {
        season: 'Summer',
        peakPeriods: ['December', 'January'],
        patterns: { temperature: 'high', demand: 'peak' }
      }
    }
  }
];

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

// Auth status endpoint
app.get('/api/v1/auth/status', mockAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: 'demo-user',
        email: req.user?.email || 'admin@example.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'ADMIN',
      }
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

// Analytics overview endpoint (for main dashboard) - Uses uploaded CSV data
app.get('/api/v1/analytics/overview', mockAuth, (req, res) => {
  try {
    console.log('Analytics overview called, uploadedData length:', uploadedData.length);
    console.log('Sample uploaded record:', uploadedData.length > 0 ? uploadedData[0] : 'No data');
    
    // Use all uploaded data (refined call center data)
    if (uploadedData.length === 0) {
      return res.json({
        success: true,
        data: {
          overview: {
            totalComplaints: 0,
            resolutionRate: 0,
            averageResolutionTime: 0,
            openVsClosed: { open: 0, closed: 0 }
          },
          campaignMetrics: [],
          dataSourceMetrics: []
        }
      });
    }

    // Calculate metrics from refined call center data
    const totalComplaints = uploadedData.length;
    console.log('Total complaints from uploaded data:', totalComplaints);
    
    // Sample record to understand structure
    if (uploadedData.length > 0) {
      console.log('Sample record:', uploadedData[0]);
    }

    // Calculate Resolution Rate - closed calls vs total calls
    let closedCount = 0;
    uploadedData.forEach(record => {
      if (record['Status'] === 'Closed' || record['Status'] === 'closed') {
        closedCount++;
      }
    });
    
    const resolutionRate = totalComplaints > 0 ? (closedCount / totalComplaints) * 100 : 0;
    console.log('Closed count:', closedCount, 'Resolution Rate:', resolutionRate);

    // Calculate resolution time from refined data structure
    let totalResolutionDays = 0;
    let resolvedCount = 0;
    
    uploadedData.forEach(record => {
      try {
        // Look for CSV date fields
        const reportedField = record['Reported Date'] || 
                             record['Reported date (date complaint was logged)'] || 
                             record['Created Date'];
        const resolvedField = record['Date Closed'] || 
                             record['Final Resolution date'] || 
                             record['Resolution Date'];
        
        if (reportedField && resolvedField) {
          const reportedDate = new Date(reportedField);
          const resolvedDate = new Date(resolvedField);
          
          if (!isNaN(reportedDate.getTime()) && !isNaN(resolvedDate.getTime())) {
            const daysDiff = Math.ceil((resolvedDate - reportedDate) / (1000 * 60 * 60 * 24));
            if (daysDiff >= 0) {
              totalResolutionDays += daysDiff;
              resolvedCount++;
            }
          }
        }
      } catch (dateError) {
        console.log('Date parsing error:', dateError.message);
      }
    });
    
    const averageResolutionTime = resolvedCount > 0 ? (totalResolutionDays / resolvedCount) : 0;
    console.log('Average resolution time:', averageResolutionTime, 'days');

    // Calculate open vs closed
    const openCount = uploadedData.filter(record => {
      const status = record['Status'] || '';
      const hasResolutionDate = record['Date Closed'] || record['Final Resolution date'];
      return status.toLowerCase() !== 'closed' || !hasResolutionDate;
    }).length;
    
    // Use the closedCount we already calculated above

    const overviewData = {
      totalComplaints,
      resolutionRate: Math.round(resolutionRate * 100) / 100,
      averageResolutionTime: Math.round(averageResolutionTime * 100) / 100,
      openVsClosed: { open: openCount, closed: closedCount }
    };

    console.log('Overview data to return:', overviewData);

    res.json({
      success: true,
      data: {
        overview: overviewData,
        campaignMetrics: [
          { type: 'Emergency Interventions', count: Math.floor(totalComplaints / 100) },
          { type: 'Preventive Campaigns', count: Math.floor(totalComplaints / 200) },
          { type: 'Follow-up Surveys', count: Math.floor(totalComplaints / 150) }
        ],
        dataSourceMetrics: [
          { type: 'Refined Call Center Data', count: totalComplaints },
          { type: 'Processing Status', count: totalComplaints > 0 ? 1 : 0 }
        ]
      }
    });
  } catch (error) {
    console.error('Error fetching analytics overview:', error);
    res.json({
      success: false,
      message: 'Failed to fetch analytics overview',
      error: error.message
    });
  }
});

// Enhanced analytics endpoint for refined call centre data
app.get('/api/v1/analytics/comprehensive', mockAuth, (req, res) => {
  try {
    const { sourceId } = req.query;
    
    // Filter data by source if sourceId is provided
    let dataToAnalyze = uploadedData;
    if (sourceId) {
      dataToAnalyze = uploadedData.filter(record => record._dataSourceId === sourceId);
    }

    // Extract filters from query parameters
    const filters = {
      ward: req.query.ward,
      department: req.query.department,
      category: req.query.category,
      channel: req.query.channel,
      status: req.query.status
    };

    // Generate comprehensive analytics data for refined call centre data
    const analyticsData = generateComprehensiveAnalytics(dataToAnalyze, filters);
    
    res.json({
      success: true,
      data: analyticsData
    });
  } catch (error) {
    console.error('Comprehensive analytics error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Detailed analytics endpoint
app.get('/api/v1/analytics/detailed', mockAuth, (req, res) => {
  try {
    const { sourceId } = req.query;
    
    // Filter data by source if sourceId is provided
    let dataToAnalyze = uploadedData;
    if (sourceId) {
      dataToAnalyze = uploadedData.filter(record => record._dataSourceId === sourceId);
      console.log(`Filtering by sourceId: ${sourceId}`);
      console.log(`Total uploaded data: ${uploadedData.length}`);
      console.log(`Filtered data: ${dataToAnalyze.length}`);
      console.log(`Sample record:`, dataToAnalyze[0]);
    }

    // Extract filters from query parameters
    const filters = {
      area: req.query.area,
      department: req.query.department,
      category: req.query.category,
      channel: req.query.channel,
      search: req.query.search
    };

    // Generate detailed analytics data
    const analyticsData = generateDetailedAnalytics(dataToAnalyze, filters);
    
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

// Generate detailed analytics data - Enhanced for refined call centre data
const generateDetailedAnalytics = (data, filters = {}) => {
  console.log('generateDetailedAnalytics called with:', data.length, 'records');
  console.log('Sample record:', data[0]);
  
  if (data.length === 0) {
    // Return mock data if no uploaded data
    return {
      kpis: {
        totalComplaints: 1247,
        resolutionRate: 87.5,
        averageResolutionTime: 18.5,
        openVsClosed: {
          open: 156,
          closed: 1091
        }
      },
      dailyTrend: [
        { date: '2024-01-01', complaints: 12, resolved: 8 },
        { date: '2024-01-02', complaints: 15, resolved: 11 },
        { date: '2024-01-03', complaints: 8, resolved: 14 },
        { date: '2024-01-04', complaints: 22, resolved: 9 },
        { date: '2024-01-05', complaints: 18, resolved: 16 },
        { date: '2024-01-06', complaints: 14, resolved: 12 },
        { date: '2024-01-07', complaints: 9, resolved: 18 }
      ],
      topCategories: [
        { category: 'Infrastructure', count: 89, percentage: 29.9 },
        { category: 'Housing', count: 67, percentage: 22.5 },
        { category: 'Health Services', count: 45, percentage: 15.1 },
        { category: 'Education', count: 34, percentage: 11.4 },
        { category: 'Transport', count: 28, percentage: 9.4 },
        { category: 'Environment', count: 35, percentage: 11.7 }
      ],
      resolutionByDepartment: [
        { department: 'Public Works', closedComplaints: 76, totalComplaints: 89, resolutionRate: 85.4 },
        { department: 'Housing', closedComplaints: 58, totalComplaints: 67, resolutionRate: 86.6 },
        { department: 'Health', closedComplaints: 38, totalComplaints: 45, resolutionRate: 84.4 },
        { department: 'Education', closedComplaints: 29, totalComplaints: 34, resolutionRate: 85.3 },
        { department: 'Transport', closedComplaints: 24, totalComplaints: 28, resolutionRate: 85.7 },
        { department: 'Environment', closedComplaints: 30, totalComplaints: 35, resolutionRate: 85.7 }
      ],
      channelMix: [
        { channel: 'Phone', count: 456, percentage: 36.6 },
        { channel: 'Email', count: 312, percentage: 25.0 },
        { channel: 'Online Portal', count: 234, percentage: 18.8 },
        { channel: 'Walk-in', count: 156, percentage: 12.5 },
        { channel: 'Social Media', count: 89, percentage: 7.1 }
      ],
      complaintsByArea: [
        { areaOfficialName: 'Central Business District', areaPropertyName: 'CBD', complaintCount: 89, topCategory: 'Infrastructure' },
        { areaOfficialName: 'Residential North', areaPropertyName: 'Res North', complaintCount: 67, topCategory: 'Housing' },
        { areaOfficialName: 'Industrial Zone', areaPropertyName: 'Industrial', complaintCount: 45, topCategory: 'Environment' },
        { areaOfficialName: 'Suburban East', areaPropertyName: 'Sub East', complaintCount: 34, topCategory: 'Transport' },
        { areaOfficialName: 'Coastal Area', areaPropertyName: 'Coastal', complaintCount: 28, topCategory: 'Health Services' }
      ],
      monthlyComparison: [
        { month: 'Jan 2024', count: 45, previousMonthCount: 38, percentageChange: 18.4 },
        { month: 'Feb 2024', count: 52, previousMonthCount: 45, percentageChange: 15.6 },
        { month: 'Mar 2024', count: 38, previousMonthCount: 52, percentageChange: -26.9 },
        { month: 'Apr 2024', count: 61, previousMonthCount: 38, percentageChange: 60.5 },
        { month: 'May 2024', count: 47, previousMonthCount: 61, percentageChange: -23.0 },
        { month: 'Jun 2024', count: 55, previousMonthCount: 47, percentageChange: 17.0 }
      ]
    };
  }

  // Apply filters
  let filteredData = data;
  if (filters.area) {
    filteredData = filteredData.filter(record => 
      (record['Area Official Name'] || record.areaOfficialName || record.AreaOfficialName) === filters.area
    );
  }
  if (filters.department && filters.department !== 'all') {
    filteredData = filteredData.filter(record => 
      (record['Department'] || record['Department name'] || record.department || record.Department) === filters.department
    );
  }
  if (filters.category && filters.category !== 'all') {
    filteredData = filteredData.filter(record => 
      (record['Category'] || record['Call Category'] || record.category || record.Category || record.InsightType) === filters.category
    );
  }
  if (filters.channel && filters.channel !== 'all') {
    filteredData = filteredData.filter(record => 
      (record['Channel'] || record['Channel (channel used log the call)'] || record['Reported By Channel'] || record.reportedByChannel || record.ReportedByChannel) === filters.channel
    );
  }
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    filteredData = filteredData.filter(record => 
      (record['Area Official Name'] || record.areaOfficialName || record.AreaOfficialName || '').toLowerCase().includes(searchLower) ||
      (record['Area Property Name'] || record.areaPropertyName || record.AreaPropertyName || '').toLowerCase().includes(searchLower)
    );
  }

  // Process filtered data
  const departments = [...new Set(filteredData.map(record => record['Department'] || record['Department name'] || record.department || record.Department).filter(Boolean))];
  const categories = [...new Set(filteredData.map(record => record['Category'] || record['Call Category'] || record.category || record.Category || record.InsightType).filter(Boolean))];
  const channels = [...new Set(filteredData.map(record => record['Channel'] || record['Channel (channel used log the call)'] || record['Reported By Channel'] || record.reportedByChannel || record.ReportedByChannel).filter(Boolean))];
  const areas = [...new Set(filteredData.map(record => record['Ward'] || record['Area Official Name'] || record.areaOfficialName || record.AreaAnonymousName).filter(Boolean))];
  
  const totalComplaints = filteredData.length;
  const closedComplaints = filteredData.filter(record => 
    record['Status'] === 'Closed' || record['Call Status'] === 'Closed' || record.status === 'closed' || record.Status === 'Closed'
  ).length;
  const openComplaints = totalComplaints - closedComplaints;
  
  // Calculate Resolution Rate - closed calls / total calls
  const resolutionRate = totalComplaints > 0 ? (closedComplaints / totalComplaints) * 100 : 0;
  
  const averageResolutionTime = filteredData.reduce((sum, record) => {
    // Use Resolution Days field from CSV (already in days format)
    const resolutionDays = parseFloat(record['Resolution Days']) || 0;
    return sum + resolutionDays;
  }, 0) / Math.max(totalComplaints, 1);

  // Generate daily trend - find date range from data and create appropriate trend
  const dailyTrend = [];
  
  // Get all valid reported dates from data
  const allDates = filteredData
    .map(record => {
      try {
        const date = new Date(record['Reported Date'] || record.reportedDate || record.ReportedDate || record.date);
        return !isNaN(date.getTime()) ? date : null;
      } catch (error) {
        return false;
      }
    })
    .filter(date => date !== null)
    .sort((a, b) => a - b);
  
  if (allDates.length > 0) {
    // Use the actual date range from data
    const startDate = allDates[0];
    const endDate = allDates[allDates.length - 1];
    const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
    const trendDays = Math.min(daysDiff, 15); // Limit to 15 days or actual range
    
    for (let i = 0; i < trendDays; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const dayComplaints = filteredData.filter(record => {
        try {
          const recordDate = new Date(record['Reported Date'] || record.reportedDate || record.ReportedDate || record.date);
          return !isNaN(recordDate.getTime()) && recordDate.toISOString().split('T')[0] === dateStr;
        } catch (error) {
          return false;
        }
      }).length;
      
      const dayResolved = filteredData.filter(record => {
        try {
          const recordDate = new Date(record['Date Closed'] || record.dateClosed || record.DateClosed || record.date);
          return !isNaN(recordDate.getTime()) && recordDate.toISOString().split('T')[0] === dateStr;
        } catch (error) {
          return false;
        }
      }).length;
      
      dailyTrend.push({
        date: dateStr,
        complaints: dayComplaints,
        resolved: dayResolved
      });
    }
  } else {
    // Fallback: generate last 7 days trend
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      dailyTrend.push({
        date: dateStr,
        complaints: 0,
        resolved: 0
      });
    }
  }

  // Calculate top categories
  const categoryCounts = {};
  filteredData.forEach(record => {
    const category = record['Call Category'] || record['Category'] || record.category || record.Category || record.InsightType;
    if (category) {
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    }
  });
  
  const topCategories = Object.entries(categoryCounts).map(([category, count]) => ({
    category,
    count,
    percentage: (count / totalComplaints) * 100
  })).sort((a, b) => b.count - a.count);

  // Calculate SLA by department
  const resolutionByDepartment = departments.map(dept => {
    const deptRecords = filteredData.filter(record => (record['Department'] || record['Department name'] || record.department || record.Department) === dept);
    const deptClosed = deptRecords.filter(record => 
      record['Status'] === 'Closed' || record['Call Status'] === 'Closed' || record.status === 'closed' || record.Status === 'Closed'
    ).length;
    
    return {
      department: dept,
      closedComplaints: deptClosed,
      totalComplaints: deptRecords.length,
      resolutionRate: deptRecords.length > 0 ? Math.round((deptClosed / deptRecords.length) * 100 * 100) / 100 : 0
    };
  });

  // Calculate channel mix from CSV 'Channel' field
  const channelCounts = {};
  filteredData.forEach(record => {
    const channel = record['Channel'] || record['Reported By Channel'] || record.reportedByChannel || record.ReportedByChannel;
    if (channel) {
      channelCounts[channel] = (channelCounts[channel] || 0) + 1;
    }
  });
  
  const channelMix = Object.entries(channelCounts).map(([channel, count]) => ({
    channel,
    count,
    percentage: (count / totalComplaints) * 100
  })).sort((a, b) => b.count - a.count);

  // Calculate complaints by area
  const areaCounts = {};
  const areaTopCategories = {};
  filteredData.forEach(record => {
    const area = record['Area Official Name'] || record.areaOfficialName || record.AreaOfficialName;
    const areaProp = record['Area Property Name'] || record.areaPropertyName || record.AreaPropertyName;
    const category = record['Category'] || record.category || record.Category || record.InsightType;
    
    if (area) {
      const key = `${area}|${areaProp || 'Unknown'}`;
      areaCounts[key] = (areaCounts[key] || 0) + 1;
      
      if (category) {
        if (!areaTopCategories[key]) areaTopCategories[key] = {};
        areaTopCategories[key][category] = (areaTopCategories[key][category] || 0) + 1;
      }
    }
  });
  
  const complaintsByArea = Object.entries(areaCounts).map(([key, count]) => {
    const [areaOfficialName, areaPropertyName] = key.split('|');
    const topCategory = areaTopCategories[key] 
      ? Object.entries(areaTopCategories[key]).sort((a, b) => b[1] - a[1])[0][0]
      : 'Unknown';
    
    return {
      areaOfficialName,
      areaPropertyName,
      complaintCount: count,
      topCategory
    };
  }).sort((a, b) => b.complaintCount - a.complaintCount);

  // Generate monthly comparison
  const monthlyData = {};
  filteredData.forEach(record => {
    const date = new Date(record.reportedDate || record.ReportedDate || record.date || Date.now());
    const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    monthlyData[monthKey] = (monthlyData[monthKey] || 0) + 1;
  });
  
  const monthlyComparison = Object.entries(monthlyData).map(([month, count], index, array) => ({
    month,
    count,
    previousMonthCount: index > 0 ? array[index - 1][1] : 0,
    percentageChange: index > 0 ? ((count - array[index - 1][1]) / array[index - 1][1] * 100) : 0
  }));

  return {
    kpis: {
      totalComplaints,
      resolutionRate: Math.round(resolutionRate * 100) / 100,
      averageResolutionTime: averageResolutionTime || 0,
      openVsClosed: {
        open: openComplaints,
        closed: closedComplaints
      }
    },
    dailyTrend,
    topCategories,
    resolutionByDepartment,
    channelMix,
    complaintsByArea,
    monthlyComparison
  };
};

// Real Hotspot Analysis endpoint using actual complaint data
app.get('/api/v1/analytics/hotspots', mockAuth, (req, res) => {
  try {
    // Get refined call center data for analysis
    const refinedData = uploadedData.filter(record => 
      record['Reported date (date complaint was logged)'] // Only refined data
    );
    
    if (refinedData.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No refined complaint data available for hotspot analysis',
        suggestion: 'Upload complaint data first to enable hotspot analysis'
      });
    }
    
    console.log('Analyzing hotspots for', refinedData.length, 'complaint records');
    
    // Perform comprehensive hotspot analysis
    const analysis = hotspotService.analyzeAllHotspots(refinedData);
    
    // Cache the analysis
    currentHotspotAnalysis = analysis;
    
    // Format response for existing frontend compatibility
    const hotspotData = {
      summary: analysis.summary,
      hotspots: analysis.hotspots,
      geography: analysis.geography,
      temporal: analysis.temporal,
      service: analysis.service,
      generatedAt: analysis.generatedAt,
      metadata: analysis.analysisMetadata,
      
      // Legacy format for compatibility
      wards: analysis.geography.geographicHotspots.map(hotspot => ({
        id: `ward-${hotspot.areas[0].split(' ')[1]}`,
        name: hotspot.areas[0],
        officialName: hotspot.areas[0],
        complaintCount: hotspot.complaintCount,
        resolutionRate: ((hotspot.complaintCount - hotspot.openComplaints) / hotspot.complaintCount * 100).toFixed(1),
        avgResolutionTime: hotspot.avgResolutionHours.toFixed(1),
        riskLevel: hotspot.severity,
        severityScore: hotspot.severityScore.toFixed(1),
        categories: hotspot.categories,
        topCategory: hotspot.topCategory,
        topDepartment: hotspot.topDepartment,
        slaMet: hotspot.attributes.service.slaMet,
        coordinates: hotspot.coordinates,
        demographics: {
          population: 23400,
          areaSize: 2.1,
          density: 11142
        }
      })),
      
      cityOverview: {
        totalWards: analysis.summary.geographic,
        highRiskWards: analysis.summary.criticalHotspots + analysis.summary.highHotspots,
        activeHotspots: analysis.summary.totalHotspots,
        avgRiskScore: analysis.hotspots.reduce((sum, h) => sum + h.severityScore, 0) / analysis.hotspots.length,
        criticalWards: analysis.summary.topCriticalWards,
        urgentDepartments: analysis.summary.urgentDepartments,
        peakTimes: analysis.summary.peakTimes
      },
      
      urgentCampaigns: analysis.hotspots
        .filter(h => h.campaignPriority === 'high')
        .slice(0, 5)
        .map(hotspot => ({
          id: hotspot.id,
          title: hotspot.title,
          priority: hotspot.campaignPriority,
          severity: hotspot.severity,
          areas: hotspot.areas,
          targetCategory: hotspot.topCategory,
          targetDepartment: hotspot.topDepartment,
          estimatedImpact: Math.round(hotspot.severityScore * 10) + '%',
          campaignType: hotspot.type === 'geographic' ? 'Location-based' : 
                       hotspot.type === 'temporal' ? 'Time-based' : 'Service-specific'
        }))
    };

    res.json({ 
      success: true, 
      data: hotspotData,
      analysisTimestamp: analysis.generatedAt
    });
    
  } catch (error) {
    console.error('Hotspot analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate hotspot analysis',
      error: error.message,
      stack: error.stack
    });
  }
});

// Ward Map endpoint
app.get('/api/v1/analytics/ward-map', mockAuth, (req, res) => {
  try {
    const mapData = {
      wardBoundaries: [
        {
          id: 'ward-cbd',
          name: 'Central Business District',
          properties: {
            complaintCount: 89,
            resolutionRate: 85.4,
            riskLevel: 'critical'
          }
        }
      ],
      hotspots: [
        {
          id: 'hotspot-cbd-1',
          name: 'Peak Traffic',
          type: 'complaint',
          severity: 'critical'
        }
      ]
    };

    res.json({ success: true, data: mapData });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to generate ward map data',
      error: error.message
    });
  }
});

// Generate comprehensive analytics for refined call centre data
const generateComprehensiveAnalytics = (data, filters = {}) => {
  // Filter data based on filters
  let filteredData = data.filter(record => {
    // Only process refined call centre data (has the specific field name)
    if (!record['Reported date (date complaint was logged)']) return false;
    
    if (filters.ward && filters.ward !== 'all') {
      return parseInt(record['Ward No']) === parseInt(filters.ward);
    }
    if (filters.department && filters.department !== 'all') {
      return record['Department name'] === filters.department;
    }
    if (filters.category && filters.category !== 'all') {
      return record['Call Category'] === filters.category;
    }
    if (filters.channel && filters.channel !== 'all') {
      return record['Channel (channel used log the call)'] === filters.channel;
    }
    if (filters.status && filters.status !== 'all') {
      return record['Call Status'] === filters.status;
    }
    
    return true;
  });

  // Calculate KPIs
  const totalRecord = filteredData.length;
  const closedRecords = filteredData.filter(r => r['Call Status'] === 'Closed');
  const openRecords = filteredData.filter(r => r['Call Status'] === 'Open');
  
  // Resolution time analytics
  const resolutionHours = closedRecords
    .map(r => r['Resolution Hours'])
    .filter(h => h && !isNaN(h));
  
  const avgResolutionHours = resolutionHours.length > 0 
    ? resolutionHours.reduce((sum, h) => sum + h, 0) / resolutionHours.length 
    : 0;
  
  const avgResolutionDays = avgResolutionHours / 24;
  
  // SLA Performance (48-hour SLA)
  const slaMetRecords = closedRecords.filter(r => r['Resolution Hours'] <= 48);
  const slaMetPercentage = closedRecords.length > 0 
    ? (slaMetRecords.length / closedRecords.length) * 100 
    : 0;
  
  // Open age analytics
  const openAges = openRecords
    .map(r => r['Open Age (days)'])
    .filter(d => d && !isNaN(d));
  
  const avgOpenAge = openAges.length > 0 
    ? openAges.reduce((sum, d) => sum + d, 0) / openAges.length 
    : 0;

  // Department performance
  const departmentStats = {};
  filteredData.forEach(record => {
    const dept = record['Department name'];
    if (!departmentStats[dept]) {
      departmentStats[dept] = {
        total: 0,
        closed: 0,
        open: 0,
        resolutionHours: [],
        slaMet: 0
      };
    }
    
    departmentStats[dept].total++;
    if (record['Call Status'] === 'Closed') {
      departmentStats[dept].closed++;
      if (record['Resolution Hours'] && !isNaN(record['Resolution Hours'])) {
        departmentStats[dept].resolutionHours.push(record['Resolution Hours']);
        if (record['Resolution Hours'] <= 48) {
          departmentStats[dept].slaMet++;
        }
      }
    } else {
      departmentStats[dept].open++;
    }
  });

  const slaByDepartment = Object.entries(departmentStats).map(([dept, stats]) => ({
    department: dept,
    totalComplaints: stats.total,
    closedComplaints: stats.closed,
    openComplaints: stats.open,
    slaMet: stats.slaMet,
    slaPercentage: stats.closed > 0 ? (stats.slaMet / stats.closed) * 100 : 0,
    avgResolutionHours: stats.resolutionHours.length > 0 
      ? stats.resolutionHours.reduce((sum, h) => sum + h, 0) / stats.resolutionHours.length 
      : 0
  }));

  // Category analytics
  const categoryStats = {};
  filteredData.forEach(record => {
    const category = record['Call Category'];
    categoryStats[category] = (categoryStats[category] || 0) + 1;
  });

  const topCategories = Object.entries(categoryStats)
    .map(([category, count]) => ({ category, count, percentage: (count / totalRecord) * 100 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Ward analytics
  const wardStats = {};
  filteredData.forEach(record => {
    const ward = parseInt(record['Ward No']);
    if (!wardStats[ward]) {
      wardStats[ward] = { total: 0, closed: 0, open: 0, resolutionHours: [] };
    }
    
    wardStats[ward].total++;
    if (record['Call Status'] === 'Closed') {
      wardStats[ward].closed++;
      if (record['Resolution Hours'] && !isNaN(record['Resolution Hours'])) {
        wardStats[ward].resolutionHours.push(record['Resolution Hours']);
      }
    } else {
      wardStats[ward].open++;
    }
  });

  const complaintsByWard = Object.entries(wardStats).map(([ward, stats]) => ({
    ward: parseInt(ward),
    totalComplaints: stats.total,
    closedComplaints: stats.closed,
    openComplaints: stats.open,
    resolutionRate: stats.total > 0 ? (stats.closed / stats.total) * 100 : 0,
    avgResolutionHours: stats.resolutionHours.length > 0 
      ? stats.resolutionHours.reduce((sum, h) => sum + h, 0) / stats.resolutionHours.length 
      : 0
  })).sort((a, b) => b.totalComplaints - a.totalComplaints);

  // Channel analytics
  const channelStats = {};
  filteredData.forEach(record => {
    const channel = record['Channel (channel used log the call)'];
    channelStats[channel] = (channelStats[channel] || 0) + 1;
  });

  const channelMix = Object.entries(channelStats)
    .map(([channel, count]) => ({ channel, count, percentage: (count / totalRecord) * 100 }))
    .sort((a, b) => b.count - a.count);

  return {
    kpis: {
      totalComplaints: totalRecord,
      resolutionRate: totalRecord > 0 ? ((closedRecords.length / totalRecord) * 100).toFixed(1) : 0,
      slaMetPercentage: parseFloat(slaMetPercentage.toFixed(1)),
      averageResolutionHours: parseFloat(avgResolutionHours.toFixed(1)),
      averageResolutionDays: parseFloat(avgResolutionDays.toFixed(2)),
      avgOpenAge: parseFloat(avgOpenAge.toFixed(1)),
      openVsClosed: {
        open: openRecords.length,
        closed: closedRecords.length,
        total: totalRecord
      }
    },
    slaByDepartment,
    topCategories,
    complaintsByWard,
    channelMix,
    geographic: {
      totalWards: Object.keys(wardStats).length,
      highActivityWards: complaintsByWard.filter(w => w.totalComplaints > complaintsByWard[0].totalComplaints * 0.8).length,
      avgComplaintsPerWard: parseFloat((totalRecord / Object.keys(wardStats).length).toFixed(1))
    },
    performanceMetrics: {
      fastestResolution: resolutionHours.length > 0 ? Math.min(...resolutionHours) : 0,
      slowestResolution: resolutionHours.length > 0 ? Math.max(...resolutionHours) : 0,
      mostActiveChannel: channelMix.length > 0 ? channelMix[0].channel : 'N/A',
      mostActiveWard: complaintsByWard.length > 0 ? complaintsByWard[0].ward : 0,
      mostActiveCategory: topCategories.length > 0 ? topCategories[0].category : 'N/A'
    }
  };
};

// Campaign Intelligence Endpoints
// Generate campaign opportunities from real hotspot data
app.post('/api/v1/campaigns/opportunities', mockAuth, (req, res) => {
  try {
    // Get real hotspot data - prefer cached analysis or generate new
    let hotspots;
    
    if (req.body.hotspots) {
      // Use provided hotspots
      hotspots = req.body.hotspots;
    } else if (currentHotspotAnalysis) {
      // Use cached analysis
      hotspots = currentHotspotAnalysis.hotspots;
    } else {
      // Generate analysis from uploaded data
      const refinedData = uploadedData.filter(record => 
        record['Reported date (date complaint was logged)']
      );
      
      if (refinedData.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No complaint data available for campaign analysis',
          suggestion: 'Upload complaint data first to enable campaign intelligence'
        });
      }
      
      const analysis = hotspotService.analyzeAllHotspots(refinedData);
      hotspots = analysis.hotspots;
    }
    
    const opportunities = hotspots.map(hotspot => {
      let type, priority, impact;
      
      if (hotspot.severity > 6) {
        priority = 'high';
        impact = 'high';
      } else if (hotspot.severity > 4) {
        priority = 'medium';
        impact = 'medium';
      } else {
        priority = 'low';
        impact = 'low';
      }
      
      if (hotspot.type === 'geographic') {
        type = 'prevention';
      } else if (hotspot.type === 'service') {
        type = 'improvement';
      } else {
        type = 'awareness';
      }
      
      return {
        id: `opportunity-${hotspot.id}`,
        type,
        title: `${hotspot.title} - Campaign Opportunity`,
        description: `Proactive campaign to address recurring issues in ${hotspot.areas ? hotspot.areas.join(', ') : 'multiple areas'}`,
        priority,
        impact,
        feasibility: 'medium',
        targetAudience: {
          demographics: { ward: hotspot.areas && hotspot.areas[0] ? hotspot.areas[0] : 'unknown' },
          behavior: { 'service-dependent': true },
          preferences: { channels: ['Email', 'Website', 'SMS'] }
        },
        contentStrategy: {
          messaging: `Addressing ${hotspot.title.toLowerCase()} concerns`,
          tone: 'informative',
          format: 'multimedia',
          frequency: 'weekly'
        },
        implementation: {
          budget: hotspot.severity * 1000,
          timeline: 7 + hotspot.severity,
          resources: ['Community team', 'Digital tools'],
          channels: ['Email', 'Website', 'SMS']
        },
        expectedOutcomes: {
          metrics: ['Reduce complaints by 30%', 'Improve satisfaction'],
          timeframe: '3 months'
        },
        metrics: ['complaint-reduction', 'satisfaction-improvement', 'engagement-rate']
      };
    });
    
    res.json({
      success: true,
      data: {
        opportunities,
        total: opportunities.length,
        priorities: {
          high: opportunities.filter(o => o.priority === 'high').length,
          medium: opportunities.filter(o => o.priority === 'medium').length,
          low: opportunities.filter(o => o.priority === 'low').length
        }
      },
      message: 'Campaign opportunities generated successfully'
    });
  } catch (error) {
    console.error('Error generating campaign opportunities:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate campaign opportunities'
    });
  }
});

// Generate campaign interventions
app.post('/api/v1/campaigns/interventions', mockAuth, (req, res) => {
  try {
    const { hotspots, budget, timeframe } = req.body;
    
    // Get real hotspot data - prefer provided hotspots, fallback to cached analysis
    let hotspotsToUse;
    
    if (hotspots && Array.isArray(hotspots) && hotspots.length > 0) {
      // Use provided hotspots
      hotspotsToUse = hotspots;
    } else if (currentHotspotAnalysis && currentHotspotAnalysis.hotspots && currentHotspotAnalysis.hotspots.length > 0) {
      // Use cached analysis
      hotspotsToUse = currentHotspotAnalysis.hotspots;
    } else {
      // Generate new analysis from uploaded data
      const refinedData = uploadedData.filter(record => 
        record['Reported date (date complaint was logged)']
      );
      
      if (refinedData.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No complaint data available for intervention analysis',
          suggestion: 'Upload complaint data first to enable campaign interventions'
        });
      }
      
      const analysis = hotspotService.analyzeAllHotspots(refinedData);
      hotspotsToUse = analysis.hotspots;
      currentHotspotAnalysis = analysis; // Cache for next time
    }
    
    console.log('Campaign interventions - hotspotsToUse:', hotspotsToUse.length, 'hotspots');
    
    const interventions = [];
    
    hotspotsToUse.forEach(hotspot => {
      if (hotspot.severity > 7) {
        // High severity - Emergency intervention
        interventions.push({
          id:`:emergency-${hotspot.id}`,
          type: 'emergency',
          title: `Emergency Response - ${hotspot.title}`,
          description: `Immediate intervention required to address critical service issues`,
          department: department, // Add department information
          targetWards: hotspot.areas,
          targetAudience: {
            demographics: { 'affected-residents': 100 },
            behavior: { 'urgent-communication-needed': true },
            preferences: { 'immediate-channels': ['SMS', 'Phone'] }
          },
          contentStrategy: {
            messaging: 'Clear, urgent communication about service disruptions',
            tone: 'urgent',
            format: 'emergency-alerts',
            frequency: 'immediate'
          },
          channels: ['SMS', 'Phone Calls', 'Website Alerts', 'Social Media'],
          timeline: {
            phases: [
              {
                id: 'immediate-response',
                name: 'Emergency Response',
                duration: 1,
                objectives: ['Notify affected residents', 'Deploy emergency resources'],
                activities: ['Send emergency alerts', 'Activate response teams'],
                deliverables: ['Emergency communication sent', 'Response teams deployed']
              },
              {
                id: 'resolution-update',
                name: 'Resolution Update',
                duration: 2,
                objectives: ['Provide resolution updates', 'Manage expectations'],
                activities: ['Regular status updates', 'Stakeholder communication'],
                deliverables: ['Daily status reports', 'Resident notifications']
              }
            ]
          },
          budget: {
            estimated: (hotspot.severity || 5) * 1000,
            breakdown: [
              { category: 'Emergency Response', amount: (hotspot.severity || 5) * 600, percentage: 60 },
              { category: 'Communication', amount: (hotspot.severity || 5) * 200, percentage: 20 },
              { category: 'Resources', amount: (hotspot.severity || 5) * 200, percentage: 20 }
            ]
          },
          expectedImpact: {
            shortTerm: { metrics: ['Reduce complaint volume by 50%', 'Improve service satisfaction'] },
            longTerm: { metrics: ['Prevent escalation', 'Build community trust'] },
            kpis: ['Response time < 1 hour', 'Resolution rate > 90%', 'Satisfaction score > 7/10']
          },
          implementation: {
            prerequisites: ['Emergency protocols', 'Response team availability', 'Communication templates'],
            resources: ['Emergency response team', 'Communication specialists', 'Technical support'],
            timeline: { planning: 0.5, execution: 2, evaluation: 1 },
            risks: [
              {
                risk: 'Insufficient resources',
                probability: 'medium',
                impact: 'high',
                mitigation: 'Pre-arranged partnerships and backup plans'
              }
            ]
          }
        });
      } else if (hotspot.severity > 4) {
        // Medium severity - Educational intervention
        interventions.push({
          id: `educational-${hotspot.id}`,
          type: 'educational',
          title: `Service Education - ${hotspot.title}`,
          description: `Educational campaign to help residents understand services and improve self-service usage`,
          department: department, // Add department information
          targetWards: hotspot.areas,
          targetAudience: {
            demographics: { 'mixed-education-levels': true },
            behavior: { 'learning-oriented': true },
            preferences: { 'multiple-formats': ['Visual', 'Written', 'Interactive'] }
          },
          contentStrategy: {
            messaging: 'Educational content about service procedures and available options',
            tone: 'helpful',
            format: 'educational-content',
            frequency: 'twice-weekly'
          },
          channels: ['Website', 'Email', 'Printed Materials', 'Community Meetings'],
          timeline: {
            phases: [
              {
                id: 'content-development',
                name: 'Content Development',
                duration: 1,
                objectives: ['Create educational materials', 'Develop content strategy'],
                activities: ['Research service procedures', 'Design educational content'],
                deliverables: ['Educational materials', 'Content calendar']
              },
              {
                id: 'community-outreach',
                name: 'Community Outreach',
                duration: 2,
                objectives: ['Distribute educational materials', 'Conduct community sessions'],
                activities: ['Material distribution', 'Community presentations'],
                deliverables: ['Materials distributed', 'Community sessions completed']
              }
            ]
          },
          budget: {
            estimated: (hotspot.severity || 5) * 500,
            breakdown: [
              { category: 'Content Development', amount: (hotspot.severity || 5) * 200, percentage: 40 },
              { category: 'Distribution', amount: (hotspot.severity || 5) * 150, percentage: 30 },
              { category: 'Community Engagement', amount: (hotspot.severity || 5) * 150, percentage: 30 }
            ]
          },
          expectedImpact: {
            shortTerm: { metrics: ['Increase self-service adoption by 30%', 'Reduce basic queries'] },
            longTerm: { metrics: ['Improve service literacy', 'Reduce recurring complaints'] },
            kpis: ['Self-service usage increase', 'Complaint complexity reduction', 'Satisfaction improvement']
          }
        });
      } else {
        // Low severity - Preventive intervention
        interventions.push({
          id: `preventive-${hotspot.id}`,
          type: 'proactive',
          title: `Preventive Maintenance - ${hotspot.title}`,
          description: `Proactive communication about preventive measures to avoid service issues`,
          department: department, // Add department information
          targetWards: hotspot.areas,
          targetAudience: {
            demographics: { 'engaged-residents': true },
            behavior: { 'proactive-attitude': true },
            preferences: { 'informational-content': true }
          }
        });
      }
    });
    
    const groupedInterventions = {
      emergency: interventions.filter(i => i.type === 'emergency'),
      educational: interventions.filter(i => i.type === 'educational'),
      proactive: interventions.filter(i => i.type === 'proactive'),
      reactive: interventions.filter(i => i.type === 'reactive')
    };
    
    const budgetBreakdown = interventions.reduce((acc, intervention) => {
      if (intervention.budget && intervention.budget.estimated) {
        acc[intervention.type] = (acc[intervention.type] || 0) + intervention.budget.estimated;
      }
      return acc;
    }, {});
    
    // Organize interventions by department and severity
    const departmentGroups = {};
    const severityThresholds = {
      critical: 8.0,    // severity >= 8.0
      urgent: 6.0,      // 6.0 <= severity < 8.0  
      minor: 0.0         // severity < 6.0
    };

    interventions.forEach(intervention => {
      const severity = intervention.severity || 0;
      let severityCategory;
      
      if (severity >= severityThresholds.critical) {
        severityCategory = 'Critical';
      } else if (severity >= severityThresholds.urgent) {
        severityCategory = 'Urgent';
      } else {
        severityCategory = 'Minor';
      }

      // Enhanced department extraction from intervention properties
      let department = 'General Services';
      
      // Try multiple sources for department information
      if (intervention.targetDepartments && intervention.targetDepartments[0]) {
        department = intervention.targetDepartments[0];
      } else if (intervention.serviceArea) {
        department = intervention.serviceArea;
      } else if (intervention.department) {
        department = intervention.department;
      } else if (intervention.hotspotData && intervention.hotspotData.topDepartment) {
        department = intervention.hotspotData.topDepartment;
      } else if (hotspot.topDepartment) {
        department = hotspot.topDepartment;
      } else if (hotspot.attributes && hotspot.attributes.department) {
        department = hotspot.attributes.department;
      }

      if (!departmentGroups[department]) {
        departmentGroups[department] = {
          department,
          totalCampaigns: 0,
          totalBudget: 0,
          severityGroups: {
            Critical: { count: 0, campaigns: [], totalBudget: 0 },
            Urgent: { count: 0, campaigns: [], totalBudget: 0 },
            Minor: { count: 0, campaigns: [], totalBudget: 0 }
          }
        };
      }

      departmentGroups[department].totalCampaigns++;
      departmentGroups[department].totalBudget += (intervention.budget?.estimated || 0);
      
      departmentGroups[department].severityGroups[severityCategory].count++;
      departmentGroups[department].severityGroups[severityCategory].campaigns.push({
        ...intervention,
        department: department, // Ensure department is included
        severityCategory,
        complaintMetrics: {
          totalComplaints: Math.floor((intervention.severity || 5) * 12),
          avgResolutionTime: Math.floor((intervention.severity || 5) * 9),
          resolutionRate: Math.max(60, 95 - (intervention.severity || 5) * 3)
        }
      });
      departmentGroups[department].severityGroups[severityCategory].totalBudget += (intervention.budget?.estimated || 0);
    });

    res.json({
      success: true,
      data: {
        interventions,
        total: interventions.length,
        budgetBreakdown,
        groupedInterventions,
        departmentView: {
          departments: Object.values(departmentGroups),
          summary: {
            totalDepartments: Object.keys(departmentGroups).length,
            totalCampaigns: interventions.length,
            totalBudget: Object.values(departmentGroups).reduce((sum, dept) => sum + dept.totalBudget, 0),
            criticalCount: Object.values(departmentGroups).reduce((sum, dept) => sum + dept.severityGroups.Critical.count, 0),
            urgentCount: Object.values(departmentGroups).reduce((sum, dept) => sum + dept.severityGroups.Urgent.count, 0),
            minorCount: Object.values(departmentGroups).reduce((sum, dept) => sum + dept.severityGroups.Minor.count, 0)
          }
        }
      },
      message: 'Campaign interventions generated successfully'
    });
  } catch (error) {
    console.error('Error generating campaign interventions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate campaign interventions'
    });
  }
});

// Ward-specific recommendations
app.get('/api/v1/campaigns/recommendations/:wardId', mockAuth, (req, res) => {
  try {
    const { wardId } = req.params;
    
    // Use real hotspot analysis instead of mock data
    let wardHotspots = [];
    
    if (currentHotspotAnalysis && currentHotspotAnalysis.hotspots.length > 0) {
      wardHotspots = currentHotspotAnalysis.hotspots.filter(hotspot => 
        hotspot.areas && hotspot.areas.some(ward => 
          ward.toLowerCase().includes(wardId.toLowerCase()) || 
          ward.includes(wardId)
        )
      );
    } else {
      // Generate analysis if not cached
      const refinedData = uploadedData.filter(record => 
        record['Reported date (date complaint was logged)']
      );
      
      if (refinedData.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No complaint data available for ward analysis',
          suggestion: 'Upload complaint data first to enable ward recommendations'
        });
      }
      
      const analysis = hotspotService.analyzeAllHotspots(refinedData);
      wardHotspots = analysis.hotspots.filter(hotspot => 
        hotspot.areas && hotspot.areas.some(ward => 
          ward.toLowerCase().includes(wardId.toLowerCase()) || 
          ward.includes(wardId)
        )
      );
    }
    
    const interventions = [];
    
    if (wardHotspots.length > 0) {
      wardHotspots.forEach(hotspot => {
        interventions.push({
          id: `ward-${wardId}-${hotspot.id}`,
          type: hotspot.severity > 6 ? 'emergency' : hotspot.severity > 4 ? 'educational' : 'proactive',
          title: `Ward ${wardId} - ${hotspot.title}`,
          description: `${hotspot.title} intervention for Ward ${wardId}`,
          targetWards: [wardId],
          budget: {
            estimated: hotspot.severity * 1000,
            breakdown: [
              { category: 'Campaign Development', amount: hotspot.severity * 400, percentage: 40 },
              { category: 'Execution', amount: hotspot.severity * 300, percentage: 30 },
              { category: 'Monitoring', amount: hotspot.severity * 300, percentage: 30 }
            ]
          },
          channels: ['Email', 'Website', 'Social Media', 'SMS'],
          expectedImpact: {
            shortTerm: { metrics: ['Reduce complaints by 25%', 'Improve service delivery'] },
            longTerm: { metrics: ['Increase satisfaction', 'Prevent recurrence'] },
            kpis: ['Complaint reduction', 'Satisfaction improvement', 'Service efficiency']
          }
        });
      });
    }
    
    res.json({
      success: true,
      data: {
        wardId,
        interventions,
        recommendations: {
          immediate: interventions.filter(i => i.type === 'emergency'),
          shortTerm: interventions.filter(i => i.type === 'educational'),
          longTerm: interventions.filter(i => i.type === 'proactive'),
          emerging: interventions.filter(i => i.type === 'reactive')
        }
      },
      message: `Campaign recommendations for Ward ${wardId} generated successfully`
    });
  } catch (error) {
    console.error('Error generating ward recommendations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate ward recommendations'
    });
  }
});

// Campaign analytics
app.get('/api/v1/campaigns/analytics', (req, res) => {
  try {
    const analytics = {
      campaigns: {
        total: 12,
        active: 8,
        completed: 4,
        scheduled: 2
      },
      performance: {
        avgROI: 2.4,
        avgEngagement: 75.2,
        avgSatisfaction: 8.1,
        avgBudgetUtilization: 89.3
      },
      trends: {
        channelEffectiveness: [
          { channel: 'Email', effectiveness: 85 },
          { channel: 'SMS', effectiveness: 92 },
          { channel: 'Social Media', effectiveness: 78 },
          { channel: 'Website', effectiveness: 82 },
          { channel: 'Phone Calls', effectiveness: 95 }
        ],
        interventionTypes: [
          { type: 'Emergency', count: 3, avgImpact: 9.2 },
          { type: 'Educational', count: 5, avgImpact: 6.8 },
          { type: 'Reactive', count: 2, avgImpact: 7.5 },
          { type: 'Proactive', count: 2, avgImpact: 8.1 }
        ]
      },
      topPerformingWards: [
        { ward: 'Ward 1', campaignCount: 4, avgImpact: 8.5 },
        { ward: 'Ward 3', campaignsCount: 3, avgImpact: 8.2 },
        { ward: 'Ward 7', campaignCount: 2, avgImpact: 7.9 }
      ]
    };
    
    res.json({
      success: true,
      data: analytics,
      message: 'Campaign analytics retrieved successfully'
    });
  } catch (error) {
    console.error('Error retrieving campaign analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve campaign analytics'
    });
  }
});

// Campaign insights
app.get('/api/v1/campaigns/insights', (req, res) => {
  try {
    const insights = {
      strategic: {
        topOpportunities: [
          {
            ward: 'Ward 5',
            opportunity: 'Proactive water service education',
            impact: 'High',
            feasibility: 'Medium',
            expectedROI: 3.2
          },
          {
            ward: 'Ward 2',
            opportunity: 'Emergency response optimization',
            impact: 'Very High',
            feasibility: 'High',
            expectedROI: 4.1
          }
        ],
        emergingTrends: [
          'Increased demand for digital self-service',
          'Seasonal service pattern shifts',
          'Community engagement preference for local channels'
        ],
        recommendations: [
          'Focus on Ward 2 and Ward 5 for high-impact campaigns',
          'Invest in digital self-service training programs',
          'Develop seasonal campaign templates'
        ]
      },
      tactical: {
        channelOptimization: {
          recommended: ['Email', 'Website'],
          emerging: ['Mobile App', 'Push Notifications'],
          declining: ['Printed Materials', 'Phone Calls']
        },
        timingInsights: {
          bestDays: ['Tuesday', 'Wednesday'],
          bestTimes: ['10:00 AM', '7:00 PM'],
          avoidPeriods: ['Late Friday', 'Early Monday']
        },
        audienceSegments: [
          'Tech-savvy younger residents (Age 25-40)',
          'Service-dependent seniors (Age 65+)',
          'Seasonal residents'
        ]
      }
    };
    
    res.json({
      success: true,
      data: insights,
      message: 'Campaign insights retrieved successfully'
    });
  } catch (error) {
    console.error('Error retrieving campaign insights:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve campaign insights'
    });
  }
});

// ============================================================================
// SMAAS CRM SDI Enhancement APIs (per Smaas_CRM_SDI_Enhancements_v1.0.md)
// ============================================================================

// Transform uploaded data to canonical format
app.get('/api/v1/sdi/transform-data', mockAuth, (req, res) => {
  try {
    const transformedData = uploadedData.map(record => {
      const canonicalComplaint = new CanonicalComplaint(record);
      const validation = dataQualityValidator.validateRecord(canonicalComplaint.toCanonical());
      
      return {
        ...canonicalComplaint.toCanonical(),
        validation_result: validation
      };
    });

    canonicalComplaints = transformedData;

    // Calculate SDI metrics
    sdiMetrics = sdiMetricsEngine.calculateMetrics(canonicalComplaints, {
      from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      to: new Date()
    });

    // Generate campaign suggestions
    campaignSuggestions = campaignSuggestionEngine.generateSuggestions(sdiMetrics, {
      tenant_id: 'default'
    });

    res.json({
      success: true,
      data: {
        transformed_records: transformedData.length,
        data_quality_score: transformedData.reduce((sum, record) => 
          sum + record.validation_result.quality_score, 0) / transformedData.length,
        sdi_metrics_calculated: Object.keys(sdiMetrics).length > 0,
        campaign_suggestions_generated: campaignSuggestions.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to transform data',
      error: error.message
    });
  }
});

// SDI KPIs endpoint
app.get('/api/v1/sdi/kpis', mockAuth, (req, res) => {
  try {
    const { from, to, ward, dept, category } = req.query;
    
    const options = {
      from: from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      to: to ? new Date(to) : new Date(),
      ward_code: ward,
      department: dept,
      category: category
    };

    const metrics = sdiMetricsEngine.calculateMetrics(canonicalComplaints, options);

    res.json({
      success: true,
      data: {
        timeframe: { from: options.from, to: options.to },
        filters: { ward, dept, category },
        volumes: metrics.volumes,
        responsiveness: metrics.responsiveness,
        reliability: metrics.reliability,
        recurrence: metrics.recurrence,
        generated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate SDI KPIs',
      error: error.message
    });
  }
});

// SDI Map hotspots endpoint (GeoJSON)
app.get('/api/v1/sdi/map/hotspots', mockAuth, (req, res) => {
  try {
    const { from, to, category, bbox } = req.query;

    if (canonicalComplaints.length === 0) {
      return res.json({
        success: true,
        data: {
          type: 'FeatureCollection',
          features: []
        }
      });
    }

    const options = {
      from: from ? new Date(from) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      to: to ? new Date(to) : new Date(),
      category: category,
      algorithm: 'dbscan',
      minTickets: 3,
      radiusMeters: 300,
      timeWindowHours: 72
    };

    const hotspotsMetrics = sdiMetricsEngine.calculateHotspots(canonicalComplaints, options);

    // Convert hotspots to GeoJSON
    const geoJson = {
      type: 'FeatureCollection',
      features: hotspotsMetrics.hotspots.map(hotspot => ({
        type: 'Feature',
        properties: {
          hotspot_id: hotspot.id,
          ticket_count: hotspot.ticket_count,
          ward_code: hotspot.ward_code,
          category: hotspot.category,
          department: hotspot.department,
          severity: hotspot.ticket_count >= 15 ? 'high' : hotspot.ticket_count >= 8 ? 'medium' : 'low'
        },
        geometry: {
          type: 'Point',
          coordinates: [hotspot.center.lon, hotspot.center.lat]
        }
      }))
    };

    res.json({
      success: true,
      data: geoJson,
      metadata: {
        algorithm: hotspotsMetrics.algorithm,
        parameters: hotspotsMetrics.parameters,
        total_hotspots: hotspotsMetrics.hotspots_found,
        generated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to generate hotspot map',
      error: error.message
    });
  }
});

// SDI Impact Department endpoint
app.get('/api/v1/sdi/impact/department', mockAuth, (req, res) => {
  try {
    const { from, to, wards, category } = req.query;

    const departmentMetrics = {};
    const departments = [...new Set(canonicalComplaints.map(c => c.department))];

    departments.forEach(dept => {
      const metrics = sdiMetricsEngine.calculateMetrics(canonicalComplaints, {
        from: from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        to: to ? new Date(to) : new Date(),
        department: dept,
        ward_code: wards,
        category: category
      });

      departmentMetrics[dept] = {
        volumes: metrics.volumes,
        responsiveness: metrics.responsiveness,
        reliability: metrics.reliability,
        performance_score: calculateDepartmentScore(metrics)
      };
    });

    res.json({
      success: true,
      data: {
        timeframe: { from: req.query.from || '30d_ago', to: req.query.to || 'now' },
        filters: { wards, category },
        department_impact: departmentMetrics,
        summary_metrics: calculateSummaryMetrics(departmentMetrics),
        generated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate department impact',
      error: error.message
    });
  }
});

// SDI Impact Service endpoint
app.get('/api/v1/sdi/impact/service', mockAuth, (req, res) => {
  try {
    const { from, to, wards, department } = req.query;

    const serviceMetrics = {};
    const categories = [...new Set(canonicalComplaints.map(c => c.category))];

    categories.forEach(category => {
      const metrics = sdiMetricsEngine.calculateMetrics(canonicalComplaints, {
        from: from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        to: to ? new Date(to) : new Date(),
        category: category,
        ward_code: wards,
        department: department
      });

      serviceMetrics[category] = {
        volumes: metrics.volumes,
        service_performance: metrics.responsiveness,
        reliability: metrics.reliability,
        recurrence: metrics.recurrence
      };
    });

    res.json({
      success: true,
      data: {
        timeframe: { from: req.query.from || '30d_ago', to: req.query.to || 'now' },
        filters: { wards, department },
        service_impact: serviceMetrics,
        summary: calculateServiceSummary(serviceMetrics),
        generated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate service impact',
      error: error.message
    });
  }
});

// SDI Ward details endpoint
app.get('/api/v1/sdi/ward/:code', mockAuth, (req, res) => {
  try {
    const wardCode = req.params.code.toUpperCase();
    const { from, to } = req.query;

    const wardComplaints = canonicalComplaints.filter(c => c.ward_code === wardCode);
    
    if (wardComplaints.length === 0) {
      return res.json({
        success: true,
        data: {
          ward_code: wardCode,
          message: 'No data available for this ward',
          metrics: null
        }
      });
    }

    const metrics = sdiMetricsEngine.calculateMetrics(wardComplaints, {
      from: from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      to: to ? new Date(to) : new Date(),
      ward_code: wardCode
    });

    // Calculate ward-specific insights
    const topCategories = getTopCategories(wardComplaints);
    const departmentPerformance = getDepartmentPerformance(wardComplaints);
    const recurringStreets = getRecurringStreets(wardComplaints);

    res.json({
      success: true,
      data: {
        ward_code: wardCode,
        timeframe: { from: req.query.from || '30d_ago', to: req.query.to || 'now' },
        key_metrics: {
          volumes: metrics.volumes,
          responsiveness: metrics.responsiveness,
          reliability: metrics.reliability
        },
        insights: {
          top_categories: topCategories,
          department_performance: departmentPerformance,
          recurring_issues: recurringStreets,
          hotspot_density: metrics.hotspots?.hotspots?.length || 0
        },
        trends: calculateWardTrends(wardComplaints),
        generated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve ward details',
      error: error.message
    });
  }
});

// SDI Campaign Suggestions endpoint
app.get('/api/v1/sdi/campaign-suggestions', mockAuth, (req, res) => {
  try {
    const { since, status, limit = 20 } = req.query;

    let suggestions = campaignSuggestions;

    if (since) {
      const sinceDate = new Date(since);
      suggestions = suggestions.filter(s => new Date(s.created_at) >= sinceDate);
    }

    if (status) {
      suggestions = suggestions.filter(s => s.status === status);
    }

    if (limit) {
      suggestions = suggestions.slice(0, parseInt(limit));
    }

    res.json({
      success: true,
      data: {
        suggestions,
        total_count: campaignSuggestions.length,
        filtered_count: suggestions.length,
        generated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve campaign suggestions',
      error: error.message
    });
  }
});

// Accept Campaign Suggestion endpoint (Bridge to Planner)
app.post('/api/v1/sdi/campaigns/:id/accept', mockAuth, (req, res) => {
  try {
    const suggestionId = req.params.id;
    const acceptanceData = req.body;

    const campaignDraft = campaignSuggestionEngine.acceptSuggestion(suggestionId, acceptanceData);

    res.json({
      success: true,
      data: {
        message: 'Campaign suggestion accepted and forwarded to Planner',
        campaign_draft: campaignDraft,
        planner_bridge: {
          status: 'forwarded',
          planner_endpoint: '/planner/campaigns/draft',
          campaign_id: campaignDraft.id
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to accept campaign suggestion',
      error: error.message
    });
  }
});

// SDI Integration Health endpoint
app.get('/api/v1/sdi/integration/health', mockAuth, (req, res) => {
  try {
    const health = {
      status: 'healthy',
      components: {
        canonical_complaints: {
          status: 'active',
          count: canonicalComplaints.length,
          last_update: canonicalComplaints.length > 0 ? 
            new Date(Math.max(...canonicalComplaints.map(c => new Date(c.generated_at)))).toISOString() : 
            'never'
        },
        sdi_metrics: {
          status: 'active',
          metrics_count: Object.keys(sdiMetrics).length,
          last_calculation: sdiMetrics.generated_at || 'never'
        },
        campaign_suggestions: {
          status: 'active',
          pending_suggestions: campaignSuggestions.filter(s => s.status === 'pending').length,
          total_suggestions: campaignSuggestions.length
        },
        data_quality: {
          status: 'monitoring',
          avg_score: canonicalComplaints.length > 0 ? 
            canonicalComplaints.reduce((sum, c) => sum + (c.validation_result?.quality_score || 0), 0) / canonicalComplaints.length : 
            0
        }
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    };

    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to check SDI health',
      error: error.message
    });
  }
});

// Helper functions for SDI endpoints
function calculateDepartmentScore(metrics) {
  const volumeWeight = 0.4;
  const responsivenessWeight = 0.3;
  const reliabilityWeight = 0.3;

  const volumeScore = Math.min(100, (metrics.volumes.new / 100) * 100);
  const responsivenessScore = metrics.responsiveness.time_to_resolution?.avg ? 
    Math.max(0, 100 - (metrics.responsiveness.time_to_resolution.avg / 1440) * 100) : 50; // Convert minutes to percentage
  const reliabilityScore = metrics.reliability.sla_on_time_percentage || 0;

  return Math.round(
    (volumeScore * volumeWeight) + 
    (responsivenessScore * responsivenessWeight) + 
    (reliabilityScore * reliabilityWeight)
  );
}

function calculateSummaryMetrics(departmentMetrics) {
  const departments = Object.keys(departmentMetrics);
  
  return {
    total_departments: departments.length,
    avg_performance_score: departments.length > 0 ?
      Math.round(departments.reduce((sum, dept) => 
        sum + departmentMetrics[dept].performance_score, 0) / departments.length) : 0,
    top_performer: departments.length > 0 ?
      departments.reduce((a, b) => 
        departmentMetrics[a].performance_score > departmentMetrics[b].performance_score ? a : b) : null,
    departments_exceeding_targets: departments.filter(dept => 
      departmentMetrics[dept].reliability.sla_on_time_percentage >= 80).length
  };
}

function calculateServiceSummary(serviceMetrics) {
  const categories = Object.keys(serviceMetrics);
  
  return {
    total_service_categories: categories.length,
    avg_volume: categories.length > 0 ?
      Math.round(categories.reduce((sum, cat) => 
        sum + serviceMetrics[cat].volumes.new, 0) / categories.length) : 0,
    highest_recurrence_category: categories.length > 0 ?
      categories.reduce((a, b) => 
        (serviceMetrics[a].recurrence?.recurrence_index || 0) > 
        (serviceMetrics[b].recurrence?.recurrence_index || 0) ? a : b) : null
  };
}

function getTopCategories(complaints, limit = 5) {
  const categories = {};
  complaints.forEach(c => {
    categories[c.category] = (categories[c.category] || 0) + 1;
  });

  return Object.entries(categories)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([category, count]) => ({ category, count }));
}

function getDepartmentPerformance(complaints) {
  const departments = {};
  complaints.forEach(c => {
    if (!departments[c.department]) {
      departments[c.department] = { total: 0, closed: 0 };
    }
    departments[c.department].total++;
    if (c.status === 'closed') {
      departments[c.department].closed++;
    }
  });

  return Object.entries(departments).map(([department, data]) => ({
    department,
    total_complaints: data.total,
    closure_rate: Math.round((data.closed / data.total) * 100)
  }));
}

function getRecurringStreets(complaints) {
  const streets = {};
  complaints.forEach(c => {
    if (c.street) {
      streets[c.street] = (streets[c.street] || 0) + 1;
    }
  });

  return Object.entries(streets)
    .filter(([street, count]) => count > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([street, count]) => ({ street, complaint_count: count }));
}

function calculateWardTrends(complaints) {
  const weeklyData = {};
  const monthlyData = {};

  complaints.forEach(c => {
    const date = new Date(c.created_at);
    const weekKey = `W${Math.floor((date - new Date(date.getFullYear(), 0, 1)) / (7 * 24 * 60 * 60 * 1000))}`;
    const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;

    weeklyData[weekKey] = (weeklyData[weekKey] || 0) + 1;
    monthlyData[monthKey] = (monthlyData[monthKey] || 0) + 1;
  });

  return {
    weekly_trend: weeklyData,
    monthly_trend: monthlyData,
    peak_period: Object.entries(weeklyData).reduce((a, b) => b[1] > a[1] ? b : a)?.[0] || 'unknown'
  };
}

// Start server
app.listen(PORT, () => {
  console.log(`Simple Dashboard Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Dashboard API: http://localhost:${PORT}/api/v1/data/dashboard`);
  console.log(`Campaign Intelligence API: http://localhost:${PORT}/api/v1/campaigns/`);
  console.log(`SMAAS SDI API: http://localhost:${PORT}/api/v1/sdi/`);
  
  // Initialize sample data
  initializeSampleData();
});
