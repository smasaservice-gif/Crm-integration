#!/usr/bin/env node

/**
 * CRM Data Pipeline - Complete Automation Script
 * 
 * This script handles the complete data upload and formatting pipeline
 * for the CRM Platform, ensuring data compatibility and validation.
 * 
 * Usage:
 *   node crm-data-pipeline.js upload-path.csv
 *   node crm-data-pipeline.js --help
 *   node crm-data-pipeline.js --validate-only upload-path.csv
 */

const fs = require('fs');
const XLSX = require('xlsx');
const path = require('path');

class CRMDataPipeline {
  constructor() {
    this.requiredFields = [
      'Reported Date', 'Department', 'Status', 
      'Category', 'Channel', 'Ward', 'SLA Met', 'Reference'
    ];
    
    this.validStatuses = ['Open', 'Closed', 'Pending'];
    this.validSLAValues = ['Yes', 'No'];
    
    this.departmentMapping = {
      'ENGINEERING': 'Engineering Services',
      'ENGINEERING SERVICES': 'Engineering Services',
      'ELECTRICAL': 'Engineering Services',
      'WATER': 'Community Services',
      'WATER SERVICES': 'Community Services',
      'COMMUNITY SERVICES': 'Community Services',
      'WASTE': 'General Services',
      'GENERAL SERVICES': 'General Services',
      'ROADS': 'Public Safety and Roads Services',
      'PUBLIC SAFETY': 'Public Safety and Roads Services',
      'PLANNING': 'Development and Planning',
      'DEVELOPMENT': 'Development and Planning',
      'FINANCE': 'Finance',
      'ADMIN': 'Corporate Services',
      'CORPORATE SERVICES': 'Corporate Services'
    };
  }

  async processUpload(inputPath, options = {}) {
    console.log(`🚀 CRM Data Pipeline Starting...`);
    console.log(`📁 Input file: ${inputPath}`);
    
    try {
      // Step 1: Validate data
      console.log('\n📋 Step 1: Validating data structure...');
      const validation = await this.validateData(inputPath);
      
      if (!validation.valid && !options.force) {
        console.log('❌ Data validation failed. Use --force to proceed anyway.');
        return { success: false, validation };
      }
      
      // Step 2: Auto-format data
      console.log('\n🔧 Step 2: Auto-formatting data...');
      const formattedPath = await this.autoFormatData(inputPath, options.output);
      
      // Step 3: Validate formatted data
      console.log('\n✅ Step 3: Final validation...');
      const finalValidation = await this.validateData(formattedPath);
      
      // Step 4: Generate upload summary
      console.log('\n📊 Step 4: Generating summary...');
      const summary = this.generateSummary(inputPath, formattedPath, finalValidation);
      
      console.log(`\n🎉 PIPELINE COMPLETE!`);
      console.log(`📁 Original file: ${inputPath}`);
      console.log(`📁 Formatted file: ${formattedPath}`);
      console.log(`📊 Records processed: ${summary.recordCount}`);
      console.log(`✅ Success rate: ${summary.successRate}%`);
      
      console.log(`\n🚀 READY FOR UPLOAD:`);
      console.log(`1. Upload: ${formattedPath}`);
      console.log(`2. Check: Analytics dashboard`);
      console.log(`3. Verify: Campaign Intelligence`);
      
      return {
        success: true,
        formattedFile: formattedPath,
        summary,
        validation: finalValidation
      };
      
    } catch (error) {
      console.error(`❌ Pipeline failed: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  async validateData(filePath) {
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

      data.forEach((record, index) => {
        let recordValid = true;
        
        // Check required fields
        this.requiredFields.forEach(field => {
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

        // Validate numeric fields
        if (record['Resolution Days']) {
          const days = parseFloat(record['Resolution Days']);
          if (isNaN(days) || days < 0) {
            validationResults.errors.push(`Row ${index + 2}: Invalid Resolution Days '${record['Resolution Days']}'`);
            recordValid = false;
          }
        }

        // Check for standard values
        if (record['Status'] && !this.validStatuses.includes(record['Status'])) {
          validationResults.warnings.push(`Row ${index + 2}: Status '${record['Status']}' not in standard values (${this.validStatuses.join(', ')})`);
        }

        if (record['SLA Met'] && !this.validSLAValues.includes(record['SLA Met'])) {
          validationResults.warnings.push(`Row ${index + 2}: SLA Met '${record['SLA Met']}' not in standard values (${this.validSLAValues.join(', ')})`);
        }

        // Track field mapping success
        const mappedFields = validationResults.fieldMapping;
        this.requiredFields.forEach(field => {
          if (record[field]) {
            if (!mappedFields[field]) mappedFields[field] = 0;
            mappedFields[field]++;
          }
        });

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

    // Generate validation report
    this.printValidationReport(validationResults);
    
    return validationResults;
  }

  async autoFormatData(inputPath, outputPath = null) {
    const workbook = XLSX.readFile(inputPath);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json(worksheet);

    if (!outputPath) {
      const baseName = path.basename(inputPath, path.extname(inputPath));
      outputPath = `${baseName}_formatted.xlsx`;
    }

    const formattedData = rawData.map((record, index) => {
      return {
        'Reported Date': this.formatDate(record['Reported Date'] || record['Recorded Date'] || record['Date Reported']),
        'Department': this.standardizeDepartment(record['Department'] || record['Dept'] || record['Department Name']),
        'Status': this.standardizeStatus(record['Status'] || record['Complaint Status']),
        'Category': this.cleanText(record['Category'] || record['Call Category']),
        'Channel': this.standardizeChannel(record['Channel'] || record['Communication Channel']),
        'Ward': this.extractWardNumber(record['Ward'] || record['Ward Number'] || record['Area']),
        'Resolution Days': this.parseResolutionDays(record['Resolution Days'] || record['Resolution Time']),
        'SLA Met': this.standardizeSLA(record['SLA Met'] || record['SLA Compliance']),
        'Reference': this.generateReference(record['Reference'] || record['ID'] || record['Ticket Number'], index + 1),
        'Description': this.generateDescription(record)
      };
    });

    // Create new workbook with formatted data
    const newWorkbook = XLSX.utils.book_new();
    const newWorksheet = XLSX.utils.json_to_sheet(formattedData);
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, 'CRM Data');

    // Save formatted file
    XLSX.writeFile(newWorkbook, outputPath);
    
    console.log(`✅ Formatted data saved to: ${outputPath}`);
    console.log(`📊 Total records processed: ${formattedData.length}`);
    
    return outputPath;
  }

  formatDate(dateValue) {
    if (!dateValue) {
      return new Date().toISOString().split('T')[0];
    }
    
    // Handle Excel serial numbers
    if (typeof dateValue === 'number') {
      const baseDate = new Date(1900, 0, 1);
      const dateInMs = baseDate.getTime() + (Math.floor(dateValue) - 2) * 86400000;
      const resultDate = new Date(dateInMs);
      
      if (isNaN(resultDate.getTime())) {
        return new Date().toISOString().split('T')[0];
      }
      
      return resultDate.toISOString().split('T')[0];
    }
    
    // Handle string dates
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) {
      return new Date().toISOString().split('T')[0];
    }
    
    return date.toISOString().split('T')[0];
  }

  standardizeDepartment(dept) {
    if (!dept) return 'General Services';
    
    const normalized = dept.trim().toUpperCase();
    const mapped = this.departmentMapping[normalized];
    
    return mapped || dept.trim();
  }

  standardizeStatus(status) {
    if (!status) return 'Open';
    
    const normalized = status.trim().toLowerCase();
    
    if (['closed', 'resolved', 'complete'].includes(normalized)) return 'Closed';
    if (['pending', 'in-progress', 'assigned'].includes(normalized)) return 'Pending';
    
    return 'Open';
  }

  standardizeChannel(channel) {
    if (!channel) return 'Phone';
    
    const normalized = channel.trim().toLowerCase();
    
    if (['mobile', 'app'].includes(normalized)) return 'Mobile App';
    if (['web', 'online'].includes(normalized)) return 'Website';
    if (['mail', 'email'].includes(normalized)) return 'Email';
    
    return 'Phone';
  }

  extractWardNumber(location) {
    if (!location) return '1';
    const match = String(location).match(/\d+/);
    return match ? match[0] : '1';
  }

  parseResolutionDays(daysValue) {
    if (!daysValue || daysValue === '') return 0;
    const days = parseFloat(daysValue);
    return isNaN(days) || days < 0 ? 0 : days;
  }

  standardizeSLA(sla) {
    if (!sla) return 'No';
    const normalized = String(sla).trim().toLowerCase();
    return ['yes', 'met', 'compliant'].includes(normalized) ? 'Yes' : 'No';
  }

  cleanText(text) {
    if (!text) return 'General';
    return String(text).trim();
  }

  generateReference(originalId, index) {
    if (!originalId || originalId === '') {
      return `REF-${index}`;
    }
    const cleaned = String(originalId).replace(/[^a-zA-Z0-9-]/g, '');
    return cleaned || `REF-${index}`;
  }

  generateDescription(record) {
    const category = record['Category'] || 'Service';
    const ward = record['Ward'] || '1';
    return `${category} complaint in Ward ${ward}`;
  }

  printValidationReport(validationResults) {
    console.log('\n📊 VALIDATION REPORT');
    console.log('==========================================');
    console.log(`Overall Status: ${validationResults.valid ? '✅ VALID' : '❌ INVALID'}`);
    
    if (validationResults.errors.length > 0) {
      console.log(`\n❌ ERRORS: ${validationResults.errors.length}`);
      validationResults.errors.slice(0, 5).forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
      if (validationResults.errors.length > 5) {
        console.log(`  ... and ${validationResults.errors.length - 5} more errors`);
      }
    }

    if (validationResults.warnings.length > 0) {
      console.log(`\n⚠️ WARNINGS: ${validationResults.warnings.length}`);
      validationResults.warnings.slice(0, 3).forEach((warning, index) => {
        console.log(`  ${index + 1}. ${warning}`);
      });
    }

    console.log('\n📊 SUMMARY:');
    Object.keys(validationResults.stats).forEach(sheet => {
      const stats = validationResults.stats[sheet];
      console.log(`  ${sheet}: ${stats.validRecords}/${stats.totalRecords} valid (${((stats.validRecords / stats.totalRecords) * 100).toFixed(1)}%)`);
    });
  }

  generateSummary(inputPath, outputPath, validation) {
    const recordCount = validation.stats[Object.keys(validation.stats)[0]]?.totalRecords || 0;
    const validCount = validation.stats[Object.keys(validation.stats)[0]]?.validRecords || 0;
    
    return {
      inputFile: inputPath,
      outputFile: outputPath,
      recordCount,
      validCount,
      successRate: recordCount > 0 ? ((validCount / recordCount) * 100).toFixed(1) : '0',
      processingDate: new Date().toISOString()
    };
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.length === 0) {
    console.log(`
CRM Data Pipeline - Complete Data Upload Automation

Usage:
  node crm-data-pipeline.js <input-file> [options]
  node crm-data-pipeline.js --validate-only <input-file>
  node crm-data-pipeline.js --help

Options:
  --validate-only    Only validate, don't auto-format
  --output <file>    Specify output file name
  --force           Proceed even if validation fails
  --help            Show this help message

Examples:
  node crm-data-pipeline.js complaints_raw.csv
  node crm-data-pipeline.js complaints_raw.csv --output formatted.xlsx
  node crm-data-pipeline.js --validate-only test_data.xlsx

Template Requirements:
  Required fields: Reported Date, Department, Status, Category, Channel, Ward, SLA Met, Reference
  Date format: YYYY-MM-DD
  Status values: Open, Closed, Pending
  SLA values: Yes, No
`);
    process.exit(0);
  }

  const validateOnly = args.includes('--validate-only');
  const forceMode = args.includes('--force');
  const outputIndex = args.indexOf('--output');
  
  const inputFile = validateOnly ? 
    args[args.indexOf('--validate-only') + 1] : 
    args.find(arg => !arg.startsWith('--'));
  
  const outputFile = outputIndex !== -1 ? args[outputIndex + 1] : null;
  
  if (!inputFile) {
    console.error('❌ Input file required. Use --help for usage information.');
    process.exit(1);
  }

  const pipeline = new CRMDataPipeline();
  
  if (validateOnly) {
    await pipeline.validateData(inputFile);
  } else {
    const result = await pipeline.processUpload(inputFile, { 
      output: outputFile,
      force: forceMode
    });
    
    if (!result.success) {
      process.exit(1);
    }
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error('❌ Pipeline failed:', error.message);
    process.exit(1);
  });
}

module.exports = CRMDataPipeline;
