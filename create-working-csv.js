const XLSX = require('xlsx');
const fs = require('fs');

console.log('🔧 Creating working CSV files...');

try {
  // Read the Excel file
  const workbook = XLSX.readFile('refined_call_centre_data_with_metrics.xlsx');
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(worksheet);

  console.log(`📊 Processing ${data.length} records...`);

  // Simple conversion function for Excel dates
  function convertExcelDate(excelDate) {
    if (typeof excelDate !== 'number') return '2024-01-01';
    
    // Simple conversion: add to 1900-01-01
    const baseDate = new Date('1900-01-01');
    const daysToAdd = excelDate - 1; // Excel starts counting from 1
    const resultDate = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
    
    return resultDate.toISOString().split('T')[0];
  }

  // Convert first 1000 records to CSV format
  const csvData = [];
  
  for (let i = 0; i < Math.min(1000, data.length); i++) {
    const record = data[i];
    
    const csvRecord = {
      'Reported Date': convertExcelDate(record['Reported date (date complaint was logged)']),
      'Department': (record['Department name'] || 'General Services').trim(),
      'Status': record['Call Status'] === 'Closed' ? 'Closed' : 'Open',
      'Category': record['Call Category'] || 'General',
      'Channel': record['Channel (channel used log the call)'] || 'Phone',
      'Ward': record['Ward No'] || '1',
      'Resolution Days': record['Resolution Days'] || '0',
      'SLA Met': record['SLA Met'] === 'Yes' ? 'Yes' : 'No',
      'Reference': `REF-${i + 1}`,
      'Description': `${record['Call Category'] || 'Service'} in Ward ${record['Ward No'] || '1'}`
    };
    
    csvData.push(csvRecord);
  }

  console.log(`✅ Processed ${csvData.length} records`);

  // Create CSV content
  const headers = Object.keys(csvData[0]);
  const csvContent = [
    headers.join(','),
    ...csvData.map(row => 
      headers.map(header => {
        const value = String(row[header]).replace(/"/g, '""');
        return `"${value}"`;
      }).join(',')
    )
  ].join('\n');

  // Write CSV file
  fs.writeFileSync('complaints_1000_records.csv', csvContent);
  console.log(`📁 Created: complaints_1000_records.csv`);

  // Calculate metrics
  const totalComplaints = csvData.length;
  const closedComplaints = csvData.filter(r => r.Status === 'Closed').length;
  const slaMetComplaints = csvData.filter(r => r['SLA Met'] === 'Yes').length;
  const departments = [...new Set(csvData.map(r => r.Department))];

  console.log(`\n📈 Sample Metrics:`);
  console.log(`Total Complaints: ${totalComplaints}`);
  console.log(`Closed: ${closedComplaints} (${((closedComplaints/totalComplaints)*100).toFixed(1)}%)`);
  console.log(`SLA Met: ${slaMetComplaints} (${((slaMetComplaints/totalComplaints)*100).toFixed(1)}%)`);
  console.log(`Departments: ${departments.join(', ')}`);

  // Also create a very small test file
  const testData = csvData.slice(0, 50);
  const testCsvContent = [
    headers.join(','),
    ...testData.map(row => 
      headers.map(header => {
        const value = String(row[header]).replace(/"/g, '""');
        return `"${value}"`;
      }).join(',')
    )
  ].join('\n');

  fs.writeFileSync('complaints_test_small.csv', testCsvContent);
  console.log(`📁 Created: complaints_test_small.csv (50 records for testing)`);

  // Show sample record
  console.log(`\n📋 Sample CSV record:`);
  console.log(Object.keys(csvData[0]).map(key => `${key}: ${csvData[0][key]}`).join('\n'));

  console.log(`\n🚀 Upload Instructions:`);
  console.log(`1. FIRST: Upload 'complaints_test_small.csv' (50 records)`);
  console.log(`2. If successful: Upload 'complaints_1000_records.csv' (1000 records)`);
  console.log(`3. Check that metrics show real data instead of blanks`);

} catch (error) {
  console.error('❌ Error:', error.message);
  
  // Create simplest possible CSV
  const simpleCsv = `Reported Date,Department,Status,Category,Channel,Ward,Resolution Days,SLA Met,Reference,Description
2024-01-15,Engineering Services,Closed,Electrical,Phone,1,2.5,Yes,REF-001,Sample electrical complaint
2024-01-16,Community Services,Open,Water,Mobile App,2,0,No,REF-002,Sample water complaint
2024-01-17,Public Safety,Closed,Roads,Website,1,1.0,Yes,REF-003,Sample roads complaint`;

  fs.writeFileSync('complaints_sample.csv', simpleCsv);
  console.log('✅ Created: complaints_sample.csv (3 records)');
}
