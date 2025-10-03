const XLSX = require('xlsx');
const fs = require('fs');

console.log('📊 Creating simplified CSV file for easy upload...');

try {
  // Read the original Excel file
  const workbook = XLSX.readFile('refined_call_centre_data_with_metrics.xlsx');
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(worksheet);

  console.log(`Processing ${data.length} records for CSV conversion...`);

  // First, test with just a small subset to ensure upload works
  const testData = data.slice(0, 100).map((record, index) => ({
    'Reported Date': record['Reported date (date complaint was logged)'] ? 
      XLSX.SSF.parse_date_code(record['Reported date (date complaint was logged)']).toISOString().split('T')[0] : 
      '2024-01-01',
    'Department': record['Department name']?.trim() || 'General Services',
    'Status': record['Call Status'] === 'Closed' ? 'Closed' : 'Open',
    'Category': record['Call Category'] || 'General',
    'Channel': record['Channel (channel used log the call)'] || 'Phone',
    'Ward': record['Ward No'] || '1',
    'Resolution Days': record['Resolution Days'] || 0,
    'SLA Met': record['SLA Met'] === 'Yes' ? 'Yes' : 'No',
    'Reference': `REF-${index + 1}`
  }));

  console.log('Sample converted record:', testData[0]);

  // Create CSV content
  const headers = Object.keys(testData[0]);
  const csvContent = [
    headers.join(','),
    ...testData.map(row => headers.map(header => `"${row[header]}"`).join(','))
  ].join('\n');

  // Write CSV file
  fs.writeFileSync('complaints_test_upload.csv', csvContent);
  console.log(`✅ Test CSV created: complaints_test_upload.csv (${testData.length} records)`);

  // Now create full dataset
  const fullData = data.map((record, index) => {
    try {
      // Convert Excel date more carefully
      let reportedDate = '2024-01-01';
      if (typeof record['Reported date (date complaint was logged)'] === 'number') {
        // Excel serial date
        let excelDate = record['Reported date (date complaint was logged)'];
        if (excelDate > 10000) { // Valid Excel serial date
          const dateObj = XLSX.SSF.parse_date_code(excelDate);
          reportedDate = new Date(dateObj).toISOString().split('T')[0];
        }
      }

      return {
        'Reported Date': reportedDate,
        'Department': record['Department name']?.trim().replace(/^\s+|\s+$/g, '') || 'General Services',
        'Status': record['Call Status'] === 'Closed' ? 'Closed' : 'Open',
        'Category': record['Call Category'] || 'General',
        'Channel': record['Channel (channel used log the call)'] || 'Phone',
        'Ward': record['Ward No'] || '1',
        'Resolution Days': record['Resolution Days'] || 0,
        'SLA Met': record['SLA Met'] === 'Yes' ? 'Yes' : 'No',
        'Reference': `REF-${index + 1}`,
        'Description': `${record['Call Category'] || 'Service'} request in Ward ${record['Ward No'] || '1'}`
      };
    } catch (error) {
      console.log(`Error processing record ${index + 1}:`, error.message);
      // Return a default record if there's an error
      return {
        'Reported Date': '2024-01-01',
        'Department': 'General Services',
        'Status': 'Open',
        'Category': 'General',
        'Channel': 'Phone',
        'Ward': '1',
        'Resolution Days': 0,
        'SLA Met': 'No',
        'Reference': `REF-${index + 1}`,
        'Description': 'Default complaint record'
      };
    }
  });

  // Create full CSV
  const fullHeaders = Object.keys(fullData[0]);
  const fullCsvContent = [
    fullHeaders.join(','),
    ...fullData.map(row => fullHeaders.map(header => `"${String(row[header]).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  fs.writeFileSync('complaints_full_dataset.csv', fullCsvContent);
  console.log(`✅ Full CSV created: complaints_full_dataset.csv (${fullData.length} records)`);

  // Calculate sample metrics
  const totalComplaints = fullData.length;
  const closedComplaints = fullData.filter(r => r.Status === 'Closed').length;
  const slaMetComplaints = fullData.filter(r => r['SLA Met'] === 'Yes').length;
  const departments = [...new Set(fullData.map(r => r.Department))];

  console.log(`\n📈 Summary:`);
  console.log(`Total Complaints: ${totalComplaints}`);
  console.log(`Closed: ${closedComplaints} (${((closedComplaints/totalComplaints)*100).toFixed(1)}%)`);
  console.log(`SLA Met: ${slaMetComplaints} (${((slaMetComplaints/totalComplaints)*100).toFixed(1)}%)`);
  console.log(`Departments: ${departments.length} - ${departments.slice(0, 3).join(', ')}${departments.length > 3 ? '...' : ''}`);

  console.log(`\n🔧 Upload Instructions:`);
  console.log(`1. Try uploading 'complaints_test_upload.csv' first (smaller, 100 records)`);
  console.log(`2. If test upload works, upload 'complaints_dataset.csv' (full ${fullData.length} records)`);
  console.log(`3. Both files have simple CSV format that should work with the upload system`);

} catch (error) {
  console.error('❌ Error creating CSV files:', error.message);
  
  // Create a minimal CSV as fallback
  const fallbackData = [
    ['Reported Date', 'Department', 'Status', 'Category', 'Channel', 'Ward', 'Resolution Days', 'SLA Met', 'Reference', 'Description'],
    ['2024-01-15', 'Engineering Services', 'Closed', 'Electrical', 'Phone', '1', '2.5', 'Yes', 'REF-001', 'Power outage complaint'],
    ['2024-01-16', 'Community Services', 'Open', 'Water', 'Mobile App', '2', '0', 'No', 'REF-002', 'Water pressure issue'],
    ['2024-01-17', 'Public Safety', 'Closed', 'Roads', 'Website', '1', '1.0', 'Yes', 'REF-003', 'Pothole repair']
  ];
  
  const fallbackCsv = fallbackData.map(row => row.join(',')).join('\n');
  fs.writeFileSync('complaints_minimal_test.csv', fallbackCsv);
  console.log('✅ Created minimal test CSV: complaints_minimal_test.csv');
}
