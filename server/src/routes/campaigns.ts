import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '@/utils/database';
import { authenticate, authorize, AuthRequest } from '@/middleware/auth';
import { asyncHandler, CustomError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

const router = Router();

// Validation schemas
const campaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required'),
  description: z.string().optional(),
  type: z.enum(['preventive', 'educational', 'service_update', 'maintenance_notice']),
  targetAudience: z.object({
    wards: z.array(z.string()).optional(),
    suburbs: z.array(z.string()).optional(),
    demographics: z.record(z.any()).optional()
  }).optional(),
  channels: z.array(z.enum(['email', 'sms', 'social_media', 'web', 'print'])),
  content: z.object({
    subject: z.string().optional(),
    message: z.string().min(1, 'Message is required'),
    tone: z.enum(['formal', 'informal', 'urgent', 'educational']).optional(),
    language: z.string().optional()
  }),
  timing: z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    frequency: z.enum(['once', 'daily', 'weekly', 'monthly']).optional()
  }).optional(),
  budget: z.object({
    estimatedCost: z.number().min(0).optional(),
    currency: z.string().optional()
  }).optional(),
  objectives: z.array(z.string()).optional(),
  successMetrics: z.array(z.string()).optional()
});

const querySchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  search: z.string().optional(),
  type: z.enum(['preventive', 'educational', 'service_update', 'maintenance_notice']).optional(),
  status: z.enum(['draft', 'active', 'paused', 'completed', 'cancelled']).optional()
});

/**
 * @swagger
 * /api/v1/campaigns:
 *   get:
 *     summary: Get all campaigns
 *     tags: [Campaigns]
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
 *         description: Number of campaigns per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [preventive, educational, service_update, maintenance_notice]
 *         description: Filter by campaign type
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, active, paused, completed, cancelled]
 *         description: Filter by status
 *     responses:
 *       200:
 *         description: Campaigns retrieved successfully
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

  // Get campaigns with pagination
  const [campaigns, total] = await Promise.all([
    prisma.campaign.findMany({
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
    prisma.campaign.count({ where })
  ]);

  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: {
      campaigns,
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
 * /api/v1/campaigns:
 *   post:
 *     summary: Create new campaign
 *     tags: [Campaigns]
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
 *               - channels
 *               - content
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [preventive, educational, service_update, maintenance_notice]
 *               targetAudience:
 *                 type: object
 *               channels:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [email, sms, social_media, web, print]
 *               content:
 *                 type: object
 *               timing:
 *                 type: object
 *               budget:
 *                 type: object
 *               objectives:
 *                 type: array
 *                 items:
 *                   type: string
 *               successMetrics:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Campaign created successfully
 */
router.post('/', authenticate, authorize('admin', 'manager', 'analyst'), asyncHandler(async (req: AuthRequest, res) => {
  const validatedData = campaignSchema.parse(req.body);

  const campaign = await prisma.campaign.create({
    data: {
      ...validatedData,
      createdBy: req.user!.id,
      status: 'draft'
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

  logger.info(`Campaign created: ${campaign.name} by ${req.user!.email}`);

  res.status(201).json({
    success: true,
    message: 'Campaign created successfully',
    data: { campaign }
  });
}));

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   get:
 *     summary: Get campaign by ID
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Campaign ID
 *     responses:
 *       200:
 *         description: Campaign retrieved successfully
 *       404:
 *         description: Campaign not found
 */
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const campaign = await prisma.campaign.findUnique({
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

  if (!campaign) {
    throw new CustomError('Campaign not found', 404);
  }

  res.json({
    success: true,
    data: { campaign }
  });
}));

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   put:
 *     summary: Update campaign
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Campaign ID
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
 *               type:
 *                 type: string
 *                 enum: [preventive, educational, service_update, maintenance_notice]
 *               targetAudience:
 *                 type: object
 *               channels:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [email, sms, social_media, web, print]
 *               content:
 *                 type: object
 *               timing:
 *                 type: object
 *               budget:
 *                 type: object
 *               objectives:
 *                 type: array
 *                 items:
 *                   type: string
 *               successMetrics:
 *                 type: array
 *                 items:
 *                   type: string
 *               status:
 *                 type: string
 *                 enum: [draft, active, paused, completed, cancelled]
 *     responses:
 *       200:
 *         description: Campaign updated successfully
 *       404:
 *         description: Campaign not found
 */
router.put('/:id', authenticate, authorize('admin', 'manager', 'analyst'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = campaignSchema.partial().parse(req.body);

  const existingCampaign = await prisma.campaign.findUnique({
    where: { id }
  });

  if (!existingCampaign) {
    throw new CustomError('Campaign not found', 404);
  }

  const updatedCampaign = await prisma.campaign.update({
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

  logger.info(`Campaign updated: ${updatedCampaign.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Campaign updated successfully',
    data: { campaign: updatedCampaign }
  });
}));

/**
 * @swagger
 * /api/v1/campaigns/{id}:
 *   delete:
 *     summary: Delete campaign
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Campaign ID
 *     responses:
 *       200:
 *         description: Campaign deleted successfully
 *       404:
 *         description: Campaign not found
 */
router.delete('/:id', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const existingCampaign = await prisma.campaign.findUnique({
    where: { id }
  });

  if (!existingCampaign) {
    throw new CustomError('Campaign not found', 404);
  }

  await prisma.campaign.delete({
    where: { id }
  });

  logger.info(`Campaign deleted: ${existingCampaign.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Campaign deleted successfully'
  });
}));

/**
 * @swagger
 * /api/v1/campaigns/{id}/activate:
 *   post:
 *     summary: Activate campaign
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Campaign ID
 *     responses:
 *       200:
 *         description: Campaign activated successfully
 *       404:
 *         description: Campaign not found
 */
router.post('/:id/activate', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const campaign = await prisma.campaign.findUnique({
    where: { id }
  });

  if (!campaign) {
    throw new CustomError('Campaign not found', 404);
  }

  if (campaign.status === 'active') {
    throw new CustomError('Campaign is already active', 400);
  }

  const updatedCampaign = await prisma.campaign.update({
    where: { id },
    data: { 
      status: 'active',
      activatedAt: new Date()
    }
  });

  logger.info(`Campaign activated: ${updatedCampaign.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Campaign activated successfully',
    data: { campaign: updatedCampaign }
  });
}));

/**
 * @swagger
 * /api/v1/campaigns/{id}/pause:
 *   post:
 *     summary: Pause campaign
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Campaign ID
 *     responses:
 *       200:
 *         description: Campaign paused successfully
 *       404:
 *         description: Campaign not found
 */
router.post('/:id/pause', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const campaign = await prisma.campaign.findUnique({
    where: { id }
  });

  if (!campaign) {
    throw new CustomError('Campaign not found', 404);
  }

  if (campaign.status !== 'active') {
    throw new CustomError('Only active campaigns can be paused', 400);
  }

  const updatedCampaign = await prisma.campaign.update({
    where: { id },
    data: { 
      status: 'paused',
      pausedAt: new Date()
    }
  });

  logger.info(`Campaign paused: ${updatedCampaign.name} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Campaign paused successfully',
    data: { campaign: updatedCampaign }
  });
}));

export default router;

