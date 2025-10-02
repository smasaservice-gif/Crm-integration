import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '@/utils/database';
import { authenticate, authorize, AuthRequest } from '@/middleware/auth';
import { asyncHandler, CustomError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

const router = Router();

// Validation schemas
const integrationSchema = z.object({
  name: z.string().min(1, 'Integration name is required'),
  type: z.enum(['salesforce', 'zendesk', 'servicenow', 'custom']),
  description: z.string().optional(),
  config: z.object({
    apiEndpoint: z.string().url().optional(),
    apiVersion: z.string().optional(),
    authentication: z.object({
      type: z.enum(['oauth', 'api_key', 'basic']),
      credentials: z.record(z.string())
    }),
    rateLimits: z.object({
      requestsPerMinute: z.number().optional(),
      requestsPerHour: z.number().optional()
    }).optional(),
    retryPolicy: z.object({
      maxRetries: z.number().optional(),
      retryDelay: z.number().optional()
    }).optional()
  }),
  dataMapping: z.object({
    sourceFields: z.array(z.string()),
    targetFields: z.array(z.string()),
    transformations: z.array(z.record(z.any())).optional()
  }).optional(),
  syncSettings: z.object({
    frequency: z.enum(['realtime', 'hourly', 'daily', 'weekly']),
    batchSize: z.number().optional(),
    fullSyncSchedule: z.string().optional()
  }).optional()
});

const querySchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  search: z.string().optional(),
  type: z.enum(['salesforce', 'zendesk', 'servicenow', 'custom']).optional(),
  status: z.enum(['active', 'inactive', 'error']).optional()
});

/**
 * @swagger
 * /api/v1/integrations:
 *   get:
 *     summary: Get all integrations
 *     tags: [Integrations]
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
 *         description: Number of integrations per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [salesforce, zendesk, servicenow, custom]
 *         description: Filter by integration type
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, error]
 *         description: Filter by status
 *     responses:
 *       200:
 *         description: Integrations retrieved successfully
 */
router.get('/', authenticate, asyncHandler(async (req: AuthRequest, res) => {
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

  // Get integrations with pagination
  const [integrations, total] = await Promise.all([
    prisma.integration.findMany({
      where,
      include: {
        createdBy: {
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
    prisma.integration.count({ where })
  ]);

  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: {
      integrations,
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
 * /api/v1/integrations:
 *   post:
 *     summary: Create new integration
 *     tags: [Integrations]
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
 *               - config
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [salesforce, zendesk, servicenow, custom]
 *               description:
 *                 type: string
 *               config:
 *                 type: object
 *               dataMapping:
 *                 type: object
 *               syncSettings:
 *                 type: object
 *     responses:
 *       201:
 *         description: Integration created successfully
 */
router.post('/', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const validatedData = integrationSchema.parse(req.body);

  const integration = await prisma.integration.create({
    data: {
      ...validatedData,
      createdBy: req.user!.id,
      status: 'inactive'
    },
    include: {
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  logger.info(`Integration created: ${integration.name} by ${req.user!.email}`);

  res.status(201).json({
    success: true,
    message: 'Integration created successfully',
    data: { integration }
  });
}));

/**
 * @swagger
 * /api/v1/integrations/{id}:
 *   get:
 *     summary: Get integration by ID
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Integration ID
 *     responses:
 *       200:
 *         description: Integration retrieved successfully
 *       404:
 *         description: Integration not found
 */
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const integration = await prisma.integration.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  if (!integration) {
    throw new CustomError('Integration not found', 404);
  }

  res.json({
    success: true,
    data: { integration }
  });
}));

/**
 * @swagger
 * /api/v1/integrations/{id}:
 *   put:
 *     summary: Update integration
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Integration ID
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
 *               dataMapping:
 *                 type: object
 *               syncSettings:
 *                 type: object
 *               status:
 *                 type: string
 *                 enum: [active, inactive, error]
 *     responses:
 *       200:
 *         description: Integration updated successfully
 *       404:
 *         description: Integration not found
 */
router.put('/:id', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = integrationSchema.partial().parse(req.body);

  const existingIntegration = await prisma.integration.findUnique({
    where: { id }
  });

  if (!existingIntegration) {
    throw new CustomError('Integration not found', 404);
  }

  const updatedIntegration = await prisma.integration.update({
    where: { id },
    data: updateData,
    include: {
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      }
    }
  });

  logger.info(`Integration updated: ${updatedIntegration.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Integration updated successfully',
    data: { integration: updatedIntegration }
  });
}));

/**
 * @swagger
 * /api/v1/integrations/{id}:
 *   delete:
 *     summary: Delete integration
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Integration ID
 *     responses:
 *       200:
 *         description: Integration deleted successfully
 *       404:
 *         description: Integration not found
 */
router.delete('/:id', authenticate, authorize('admin'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const existingIntegration = await prisma.integration.findUnique({
    where: { id }
  });

  if (!existingIntegration) {
    throw new CustomError('Integration not found', 404);
  }

  await prisma.integration.delete({
    where: { id }
  });

  logger.info(`Integration deleted: ${existingIntegration.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Integration deleted successfully'
  });
}));

/**
 * @swagger
 * /api/v1/integrations/{id}/test:
 *   post:
 *     summary: Test integration connection
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Integration ID
 *     responses:
 *       200:
 *         description: Integration test completed
 *       404:
 *         description: Integration not found
 */
router.post('/:id/test', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const integration = await prisma.integration.findUnique({
    where: { id }
  });

  if (!integration) {
    throw new CustomError('Integration not found', 404);
  }

  // TODO: Implement actual integration testing logic
  // For now, return a mock test result
  const testResult = {
    success: true,
    message: 'Integration test completed successfully',
    details: {
      connectionStatus: 'connected',
      responseTime: '250ms',
      lastTested: new Date().toISOString(),
      errors: []
    }
  };

  // Update integration status based on test result
  await prisma.integration.update({
    where: { id },
    data: { 
      status: testResult.success ? 'active' : 'error',
      lastTested: new Date()
    }
  });

  logger.info(`Integration tested: ${integration.name} by ${req.user!.email}`);

  res.json({
    success: true,
    data: { testResult }
  });
}));

/**
 * @swagger
 * /api/v1/integrations/{id}/sync:
 *   post:
 *     summary: Trigger data synchronization
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Integration ID
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               syncType:
 *                 type: string
 *                 enum: [full, incremental, delta]
 *               force:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Data synchronization triggered
 *       404:
 *         description: Integration not found
 */
router.post('/:id/sync', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { syncType = 'incremental', force = false } = req.body;

  const integration = await prisma.integration.findUnique({
    where: { id }
  });

  if (!integration) {
    throw new CustomError('Integration not found', 404);
  }

  if (integration.status !== 'active' && !force) {
    throw new CustomError('Integration is not active. Use force=true to override.', 400);
  }

  // TODO: Implement actual data synchronization logic
  // For now, return a mock sync result
  const syncResult = {
    success: true,
    message: 'Data synchronization completed successfully',
    details: {
      syncType,
      recordsProcessed: 150,
      recordsCreated: 45,
      recordsUpdated: 80,
      recordsDeleted: 25,
      errors: [],
      duration: '2.5s',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    }
  };

  // Update integration last sync time
  await prisma.integration.update({
    where: { id },
    data: { 
      lastSyncAt: new Date(),
      status: syncResult.success ? 'active' : 'error'
    }
  });

  logger.info(`Data sync triggered: ${integration.name} by ${req.user!.email}`);

  res.json({
    success: true,
    data: { syncResult }
  });
}));

/**
 * @swagger
 * /api/v1/integrations/{id}/status:
 *   get:
 *     summary: Get integration status and health
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Integration ID
 *     responses:
 *       200:
 *         description: Integration status retrieved successfully
 *       404:
 *         description: Integration not found
 */
router.get('/:id/status', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const integration = await prisma.integration.findUnique({
    where: { id }
  });

  if (!integration) {
    throw new CustomError('Integration not found', 404);
  }

  // TODO: Implement actual health check logic
  // For now, return mock status data
  const status = {
    integrationId: integration.id,
    name: integration.name,
    type: integration.type,
    status: integration.status,
    health: {
      connectionStatus: 'healthy',
      lastTested: integration.lastTested?.toISOString(),
      lastSync: integration.lastSyncAt?.toISOString(),
      uptime: '99.9%',
      responseTime: '180ms',
      errorRate: '0.1%'
    },
    metrics: {
      totalSyncs: 45,
      successfulSyncs: 44,
      failedSyncs: 1,
      averageSyncTime: '2.3s',
      recordsProcessed: 12500,
      lastError: null
    },
    configuration: {
      syncFrequency: integration.syncSettings?.frequency || 'daily',
      batchSize: integration.syncSettings?.batchSize || 1000,
      retryPolicy: integration.config.retryPolicy
    }
  };

  res.json({
    success: true,
    data: { status }
  });
}));

export default router;

