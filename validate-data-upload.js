const fs = require('fs');
const XLSX = require('xlsx');

function validateCRMData(filePath) {
  console.log(`📋 Validating CRM data file: ${filePath}`);
  
  if (!fs.existsSync(filePath)) {
    return { valid: false, errors: ['File not found'], warnings: [] };
  }

  const workbook = XLSX.readFile(filePath);
  const validationResults = {
    valid: true,
    errors: [],
    warnings: [],
    stats: {},
    fieldMapping: {}
  };

  // Required fields for CRM platform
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
      invalidRecords: 0,
      fieldNames: Object.keys(data[0] || {})
    };

    if (data.length === 0) {
      validationResults.errors.push(`Sheet '${sheetName}': No data found`);
      validationResults.valid = false;
      return;
    }

    console.log(`📊 Sheet '${sheetName}': ${data.length} records`);
    console.log(`📋 Available fields: ${validationResults.stats[sheetName].fieldNames.join(', ')}`);

    data.forEach((record, index) => {
      let recordValid = true;
      let fieldIssues = [];
      
      // Check required fields
      requiredFields.forEach(field => {
        if (!record[field]) {
          fieldIssues.push(`Missing field '${field}'`);
          recordValid = false;
        }
      });

      // Validate date format
      if (record['Reported Date']) {
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(record['Reported Date'])) {
          fieldIssues.push(`Invalid date format '${record['Reported Date']}'. Use YYYY-MM-DD`);
          recordValid = false;
        }
      }

      // Validate numeric fields
      if (record['Resolution Days']) {
        const days = parseFloat(record['Resolution Days']);
        if (isNaN(days) || days < 0) {
          fieldIssues.push(`Invalid Resolution Days '${record['Resolution Days']}'`);
          recordValid = false;
        }
      }

      // Check for standard values
      const validStatuses = ['Open', 'Closed', 'Pending'];
      if (record['Status'] && !validStatuses.includes(record['Status'])) {
        validationResults.warnings.push(`Row ${index + 2}: Status '${record['Status']}' not in standard values (${validStatuses.join(', ')})`);
      }

      const validSLA = ['Yes', 'No'];
      if (record['SLA Met'] && !validSLA.includes(record['SLA Met'])) {
        validationResults.warnings.push(`Row ${index + 2}: SLA Met '${record['SLA Met']}' not in standard values (${validSLA.join(', ')})`);
      }

      // Track field mapping success
      const mappedFields = validationResults.fieldMapping;
      requiredFields.forEach(field => {
        if (record[field]) {
          if (!mappedFields[field]) mappedFields[field] = 0;
          mappedFields[field]++;
        }
      });

      if (recordValid) {
        validationResults.stats[sheetName].validRecords++;
      } else {
        validationResults.stats[sheetName].invalidRecords++;
        validationResults.errors.push(`Row ${index + 2}: ${fieldIssues.join(', ')}`);
        recordValid = false;
      }
    });

    if (validationResults.stats[sheetName].invalidRecords > 0) {
      validationResults.valid = false;
    }

    console.log(`✅ Sheet '${sheetName}': ${validationResults.stats[sheetName].validRecords}/${validationResults.stats[sheetName].totalRecords} valid records`);
  });

  return validationResults;
}

function generateValidationReport(validationResults) {
  console.log('\n📊 VALIDATION REPORT');
  console.log('==========================================');
  console.log(`Overall Status: ${validationResults.valid ? '✅ VALID' : '❌ INVALID'}`);
  
  if (validationResults.errors.length > 0) {
    console.log('\n❌ ERRORS:');
    validationResults.errors.forEach((error, index) => {
      console.log(`  ${index + 1}. ${error}`);
    });
  }

  if (validationResults.warnings.length > 0) {
    console.log('\n⚠️ WARNINGS:');
    validationResults.warnings.forEach((warning, index) => {
      console.log(`  ${index + 1}. ${warning}`);
    });
  }

  console.log('\n📋 FIELD MAPPING:');
  Object.keys(validationResults.fieldMapping).forEach(field => {
    const count = validationResults.fieldMapping[field];
    console.log(`  ${field}: ✅ Found (${count} records)`);
  });

  console.log('\n📊 SUMMARY:');
  Object.keys(validationResults.stats).forEach(sheet => {
    const stats = validationResults.stats[sheet];
    console.log(`  ${sheet}:`);
    console.log(`    Total Records: ${stats.totalRecords}`);
    console.log(`    Valid Records: ${stats.validRecords}`);
    console.log(`    Invalid Records: ${stats.invalidRecords}`);
    console.log(`    Success Rate: ${((stats.validRecords / stats.totalRecords) * 100).toFixed(1)}%`);
  });

  return {
    isValid: validationResults.valid,
    errors: validationResults.errors,
    warnings: validationResults.warnings,
    fieldMapping: validationResults.fieldMapping,
    stats: validationResults.stats
  };
}

// CLI usage
if (require.main === module) {
  const filePath = process.argv[2];
  if (!filePath) {
    console.log('Usage: node validate-data-upload.js <file-path>');
    console.log('Example: node validate-data-upload.js complaints_1000_records.csv');
    process.exit(1);
  }

  try {
    const results = validateCRMData(filePath);
    generateValidationReport(results);
    
    if (results.valid) {
      console.log('\n🎉 File is ready for CRM upload!');
    } else {
      console.log('\n❌ File needs formatting before upload.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Validation failed:', error.message);
    process.exit(1);
  }
}

module.exports = { validateCRMData, generateValidationReport };
