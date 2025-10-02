import * as XLSX from 'xlsx';
import csv from 'csv-parser';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/utils/database';
import { logger } from '@/utils/logger';
import { CustomError } from '@/middleware/errorHandler';

export interface FileProcessingResult {
  dataSourceId: string;
  recordCount: number;
  processedRecords: number;
  errors: ProcessingError[];
  summary: ProcessingSummary;
}

export interface ProcessingError {
  row: number;
  field: string;
  message: string;
  value: any;
}

export interface ProcessingSummary {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  fields: FieldSummary[];
}

export interface FieldSummary {
  name: string;
  type: string;
  nullCount: number;
  uniqueCount: number;
  sampleValues: any[];
}

export interface UploadConfig {
  name: string;
  description?: string;
  uploadedBy: string;
}

export class DataProcessingService {
  private readonly uploadPath: string;

  constructor() {
    this.uploadPath = process.env.UPLOAD_PATH || './uploads';
    this.ensureUploadDirectory();
  }

  private ensureUploadDirectory() {
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }
  }

  async processFile(file: Express.Multer.File, config: UploadConfig): Promise<FileProcessingResult> {
    try {
      logger.info(`Processing file: ${file.originalname}`);

      // Determine file type and process accordingly
      const fileExtension = path.extname(file.originalname).toLowerCase();
      let data: any[] = [];
      let errors: ProcessingError[] = [];

      switch (fileExtension) {
        case '.csv':
          data = await this.processCSV(file.path);
          break;
        case '.xlsx':
        case '.xls':
          data = await this.processExcel(file.path);
          break;
        case '.tsv':
          data = await this.processTSV(file.path);
          break;
        default:
          throw new CustomError(`Unsupported file type: ${fileExtension}`, 400);
      }

      // Validate and clean data
      const validationResult = this.validateData(data);
      const processedData = validationResult.validData;
      errors = validationResult.errors;

      // Create data source record
      const dataSource = await prisma.dataSource.create({
        data: {
          name: config.name,
          description: config.description,
          type: fileExtension.substring(1) as any,
          filePath: file.path,
          fileName: file.originalname,
          fileSize: file.size,
          recordCount: data.length,
          processedRecordCount: processedData.length,
          status: errors.length > 0 ? 'error' : 'active',
          uploadedBy: config.uploadedBy,
          config: {
            originalName: file.originalname,
            mimeType: file.mimetype,
            uploadedAt: new Date().toISOString()
          }
        }
      });

      // Store processed data
      await this.storeData(dataSource.id, processedData);

      // Generate summary
      const summary = this.generateSummary(data, processedData);

      logger.info(`File processed successfully: ${file.originalname}, ${processedData.length} records`);

      return {
        dataSourceId: dataSource.id,
        recordCount: data.length,
        processedRecords: processedData.length,
        errors,
        summary
      };
    } catch (error) {
      logger.error('File processing error:', error);
      throw error;
    }
  }

  private async processCSV(filePath: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const results: any[] = [];
      
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', () => resolve(results))
        .on('error', (error) => reject(error));
    });
  }

  private async processExcel(filePath: string): Promise<any[]> {
    try {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);
      return data;
    } catch (error) {
      throw new CustomError('Failed to process Excel file: ' + (error as Error).message, 400);
    }
  }

  private async processTSV(filePath: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const results: any[] = [];
      
      fs.createReadStream(filePath)
        .pipe(csv({ separator: '\t' }))
        .on('data', (data) => results.push(data))
        .on('end', () => resolve(results))
        .on('error', (error) => reject(error));
    });
  }

  private validateData(data: any[]): { validData: any[]; errors: ProcessingError[] } {
    const validData: any[] = [];
    const errors: ProcessingError[] = [];

    data.forEach((row, index) => {
      const rowErrors: ProcessingError[] = [];
      const cleanedRow: any = {};

      // Basic validation rules
      Object.keys(row).forEach(key => {
        const value = row[key];
        const trimmedValue = typeof value === 'string' ? value.trim() : value;

        // Required field validation (example: email, phone)
        if (['email', 'phone'].includes(key.toLowerCase()) && !trimmedValue) {
          rowErrors.push({
            row: index + 1,
            field: key,
            message: 'Required field is missing',
            value
          });
        }

        // Email validation
        if (key.toLowerCase() === 'email' && trimmedValue) {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(trimmedValue)) {
            rowErrors.push({
              row: index + 1,
              field: key,
              message: 'Invalid email format',
              value
            });
          }
        }

        // Phone validation
        if (key.toLowerCase() === 'phone' && trimmedValue) {
          const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
          if (!phoneRegex.test(trimmedValue.replace(/[\s\-\(\)]/g, ''))) {
            rowErrors.push({
              row: index + 1,
              field: key,
              message: 'Invalid phone format',
              value
            });
          }
        }

        // Data type validation
        if (key.toLowerCase().includes('date') && trimmedValue) {
          const date = new Date(trimmedValue);
          if (isNaN(date.getTime())) {
            rowErrors.push({
              row: index + 1,
              field: key,
              message: 'Invalid date format',
              value
            });
          }
        }

        cleanedRow[key] = trimmedValue;
      });

      if (rowErrors.length === 0) {
        validData.push(cleanedRow);
      } else {
        errors.push(...rowErrors);
      }
    });

    return { validData, errors };
  }

  private async storeData(dataSourceId: string, data: any[]): Promise<void> {
    try {
      logger.info(`Storing ${data.length} records for data source ${dataSourceId}`);
      
      // Store in a JSON file for backup
      const dataPath = path.join(this.uploadPath, `${dataSourceId}_data.json`);
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
      
      // Store in database - map to CustomerData model
      const customerDataRecords = data.map(record => ({
        customerId: record.customerId || record.id || `CUST_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        firstName: record.firstName || record.first_name || record.name?.split(' ')[0] || 'Unknown',
        lastName: record.lastName || record.last_name || record.name?.split(' ').slice(1).join(' ') || 'Unknown',
        email: record.email || record.email_address || null,
        phone: record.phone || record.phone_number || record.telephone || null,
        address: record.address ? JSON.stringify(record.address) : null,
        ward: record.ward || record.area || record.region || null,
        suburb: record.suburb || record.city || record.town || null,
        serviceHistory: record.serviceHistory ? JSON.stringify(record.serviceHistory) : null,
        complaintHistory: record.complaintHistory ? JSON.stringify(record.complaintHistory) : null,
        satisfactionScores: record.satisfactionScores ? JSON.stringify(record.satisfactionScores) : null
      }));

      // Insert in batches to avoid memory issues
      const batchSize = 100;
      for (let i = 0; i < customerDataRecords.length; i += batchSize) {
        const batch = customerDataRecords.slice(i, i + batchSize);
        await prisma.customerData.createMany({
          data: batch,
          skipDuplicates: true
        });
      }
      
      logger.info(`Successfully stored ${customerDataRecords.length} customer records`);
    } catch (error) {
      logger.error('Error storing data:', error);
      throw new CustomError('Failed to store processed data', 500);
    }
  }

  private generateSummary(originalData: any[], processedData: any[]): ProcessingSummary {
    const fields: FieldSummary[] = [];
    
    if (processedData.length > 0) {
      const sampleRecord = processedData[0];
      
      Object.keys(sampleRecord).forEach(fieldName => {
        const values = processedData.map(record => record[fieldName]);
        const nonNullValues = values.filter(value => value !== null && value !== undefined && value !== '');
        
        fields.push({
          name: fieldName,
          type: this.inferDataType(nonNullValues),
          nullCount: values.length - nonNullValues.length,
          uniqueCount: new Set(nonNullValues).size,
          sampleValues: nonNullValues.slice(0, 5)
        });
      });
    }

    return {
      totalRows: originalData.length,
      validRows: processedData.length,
      invalidRows: originalData.length - processedData.length,
      fields
    };
  }

  private inferDataType(values: any[]): string {
    if (values.length === 0) return 'unknown';
    
    const sample = values[0];
    
    if (typeof sample === 'number') return 'number';
    if (typeof sample === 'boolean') return 'boolean';
    if (sample instanceof Date) return 'date';
    if (typeof sample === 'string') {
      // Check if it's a date string
      const date = new Date(sample);
      if (!isNaN(date.getTime())) return 'date';
      
      // Check if it's an email
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sample)) return 'email';
      
      // Check if it's a phone number
      if (/^[\+]?[1-9][\d]{0,15}$/.test(sample.replace(/[\s\-\(\)]/g, ''))) return 'phone';
      
      return 'string';
    }
    
    return 'unknown';
  }
}

