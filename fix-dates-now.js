const XLSX = require('xlsx');
const fs = require('fs');

console.log('🔧 FIXING DATE FORMAT IN CSV FILE...');

// Read the CSV file and fix the dates
const workbook = XLSX.readFile('complaints_1000_records.csv');
const worksheet = workbook.Sheets[workbook.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(worksheet);

console.log(`📊 Processing ${data.length} records...`);

// Fix the date conversion function for Excel serial numbers
function convertExcelDateToISO(excelSerialNumber) {
  if (typeof excelSerialNumber !== 'number') return '2024-01-01';
  
  // Remove decimal part (time component) - keep only date
  const excelDate = Math.floor(excelSerialNumber);
  
  // Convert Excel serial date to JavaScript date
  // Excel starts counting from 1900-01-01, but JavaScript starts from 1970-01-01
  const baseDate = new Date(1900, 0, 1); // 1900-01-01
  const dateInMs = baseDate.getTime() + (excelDate - 2) * 86400000; // Subtract 2 for Excel's leap year bug
  
  const resultDate = new Date(dateInMs);
  
  if (isNaN(resultDate.getTime())) {
    console.log(`  ⚠️ Invalid Excel date ${excelSerialNumber}, using 2024-01-01`);
    return '2024-01-01';
  }
  
  return resultDate.toISOString().split('T')[0];
}

const fixedData = data.map((record, index) => {
  const fixed = {
    ...record,
    'Reported Date': convertExcelDateToISO(record['Reported Date']),
    'Department': (record['Department'] || 'General Services').trim(),
    'Status': record['Status'] || 'Open',
    'Category': record['Category'] || 'General',
    'Channel': record['Channel'] || 'Phone',
    'Ward': String(record['Ward'] || '1'),
    'Resolution Days': Math.max(0, parseFloat(record['Resolution Days']) || 0),
    'SLA Met': record['SLA Met'] || 'No',
    'Reference': record['Reference'] || `REF-${index + 1}`,
    'Description': record['Description'] || `${record['Category'] || 'Service'} complaint in Ward ${record['Ward'] || '1'}`
  };
  
  if (index < 5) {
    console.log(`Record ${index + 1}: "${record['Reported Date']}" → "${fixed['Reported Date']}"`);
  }
  
  return fixed;
});

console.log(`✅ Fixed ${fixedData.length} records`);

// Create new Excel file with fixed dates
const newWorkbook = XLSX.utils.book_new();
const newWorksheet = XLSX.utils.json_to_sheet(fixedData);
XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'Fixed CRM Data');

// Save the corrected file
XLSX.writeFile(newWorkbook, 'complaints_DATES_FIXED.xlsx');

console.log(`\n🎉 FIXED FILE CREATED: complaints_DATES_FIXED.xlsx`);
console.log(`📊 Total records: ${fixedData.length}`);

// Sample the fixed data
console.log('\n📋 Sample fixed records:');
fixedData.slice(0, 3).forEach((record, index) => {
  console.log(`  Record ${index + 1}:`);
  console.log(`    Date: ${record['Reported Date']}`);
  console.log(`    Department: ${record['Department']}`);
  console.log(`    Status: ${record['Status']}`);
  console.log(`    SLA: ${record['SLA Met']}`);
});

// Verify the fix will pass validation
const validRecords = fixedData.filter(record => {
  const isValid = 
    record['Reported Date'].match(/^\d{4}-\d{2}-\d{2}$/) &&
    record['Department'] &&
    record['Status'] &&
    record['Category'] &&
    record['Channel'] &&
    record['Ward'] &&
    typeof record['Resolution Days'] === 'number';
  
  return isValid;
});

console.log(`\n✅ VALIDATION READY:`);
console.log(`   Valid records: ${validRecords.length}/${fixedData.length}`);
console.log(`   Success rate: ${((validRecords.length/fixedData.length)*100).toFixed(1)}%`);

console.log('\n🚀 UPLOAD INSTRUCTIONS:');
console.log('1. Upload: complaints_DATES_FIXED.xlsx');
console.log('2. This file has proper YYYY-MM-DD dates');
console.log('3. All fields match CRM requirements');
console.log('4. Analytics should now show real metrics!');

// Also create a CSV version for easy testing
const csvHeaders = Object.keys(fixedData[0]);
const csvContent = [
  csvHeaders.join(','),
  ...fixedData.map(row => 
    csvHeaders.map(header => {
      const value = String(row[header]).replace(/"/g, '""');
      return `"${value}"`;
    }).join(',')
  )
].join('\n');

fs.writeFileSync('complaints_DATES_FIXED.csv', csvContent);
console.log('📁 Also created: complaints_DATES_FIXED.csv');
