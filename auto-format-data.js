const XLSX = require('xlsx');
const fs = require('fs');

function autoFormatCRMData(inputPath, outputPath = null) {
  console.log(`🔧 Auto-formatting CRM data: ${inputPath}`);
  
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input file not found: ${inputPath}`);
  }

  if (!outputPath) {
    outputPath = inputPath.replace(/\.(xlsx|csv)$/, '_formatted.xlsx');
  }

  const workbook = XLSX.readFile(inputPath);
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawData = XLSX.utils.sheet_to_json(worksheet);

  console.log(`📊 Processing ${rawData.length} records...`);

  const formattedData = rawData.map((record, index) => {
    console.log(`Processing record ${index + 1}/${rawData.length}...`);
    
    const formatted = {
      'Reported Date': formatDate(record['Reported Date'] || record['Recorded Date'] || record['Date Reported'] || record['Created Date']),
      'Department': standardizeDepartment(record['Department'] || record['Dept'] || record['Department Name'] || record['Service Department']),
      'Status': standardizeStatus(record['Status'] || record['Complaint Status'] || record['Current Status']),
      'Category': cleanText(record['Category'] || record['Call Category'] || record['Issue Type'] || record['Type']),
      'Channel': standardizeChannel(record['Channel'] || record['Communication Channel'] || record['Method']),
      'Ward': extractWardNumber(record['Ward'] || record['Ward Number'] || record['Area'] || record['Location']),
      'Resolution Days': parseResolutionDays(record['Resolution Days'] || record['Resolution Time'] || record['Days to Close']),
      'SLA Met': standardizeSLA(record['SLA Met'] || record['SLA Compliance'] || record['SLA Status']),
      'Reference': generateReference(record['Reference'] || record['ID'] || record['Ticket Number'] || record['Complaint ID'], index + 1),
      'Description': generateDescription(record)
    };

    // Log any transformation issues
    if (record['Reported Date'] && !record['Reported Date'].match(/^\d{4}-\d{2}-\d{2}/)) {
      console.log(`  ⚠️ Date transformed: "${record['Reported Date']}" → "${formatted.getDate()}"`);
    }

    return formatted;
  });

  // Create new workbook with formatted data
  const newWorkbook = XLSX.utils.book_new();
  const newWorksheet = XLSX.utils.json_to_sheet(formattedData);
  XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'CRM Data');

  // Save formatted file
  XLSX.writeFile(newWorkbook, outputPath);
  
  console.log(`✅ Formatted data saved to: ${outputPath}`);
  console.log(`📊 Total records processed: ${formattedData.length}`);
  
  // Generate summary
  const departments = new Set(formattedData.map(r => r.Department));
  const statuses = new Set(formattedData.map(r => r.Status));
  const categories = new Set(formattedData.map(r => r.Category));
  const channels = new Set(formattedData.map(r => r.Channel));

  console.log('\n📋 DATA SUMMARY:');
  console.log(`  Departments: ${Array.from(departments).join(', ')}`);
  console.log(`  Statuses: ${Array.from(statuses).join(', ')}`);
  console.log(`  Categories: ${Array.from(categories).slice(0, 5).join(', ')}${categories.size > 5 ? '...' : ''}`);
  console.log(`  Channels: ${Array.from(channels).join(', ')}`);
  
  const closedRecords = formattedData.filter(r => r.Status === 'Closed').length;
  const slaMetRecords = formattedData.filter(r => r['SLA Met'] === 'Yes').length;
  
  console.log(`  Closed Records: ${closedRecords}/${formattedData.length} (${((closedRecords/formattedData.length)*100).toFixed(1)}%)`);
  console.log(`  SLA Met: ${slaMetRecords}/${formattedData.length} (${((slaMetRecords/formattedData.length)*100).toFixed(1)}%)`);
  
  return {
    recordCount: formattedData.length,
    departments: departments.size,
    statuses: Array.from(statuses),
    categories: Array.from(categories),
    channels: Array.from(channels),
    outputPath
  };
}

function formatDate(dateValue) {
  if (!dateValue) {
    console.log('  ⚠️ Missing date, using today');
    return new Date().toISOString().split('T')[0];
  }
  
  // Handle Excel serial numbers
  if (typeof dateValue === 'number') {
    const date = new Date('1900-01-01');
    date.setDate(dateValue);
    return date.toISOString().split('T')[0];
  }
  
  // Handle string dates
  const date = new Date(dateValue);
  if (isNaN(date.getTime())) {
    console.log(`  ⚠️ Invalid date "${dateValue}", using today`);
    return new Date().toISOString().split('T')[0];
  }
  
  return date.toISOString().split('T')[0];
}

function standardizeDepartment(dept) {
  if (!dept) {
    console.log('  ⚠️ Missing department, using General Services');
    return 'General Services';
  }
  
  const departmentMap = {
    'ENGINEERING': 'Engineering Services',
    'ENGINEERING SERVICES': 'Engineering Services',
    'ELECTRICAL': 'Engineering Services',
    'WATER': 'Community Services',
    'WATER SERVICES': 'Community Services',
    'COMMUNITY SERVICES': 'Community Services',
    'WASTE': 'General Services',
    'WASTE MANAGEMENT': 'General Services',
    'WASTE SERVICES': 'General Services',
    'GENERAL SERVICES': 'General Services',
    'ROADS': 'Public Safety and Roads Services',
    'ROAD SERVICES': 'Public Safety and Roads Services',
    'PUBLIC SAFETY': 'Public Safety and Roads Services',
    'POLICE': 'Public Safety and Roads Services',
    'PLANNING': 'Development and Planning',
    'DEVELOPMENT': 'Development and Planning',
    'DEVELOPMENT AND PLANNING': 'Development and Planning',
    'FINANCE': 'Finance',
    'FINANCIAL SERVICES': 'Finance',
    'ADMIN': 'Corporate Services',
    'ADMINISTRATION': 'Corporate Services',
    'CORPORATE SERVICES': 'Corporate Services'
  };
  
  const normalized = dept.trim().toUpperCase();
  const mapped = departmentMap[normalized] || departmentMap[normalized.replace(/[^A-Z\s]/g, '')];
  
  if (mapped) {
    if (mapped !== dept.trim()) {
      console.log(`  ↳ Department mapped: "${dept.trim()}" → "${mapped}"`);
    }
    return mapped;
  }
  
  return dept.trim();
}

function standardizeStatus(status) {
  if (!status) {
    console.log('  ⚠️ Missing status, using Open');
    return 'Open';
  }
  
  const normalized = status.trim().toLowerCase();
  
  if (['closed', 'resolved', 'complete', 'completed', 'finished'].includes(normalized)) {
    return 'Closed';
  }
  if (['pending', 'in-progress', 'in progress', 'assigned', 'processing'].includes(normalized)) {
    return 'Pending';
  }
  
  return 'Open';
}

function standardizeChannel(channel) {
  if (!channel) {
    console.log('  ⚠️ Missing channel, using Phone');
    return 'Phone';
  }
  
  const normalized = channel.trim().toLowerCase();
  
  if (['mobile', 'app', 'smartphone', 'mobile app'].includes(normalized)) {
    return 'Mobile App';
  }
  if (['web', 'online', 'internet', 'website'].includes(normalized)) {
    return 'Website';
  }
  if (['mail', 'email'].includes(normalized)) {
    return 'Email';
  }
  if (['sms', 'text'].includes(normalized)) {
    return 'SMS';
  }
  
  return 'Phone';
}

function extractWardNumber(location) {
  if (!location) {
    console.log('  ⚠️ Missing ward, using Ward 1');
    return '1';
  }
  
  const match = String(location).match(/\d+/);
  const ward = match ? match[0] : '1';
  
  if (ward !== String(location)) {
    console.log(`  ↳ Ward extracted: "${location}" → Ward ${ward}`);
  }
  
  return ward;
}

function parseResolutionDays(daysValue) {
  if (!daysValue || daysValue === '' || daysValue === '0') {
    return 0;
  }
  
  const days = parseFloat(daysValue);
  if (isNaN(days) || days < 0) {
    console.log(`  ⚠️ Invalid resolution days "${daysValue}", using 0`);
    return 0;
  }
  
  return days;
}

function standardizeSLA(sla) {
  if (!sla) {
    console.log('  ⚠️ Missing SLA status, using No');
    return 'No';
  }
  
  const normalized = String(sla).trim().toLowerCase();
  
  if (['yes', 'met', 'compliant', 'passed', '1', 'true'].includes(normalized)) {
    return 'Yes';
  }
  
  return 'No';
}

function cleanText(text) {
  if (!text) return 'General';
  return String(text).trim();
}

function generateReference(originalId, index) {
  if (!originalId || originalId === '') {
    return `REF-${index}`;
  }
  
  const cleaned = String(originalId).replace(/[^a-zA-Z0-9-]/g, '');
  return cleaned || `REF-${index}`;
}

function generateDescription(record) {
  const category = record['Category'] || record['Call Category'] || 'Service';
  const location = record['Ward'] || record['Ward Number'] || record['Area'] || 'area';
  return `${category} complaint in Ward ${location}`;
}

// CLI usage
if (require.main === module) {
  const inputPath = process.argv[2];
  const outputPath = process.argv[3];
  
  if (!inputPath) {
    console.log('Usage: node auto-format-data.js <input-file> [output-file]');
    console.log('Example: node auto-format-data.js complaints_raw.xlsx complaints_formatted.xlsx');
    process.exit(1);
  }

  try {
    const result = autoFormatCRMData(inputPath, outputPath);
    
    console.log('\n🎉 Auto-formatting complete!');
    console.log(`📁 Input file: ${inputPath}`);
    console.log(`📁 Output file: ${result.outputPath}`);
    console.log(`📊 Records processed: ${result.recordCount}`);
    console.log('\n✅ File is ready for CRM upload!');
    
  } catch (error) {
    console.error('❌ Auto-formatting failed:', error.message);
    process.exit(1);
  }
}

module.exports = { autoFormatCRMData };
