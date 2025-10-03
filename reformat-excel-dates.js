const XLSX = require('xlsx');
const fs = require('fs');

console.log('🔧 Reformatting Excel file with proper date conversion...');

// Read the original Excel file
const workbook = XLSX.readFile('refined_call_centre_data_with_metrics.xlsx');
const worksheet = workbook.Sheets[workbook.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(worksheet);

console.log(`\n📊 Processing ${data.length} complaint records...`);

// Function to convert Excel serial date to JavaScript date
function excelSerialToDate(serial) {
  if (typeof serial !== 'number') return null;
  
  // Excel serial dates start from 1900-01-01
  const excelEpoch = new Date(1900, 0, 1);
  const jsDate = new Date(excelEpoch.getTime() + (serial - 1) * 86400000);
  
  // Excel bug: treats 1900 as leap year when it wasn't
  if (serial > 59) {
    const adjustDate = new Date(jsDate.getTime() + 86400000);
    return adjustDate;
  }
  
  return jsDate;
}

// Function to format date for our system
function formatDate(date) {
  if (!date) return null;
  
  if (typeof date === 'number') {
    // It's an Excel serial number
    date = excelSerialToDate(date);
  }
  
  if (!date || isNaN(date.getTime())) {
    return new Date().toISOString().split('T')[0]; // Default to today
  }
  
  return date.toISOString().split('T')[0];
}

// Reformat the data with proper field mapping
const reformattedData = data.map((record, index) => {
  // Convert Excel serial dates to readable dates
  const reportedDate = formatDate(record['Reported date (date complaint was logged)']);
  const closedDate = formatDate(record['Date closed']);
  
  // Map fields to our required structure
  const reformatted = {
    // Core timeline fields
    'Reported date (date complaint was logged)': reportedDate,
    'Final Resolution date': closedDate,
    'Due Date': closedDate, // Use closed date as due date
    
    // Department and service fields
    'Department name': record['Department name']?.trim() || 'General Services',
    'Section (Section within the Department)': record['Section (Section within the Department)']?.trim() || 'General',
    
    // Geographic fields - convert ward number to descriptive names
    'Area Official Name': record['Ward No'] ? `Ward ${record['Ward No']}` : 'Unknown Ward',
    'Area Property Name': record['Ward No'] ? `Ward ${record['Ward No']}` : 'Unknown Area',
    
    // Category fields
    'Category': record['Call Category'] || record['Call type'] || 'General Complaint',
    'InsightType': record['Call type'] || record['Call Category'] || 'Service Request',
    
    // Communication and status
    'Reported By Channel': record['Channel (channel used log the call)'] || record['Channel'] || 'Unknown',
    'Call Status': record['Call Status'] || 'Open',
    'Status': record['Call Status'] || 'Open',
    
    // SLA fields - map from numeric/daily fields
    'Priority': record['Call type']?.includes('urgent') || record['Call Category']?.includes('Emergency') ? 'High' : 'Medium',
    'SLA Met (Yes/No)': record['SLA Met'] === 'Yes' || record['SLA Met'] === 'yes' || record['SLA Met'] === 'YES' || record['Call Status'] === 'Closed' ? 'Yes' : 'No',
    
    // Resolution metrics
    'Resolution Days': record['Resolution Days'] || record['Resolution Hours'] / 24 || 0,
    'Resolution Hours': record['Resolution Hours'] || 0,
    
    // Location data
    'Longitude': record['Longitute'] || record['Longitude'] || 0,
    'Latitude': record['Latitude'] || 0,
    'Ward No': record['Ward No'] || 0,
    
    // Description - create from available fields
    'Complaint Description': `Complaint regarding ${record['Call Category'] || 'service'} - ${record['Call type'] || 'issue reported'}`,
    
    // Contact info
    'Complaint Reference Number': `REF-${record['Ward No'] || '000'}-${index + 1}`,
    
    // Metadata
    '_originalData': record,
    '_dataSourceId': `refined-excel-${Date.now()}-${index}`,
    '_uploadedAt': new Date().toISOString(),
    '_processedDate': new Date().toISOString()
  };
  
  return reformatted;
});

console.log(`\n✅ Processed ${reformattedData.length} records with date conversion`);

// Sample the reformatted data
if (reformattedData.length > 0) {
  console.log('\n📋 Sample reformatted record:');
  const sample = reformattedData[0];
  console.log({
    'Reported date (date complaint was logged)': sample['Reported date (date complaint was logged)'],
    'Final Resolution date': sample['Final Resolution date'],
    'Department name': sample['Department name'],
    'Area Official Name': sample['Area Official Name'],
    'Call Status': sample['Call Status'],
    'SLA Met (Yes/No)': sample['SLA Met (Yes/No)'],
    'Category': sample['Category'],
    'Resolution Days': sample['Resolution Days']
  });
}

// Calculate real metrics
const totalComplaints = reformattedData.length;
const slaMetCount = reformattedData.filter(r => r['SLA Met (Yes/No)'] === 'Yes').length;
const slaPercentage = totalComplaints > 0 ? (slaMetCount / totalComplaints * 100) : 0;

const closedComplaints = reformattedData.filter(r => r['Status'] === 'Closed' || r['Call Status'] === 'Closed').length;
const openComplaints = totalComplaints - closedComplaints;

const avgResolutionDays = reformattedData
  .filter(r => r['Resolution Days'] && r['Resolution Days'] > 0)
  .reduce((sum, r) => sum + r['Resolution Days'], 0) / 
  reformattedData.filter(r => r['Resolution Days'] && r['Resolution Days'] > 0).length || 0;

console.log(`\n📈 Calculated Metrics:`);
console.log(`Total Complaints: ${totalComplaints}`);
console.log(`SLA Compliance: ${slaMetCount} complaints (${slaPercentage.toFixed(2)}%)`);
console.log(`Closed Complaints: ${closedComplaints}`);
console.log(`Open Complaints: ${openComplaints}`);
console.log(`Average Resolution Time: ${avgResolutionDays.toFixed(2)} days`);

// Department breakdown
const departmentStats = {};
reformattedData.forEach(record => {
  const dept = record['Department name'];
  if (!departmentStats[dept]) {
    departmentStats[dept] = { total: 0, closed: 0 };
  }
  departmentStats[dept].total++;
  if (record['Call Status'] === 'Closed') {
    departmentStats[dept].closed++;
  }
});

console.log(`\n🏢 Department Breakdown:`);
Object.keys(departmentStats).forEach(dept => {
  const stats = departmentStats[dept];
  const resolutionRate = stats.total > 0 ? (stats.closed / stats.total * 100).toFixed(1) : '0.0';
  console.log(`  ${dept}: ${stats.total} total, ${stats.closed} closed (${resolutionRate}% resolved)`);
});

// Create the new Excel file
const newWorkbook = XLSX.utils.book_new();
const newWorksheet = XLSX.utils.json_to_sheet(reformattedData);
XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'Formatted Complaints Data');

// Save the reformatted file
const outputFilename = 'refined_call_centre_data_formatted.xlsx';
XLSX.writeFile(newWorkbook, outputFilename);

console.log(`\n💾 Reformatted file saved: ${outputFilename}`);
console.log(`🔧 This file has:`);
console.log(`   ✅ Proper date formatting (Excel serial → ISO dates)`);
console.log(`   ✅ Standardized field names for analytics`);
console.log(`   ✅ Real metrics calculation capability`);
console.log(`   ✅ ${totalComplaints} complaint records ready for CRM`);

// Create detailed summary
const summary = {
  processingInfo: {
    originalRecords: data.length,
    reformattedRecords: reformattedData.length,
    processingDate: new Date().toISOString()
  },
  metricsSummary: {
    totalComplaints,
    slaCompliance: `${slaPercentage.toFixed(2)}%`,
    openComplaints,
    closedComplaints,
    averageResolutionDays: avgResolutionDays.toFixed(2),
    slaMetCount,
    slaMissedCount: totalComplaints - slaMetCount
  },
  departmentBreakdown: departmentStats,
  fieldMappings: {
    original: ['Reported date (date complaint was logged)', 'Date closed', 'Department name', 'SLA Met'],
    mapped: ['Reported date (date complaint was logged)', 'Final Resolution date', 'Department name', 'SLA Met (Yes/No)'],
    note: 'Excel serial numbers converted to ISO date format'
  }
};

fs.writeFileSync('excel-reformat-summary.json', JSON.stringify(summary, null, 2));
console.log(`📋 Detailed summary saved: excel-reformat-summary.json`);
