import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '@/utils/database';
import { authenticate, authorize, AuthRequest } from '@/middleware/auth';
import { asyncHandler, CustomError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { DataProcessingService } from '@/services/dataProcessing';
import { dashboardMetricsService } from '@/services/dashboardMetrics';

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_PATH || './uploads');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800') // 50MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'csv,xlsx,xls,tsv').split(',');
    const fileExtension = file.originalname.split('.').pop()?.toLowerCase();
    
    if (fileExtension && allowedTypes.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new CustomError('Invalid file type. Allowed types: ' + allowedTypes.join(', '), 400));
    }
  }
});

// Validation schemas
const dataSourceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['csv', 'excel', 'api', 'database']),
  description: z.string().optional(),
  config: z.record(z.any()).optional()
});

const querySchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  search: z.string().optional(),
  type: z.enum(['csv', 'excel', 'api', 'database']).optional(),
  status: z.enum(['active', 'inactive', 'error']).optional()
});

/**
 * @swagger
 * /api/v1/data/upload:
 *   post:
 *     summary: Upload and process data file
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: File uploaded and processed successfully
 *       400:
 *         description: Invalid file or processing error
 */
router.post('/upload', authenticate, authorize('admin', 'manager', 'analyst'), upload.single('file'), asyncHandler(async (req: AuthRequest, res) => {
  if (!req.file) {
    throw new CustomError('No file uploaded', 400);
  }

  const { name, description } = req.body;

  try {
    // Process the uploaded file
    const processingService = new DataProcessingService();
    const result = await processingService.processFile(req.file, {
      name: name || req.file.originalname,
      description,
      uploadedBy: req.user!.id
    });

    logger.info(`File processed successfully: ${req.file.originalname} by ${req.user!.email}`);

    res.json({
      success: true,
      message: 'File uploaded and processed successfully',
      data: result
    });
  } catch (error) {
    logger.error('File processing error:', error);
    throw new CustomError('Failed to process file: ' + (error as Error).message, 400);
  }
}));

/**
 * @swagger
 * /api/v1/data/sources:
 *   get:
 *     summary: Get all data sources
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *         description: Number of sources per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [csv, excel, api, database]
 *         description: Filter by type
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, error]
 *         description: Filter by status
 *     responses:
 *       200:
 *         description: Data sources retrieved successfully
 */
router.get('/sources', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const validatedQuery = querySchema.parse(req.query);
  const page = validatedQuery.page || 1;
  const limit = validatedQuery.limit || 10;
  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = {};
  
  if (validatedQuery.search) {
    where.OR = [
      { name: { contains: validatedQuery.search, mode: 'insensitive' } },
      { description: { contains: validatedQuery.search, mode: 'insensitive' } }
    ];
  }

  if (validatedQuery.type) {
    where.type = validatedQuery.type;
  }

  if (validatedQuery.status) {
    where.status = validatedQuery.status;
  }

  // Get data sources with pagination
  const [sources, total] = await Promise.all([
    prisma.dataSource.findMany({
      where,
      include: {
        uploadedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    }),
    prisma.dataSource.count({ where })
  ]);

  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: {
      sources,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
}));

/**
 * @swagger
 * /api/v1/data/sources:
 *   post:
 *     summary: Create new data source
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - type
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [csv, excel, api, database]
 *               description:
 *                 type: string
 *               config:
 *                 type: object
 *     responses:
 *       201:
 *         description: Data source created successfully
 */
router.post('/sources', authenticate, authorize('admin', 'manager', 'analyst'), asyncHandler(async (req: AuthRequest, res) => {
  const validatedData = dataSourceSchema.parse(req.body);

  const dataSource = await prisma.dataSource.create({
    data: {
      ...validatedData,
      uploadedBy: req.user!.id,
      status: 'active'
    },
    include: {
      uploadedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  logger.info(`Data source created: ${dataSource.name} by ${req.user!.email}`);

  res.status(201).json({
    success: true,
    message: 'Data source created successfully',
    data: { dataSource }
  });
}));

/**
 * @swagger
 * /api/v1/data/sources/{id}:
 *   get:
 *     summary: Get data source by ID
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Data source ID
 *     responses:
 *       200:
 *         description: Data source retrieved successfully
 *       404:
 *         description: Data source not found
 */
router.get('/sources/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const dataSource = await prisma.dataSource.findUnique({
    where: { id },
    include: {
      uploadedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  if (!dataSource) {
    throw new CustomError('Data source not found', 404);
  }

  res.json({
    success: true,
    data: { dataSource }
  });
}));

/**
 * @swagger
 * /api/v1/data/sources/{id}:
 *   put:
 *     summary: Update data source
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Data source ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               config:
 *                 type: object
 *               status:
 *                 type: string
 *                 enum: [active, inactive, error]
 *     responses:
 *       200:
 *         description: Data source updated successfully
 *       404:
 *         description: Data source not found
 */
router.put('/sources/:id', authenticate, authorize('admin', 'manager', 'analyst'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = dataSourceSchema.partial().parse(req.body);

  const existingDataSource = await prisma.dataSource.findUnique({
    where: { id }
  });

  if (!existingDataSource) {
    throw new CustomError('Data source not found', 404);
  }

  const updatedDataSource = await prisma.dataSource.update({
    where: { id },
    data: updateData,
    include: {
      uploadedBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  logger.info(`Data source updated: ${updatedDataSource.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Data source updated successfully',
    data: { dataSource: updatedDataSource }
  });
}));

/**
 * @swagger
 * /api/v1/data/sources/{id}:
 *   delete:
 *     summary: Delete data source
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Data source ID
 *     responses:
 *       200:
 *         description: Data source deleted successfully
 *       404:
 *         description: Data source not found
 */
router.delete('/sources/:id', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const existingDataSource = await prisma.dataSource.findUnique({
    where: { id }
  });

  if (!existingDataSource) {
    throw new CustomError('Data source not found', 404);
  }

  await prisma.dataSource.delete({
    where: { id }
  });

  logger.info(`Data source deleted: ${existingDataSource.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Data source deleted successfully'
  });
}));

/**
 * @swagger
 * /api/v1/data/dashboard:
 *   get:
 *     summary: Get dashboard data from uploaded sources
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, 1y]
 *         description: Time period for data
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
 */
router.get('/dashboard', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { period = '30d' } = req.query;
  
  // Calculate date range based on period
  const now = new Date();
  let startDate = new Date();
  
  switch (period) {
    case '7d':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(now.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(now.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(now.getFullYear() - 1);
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }

  try {
    // Get comprehensive dashboard metrics
    const [metrics, dataQuality, dataSources] = await Promise.all([
      dashboardMetricsService.getDashboardMetrics(),
      dashboardMetricsService.getDataQualityMetrics(),
      dashboardMetricsService.getDataSources()
    ]);

    res.json({
      success: true,
      data: {
        // Key metrics
        totalCalls: metrics.totalCalls,
        closedCalls: metrics.closedCalls,
        resolutionRate: metrics.resolutionRate,
        
        // Performance by department
        performanceByDepartment: metrics.performanceByDepartment,
        
        // Calls by ward
        callsByWard: metrics.callsByWard,
        
        // Calls by type
        callsByType: metrics.callsByType,
        
        // Top performers
        topWards: metrics.topWards,
        topTypes: metrics.topTypes,
        
        // Recent activity
        recentActivity: metrics.recentActivity,
        
        // Data quality metrics
        dataQuality: {
          totalRecords: dataQuality.totalRecords,
          completeRecords: dataQuality.completeRecords,
          incompleteRecords: dataQuality.incompleteRecords,
          qualityScore: dataQuality.qualityScore,
          dataSources: dataQuality.dataSources
        },
        
        // Available data sources
        dataSources: dataSources.slice(0, 10) // Show latest 10
      }
    });
  } catch (error) {
    logger.error('Dashboard data error:', error);
    throw new CustomError('Failed to retrieve dashboard data', 500);
  }
}));

/**
 * @swagger
 * /api/v1/data/sources/{id}/preview:
 *   get:
 *     summary: Preview data from a specific source
 *     tags: [Data]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Data source ID
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *         description: Number of records to preview
 *     responses:
 *       200:
 *         description: Data preview retrieved successfully
 */
router.get('/sources/:id/preview', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const limit = parseInt(req.query.limit as string) || 10;

  const dataSource = await prisma.dataSource.findUnique({
    where: { id }
  });

  if (!dataSource) {
    throw new CustomError('Data source not found', 404);
  }

  try {
    // Get preview data from customer data
    const previewData = await prisma.customerData.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: {
        dataSource: {
          id: dataSource.id,
          name: dataSource.name,
          type: dataSource.type,
          recordCount: dataSource.recordCount
        },
        preview: previewData,
        totalRecords: dataSource.recordCount
      }
    });
  } catch (error) {
    logger.error('Data preview error:', error);
    throw new CustomError('Failed to retrieve data preview', 500);
  }
}));

export default router;

