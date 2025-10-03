const XLSX = require('xlsx');
const fs = require('fs');

console.log('Reformatting refined call center data to match analytics requirements...');

// Read the current Excel file
const workbook = XLSX.readFile('refined_call_centre_data_with_metrics.xlsx');
const worksheet = workbook.Sheets[workbook.SheetNames[0]];

// Convert to JSON
const data = XLSX.utils.sheet_to_json(worksheet);

console.log(`\nOriginal data structure (${data.length} records):`);
if (data.length > 0) {
  console.log('Sample record fields:', Object.keys(data[0]));
  console.log('Sample record:', data[0]);
}

// Standardize field names for analytics compatibility
const reformattedData = data.map((record, index) => {
  const reformatted = {
    // Standard complaint identification fields
    'Reported date (date complaint was logged)': record['Reported date (date complaint was logged)'] || record['Reported Date'] || record['Created Date'] || record['Date Reported'],
    'Final Resolution date': record['Final Resolution date'] || record['Date Closed'] || record['Resolution Date'],
    'Due Date': record['Due Date'] || record ['Due Date'] || record ['Target Date'],
    
    // Department and service fields (required for analytics)
    'Department name': record['Department name'] || record['Department'] || record['Service Department'],
    'Area Official Name': record['Area Official Name'] || record['Area'] || record['Ward'] || record['Location'],
    'Area Property Name': record['Area Property Name'] || record['Property Name'],
    
    // Category and classification fields
    'Category': record['Category'] || record['Complaint Type'] || record['Issue Type'],
    'InsightType': record['InsightType'] || record['Service Type'] || record['Insight Type'],
    
    // Communication channels
    'Reported By Channel': record['Reported By Channel'] || record['Channel'] || record['Contact Method'],
    
    // Status and priority
    'Status': record['Status'] || 'Open',
    'Priority': record['Priority'] || record['Urgency'] || 'Medium',
    
    // SLA fields - critical for metrics
    'SLA Met (Yes/No)': record['SLA Met (Yes/No)'] || (record['Status'] === 'Closed' ? 'Yes' : 'No'),
    
    // Complaint details
    'Complaint Description': record['Complaint Description'] || record['Description'] || record['Issue Description'],
    
    // Contact information
    'Complainant Contact': record['Complainant Contact'] || record['Contact'] || record['Phone Number'],
    'Complaint Reference Number': record['Complaint Reference Number'] || record['Reference Number'] || `REF-${index + 1}`,
    
    // Resolution details
    'Resolution Notes': record['Resolution Notes'] || record['Resolution Details'] || record['Notes'],
    'Assigned To': record['Assigned To'] || record['Assigned User'],
    
    // Keep original data for reference
    '_originalData': record,
    '_dataSourceId': `refined-${Date.now()}-${index}`,
    '_uploadedAt': new Date().toISOString()
  };
  
  // Ensure critical fields have values
  if (!reformatted['Reported date (date complaint was logged)']) {
    reformatted['Reported date (date complaint was logged)'] = new Date().toISOString().split('T')[0];
  }
  
  if (!reformatted['Department name']) {
    reformatted['Department name'] = 'General Services';
  }
  
  if (!reformatted['Area Official Name']) {
    reformatted['Area Official Name'] = 'Unknown Area';
  }
  
  return reformatted;
});

console.log(`\nReformatted data structure (${reformattedData.length} records):`);
if (reformattedData.length > 0) {
  console.log('Required fields:', Object.keys(reformattedData[0]).filter(k => !k.startsWith('_')));
  console.log('Sample reformatted record:', {
    'Reported date (date complaint was logged)': reformattedData[0]['Reported date (date complaint was logged)'],
    'Final Resolution date': reformattedData[0]['Final Resolution date'],
    'Department name': reformattedData[0]['Department name'],
    'Area Official Name': reformattedData[0]['Area Official Name'],
    'Status': reformattedData[0]['Status'],
    'SLA Met (Yes/No)': reformattedData[0]['SLA Met (Yes/No)'],
    'Category': reformattedData[0]['Category']
  });
}

// Calculate some sample metrics to verify
const totalComplaints = reformattedData.length;
const slaMetCount = reformattedData.filter(r => r['SLA Met (Yes/No)'] === 'Yes' || r['SLA Met (Yes/No)'] === 'yes').length;
const slaPercentage = totalComplaints > 0 ? (slaMetCount / totalComplaints * 100) : 0;

const resolvedComplaints = reformattedData.filter(r => r['Final Resolution date'] && r['Reported date (date complaint was logged)']);
const openComplaints = totalComplaints - resolvedComplaints.length;

console.log(`\nSample Metrics Calculation:`);
console.log(`Total Complaints: ${totalComplaints}`);
console.log(`SLA Met Count: ${slaMetCount} (${slaPercentage.toFixed(2)}%)`);
console.log(`Open Complaints: ${openComplaints}`);
console.log(`Closed Complaints: ${resolvedComplaints.length}`);

// Remove the original sheet and add the new one
const newWorkbook = XLSX.utils.book_new();
const newWorksheet = XLSX.utils.json_to_sheet(reformattedData);

// Add worksheet to workbook
XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'Complaints Data');

// Write the new Excel file
const outputFilename = 'refined_call_centre_data_formatted.xlsx';
XLSX.writeFile(newWorkbook, outputFilename);

console.log(`\n✅ Reformatted data saved to: ${outputFilename}`);
console.log('🔧 This file now has the correct field names for analytics processing.');
console.log('📊 Upload this file to the CRM platform for real metrics.');

// Also create a summary report
const summary = {
  originalRecords: data.length,
  reformattedRecords: reformattedData.length,
  fieldMappings: {
    'Reported date (date complaint was logged)': 'Primary date field for complaint timeline',
    'Final Resolution date': 'Resolution tracking',
    'Department name': 'Department analytics',
    'Area Official Name': 'Ward/location analytics', 
    'SLA Met (Yes/No)': 'SLA compliance metrics',
    'Status': 'Open/closed status',
    'Category': 'Complaint categorization',
    'Reported By Channel': 'Channel mix analytics'
  },
  metricsSummary: {
    totalComplaints,
    slaCompliance: `${slaPercentage.toFixed(2)}%`,
    openComplaints,
    closedComplaints: resolvedComplaints.length
  }
};

fs.writeFileSync('data-reformat-summary.json', JSON.stringify(summary, null, 2));
console.log('📋 Summary report saved to: data-reformat-summary.json');
