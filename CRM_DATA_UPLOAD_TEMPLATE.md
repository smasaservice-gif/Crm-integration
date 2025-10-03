# CRM Platform Data Upload Template & Automation Guide

## 📋 **Standard Data Upload Template**

### Required Field Structure

Your data files **must** contain these exact field names for proper analytics:

```csv
Reported Date,Department,Status,Category,Channel,Ward,Resolution Days,SLA Met,Reference,Description
2024-01-15,Engineering Services,Closed,Electrical,Phone,1,2.5,Yes,REF-001,Sample electrical complaint
2024-01-16,Community Services,Open,Water,Mobile App,2,0,No,REF-002,Sample water complaint
```

### Field Definitions

| Field Name | Data Type | Required | Description | Valid Values |
|-----------|-----------|----------|-------------|--------------|
| **Reported Date** | Date (YYYY-MM-DD) | ✅ | When complaint was reported | Valid ISO date format |
| **Department** | String | ✅ | Service department responsible | Engineering Services, Community Services, etc. |
| **Status** | String | ✅ | Current complaint status | Open, Closed, Pending |
| **Category** | String | ✅ | Type of complaint | Electrical, Water, Roads, Waste, etc. |
| **Channel** | String | ✅ | How complaint was reported | Phone, Mobile App, Website, Email |
| **Ward** | String/Number | ✅ | Geographic ward/area | Ward number or name |
| **Resolution Days** | Number | ⚠️ | Days to resolve (closed complaints) | Decimal number (e.g., 1.5) |
| **SLA Met** | String | ✅ | SLA compliance status | Yes, No, Yes/No |
| **Reference** | String | ✅ | Unique complaint ID | Any alphanumeric string |
| **Description** | String | ⚠️ | Complaint details | Descriptive text |

## 🔧 **Data Formatting Rules**

### Date Format Requirements
- **Format**: `YYYY-MM-DD` (ISO 8601)
- **Examples**: `2024-01-15`, `2025-12-31`
- **Invalid**: `15/01/2024`, `Jan 15, 2024`

### Department Values
- Engineering Services
- Community Services  
- Public Safety and Roads Services
- Development and Planning
- General Services
- Corporate Services
- Finance

### Status Values
- **Closed** (Resolved)
- **Open** (Active/Unresolved)
- **Pending** (In Progress)

### SLA Met Values
- **Yes** (SLA Met)
- **No** (SLA Missed)

## 📊 **Sample Data Template**

### Excel Template (CRM_Template.xlsx)
```csv
Reported Date,Department,Status,Category,Channel,Ward,Resolution Days,SLA Met,Reference,Description
2024-01-15,Engineering Services,Closed,Electrical,Phone,1,2.5,Yes,REF-001,Power outage in residential area
2024-01-16,Community Services,Open,Water,Mobile App,2,0,No,REF-002,Low water pressure complaint
2024-01-17,Public Safety and Roads Services,Closed,Roads,Website,1,1.0,Yes,REF-003,Pothole repair request
2024-01-18,Development and Planning,Pending,Building Permits,Email,3,5.0,No,REF-004,Building permit application
2024-01-19,General Services,Closed,Waste Management,Phone,2,0.5,Yes,REF-005,Trash collection issue
```

## 🤖 **Automation Scripts**

### 1. Data Validation Script
```javascript
// validate-data-upload.js
const fs = require('fs');
const XLSX = require('xlsx');

function validateCRMData(filePath) {
  const workbook = XLSX.readFile(filePath);
  const validationResults = {
    valid: true,
    errors: [],
    warnings: [],
    stats: {}
  };

  // Required fields
  const requiredFields = [
    'Reported Date', 'Department', 'Status', 
    'Category', 'Channel', 'Ward', 'SLA Met', 'Reference'
  ];

  // Validate each sheet
  workbook.SheetNames.forEach(sheetName => {
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    
    validationResults.stats[sheetName] = {
      totalRecords: data.length,
      validRecords: 0,
      invalidRecords: 0
    };

    data.forEach((record, index) => {
      let recordValid = true;
      
      // Check required fields
      requiredFields.forEach(field => {
        if (!record[field]) {
          validationResults.errors.push(`Row ${index + 2}: Missing required field '${field}'`);
          recordValid = false;
        }
      });

      // Validate date format
      if (record['Reported Date']) {
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(record['Reported Date'])) {
          validationResults.errors.push(`Row ${index + 2}: Invalid date format '${record['Reported Date']}'. Use YYYY-MM-DD`);
          recordValid = false;
        }
      }

      // Validate Status values
      const validStatuses = ['Open', 'Closed', 'Pending'];
      if (record['Status'] && !validStatuses.includes(record['Status'])) {
        validationResults.warnings.push(`Row ${index + 2}: Status '${record['Status']}' not in standard values`);
      }

      // Validate SLA values
      const validSLA = ['Yes', 'No'];
      if (record['SLA Met'] && !validSLA.includes(record['SLA Met'])) {
        validationResults.warnings.push(`Row ${index + 2}: SLA Met '${record['SLA Met']}' not in standard values`);
      }

      // Validate Resolution Days
      if (record['Resolution Days']) {
        const days = parseFloat(record['Resolution Days']);
        if (isNaN(days) || days < 0) {
          validationResults.errors.push(`Row ${index + 2}: Invalid Resolution Days '${record['Resolution Days']}'`);
          recordValid = false;
        }
      }

      if (recordValid) {
        validationResults.stats[sheetName].validRecords++;
      } else {
        validationResults.stats[sheetName].invalidRecords++;
        recordValid = false;
      }
    });

    if (validationResults.stats[sheetName].invalidRecords > 0) {
      validationResults.valid = false;
    }
  });

  return validationResults;
}

// Export for use
module.exports = { validateCRMData };
```

### 2. Auto-Formatting Script
```javascript
// auto-format-data.js
const XLSX = require('xlsx');

function autoFormatCRMData(inputPath, outputPath) {
  console.log(`🔧 Auto-formatting ${inputPath}...`);
  
  const workbook = XLSX.readFile(inputPath);
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawData = XLSX.utils.sheet_to_json(worksheet);

  console.log(`📊 Processing ${rawData.length} records...`);

  const formattedData = rawData.map((record, index) => {
    return {
      'Reported Date': formatDate(record['Recorded Date'] || record['Date Reported'] || record['Created Date']),
      'Department': standardizeDepartment(record['Dept'] || record['Department Name'] || record['Service Department']),
      'Status': standardizeStatus(record['Complaint Status'] || record['Status'] || 'Open'),
      'Category': cleanText(record['Call Category'] || record['Issue Type'] || record['Type']),
      'Channel': standardizeChannel(record['Communication Channel'] || record['Channel'] || 'Phone'),
      'Ward': extractWardNumber(record['Ward Number'] || record['Area'] || record['Location']),
      'Resolution Days': parseFloat(record['Resolution Time'] || record['Days to Close'] || '0'),
      'SLA Met': standardizeSLA(record['SLA Compliance'] || record['SLA Status'] || 'No'),
      'Reference': generateReference(record['ID'] || record['Ticket Number'] || `AUTO-${index + 1}`),
      'Description': generateDescription(record)
    };
  });

  // Create new workbook
  const newWorkbook = XLSX.utils.book_new();
  const newWorksheet = XLSX.utils.json_to_sheet(formattedData);
  XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'CRM Data');

  // Save formatted file
  XLSX.writeFile(newWorkbook, outputPath);
  
  console.log(`✅ Formatted data saved to: ${outputPath}`);
  console.log(`📊 Total records: ${formattedData.length}`);
  
  return formattedData.length;
}

function formatDate(dateValue) {
  if (!dateValue) return new Date().toISOString().split('T')[0];
  
  // Handle Excel serial numbers
  if (typeof dateValue === 'number') {
    const date = new Date('1900-01-01');
    date.setDate(dateValue);
    return date.toISOString().split('T')[0];
  }
  
  // Handle string dates
  const date = new Date(dateValue);
  if (isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
  
  return date.toISOString().split('T')[0];
}

function standardizeDepartment(dept) {
  if (!dept) return 'General Services';
  
  const departmentMap = {
    'ENGINEERING': 'Engineering Services',
    'ELECTRICAL': 'Engineering Services',
    'WATER': 'Community Services',
    'WASTE': 'General Services',
    'ROADS': 'Public Safety and Roads Services',
    'POLICE': 'Public Safety and Roads Services',
    'PLANNING': 'Development and Planning',
    'DEVELOPMENT': 'Development and Planning',
    'FINANCE': 'Finance',
    'ADMIN': 'Corporate Services'
  };
  
  const normalized = dept.trim().toUpperCase();
  return departmentMap[normalized] || dept.trim();
}

function standardizeStatus(status) {
  if (!status) return 'Open';
  
  const normalized = status.trim().toLowerCase();
  if (['closed', 'resolved', 'complete'].includes(normalized)) return 'Closed';
  if (['pending', 'in-progress', 'assigned'].includes(normalized)) return 'Pending';
  return 'Open';
}

function standardizeChannel(channel) {
  if (!channel) return 'Phone';
  
  const normalized = channel.trim().toLowerCase();
  if (['mobile', 'app', 'smartphone'].includes(normalized)) return 'Mobile App';
  if (['web', 'online', 'internet'].includes(normalized)) return 'Website';
  if (['mail', 'email'].includes(normalized)) return 'Email';
  return 'Phone';
}

function extractWardNumber(location) {
  if (!location) return '1';
  
  const match = String(location).match(/\d+/);
  return match ? match[0] : '1';
}

function standardizeSLA(sla) {
  if (!sla) return 'No';
  
  const normalized = sla.trim().toLowerCase();
  return ['yes', 'met', 'compliant', '1', 'true'].includes(normalized) ? 'Yes' : 'No';
}

function cleanText(text) {
  if (!text) return 'General';
  return String(text).trim();
}

function generateReference(originalId) {
  if (!originalId) return `AUTO-${Date.now()}`;
  const cleaned = String(originalId).replace(/[^a-zA-Z0-9-]/g, '');
  return cleaned || `REF-${Date.now()}`;
}

function generateDescription(record) {
  const category = record['Call Category'] || record['Category'] || 'Service';
  const location = record['Ward Number'] || record['Area'] || 'area';
  return `${category} complaint in ${location}`;
}

module.exports = { autoFormatCRMData };
```

### 3. Complete Upload Pipeline
```javascript
// upload-pipeline.js
const { validateCRMData } = require('./validate-data-upload');
const { autoFormatCRMData } = require('./auto-format-data');
const fs = require('fs');

async function processCRMUpload(filePath) {
  console.log(`🚀 Processing CRM upload: ${filePath}`);
  
  try {
    // Step 1: Validate data
    console.log('📋 Step 1: Validating data structure...');
    const validation = validateCRMData(filePath);
    
    if (!validation.valid) {
      console.log('❌ Validation failed:');
      validation.errors.forEach(error => console.log(`  - ${error}`));
      return { success: false, errors: validation.errors };
    }
    
    if (validation.warnings.length > 0) {
      console.log('⚠️ Warnings:');
      validation.warnings.forEach(warning => console.log(`  - ${warning}`));
    }
    
    console.log('✅ Data validation passed');
    console.log('📊 Statistics:');
    Object.keys(validation.stats).forEach(sheet => {
      const stats = validation.stats[sheet];
      console.log(`  ${sheet}: ${stats.validRecords}/${stats.totalRecords} valid records`);
    });

    // Step 2: Auto-format if needed
    const outputPath = filePath.replace(/\.(xlsx|csv)$/, '_formatted.xlsx');
    console.log('🔧 Step 2: Auto-formatting data...');
    const recordCount = autoFormatCRMData(filePath, outputPath);
    
    // Step 3: Generate upload summary
    const summary = {
      originalFile: filePath,
      formattedFile: outputPath,
      recordCount,
      validFields: 7,
      departments: 5,
      processingDate: new Date().toISOString()
    };
    
    fs.writeFileSync('upload-summary.json', JSON.stringify(summary, null, 2));
    
    console.log('✅ Upload processing complete');
    console.log(`📁 Formatted file ready: ${outputPath}`);
    console.log(`📊 Records processed: ${recordCount}`);
    
    return { 
      success: true, 
      formattedFile: outputPath,
      recordCount,
      stats: validation.stats
    };
    
  } catch (error) {
    console.error('❌ Upload processing failed:', error.message);
    return { success: false, error: error.message };
  }
}

module.exports = { processCRMUpload };

// CLI usage
if (require.main === module) {
  const filePath = process.argv[2];
  if (!filePath) {
    console.log('Usage: node upload-pipeline.js <file-path>');
    process.exit(1);
  }
  
  processCRMUpload(filePath).then(result => {
    if (result.success) {
      console.log('\n🎉 Upload ready! Use the formatted file for best results.');
    } else {
      process.exit(1);
    }
  });
}
```

## 🔄 **Automated Upload Workflow**

### Option 1: Direct API Upload
```javascript
// automated-upload.js
const FormData = require('form-data');
const fs = require('fs');

async function uploadToCRM(filePath, token = 'demo-token') {
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath));
  form.append('sourceType', 'csv');
  
  const response = await fetch('http://localhost:5000/api/v1/data/upload', {
    method: 'POST',
    body: form,
    headers: {
      'Authorization': `Bearer ${token}`,
      ...form.getHeaders()
    }
  });
  
  const result = await response.json();
  return result;
}
```

### Option 2: Scheduled Uploads
```javascript
// scheduled-upload.js
const cron = require('node-cron');
const { processCRMUpload, uploadToCRM } = require('./upload-pipeline');

// Schedule daily uploads at 2 AM
cron.schedule('0 2 * * *', async () => {
  console.log('🕐 Scheduled upload starting...');
  
  const files = fs.readdirSync('./uploads').filter(f => f.endsWith('.csv') || f.endsWith('.xlsx'));
  
  for (const file of files) {
    const filePath = `./uploads/${file}`;
    const result = await processCRMUpload(filePath);
    
    if (result.success) {
      const uploadResult = await uploadToCRM(result.formattedFile);
      console.log(`📤 Uploaded ${file}:`, uploadResult);
    }
  }
});
```

## 📋 **Quality Checklist**

### Before Upload ✅
- [ ] Data uses exact field names from template
- [ ] Dates in YYYY-MM-DD format
- [ ] Department names match standard values
- [ ] Status values: Open, Closed, or Pending
- [ ] SLA Met values: Yes or No
- [ ] No special characters in reference IDs
- [ ] Resolution Days are numeric or empty
- [ ] All required fields populated

### After Upload ✅
- [ ] Check data sources page shows uploaded file
- [ ] Verify record count matches expected
- [ ] Review analytics dashboard shows real metrics
- [ ] Test Campaign Intelligence generates real insights
- [ ] Confirm hotspot analysis uses new data

## 🚀 **Quick Start**

1. **Download Template**: Use the CSV template above
2. **Format Your Data**: Follow field definitions exactly
3. **Validate**: Run `node validate-data-upload.js your-file.xlsx`
4. **Auto-Format**: Run `node auto-format-data.js input.xlsx`
5. **Upload**: Use the formatted file in CRM platform
6. **Verify**: Check analytics dashboard shows real metrics

This template and automation will ensure consistent data uploads and eliminate manual formatting issues!
