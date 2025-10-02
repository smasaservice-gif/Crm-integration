import { PrismaClient } from '@prisma/client';
import { RedisClient } from 'redis';
import { Logger } from 'winston';
import * as multer from 'multer';
import * as csv from 'csv-parser';
import * as xlsx from 'xlsx';
import { Readable } from 'stream';
import {
  FileProcessingService,
  UploadConfig,
  UploadResult,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  FileInfo,
  ParsedData,
  FileMetadata,
  ParseError,
  ProcessedData,
  ProcessedRecord,
  ProcessingSummary,
  ProcessingError,
  FileFormat,
  FieldMapping,
  CustomerData,
  ServiceRequestData,
  ComplaintData
} from '../../types/integration';

export class FileProcessingServiceImpl implements FileProcessingService {
  private readonly DEFAULT_CONFIG: UploadConfig = {
    maxFileSize: 50 * 1024 * 1024, // 50MB
    allowedFormats: ['csv', 'xlsx', 'xls', 'tsv'],
    validationRules: [],
    processingMode: 'immediate'
  };

  constructor(
    private prisma: PrismaClient,
    private redis: RedisClient,
    private logger: Logger
  ) {}

  async uploadFile(file: File, config: UploadConfig = this.DEFAULT_CONFIG): Promise<UploadResult> {
    try {
      this.logger.info('Starting file upload', { fileName: file.name, fileSize: file.size });

      // Validate file
      const validation = await this.validateFile(file);
      if (!validation.isValid) {
        return {
          success: false,
          fileId: '',
          fileName: file.name,
          fileSize: file.size,
          uploadTime: new Date(),
          errors: validation.errors.map(e => e.message)
        };
      }

      // Generate file ID
      const fileId = this.generateFileId();

      // Store file metadata
      await this.storeFileMetadata(fileId, file, validation.fileInfo);

      // Process file based on mode
      if (config.processingMode === 'immediate') {
        await this.processFileImmediately(fileId, file, config);
      } else {
        await this.scheduleFileProcessing(fileId, file, config);
      }

      this.logger.info('File upload completed', { fileId, fileName: file.name });

      return {
        success: true,
        fileId,
        fileName: file.name,
        fileSize: file.size,
        uploadTime: new Date()
      };
    } catch (error) {
      this.logger.error('File upload failed', { error, fileName: file.name });
      throw error;
    }
  }

  async validateFile(file: File): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    try {
      // Check file size
      if (file.size > this.DEFAULT_CONFIG.maxFileSize) {
        errors.push({
          type: 'size',
          message: `File size ${file.size} exceeds maximum allowed size ${this.DEFAULT_CONFIG.maxFileSize}`
        });
      }

      // Check file format
      const fileExtension = this.getFileExtension(file.name);
      if (!this.DEFAULT_CONFIG.allowedFormats.includes(fileExtension)) {
        errors.push({
          type: 'format',
          message: `File format ${fileExtension} is not supported. Allowed formats: ${this.DEFAULT_CONFIG.allowedFormats.join(', ')}`
        });
      }

      // Check file structure
      const fileInfo = await this.analyzeFileStructure(file);
      if (fileInfo.rowCount === 0) {
        errors.push({
          type: 'structure',
          message: 'File appears to be empty'
        });
      }

      if (fileInfo.columnCount === 0) {
        errors.push({
          type: 'structure',
          message: 'File has no columns'
        });
      }

      // Check for common issues
      if (fileInfo.duplicateRows > 0) {
        warnings.push({
          type: 'content',
          message: `Found ${fileInfo.duplicateRows} duplicate rows`,
          suggestion: 'Consider removing duplicates before processing'
        });
      }

      if (fileInfo.emptyRows > 0) {
        warnings.push({
          type: 'content',
          message: `Found ${fileInfo.emptyRows} empty rows`,
          suggestion: 'Empty rows will be skipped during processing'
        });
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        fileInfo
      };
    } catch (error) {
      this.logger.error('File validation failed', { error, fileName: file.name });
      errors.push({
        type: 'structure',
        message: `Failed to validate file: ${error.message}`
      });

      return {
        isValid: false,
        errors,
        warnings,
        fileInfo: {
          name: file.name,
          size: file.size,
          type: file.type,
          lastModified: new Date(file.lastModified),
          rowCount: 0,
          columnCount: 0,
          hasHeader: false
        }
      };
    }
  }

  async parseFile(file: File, format: FileFormat): Promise<ParsedData> {
    try {
      this.logger.info('Parsing file', { fileName: file.name, format });

      const startTime = Date.now();
      let headers: string[] = [];
      let rows: any[][] = [];
      const errors: ParseError[] = [];

      switch (format) {
        case 'csv':
        case 'tsv':
          ({ headers, rows, errors } = await this.parseCsvFile(file, format));
          break;
        case 'xlsx':
        case 'xls':
          ({ headers, rows, errors } = await this.parseExcelFile(file));
          break;
        case 'json':
          ({ headers, rows, errors } = await this.parseJsonFile(file));
          break;
        default:
          throw new Error(`Unsupported file format: ${format}`);
      }

      const processingTime = Date.now() - startTime;
      const metadata: FileMetadata = {
        totalRows: rows.length,
        validRows: rows.length - errors.length,
        invalidRows: errors.length,
        emptyRows: rows.filter(row => row.every(cell => !cell || cell.toString().trim() === '')).length,
        duplicateRows: this.countDuplicateRows(rows),
        processingTime
      };

      this.logger.info('File parsing completed', { 
        fileName: file.name, 
        totalRows: metadata.totalRows,
        processingTime 
      });

      return {
        headers,
        rows,
        metadata,
        errors
      };
    } catch (error) {
      this.logger.error('File parsing failed', { error, fileName: file.name });
      throw error;
    }
  }

  async processData(data: ParsedData, mapping: FieldMapping[]): Promise<ProcessedData> {
    try {
      this.logger.info('Processing data', { 
        totalRows: data.rows.length,
        mappingFields: mapping.length 
      });

      const startTime = Date.now();
      const records: ProcessedRecord[] = [];
      const errors: ProcessingError[] = [];

      for (let i = 0; i < data.rows.length; i++) {
        const row = data.rows[i];
        const recordId = this.generateRecordId();

        try {
          const processedRecord = await this.processRow(row, data.headers, mapping, recordId);
          records.push(processedRecord);
        } catch (error) {
          errors.push({
            recordId,
            field: 'general',
            message: error.message,
            value: row,
            severity: 'error'
          });
        }
      }

      const processingTime = Date.now() - startTime;
      const summary: ProcessingSummary = {
        totalRecords: data.rows.length,
        validRecords: records.filter(r => r.status === 'valid').length,
        invalidRecords: records.filter(r => r.status === 'invalid').length,
        warningRecords: records.filter(r => r.status === 'warning').length,
        processingTime,
        averageProcessingTime: processingTime / data.rows.length
      };

      this.logger.info('Data processing completed', { 
        totalRecords: summary.totalRecords,
        validRecords: summary.validRecords,
        processingTime 
      });

      return {
        records,
        summary,
        errors
      };
    } catch (error) {
      this.logger.error('Data processing failed', { error });
      throw error;
    }
  }

  private async parseCsvFile(file: File, format: FileFormat): Promise<{
    headers: string[];
    rows: any[][];
    errors: ParseError[];
  }> {
    const headers: string[] = [];
    const rows: any[][] = [];
    const errors: ParseError[] = [];

    return new Promise((resolve, reject) => {
      const stream = Readable.from([file]);
      const delimiter = format === 'tsv' ? '\t' : ',';

      stream
        .pipe(csv({ separator: delimiter }))
        .on('headers', (headerList: string[]) => {
          headers.push(...headerList);
        })
        .on('data', (row: any) => {
          try {
            const rowArray = headers.map(header => row[header] || '');
            rows.push(rowArray);
          } catch (error) {
            errors.push({
              row: rows.length + 1,
              column: 'general',
              message: error.message,
              value: row
            });
          }
        })
        .on('end', () => {
          resolve({ headers, rows, errors });
        })
        .on('error', (error) => {
          reject(error);
        });
    });
  }

  private async parseExcelFile(file: File): Promise<{
    headers: string[];
    rows: any[][];
    errors: ParseError[];
  }> {
    const headers: string[] = [];
    const rows: any[][] = [];
    const errors: ParseError[] = [];

    try {
      const buffer = await file.arrayBuffer();
      const workbook = xlsx.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

      if (jsonData.length === 0) {
        throw new Error('Excel file is empty');
      }

      // First row as headers
      if (jsonData[0]) {
        headers.push(...(jsonData[0] as string[]));
      }

      // Remaining rows as data
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        if (row && row.length > 0) {
          rows.push(row);
        }
      }
    } catch (error) {
      errors.push({
        row: 0,
        column: 'general',
        message: error.message,
        value: null
      });
    }

    return { headers, rows, errors };
  }

  private async parseJsonFile(file: File): Promise<{
    headers: string[];
    rows: any[][];
    errors: ParseError[];
  }> {
    const headers: string[] = [];
    const rows: any[][] = [];
    const errors: ParseError[] = [];

    try {
      const text = await file.text();
      const jsonData = JSON.parse(text);

      if (!Array.isArray(jsonData)) {
        throw new Error('JSON file must contain an array of objects');
      }

      if (jsonData.length === 0) {
        throw new Error('JSON file is empty');
      }

      // Extract headers from first object
      const firstObject = jsonData[0];
      headers.push(...Object.keys(firstObject));

      // Convert objects to arrays
      for (const obj of jsonData) {
        const row = headers.map(header => obj[header] || '');
        rows.push(row);
      }
    } catch (error) {
      errors.push({
        row: 0,
        column: 'general',
        message: error.message,
        value: null
      });
    }

    return { headers, rows, errors };
  }

  private async processRow(
    row: any[],
    headers: string[],
    mapping: FieldMapping[],
    recordId: string
  ): Promise<ProcessedRecord> {
    const data: Record<string, any> = {};
    const errors: string[] = [];
    const warnings: string[] = [];

    // Map fields according to mapping configuration
    for (const fieldMapping of mapping) {
      const sourceIndex = headers.indexOf(fieldMapping.sourceField);
      if (sourceIndex === -1) {
        if (fieldMapping.required) {
          errors.push(`Required field '${fieldMapping.sourceField}' not found`);
        }
        continue;
      }

      let value = row[sourceIndex];
      
      // Apply transformation if specified
      if (fieldMapping.transformation) {
        try {
          value = await this.applyTransformation(value, fieldMapping.transformation);
        } catch (error) {
          errors.push(`Transformation failed for field '${fieldMapping.sourceField}': ${error.message}`);
        }
      }

      // Validate value
      if (fieldMapping.required && (value === null || value === undefined || value === '')) {
        errors.push(`Required field '${fieldMapping.sourceField}' is empty`);
      }

      data[fieldMapping.targetField] = value;
    }

    // Determine record status
    let status: 'valid' | 'invalid' | 'warning' = 'valid';
    if (errors.length > 0) {
      status = 'invalid';
    } else if (warnings.length > 0) {
      status = 'warning';
    }

    return {
      id: recordId,
      data,
      status,
      errors,
      warnings
    };
  }

  private async applyTransformation(value: any, transformation: any): Promise<any> {
    switch (transformation.type) {
      case 'format':
        return this.formatValue(value, transformation.config);
      case 'convert':
        return this.convertValue(value, transformation.config);
      case 'calculate':
        return this.calculateValue(value, transformation.config);
      case 'lookup':
        return this.lookupValue(value, transformation.config);
      case 'conditional':
        return this.conditionalValue(value, transformation.config);
      default:
        return value;
    }
  }

  private formatValue(value: any, config: any): any {
    if (typeof value !== 'string') {
      value = String(value);
    }

    switch (config.format) {
      case 'uppercase':
        return value.toUpperCase();
      case 'lowercase':
        return value.toLowerCase();
      case 'trim':
        return value.trim();
      case 'phone':
        return value.replace(/\D/g, '');
      case 'email':
        return value.toLowerCase().trim();
      default:
        return value;
    }
  }

  private convertValue(value: any, config: any): any {
    switch (config.type) {
      case 'string':
        return String(value);
      case 'number':
        const num = Number(value);
        return isNaN(num) ? 0 : num;
      case 'boolean':
        return Boolean(value);
      case 'date':
        return new Date(value);
      default:
        return value;
    }
  }

  private calculateValue(value: any, config: any): any {
    // Implement calculation logic based on config
    return value;
  }

  private async lookupValue(value: any, config: any): Promise<any> {
    // Implement lookup logic based on config
    return value;
  }

  private conditionalValue(value: any, config: any): any {
    // Implement conditional logic based on config
    return value;
  }

  private async analyzeFileStructure(file: File): Promise<FileInfo> {
    const fileExtension = this.getFileExtension(file.name);
    let rowCount = 0;
    let columnCount = 0;
    let hasHeader = false;
    let delimiter = ',';
    let encoding = 'utf-8';

    try {
      if (fileExtension === 'csv' || fileExtension === 'tsv') {
        delimiter = fileExtension === 'tsv' ? '\t' : ',';
        const text = await file.text();
        const lines = text.split('\n');
        rowCount = lines.length;
        
        if (lines.length > 0) {
          const firstLine = lines[0];
          columnCount = firstLine.split(delimiter).length;
          hasHeader = this.detectHeader(firstLine);
        }
      } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
        const buffer = await file.arrayBuffer();
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const range = xlsx.utils.decode_range(worksheet['!ref'] || 'A1');
        rowCount = range.e.r + 1;
        columnCount = range.e.c + 1;
        hasHeader = true; // Assume Excel files have headers
      } else if (fileExtension === 'json') {
        const text = await file.text();
        const jsonData = JSON.parse(text);
        if (Array.isArray(jsonData)) {
          rowCount = jsonData.length;
          if (jsonData.length > 0) {
            columnCount = Object.keys(jsonData[0]).length;
          }
        }
      }
    } catch (error) {
      this.logger.warn('Failed to analyze file structure', { error, fileName: file.name });
    }

    return {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: new Date(file.lastModified),
      encoding,
      delimiter,
      hasHeader,
      rowCount,
      columnCount
    };
  }

  private detectHeader(firstLine: string): boolean {
    // Simple heuristic to detect if first line is a header
    const words = firstLine.split(/[,\t]/);
    return words.some(word => 
      word.trim().match(/^[a-zA-Z_][a-zA-Z0-9_]*$/) && 
      word.trim().length > 0
    );
  }

  private countDuplicateRows(rows: any[][]): number {
    const seen = new Set();
    let duplicates = 0;

    for (const row of rows) {
      const rowKey = JSON.stringify(row);
      if (seen.has(rowKey)) {
        duplicates++;
      } else {
        seen.add(rowKey);
      }
    }

    return duplicates;
  }

  private getFileExtension(fileName: string): string {
    return fileName.split('.').pop()?.toLowerCase() || '';
  }

  private generateFileId(): string {
    return `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateRecordId(): string {
    return `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async storeFileMetadata(fileId: string, file: File, fileInfo: FileInfo): Promise<void> {
    // Store file metadata in database
    await this.prisma.fileUpload.create({
      data: {
        id: fileId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        uploadTime: new Date(),
        status: 'uploaded',
        metadata: fileInfo,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  }

  private async processFileImmediately(fileId: string, file: File, config: UploadConfig): Promise<void> {
    // Process file immediately
    this.logger.info('Processing file immediately', { fileId, fileName: file.name });
    
    // This would trigger the actual processing
    // For now, just update the status
    await this.prisma.fileUpload.update({
      where: { id: fileId },
      data: {
        status: 'processing',
        updatedAt: new Date()
      }
    });
  }

  private async scheduleFileProcessing(fileId: string, file: File, config: UploadConfig): Promise<void> {
    // Schedule file processing for later
    this.logger.info('Scheduling file processing', { fileId, fileName: file.name });
    
    // This would add the file to a processing queue
    // For now, just update the status
    await this.prisma.fileUpload.update({
      where: { id: fileId },
      data: {
        status: 'scheduled',
        updatedAt: new Date()
      }
    });
  }
}

